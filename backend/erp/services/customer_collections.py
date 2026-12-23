"""تحصيل دفعات العملاء (أفراد — أقساط / منشآت — دفعات) من شاشة سندات القبض."""

from __future__ import annotations

from erp.db import erp_alias

from decimal import Decimal, InvalidOperation

from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from erp.customer_models import Customer
from erp.receivable_models import (
    InstallmentLine,
    ReceivableInvoice,
    ReceivablePayment,
)
from erp.services import catalog as catalog_service
from erp.services import receivables as receivable_service
from erp.services.customers import log_customer_activity

_USING = erp_alias()
_Q = Decimal("0.01")
_ESTABLISHMENT_SLUGS = ("establishment", "shop")
_METHOD_MAP = {
    "cash": ReceivablePayment.Method.CASH,
    "visa": ReceivablePayment.Method.CARD,
    "card": ReceivablePayment.Method.CARD,
    "wallet_insta": ReceivablePayment.Method.BANK,
    "bank": ReceivablePayment.Method.BANK,
}


def _dec(value) -> Decimal:
    try:
        return Decimal(str(value or 0)).quantize(_Q)
    except (InvalidOperation, ValueError, TypeError):
        raise ValidationError("مبلغ غير صالح.")


def _customers_qs(kind: str):
    qs = Customer.objects.using(_USING).select_related("customer_type", "customer_group").filter(
        is_active=True
    )
    if kind == "establishment":
        return qs.filter(customer_type__slug__in=_ESTABLISHMENT_SLUGS)
    return qs.exclude(customer_type__slug__in=_ESTABLISHMENT_SLUGS)


def _last_payment_amount(customer_id) -> Decimal:
    row = (
        ReceivablePayment.objects.using(_USING)
        .filter(customer_id=customer_id)
        .order_by("payment_date", "created_at")
        .first()
    )
    return row.amount if row else Decimal("0")


def _next_installment_value(customer_id) -> Decimal:
    line = (
        InstallmentLine.objects.using(_USING)
        .filter(contract__customer_id=customer_id)
        .exclude(status__in=[InstallmentLine.Status.PAID, InstallmentLine.Status.CANCELLED])
        .order_by("due_date", "sequence")
        .first()
    )
    return line.balance if line else Decimal("0")


def _serialize_customer(c: Customer, kind: str) -> dict:
    current = (c.balance_due or Decimal("0")).quantize(_Q)
    last = _last_payment_amount(c.pk)
    value = _next_installment_value(c.pk) if kind == "individual" else last
    return {
        "id": str(c.pk),
        "code": c.code,
        "name_ar": c.name_ar,
        "name_en": c.name_en,
        "phone": c.phone,
        "whatsapp": c.whatsapp,
        "national_id": c.national_id,
        "group_name": c.customer_group.name_ar if c.customer_group else "",
        "type_name": c.customer_type.name_ar if c.customer_type else "",
        "notes": c.notes,
        "previous_balance": str((current + last).quantize(_Q)),
        "installment_value": str(value.quantize(_Q)),
        "current_balance": str(current),
    }


def list_collection_customers(*, kind: str, q: str = "") -> list[dict]:
    if kind not in ("individual", "establishment"):
        raise ValidationError("نوع غير معروف.")
    qs = _customers_qs(kind)
    q = (q or "").strip()
    if q:
        qs = qs.filter(
            Q(name_ar__icontains=q)
            | Q(name_en__icontains=q)
            | Q(code__icontains=q)
            | Q(phone__icontains=q)
            | Q(national_id__icontains=q)
            | Q(barcode__icontains=q)
        )
    return [_serialize_customer(c, kind) for c in qs.order_by("code")[:500]]


def _post_cash_receipt(*, amount: Decimal, user, customer_name: str) -> None:
    if amount <= 0:
        return
    from erp.accounting_models import ShiftMovement, Treasury, TreasuryMovement
    from erp.services import accounting_treasury as treasury_service
    from erp.services.accounting_vouchers import (
        ensure_default_treasuries,
        record_shift_movement_for_user,
    )

    ensure_default_treasuries()
    treasury = (
        Treasury.objects.using(_USING)
        .filter(kind=Treasury.TreasuryKind.CASH, is_active=True)
        .order_by("code")
        .first()
    )
    if not treasury:
        raise ValidationError("لا توجد خزينة نقدية نشطة — تعذر ترحيل تحصيل العميل.")
    movement = treasury_service.create_treasury_movement(
        data={
            "movement_date": timezone.localdate(),
            "movement_type": TreasuryMovement.MovementType.RECEIPT,
            "treasury": str(treasury.pk),
            "amount": str(amount),
            "notes": f"تحصيل دفعة عميل — {customer_name}",
        },
        user=user,
    )
    treasury_service.post_treasury_movement(movement.pk, user)
    record_shift_movement_for_user(
        user, ShiftMovement.MovementType.COLLECTION, amount, reference=movement.code
    )


def _allocate_invoices(customer: Customer, amount: Decimal) -> list[dict]:
    allocations = []
    remaining = amount
    invoices = (
        ReceivableInvoice.objects.using(_USING)
        .select_for_update()
        .filter(customer=customer)
        .exclude(status__in=[ReceivableInvoice.Status.PAID, ReceivableInvoice.Status.WRITTEN_OFF])
        .order_by("due_date", "code")
    )
    for inv in invoices:
        if remaining <= 0:
            break
        bal = inv.balance
        if bal <= 0:
            continue
        paid = min(remaining, bal).quantize(_Q)
        inv.amount_paid = (inv.amount_paid + paid).quantize(_Q)
        inv.status = (
            ReceivableInvoice.Status.PAID if inv.balance <= 0 else ReceivableInvoice.Status.PARTIAL
        )
        inv.save(using=_USING, update_fields=["amount_paid", "status", "updated_at"])
        allocations.append({"invoice_id": str(inv.pk), "amount": str(paid)})
        remaining -= paid
    return allocations


@transaction.atomic(using=_USING)
def collect_payments(*, customer_id, kind: str, payments: list[dict], user) -> dict:
    if kind not in ("individual", "establishment"):
        raise ValidationError("نوع غير معروف.")
    try:
        customer = Customer.objects.using(_USING).select_for_update().get(pk=customer_id)
    except Customer.DoesNotExist:
        raise ValidationError("العميل غير موجود.")
    rows = [p for p in (payments or []) if _dec(p.get("amount")) > 0]
    if not rows:
        raise ValidationError("أدخل قيمة التحصيل.")

    applied_total = Decimal("0")
    codes: list[str] = []
    for row in rows:
        amount = _dec(row.get("amount"))
        method = _METHOD_MAP.get(str(row.get("method") or "cash"), ReceivablePayment.Method.CASH)
        reference = (row.get("operation_number") or row.get("reference") or "").strip()
        note = (row.get("notes") or "").strip()
        ref = " | ".join(x for x in (reference, note) if x)[:120]

        if kind == "individual":
            try:
                res = receivable_service.collect_installment_payment(
                    customer_id=customer.pk,
                    amount=str(amount),
                    method=method,
                    reference=ref,
                    user=user,
                )
                applied_total += amount
                codes.append(res["code"])
                continue
            except ValidationError as exc:
                detail = " ".join(str(x) for x in (exc.detail if isinstance(exc.detail, list) else [exc.detail]))
                if "لا توجد أقساط" not in detail:
                    raise

        payment = ReceivablePayment.objects.using(_USING).create(
            code=catalog_service._next_code("ARP", ReceivablePayment),
            customer=customer,
            payment_date=timezone.localdate(),
            amount=amount,
            method=method,
            reference=ref,
            allocations=_allocate_invoices(customer, amount),
            created_by=user,
        )
        codes.append(payment.code)
        applied_total += amount
        if method == ReceivablePayment.Method.CASH:
            _post_cash_receipt(amount=amount, user=user, customer_name=customer.name_ar)

    customer.refresh_from_db(using=_USING)
    customer.balance_due = max(
        Decimal("0"), (customer.balance_due or Decimal("0")) - applied_total
    ).quantize(_Q)
    customer.total_collected = ((customer.total_collected or Decimal("0")) + applied_total).quantize(_Q)
    customer.last_activity_at = timezone.now()
    customer.save(
        using=_USING, update_fields=["balance_due", "total_collected", "last_activity_at"]
    )
    log_customer_activity(
        customer.pk, "payment_collected", f"تحصيل {applied_total} ({', '.join(codes)})", user
    )
    return {
        "codes": codes,
        "collected": str(applied_total),
        "customer": _serialize_customer(customer, kind),
    }
