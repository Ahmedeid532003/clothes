"""ملاك المنشأة — مستخدمو النظام بعلامة is_owner (للسندات والتصنيفات)."""

from __future__ import annotations

import re
import unicodedata

from django.core.exceptions import ValidationError
from django.db import transaction

from erp.db import erp_alias
from erp.models import User
from saas.models import GlobalUsername
from tenancy.context import get_current_tenant

_USING = erp_alias()


def _owner_notes(user: User) -> str:
    perms = user.permissions if isinstance(user.permissions, dict) else {}
    return str(perms.get("owner_notes") or "").strip()


def _set_owner_notes(user: User, notes: str) -> None:
    perms = dict(user.permissions) if isinstance(user.permissions, dict) else {}
    text = (notes or "").strip()
    if text:
        perms["owner_notes"] = text
    else:
        perms.pop("owner_notes", None)
    user.permissions = perms


def _serialize(u: User) -> dict:
    return {
        "id": str(u.pk),
        "code": u.employee_code or u.username,
        "name_ar": u.full_name or u.username,
        "name_en": u.full_name or u.username,
        "phone": u.phone or "",
        "notes": _owner_notes(u),
        "is_active": bool(u.is_active),
    }


def _slug_username(name: str) -> str:
    """ASCII-ish username for login registry; Arabic names get owner_<hash> style."""
    normalized = unicodedata.normalize("NFKD", name or "")
    ascii_part = normalized.encode("ascii", "ignore").decode("ascii")
    cleaned = re.sub(r"[^\w.@+-]", "", ascii_part.replace(" ", ".")).strip("._")[:80]
    if cleaned and re.search(r"[A-Za-z0-9]", cleaned):
        base = cleaned.lower()
    else:
        # Arabic / non-latin display name — stable short token
        digits = "".join(str(ord(ch) % 10) for ch in (name or "o")[:8])
        base = f"owner{digits}" or "owner"
    candidate = base
    n = 1
    while (
        User.objects.using(_USING).filter(username=candidate).exists()
        or GlobalUsername.objects.filter(username=candidate).exists()
    ):
        n += 1
        candidate = f"{base[:100]}{n}"
    return candidate


def list_owners() -> list[dict]:
    qs = (
        User.objects.using(_USING)
        .filter(is_owner=True)
        .order_by("full_name", "username")
    )
    return [_serialize(u) for u in qs]


@transaction.atomic(using=_USING)
def create_owner(*, data: dict) -> dict:
    name = (data.get("name_ar") or data.get("full_name") or data.get("name_en") or "").strip()
    if not name:
        raise ValidationError("اسم المالك مطلوب.")
    phone = (data.get("phone") or "").strip()
    notes = (data.get("notes") or "").strip()
    is_active = data.get("is_active", True)
    if isinstance(is_active, str):
        is_active = is_active.lower() not in ("0", "false", "no")

    username = _slug_username(name)
    # بدون كلمة مرور قابلة للاستخدام — المالك للتصنيفات/السندات وليس حساب دخول جديد
    user = User.objects.db_manager(_USING).create_user(
        username=username,
        password=None,
        full_name=name,
        phone=phone,
        is_active=bool(is_active),
        is_owner=True,
        is_staff=False,
        branch_access_mode=User.BranchAccessMode.ALL,
    )
    user.set_unusable_password()
    _set_owner_notes(user, notes)
    user.save(
        using=_USING,
        update_fields=["password", "permissions", "full_name", "phone", "is_active", "updated_at"],
    )

    tenant = get_current_tenant()
    if tenant is not None and not GlobalUsername.objects.filter(username=username).exists():
        GlobalUsername.objects.create(username=username, tenant=tenant)

    return _serialize(user)


@transaction.atomic(using=_USING)
def update_owner(pk, *, data: dict) -> dict:
    try:
        user = User.objects.using(_USING).get(pk=pk, is_owner=True)
    except User.DoesNotExist as exc:
        raise ValidationError("المالك غير موجود.") from exc

    if "name_ar" in data or "full_name" in data or "name_en" in data:
        name = (
            data.get("name_ar")
            or data.get("full_name")
            or data.get("name_en")
            or user.full_name
        )
        user.full_name = str(name or "").strip()
    if "phone" in data:
        user.phone = str(data.get("phone") or "").strip()
    if "notes" in data:
        _set_owner_notes(user, str(data.get("notes") or ""))
    if "is_active" in data:
        val = data.get("is_active")
        if isinstance(val, str):
            val = val.lower() not in ("0", "false", "no")
        user.is_active = bool(val)
    user.save(using=_USING)
    return _serialize(user)


@transaction.atomic(using=_USING)
def delete_owner(pk) -> None:
    try:
        user = User.objects.using(_USING).get(pk=pk, is_owner=True)
    except User.DoesNotExist as exc:
        raise ValidationError("المالك غير موجود.") from exc
    # إزالة من قائمة الملاك دون مسح سجل المستخدم بالكامل
    user.is_owner = False
    user.is_active = False
    user.save(using=_USING, update_fields=["is_owner", "is_active", "updated_at"])
