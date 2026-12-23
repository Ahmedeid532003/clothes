"""Structural masters auto-heal (season + customer taxonomy) on empty tenant."""

from django.test import TestCase, override_settings

from erp.db import erp_alias
from erp.models import Season
from erp.customer_models import CustomerGroup, CustomerType
from erp.accounting_models import Treasury
from erp.services import catalog as catalog_service
from erp.services import customers as customer_service
from erp.services.tenant_basics import ensure_operating_basics


@override_settings(CLOUD_SHARED_DB=True)
class TenantBasicsTests(TestCase):
    databases = {"default"}

    def test_ensure_operating_basics_creates_season_and_taxonomy(self):
        self.assertFalse(Season.objects.using(erp_alias()).exists())
        self.assertFalse(CustomerType.objects.using(erp_alias()).exists())

        out = ensure_operating_basics()
        self.assertTrue(out["season_id"])
        season = catalog_service.get_current_season()
        self.assertTrue(season.is_current)
        self.assertTrue(season.is_open)
        self.assertTrue(CustomerType.objects.using(erp_alias()).filter(is_active=True).exists())
        self.assertTrue(CustomerGroup.objects.using(erp_alias()).filter(is_active=True).exists())
        self.assertGreaterEqual(out["cash_treasuries"], 1)
        self.assertTrue(
            Treasury.objects.using(erp_alias())
            .filter(kind=Treasury.TreasuryKind.CASH, is_active=True)
            .exists()
        )

    def test_customer_meta_auto_seeds_empty_taxonomy(self):
        self.assertFalse(CustomerType.objects.using(erp_alias()).exists())
        meta = customer_service.customer_meta()
        self.assertGreater(len(meta["types"]), 0)
        self.assertGreater(len(meta["groups"]), 0)

    def test_get_current_season_auto_heals(self):
        self.assertFalse(Season.objects.using(erp_alias()).exists())
        season = catalog_service.get_current_season()
        self.assertEqual(season.code, "2026-ss")
