"""Expense-type coding / seed integrity (isolated Django test DB)."""

from __future__ import annotations

from unittest.mock import patch

from django.test import SimpleTestCase, TestCase, override_settings

from erp.accounting_models import GeneralExpenseType, GlAccount
from erp.services import accounting as accounting_service


@override_settings(CLOUD_SHARED_DB=True)
@patch.object(accounting_service, "_using", return_value="default")
class ExpenseTypeCodeSequenceTests(TestCase):
    """Root EXP-### must increment across different code_segments."""

    databases = {"default"}

    def test_root_codes_unique_across_segments(self, _using_mock):
        a = accounting_service.create_expense_type(
            data={"name_ar": "إنترنت", "code_segment": "NET"}
        )
        b = accounting_service.create_expense_type(
            data={"name_ar": "إيجارات", "code_segment": "RENT"}
        )
        c = accounting_service.create_expense_type(
            data={"name_ar": "شحن", "code_segment": "SHIP"}
        )
        self.assertEqual(a.code, "EXP-001")
        self.assertEqual(b.code, "EXP-002")
        self.assertEqual(c.code, "EXP-003")
        self.assertEqual(
            GeneralExpenseType.objects.using("default").filter(is_active=True).count(),
            3,
        )

    def test_suggest_root_ignores_segment_for_sequence(self, _using_mock):
        accounting_service.create_expense_type(
            data={"name_ar": "إنترنت", "code_segment": "NET"}
        )
        suggested = accounting_service.suggest_expense_type_code(
            code_segment="RENT", name_ar="إيجارات"
        )
        self.assertEqual(suggested, "EXP-002")

    def test_ensure_default_completes_after_partial_seed(self, _using_mock):
        # Simulate historical partial seed (only first preset survived IntegrityError).
        accounting_service.create_expense_type(
            data={"name_ar": "إنترنت", "code_segment": "NET"}
        )
        self.assertEqual(
            GeneralExpenseType.objects.using("default").filter(is_active=True).count(),
            1,
        )
        GlAccount.objects.using("default").get_or_create(
            code="5100",
            defaults={
                "name_ar": "مصروفات تشغيل",
                "name_en": "مصروفات تشغيل",
                "account_type": GlAccount.AccountType.EXPENSE,
                "is_active": True,
            },
        )
        accounting_service.ensure_default_expense_types()
        names = set(
            GeneralExpenseType.objects.using("default")
            .filter(is_active=True, parent__isnull=True)
            .values_list("name_ar", flat=True)
        )
        for _seg, name_ar, _gl in accounting_service._EXPENSE_TYPE_PRESETS:
            self.assertIn(name_ar, names)
        codes = list(
            GeneralExpenseType.objects.using("default")
            .filter(is_active=True, parent__isnull=True)
            .values_list("code", flat=True)
        )
        self.assertEqual(len(codes), len(set(codes)), "duplicate root codes after seed")

    def test_soft_delete_stays_hidden_and_is_not_reseeded(self, _using_mock):
        row = accounting_service.create_expense_type(
            data={"name_ar": "إنترنت", "code_segment": "NET"}
        )
        accounting_service.soft_delete_expense_type(row)
        active = accounting_service.list_expense_types_flat()
        self.assertEqual(active, [])
        self.assertTrue(accounting_service.expense_types_any_exist())
        accounting_service.ensure_default_expense_types()
        names = set(
            GeneralExpenseType.objects.using("default")
            .filter(is_active=True, parent__isnull=True)
            .values_list("name_ar", flat=True)
        )
        self.assertNotIn("إنترنت", names)
        # باقي البذور تُكمَّل ما عدا المحذوف
        self.assertIn("إيجارات", names)


class ExpenseTypeNormalizeTests(SimpleTestCase):
    def test_normalize_segment(self):
        self.assertEqual(accounting_service._normalize_segment("mnt", "صيانة"), "MNT")
        self.assertEqual(accounting_service._normalize_segment("", "Office"), "OFFICE")
