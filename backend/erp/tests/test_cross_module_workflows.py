"""Cross-module ERP workflows on isolated test DB (product→stock→purchase→POS→return→GL)."""

from __future__ import annotations

from decimal import Decimal
from unittest.mock import patch

from django.db.models.deletion import ProtectedError
from django.test import TestCase, override_settings
from rest_framework.exceptions import ValidationError
from rest_framework.test import APIClient

from erp.accounting_models import AccountingSettings, GlAccount, JournalEntry
from erp.catalog_models import ProductColor, ProductSize
from erp.db import erp_alias
from erp.models import Branch, BranchWarehouse, InventorySettings, Season, User, Warehouse
from erp.product_models import ProductVariant, StockAddition, StockBalance
from erp.purchase_models import PurchaseInvoice
from erp.sale_models import Sale, SaleReturn
from erp.services import accounting_journal as journal_service
from erp.services import catalog as catalog_service
from erp.services import pos as pos_service
from erp.services import purchases as purchase_service
from erp.services import sales as sales_service
from erp.services import stock as stock_service
from erp.supplier_models import (
    Supplier,
    SupplierAccountEntry,
    SupplierGroup,
    SupplierType,
)
from saas.models import Plan, Tenant


def _qty(warehouse_id, variant_id) -> Decimal:
    bal = (
        StockBalance.objects.using(erp_alias())
        .filter(warehouse_id=warehouse_id, variant_id=variant_id)
        .first()
    )
    return bal.quantity if bal else Decimal("0")


@override_settings(CLOUD_SHARED_DB=True)
class CrossModuleWorkflowTests(TestCase):
    """Mutating workflows — Django test DB only, never production."""

    databases = {"default"}

    def setUp(self):
        self.assertEqual(erp_alias(), "default")
        self.owner = User.objects.create(
            username="owner@test",
            employee_code="OWN1",
            full_name="Owner",
            is_owner=True,
            is_active=True,
        )
        self.owner.set_password("testpass123")
        self.owner.save()

        self.branch = Branch.objects.create(
            code="br1", name_ar="فرع تجريبي", is_active=True
        )
        self.warehouse = Warehouse.objects.create(
            code="wh1",
            name_ar="مخزن البيع",
            primary_branch=self.branch,
            is_active=True,
        )
        BranchWarehouse.objects.create(
            branch=self.branch, warehouse=self.warehouse, is_default=True
        )
        self.owner.default_branch = self.branch
        self.owner.save(update_fields=["default_branch"])

        self.season = Season.objects.create(
            code="ss26",
            name_ar="صيف 26",
            is_open=True,
            is_current=True,
        )
        self.size = ProductSize.objects.create(code="M", name_ar="M", is_active=True)
        self.color = ProductColor.objects.create(
            code="BLK", name_ar="أسود", is_active=True
        )
        st = SupplierType.objects.create(code="ST1", name_ar="محلي", is_active=True)
        sg = SupplierGroup.objects.create(code="SG1", name_ar="مجموعة", is_active=True)
        self.supplier = Supplier.objects.create(
            code="SUP1",
            name_ar="مورد تجريبي",
            supplier_type=st,
            supplier_group=sg,
            is_active=True,
        )

        InventorySettings.objects.update_or_create(
            pk=1,
            defaults={"pos_require_seller_on_scan": False},
        )
        AccountingSettings.objects.update_or_create(
            pk=1,
            defaults={
                "require_open_shift_for_pos": False,
                "block_new_shift_if_pending": False,
            },
        )

        self.product = catalog_service.create_product(
            data={
                "name_ar": "تيشيرت اختبار",
                "season": self.season.id,
                "supplier": self.supplier.id,
                "purchase_price": "50",
                "sale_price": "100",
                "size_ids": [self.size.id],
                "color_ids": [self.color.id],
            }
        )
        self.variant = ProductVariant.objects.get(product=self.product)

    def test_stock_addition_increases_balance(self):
        before = _qty(self.warehouse.id, self.variant.id)
        addition = stock_service.create_addition(
            data={
                "warehouse": self.warehouse.id,
                "purpose": StockAddition.Purpose.OTHER,
                "lines": [{"variant": self.variant.id, "quantity": "10"}],
            },
            user=self.owner,
        )
        stock_service.approve_addition(addition.id)
        self.assertEqual(
            _qty(self.warehouse.id, self.variant.id),
            before + Decimal("10"),
        )

    def test_cannot_cancel_approved_addition(self):
        addition = stock_service.create_addition(
            data={
                "warehouse": self.warehouse.id,
                "purpose": StockAddition.Purpose.OTHER,
                "lines": [{"variant": self.variant.id, "quantity": "3"}],
            },
            user=self.owner,
        )
        stock_service.approve_addition(addition.id)
        with self.assertRaises(ValidationError):
            stock_service.cancel_addition(addition.id)

    def test_purchase_receive_stock_supplier_and_balanced_journal(self):
        before = _qty(self.warehouse.id, self.variant.id)
        inv = purchase_service.create_purchase_invoice(
            data={
                "supplier": self.supplier.id,
                "season": self.season.id,
                "warehouse": self.warehouse.id,
                "payment_method": PurchaseInvoice.PaymentMethod.CREDIT,
                "lines": [
                    {
                        "variant": self.variant.id,
                        "quantity": "5",
                        "unit_cost": "40",
                        "discount_percent": "0",
                        "tax_percent": "0",
                    }
                ],
            },
            user=self.owner,
        )
        received = purchase_service.receive_purchase_invoice(inv.id, self.owner)
        self.assertEqual(received.status, PurchaseInvoice.Status.RECEIVED)
        self.assertEqual(
            _qty(self.warehouse.id, self.variant.id),
            before + Decimal("5"),
        )

        entries = list(
            SupplierAccountEntry.objects.filter(purchase_invoice_id=received.id)
        )
        self.assertEqual(len(entries), 1)
        self.assertEqual(entries[0].amount, received.total)
        self.assertEqual(entries[0].entry_type, SupplierAccountEntry.EntryType.DEBIT)

        self.assertIsNotNone(received.journal_entry_id)
        je = JournalEntry.objects.get(pk=received.journal_entry_id)
        self.assertEqual(je.status, JournalEntry.Status.POSTED)
        self.assertEqual(je.total_debit, je.total_credit)
        self.assertEqual(je.entry_kind, JournalEntry.EntryKind.SYSTEM)
        line_debit = sum((ln.debit for ln in je.lines.all()), Decimal("0"))
        line_credit = sum((ln.credit for ln in je.lines.all()), Decimal("0"))
        self.assertEqual(line_debit, line_credit)
        self.assertEqual(line_debit, je.total_debit)

    def test_cannot_cancel_or_delete_received_purchase(self):
        inv = purchase_service.create_purchase_invoice(
            data={
                "supplier": self.supplier.id,
                "season": self.season.id,
                "warehouse": self.warehouse.id,
                "lines": [
                    {
                        "variant": self.variant.id,
                        "quantity": "2",
                        "unit_cost": "30",
                        "discount_percent": "0",
                        "tax_percent": "0",
                    }
                ],
            },
            user=self.owner,
        )
        purchase_service.receive_purchase_invoice(inv.id, self.owner)
        with self.assertRaises(ValidationError):
            purchase_service.cancel_purchase_invoice(inv.id)
        with self.assertRaises(ValidationError):
            purchase_service.delete_purchase_invoice(inv.id)

    def test_delete_draft_purchase_ok(self):
        inv = purchase_service.create_purchase_invoice(
            data={
                "supplier": self.supplier.id,
                "season": self.season.id,
                "warehouse": self.warehouse.id,
                "lines": [
                    {
                        "variant": self.variant.id,
                        "quantity": "1",
                        "unit_cost": "10",
                        "discount_percent": "0",
                        "tax_percent": "0",
                    }
                ],
            },
            user=self.owner,
        )
        purchase_service.delete_purchase_invoice(inv.id)
        self.assertFalse(PurchaseInvoice.objects.filter(pk=inv.id).exists())

    def test_pos_sale_decrements_stock(self):
        stock_service.approve_addition(
            stock_service.create_addition(
                data={
                    "warehouse": self.warehouse.id,
                    "purpose": StockAddition.Purpose.OTHER,
                    "lines": [{"variant": self.variant.id, "quantity": "20"}],
                },
                user=self.owner,
            ).id
        )
        before = _qty(self.warehouse.id, self.variant.id)
        sale = pos_service.create_sale(
            branch=self.branch,
            user=self.owner,
            data={
                "payment_method": Sale.PaymentMethod.CASH,
                "lines": [
                    {
                        "variant": str(self.variant.id),
                        "quantity": "4",
                        "unit_price": "100",
                    }
                ],
                "payments": [{"payment_method": "cash", "amount": "400"}],
            },
        )
        self.assertEqual(sale.status, Sale.Status.COMPLETED)
        self.assertEqual(
            _qty(self.warehouse.id, self.variant.id),
            before - Decimal("4"),
        )

    def test_pos_sale_rejects_insufficient_stock(self):
        with self.assertRaises(ValidationError):
            pos_service.create_sale(
                branch=self.branch,
                user=self.owner,
                data={
                    "payment_method": Sale.PaymentMethod.CASH,
                    "lines": [
                        {
                            "variant": str(self.variant.id),
                            "quantity": "999",
                            "unit_price": "100",
                        }
                    ],
                },
            )

    def test_sale_return_restores_stock(self):
        stock_service.approve_addition(
            stock_service.create_addition(
                data={
                    "warehouse": self.warehouse.id,
                    "purpose": StockAddition.Purpose.OTHER,
                    "lines": [{"variant": self.variant.id, "quantity": "15"}],
                },
                user=self.owner,
            ).id
        )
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
                "lines": [{"sale_line": str(line.id), "quantity": "2"}],
            },
            user=self.owner,
        )
        self.assertEqual(ret.status, SaleReturn.Status.POSTED)
        self.assertEqual(
            _qty(self.warehouse.id, self.variant.id),
            after_sale + Decimal("2"),
        )

    def test_journal_rejects_unbalanced_and_blocks_posted_delete(self):
        cash, _ = GlAccount.objects.get_or_create(
            code="1100",
            defaults={
                "name_ar": "نقدية",
                "name_en": "Cash",
                "account_type": GlAccount.AccountType.ASSET,
                "is_active": True,
            },
        )
        sales_gl, _ = GlAccount.objects.get_or_create(
            code="4100",
            defaults={
                "name_ar": "مبيعات",
                "name_en": "Sales",
                "account_type": GlAccount.AccountType.REVENUE,
                "is_active": True,
            },
        )
        with self.assertRaises(ValidationError):
            journal_service.create_journal_entry(
                data={
                    "entry_date": "2026-01-15",
                    "description": "unbalanced",
                    "lines": [
                        {"gl_account": cash.id, "debit": "100", "credit": "0"},
                        {"gl_account": sales_gl.id, "debit": "0", "credit": "50"},
                    ],
                },
                user=self.owner,
            )

        entry = journal_service.create_journal_entry(
            data={
                "entry_date": "2026-01-15",
                "description": "balanced",
                "lines": [
                    {"gl_account": cash.id, "debit": "100", "credit": "0"},
                    {"gl_account": sales_gl.id, "debit": "0", "credit": "100"},
                ],
            },
            user=self.owner,
        )
        posted = journal_service.post_journal_entry(entry.id, self.owner)
        self.assertEqual(posted.status, JournalEntry.Status.POSTED)
        with self.assertRaises(ValidationError):
            journal_service.delete_journal_entry(entry.id)
        with self.assertRaises(ValidationError):
            journal_service.void_journal_entry(entry.id, self.owner)
        with self.assertRaises(ValidationError):
            journal_service.post_journal_entry(entry.id, self.owner)

    def test_season_protect_blocks_delete_with_products(self):
        with self.assertRaises(ProtectedError):
            self.season.delete()

    def test_supplier_protect_blocks_delete_with_purchase(self):
        inv = purchase_service.create_purchase_invoice(
            data={
                "supplier": self.supplier.id,
                "season": self.season.id,
                "warehouse": self.warehouse.id,
                "lines": [
                    {
                        "variant": self.variant.id,
                        "quantity": "1",
                        "unit_cost": "10",
                        "discount_percent": "0",
                        "tax_percent": "0",
                    }
                ],
            },
            user=self.owner,
        )
        purchase_service.receive_purchase_invoice(inv.id, self.owner)
        with self.assertRaises(ProtectedError):
            self.supplier.delete()


@override_settings(CLOUD_SHARED_DB=True)
class AuthAndPermissionApiTests(TestCase):
    """Auth negatives + permission denial via APIClient on test DB."""

    databases = {"default"}

    def setUp(self):
        self._ensure_patch = patch("tenancy.services.ensure_tenant_connection")
        self._ensure_patch.start()
        self.addCleanup(self._ensure_patch.stop)

        self.plan = Plan.objects.create(
            code="test-plan",
            name="Test Plan",
            max_branches=5,
            max_users=10,
            max_concurrent_users=5,
        )
        self.tenant = Tenant.objects.create(
            name="Test Tenant",
            slug="testtenant",
            db_name="test_shared_tenant_db",
            status=Tenant.Status.ACTIVE,
            plan=self.plan,
        )
        self.owner = User.objects.create(
            username="owner@testtenant",
            employee_code="OWN2",
            full_name="Owner",
            is_owner=True,
            is_active=True,
        )
        self.owner.set_password("testpass123")
        self.owner.save()

        self.clerk = User.objects.create(
            username="clerk@testtenant",
            employee_code="CLK1",
            full_name="Clerk",
            is_owner=False,
            is_active=True,
            permissions={"pages": {}, "actions": {}, "features": {}},
        )
        self.clerk.set_password("testpass123")
        self.clerk.save()

        self.client = APIClient()

    def test_bad_token_returns_401(self):
        self.client.credentials(HTTP_AUTHORIZATION="Bearer not.a.jwt")
        resp = self.client.get(
            "/api/v1/auth/me/",
            HTTP_X_TENANT_SLUG=self.tenant.slug,
        )
        self.assertEqual(resp.status_code, 401)

    def test_login_without_tenant_rejected(self):
        resp = self.client.post(
            "/api/v1/auth/login/",
            {"username": self.owner.username, "password": "testpass123"},
            format="json",
        )
        self.assertIn(resp.status_code, (400, 404))

    def test_permission_denial_for_non_owner(self):
        self.client.force_authenticate(user=self.clerk)
        resp = self.client.post(
            "/api/v1/inventory/products/",
            {
                "name_ar": "ممنوع",
                "sale_price": "10",
                "purchase_price": "5",
            },
            format="json",
            HTTP_X_TENANT_SLUG=self.tenant.slug,
        )
        self.assertEqual(resp.status_code, 403)

    def test_owner_can_list_products(self):
        self.client.force_authenticate(user=self.owner)
        resp = self.client.get(
            "/api/v1/inventory/products/",
            HTTP_X_TENANT_SLUG=self.tenant.slug,
        )
        self.assertEqual(resp.status_code, 200)
