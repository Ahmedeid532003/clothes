"""Structural ERP masters required for CRUD (not demo transactional seed data).

After wipe --no-reseed, tenants could log in but product/customer create failed
(no open season / empty customer taxonomy). This module restores only operating
basics: season, customer types/groups, main branch+sale warehouse, and cash treasury.
"""

from __future__ import annotations

from erp.db import erp_alias
from erp.models import Branch, Season
from erp.services import branches as branch_service
from erp.services import customers as customer_service


def ensure_current_season(*, code: str = "2026-ss") -> Season:
    alias = erp_alias()
    season = (
        Season.objects.using(alias).filter(is_current=True, is_open=True).first()
    )
    if season:
        return season

    season = Season.objects.using(alias).filter(code=code).first()
    if season:
        Season.objects.using(alias).exclude(pk=season.pk).filter(is_current=True).update(
            is_current=False
        )
        season.is_open = True
        season.is_current = True
        season.save(using=alias, update_fields=["is_open", "is_current"])
        return season

    Season.objects.using(alias).filter(is_current=True).update(is_current=False)
    return Season.objects.using(alias).create(
        code=code,
        name_ar="صيف 2026",
        name_en="Summer 2026",
        is_open=True,
        is_current=True,
    )


def ensure_main_branch_warehouse() -> Branch | None:
    alias = erp_alias()
    branch = Branch.objects.using(alias).filter(is_active=True).order_by("code").first()
    if branch is None:
        branch = Branch.objects.using(alias).create(
            code="main",
            name_ar="الفرع الرئيسي",
            name_en="Main Branch",
            is_active=True,
        )
    branch_service.ensure_branch_sale_warehouse(branch)
    # Second outlet used across clothing ops — idempotent.
    central, _ = Branch.objects.using(alias).get_or_create(
        code="central",
        defaults={
            "name_ar": "المركزى",
            "name_en": "Central",
            "is_active": True,
        },
    )
    if not central.is_active:
        central.is_active = True
        if not (central.name_ar or "").strip():
            central.name_ar = "المركزى"
        central.save(using=alias, update_fields=["is_active", "name_ar"])
    branch_service.ensure_branch_sale_warehouse(central)
    return branch


def ensure_cash_treasury() -> int:
    """Ensure default GL cash/bank accounts and linked cash treasuries exist."""
    from erp.accounting_models import Treasury
    from erp.services.accounting_vouchers import ensure_default_treasuries

    ensure_default_treasuries()
    alias = erp_alias()
    return (
        Treasury.objects.using(alias)
        .filter(kind=Treasury.TreasuryKind.CASH, is_active=True)
        .count()
    )


def ensure_operating_basics() -> dict:
    """Idempotent structural masters — safe to call on every tenant session start."""
    season = ensure_current_season()
    taxonomy = customer_service.seed_customer_defaults()
    branch = ensure_main_branch_warehouse()
    cash_count = ensure_cash_treasury()
    return {
        "season_id": str(season.pk),
        "season_code": season.code,
        "branch_id": str(branch.pk) if branch else None,
        "types_created": taxonomy.get("types_created", 0),
        "groups_created": taxonomy.get("groups_created", 0),
        "cash_treasuries": cash_count,
    }
