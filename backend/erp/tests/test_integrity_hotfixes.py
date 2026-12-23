"""Regression for enterprise audit hotfixes (alias + installment AR + treasury fail-loud)."""

from __future__ import annotations

from datetime import date
from decimal import Decimal

from django.test import TestCase, override_settings

from erp.customer_models import Customer, CustomerGroup, CustomerType
from erp.db import erp_alias
from erp.models import User
from erp.receivable_models import (
    InstallmentContract,
    InstallmentLine,
    InstallmentPlanTemplate,
)
from erp.services import accounting as accounting_service
from erp.services import receivables as receivables_service
from erp.services.accounting_vouchers import ensure_default_treasuries


@override_settings(CLOUD_SHARED_DB=True)
class IntegrityHotfixTests(TestCase):
    databases = {"default"}

    def setUp(self):
        self.assertEqual(erp_alias(), "default")
        self.assertEqual(accounting_service._using(), "default")
        ensure_default_treasuries()
        self.user = User.objects.create(
            username="audit@test",
            employee_code="A1",
            full_name="Auditor",
            is_owner=True,
            is_active=True,
        )
        self.ctype = CustomerType.objects.create(code="CT1", name_ar="فرد")
        self.cgroup = CustomerGroup.objects.create(code="CG1", name_ar="عادي", is_active=True)
        self.customer = Customer.objects.create(
            code="C1",
            name_ar="عميل اختبار",
            customer_type=self.ctype,
            customer_group=self.cgroup,
            balance_due=Decimal("500.00"),
            total_collected=Decimal("0"),
        )
        self.plan = InstallmentPlanTemplate.objects.create(
            code="IP1",
            name_ar="خطة",
            default_num_installments=2,
            is_active=True,
        )
        self.contract = InstallmentContract.objects.create(
            code="IC1",
            customer=self.customer,
            plan=self.plan,
            principal_amount=Decimal("500.00"),
            installment_amount=Decimal("250.00"),
            num_installments=2,
            status=InstallmentContract.Status.ACTIVE,
        )
        InstallmentLine.objects.create(
            contract=self.contract,
            sequence=1,
            due_date=date(2026, 1, 1),
            amount_due=Decimal("250.00"),
            amount_paid=Decimal("0"),
            status=InstallmentLine.Status.DUE,
        )
        InstallmentLine.objects.create(
            contract=self.contract,
            sequence=2,
            due_date=date(2026, 2, 1),
            amount_due=Decimal("250.00"),
            amount_paid=Decimal("0"),
            status=InstallmentLine.Status.SCHEDULED,
        )

    def test_accounting_alias_matches_erp_alias_under_shared_db(self):
        self.assertEqual(accounting_service._using(), erp_alias())

    def test_collect_installment_updates_customer_balance_due(self):
        result = receivables_service.collect_installment_payment(
            customer_id=self.customer.pk,
            amount=Decimal("100.00"),
            method="cash",
            reference="t1",
            user=self.user,
        )
        self.customer.refresh_from_db()
        self.assertEqual(self.customer.balance_due, Decimal("400.00"))
        self.assertEqual(self.customer.total_collected, Decimal("100.00"))
        self.assertEqual(Decimal(result["amount"]), Decimal("100.00"))
        self.assertEqual(Decimal(result["unallocated"]), Decimal("0.00"))

    def test_collect_installment_overpay_only_applies_open_balance(self):
        result = receivables_service.collect_installment_payment(
            customer_id=self.customer.pk,
            amount=Decimal("999.00"),
            method="cash",
            reference="t2",
            user=self.user,
        )
        self.customer.refresh_from_db()
        self.assertEqual(Decimal(result["amount"]), Decimal("500.00"))
        self.assertEqual(Decimal(result["unallocated"]), Decimal("499.00"))
        self.assertEqual(self.customer.balance_due, Decimal("0.00"))
        self.assertEqual(self.customer.total_collected, Decimal("500.00"))
