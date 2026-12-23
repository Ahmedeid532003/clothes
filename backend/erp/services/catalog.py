"""خدمات التكويد والكتالوج."""

from __future__ import annotations

from erp.db import erp_alias

import re
import secrets
from decimal import Decimal

from django.db import connections, transaction

_PRODUCT_COLUMNS_READY = False


def ensure_product_screenshot_columns() -> None:
    """0079 was recorded on Turso without the columns actually being added."""
    global _PRODUCT_COLUMNS_READY
    if _PRODUCT_COLUMNS_READY:
        return
    alias = erp_alias()
    with connections[alias].cursor() as cursor:
        cursor.execute("PRAGMA table_info(erp_product)")
        names = {row[1] for row in cursor.fetchall()}
        statements = []
        if "item_id" not in names:
            statements.append("ALTER TABLE erp_product ADD COLUMN item_id char(32) NULL")
        if "reorder_qty" not in names:
            statements.append(
                "ALTER TABLE erp_product ADD COLUMN reorder_qty decimal NOT NULL DEFAULT 0"
            )
        if "show_in_store" not in names:
            statements.append(
                "ALTER TABLE erp_product ADD COLUMN show_in_store bool NOT NULL DEFAULT 1"
            )
        if "commission_type" not in names:
            statements.append(
                "ALTER TABLE erp_product ADD COLUMN commission_type varchar(16) NOT NULL DEFAULT 'none'"
            )
        if "commission_value" not in names:
            statements.append(
                "ALTER TABLE erp_product ADD COLUMN commission_value decimal NOT NULL DEFAULT 0"
            )
        if "main_image" not in names:
            statements.append("ALTER TABLE erp_product ADD COLUMN main_image varchar(100) NULL")
        if "gallery" not in names:
            statements.append(
                "ALTER TABLE erp_product ADD COLUMN gallery text NOT NULL DEFAULT '[]'"
            )
        if "extra_units" not in names:
            statements.append(
                "ALTER TABLE erp_product ADD COLUMN extra_units text NOT NULL DEFAULT '[]'"
            )
        for sql in statements:
            cursor.execute(sql)
    _PRODUCT_COLUMNS_READY = True

from django.utils.text import slugify
from rest_framework.exceptions import ValidationError

from erp.catalog_models import (
    Brand,
    ProductClassification,
    ProductColor,
    ProductItem,
    ProductSection,
    ProductSize,
    ProductUnit,
)
from erp.models import InventorySettings, Season, Warehouse
from erp.product_models import Product, ProductVariant, StockBalance
from erp.supplier_models import Supplier, SupplierGroup, SupplierType


def _next_code(prefix: str, model, field: str = "code") -> str:
    """Allocate PREFIX-NNN codes under a transaction-scoped advisory lock.

    Without locking, concurrent POS/purchase creators race on the same next
    value and hit unique constraint IntegrityError (seen as duplicate SL-001).
    """
    from django.db import connections

    alias = erp_alias()
    conn = connections[alias]
    # Serialize allocators for this prefix+table within the current transaction.
    if conn.vendor == "postgresql":
        lock_key = abs(hash((prefix, model._meta.db_table, field))) % (2**31 - 1)
        with conn.cursor() as cursor:
            cursor.execute("SELECT pg_advisory_xact_lock(%s)", [lock_key])

    # Text order is not numeric: SUP-999 sorts after SUP-1000, and a reused
    # suffix becomes an unhandled unique-constraint 500 on customer create.
    used = set()
    max_n = 0
    head = f"{prefix}-"
    for raw in model.objects.using(alias).filter(**{f"{field}__startswith": prefix}).values_list(field, flat=True):
        code = str(raw or "")
        used.add(code)
        if not code.startswith(head):
            continue
        tail = code[len(head):]
        if tail.isdigit():
            max_n = max(max_n, int(tail))
    n = max_n + 1
    candidate = f"{prefix}-{n:03d}"
    while candidate in used:
        n += 1
        candidate = f"{prefix}-{n:03d}"
    return candidate


def _clean_catalog_name(value: str) -> str:
    text = re.sub(r"\s+", " ", (value or "").strip())
    return text.replace("\\", "").strip()


def _assert_unique_catalog_name(model, name_ar: str, extra: dict | None = None, exclude_pk=None):
    extra = extra or {}
    qs = model.objects.using(erp_alias()).filter(is_active=True)
    if exclude_pk:
        qs = qs.exclude(pk=exclude_pk)
    if hasattr(model, "section_id") and "section_id" in extra:
        qs = qs.filter(section_id=extra.get("section_id") or None)
    if qs.filter(name_ar__iexact=name_ar).exists():
        raise ValidationError("هذا الاسم مسجّل بالفعل — لا يمكن تكرار نفس البيان.")


def create_catalog_item(model, *, name_ar: str, name_en: str = "", code: str | None = None, **extra):
    name_ar = _clean_catalog_name(name_ar or "")
    name_en = _clean_catalog_name(name_en or "")
    code_hint = (code or "").strip()
    if not name_ar and name_en:
        name_ar = name_en
    if not name_ar and code_hint:
        name_ar = code_hint
    if not name_ar:
        raise ValidationError("الاسم مطلوب.")
    prefix_map = {
        ProductSection: "SEC",
        Brand: "BR",
        ProductClassification: "CLS",
        ProductSize: "SZ",
        ProductColor: "CLR",
        ProductItem: "ITM",
        ProductUnit: "UNT",
        SupplierType: "ST",
        SupplierGroup: "SG",
        Supplier: "SUP",
    }
    prefix = prefix_map.get(model, "COD")
    final_code = (code or "").strip() or _next_code(prefix, model)
    if model.objects.using(erp_alias()).filter(code=final_code).exists():
        raise ValidationError("الكود مستخدم بالفعل.")
    _assert_unique_catalog_name(model, name_ar, extra)
    if model is Supplier:
        extra.setdefault("is_also_customer", False)
    return model.objects.using(erp_alias()).create(
        code=final_code,
        name_ar=name_ar,
        name_en=(name_en or name_ar).strip(),
        **extra,
    )


def update_catalog_item(instance, *, name_ar: str | None = None, name_en: str | None = None, **extra):
    if name_ar is not None:
        name_ar = _clean_catalog_name(name_ar)
        if not name_ar:
            raise ValidationError("الاسم مطلوب.")
        unique_extra = dict(extra)
        if hasattr(instance, "section_id") and "section_id" not in unique_extra:
            unique_extra["section_id"] = instance.section_id
        _assert_unique_catalog_name(instance.__class__, name_ar, unique_extra, exclude_pk=instance.pk)
        instance.name_ar = name_ar
    if name_en is not None:
        instance.name_en = _clean_catalog_name(name_en)
    for key, value in extra.items():
        setattr(instance, key, value)
    instance.save(using=erp_alias())
    return instance


def soft_delete(instance):
    instance.is_active = False
    instance.save(using=erp_alias(), update_fields=["is_active", "updated_at"] if hasattr(instance, "updated_at") else ["is_active"])
    return instance


def compute_sale_price(purchase: Decimal, markup_percent: Decimal) -> Decimal:
    if purchase <= 0:
        return Decimal("0")
    return (purchase * (Decimal("1") + markup_percent / Decimal("100"))).quantize(Decimal("0.01"))


def compute_markup_percent(purchase: Decimal, sale: Decimal) -> Decimal:
    if purchase <= 0:
        return Decimal("0")
    return (((sale / purchase) - Decimal("1")) * Decimal("100")).quantize(Decimal("0.01"))


def get_inventory_settings() -> InventorySettings:
    settings, _ = InventorySettings.objects.using(erp_alias()).get_or_create(pk=1)
    return settings


def get_default_reorder_percent() -> Decimal:
    return get_inventory_settings().default_reorder_percent


def _barcode_part(value: str, fallback: str = "X") -> str:
    raw = (value or fallback).strip().upper()
    cleaned = re.sub(r"[^A-Z0-9]", "", raw)
    return cleaned or fallback


def build_barcode_prefix(
    *,
    season: Season,
    size: ProductSize | None = None,
    color: ProductColor | None = None,
) -> str:
    """موسم + مقاس + لون (بدون الجزء العشوائي)."""
    parts = [_barcode_part(season.barcode_prefix or season.code, "S")]
    if size is not None:
        parts.append(_barcode_part(size.code, "SZ"))
    if color is not None:
        parts.append(_barcode_part(color.code, "CLR"))
    return "".join(parts)


def _random_barcode_suffix(length: int = 5) -> str:
    return f"{secrets.randbelow(10**length):0{length}d}"


def _barcode_exists(barcode: str) -> bool:
    if not barcode:
        return False
    return (
        Product.objects.using(erp_alias()).filter(barcode=barcode).exists()
        or ProductVariant.objects.using(erp_alias()).filter(barcode=barcode).exists()
    )


def allocate_unique_barcode(prefix: str) -> str:
    for _ in range(80):
        candidate = f"{prefix}{_random_barcode_suffix()}"
        if not _barcode_exists(candidate):
            return candidate
    raise ValidationError("تعذر توليد باركود فريد — جرّب تقليل التكرار.")


def peek_variant_barcode(
    season: Season,
    size: ProductSize | None = None,
    color: ProductColor | None = None,
) -> str:
    """معاينة فقط — قد يختلف عند الحفظ الفعلي."""
    prefix = build_barcode_prefix(season=season, size=size, color=color)
    return f"{prefix}{_random_barcode_suffix()}"


def allocate_variant_barcode(
    season: Season,
    size: ProductSize,
    color: ProductColor,
) -> str:
    prefix = build_barcode_prefix(season=season, size=size, color=color)
    return allocate_unique_barcode(prefix)


@transaction.atomic(using=erp_alias())
def allocate_barcode(
    season: Season,
    *,
    size: ProductSize | None = None,
    color: ProductColor | None = None,
) -> str:
    """باركود: كود الموسم + المقاس + اللون + أرقام عشوائية."""
    if size is not None and color is not None:
        return allocate_variant_barcode(season, size, color)
    prefix = build_barcode_prefix(season=season, size=size, color=color)
    return allocate_unique_barcode(prefix)


def peek_next_barcode(
    season: Season,
    *,
    size: ProductSize | None = None,
    color: ProductColor | None = None,
) -> str:
    return peek_variant_barcode(season, size=size, color=color)


def barcode_previews(
    *,
    season_id: str,
    size_ids: list | None = None,
    color_ids: list | None = None,
) -> list[dict]:
    season = Season.objects.using(erp_alias()).get(pk=season_id)
    size_ids = size_ids or []
    color_ids = color_ids or []
    sizes = list(
        ProductSize.objects.using(erp_alias()).filter(pk__in=size_ids, is_active=True).order_by("code")
    )
    colors = list(
        ProductColor.objects.using(erp_alias()).filter(pk__in=color_ids, is_active=True).order_by("code")
    )
    rows: list[dict] = []
    if sizes and colors:
        for size in sizes:
            for color in colors:
                rows.append(
                    {
                        "size_id": str(size.id),
                        "color_id": str(color.id),
                        "size_code": size.code,
                        "color_code": color.code,
                        "size_name": size.name_ar,
                        "color_name": color.name_ar,
                        "barcode_preview": peek_variant_barcode(season, size=size, color=color),
                    }
                )
    else:
        rows.append(
            {
                "barcode_preview": peek_next_barcode(season),
                "prefix": build_barcode_prefix(season=season),
            }
        )
    return rows


def get_current_season() -> Season:
    season = Season.objects.using(erp_alias()).filter(is_current=True, is_open=True).first()
    if season:
        return season
    # Structural auto-heal after wipe/empty tenant — not transactional demo data.
    from erp.services.tenant_basics import ensure_current_season

    return ensure_current_season()


def clean_extra_units(raw) -> list:
    """وحدات إضافية للصنف: اسم الوحدة وعدد القطع داخلها."""
    if isinstance(raw, str):
        try:
            import json

            raw = json.loads(raw)
        except Exception:
            raw = []
    if not isinstance(raw, list):
        return []
    cleaned = []
    for row in raw:
        if not isinstance(row, dict):
            continue
        name = str(row.get("unit_name") or row.get("name") or "").strip()
        try:
            pieces = int(float(row.get("pieces") or row.get("piece_count") or 0))
        except (TypeError, ValueError):
            pieces = 0
        if not name or pieces <= 0:
            continue
        cleaned.append(
            {
                "unit_id": str(row.get("unit_id") or "").strip(),
                "unit_name": name,
                "pieces": pieces,
            }
        )
    return cleaned


@transaction.atomic(using=erp_alias())
def create_product(*, data: dict) -> Product:
    season_id = data.get("season")
    if season_id:
        season = Season.objects.using(erp_alias()).get(pk=season_id)
    else:
        season = get_current_season()

    purchase = Decimal(str(data.get("purchase_price") or 0))
    markup = Decimal(str(data.get("markup_percent") or 0))
    sale = data.get("sale_price")
    sale_price = Decimal(str(sale)) if sale is not None else compute_sale_price(purchase, markup)

    code = (data.get("code") or "").strip() or _next_code("PRD", Product)
    barcode = (data.get("barcode") or "").strip()
    size_ids = data.get("size_ids") or []
    color_ids = data.get("color_ids") or []
    if not barcode:
        if len(size_ids) == 1 and len(color_ids) == 1:
            size = ProductSize.objects.using(erp_alias()).get(pk=size_ids[0])
            color = ProductColor.objects.using(erp_alias()).get(pk=color_ids[0])
            barcode = allocate_variant_barcode(season, size, color)
        else:
            barcode = allocate_barcode(season)
    reorder = data.get("reorder_percent")
    if reorder is None or reorder == "":
        reorder = get_default_reorder_percent()
    reorder_qty = data.get("reorder_qty")
    if reorder_qty is None or reorder_qty == "":
        reorder_qty = Decimal("0")
    commission_type = (data.get("commission_type") or Product.COMMISSION_NONE).strip()
    if commission_type not in {
        Product.COMMISSION_NONE,
        Product.COMMISSION_FIXED,
        Product.COMMISSION_PERCENT,
    }:
        commission_type = Product.COMMISSION_NONE
    commission_value = data.get("commission_value")
    if commission_value is None or commission_value == "":
        commission_value = Decimal("0")
    show_in_store = data.get("show_in_store")
    if show_in_store is None:
        show_in_store = True

    product = Product.objects.using(erp_alias()).create(
        code=code,
        barcode=barcode,
        name_ar=data["name_ar"].strip(),
        name_en=(data.get("name_en") or data["name_ar"]).strip(),
        description=(data.get("description") or "").strip(),
        brand_id=data.get("brand") or None,
        section_id=data.get("section") or None,
        classification_id=data.get("classification") or None,
        item_id=data.get("item") or None,
        supplier_id=data.get("supplier") or None,
        season=season,
        purchase_price=purchase,
        markup_percent=markup,
        sale_price=sale_price,
        offer_price=data.get("offer_price"),
        reorder_percent=Decimal(str(reorder)),
        reorder_qty=Decimal(str(reorder_qty)),
        show_in_store=bool(show_in_store),
        commission_type=commission_type,
        commission_value=Decimal(str(commission_value)),
        extra_units=clean_extra_units(data.get("extra_units")),
    )
    if size_ids and color_ids:
        sync_product_variants(product, size_ids=size_ids, color_ids=color_ids)
    return product


@transaction.atomic(using=erp_alias())
def sync_product_variants(
    product: Product,
    *,
    size_ids: list | None = None,
    color_ids: list | None = None,
) -> list[ProductVariant]:
    """ينشئ متغيرات (مقاس×لون) وأرصدة صفر لكل مخزن نشط."""
    sizes = size_ids or []
    colors = color_ids or []
    if not sizes or not colors:
        return list(product.variants.filter(is_active=True))

    season = product.season
    size_map = {
        s.id: s
        for s in ProductSize.objects.using(erp_alias()).filter(pk__in=sizes, is_active=True)
    }
    color_map = {
        c.id: c
        for c in ProductColor.objects.using(erp_alias()).filter(pk__in=colors, is_active=True)
    }

    created: list[ProductVariant] = []
    for size_id in sizes:
        for color_id in colors:
            size_obj = size_map.get(size_id)
            color_obj = color_map.get(color_id)
            if not size_obj or not color_obj:
                continue
            variant, _ = ProductVariant.objects.using(erp_alias()).get_or_create(
                product=product,
                size_id=size_id,
                color_id=color_id,
                defaults={"is_active": True},
            )
            updates: list[str] = []
            if not variant.is_active:
                variant.is_active = True
                updates.append("is_active")
            if not (variant.barcode or "").strip():
                variant.barcode = allocate_variant_barcode(season, size_obj, color_obj)
                updates.append("barcode")
            if updates:
                variant.save(using=erp_alias(), update_fields=updates)
            ensure_variant_balances(variant)
            created.append(variant)
    return created


def ensure_variant_balances(variant: ProductVariant, warehouse_ids: list | None = None):
    """ينشئ صف رصيد صفر لكل مخزن نشط."""
    qs = Warehouse.objects.using(erp_alias()).filter(is_active=True)
    if warehouse_ids:
        qs = qs.filter(pk__in=warehouse_ids)
    for wh in qs:
        StockBalance.objects.using(erp_alias()).get_or_create(
            warehouse=wh,
            variant=variant,
            defaults={"quantity": Decimal("0")},
        )
