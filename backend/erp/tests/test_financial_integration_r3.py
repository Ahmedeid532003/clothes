"""Round 3 — POS revenue JE, supplier pay treasury+JE, payroll JE, sale return reverse."""

from __future__ import annotations

from datetime import date
from decimal import Decimal

from django.test import TestCase, override_settings

from erp.accounting_models import JournalEntry, Treasury, TreasuryMovement
from erp.catalog_models import ProductColor, ProductSize
from erp.db import erp_alias
from erp.hr_payroll_models import PayrollPaymentType
from erp.models import Branch, BranchWarehouse, InventorySettings, Season, User, Warehouse
from erp.product_models import ProductVariant, StockBalance
from erp.sale_models import Sale, SaleReturn
from erp.services import accounting_treasury as treasury_service
from erp.services import accounting_vouchers as voucher_service
from erp.services import catalog as catalog_service
from erp.services import financial_posting as fin_post
from erp.services import hr_payroll as payroll_service
from erp.services import pos as pos_service
from erp.services import sales as sales_service
from erp.services import suppliers as supplier_service
from erp.supplier_models import Supplier, SupplierAccountEntry, SupplierGroup, SupplierType


def _qty(warehouse_id, variant_id) -> Decimal:
    bal = (
        StockBalance.objects.using(erp_alias())
        .filter(warehouse_id=warehouse_id, variant_id=variant_id)
        .first()
    )
    return bal.quantity if bal else Decimal("0")


@override_settings(CLOUD_SHARED_DB=True)
class FinancialIntegrationR3Tests(TestCase):
    databases = {"default"}

    def setUp(self):
        self.owner = User.objects.create(
            username="owner@finr3",
            employee_code="OWN_R3",
            full_name="Owner R3",
            is_owner=True,
            is_active=True,
        )
        self.owner.set_password("testpass123")
        self.owner.save()

        self.branch = Branch.objects.create(
            code="br-r3", name_ar="فرع مالي", is_active=True
        )
        self.warehouse = Warehouse.objects.create(
            code="wh-r3",
            name_ar="مخزن بيع",
            primary_branch=self.branch,
            is_active=True,
        )
        BranchWarehouse.objects.create(
            branch=self.branch, warehouse=self.warehouse, is_default=True
        )
        self.owner.default_branch = self.branch
        self.owner.save(update_fields=["default_branch"])
        self.season = Season.objects.create(
            code="ss-r3", name_ar="موسم ر3", is_open=True, is_current=True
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

        size = ProductSize.objects.create(code="M-R3", name_ar="M", is_active=True)
        color = ProductColor.objects.create(code="BK-R3", name_ar="أسود", is_active=True)
        stype = SupplierType.objects.create(code="ST-R3", name_ar="نوع", is_active=True)
        sgroup = SupplierGroup.objects.create(code="SG-R3", name_ar="مجموعة", is_active=True)
        self.supplier = Supplier.objects.create(
            code="SUP-R3",
            name_ar="مورد ر3",
            name_en="Supplier R3",
            supplier_type=stype,
            supplier_group=sgroup,
            is_active=True,
        )
        product = catalog_service.create_product(
            data={
                "name_ar": "صنف ر3",
                "season": self.season.id,
                "supplier": self.supplier.id,
                "purchase_price": "40",
                "sale_price": "100",
                "size_ids": [size.id],
                "color_ids": [color.id],
            }
        )
        self.variant = ProductVariant.objects.get(product=product)
        bal, _ = StockBalance.objects.get_or_create(
            warehouse=self.warehouse,
            variant=self.variant,
            defaults={"quantity": Decimal("50")},
        )
        if bal.quantity < Decimal("50"):
            bal.quantity = Decimal("50")
            bal.save(update_fields=["quantity"])

        voucher_service.ensure_default_treasuries()
        cash = Treasury.objects.filter(kind=Treasury.TreasuryKind.CASH, is_active=True).first()
        mov = treasury_service.create_treasury_movement(
            data={
                "movement_date": date.today(),
                "movement_type": TreasuryMovement.MovementType.RECEIPT,
                "treasury": str(cash.pk),
                "amount": "50000",
                "notes": "تمويل اختبار ر3",
            },
            user=self.owner,
        )
        treasury_service.post_treasury_movement(mov.pk, self.owner)

    def test_pos_cash_sale_posts_revenue_je_and_is_idempotent(self):
        before_qty = _qty(self.warehouse.id, self.variant.id)
        sale = pos_service.create_sale(
            branch=self.branch,
            user=self.owner,
            data={
                "payment_method": Sale.PaymentMethod.CASH,
                "lines": [
                    {
                        "variant": str(self.variant.id),
                        "quantity": "2",
                        "unit_price": "100",
                    }
                ],
                "payments": [{"payment_method": "cash", "amount": "200"}],
            },
        )
        self.assertEqual(_qty(self.warehouse.id, self.variant.id), before_qty - 2)
        je = fin_post.find_posted_je(source_type="pos_sale", source_id=sale.pk)
        self.assertIsNotNone(je)
        self.assertEqual(je.status, JournalEntry.Status.POSTED)
        self.assertEqual(je.total_debit, je.total_credit)
        self.assertEqual(Decimal(je.total_debit), Decimal("200"))
        # Idempotent re-post
        again = fin_post.post_pos_sale_journal(
            sale=sale,
            payment_amounts={"cash": Decimal("200")},
            user=self.owner,
        )
        self.assertEqual(again.pk, je.pk)
        self.assertEqual(
            JournalEntry.objects.filter(source_type="pos_sale", source_id=sale.pk).count(),
            1,
        )

    def test_supplier_payment_approve_treasury_and_je(self):
        cash = Treasury.objects.filter(kind=Treasury.TreasuryKind.CASH, is_active=True).first()
        bal_before = treasury_service.treasury_balance(cash.pk)
        payment = supplier_service.create_supplier_payment(
            data={
                "supplier": self.supplier.id,
                "amount": "150",
                "payment_date": date.today(),
                "payment_method": "cash",
                "notes": "دفع اختبار",
            },
            user=self.owner,
        )
        approved = supplier_service.approve_supplier_payment(payment.id, self.owner)
        self.assertEqual(approved.status, "approved")
        self.assertTrue(
            SupplierAccountEntry.objects.filter(pk=approved.account_entry_id).exists()
        )
        je = fin_post.find_posted_je(source_type="supplier_payment", source_id=approved.pk)
        self.assertIsNotNone(je)
        self.assertEqual(je.total_debit, Decimal("150"))
        bal_after = treasury_service.treasury_balance(cash.pk)
        self.assertEqual(bal_after, bal_before - Decimal("150"))
        with self.assertRaises(Exception):
            supplier_service.approve_supplier_payment(payment.id, self.owner)

    def test_payroll_payment_posts_expense_je_and_treasury(self):
        payroll_service.ensure_payroll_seeded()
        pt = PayrollPaymentType.objects.filter(code="PT-01").first()
        self.assertIsNotNone(pt)
        cash = Treasury.objects.filter(kind=Treasury.TreasuryKind.CASH, is_active=True).first()
        bal_before = treasury_service.treasury_balance(cash.pk)
        row = payroll_service.create_payroll_payment(
            self.owner,
            {
                "employee_id": str(self.owner.pk),
                "payment_type_id": str(pt.pk),
                "amount": "800",
                "payment_date": date.today().isoformat(),
                "period_year": date.today().year,
                "period_month": date.today().month,
            },
        )
        je = fin_post.find_posted_je(source_type="payroll_payment", source_id=row["id"])
        self.assertIsNotNone(je)
        self.assertEqual(je.total_debit, Decimal("800"))
        self.assertEqual(
            treasury_service.treasury_balance(cash.pk),
            bal_before - Decimal("800"),
        )

    def test_sale_return_reverses_stock_and_posts_je(self):
        sale = pos_service.create_sale(
            branch=self.branch,
            user=self.owner,
            data={
                "payment_method": Sale.PaymentMethod.CASH,
                "lines": [
                    {
                        "variant": str(self.variant.id),
                        "quantity": "3",
                        "unit_price": "100",
                    }
                ],
                "payments": [{"payment_method": "cash", "amount": "300"}],
            },
        )
        after_sale = _qty(self.warehouse.id, self.variant.id)
        line = sale.lines.first()
        ret = sales_service.create_sale_return(
            sale_id=sale.id,
            data={
                "refund_method": SaleReturn.RefundMethod.CASH,
                "lines": [{"sale_line": str(line.id), "quantity": "1"}],
            },
            user=self.owner,
        )
        self.assertEqual(_qty(self.warehouse.id, self.variant.id), after_sale + 1)
        je = fin_post.find_posted_je(source_type="sale_return", source_id=ret.pk)
        self.assertIsNotNone(je)
        self.assertEqual(je.total_debit, je.total_credit)
        self.assertEqual(Decimal(je.total_debit), Decimal("100"))
