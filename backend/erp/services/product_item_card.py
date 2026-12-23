"""بطاقة الصنف: حركة المستندات وعروض السعر لصنف واحد."""

from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal

from rest_framework.exceptions import NotFound, ValidationError

from erp.db import erp_alias
from erp.models import Branch, BranchWarehouse, Warehouse
from erp.product_models import (
    OkazionNoticeLine,
    PriceAdjustment,
    Product,
    StockAddition,
    StockBalance,
    StockCount,
    StockCountLine,
    StockDisbursement,
    StockScrap,
    StockTransfer,
    StoreOfferNoticeLine,
)
from erp.purchase_models import PurchaseInvoice, PurchaseInvoiceLine
from erp.sale_models import Sale, SaleLine, SaleReturn, SaleReturnLine

_USING = erp_alias()
_QTY = Decimal("0.001")
_MONEY = Decimal("0.01")


def _parse_date(value: str | None) -> date | None:
    if not value:
        return None
    try:
        return date.fromisoformat(str(value)[:10])
    except ValueError:
        raise ValidationError("صيغة التاريخ غير صحيحة.")


def _money(value) -> str:
    return str(Decimal(str(value or 0)).quantize(_MONEY))


def _qty(value) -> str:
    qty = Decimal(str(value or 0)).quantize(_QTY)
    if qty == qty.to_integral():
        return str(int(qty))
    return str(qty)


def _as_date(value) -> date | None:
    if value is None:
        return None
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    try:
        return date.fromisoformat(str(value)[:10])
    except ValueError:
        return None


def _warehouse_branch_map() -> dict[str, str]:
    mapping: dict[str, str] = {}
    for warehouse in Warehouse.objects.using(_USING).filter(is_active=True):
        if warehouse.primary_branch_id:
            mapping[str(warehouse.id)] = str(warehouse.primary_branch_id)
    for link in BranchWarehouse.objects.using(_USING).all():
        mapping.setdefault(str(link.warehouse_id), str(link.branch_id))
    return mapping


def _branch_of(warehouse_id, explicit_branch_id, mapping: dict[str, str]) -> str:
    if explicit_branch_id:
        return str(explicit_branch_id)
    if warehouse_id:
        return mapping.get(str(warehouse_id), "")
    return ""


def _event(
    *,
    when: date | None,
    doc_no: str,
    statement: str,
    branch_id: str,
    in_qty: Decimal = Decimal("0"),
    in_price: Decimal = Decimal("0"),
    out_qty: Decimal = Decimal("0"),
    out_price: Decimal = Decimal("0"),
    kind: str,
) -> dict:
    return {
        "date": when,
        "doc_no": doc_no,
        "statement": statement,
        "branch_id": branch_id,
        "in_qty": in_qty,
        "in_price": in_price,
        "in_total": (in_qty * in_price).quantize(_MONEY) if in_qty else Decimal("0"),
        "out_qty": out_qty,
        "out_price": out_price,
        "out_total": (out_qty * out_price).quantize(_MONEY) if out_qty else Decimal("0"),
        "kind": kind,
    }


def product_item_movement(
    *,
    product_id: str,
    branch_id: str | None = None,
    date_from: str | None = None,
    date_to: str | None = None,
    show_all: bool = False,
) -> dict:
    try:
        product = Product.objects.using(_USING).get(pk=product_id, is_active=True)
    except Product.DoesNotExist:
        raise NotFound("الصنف غير موجود.")

    d_from = None if show_all else _parse_date(date_from)
    d_to = None if show_all else _parse_date(date_to)
    mapping = _warehouse_branch_map()
    cost = Decimal(str(product.purchase_price or 0))
    sale_price = Decimal(str(product.sale_price or 0))
    events: list[dict] = []

    purchase_lines = (
        PurchaseInvoiceLine.objects.using(_USING)
        .filter(
            variant__product_id=product.id,
            invoice__status=PurchaseInvoice.Status.RECEIVED,
        )
        .select_related("invoice")
    )
    for line in purchase_lines:
        invoice = line.invoice
        branch = _branch_of(invoice.warehouse_id, invoice.branch_id, mapping)
        qty = Decimal(str(line.quantity or 0))
        price = Decimal(str(line.unit_cost or 0))
        if invoice.invoice_type == PurchaseInvoice.InvoiceType.RETURN:
            events.append(
                _event(
                    when=invoice.invoice_date,
                    doc_no=invoice.code,
                    statement="مرتجع مشتريات",
                    branch_id=branch,
                    out_qty=qty,
                    out_price=price,
                    kind="purchase_return",
                )
            )
        else:
            events.append(
                _event(
                    when=invoice.invoice_date,
                    doc_no=invoice.code,
                    statement="فاتورة مشتريات",
                    branch_id=branch,
                    in_qty=qty,
                    in_price=price,
                    kind="purchase",
                )
            )

    sale_lines = (
        SaleLine.objects.using(_USING)
        .filter(variant__product_id=product.id, sale__status=Sale.Status.COMPLETED)
        .select_related("sale")
    )
    for line in sale_lines:
        sale = line.sale
        qty = Decimal(str(line.quantity or 0))
        price = Decimal(str(line.unit_price or 0))
        events.append(
            _event(
                when=_as_date(sale.created_at),
                doc_no=sale.code,
                statement="فاتورة مبيعات",
                branch_id=str(sale.branch_id or ""),
                out_qty=qty,
                out_price=price,
                kind="sale",
            )
        )

    return_lines = (
        SaleReturnLine.objects.using(_USING)
        .filter(
            variant__product_id=product.id,
            sale_return__status=SaleReturn.Status.POSTED,
        )
        .select_related("sale_return")
    )
    for line in return_lines:
        ret = line.sale_return
        qty = Decimal(str(line.quantity or 0))
        price = Decimal(str(line.unit_price or 0))
        events.append(
            _event(
                when=_as_date(ret.created_at),
                doc_no=ret.code,
                statement="مرتجع مبيعات",
                branch_id=str(ret.branch_id or ""),
                in_qty=qty,
                in_price=price,
                kind="sale_return",
            )
        )

    transfers = (
        StockTransfer.objects.using(_USING)
        .filter(status=StockTransfer.Status.APPROVED, lines__variant__product_id=product.id)
        .distinct()
        .prefetch_related("lines")
    )
    for transfer in transfers:
        qty = sum(
            (Decimal(str(line.quantity or 0)) for line in transfer.lines.all() if str(line.variant.product_id) == str(product.id)),
            Decimal("0"),
        )
        if qty <= 0:
            # prefetch may not include variant.product; fall back to a direct sum
            qty = sum(
                (
                    Decimal(str(line.quantity or 0))
                    for line in transfer.lines.filter(variant__product_id=product.id)
                ),
                Decimal("0"),
            )
        if qty <= 0:
            continue
        when = _as_date(transfer.approved_at or transfer.created_at)
        from_branch = _branch_of(transfer.from_warehouse_id, transfer.from_branch_id, mapping)
        to_branch = _branch_of(transfer.to_warehouse_id, transfer.to_branch_id, mapping)
        events.append(
            _event(
                when=when,
                doc_no=transfer.code,
                statement="إذن تحويل صادر",
                branch_id=from_branch,
                out_qty=qty,
                out_price=cost,
                kind="transfer_out",
            )
        )
        events.append(
            _event(
                when=when,
                doc_no=transfer.code,
                statement="إذن تحويل وارد",
                branch_id=to_branch,
                in_qty=qty,
                in_price=cost,
                kind="transfer_in",
            )
        )

    for addition in (
        StockAddition.objects.using(_USING)
        .filter(status=StockAddition.Status.APPROVED, lines__variant__product_id=product.id)
        .distinct()
    ):
        qty = sum(
            (
                Decimal(str(line.quantity or 0))
                for line in addition.lines.filter(variant__product_id=product.id)
            ),
            Decimal("0"),
        )
        if qty <= 0:
            continue
        events.append(
            _event(
                when=_as_date(addition.approved_at or addition.created_at),
                doc_no=addition.code,
                statement="إذن إضافة",
                branch_id=_branch_of(addition.warehouse_id, None, mapping),
                in_qty=qty,
                in_price=cost,
                kind="addition",
            )
        )

    for disbursement in (
        StockDisbursement.objects.using(_USING)
        .filter(status=StockDisbursement.Status.APPROVED, lines__variant__product_id=product.id)
        .distinct()
    ):
        qty = sum(
            (
                Decimal(str(line.quantity or 0))
                for line in disbursement.lines.filter(variant__product_id=product.id)
            ),
            Decimal("0"),
        )
        if qty <= 0:
            continue
        events.append(
            _event(
                when=_as_date(disbursement.approved_at or disbursement.created_at),
                doc_no=disbursement.code,
                statement="إذن صرف",
                branch_id=_branch_of(disbursement.warehouse_id, None, mapping),
                out_qty=qty,
                out_price=cost,
                kind="disbursement",
            )
        )

    for scrap in (
        StockScrap.objects.using(_USING)
        .filter(status=StockScrap.Status.APPROVED, lines__variant__product_id=product.id)
        .distinct()
    ):
        qty = sum(
            (
                Decimal(str(line.quantity or 0))
                for line in scrap.lines.filter(variant__product_id=product.id)
            ),
            Decimal("0"),
        )
        if qty <= 0:
            continue
        events.append(
            _event(
                when=_as_date(scrap.created_at),
                doc_no=scrap.code,
                statement="إذن إهلاك",
                branch_id=_branch_of(scrap.warehouse_id, None, mapping),
                out_qty=qty,
                out_price=cost,
                kind="scrap",
            )
        )

    counts = StockCount.objects.using(_USING).filter(status=StockCount.Status.APPROVED)
    count_ids = list(
        StockCountLine.objects.using(_USING)
        .filter(variant__product_id=product.id, stock_count__status=StockCount.Status.APPROVED)
        .values_list("stock_count_id", flat=True)
        .distinct()
    )
    for count in counts.filter(id__in=count_ids):
        diff = Decimal("0")
        for line in StockCountLine.objects.using(_USING).filter(
            stock_count=count, variant__product_id=product.id
        ):
            diff += Decimal(str(line.counted_qty or 0)) - Decimal(str(line.system_qty or 0))
        if diff == 0:
            continue
        branch = _branch_of(count.warehouse_id, count.branch_id, mapping)
        when = _as_date(count.approved_at or count.created_at)
        if diff > 0:
            events.append(
                _event(
                    when=when,
                    doc_no=count.code,
                    statement="تسوية جرد",
                    branch_id=branch,
                    in_qty=diff,
                    in_price=cost,
                    kind="count",
                )
            )
        else:
            events.append(
                _event(
                    when=when,
                    doc_no=count.code,
                    statement="تسوية جرد",
                    branch_id=branch,
                    out_qty=abs(diff),
                    out_price=cost,
                    kind="count",
                )
            )

    if branch_id:
        events = [row for row in events if row["branch_id"] == str(branch_id)]

    events.sort(key=lambda row: (row["date"] or date.min, row["doc_no"], row["kind"]))

    opening_qty = Decimal("0")
    visible: list[dict] = []
    for row in events:
        row_date = row["date"]
        before = bool(d_from and row_date and row_date < d_from)
        after = bool(d_to and row_date and row_date > d_to)
        if before:
            opening_qty += row["in_qty"] - row["out_qty"]
            continue
        if after:
            continue
        visible.append(row)

    stock_qs = StockBalance.objects.using(_USING).filter(variant__product_id=product.id)
    if branch_id:
        wh_ids = [wid for wid, bid in mapping.items() if bid == str(branch_id)]
        stock_qs = stock_qs.filter(warehouse_id__in=wh_ids) if wh_ids else stock_qs.none()
    current_stock = sum((Decimal(str(row.quantity or 0)) for row in stock_qs), Decimal("0"))

    rows = []
    balance = opening_qty
    in_qty = Decimal("0")
    in_value = Decimal("0")
    out_qty = Decimal("0")
    out_value = Decimal("0")
    sold_qty = Decimal("0")
    sold_return_qty = Decimal("0")

    if opening_qty or d_from:
        rows.append(
            {
                "date": (d_from or (visible[0]["date"] if visible else None)),
                "doc_no": "",
                "statement": "رصيد افتتاحي",
                "in_qty": _qty(opening_qty) if opening_qty else "",
                "in_price": _money(cost) if opening_qty else "",
                "in_total": _money(opening_qty * cost) if opening_qty else "",
                "out_qty": "",
                "out_price": "",
                "out_total": "",
                "balance_qty": _qty(balance),
                "balance_price": _money(cost),
                "balance_total": _money(balance * cost),
                "kind": "opening",
            }
        )

    for row in visible:
        balance += row["in_qty"] - row["out_qty"]
        in_qty += row["in_qty"]
        in_value += row["in_total"]
        out_qty += row["out_qty"]
        out_value += row["out_total"]
        if row["kind"] == "sale":
            sold_qty += row["out_qty"]
        if row["kind"] == "sale_return":
            sold_return_qty += row["in_qty"]
        rows.append(
            {
                "date": row["date"].isoformat() if row["date"] else "",
                "doc_no": row["doc_no"],
                "statement": row["statement"],
                "in_qty": _qty(row["in_qty"]) if row["in_qty"] else "",
                "in_price": _money(row["in_price"]) if row["in_qty"] else "",
                "in_total": _money(row["in_total"]) if row["in_qty"] else "",
                "out_qty": _qty(row["out_qty"]) if row["out_qty"] else "",
                "out_price": _money(row["out_price"]) if row["out_qty"] else "",
                "out_total": _money(row["out_total"]) if row["out_qty"] else "",
                "balance_qty": _qty(balance),
                "balance_price": _money(cost),
                "balance_total": _money(balance * cost),
                "kind": row["kind"],
            }
        )

    if rows and isinstance(rows[0].get("date"), date):
        rows[0]["date"] = rows[0]["date"].isoformat() if rows[0]["date"] else ""

    net_qty = sold_qty - sold_return_qty
    branches = [
        {"id": str(branch.id), "name": branch.name_ar or branch.name_en or branch.code}
        for branch in Branch.objects.using(_USING).filter(is_active=True).order_by("code")
    ]
    return {
        "product_id": str(product.id),
        "branches": branches,
        "summary": {
            "in_qty": _qty(in_qty),
            "in_value": _money(in_value),
            "out_qty": _qty(out_qty),
            "out_value": _money(out_value),
            "balance_qty": _qty(current_stock if show_all or not d_to else balance),
            "balance_value": _money((current_stock if show_all or not d_to else balance) * cost),
            "net_sales_qty": _qty(net_qty),
            "net_sales_value": _money(net_qty * sale_price),
        },
        "rows": rows,
        "totals": {
            "in_qty": _qty(in_qty),
            "in_value": _money(in_value),
            "out_qty": _qty(out_qty),
            "out_value": _money(out_value),
            "balance_qty": _qty(balance),
            "balance_value": _money(balance * cost),
        },
    }


def _delta_label(mode: str, direction: str, value) -> str:
    amount = Decimal(str(value or 0))
    text = str(int(amount)) if amount == amount.to_integral() else str(amount.quantize(_MONEY))
    word = "زيادة" if direction == PriceAdjustment.Direction.INCREASE else "خصم"
    if mode == PriceAdjustment.Mode.PERCENT:
        return f"%{text} {word}"
    return f"{text} {word}"


def product_item_promotions(*, product_id: str) -> dict:
    try:
        product = Product.objects.using(_USING).select_related("supplier").get(
            pk=product_id, is_active=True
        )
    except Product.DoesNotExist:
        raise NotFound("الصنف غير موجود.")

    rows = []
    okazion_lines = (
        OkazionNoticeLine.objects.using(_USING)
        .filter(product_id=product.id, excluded=False)
        .select_related("notice")
        .order_by("-notice__created_at")
    )
    for line in okazion_lines:
        notice = line.notice
        rows.append(
            {
                "date": (notice.created_at.date().isoformat() if notice.created_at else ""),
                "doc_no": notice.code,
                "doc_type": "اوكازيون",
                "qty": _qty(line.qty),
                "prev_buy": _money(line.old_purchase_price),
                "prev_sell": _money(line.old_sale_price),
                "delta": _delta_label(line.mode, PriceAdjustment.Direction.DECREASE, line.value),
                "delta_kind": "decrease",
                "current_price": _money(line.new_purchase_price or product.purchase_price),
                "sell_price": _money(line.old_sale_price or product.sale_price),
                "offer_price": _money(line.new_offer_price),
            }
        )

    offer_lines = (
        StoreOfferNoticeLine.objects.using(_USING)
        .filter(product_id=product.id, excluded=False)
        .select_related("notice")
        .order_by("-notice__created_at")
    )
    for line in offer_lines:
        notice = line.notice
        rows.append(
            {
                "date": (notice.created_at.date().isoformat() if notice.created_at else ""),
                "doc_no": notice.code,
                "doc_type": "عرض",
                "qty": _qty(line.qty),
                "prev_buy": _money(product.purchase_price),
                "prev_sell": _money(line.old_sale_price),
                "delta": _delta_label(line.mode, PriceAdjustment.Direction.DECREASE, line.value),
                "delta_kind": "decrease",
                "current_price": _money(product.purchase_price),
                "sell_price": _money(line.old_sale_price or product.sale_price),
                "offer_price": _money(line.new_offer_price),
            }
        )

    rows.sort(key=lambda row: row["date"], reverse=True)
    return {"product_id": str(product.id), "rows": rows}
