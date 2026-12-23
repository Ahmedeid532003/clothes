"""تنبيهات حد الطلب — موسم حالي مفتوح فقط."""

from __future__ import annotations

from erp.db import erp_alias

from collections import defaultdict
from decimal import Decimal

from django.db.models import Count, F, Sum
from django.db.models.functions import Coalesce
from rest_framework.exceptions import ValidationError

from erp.models import BranchWarehouse, Season, Warehouse
from erp.product_models import Product, StockBalance
from erp.purchase_models import PurchaseInvoice, PurchaseInvoiceLine
from erp.purchase_order_models import PurchaseOrder, PurchaseOrderLine
from erp.sale_models import Sale, SaleLine
from erp.services.catalog import get_default_reorder_percent

_USING = erp_alias()
_FALLBACK_REORDER_PERCENT = Decimal("50")


def _open_po_product_ids(season_id) -> set[str]:
    """أصناف لها أمر شراء مُرسل ولم يُستلم بالكامل."""
    try:
        qs = (
            PurchaseOrderLine.objects.using(_USING)
            .filter(
                order__season_id=season_id,
                order__status__in=[
                    PurchaseOrder.Status.SENT,
                    PurchaseOrder.Status.PARTIAL,
                ],
            )
            .filter(quantity_received__lt=F("quantity_ordered"))
        )
        return {str(row) for row in qs.values_list("product_id", flat=True)}
    except Exception:
        return set()


def _resolve_season(season_id: str | None) -> Season | None:
    if season_id:
        try:
            return Season.objects.using(_USING).get(pk=season_id)
        except Season.DoesNotExist:
            raise ValidationError("الموسم غير موجود.")
    return Season.objects.using(_USING).filter(is_current=True, is_open=True).first()


def _supplier_phone(supplier) -> str:
    if not supplier:
        return ""
    return (getattr(supplier, "whatsapp", None) or getattr(supplier, "phone", None) or "").strip()


def _supplier_whatsapp(supplier) -> str:
    if not supplier:
        return ""
    return (getattr(supplier, "whatsapp", None) or getattr(supplier, "phone", None) or "").strip()


def build_reorder_alerts(*, season_id: str | None = None) -> dict:
    season = _resolve_season(season_id)
    if not season:
        return _empty_response(
            None, warning="لا يوجد موسم حالي مفتوح — عرّف موسمًا من شاشة المواسم."
        )
    if not season.is_open:
        return _empty_response(season, warning="حد الطلب يُطبق على الموسم المفتوح فقط.")

    sid = str(season.id)
    excluded_products = _open_po_product_ids(sid)

    purchases_gross = (
        PurchaseInvoiceLine.objects.using(_USING)
        .filter(
            invoice__status=PurchaseInvoice.Status.RECEIVED,
            invoice__invoice_type=PurchaseInvoice.InvoiceType.PURCHASE,
            invoice__season_id=sid,
            variant__product__season_id=sid,
            variant__product__is_active=True,
        )
        .values("variant__product_id")
        .annotate(in_qty=Coalesce(Sum("quantity"), Decimal("0")))
    )

    returns = (
        PurchaseInvoiceLine.objects.using(_USING)
        .filter(
            invoice__status=PurchaseInvoice.Status.RECEIVED,
            invoice__invoice_type=PurchaseInvoice.InvoiceType.RETURN,
            invoice__season_id=sid,
            variant__product__season_id=sid,
            variant__product__is_active=True,
        )
        .values("variant__product_id")
        .annotate(return_qty=Coalesce(Sum("quantity"), Decimal("0")))
    )

    sales = (
        SaleLine.objects.using(_USING)
        .filter(
            sale__status=Sale.Status.COMPLETED,
            sale__season_id=sid,
            variant__product__season_id=sid,
        )
        .values("variant__product_id")
        .annotate(sold_qty=Coalesce(Sum("quantity"), Decimal("0")))
    )

    stock_rows = (
        StockBalance.objects.using(_USING)
        .filter(
            quantity__gt=0,
            variant__product__season_id=sid,
            variant__product__is_active=True,
        )
        .values("variant__product_id", "warehouse_id")
        .annotate(stock_qty=Coalesce(Sum("quantity"), Decimal("0")))
    )

    purchase_count_rows = (
        PurchaseInvoiceLine.objects.using(_USING)
        .filter(
            invoice__status=PurchaseInvoice.Status.RECEIVED,
            invoice__invoice_type=PurchaseInvoice.InvoiceType.PURCHASE,
            invoice__season_id=sid,
            variant__product__season_id=sid,
        )
        .values("variant__product_id")
        .annotate(invoice_count=Count("invoice_id", distinct=True))
    )

    purchase_count_by_product: dict[str, int] = {}
    for row in purchase_count_rows:
        purchase_count_by_product[str(row["variant__product_id"])] = int(
            row.get("invoice_count") or 0
        )

    by_product_agg: dict = defaultdict(
        lambda: {
            "in_qty": Decimal("0"),
            "return_qty": Decimal("0"),
            "sold_qty": Decimal("0"),
            "stock_by_wh": defaultdict(lambda: Decimal("0")),
        }
    )

    for row in purchases_gross:
        pid = str(row["variant__product_id"])
        by_product_agg[pid]["in_qty"] = row["in_qty"] or Decimal("0")

    for row in returns:
        pid = str(row["variant__product_id"])
        by_product_agg[pid]["return_qty"] = row["return_qty"] or Decimal("0")

    for row in sales:
        pid = str(row["variant__product_id"])
        by_product_agg[pid]["sold_qty"] = row["sold_qty"] or Decimal("0")

    for row in stock_rows:
        pid = str(row["variant__product_id"])
        wh = str(row["warehouse_id"])
        by_product_agg[pid]["stock_by_wh"][wh] = row["stock_qty"] or Decimal("0")

    if not by_product_agg:
        return _empty_response(season)

    products = {
        str(p.id): p
        for p in Product.objects.using(_USING)
        .filter(pk__in=by_product_agg.keys(), is_active=True)
        .select_related("supplier", "brand", "season", "section", "classification")
    }

    # آخر مورد من فواتير الشراء — لأن كثير من الأصناف بدون supplier على الكرت
    supplier_from_purchase: dict[str, dict[str, str]] = {}
    purchase_supplier_rows = (
        PurchaseInvoiceLine.objects.using(_USING)
        .filter(
            invoice__status=PurchaseInvoice.Status.RECEIVED,
            invoice__invoice_type=PurchaseInvoice.InvoiceType.PURCHASE,
            invoice__season_id=sid,
            variant__product_id__in=list(by_product_agg.keys()),
            invoice__supplier_id__isnull=False,
        )
        .order_by("-invoice__invoice_date", "-invoice__created_at")
        .values(
            "variant__product_id",
            "invoice__supplier_id",
            "invoice__supplier__name_ar",
            "invoice__supplier__name_en",
            "invoice__supplier__phone",
            "invoice__supplier__whatsapp",
        )
    )
    for row in purchase_supplier_rows:
        pid = str(row.get("variant__product_id") or "")
        if not pid or pid in supplier_from_purchase:
            continue
        sid_sup = str(row.get("invoice__supplier_id") or "")
        if not sid_sup:
            continue
        supplier_from_purchase[pid] = {
            "id": sid_sup,
            "name": row.get("invoice__supplier__name_ar")
            or row.get("invoice__supplier__name_en")
            or "—",
            "phone": row.get("invoice__supplier__phone") or "",
            "whatsapp": row.get("invoice__supplier__whatsapp")
            or row.get("invoice__supplier__phone")
            or "",
        }

    try:
        default_reorder = get_default_reorder_percent() or Decimal("0")
    except Exception:
        default_reorder = Decimal("0")
    if default_reorder <= 0:
        default_reorder = _FALLBACK_REORDER_PERCENT

    warehouses = list(
        Warehouse.objects.using(_USING)
        .filter(is_active=True)
        .select_related("primary_branch")
        .order_by("code")
    )
    branch_links = list(
        BranchWarehouse.objects.using(_USING)
        .select_related("branch", "warehouse")
        .filter(warehouse__is_active=True, branch__is_active=True)
    )
    branches = []
    seen_branch_ids: set[str] = set()
    for w in warehouses:
        if w.primary_branch_id:
            bid = str(w.primary_branch_id)
            if bid not in seen_branch_ids:
                seen_branch_ids.add(bid)
                branches.append(
                    {
                        "branch_id": bid,
                        "branch_name": w.primary_branch.name_ar,
                        "warehouse_id": str(w.id),
                    }
                )
    for link in branch_links:
        bid = str(link.branch_id)
        if bid not in seen_branch_ids:
            seen_branch_ids.add(bid)
            branches.append(
                {
                    "branch_id": bid,
                    "branch_name": link.branch.name_ar,
                    "warehouse_id": str(link.warehouse_id),
                }
            )

    wh_to_branch: dict[str, str] = {}
    for w in warehouses:
        if w.primary_branch_id:
            wh_to_branch[str(w.id)] = str(w.primary_branch_id)
    for link in branch_links:
        wh_to_branch.setdefault(str(link.warehouse_id), str(link.branch_id))

    by_product: dict = defaultdict(
        lambda: {
            "product": None,
            "in_qty": Decimal("0"),
            "return_qty": Decimal("0"),
            "sold_qty": Decimal("0"),
            "purchase_count": 0,
            "stock_by_branch": defaultdict(lambda: Decimal("0")),
            "reorder_percent": Decimal("0"),
        }
    )

    for pid, agg in by_product_agg.items():
        product = products.get(pid)
        if not product:
            continue
        if pid in excluded_products:
            continue
        bucket = by_product[pid]
        bucket["product"] = product
        product_reorder = product.reorder_percent or Decimal("0")
        bucket["reorder_percent"] = (
            product_reorder if product_reorder > 0 else default_reorder
        )
        bucket["in_qty"] += agg["in_qty"]
        bucket["return_qty"] += agg["return_qty"]
        bucket["sold_qty"] += agg["sold_qty"]
        bucket["purchase_count"] = purchase_count_by_product.get(pid, 0)
        for wh_id, qty in agg["stock_by_wh"].items():
            branch_id = wh_to_branch.get(wh_id)
            if branch_id:
                bucket["stock_by_branch"][branch_id] += qty

    alerts = []
    for pid, bucket in by_product.items():
        product = bucket["product"]
        if not product:
            continue
        in_qty = bucket["in_qty"]
        return_qty = bucket["return_qty"]
        net_in = in_qty - return_qty
        if net_in <= 0 and in_qty <= 0:
            continue
        purchased = net_in if net_in > 0 else in_qty
        if purchased <= 0:
            continue
        reorder_pct = bucket["reorder_percent"] or default_reorder
        if reorder_pct <= 0:
            reorder_pct = _FALLBACK_REORDER_PERCENT

        total_stock = sum(
            (agg["stock_by_wh"].values() if (agg := by_product_agg.get(pid)) else []),
            Decimal("0"),
        )
        remaining = total_stock
        sold = bucket["sold_qty"]
        threshold = (purchased * reorder_pct / Decimal("100")).quantize(Decimal("0.001"))
        sold_pct = (
            (sold / purchased * Decimal("100")).quantize(Decimal("0.01"))
            if purchased > 0
            else Decimal("0")
        )
        # تنبيه عند نقص الرصيد أو وصول نسبة البيع لحد الطلب
        meets_threshold = remaining <= threshold or sold_pct >= reorder_pct

        branch_stocks = []
        for br in branches:
            qty = bucket["stock_by_branch"].get(br["branch_id"], Decimal("0"))
            branch_stocks.append(
                {
                    "branch_id": br["branch_id"],
                    "branch_name": br["branch_name"],
                    "quantity": str(qty.quantize(Decimal("0.001"))),
                }
            )

        suggested = max(sold, max(Decimal("0"), purchased - remaining))
        if suggested <= 0:
            suggested = max(Decimal("1"), (purchased * Decimal("0.25")).quantize(Decimal("1")))

        section_name = ""
        section_id = ""
        if product.section_id and product.section:
            section_name = product.section.name_ar or product.section.name_en or ""
            section_id = str(product.section_id)

        classification_name = ""
        if product.classification_id and product.classification:
            classification_name = (
                product.classification.name_ar or product.classification.name_en or ""
            )

        supplier = product.supplier if product.supplier_id else None
        supplier_id = str(product.supplier_id) if product.supplier_id else ""
        supplier_name = supplier.name_ar if supplier else ""
        supplier_phone = _supplier_phone(supplier)
        supplier_whatsapp = _supplier_whatsapp(supplier)
        if not supplier_id and pid in supplier_from_purchase:
            hit = supplier_from_purchase[pid]
            supplier_id = hit["id"]
            supplier_name = hit["name"]
            supplier_phone = hit.get("phone") or ""
            supplier_whatsapp = hit.get("whatsapp") or supplier_phone
        if not supplier_name:
            supplier_name = "—"

        balance_str = str(total_stock.quantize(Decimal("0.001")))
        in_str = str(in_qty.quantize(Decimal("0.001")))
        return_str = str(return_qty.quantize(Decimal("0.001")))
        sold_str = str(sold.quantize(Decimal("0.001")))
        net_in_str = str(purchased.quantize(Decimal("0.001")))

        alerts.append(
            {
                "product_id": pid,
                "supplier_id": supplier_id,
                "supplier_name": supplier_name,
                "supplier_phone": supplier_phone,
                "supplier_whatsapp": supplier_whatsapp,
                "product_code": product.code,
                "product_name": product.name_ar,
                "product_description": product.description or "",
                "barcode": product.barcode or product.code,
                "model": product.code,
                "brand_name": product.brand.name_ar if product.brand_id else "—",
                "department": section_name,
                "section_id": section_id,
                "group_name": classification_name or section_name,
                "season_id": sid,
                "season_name": season.name_ar,
                "purchased_qty": net_in_str,
                "in_qty": in_str,
                "return_qty": return_str,
                "net_in": net_in_str,
                "sold_qty": sold_str,
                "net_sold": sold_str,
                "remaining_qty": balance_str,
                "balance": balance_str,
                "reorder_percent": str(reorder_pct),
                "threshold_qty": str(threshold),
                "sold_percent": str(sold_pct),
                "meets_threshold": meets_threshold,
                "purchase_count": bucket["purchase_count"],
                "branch_stocks": branch_stocks,
                "suggested_order_qty": str(suggested.quantize(Decimal("1"))),
            }
        )

    # كل أصناف الموسم المشتراة تظهر؛ الواجهة تفلتر بنسبة البيع/الرصيد
    alerts.sort(
        key=lambda r: (
            0 if r.get("meets_threshold") else 1,
            r["supplier_name"],
            r["product_code"],
        )
    )
    below = sum(1 for r in alerts if r.get("meets_threshold"))
    warning = ""
    if alerts and below == 0:
        warning = (
            "لا يوجد صنف وصل لحد الطلب بعد — معروض كل أصناف الموسم المشتراة "
            "لتقدر تفلتر وتعمل أمر شراء."
        )
    return {
        "season_id": sid,
        "season_name": season.name_ar,
        "branches": [
            {"branch_id": b["branch_id"], "branch_name": b["branch_name"]} for b in branches
        ],
        "items": alerts,
        "total": len(alerts),
        "warning": warning,
    }


def _empty_response(season: Season | None, *, warning: str = "") -> dict:
    return {
        "season_id": str(season.id) if season else "",
        "season_name": season.name_ar if season else "",
        "branches": [],
        "items": [],
        "total": 0,
        "warning": warning,
    }
