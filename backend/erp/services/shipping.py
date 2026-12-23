"""شركات الشحن — CRUD بسيط."""

from __future__ import annotations

from decimal import Decimal

from django.db import transaction
from rest_framework.exceptions import ValidationError

from erp.db import erp_alias
from erp.services import catalog as catalog_service
from erp.supplier_models import ShippingCompany

_USING = erp_alias()


def serialize_shipping(row: ShippingCompany) -> dict:
    return {
        "id": str(row.id),
        "code": row.code,
        "name_ar": row.name_ar,
        "name_en": row.name_en or "",
        "phone": row.phone or "",
        "contact_person": row.contact_person or "",
        "coverage": row.coverage or "",
        "address": row.address or "",
        "notes": row.notes or "",
        "sell_price": str(row.sell_price or Decimal("0")),
        "is_active": bool(row.is_active),
        "created_at": row.created_at.isoformat() if row.created_at else None,
        "updated_at": row.updated_at.isoformat() if row.updated_at else None,
    }


def list_shipping_companies(*, active_only: bool = False) -> list[dict]:
    qs = ShippingCompany.objects.using(_USING).all().order_by("code")
    if active_only:
        qs = qs.filter(is_active=True)
    return [serialize_shipping(r) for r in qs[:500]]


@transaction.atomic(using=_USING)
def create_shipping_company(*, data: dict) -> dict:
    name_ar = (data.get("name_ar") or data.get("name") or "").strip()
    if not name_ar:
        raise ValidationError("اسم شركة الشحن مطلوب.")
    code = (data.get("code") or "").strip() or catalog_service._next_code("SHP", ShippingCompany)
    row = ShippingCompany.objects.using(_USING).create(
        code=code,
        name_ar=name_ar,
        name_en=(data.get("name_en") or name_ar).strip(),
        phone=(data.get("phone") or "").strip(),
        contact_person=(data.get("contact_person") or data.get("contactPerson") or "").strip(),
        coverage=(data.get("coverage") or data.get("groupId") or "").strip(),
        address=(data.get("address") or "").strip(),
        notes=(data.get("notes") or "").strip(),
        sell_price=Decimal(str(data.get("sell_price") or data.get("sellPrice") or 0)),
        is_active=bool(data.get("is_active", data.get("status", "active") != "inactive")),
    )
    return serialize_shipping(row)


@transaction.atomic(using=_USING)
def update_shipping_company(pk, *, data: dict) -> dict:
    try:
        row = ShippingCompany.objects.using(_USING).get(pk=pk)
    except ShippingCompany.DoesNotExist:
        raise ValidationError("شركة الشحن غير موجودة.")
    mapping = {
        "name_ar": "name_ar",
        "name": "name_ar",
        "name_en": "name_en",
        "phone": "phone",
        "contact_person": "contact_person",
        "contactPerson": "contact_person",
        "coverage": "coverage",
        "groupId": "coverage",
        "address": "address",
        "notes": "notes",
        "code": "code",
    }
    for src, dst in mapping.items():
        if src in data and data[src] is not None:
            setattr(row, dst, str(data[src]).strip())
    if "sell_price" in data or "sellPrice" in data:
        row.sell_price = Decimal(str(data.get("sell_price", data.get("sellPrice") or 0)))
    if "is_active" in data:
        row.is_active = bool(data["is_active"])
    if "status" in data:
        row.is_active = str(data["status"]).lower() not in ("inactive", "معطل", "stopped")
    row.save(using=_USING)
    return serialize_shipping(row)


@transaction.atomic(using=_USING)
def archive_shipping_company(pk) -> None:
    try:
        row = ShippingCompany.objects.using(_USING).get(pk=pk)
    except ShippingCompany.DoesNotExist:
        raise ValidationError("شركة الشحن غير موجودة.")
    row.is_active = False
    row.save(using=_USING, update_fields=["is_active", "updated_at"])
