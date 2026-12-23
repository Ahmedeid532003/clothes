"""Income statement / balance sheet must not 500 on empty revenue/expense sections."""

from datetime import date
from decimal import Decimal

from django.test import TestCase, override_settings

from erp.accounting_models import GlAccount
from erp.db import erp_alias
from erp.services import accounting_reports as report_service


@override_settings(CLOUD_SHARED_DB=True)
class AccountingReportsEmptyTests(TestCase):
    databases = {"default"}

    def test_income_statement_empty_sections_returns_zeros(self):
        data = report_service.income_statement(
            from_date=date(2026, 1, 1),
            to_date=date(2026, 12, 31),
        )
        self.assertEqual(data["total_revenue"], "0.00")
        self.assertEqual(data["total_expenses"], "0.00")
        self.assertEqual(data["net_profit"], "0.00")

    def test_balance_sheet_with_asset_only_does_not_crash(self):
        alias = erp_alias()
        GlAccount.objects.using(alias).create(
            code="1300-TEST",
            name_ar="مخزون اختبار",
            name_en="Test stock",
            account_type=GlAccount.AccountType.ASSET,
            is_active=True,
        )
        # No posted journals → empty sections still must serialize
        data = report_service.balance_sheet(as_of=date(2026, 12, 1))
        self.assertEqual(data["total_assets"], "0.00")
        self.assertEqual(data["total_liabilities"], "0.00")
        self.assertIsInstance(Decimal(data["total_equity"]), Decimal)
