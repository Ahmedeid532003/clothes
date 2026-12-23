"""Expanded cross-module BE/DB workflows: transfer, scrap, expense→treasury,
installments, banking cheques, HR payroll record, concurrency, financial recon.
Isolated Django test DB only — never production.
"""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import date, timedelta
from decimal import Decimal
from unittest.mock import patch

from django.db import connection, transaction
from django.test import TransactionTestCase, override_settings
from django.test import TestCase
from rest_framework.exceptions import ValidationError
from rest_framework.test import APIClient

from erp.accounting_models import (
    AccountingSettings,
    GeneralExpenseType,
    GeneralExpenseVoucher,
    GlAccount,
    JournalEntry,
    Treasury,
    TreasuryMovement,
)
from erp.banking_models import Bank, BankAccount, BankAccountMovement, Cheque
from erp.catalog_models import ProductColor, ProductSize
from erp.customer_models import Customer, CustomerGroup, CustomerType
from erp.db import erp_alias
from erp.hr_payroll_models import PayrollPayment, PayrollPaymentType
from erp.models import Branch, BranchWarehouse, InventorySettings, Season, User, Warehouse
from erp.product_models import (
    ProductVariant,
    StockAddition,
    StockBalance,
    StockScrap,
    StockTransfer,
)
from erp.receivable_models import InstallmentContract, InstallmentLine, ReceivablePayment
from erp.sale_models import Sale
from erp.services import accounting_treasury as treasury_service
from erp.services import accounting_vouchers as voucher_service
from erp.services import banking as banking_service
from erp.services import catalog as catalog_service
from erp.services import hr_payroll as payroll_service
from erp.services import pos as pos_service
from erp.services import receivables as receivable_service
from erp.services import stock as stock_service
from erp.supplier_models import Supplier, SupplierGroup, SupplierType
from saas.models import Plan, Tenant


def _qty(warehouse_id, variant_id) -> Decimal:
    bal = (
        StockBalance.objects.using(erp_alias())
        .filter(warehouse_id=warehouse_id, variant_id=variant_id)
        .first()
    )
    return bal.quantity if bal else Decimal("0")


def _je_balanced(je: JournalEntry) -> bool:
    line_debit = sum((ln.debit for ln in je.lines.all()), Decimal("0"))
    line_credit = sum((ln.credit for ln in je.lines.all()), Decimal("0"))
    return (
        je.total_debit == je.total_credit
        and line_debit == line_credit
        and line_debit == je.total_debit
    )


@override_settings(CLOUD_SHARED_DB=True)
class EnterpriseWorkflowFixture(TestCase):
    databases = {"default"}

    def setUp(self):
        self.assertEqual(erp_alias(), "default")
        self.owner = User.objects.create(
            username="owner@ent",
            employee_code="OWN_E",
            full_name="Owner Ent",
            is_owner=True,
            is_active=True,
        )
        self.owner.set_password("testpass123")
        self.owner.save()

        self.branch = Branch.objects.create(
            code="br-e1", name_ar="فرع مؤسسي", is_active=True
        )
        self.warehouse = Warehouse.objects.create(
            code="wh-e1",
            name_ar="مخزن بيع",
            primary_branch=self.branch,
            is_active=True,
        )
        self.warehouse2 = Warehouse.objects.create(
            code="wh-e2",
            name_ar="مخزن تخزين",
            primary_branch=self.branch,
            is_active=True,
        )
        BranchWarehouse.objects.create(
            branch=self.branch, warehouse=self.warehouse, is_default=True
        )
        self.owner.default_branch = self.branch
        self.owner.save(update_fields=["default_branch"])

        self.season = Season.objects.create(
            code="ss-e", name_ar="موسم", is_open=True, is_current=True
        )
        self.size = ProductSize.objects.create(code="L", name_ar="L", is_active=True)
        self.color = ProductColor.objects.create(
            code="RED", name_ar="أحمر", is_active=True
        )
        st = SupplierType.objects.create(code="ST-E", name_ar="محلي", is_active=True)
        sg = SupplierGroup.objects.create(code="SG-E", name_ar="مجموعة", is_active=True)
        self.supplier = Supplier.objects.create(
            code="SUP-E",
            name_ar="مورد",
            supplier_type=st,
            supplier_group=sg,
            is_active=True,
        )
        InventorySettings.objects.update_or_create(
            pk=1, defaults={"pos_require_seller_on_scan": False}
        )
        AccountingSettings.objects.update_or_create(
            pk=1,
            defaults={
                "require_open_shift_for_pos": False,
                "block_new_shift_if_pending": False,
                "expense_approval_limit": Decimal("999999"),
                "user_transfer_limit": Decimal("999999"),
            },
        )
        self.product = catalog_service.create_product(
            data={
                "name_ar": "منتج مؤسسي",
                "season": self.season.id,
                "supplier": self.supplier.id,
                "purchase_price": "40",
                "sale_price": "90",
                "size_ids": [self.size.id],
                "color_ids": [self.color.id],
            }
        )
        self.variant = ProductVariant.objects.get(product=self.product)

    def _stock(self, qty: str = "50"):
        addition = stock_service.create_addition(
            data={
                "warehouse": self.warehouse.id,
                "purpose": StockAddition.Purpose.OTHER,
                "lines": [{"variant": self.variant.id, "quantity": qty}],
            },
            user=self.owner,
        )
        stock_service.approve_addition(addition.id)

    def _ensure_treasury_funded(self, amount: str = "10000") -> Treasury:
        voucher_service.ensure_default_treasuries()
        treasury = (
            Treasury.objects.using(erp_alias())
            .filter(kind=Treasury.TreasuryKind.CASH, is_active=True)
            .order_by("code")
            .first()
        )
        mov = treasury_service.create_treasury_movement(
            data={
                "movement_date": date.today().isoformat(),
                "movement_type": TreasuryMovement.MovementType.RECEIPT,
                "treasury": str(treasury.pk),
                "amount": amount,
                "notes": "تمويل اختبار",
            },
            user=self.owner,
        )
        treasury_service.post_treasury_movement(mov.pk, self.owner)
        return treasury


@override_settings(CLOUD_SHARED_DB=True)
class TransferAndScrapWorkflowTests(EnterpriseWorkflowFixture):
    def test_transfer_moves_stock_between_warehouses(self):
        self._stock("20")
        before_src = _qty(self.warehouse.id, self.variant.id)
        before_dst = _qty(self.warehouse2.id, self.variant.id)
        tr = stock_service.create_transfer(
            data={
                "transfer_type": StockTransfer.TransferType.WAREHOUSE_WAREHOUSE,
                "from_warehouse": self.warehouse.id,
                "to_warehouse": self.warehouse2.id,
                "requires_approval": False,
                "lines": [{"variant": self.variant.id, "quantity": "7"}],
            },
            user=self.owner,
        )
        stock_service.approve_transfer(tr.id, self.owner)
        self.assertEqual(
            _qty(self.warehouse.id, self.variant.id), before_src - Decimal("7")
        )
        self.assertEqual(
            _qty(self.warehouse2.id, self.variant.id), before_dst + Decimal("7")
        )
        tr.refresh_from_db()
        self.assertEqual(tr.status, StockTransfer.Status.APPROVED)

    def test_cannot_cancel_approved_transfer(self):
        self._stock("5")
        tr = stock_service.create_transfer(
            data={
                "transfer_type": StockTransfer.TransferType.WAREHOUSE_WAREHOUSE,
                "from_warehouse": self.warehouse.id,
                "to_warehouse": self.warehouse2.id,
                "requires_approval": False,
                "lines": [{"variant": self.variant.id, "quantity": "2"}],
            },
            user=self.owner,
        )
        stock_service.approve_transfer(tr.id, self.owner)
        with self.assertRaises(ValidationError):
            stock_service.cancel_transfer(tr.id)

    def test_scrap_decrements_stock_and_blocks_reapprove(self):
        self._stock("10")
        before = _qty(self.warehouse.id, self.variant.id)
        scrap = stock_service.create_scrap(
            data={
                "warehouse": self.warehouse.id,
                "reason": "تلف اختبار",
                "lines": [{"variant": self.variant.id, "quantity": "3"}],
            },
            user=self.owner,
        )
        stock_service.approve_scrap(scrap.id)
        self.assertEqual(_qty(self.warehouse.id, self.variant.id), before - Decimal("3"))
        with self.assertRaises(ValidationError):
            stock_service.approve_scrap(scrap.id)
        with self.assertRaises(ValidationError):
            stock_service.cancel_scrap(scrap.id)


@override_settings(CLOUD_SHARED_DB=True)
class ExpenseTreasuryWorkflowTests(EnterpriseWorkflowFixture):
    def test_expense_post_creates_balanced_je_and_treasury_payment(self):
        treasury = self._ensure_treasury_funded("5000")
        bal_before = treasury_service.treasury_balance(treasury.pk)

        exp_gl, _ = GlAccount.objects.using(erp_alias()).get_or_create(
            code="5100",
            defaults={
                "name_ar": "مصروفات تشغيل",
                "name_en": "OpEx",
                "account_type": GlAccount.AccountType.EXPENSE,
                "is_active": True,
            },
        )
        et = GeneralExpenseType.objects.using(erp_alias()).create(
            code="EXP-T1",
            name_ar="إنترنت اختبار",
            gl_account=exp_gl,
            is_active=True,
        )
        voucher = voucher_service.create_expense_voucher(
            data={
                "voucher_date": date.today().isoformat(),
                "expense_type": str(et.pk),
                "amount": "150",
                "tax_amount": "0",
                "treasury": str(treasury.pk),
                "payment_method": GeneralExpenseVoucher.PaymentMethod.CASH,
                "beneficiary": "مزود خدمة",
            },
            user=self.owner,
        )
        voucher_service.approve_expense_voucher(voucher.pk, self.owner)
        posted = voucher_service.post_expense_voucher(voucher.pk, self.owner)

        self.assertEqual(posted.status, GeneralExpenseVoucher.Status.POSTED)
        self.assertIsNotNone(posted.journal_entry_id)
        je = JournalEntry.objects.get(pk=posted.journal_entry_id)
        self.assertTrue(_je_balanced(je))
        self.assertEqual(je.entry_kind, JournalEntry.EntryKind.SYSTEM)

        payments = list(
            TreasuryMovement.objects.using(erp_alias()).filter(
                treasury=treasury,
                movement_type=TreasuryMovement.MovementType.PAYMENT,
                status=TreasuryMovement.Status.POSTED,
                notes__contains=posted.code,
            )
        )
        self.assertEqual(len(payments), 1)
        self.assertEqual(payments[0].amount, Decimal("150"))
        self.assertEqual(
            treasury_service.treasury_balance(treasury.pk),
            bal_before - Decimal("150"),
        )

    def test_cannot_repost_or_cancel_posted_expense(self):
        treasury = self._ensure_treasury_funded("2000")
        exp_gl, _ = GlAccount.objects.using(erp_alias()).get_or_create(
            code="5100",
            defaults={
                "name_ar": "مصروفات تشغيل",
                "name_en": "OpEx",
                "account_type": GlAccount.AccountType.EXPENSE,
                "is_active": True,
            },
        )
        et = GeneralExpenseType.objects.using(erp_alias()).create(
            code="EXP-T2",
            name_ar="إيجار",
            gl_account=exp_gl,
            is_active=True,
        )
        voucher = voucher_service.create_expense_voucher(
            data={
                "voucher_date": date.today().isoformat(),
                "expense_type": str(et.pk),
                "amount": "80",
                "treasury": str(treasury.pk),
            },
            user=self.owner,
        )
        voucher_service.approve_expense_voucher(voucher.pk, self.owner)
        voucher_service.post_expense_voucher(voucher.pk, self.owner)
        with self.assertRaises(ValidationError):
            voucher_service.post_expense_voucher(voucher.pk, self.owner)
        with self.assertRaises(ValidationError):
            voucher_service.cancel_expense_voucher(voucher.pk)

    def test_expense_post_rolls_back_when_treasury_insufficient(self):
        voucher_service.ensure_default_treasuries()
        treasury = (
            Treasury.objects.using(erp_alias())
            .filter(kind=Treasury.TreasuryKind.CASH, is_active=True)
            .order_by("code")
            .first()
        )
        # No funding — balance 0
        exp_gl, _ = GlAccount.objects.using(erp_alias()).get_or_create(
            code="5100",
            defaults={
                "name_ar": "مصروفات تشغيل",
                "name_en": "OpEx",
                "account_type": GlAccount.AccountType.EXPENSE,
                "is_active": True,
            },
        )
        et = GeneralExpenseType.objects.using(erp_alias()).create(
            code="EXP-T3",
            name_ar="كهرباء",
            gl_account=exp_gl,
            is_active=True,
        )
        voucher = voucher_service.create_expense_voucher(
            data={
                "voucher_date": date.today().isoformat(),
                "expense_type": str(et.pk),
                "amount": "50",
                "treasury": str(treasury.pk),
            },
            user=self.owner,
        )
        voucher_service.approve_expense_voucher(voucher.pk, self.owner)
        with self.assertRaises(ValidationError):
            voucher_service.post_expense_voucher(voucher.pk, self.owner)
        voucher.refresh_from_db()
        self.assertEqual(voucher.status, GeneralExpenseVoucher.Status.APPROVED)
        self.assertIsNone(voucher.journal_entry_id)


@override_settings(CLOUD_SHARED_DB=True)
class InstallmentWorkflowTests(EnterpriseWorkflowFixture):
    def test_installment_collect_allocates_and_posts_treasury_receipt(self):
        ct = CustomerType.objects.create(code="CT1", name_ar="فرد", is_active=True)
        cg = CustomerGroup.objects.create(code="CG1", name_ar="عادي", is_active=True)
        customer = Customer.objects.create(
            code="CUS-E1",
            name_ar="عميل أقساط",
            customer_type=ct,
            customer_group=cg,
            is_active=True,
            balance_due=Decimal("600"),
        )
        contract = receivable_service.create_installment_contract(
            {
                "customer": str(customer.pk),
                "principal_amount": "600",
                "num_installments": 3,
                "first_due_after_days": 0,
            },
            self.owner,
        )
        receivable_service.approve_contract(contract["id"], self.owner)
        treasury = self._ensure_treasury_funded("1000")
        bal_before = treasury_service.treasury_balance(treasury.pk)

        result = receivable_service.collect_installment_payment(
            customer_id=customer.pk,
            amount=Decimal("200"),
            method=ReceivablePayment.Method.CASH,
            user=self.owner,
        )
        self.assertEqual(Decimal(result["amount"]), Decimal("200"))
        self.assertTrue(result["allocations"])
        paid_lines = InstallmentLine.objects.filter(
            contract_id=contract["id"], status=InstallmentLine.Status.PAID
        )
        self.assertGreaterEqual(paid_lines.count(), 1)
        self.assertEqual(
            treasury_service.treasury_balance(treasury.pk),
            bal_before + Decimal("200"),
        )


@override_settings(CLOUD_SHARED_DB=True)
class BankingChequeWorkflowTests(EnterpriseWorkflowFixture):
    def test_cheque_pay_posts_bank_withdrawal_and_blocks_repay(self):
        bank = banking_service.create_bank(data={"name_ar": "بنك اختبار", "code": "BNK-E"})
        account = banking_service.create_bank_account(
            data={
                "name_ar": "حساب جاري",
                "bank": str(bank.pk),
                "account_number": "111",
                "opening_balance": "5000",
            }
        )
        cheque = banking_service.create_cheque(
            data={
                "cheque_number": "CHQ-100",
                "bank_account": str(account.pk),
                "amount": "300",
                "due_date": (date.today() + timedelta(days=7)).isoformat(),
                "party_name": "مورد شيك",
                "direction": Cheque.Direction.PAYABLE,
            },
            user=self.owner,
        )
        paid = banking_service.pay_cheque(
            cheque.pk, self.owner, data={"pay_source": Cheque.PaySource.BANK}
        )
        self.assertEqual(paid.status, Cheque.Status.PAID)
        movements = BankAccountMovement.objects.filter(
            bank_account=account,
            status=BankAccountMovement.Status.POSTED,
            movement_type=BankAccountMovement.MovementType.WITHDRAWAL,
        )
        self.assertTrue(movements.filter(amount=Decimal("300")).exists())
        with self.assertRaises(ValidationError):
            banking_service.pay_cheque(cheque.pk, self.owner)
        with self.assertRaises(ValidationError):
            banking_service.cancel_cheque(cheque.pk)


@override_settings(CLOUD_SHARED_DB=True)
class HrPayrollRecordTests(EnterpriseWorkflowFixture):
    def test_payroll_payment_creates_record_and_posts_gl(self):
        """HR payroll payment records cash out + expense/advance JE."""
        from erp.services import financial_posting as fin_post
        from erp.services import accounting_vouchers as voucher_service
        from erp.services import accounting_treasury as treasury_service
        from erp.accounting_models import Treasury, TreasuryMovement

        voucher_service.ensure_default_treasuries()
        cash = (
            Treasury.objects.using(erp_alias())
            .filter(kind=Treasury.TreasuryKind.CASH, is_active=True)
            .first()
        )
        mov = treasury_service.create_treasury_movement(
            data={
                "movement_date": date.today(),
                "movement_type": TreasuryMovement.MovementType.RECEIPT,
                "treasury": str(cash.pk),
                "amount": "5000",
                "notes": "تمويل رواتب اختبار",
            },
            user=self.owner,
        )
        treasury_service.post_treasury_movement(mov.pk, self.owner)

        payroll_service.ensure_payroll_seeded()
        pt = PayrollPaymentType.objects.using(erp_alias()).filter(is_active=True).first()
        self.assertIsNotNone(pt)
        row = payroll_service.create_payroll_payment(
            self.owner,
            {
                "employee_id": str(self.owner.pk),
                "payment_type_id": str(pt.pk),
                "amount": "1000",
                "payment_date": date.today().isoformat(),
                "period_year": date.today().year,
                "period_month": date.today().month,
            },
        )
        self.assertEqual(Decimal(row["amount"]), Decimal("1000"))
        self.assertTrue(PayrollPayment.objects.filter(pk=row["id"]).exists())
        je = fin_post.find_posted_je(source_type="payroll_payment", source_id=row["id"])
        self.assertIsNotNone(je)
        self.assertEqual(je.total_debit, Decimal("1000"))


@override_settings(CLOUD_SHARED_DB=True)
class FinancialReconciliationTests(EnterpriseWorkflowFixture):
    def test_stock_balance_matches_approved_additions_minus_sales_scrap(self):
        self._stock("30")
        sale = pos_service.create_sale(
            branch=self.branch,
            user=self.owner,
            data={
                "payment_method": Sale.PaymentMethod.CASH,
                "lines": [
                    {
                        "variant": str(self.variant.id),
                        "quantity": "5",
                        "unit_price": "90",
                    }
                ],
                "payments": [{"payment_method": "cash", "amount": "450"}],
            },
        )
        self.assertEqual(sale.status, Sale.Status.COMPLETED)
        scrap = stock_service.create_scrap(
            data={
                "warehouse": self.warehouse.id,
                "reason": "هالك تسوية",
                "lines": [{"variant": self.variant.id, "quantity": "2"}],
            },
            user=self.owner,
        )
        stock_service.approve_scrap(scrap.id)
        # Independent recompute: additions 30 − sale 5 − scrap 2
        self.assertEqual(_qty(self.warehouse.id, self.variant.id), Decimal("23"))


@override_settings(CLOUD_SHARED_DB=True)
class ConcurrentStockDepletionTests(TransactionTestCase):
    """True concurrent POS depletion — needs TransactionTestCase."""

    databases = {"default"}

    def setUp(self):
        self.owner = User.objects.create(
            username="owner@conc",
            employee_code="OWN_C",
            full_name="Owner Conc",
            is_owner=True,
            is_active=True,
        )
        self.owner.set_password("testpass123")
        self.owner.save()
        self.branch = Branch.objects.create(
            code="br-c", name_ar="فرع تزامن", is_active=True
        )
        self.warehouse = Warehouse.objects.create(
            code="wh-c",
            name_ar="مخزن",
            primary_branch=self.branch,
            is_active=True,
        )
        BranchWarehouse.objects.create(
            branch=self.branch, warehouse=self.warehouse, is_default=True
        )
        self.owner.default_branch = self.branch
        self.owner.save(update_fields=["default_branch"])
        self.season = Season.objects.create(
            code="ss-c", name_ar="موسم", is_open=True, is_current=True
        )
        size = ProductSize.objects.create(code="S", name_ar="S", is_active=True)
        color = ProductColor.objects.create(code="BLU", name_ar="أزرق", is_active=True)
        st = SupplierType.objects.create(code="ST-C", name_ar="محلي", is_active=True)
        sg = SupplierGroup.objects.create(code="SG-C", name_ar="مجموعة", is_active=True)
        supplier = Supplier.objects.create(
            code="SUP-C",
            name_ar="مورد",
            supplier_type=st,
            supplier_group=sg,
            is_active=True,
        )
        InventorySettings.objects.update_or_create(
            pk=1, defaults={"pos_require_seller_on_scan": False}
        )
        AccountingSettings.objects.update_or_create(
            pk=1,
            defaults={
                "require_open_shift_for_pos": False,
                "block_new_shift_if_pending": False,
            },
        )
        product = catalog_service.create_product(
            data={
                "name_ar": "منتج تزامن",
                "season": self.season.id,
                "supplier": supplier.id,
                "purchase_price": "10",
                "sale_price": "20",
                "size_ids": [size.id],
                "color_ids": [color.id],
            }
        )
        self.variant = ProductVariant.objects.get(product=product)
        addition = stock_service.create_addition(
            data={
                "warehouse": self.warehouse.id,
                "purpose": StockAddition.Purpose.OTHER,
                "lines": [{"variant": self.variant.id, "quantity": "1"}],
            },
            user=self.owner,
        )
        stock_service.approve_addition(addition.id)

    def test_concurrent_sales_cannot_oversell_single_unit(self):
        if connection.vendor == "sqlite":
            self.skipTest(
                "sqlite cannot run concurrent writers (table locked); oversell lock is covered on Turso/Postgres"
            )
        def _sell():
            # Each worker needs its own DB connection
            connection.close()
            try:
                pos_service.create_sale(
                    branch=self.branch,
                    user=self.owner,
                    data={
                        "payment_method": Sale.PaymentMethod.CASH,
                        "lines": [
                            {
                                "variant": str(self.variant.id),
                                "quantity": "1",
                                "unit_price": "20",
                            }
                        ],
                        "payments": [{"payment_method": "cash", "amount": "20"}],
                    },
                )
                return "ok"
            except ValidationError:
                return "reject"
            except Exception as exc:  # pragma: no cover
                return f"err:{type(exc).__name__}:{exc}"
            finally:
                connection.close()

        connection.close()
        results = []
        with ThreadPoolExecutor(max_workers=2) as pool:
            futures = [pool.submit(_sell) for _ in range(2)]
            for fut in as_completed(futures):
                results.append(fut.result())
        connection.close()

        self.assertEqual(results.count("ok"), 1, results)
        self.assertEqual(results.count("reject"), 1, results)
        self.assertFalse(any(r.startswith("err:") for r in results), results)
        self.assertEqual(_qty(self.warehouse.id, self.variant.id), Decimal("0"))
        self.assertEqual(Sale.objects.filter(code__startswith="SL-").count(), 1)


@override_settings(CLOUD_SHARED_DB=True)
class SecurityApiRegressionTests(TestCase):
    databases = {"default"}

    def setUp(self):
        self._ensure_patch = patch("tenancy.services.ensure_tenant_connection")
        self._ensure_patch.start()
        self.addCleanup(self._ensure_patch.stop)
        self.plan = Plan.objects.create(
            code="ent-plan",
            name="Ent",
            max_branches=5,
            max_users=10,
            max_concurrent_users=5,
        )
        self.tenant = Tenant.objects.create(
            name="Ent Tenant",
            slug="enttenant",
            db_name="test_ent_tenant",
            status=Tenant.Status.ACTIVE,
            plan=self.plan,
        )
        self.owner = User.objects.create(
            username="owner@enttenant",
            employee_code="OE1",
            full_name="Owner",
            is_owner=True,
            is_active=True,
        )
        self.owner.set_password("testpass123")
        self.owner.save()
        self.client = APIClient()

    def test_wrong_tenant_slug_login_rejected(self):
        resp = self.client.post(
            "/api/v1/auth/login/",
            {"username": self.owner.username, "password": "testpass123"},
            format="json",
            HTTP_X_TENANT_SLUG="nonexistent-slug-xyz",
        )
        self.assertIn(resp.status_code, (400, 404))

    def test_me_requires_auth(self):
        resp = self.client.get(
            "/api/v1/auth/me/",
            HTTP_X_TENANT_SLUG=self.tenant.slug,
        )
        self.assertEqual(resp.status_code, 401)
