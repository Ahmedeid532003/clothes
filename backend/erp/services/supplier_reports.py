"""تقارير الموردين — أرصدة، خصومات، دفعات."""

from __future__ import annotations

from collections import defaultdict
from decimal import Decimal

from django.db.models import Q, Sum

from erp.db import erp_alias
from erp.supplier_models import Supplier, SupplierAccountEntry, SupplierPayment

_USING = erp_alias()
_MONEY = Decimal("0.01")
_PAPER = {
    SupplierPayment.PaymentMethod.CHEQUE,
    SupplierPayment.PaymentMethod.PROMISSORY_NOTE,
    SupplierPayment.PaymentMethod.OTHER_PAPERS,
}


def _z(v: Decimal) -> str:
    return str(v.quantize(_MONEY))


def supplier_balances_report(
    *,
    supplier_group_id: str | None = None,
    supplier_type_id: str | None = None,
    q: str | None = None,
    limit: int = 500,
) -> dict:
    """بيانات وأرصدة الموردين — مدين/دائن/رصيد من قيود حساب المورد."""
    qs = (
        Supplier.objects.using(_USING)
        .filter(is_active=True)
        .select_related("supplier_group", "supplier_type", "supplier_category", "supplier_department")
        .order_by("code")
    )
    if supplier_group_id:
        qs = qs.filter(supplier_group_id=supplier_group_id)
    if supplier_type_id:
        qs = qs.filter(supplier_type_id=supplier_type_id)
    if q and q.strip():
        term = q.strip()
        qs = qs.filter(
            Q(name_ar__icontains=term) | Q(code__icontains=term) | Q(phone__icontains=term)
        )

    suppliers = list(qs[:limit])
    ids = [s.pk for s in suppliers]
    debit_map: dict = defaultdict(lambda: Decimal("0"))
    credit_map: dict = defaultdict(lambda: Decimal("0"))
    if ids:
        for row in (
            SupplierAccountEntry.objects.using(_USING)
            .filter(supplier_id__in=ids)
            .values("supplier_id", "entry_type")
            .annotate(total=Sum("amount"))
        ):
            amt = Decimal(str(row["total"] or 0))
            if row["entry_type"] == SupplierAccountEntry.EntryType.DEBIT:
                debit_map[row["supplier_id"]] += amt
            else:
                credit_map[row["supplier_id"]] += amt

    rows = []
    sum_debit = Decimal("0")
    sum_credit = Decimal("0")
    for s in suppliers:
        debit = debit_map[s.pk].quantize(_MONEY)
        credit = credit_map[s.pk].quantize(_MONEY)
        # كشف الحساب: credit (مشتريات) − debit (دفعات/خصم) = مستحق للمورد إن موجب
        balance = (credit - debit).quantize(_MONEY)
        sum_debit += debit
        sum_credit += credit
        rows.append(
            {
                "id": str(s.id),
                "code": s.code,
                "name_ar": s.name_ar,
                "name_en": s.name_en or s.name_ar,
                "phone": s.phone or "",
                "whatsapp": s.whatsapp or "",
                "contact_name": s.contact_name or "",
                "group_ar": s.supplier_group.name_ar if s.supplier_group_id else "",
                "type_ar": s.supplier_type.name_ar if s.supplier_type_id else "",
                "category_ar": s.supplier_category.name_ar if s.supplier_category_id else "",
                "department_ar": s.supplier_department.name_ar if s.supplier_department_id else "",
                "weekly_inventory_day": s.weekly_inventory_day or "",
                "debit": _z(debit),
                "credit": _z(credit),
                "balance": _z(balance),
                "balance_label": "دائن" if balance >= 0 else "مدين",
            }
        )

    closing = (sum_credit - sum_debit).quantize(_MONEY)
    return {
        "rows": rows,
        "count": len(rows),
        "summary": {
            "debit_total": _z(sum_debit),
            "credit_total": _z(sum_credit),
            "balance_total": _z(closing),
            "balance_label": "دائن" if closing >= 0 else "مدين",
        },
    }


def supplier_payments_report(
    *,
    supplier_id: str | None = None,
    date_from: str | None = None,
    date_to: str | None = None,
    payment_method: str | None = None,
    limit: int = 500,
) -> dict:
    qs = (
        SupplierPayment.objects.using(_USING)
        .filter(status=SupplierPayment.Status.APPROVED)
        .select_related("supplier")
        .order_by("-payment_date", "-created_at")
    )
    if supplier_id:
        qs = qs.filter(supplier_id=supplier_id)
    if date_from:
        qs = qs.filter(payment_date__gte=date_from)
    if date_to:
        qs = qs.filter(payment_date__lte=date_to)
    if payment_method:
        qs = qs.filter(payment_method=payment_method)

    cash = Decimal("0")
    papers = Decimal("0")
    rows = []
    for pay in qs[:limit]:
        amount = Decimal(str(pay.amount or 0)).quantize(_MONEY)
        is_paper = pay.payment_method in _PAPER
        if is_paper:
            papers += amount
        else:
            cash += amount
        rows.append(
            {
                "id": str(pay.id),
                "code": pay.code,
                "date": pay.payment_date.isoformat(),
                "supplier_id": str(pay.supplier_id),
                "supplier_name": pay.supplier.name_ar if pay.supplier_id else "",
                "amount": _z(amount),
                "payment_method": pay.payment_method,
                "is_paper": is_paper,
                "paper_cheque_number": pay.paper_cheque_number or "",
                "notes": pay.notes or "",
                "status": pay.status,
            }
        )
    return {
        "rows": rows,
        "count": len(rows),
        "summary": {
            "cash_total": _z(cash),
            "papers_total": _z(papers),
            "grand_total": _z(cash + papers),
        },
    }


def supplier_discounts_report(
    *,
    supplier_id: str | None = None,
    season_id: str | None = None,
    date_from: str | None = None,
    date_to: str | None = None,
    kind: str | None = None,
    limit: int = 500,
) -> dict:
    """خصم مورد / أوكازيون من قيود حساب المورد المرتبطة بتعديل أسعار."""
    qs = (
        SupplierAccountEntry.objects.using(_USING)
        .filter(price_adjustment__isnull=False)
        .select_related("supplier", "price_adjustment", "price_adjustment__season")
        .order_by("-created_at")
    )
    if supplier_id:
        qs = qs.filter(supplier_id=supplier_id)
    if season_id:
        qs = qs.filter(price_adjustment__season_id=season_id)
    if date_from:
        qs = qs.filter(created_at__date__gte=date_from)
    if date_to:
        qs = qs.filter(created_at__date__lte=date_to)

    okazion = Decimal("0")
    general = Decimal("0")
    rows = []
    for entry in qs[: limit * 2]:
        adj = entry.price_adjustment
        if not adj:
            continue
        is_okz = (adj.code or "").startswith("OKZ")
        if kind == "okazion" and not is_okz:
            continue
        if kind == "supplier" and is_okz:
            continue
        amount = Decimal(str(entry.amount or 0)).quantize(_MONEY)
        if is_okz:
            okazion += amount
        else:
            general += amount
        rows.append(
            {
                "id": str(entry.id),
                "date": entry.created_at.date().isoformat(),
                "document_code": adj.code,
                "supplier_id": str(entry.supplier_id),
                "supplier_name": entry.supplier.name_ar if entry.supplier_id else "",
                "season_id": str(adj.season_id) if adj.season_id else "",
                "season_name": adj.season.name_ar if adj.season_id else "",
                "kind": "okazion" if is_okz else "supplier",
                "kind_label": "أوكازيون" if is_okz else "خصم مورد",
                "amount": _z(amount),
                "notes": entry.notes or "",
            }
        )
        if len(rows) >= limit:
            break

    return {
        "rows": rows,
        "count": len(rows),
        "summary": {
            "okazion_total": _z(okazion),
            "supplier_discount_total": _z(general),
            "grand_total": _z(okazion + general),
        },
    }
