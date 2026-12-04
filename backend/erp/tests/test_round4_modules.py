"""Round 4 — stock count, cheques JE, cash shifts, installments."""

from __future__ import annotations

from datetime import date, timedelta
from decimal import Decimal

from django.test import TestCase, override_settings
from rest_framework.exceptions import ValidationError

from erp.accounting_models import CashShift, JournalEntry, Treasury, TreasuryMovement
from erp.banking_models import BankAccountMovement, Cheque
from erp.catalog_models import ProductColor, ProductSize
from erp.customer_models import Customer, CustomerGroup, CustomerType
from erp.db import erp_alias
from erp.models import Branch, BranchWarehouse, InventorySettings, Season, User, Warehouse
from erp.product_models import ProductVariant, StockBalance, StockCount
from erp.receivable_models import InstallmentLine, ReceivablePayment
from erp.services import accounting_treasury as treasury_service
from erp.services import accounting_vouchers as voucher_service
from erp.services import banking as banking_service
from erp.services import catalog as catalog_service
from erp.services import financial_posting as fin_post
from erp.services import inventory_extended as inv_ext
from erp.services import receivables as receivable_service
from erp.supplier_models import Supplier, SupplierGroup, SupplierType


def _qty(warehouse_id, variant_id) -> Decimal:
    bal = (
        StockBalance.objects.using(erp_alias())
        .filter(warehouse_id=warehouse_id, variant_id=variant_id)
        .first()
    )
    return bal.quantity if bal else Decimal("0")


@override_settings(CLOUD_SHARED_DB=True)
class Round4ModulesTests(TestCase):
    databases = {"default"}

    def setUp(self):
        self.owner = User.objects.create(
            username="owner@finr4",
            employee_code="OWN_R4",
            full_name="Owner R4",
            is_owner=True,
            is_active=True,
        )
        self.owner.set_password("testpass123")
        self.owner.save()

        self.branch = Branch.objects.create(
            code="br-r4", name_ar="فرع ر4", is_active=True
        )
        self.warehouse = Warehouse.objects.create(
            code="wh-r4",
            name_ar="مخزن ر4",
            primary_branch=self.branch,
            is_active=True,
        )
        BranchWarehouse.objects.create(
            branch=self.branch, warehouse=self.warehouse, is_default=True
        )
        self.owner.default_branch = self.branch
        self.owner.save(update_fields=["default_branch"])
        self.season = Season.objects.create(
            code="ss-r4", name_ar="موسم ر4", is_open=True, is_current=True
        )
        InventorySettings.objects.update_or_create(
            pk=1,
            defaults={"pos_require_seller_on_scan": False},
        )
        from erp.accounting_models import AccountingSettings

        AccountingSettings.objects.update_or_create(
            pk=1,
            defaults={
                "require_open_shift_for_pos": False,
                "block_new_shift_if_pending": False,
                "expense_approval_limit": Decimal("999999"),
                "user_transfer_limit": Decimal("999999"),
            },
        )

        size = ProductSize.objects.create(code="M-R4", name_ar="M", is_active=True)
        color = ProductColor.objects.create(code="RD-R4", name_ar="أحمر", is_active=True)
        stype = SupplierType.objects.create(code="ST-R4", name_ar="نوع", is_active=True)
        sgroup = SupplierGroup.objects.create(code="SG-R4", name_ar="مجموعة", is_active=True)
        self.supplier = Supplier.objects.create(
            code="SUP-R4",
            name_ar="مورد ر4",
            name_en="Supplier R4",
            supplier_type=stype,
            supplier_group=sgroup,
            is_active=True,
        )
        product = catalog_service.create_product(
            data={
                "name_ar": "صنف ر4",
                "season": self.season.id,
                "supplier": self.supplier.id,
                "purchase_price": "50",
                "sale_price": "120",
                "size_ids": [size.id],
                "color_ids": [color.id],
            }
        )
        self.variant = ProductVariant.objects.get(product=product)
        bal, _ = StockBalance.objects.get_or_create(
            warehouse=self.warehouse,
            variant=self.variant,
            defaults={"quantity": Decimal("20")},
        )
        if bal.quantity != Decimal("20"):
            bal.quantity = Decimal("20")
            bal.save(update_fields=["quantity"])

        voucher_service.ensure_default_treasuries()
        cash = Treasury.objects.filter(kind=Treasury.TreasuryKind.CASH, is_active=True).first()
        mov = treasury_service.create_treasury_movement(
            data={
                "movement_date": date.today(),
                "movement_type": TreasuryMovement.MovementType.RECEIPT,
                "treasury": str(cash.pk),
                "amount": "50000",
                "notes": "تمويل اختبار ر4",
            },
            user=self.owner,
        )
        treasury_service.post_treasury_movement(mov.pk, self.owner)

        ct = CustomerType.objects.create(code="CT-R4", name_ar="فرد", is_active=True)
        cg = CustomerGroup.objects.create(code="CG-R4", name_ar="عادي", is_active=True)
        self.customer = Customer.objects.create(
            code="CUS-R4",
            name_ar="عميل ر4",
            customer_type=ct,
            customer_group=cg,
            is_active=True,
            balance_due=Decimal("600"),
        )

    def test_stock_count_approve_adjusts_stock_and_posts_je_once(self):
        before = _qty(self.warehouse.id, self.variant.id)
        count = inv_ext.create_stock_count(
            data={
                "warehouse": str(self.warehouse.id),
                "lines": [
                    {
                        "variant": str(self.variant.id),
                        "system_qty": str(before),
                        "counted_qty": str(before - Decimal("3")),
                    }
                ],
            },
            user=self.owner,
        )
        approved = inv_ext.approve_stock_count(count.pk, user=self.owner)
        self.assertEqual(approved.status, StockCount.Status.APPROVED)
        self.assertEqual(_qty(self.warehouse.id, self.variant.id), before - Decimal("3"))
        je = fin_post.find_posted_je(source_type="stock_count", source_id=approved.pk)
        self.assertIsNotNone(je)
        self.assertEqual(je.status, JournalEntry.Status.POSTED)
        self.assertEqual(je.total_debit, je.total_credit)
        # shortage 3 * purchase 50 = 150
        self.assertEqual(Decimal(je.total_debit), Decimal("150"))
        again = fin_post.post_stock_count_journal(count=approved, user=self.owner)
        self.assertEqual(again.pk, je.pk)
        with self.assertRaises(ValidationError):
            inv_ext.approve_stock_count(count.pk, user=self.owner)

    def test_cheque_pay_posts_je_and_blocks_double_pay(self):
        bank = banking_service.create_bank(data={"name_ar": "بنك ر4", "code": "BNK-R4"})
        account = banking_service.create_bank_account(
            data={
                "name_ar": "حساب ر4",
                "bank": str(bank.pk),
                "account_number": "R4-001",
                "opening_balance": "10000",
            }
        )
        cheque = banking_service.create_cheque(
            data={
                "cheque_number": "CHQ-R4-1",
                "bank_account": str(account.pk),
                "amount": "400",
                "due_date": (date.today() + timedelta(days=5)).isoformat(),
                "party_name": "مورد شيك ر4",
                "direction": Cheque.Direction.PAYABLE,
            },
            user=self.owner,
        )
        paid = banking_service.pay_cheque(
            cheque.pk, self.owner, data={"pay_source": Cheque.PaySource.BANK}
        )
        self.assertEqual(paid.status, Cheque.Status.PAID)
        je = fin_post.find_posted_je(source_type="cheque_pay", source_id=paid.pk)
        self.assertIsNotNone(je)
        self.assertEqual(Decimal(je.total_debit), Decimal("400"))
        self.assertTrue(
            BankAccountMovement.objects.filter(
                bank_account=account,
                status=BankAccountMovement.Status.POSTED,
                amount=Decimal("400"),
            ).exists()
        )
        again = fin_post.post_cheque_pay_journal(cheque=paid, user=self.owner)
        self.assertEqual(again.pk, je.pk)
        self.assertEqual(
            JournalEntry.objects.filter(source_type="cheque_pay", source_id=paid.pk).count(),
            1,
        )
        with self.assertRaises(ValidationError):
            banking_service.pay_cheque(cheque.pk, self.owner)

    def test_cash_shift_open_close_with_difference(self):
        cash = Treasury.objects.filter(kind=Treasury.TreasuryKind.CASH, is_active=True).first()
        shift = voucher_service.open_cash_shift(
            data={
                "branch": str(self.branch.pk),
                "treasury": str(cash.pk),
                "opening_balance": "1000",
            },
            user=self.owner,
        )
        self.assertEqual(shift.status, CashShift.Status.OPEN)
        closed = voucher_service.close_cash_shift(
            shift.pk,
            data={"actual_balance": "995", "notes": "فرق اختبار"},
            user=self.owner,
        )
        self.assertEqual(closed.status, CashShift.Status.CLOSED)
        self.assertEqual(closed.actual_balance, Decimal("995"))
        self.assertEqual(closed.difference, Decimal("-5"))
        with self.assertRaises(ValidationError):
            voucher_service.close_cash_shift(
                shift.pk, data={"actual_balance": "995"}, user=self.owner
            )

    def test_installment_contract_collect_updates_balance(self):
        contract = receivable_service.create_installment_contract(
            {
                "customer": str(self.customer.pk),
                "principal_amount": "600",
                "num_installments": 3,
                "first_due_after_days": 0,
            },
            self.owner,
        )
        receivable_service.approve_contract(contract["id"], self.owner)
        cash = Treasury.objects.filter(kind=Treasury.TreasuryKind.CASH, is_active=True).first()
        bal_before = treasury_service.treasury_balance(cash.pk)
        due_before = Customer.objects.get(pk=self.customer.pk).balance_due

        result = receivable_service.collect_installment_payment(
            customer_id=self.customer.pk,
            amount=Decimal("200"),
            method=ReceivablePayment.Method.CASH,
            user=self.owner,
        )
        self.assertEqual(Decimal(result["amount"]), Decimal("200"))
        self.assertTrue(result["allocations"])
        self.assertGreaterEqual(
            InstallmentLine.objects.filter(
                contract_id=contract["id"], status=InstallmentLine.Status.PAID
            ).count(),
            1,
        )
        self.assertEqual(
            treasury_service.treasury_balance(cash.pk),
            bal_before + Decimal("200"),
        )
        self.assertEqual(
            Customer.objects.get(pk=self.customer.pk).balance_due,
            due_before - Decimal("200"),
        )
