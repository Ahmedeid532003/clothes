"""سندات دفع / قبض — مسحوبات المالك، إيداعات المالك، الإيداع البنكي."""

from __future__ import annotations

from erp.db import erp_alias

from datetime import date as date_cls
from datetime import timedelta
from decimal import Decimal, InvalidOperation

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from erp.accounting_models import (
    GlAccount,
    JournalEntry,
    JournalLine,
    Treasury,
    TreasuryMovement,
)
from erp.banking_models import BankAccount, BankAccountMovement
from erp.cash_voucher_models import CashVoucher
from erp.models import User
from erp.services import accounting_treasury as treasury_service
from erp.services import banking as banking_service
from erp.services import catalog as catalog_service
from erp.services.accounting_vouchers import ensure_default_treasuries

_USING = erp_alias()
_KINDS = {k for k, _ in CashVoucher.Kind.choices}
_PREFIX = {
    CashVoucher.Kind.OWNER_WITHDRAWAL: "OWD",
    CashVoucher.Kind.OWNER_DEPOSIT: "OWP",
    CashVoucher.Kind.BANK_DEPOSIT: "BDP",
}


def _money(value) -> Decimal:
    try:
        amount = Decimal(str(value)).quantize(Decimal("0.01"))
    except (InvalidOperation, TypeError, ValueError):
        raise ValidationError("المبلغ غير صالح.")
    if amount <= 0:
        raise ValidationError("المبلغ يجب أن يكون أكبر من صفر.")
    return amount


def _parse_date(value) -> date_cls:
    if not value:
        return timezone.localdate()
    if isinstance(value, date_cls):
        return value
    try:
        return date_cls.fromisoformat(str(value)[:10])
    except ValueError:
        raise ValidationError("تاريخ غير صالح.")


def _gl(code: str, name_ar: str, name_en: str, account_type: str) -> GlAccount:
    row, _ = GlAccount.objects.using(_USING).get_or_create(
        code=code,
        defaults={
            "name_ar": name_ar,
            "name_en": name_en,
            "account_type": account_type,
            "is_active": True,
        },
    )
    return row


def _owner_capital_gl() -> GlAccount:
    return _gl("3100", "رأس المال - الحساب الجاري للمالك", "Owner capital", GlAccount.AccountType.EQUITY)


def _owner_drawings_gl() -> GlAccount:
    return _gl("3200", "مسحوبات المالك", "Owner drawings", GlAccount.AccountType.EQUITY)


def _bank_default_gl() -> GlAccount:
    return _gl("1110", "البنك", "Bank", GlAccount.AccountType.ASSET)


def _default_cash_treasury() -> Treasury:
    ensure_default_treasuries()
    row = (
        Treasury.objects.using(_USING)
        .filter(kind=Treasury.TreasuryKind.CASH, is_active=True)
        .select_related("gl_account")
        .order_by("code")
        .first()
    )
    if not row:
        raise ValidationError("لا توجد خزينة نقدية معرّفة.")
    return row


def _resolve_treasury(treasury_id) -> Treasury:
    if not treasury_id:
        return _default_cash_treasury()
    try:
        return (
            Treasury.objects.using(_USING)
            .select_related("gl_account")
            .get(pk=treasury_id, is_active=True)
        )
    except Treasury.DoesNotExist:
        raise ValidationError("الخزينة غير موجودة.")


def _resolve_bank_account(account_id) -> BankAccount:
    if not account_id:
        raise ValidationError("اختر الحساب البنكي.")
    try:
        return (
            BankAccount.objects.using(_USING)
            .select_related("bank", "gl_account")
            .get(pk=account_id, is_active=True)
        )
    except BankAccount.DoesNotExist:
        raise ValidationError("الحساب البنكي غير موجود.")


def _bank_gl(account: BankAccount) -> GlAccount:
    return account.gl_account or _bank_default_gl()


def _vault_movement(*, treasury: Treasury, mtype: str, amount: Decimal, when, notes: str, user):
    movement = treasury_service.create_treasury_movement(
        data={
            "movement_date": when,
            "movement_type": mtype,
            "treasury": str(treasury.pk),
            "amount": str(amount),
            "notes": notes,
        },
        user=user,
    )
    return treasury_service.post_treasury_movement(movement.pk, user)


def _bank_movement(*, account: BankAccount, mtype: str, amount: Decimal, when, notes: str, user):
    return banking_service.create_account_movement(
        data={
            "bank_account": str(account.pk),
            "movement_type": mtype,
            "movement_date": when,
            "amount": str(amount),
            "notes": notes,
        },
        user=user,
        post=True,
    )


def _post_journal(*, voucher: CashVoucher, debit: GlAccount, credit: GlAccount, memo: str, user):
    code = catalog_service._next_code("JE", JournalEntry)
    now = timezone.now()
    journal = JournalEntry.objects.using(_USING).create(
        code=code,
        entry_date=voucher.voucher_date,
        description=f"{memo} — {voucher.code}",
        status=JournalEntry.Status.POSTED,
        entry_kind=JournalEntry.EntryKind.SYSTEM,
        source_type="cash_voucher",
        source_id=voucher.pk,
        total_debit=voucher.amount,
        total_credit=voucher.amount,
        posted_at=now,
        approved_by=user,
        approved_at=now,
        created_by=user,
    )
    JournalLine.objects.using(_USING).create(
        journal=journal,
        gl_account=debit,
        debit=voucher.amount,
        credit=Decimal("0"),
        line_order=1,
        memo=memo,
    )
    JournalLine.objects.using(_USING).create(
        journal=journal,
        gl_account=credit,
        debit=Decimal("0"),
        credit=voucher.amount,
        line_order=2,
        memo=memo,
    )
    return journal


def _source_label(v: CashVoucher) -> str:
    if v.kind == CashVoucher.Kind.BANK_DEPOSIT:
        return v.bank_account.name_ar if v.bank_account else ""
    if v.channel == CashVoucher.Channel.BANK:
        return v.bank_account.name_ar if v.bank_account else "حساب بنكي"
    return v.treasury.name_ar if v.treasury else "خزينة"


def _serialize(v: CashVoucher) -> dict:
    bank = v.bank_account
    return {
        "id": str(v.pk),
        "code": v.code,
        "kind": v.kind,
        "voucher_date": v.voucher_date.isoformat(),
        "party_name": v.party_name,
        "amount": str(v.amount),
        "channel": v.channel,
        "treasury": str(v.treasury_id) if v.treasury_id else None,
        "treasury_name": v.treasury.name_ar if v.treasury else "",
        "bank_account": str(v.bank_account_id) if v.bank_account_id else None,
        "bank_account_name": bank.name_ar if bank else "",
        "bank_name": bank.bank.name_ar if bank and bank.bank else "",
        "is_wallet_transfer": v.is_wallet_transfer,
        "wallet_name": v.wallet_name,
        "is_insta": v.is_insta,
        "insta_account": v.insta_account,
        "notes": v.notes,
        "status": v.status,
        "location_label": _source_label(v),
        "created_by_name": (
            (v.created_by.full_name or v.created_by.username) if v.created_by else None
        ),
        "created_at": v.created_at.isoformat() if v.created_at else None,
    }


def _qs():
    return CashVoucher.objects.using(_USING).select_related(
        "treasury", "bank_account__bank", "created_by"
    )


def list_vouchers(*, kind: str) -> list[dict]:
    if kind not in _KINDS:
        raise ValidationError("نوع السند غير معروف.")
    return [_serialize(v) for v in _qs().filter(kind=kind).order_by("-voucher_date", "-created_at")[:500]]


def get_voucher(pk) -> dict:
    try:
        return _serialize(_qs().get(pk=pk))
    except CashVoucher.DoesNotExist:
        raise ValidationError("السند غير موجود.")


def voucher_meta() -> dict:
    # GET-safe: do not auto-seed treasuries/COA — return whatever exists.
    treasuries = [
        {
            "id": str(t.pk),
            "code": t.code,
            "name_ar": t.name_ar,
            "kind": t.kind,
            "balance": str(treasury_service.treasury_balance(t.pk)),
        }
        for t in Treasury.objects.using(_USING).filter(is_active=True).order_by("code")
    ]
    accounts = [
        {
            "id": str(a.pk),
            "code": a.code,
            "name_ar": a.name_ar,
            "bank_name": a.bank.name_ar if a.bank else "",
            "balance": str(banking_service._account_balance(a.pk)),
        }
        for a in BankAccount.objects.using(_USING)
        .select_related("bank")
        .filter(is_active=True)
        .order_by("code")
    ]
    # ملاك النظام فقط (User.is_owner) — لا نخلط بأسماء وهمية من سندات قديمة
    owners: set[str] = set()
    for u in User.objects.using(_USING).filter(is_owner=True, is_active=True):
        name = (u.full_name or u.username or "").strip()
        if name:
            owners.add(name)
    return {
        "treasuries": treasuries,
        "bank_accounts": accounts,
        "owners": sorted(owners),
    }


@transaction.atomic(using=_USING)
def create_voucher(*, data: dict, user) -> dict:
    kind = data.get("kind")
    if kind not in _KINDS:
        raise ValidationError("نوع السند غير معروف.")
    amount = _money(data.get("amount"))
    when = _parse_date(data.get("voucher_date"))
    notes = (data.get("notes") or "").strip()
    party = (data.get("party_name") or "").strip()

    if kind in (CashVoucher.Kind.OWNER_WITHDRAWAL, CashVoucher.Kind.OWNER_DEPOSIT) and not party:
        raise ValidationError("اختر المالك.")

    channel = data.get("channel") or CashVoucher.Channel.VAULT
    treasury = None
    account = None
    tmove = None
    bmove = None

    if kind == CashVoucher.Kind.BANK_DEPOSIT:
        channel = CashVoucher.Channel.BANK
        treasury = _resolve_treasury(data.get("treasury"))
        account = _resolve_bank_account(data.get("bank_account"))
    elif channel == CashVoucher.Channel.BANK:
        account = _resolve_bank_account(data.get("bank_account"))
    else:
        channel = CashVoucher.Channel.VAULT
        treasury = _resolve_treasury(data.get("treasury"))

    # منع الحفظ المتكرر لنفس السند خلال ثوانٍ (ضغط زر الحفظ عدة مرات)
    if kind in (CashVoucher.Kind.OWNER_WITHDRAWAL, CashVoucher.Kind.OWNER_DEPOSIT, CashVoucher.Kind.BANK_DEPOSIT):
        recent = (
            CashVoucher.objects.using(_USING)
            .filter(
                kind=kind,
                party_name=party,
                amount=amount,
                voucher_date=when,
                channel=channel,
                notes=notes,
                created_by=user,
                created_at__gte=timezone.now() - timedelta(seconds=10),
            )
            .order_by("-created_at")
            .first()
        )
        if recent:
            return get_voucher(recent.pk)

    code = catalog_service._next_code(_PREFIX[kind], CashVoucher)
    voucher = CashVoucher.objects.using(_USING).create(
        code=code,
        kind=kind,
        voucher_date=when,
        party_name=party,
        amount=amount,
        channel=channel,
        treasury=treasury,
        bank_account=account,
        is_wallet_transfer=bool(data.get("is_wallet_transfer")),
        wallet_name=(data.get("wallet_name") or "").strip(),
        is_insta=bool(data.get("is_insta")),
        insta_account=(data.get("insta_account") or "").strip(),
        notes=notes,
        created_by=user,
    )

    label = {
        CashVoucher.Kind.OWNER_WITHDRAWAL: "مسحوبات مالك",
        CashVoucher.Kind.OWNER_DEPOSIT: "إيداع من مالك",
        CashVoucher.Kind.BANK_DEPOSIT: "إيداع بنكي",
    }[kind]
    note_text = f"{label} {code}" + (f" — {party}" if party else "")

    M = TreasuryMovement.MovementType
    B = BankAccountMovement.MovementType

    if kind == CashVoucher.Kind.OWNER_WITHDRAWAL:
        if channel == CashVoucher.Channel.BANK:
            bmove = _bank_movement(account=account, mtype=B.WITHDRAWAL, amount=amount, when=when, notes=note_text, user=user)
            source_gl = _bank_gl(account)
        else:
            tmove = _vault_movement(treasury=treasury, mtype=M.WITHDRAWAL, amount=amount, when=when, notes=note_text, user=user)
            source_gl = treasury.gl_account
        journal = _post_journal(voucher=voucher, debit=_owner_drawings_gl(), credit=source_gl, memo=note_text, user=user)
    elif kind == CashVoucher.Kind.OWNER_DEPOSIT:
        if channel == CashVoucher.Channel.BANK:
            bmove = _bank_movement(account=account, mtype=B.DEPOSIT, amount=amount, when=when, notes=note_text, user=user)
            dest_gl = _bank_gl(account)
        else:
            tmove = _vault_movement(treasury=treasury, mtype=M.DEPOSIT, amount=amount, when=when, notes=note_text, user=user)
            dest_gl = treasury.gl_account
        journal = _post_journal(voucher=voucher, debit=dest_gl, credit=_owner_capital_gl(), memo=note_text, user=user)
    else:
        tmove = _vault_movement(treasury=treasury, mtype=M.WITHDRAWAL, amount=amount, when=when, notes=note_text, user=user)
        bmove = _bank_movement(account=account, mtype=B.DEPOSIT, amount=amount, when=when, notes=note_text, user=user)
        journal = _post_journal(voucher=voucher, debit=_bank_gl(account), credit=treasury.gl_account, memo=note_text, user=user)

    voucher.journal_entry = journal
    voucher.treasury_movement_id = tmove.pk if tmove else None
    voucher.bank_movement_id = bmove.pk if bmove else None
    voucher.save(using=_USING, update_fields=["journal_entry", "treasury_movement_id", "bank_movement_id"])
    return get_voucher(voucher.pk)


@transaction.atomic(using=_USING)
def update_voucher(pk, *, data: dict) -> dict:
    """تعديل بيانات وصفية فقط — القيم المالية مقفلة بعد الترحيل."""
    try:
        voucher = CashVoucher.objects.using(_USING).select_for_update().get(pk=pk)
    except CashVoucher.DoesNotExist:
        raise ValidationError("السند غير موجود.")
    if voucher.status != CashVoucher.Status.POSTED:
        raise ValidationError("لا يمكن تعديل سند ملغى.")
    fields = []
    if "party_name" in data and voucher.kind != CashVoucher.Kind.BANK_DEPOSIT:
        name = (data.get("party_name") or "").strip()
        if not name:
            raise ValidationError("اختر المالك.")
        voucher.party_name = name
        fields.append("party_name")
    if "notes" in data:
        voucher.notes = (data.get("notes") or "").strip()
        fields.append("notes")
    if "voucher_date" in data and data.get("voucher_date"):
        voucher.voucher_date = _parse_date(data.get("voucher_date"))
        fields.append("voucher_date")
    if fields:
        voucher.save(using=_USING, update_fields=fields)
    return get_voucher(voucher.pk)


@transaction.atomic(using=_USING)
def cancel_voucher(pk, *, user) -> dict:
    """إلغاء السند بعكس الحركات وإبطال القيد."""
    try:
        voucher = (
            CashVoucher.objects.using(_USING)
            .select_for_update(of=("self",))
            .select_related("treasury__gl_account", "bank_account")
            .get(pk=pk)
        )
    except CashVoucher.DoesNotExist:
        raise ValidationError("السند غير موجود.")
    if voucher.status == CashVoucher.Status.CANCELLED:
        raise ValidationError("السند ملغى بالفعل.")

    when = timezone.localdate()
    note = f"إلغاء {voucher.code}"
    M = TreasuryMovement.MovementType
    B = BankAccountMovement.MovementType

    if voucher.treasury_movement_id and voucher.treasury:
        orig = TreasuryMovement.objects.using(_USING).get(pk=voucher.treasury_movement_id)
        reverse = M.DEPOSIT if orig.movement_type in (M.WITHDRAWAL, M.PAYMENT) else M.WITHDRAWAL
        _vault_movement(treasury=voucher.treasury, mtype=reverse, amount=voucher.amount, when=when, notes=note, user=user)
    if voucher.bank_movement_id and voucher.bank_account:
        orig_b = BankAccountMovement.objects.using(_USING).get(pk=voucher.bank_movement_id)
        reverse_b = B.WITHDRAWAL if orig_b.movement_type == B.DEPOSIT else B.DEPOSIT
        _bank_movement(account=voucher.bank_account, mtype=reverse_b, amount=voucher.amount, when=when, notes=note, user=user)

    if voucher.journal_entry_id:
        JournalEntry.objects.using(_USING).filter(pk=voucher.journal_entry_id).update(
            status=JournalEntry.Status.VOID
        )
    voucher.status = CashVoucher.Status.CANCELLED
    voucher.save(using=_USING, update_fields=["status"])
    return get_voucher(voucher.pk)
