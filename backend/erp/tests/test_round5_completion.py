"""Round 5 — account categories, e-wallets, price adjust, accounting balance checks."""

from __future__ import annotations

from datetime import date
from decimal import Decimal

from django.test import TestCase, override_settings
from rest_framework.exceptions import ValidationError

from erp.accounting_models import JournalEntry, Treasury, TreasuryMovement
from erp.banking_models import EWalletMovement
from erp.catalog_models import ProductColor, ProductSize
from erp.db import erp_alias
from erp.models import Branch, BranchWarehouse, InventorySettings, Season, User, Warehouse
from erp.product_models import ProductVariant, StockBalance
from erp.services import accounting as accounting_service
from erp.services import accounting_treasury as treasury_service
from erp.services import accounting_vouchers as voucher_service
from erp.services import banking_channels as wallet_service
from erp.services import catalog as catalog_service
from erp.services import inventory_extended as inv_ext
from erp.supplier_models import Supplier, SupplierGroup, SupplierType


@override_settings(CLOUD_SHARED_DB=True)
class Round5CompletionTests(TestCase):
    databases = {"default"}

    def setUp(self):
        self.owner = User.objects.create(
            username="owner@finr5",
            employee_code="OWN_R5",
            full_name="Owner R5",
            is_owner=True,
            is_active=True,
        )
        self.owner.set_password("testpass123")
        self.owner.save()

        self.branch = Branch.objects.create(code="br-r5", name_ar="فرع ر5", is_active=True)
        self.warehouse = Warehouse.objects.create(
            code="wh-r5",
            name_ar="مخزن ر5",
            primary_branch=self.branch,
            is_active=True,
        )
        BranchWarehouse.objects.create(
            branch=self.branch, warehouse=self.warehouse, is_default=True
        )
        self.owner.default_branch = self.branch
        self.owner.save(update_fields=["default_branch"])
        self.season = Season.objects.create(
            code="ss-r5", name_ar="موسم ر5", is_open=True, is_current=True
        )
        InventorySettings.objects.update_or_create(
            pk=1, defaults={"pos_require_seller_on_scan": False}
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

        size = ProductSize.objects.create(code="M-R5", name_ar="M", is_active=True)
        color = ProductColor.objects.create(code="BL-R5", name_ar="أزرق", is_active=True)
        stype = SupplierType.objects.create(code="ST-R5", name_ar="نوع", is_active=True)
        sgroup = SupplierGroup.objects.create(code="SG-R5", name_ar="مجموعة", is_active=True)
        self.supplier = Supplier.objects.create(
            code="SUP-R5",
            name_ar="مورد ر5",
            name_en="Supplier R5",
            supplier_type=stype,
            supplier_group=sgroup,
            is_active=True,
        )
        product = catalog_service.create_product(
            data={
                "name_ar": "صنف ر5",
                "season": self.season.id,
                "supplier": self.supplier.id,
                "purchase_price": "30",
                "sale_price": "100",
                "size_ids": [size.id],
                "color_ids": [color.id],
            }
        )
        self.variant = ProductVariant.objects.get(product=product)
        self.product = product
        StockBalance.objects.get_or_create(
            warehouse=self.warehouse,
            variant=self.variant,
            defaults={"quantity": Decimal("10")},
        )

        voucher_service.ensure_default_treasuries()
        cash = Treasury.objects.filter(kind=Treasury.TreasuryKind.CASH, is_active=True).first()
        mov = treasury_service.create_treasury_movement(
            data={
                "movement_date": date.today(),
                "movement_type": TreasuryMovement.MovementType.RECEIPT,
                "treasury": str(cash.pk),
                "amount": "20000",
                "notes": "تمويل ر5",
            },
            user=self.owner,
        )
        treasury_service.post_treasury_movement(mov.pk, self.owner)

    def test_expense_type_create_and_soft_delete(self):
        et = accounting_service.create_expense_type(
            data={"name_ar": "مصروف اختبار ر5", "name_en": "R5 expense"}
        )
        self.assertTrue(et.is_active)
        accounting_service.soft_delete_expense_type(et)
        et.refresh_from_db()
        self.assertFalse(et.is_active)

    def test_wallet_deposit_posts_and_blocks_repost(self):
        provider = wallet_service.create_wallet_provider(
            data={"name_ar": "فودافون كاش ر5", "code": "VF-R5"}
        )
        account = wallet_service.create_wallet_account(
            data={
                "name_ar": "محفظة ر5",
                "provider": str(provider.pk),
                "wallet_number": "01000000000",
                "opening_balance": "100",
            }
        )
        movement = wallet_service.create_wallet_movement(
            data={
                "e_wallet_account": str(account.pk),
                "movement_type": EWalletMovement.MovementType.DEPOSIT,
                "amount": "50",
                "movement_date": date.today(),
                "post": True,
            },
            user=self.owner,
        )
        self.assertEqual(movement.status, EWalletMovement.Status.POSTED)
        with self.assertRaises(ValidationError):
            wallet_service.post_wallet_movement(movement.pk, self.owner)
        account.refresh_from_db()
        # opening 100 + deposit 50
        from erp.services.banking_channels import _wallet_balance

        self.assertEqual(_wallet_balance(account.pk), Decimal("150"))

    def test_price_adjustment_updates_sale_price_not_retroactive_code(self):
        old_price = Decimal(str(self.product.sale_price))
        adj = inv_ext.apply_price_adjustment(
            data={
                "scope": "card",
                "mode": "percent",
                "direction": "decrease",
                "value": "10",
            },
            user=self.owner,
        )
        self.assertGreaterEqual(adj.products_affected, 1)
        self.product.refresh_from_db()
        expected = (old_price * Decimal("0.9")).quantize(Decimal("0.01"))
        self.assertEqual(Decimal(str(self.product.sale_price)).quantize(Decimal("0.01")), expected)
        self.assertEqual(adj.created_by_id, self.owner.pk)

    def test_posted_journal_entries_are_balanced(self):
        bad = []
        for je in JournalEntry.objects.using(erp_alias()).filter(
            status=JournalEntry.Status.POSTED
        )[:50]:
            if Decimal(str(je.total_debit)) != Decimal(str(je.total_credit)):
                bad.append(je.code)
        self.assertEqual(bad, [])
