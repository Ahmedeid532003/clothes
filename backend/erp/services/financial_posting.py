"""ترحيل مالي آلي موحّد — قيود نظامية مع Idempotency عبر source_type/source_id."""

from __future__ import annotations

from decimal import Decimal

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from erp.accounting_models import GlAccount, JournalEntry, JournalLine, Treasury, TreasuryMovement
from erp.db import erp_alias
from erp.services import catalog as catalog_service

_USING = erp_alias()
_QUANT = Decimal("0.01")


def _gl(code: str, name_ar: str, account_type: str) -> GlAccount:
    row, _ = GlAccount.objects.using(_USING).get_or_create(
        code=code,
        defaults={
            "name_ar": name_ar,
            "name_en": name_ar,
            "account_type": account_type,
            "is_active": True,
        },
    )
    return row


def sales_gl() -> GlAccount:
    return _gl("4100", "مبيعات", GlAccount.AccountType.REVENUE)


def sales_vat_gl() -> GlAccount:
    return _gl("2150", "ضريبة مبيعات مستحقة", GlAccount.AccountType.LIABILITY)


def ar_gl() -> GlAccount:
    return _gl("1200", "عملاء", GlAccount.AccountType.ASSET)


def ap_gl() -> GlAccount:
    return _gl("2100", "موردين", GlAccount.AccountType.LIABILITY)


def cash_gl() -> GlAccount:
    return _gl("1100", "الخزنة النقدية", GlAccount.AccountType.ASSET)


def bank_gl() -> GlAccount:
    return _gl("1110", "البنك", GlAccount.AccountType.ASSET)


def wallet_gl() -> GlAccount:
    return _gl("1120", "محفظة إلكترونية", GlAccount.AccountType.ASSET)


def customer_deposit_gl() -> GlAccount:
    return _gl("2300", "عربونات عملاء", GlAccount.AccountType.LIABILITY)


def payroll_expense_gl() -> GlAccount:
    return _gl("5140", "رواتب وأجور", GlAccount.AccountType.EXPENSE)


def employee_advance_gl() -> GlAccount:
    return _gl("1210", "سلف موظفين", GlAccount.AccountType.ASSET)


def notes_payable_gl() -> GlAccount:
    return _gl("2130", "أوراق دفع", GlAccount.AccountType.LIABILITY)


def find_posted_je(*, source_type: str, source_id) -> JournalEntry | None:
    if not source_id:
        return None
    return (
        JournalEntry.objects.using(_USING)
        .filter(
            source_type=source_type,
            source_id=source_id,
            status=JournalEntry.Status.POSTED,
        )
        .first()
    )


def create_posted_system_je(
    *,
    source_type: str,
    source_id,
    entry_date,
    description: str,
    lines: list[dict],
    user,
    branch_id=None,
) -> JournalEntry | None:
    """
    lines: [{gl, debit, credit, memo}]
    يرجع القيد الموجود إن وُجد (idempotent) أو ينشئ قيداً مرحّلاً متوازناً.
    """
    existing = find_posted_je(source_type=source_type, source_id=source_id)
    if existing:
        return existing

    cleaned: list[dict] = []
    total_d = Decimal("0")
    total_c = Decimal("0")
    for ln in lines:
        d = Decimal(str(ln.get("debit") or 0)).quantize(_QUANT)
        c = Decimal(str(ln.get("credit") or 0)).quantize(_QUANT)
        if d == 0 and c == 0:
            continue
        if d < 0 or c < 0:
            raise ValidationError("قيم القيد يجب أن تكون موجبة.")
        if d > 0 and c > 0:
            raise ValidationError("السطر لا يمكن أن يكون مديناً ودائناً معاً.")
        cleaned.append(
            {
                "gl": ln["gl"],
                "debit": d,
                "credit": c,
                "memo": (ln.get("memo") or "").strip(),
            }
        )
        total_d += d
        total_c += c

    if not cleaned or total_d <= 0:
        return None
    if total_d.quantize(_QUANT) != total_c.quantize(_QUANT):
        raise ValidationError(f"قيد آلي غير متوازن — مدين {total_d} ≠ دائن {total_c}.")

    je_code = catalog_service._next_code("JE", JournalEntry)
    journal = JournalEntry.objects.using(_USING).create(
        code=je_code,
        entry_date=entry_date,
        description=description[:500],
        status=JournalEntry.Status.POSTED,
        entry_kind=JournalEntry.EntryKind.SYSTEM,
        source_type=source_type,
        source_id=source_id,
        branch_id=branch_id,
        total_debit=total_d,
        total_credit=total_c,
        posted_at=timezone.now(),
        approved_by=user,
        approved_at=timezone.now(),
        created_by=user,
    )
    for i, ln in enumerate(cleaned, start=1):
        JournalLine.objects.using(_USING).create(
            journal=journal,
            gl_account=ln["gl"],
            debit=ln["debit"],
            credit=ln["credit"],
            line_order=i,
            memo=ln["memo"],
        )
    return journal


def resolve_treasury_for_method(payment_method: str) -> Treasury:
    from erp.services.accounting_vouchers import ensure_default_treasuries

    ensure_default_treasuries()
    method = (payment_method or "cash").lower()
    if method in ("bank", "bank_account", "card"):
        kind = Treasury.TreasuryKind.BANK
    elif method in ("wallet",):
        kind = Treasury.TreasuryKind.E_WALLET
    else:
        kind = Treasury.TreasuryKind.CASH
    treasury = (
        Treasury.objects.using(_USING)
        .filter(kind=kind, is_active=True)
        .order_by("code")
        .first()
    )
    if not treasury:
        treasury = (
            Treasury.objects.using(_USING)
            .filter(kind=Treasury.TreasuryKind.CASH, is_active=True)
            .order_by("code")
            .first()
        )
    if not treasury:
        raise ValidationError("لا توجد خزينة نشطة للترحيل المالي.")
    return treasury


def gl_for_payment_method(payment_method: str) -> GlAccount:
    method = (payment_method or "cash").lower()
    if method in ("bank", "bank_account", "card"):
        return bank_gl()
    if method == "wallet":
        return wallet_gl()
    if method in ("credit", "installment"):
        return ar_gl()
    if method == "reserved":
        return customer_deposit_gl()
    if method in ("cheque", "promissory_note", "other_papers"):
        return notes_payable_gl()
    return cash_gl()


def post_treasury_payment(
    *,
    amount: Decimal,
    payment_method: str,
    user,
    notes: str,
    branch_id=None,
    movement_date=None,
) -> None:
    """صرف من الخزينة — يفشل بصوت عالٍ إن الرصيد غير كافٍ (عبر post_treasury_movement)."""
    amount = Decimal(str(amount)).quantize(_QUANT)
    if amount <= 0:
        return
    from erp.services import accounting_treasury as treasury_service

    treasury = resolve_treasury_for_method(payment_method)
    # Fail fast BEFORE any writes — Turso patches commit statements immediately,
    # so a late ValidationError cannot roll back an already-approved payment.
    bal = treasury_service.treasury_balance(treasury.pk)
    if bal < amount:
        raise ValidationError(f"رصيد الحساب غير كافٍ. الرصيد الحالي: {bal}")

    # Idempotency soft-check: same notes already posted
    exists = (
        TreasuryMovement.objects.using(_USING)
        .filter(
            status=TreasuryMovement.Status.POSTED,
            movement_type=TreasuryMovement.MovementType.PAYMENT,
            notes=notes,
            amount=amount,
        )
        .exists()
    )
    if exists:
        return
    movement = treasury_service.create_treasury_movement(
        data={
            "movement_date": movement_date or timezone.localdate(),
            "movement_type": TreasuryMovement.MovementType.PAYMENT,
            "treasury": str(treasury.pk),
            "amount": str(amount),
            "branch": str(branch_id) if branch_id else None,
            "notes": notes,
        },
        user=user,
    )
    try:
        treasury_service.post_treasury_movement(movement.pk, user)
    except Exception:
        # Best-effort cleanup of orphan draft created under immediate-write Turso.
        TreasuryMovement.objects.using(_USING).filter(
            pk=movement.pk,
            status__in=(
                TreasuryMovement.Status.DRAFT,
                TreasuryMovement.Status.PENDING_APPROVAL,
            ),
        ).delete()
        raise


def post_treasury_receipt(
    *,
    amount: Decimal,
    payment_method: str,
    user,
    notes: str,
    branch_id=None,
    movement_date=None,
) -> None:
    amount = Decimal(str(amount)).quantize(_QUANT)
    if amount <= 0:
        return
    from erp.services import accounting_treasury as treasury_service

    treasury = resolve_treasury_for_method(payment_method)
    exists = (
        TreasuryMovement.objects.using(_USING)
        .filter(
            status=TreasuryMovement.Status.POSTED,
            movement_type=TreasuryMovement.MovementType.RECEIPT,
            notes=notes,
            amount=amount,
        )
        .exists()
    )
    if exists:
        return
    movement = treasury_service.create_treasury_movement(
        data={
            "movement_date": movement_date or timezone.localdate(),
            "movement_type": TreasuryMovement.MovementType.RECEIPT,
            "treasury": str(treasury.pk),
            "amount": str(amount),
            "branch": str(branch_id) if branch_id else None,
            "notes": notes,
        },
        user=user,
    )
    treasury_service.post_treasury_movement(movement.pk, user)


@transaction.atomic(using=_USING)
def post_pos_sale_journal(*, sale, payment_amounts: dict[str, Decimal], user) -> JournalEntry | None:
    """إيراد بيع POS: مدين طرق التحصيل / دائن مبيعات + ضريبة."""
    from erp.sale_models import Sale

    if find_posted_je(source_type="pos_sale", source_id=sale.pk):
        return find_posted_je(source_type="pos_sale", source_id=sale.pk)

    total = Decimal(str(sale.total or 0)).quantize(_QUANT)
    if total <= 0:
        return None

    tax = Decimal(str(sale.tax_amount or 0)).quantize(_QUANT)
    revenue = (total - tax).quantize(_QUANT)
    lines: list[dict] = []

    # Payment splits — installment down payment amounts already in payment_amounts
    paid_rows = {
        method: Decimal(str(amt)).quantize(_QUANT)
        for method, amt in (payment_amounts or {}).items()
        if Decimal(str(amt)) > 0
    }
    if not paid_rows:
        # Fallback single method
        method = sale.payment_method or Sale.PaymentMethod.CASH
        if method == Sale.PaymentMethod.MIXED:
            method = Sale.PaymentMethod.CASH
        paid_rows = {method: total}

    paid_sum = sum(paid_rows.values(), Decimal("0")).quantize(_QUANT)
    # Credit / installment remainder → AR
    if paid_sum < total:
        ar_amt = (total - paid_sum).quantize(_QUANT)
        paid_rows[Sale.PaymentMethod.CREDIT] = (
            paid_rows.get(Sale.PaymentMethod.CREDIT, Decimal("0")) + ar_amt
        )

    for method, amt in paid_rows.items():
        if amt <= 0:
            continue
        lines.append(
            {
                "gl": gl_for_payment_method(method),
                "debit": amt,
                "credit": Decimal("0"),
                "memo": f"{sale.code} — {method}",
            }
        )

    if revenue > 0:
        lines.append(
            {
                "gl": sales_gl(),
                "debit": Decimal("0"),
                "credit": revenue,
                "memo": sale.code,
            }
        )
    if tax > 0:
        lines.append(
            {
                "gl": sales_vat_gl(),
                "debit": Decimal("0"),
                "credit": tax,
                "memo": f"ضريبة {sale.code}",
            }
        )

    return create_posted_system_je(
        source_type="pos_sale",
        source_id=sale.pk,
        entry_date=timezone.localdate(),
        description=f"إيراد مبيعات — {sale.code}",
        lines=lines,
        user=user,
        branch_id=sale.branch_id,
    )


@transaction.atomic(using=_USING)
def post_sale_return_journal(*, sale_return, user) -> JournalEntry | None:
    """عكس أثر مردود البيع محاسبياً."""
    if find_posted_je(source_type="sale_return", source_id=sale_return.pk):
        return find_posted_je(source_type="sale_return", source_id=sale_return.pk)

    total = Decimal(str(sale_return.total or 0)).quantize(_QUANT)
    if total <= 0:
        return None
    tax = Decimal(str(sale_return.tax_amount or 0)).quantize(_QUANT)
    revenue = (total - tax).quantize(_QUANT)

    from erp.sale_models import SaleReturn

    refund = sale_return.refund_method or SaleReturn.RefundMethod.CASH
    if refund == SaleReturn.RefundMethod.CUSTOMER_ACCOUNT:
        credit_gl = ar_gl()
    elif refund == SaleReturn.RefundMethod.BANK:
        credit_gl = bank_gl()
    elif refund == SaleReturn.RefundMethod.WALLET:
        credit_gl = wallet_gl()
    else:
        credit_gl = cash_gl()

    lines: list[dict] = []
    if revenue > 0:
        lines.append(
            {
                "gl": sales_gl(),
                "debit": revenue,
                "credit": Decimal("0"),
                "memo": f"مردود {sale_return.code}",
            }
        )
    if tax > 0:
        lines.append(
            {
                "gl": sales_vat_gl(),
                "debit": tax,
                "credit": Decimal("0"),
                "memo": f"ضريبة مردود {sale_return.code}",
            }
        )
    lines.append(
        {
            "gl": credit_gl,
            "debit": Decimal("0"),
            "credit": total,
            "memo": sale_return.code,
        }
    )
    return create_posted_system_je(
        source_type="sale_return",
        source_id=sale_return.pk,
        entry_date=timezone.localdate(),
        description=f"مردود مبيعات — {sale_return.code}",
        lines=lines,
        user=user,
        branch_id=sale_return.branch_id,
    )


def _sale_return_journal_count(sale_return_id) -> int:
    if not sale_return_id:
        return 0
    return (
        JournalEntry.objects.using(_USING)
        .filter(source_id=sale_return_id, source_type__startswith="sale_return")
        .count()
    )


def _sale_return_credit_gl(sale_return):
    from erp.sale_models import SaleReturn

    refund = sale_return.refund_method or SaleReturn.RefundMethod.CASH
    if refund == SaleReturn.RefundMethod.CUSTOMER_ACCOUNT:
        return ar_gl()
    if refund == SaleReturn.RefundMethod.BANK:
        return bank_gl()
    if refund == SaleReturn.RefundMethod.WALLET:
        return wallet_gl()
    return cash_gl()


@transaction.atomic(using=_USING)
def reverse_sale_return_journal(*, sale_return, user) -> JournalEntry | None:
    """قيد عكسي لأثر مردود البيع الحالي."""
    if not JournalEntry.objects.using(_USING).filter(
        source_id=sale_return.pk,
        source_type__startswith="sale_return",
        status=JournalEntry.Status.POSTED,
    ).exists():
        return None
    total = Decimal(str(sale_return.total or 0)).quantize(_QUANT)
    if total <= 0:
        return None
    tax = Decimal(str(sale_return.tax_amount or 0)).quantize(_QUANT)
    revenue = (total - tax).quantize(_QUANT)
    credit_gl = _sale_return_credit_gl(sale_return)
    lines: list[dict] = [
        {
            "gl": credit_gl,
            "debit": total,
            "credit": Decimal("0"),
            "memo": sale_return.code,
        }
    ]
    if revenue > 0:
        lines.append(
            {
                "gl": sales_gl(),
                "debit": Decimal("0"),
                "credit": revenue,
                "memo": f"عكس مردود {sale_return.code}",
            }
        )
    if tax > 0:
        lines.append(
            {
                "gl": sales_vat_gl(),
                "debit": Decimal("0"),
                "credit": tax,
                "memo": f"عكس ضريبة مردود {sale_return.code}",
            }
        )
    n = _sale_return_journal_count(sale_return.pk)
    return create_posted_system_je(
        source_type=f"sale_return_v{n}"[:40],
        source_id=sale_return.pk,
        entry_date=timezone.localdate(),
        description=f"عكس مردود مبيعات — {sale_return.code}",
        lines=lines,
        user=user,
        branch_id=sale_return.branch_id,
    )


@transaction.atomic(using=_USING)
def repost_sale_return_journal(*, sale_return, user) -> JournalEntry | None:
    """إعادة ترحيل قيد المردود بعد التعديل."""
    total = Decimal(str(sale_return.total or 0)).quantize(_QUANT)
    if total <= 0:
        return None
    tax = Decimal(str(sale_return.tax_amount or 0)).quantize(_QUANT)
    revenue = (total - tax).quantize(_QUANT)
    credit_gl = _sale_return_credit_gl(sale_return)
    lines: list[dict] = []
    if revenue > 0:
        lines.append(
            {
                "gl": sales_gl(),
                "debit": revenue,
                "credit": Decimal("0"),
                "memo": f"مردود {sale_return.code}",
            }
        )
    if tax > 0:
        lines.append(
            {
                "gl": sales_vat_gl(),
                "debit": tax,
                "credit": Decimal("0"),
                "memo": f"ضريبة مردود {sale_return.code}",
            }
        )
    lines.append(
        {
            "gl": credit_gl,
            "debit": Decimal("0"),
            "credit": total,
            "memo": sale_return.code,
        }
    )
    n = _sale_return_journal_count(sale_return.pk)
    return create_posted_system_je(
        source_type=f"sale_return_p{n}"[:40],
        source_id=sale_return.pk,
        entry_date=timezone.localdate(),
        description=f"مردود مبيعات — {sale_return.code}",
        lines=lines,
        user=user,
        branch_id=sale_return.branch_id,
    )


@transaction.atomic(using=_USING)
def post_reservation_deposit_journal(*, reservation, user) -> JournalEntry | None:
    """عربون حجز: مدين نقدية / دائن التزام عربون."""
    amount = Decimal(str(reservation.deposit_amount or 0)).quantize(_QUANT)
    if amount <= 0:
        return None
    if find_posted_je(source_type="reservation_deposit", source_id=reservation.pk):
        return find_posted_je(source_type="reservation_deposit", source_id=reservation.pk)

    method = reservation.deposit_method or "cash"
    return create_posted_system_je(
        source_type="reservation_deposit",
        source_id=reservation.pk,
        entry_date=timezone.localdate(),
        description=f"عربون حجز — {reservation.code}",
        lines=[
            {
                "gl": gl_for_payment_method(method),
                "debit": amount,
                "credit": Decimal("0"),
                "memo": reservation.code,
            },
            {
                "gl": customer_deposit_gl(),
                "debit": Decimal("0"),
                "credit": amount,
                "memo": reservation.code,
            },
        ],
        user=user,
        branch_id=reservation.branch_id,
    )


@transaction.atomic(using=_USING)
def post_supplier_payment_financials(*, payment, user) -> JournalEntry | None:
    """دفع مورد معتمد: صرف خزينة (نقد/بنك/محفظة) + قيد مدين موردين."""
    if find_posted_je(source_type="supplier_payment", source_id=payment.pk):
        return find_posted_je(source_type="supplier_payment", source_id=payment.pk)

    amount = Decimal(str(payment.amount or 0)).quantize(_QUANT)
    if amount <= 0:
        return None

    method = payment.payment_method or "cash"
    paper_methods = {"cheque", "promissory_note", "other_papers"}
    if method not in paper_methods:
        post_treasury_payment(
            amount=amount,
            payment_method=method,
            user=user,
            notes=f"دفع مورد {payment.code}",
            movement_date=payment.payment_date,
        )

    credit_account = gl_for_payment_method(method)
    return create_posted_system_je(
        source_type="supplier_payment",
        source_id=payment.pk,
        entry_date=payment.payment_date,
        description=f"دفع مورد — {payment.code} — {payment.supplier.name_ar}",
        lines=[
            {
                "gl": ap_gl(),
                "debit": amount,
                "credit": Decimal("0"),
                "memo": payment.supplier.name_ar,
            },
            {
                "gl": credit_account,
                "debit": Decimal("0"),
                "credit": amount,
                "memo": payment.code,
            },
        ],
        user=user,
    )


@transaction.atomic(using=_USING)
def post_payroll_payment_financials(*, payment, user) -> JournalEntry | None:
    """صرف راتب/سلفة/منحة: خزينة + قيد مصروف أو سلفة."""
    if find_posted_je(source_type="payroll_payment", source_id=payment.pk):
        return find_posted_je(source_type="payroll_payment", source_id=payment.pk)

    amount = Decimal(str(payment.amount or 0)).quantize(_QUANT)
    if amount <= 0:
        return None

    code = (getattr(payment.payment_type, "code", "") or "").upper()
    name = (getattr(payment.payment_type, "name", "") or "").strip()
    is_advance = "سلف" in name or code in {"PT-02", "PT-04"} or bool(payment.advance_id)
    debit_gl = employee_advance_gl() if is_advance else payroll_expense_gl()

    post_treasury_payment(
        amount=amount,
        payment_method="cash",
        user=user,
        notes=f"صرف رواتب {payment.pk}",
        branch_id=payment.branch_id,
        movement_date=payment.payment_date,
    )

    emp_label = (
        getattr(payment.employee, "full_name", None)
        or getattr(payment.employee, "username", "")
        or str(payment.employee_id)
    )
    return create_posted_system_je(
        source_type="payroll_payment",
        source_id=payment.pk,
        entry_date=payment.payment_date,
        description=f"صرف {name or 'رواتب'} — {emp_label}",
        lines=[
            {
                "gl": debit_gl,
                "debit": amount,
                "credit": Decimal("0"),
                "memo": emp_label,
            },
            {
                "gl": cash_gl(),
                "debit": Decimal("0"),
                "credit": amount,
                "memo": name or "payroll",
            },
        ],
        user=user,
        branch_id=payment.branch_id,
    )


def bump_customer_balance(*, customer_id, delta: Decimal) -> None:
    if not customer_id:
        return
    from erp.customer_models import Customer

    delta = Decimal(str(delta)).quantize(_QUANT)
    if delta == 0:
        return
    customer = Customer.objects.using(_USING).select_for_update().get(pk=customer_id)
    customer.balance_due = max(
        (customer.balance_due or Decimal("0")) + delta,
        Decimal("0"),
    )
    customer.save(using=_USING, update_fields=["balance_due"])


def inventory_gl() -> GlAccount:
    return _gl("1300", "مخزون", GlAccount.AccountType.ASSET)


def inventory_variance_gl() -> GlAccount:
    return _gl("5300", "فروقات جرد", GlAccount.AccountType.EXPENSE)


@transaction.atomic(using=_USING)
def post_stock_count_journal(*, count, user) -> JournalEntry | None:
    """قيد تسوية جرد: زيادة مخزون مدين / عجز مصروف مدين مقابل دائن المخزون."""
    if find_posted_je(source_type="stock_count", source_id=count.pk):
        return find_posted_je(source_type="stock_count", source_id=count.pk)

    surplus_value = Decimal("0")
    shortage_value = Decimal("0")
    for line in count.lines.select_related("variant__product").all():
        delta = (line.counted_qty - line.system_qty).quantize(Decimal("0.001"))
        if delta == 0:
            continue
        product = getattr(line.variant, "product", None)
        unit = Decimal(
            str(
                getattr(product, "purchase_price", None)
                or 0
            )
        )
        value = (abs(delta) * unit).quantize(_QUANT)
        if delta > 0:
            surplus_value += value
        else:
            shortage_value += value

    if surplus_value <= 0 and shortage_value <= 0:
        return None

    lines: list[dict] = []
    if surplus_value > 0:
        lines.append(
            {
                "gl": inventory_gl(),
                "debit": surplus_value,
                "credit": Decimal("0"),
                "memo": f"زيادة جرد {count.code}",
            }
        )
        lines.append(
            {
                "gl": inventory_variance_gl(),
                "debit": Decimal("0"),
                "credit": surplus_value,
                "memo": f"زيادة جرد {count.code}",
            }
        )
    if shortage_value > 0:
        lines.append(
            {
                "gl": inventory_variance_gl(),
                "debit": shortage_value,
                "credit": Decimal("0"),
                "memo": f"عجز جرد {count.code}",
            }
        )
        lines.append(
            {
                "gl": inventory_gl(),
                "debit": Decimal("0"),
                "credit": shortage_value,
                "memo": f"عجز جرد {count.code}",
            }
        )

    return create_posted_system_je(
        source_type="stock_count",
        source_id=count.pk,
        entry_date=timezone.localdate(),
        description=f"تسوية جرد — {count.code}",
        lines=lines,
        user=user,
        branch_id=getattr(count, "branch_id", None),
    )


@transaction.atomic(using=_USING)
def post_cheque_pay_journal(*, cheque, user) -> JournalEntry | None:
    """قيد صرف/تحصيل شيك عند الدفع — idempotent."""
    if find_posted_je(source_type="cheque_pay", source_id=cheque.pk):
        return find_posted_je(source_type="cheque_pay", source_id=cheque.pk)

    amount = Decimal(str(cheque.pay_amount or cheque.amount or 0)).quantize(_QUANT)
    if amount <= 0:
        return None

    from erp.banking_models import Cheque

    is_payable = cheque.direction == Cheque.Direction.PAYABLE
    pay_source = (getattr(cheque, "pay_source", None) or "").strip().lower()
    money_side = cash_gl() if pay_source == "cash" else bank_gl()
    counter = ap_gl() if is_payable else ar_gl()
    # Payable: Dr AP Cr Cash/Bank | Receivable: Dr Cash/Bank Cr AR
    if is_payable:
        lines = [
            {"gl": counter, "debit": amount, "credit": Decimal("0"), "memo": cheque.party_name},
            {"gl": money_side, "debit": Decimal("0"), "credit": amount, "memo": cheque.cheque_number},
        ]
    else:
        lines = [
            {"gl": money_side, "debit": amount, "credit": Decimal("0"), "memo": cheque.cheque_number},
            {"gl": counter, "debit": Decimal("0"), "credit": amount, "memo": cheque.party_name},
        ]
    src_label = "خزينة" if pay_source == "cash" else "بنك"
    return create_posted_system_je(
        source_type="cheque_pay",
        source_id=cheque.pk,
        entry_date=cheque.pay_date or timezone.localdate(),
        description=f"صرف شيك ({src_label}) — {cheque.code} — {cheque.cheque_number}",
        lines=lines,
        user=user,
    )
