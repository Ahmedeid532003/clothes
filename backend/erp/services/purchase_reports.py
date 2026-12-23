"""تقارير المشتريات — حركة الأسعار، المشتريات، المرتجعات، الأكثر شراءً."""

from __future__ import annotations

from erp.db import erp_alias

from datetime import date
from decimal import Decimal

from django.db.models import Q
from rest_framework.exceptions import ValidationError

from erp.purchase_models import PurchaseInvoice, PurchaseInvoiceLine

_USING = erp_alias()
_ZERO = Decimal("0")


def _parse_date(value: str | None) -> date | None:
    if not value:
        return None
    try:
        return date.fromisoformat(str(value)[:10])
    except ValueError as exc:
        raise ValidationError("صيغة التاريخ غير صحيحة.") from exc


def _split_ids(raw: str | None) -> list[str]:
    if not raw:
        return []
    return [x.strip() for x in str(raw).split(",") if x.strip()]


def _money(v: Decimal | None) -> str:
    return f"{(v or _ZERO):.2f}"


def _qty(v: Decimal | None) -> str:
    q = v or _ZERO
    if q == q.to_integral_value():
        return str(int(q))
    return f"{q:.3f}".rstrip("0").rstrip(".")


def _lines_qs(
    *,
    invoice_type: str,
    date_from: str | None = None,
    date_to: str | None = None,
    product_id: str | None = None,
    product_q: str | None = None,
    brand_ids: list[str] | None = None,
    season_ids: list[str] | None = None,
    section_ids: list[str] | None = None,
    branch_ids: list[str] | None = None,
    supplier_id: str | None = None,
    include_draft: bool = False,
):
    statuses = [PurchaseInvoice.Status.RECEIVED]
    if include_draft:
        statuses.append(PurchaseInvoice.Status.DRAFT)

    qs = (
        PurchaseInvoiceLine.objects.using(_USING)
        .filter(
            invoice__invoice_type=invoice_type,
            invoice__status__in=statuses,
        )
        .select_related(
            "invoice",
            "invoice__supplier",
            "invoice__branch",
            "invoice__season",
            "invoice__warehouse",
            "invoice__created_by",
            "variant",
            "variant__product",
            "variant__product__brand",
            "variant__product__section",
            "variant__size",
            "variant__color",
        )
        .order_by("invoice__invoice_date", "invoice__created_at", "id")
    )

    d_from = _parse_date(date_from)
    d_to = _parse_date(date_to)
    if d_from:
        qs = qs.filter(invoice__invoice_date__gte=d_from)
    if d_to:
        qs = qs.filter(invoice__invoice_date__lte=d_to)
    if product_id:
        qs = qs.filter(variant__product_id=product_id)
    if brand_ids:
        qs = qs.filter(variant__product__brand_id__in=brand_ids)
    if season_ids:
        qs = qs.filter(
            Q(invoice__season_id__in=season_ids)
            | Q(variant__product__season_id__in=season_ids)
        )
    if section_ids:
        qs = qs.filter(variant__product__section_id__in=section_ids)
    if branch_ids:
        qs = qs.filter(invoice__branch_id__in=branch_ids)
    if supplier_id:
        qs = qs.filter(invoice__supplier_id=supplier_id)
    if product_q and product_q.strip():
        term = product_q.strip()
        qs = qs.filter(
            Q(variant__product__name_ar__icontains=term)
            | Q(variant__product__name_en__icontains=term)
            | Q(variant__product__code__icontains=term)
            | Q(variant__product__barcode__icontains=term)
            | Q(variant__barcode__icontains=term)
        )
    return qs


def _product_meta(line: PurchaseInvoiceLine) -> dict:
    product = line.variant.product
    brand = product.brand
    barcode = (line.variant.barcode or product.barcode or product.code or "").strip()
    return {
        "product_id": str(product.id),
        "barcode": barcode,
        "code": product.code or "",
        "name_ar": product.name_ar or "",
        "name_en": product.name_en or product.name_ar or "",
        "brand_ar": (brand.name_ar if brand else "") or "",
        "brand_en": (brand.name_en if brand else "") or (brand.name_ar if brand else "") or "",
        "model": product.code or "",
        "section_ar": (product.section.name_ar if product.section_id else "") or "",
        "section_en": (product.section.name_en if product.section_id else "") or "",
    }


def _user_name(user) -> tuple[str, str]:
    if not user:
        return ("—", "—")
    name = (getattr(user, "full_name", None) or getattr(user, "username", None) or "—").strip()
    return (name, name)


def item_price_movement_report(**filters) -> dict:
    qs = _lines_qs(invoice_type=PurchaseInvoice.InvoiceType.PURCHASE, **filters)
    grouped: dict[str, dict] = {}

    for line in qs:
        meta = _product_meta(line)
        key = meta["product_id"]
        inv = line.invoice
        user_ar, user_en = _user_name(inv.created_by)
        branch = inv.branch
        detail = {
            "date": inv.invoice_date.isoformat(),
            "date_display": inv.invoice_date.strftime("%d/%m/%Y"),
            "doc_id": str(inv.id),
            "doc_number": inv.code,
            "quantity": _qty(line.quantity),
            "purchase_price": _money(line.unit_cost),
            "purchase_price_num": float(line.unit_cost or 0),
            "doc_type_ar": "فاتوره مشتريات",
            "doc_type_en": "Purchase Invoice",
            "user_ar": user_ar,
            "user_en": user_en,
            "branch_ar": (branch.name_ar if branch else "—") or "—",
            "branch_en": (branch.name_en if branch else "—") or (branch.name_ar if branch else "—") or "—",
            "supplier_ar": inv.supplier.name_ar if inv.supplier_id else "",
            "supplier_en": inv.supplier.name_en if inv.supplier_id else "",
        }
        if key not in grouped:
            grouped[key] = {**meta, "details": [], "total_change": _ZERO}
        grouped[key]["details"].append(detail)

    items = []
    for item in grouped.values():
        prev = None
        total_change = _ZERO
        for d in item["details"]:
            price = Decimal(str(d["purchase_price_num"]))
            diff = _ZERO if prev is None else (price - prev)
            d["price_difference"] = _money(diff)
            d["price_difference_num"] = float(diff)
            total_change += abs(diff)
            prev = price
            del d["purchase_price_num"]
        item["total_change"] = _money(total_change)
        item["total_change_num"] = float(total_change)
        items.append(item)

    items.sort(key=lambda x: x["total_change_num"], reverse=True)
    for it in items:
        del it["total_change_num"]

    return {
        "report": "price-movement",
        "count": len(items),
        "items": items,
    }


def _movement_payload(qs, report_id: str) -> dict:
    rows = []
    qty_sum = _ZERO
    amt_sum = _ZERO
    for line in qs:
        meta = _product_meta(line)
        inv = line.invoice
        user_ar, user_en = _user_name(inv.created_by)
        branch = inv.branch
        qty_sum += line.quantity or _ZERO
        amt_sum += line.line_total or _ZERO
        rows.append(
            {
                **meta,
                "line_id": str(line.id),
                "date": inv.invoice_date.isoformat(),
                "date_display": inv.invoice_date.strftime("%d/%m/%Y"),
                "doc_id": str(inv.id),
                "doc_number": inv.code,
                "status": inv.status,
                "quantity": _qty(line.quantity),
                "unit_cost": _money(line.unit_cost),
                "line_total": _money(line.line_total),
                "supplier_ar": inv.supplier.name_ar if inv.supplier_id else "",
                "supplier_en": (inv.supplier.name_en if inv.supplier_id else "")
                or (inv.supplier.name_ar if inv.supplier_id else ""),
                "season_ar": inv.season.name_ar if inv.season_id else "",
                "season_en": (inv.season.name_en if inv.season_id else "")
                or (inv.season.name_ar if inv.season_id else ""),
                "warehouse_ar": inv.warehouse.name_ar if inv.warehouse_id else "",
                "warehouse_en": (inv.warehouse.name_en if inv.warehouse_id else "")
                or (inv.warehouse.name_ar if inv.warehouse_id else ""),
                "branch_ar": (branch.name_ar if branch else "—") or "—",
                "branch_en": (branch.name_en if branch else "—")
                or (branch.name_ar if branch else "—")
                or "—",
                "user_ar": user_ar,
                "user_en": user_en,
                "size": getattr(line.variant.size, "code", "")
                or getattr(line.variant.size, "name_ar", "")
                or "",
                "color_ar": getattr(line.variant.color, "name_ar", "")
                or getattr(line.variant.color, "code", "")
                or "",
                "color_en": getattr(line.variant.color, "name_en", "")
                or getattr(line.variant.color, "name_ar", "")
                or getattr(line.variant.color, "code", "")
                or "",
            }
        )
    return {
        "report": report_id,
        "count": len(rows),
        "rows": rows,
        "totals": {"quantity": _qty(qty_sum), "amount": _money(amt_sum), "lines": len(rows)},
    }


def purchase_movement_report(**filters) -> dict:
    qs = _lines_qs(invoice_type=PurchaseInvoice.InvoiceType.PURCHASE, **filters)
    return _movement_payload(qs, "purchase-movement")


def purchase_returns_movement_report(**filters) -> dict:
    qs = _lines_qs(invoice_type=PurchaseInvoice.InvoiceType.RETURN, **filters)
    return _movement_payload(qs, "purchase-returns-movement")


def top_purchased_items_report(**filters) -> dict:
    qs = _lines_qs(invoice_type=PurchaseInvoice.InvoiceType.PURCHASE, **filters)
    agg: dict[str, dict] = {}

    for line in qs:
        meta = _product_meta(line)
        key = meta["product_id"]
        if key not in agg:
            agg[key] = {
                **meta,
                "quantity": _ZERO,
                "amount": _ZERO,
                "invoice_count": set(),
                "last_price": line.unit_cost or _ZERO,
                "last_date": line.invoice.invoice_date,
            }
        row = agg[key]
        row["quantity"] += line.quantity or _ZERO
        row["amount"] += line.line_total or _ZERO
        row["invoice_count"].add(str(line.invoice_id))
        if line.invoice.invoice_date >= row["last_date"]:
            row["last_date"] = line.invoice.invoice_date
            row["last_price"] = line.unit_cost or _ZERO

    items = []
    for row in agg.values():
        qty = row["quantity"]
        amount = row["amount"]
        avg = (amount / qty) if qty else _ZERO
        items.append(
            {
                "product_id": row["product_id"],
                "barcode": row["barcode"],
                "code": row["code"],
                "name_ar": row["name_ar"],
                "name_en": row["name_en"],
                "brand_ar": row["brand_ar"],
                "brand_en": row["brand_en"],
                "model": row["model"],
                "section_ar": row["section_ar"],
                "section_en": row["section_en"],
                "quantity": _qty(qty),
                "quantity_num": float(qty),
                "amount": _money(amount),
                "avg_cost": _money(avg),
                "last_price": _money(row["last_price"]),
                "invoice_count": len(row["invoice_count"]),
                "last_date": row["last_date"].strftime("%d/%m/%Y"),
            }
        )

    items.sort(key=lambda x: x["quantity_num"], reverse=True)
    qty_total = _ZERO
    amt_total = _ZERO
    for i, it in enumerate(items, start=1):
        it["rank"] = i
        qty_total += Decimal(str(it["quantity_num"]))
        amt_total += Decimal(it["amount"])
        del it["quantity_num"]

    return {
        "report": "top-purchased-items",
        "count": len(items),
        "items": items,
        "totals": {
            "quantity": _qty(qty_total),
            "amount": _money(amt_total),
        },
    }


def parse_report_filters(qp) -> dict:
    return {
        "date_from": qp.get("date_from") or None,
        "date_to": qp.get("date_to") or None,
        "product_id": qp.get("product") or None,
        "product_q": qp.get("product_q") or None,
        "brand_ids": _split_ids(qp.get("brands")),
        "season_ids": _split_ids(qp.get("seasons")),
        "section_ids": _split_ids(qp.get("sections")),
        "branch_ids": _split_ids(qp.get("branches")),
        "supplier_id": qp.get("supplier") or None,
    }
