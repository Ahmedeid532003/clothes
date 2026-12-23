"""Data-integrity audit: catalog/product CRUD, restart, cross-module links.

Runs only against the isolated sqlite test DB from config.audit_test_settings.
Never touches Turso / production.
"""

from __future__ import annotations

from decimal import Decimal
from unittest.mock import patch

from django.db import connections
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from erp.accounting_models import AccountingSettings, JournalEntry
from erp.catalog_models import (
    Brand,
    ProductClassification,
    ProductColor,
    ProductItem,
    ProductSection,
    ProductSize,
    ProductUnit,
)
from erp.db import erp_alias
from erp.models import Branch, BranchWarehouse, InventorySettings, Season, User, Warehouse
from erp.product_models import Product, ProductVariant, StockAddition, StockBalance
from erp.purchase_models import PurchaseInvoice
from erp.sale_models import Sale
from erp.services import catalog as catalog_service
from erp.services import pos as pos_service
from erp.services import purchases as purchase_service
from erp.services import stock as stock_service
from erp.supplier_models import Supplier, SupplierAccountEntry, SupplierGroup, SupplierType
from saas.models import Plan, Tenant


def _qty(warehouse_id, variant_id) -> Decimal:
    bal = (
        StockBalance.objects.using(erp_alias())
        .filter(warehouse_id=warehouse_id, variant_id=variant_id)
        .first()
    )
    return bal.quantity if bal else Decimal("0")


@override_settings(CLOUD_SHARED_DB=True)
class DataIntegrityAuditTests(TestCase):
    """Mutating workflows — Django sqlite test DB only."""

    databases = {"default"}

    def setUp(self):
        self.assertEqual(erp_alias(), "default")
        engine = connections["default"].settings_dict.get("ENGINE", "")
        # Isolated Django test DB only — block Turso/libSQL production engines.
        self.assertNotIn(
            "libsql",
            engine.lower(),
            "audit tests must not use Turso/libSQL production",
        )
        name = str(connections["default"].settings_dict.get("NAME") or "")
        self.assertFalse(
            name.startswith("libsql:") or "turso.io" in name.lower(),
            "audit tests must not target Turso URL",
        )

        self.owner = User.objects.create(
            username="owner@audit",
            employee_code="AUD1",
            full_name="Audit Owner",
            is_owner=True,
            is_active=True,
        )
        self.owner.set_password("testpass123")
        self.owner.save()

        self.branch = Branch.objects.create(
            code="br-aud", name_ar="فرع التدقيق", is_active=True
        )
        self.warehouse = Warehouse.objects.create(
            code="wh-aud",
            name_ar="مخزن التدقيق",
            primary_branch=self.branch,
            is_active=True,
        )
        BranchWarehouse.objects.create(
            branch=self.branch, warehouse=self.warehouse, is_default=True
        )
        self.owner.default_branch = self.branch
        self.owner.save(update_fields=["default_branch"])

        self.season = Season.objects.create(
            code="aud26",
            name_ar="موسم تدقيق",
            is_open=True,
            is_current=True,
        )
        st = SupplierType.objects.create(code="STA", name_ar="محلي", is_active=True)
        sg = SupplierGroup.objects.create(code="SGA", name_ar="مجموعة", is_active=True)
        self.supplier = Supplier.objects.create(
            code="SUPA",
            name_ar="مورد التدقيق",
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

    def test_catalog_crud_roundtrip_and_restart(self):
        section = catalog_service.create_catalog_item(
            ProductSection, name_ar="حريمي تدقيق", name_en="Women Audit"
        )
        brand = catalog_service.create_catalog_item(
            Brand, name_ar="براند تدقيق", name_en="Brand Audit"
        )
        group = catalog_service.create_catalog_item(
            ProductClassification,
            name_ar="تيشيرت تدقيق",
            name_en="Tee Audit",
            section_id=section.id,
        )
        item = catalog_service.create_catalog_item(
            ProductItem,
            name_ar="بند تدقيق",
            name_en="Item Audit",
            section_id=section.id,
        )
        size = catalog_service.create_catalog_item(ProductSize, name_ar="L", name_en="L")
        color = catalog_service.create_catalog_item(
            ProductColor, name_ar="أحمر", name_en="Red"
        )
        unit = catalog_service.create_catalog_item(
            ProductUnit, name_ar="قطعة", name_en="Piece"
        )

        section_id, brand_id, group_id, item_id = section.id, brand.id, group.id, item.id
        size_id, color_id, unit_id = size.id, color.id, unit.id

        connections["default"].close()

        self.assertTrue(ProductSection.objects.filter(pk=section_id).exists())
        self.assertTrue(Brand.objects.filter(pk=brand_id).exists())
        reloaded_item = ProductItem.objects.get(pk=item_id)
        self.assertEqual(reloaded_item.section_id, section_id)
        self.assertEqual(ProductClassification.objects.get(pk=group_id).section_id, section_id)
        self.assertTrue(ProductSize.objects.filter(pk=size_id).exists())
        self.assertTrue(ProductColor.objects.filter(pk=color_id).exists())
        self.assertTrue(ProductUnit.objects.filter(pk=unit_id).exists())

        Brand.objects.filter(pk=brand_id).update(name_ar="براند معدل")
        self.assertEqual(Brand.objects.get(pk=brand_id).name_ar, "براند معدل")

        ProductItem.objects.filter(pk=item_id).delete()
        self.assertFalse(ProductItem.objects.filter(pk=item_id).exists())

    def test_product_create_update_delete_with_fks_and_variants(self):
        section = catalog_service.create_catalog_item(
            ProductSection, name_ar="رجالي", name_en="Men"
        )
        brand = catalog_service.create_catalog_item(
            Brand, name_ar="نايك تدقيق", name_en="Nike Audit"
        )
        group = catalog_service.create_catalog_item(
            ProductClassification, name_ar="بنطلون", name_en="Pants"
        )
        size = catalog_service.create_catalog_item(ProductSize, name_ar="M", name_en="M")
        color = catalog_service.create_catalog_item(
            ProductColor, name_ar="أسود", name_en="Black"
        )

        product = catalog_service.create_product(
            data={
                "name_ar": "بنطلون تدقيق",
                "name_en": "Audit Pants",
                "season": self.season.id,
                "supplier": self.supplier.id,
                "brand": brand.id,
                "section": section.id,
                "classification": group.id,
                "purchase_price": "80",
                "sale_price": "160",
                "offer_price": "140",
                "size_ids": [size.id],
                "color_ids": [color.id],
            }
        )
        self.assertIsNotNone(product.id)
        self.assertEqual(product.brand_id, brand.id)
        self.assertEqual(product.section_id, section.id)
        self.assertEqual(product.classification_id, group.id)
        self.assertEqual(Decimal(str(product.offer_price)), Decimal("140"))
        variant = ProductVariant.objects.get(product=product)
        self.assertEqual(variant.size_id, size.id)
        self.assertEqual(variant.color_id, color.id)

        product_id = product.id
        connections["default"].close()
        reloaded = Product.objects.get(pk=product_id)
        self.assertEqual(reloaded.brand_id, brand.id)
        self.assertEqual(reloaded.section_id, section.id)
        self.assertEqual(Decimal(str(reloaded.offer_price)), Decimal("140"))
        self.assertTrue(ProductVariant.objects.filter(product_id=product_id).exists())

        reloaded.name_ar = "بنطلون معدل"
        reloaded.offer_price = Decimal("120")
        reloaded.save(using=erp_alias())
        connections["default"].close()
        again = Product.objects.get(pk=product_id)
        self.assertEqual(again.name_ar, "بنطلون معدل")
        self.assertEqual(Decimal(str(again.offer_price)), Decimal("120"))

        again.is_active = False
        again.save(using=erp_alias(), update_fields=["is_active"])
        self.assertFalse(Product.objects.filter(pk=product_id, is_active=True).exists())

    def test_product_patch_syncs_variants_via_api(self):
        plan = Plan.objects.create(
            code="audit-plan", name="Audit", max_branches=5, max_users=10, max_concurrent_users=5
        )
        tenant = Tenant.objects.create(
            name="Audit Tenant",
            slug="auditenant",
            db_name="audit_shared_db",
            status=Tenant.Status.ACTIVE,
            plan=plan,
        )
        size = catalog_service.create_catalog_item(ProductSize, name_ar="XL", name_en="XL")
        color = catalog_service.create_catalog_item(
            ProductColor, name_ar="أزرق", name_en="Blue"
        )
        product = catalog_service.create_product(
            data={
                "name_ar": "منتج بدون متغيرات أولا",
                "season": self.season.id,
                "purchase_price": "10",
                "sale_price": "20",
            }
        )
        self.assertFalse(ProductVariant.objects.filter(product=product).exists())

        ensure = patch("tenancy.services.ensure_tenant_connection")
        ensure.start()
        self.addCleanup(ensure.stop)

        client = APIClient()
        client.force_authenticate(user=self.owner)
        resp = client.patch(
            f"/api/v1/inventory/products/{product.id}/",
            {
                "name_ar": "منتج بدون متغيرات أولا",
                "size_ids": [str(size.id)],
                "color_ids": [str(color.id)],
            },
            format="json",
            HTTP_X_TENANT_SLUG=tenant.slug,
        )
        self.assertEqual(resp.status_code, 200, resp.content)
        self.assertTrue(ProductVariant.objects.filter(product=product).exists())
        body = resp.json()
        self.assertGreaterEqual(len(body.get("variants") or []), 1)

    def test_stock_addition_purchase_sale_journal_chain(self):
        size = catalog_service.create_catalog_item(ProductSize, name_ar="S", name_en="S")
        color = catalog_service.create_catalog_item(
            ProductColor, name_ar="أبيض", name_en="White"
        )
        product = catalog_service.create_product(
            data={
                "name_ar": "صنف سلسلة",
                "season": self.season.id,
                "supplier": self.supplier.id,
                "purchase_price": "50",
                "sale_price": "100",
                "size_ids": [size.id],
                "color_ids": [color.id],
            }
        )
        variant = ProductVariant.objects.get(product=product)

        addition = stock_service.create_addition(
            data={
                "warehouse": self.warehouse.id,
                "purpose": StockAddition.Purpose.OTHER,
                "lines": [{"variant": variant.id, "quantity": "12"}],
            },
            user=self.owner,
        )
        stock_service.approve_addition(addition.id)
        self.assertEqual(_qty(self.warehouse.id, variant.id), Decimal("12"))

        inv = purchase_service.create_purchase_invoice(
            data={
                "supplier": self.supplier.id,
                "season": self.season.id,
                "warehouse": self.warehouse.id,
                "payment_method": PurchaseInvoice.PaymentMethod.CREDIT,
                "lines": [
                    {
                        "variant": variant.id,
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
        self.assertEqual(_qty(self.warehouse.id, variant.id), Decimal("17"))
        self.assertTrue(
            SupplierAccountEntry.objects.filter(purchase_invoice_id=received.id).exists()
        )
        self.assertIsNotNone(received.journal_entry_id)
        je = JournalEntry.objects.get(pk=received.journal_entry_id)
        self.assertEqual(je.status, JournalEntry.Status.POSTED)
        self.assertEqual(je.total_debit, je.total_credit)

        sale = pos_service.create_sale(
            branch=self.branch,
            user=self.owner,
            data={
                "payment_method": Sale.PaymentMethod.CASH,
                "lines": [
                    {
                        "variant": str(variant.id),
                        "quantity": "3",
                        "unit_price": "100",
                    }
                ],
                "payments": [{"payment_method": "cash", "amount": "300"}],
            },
        )
        self.assertEqual(sale.status, Sale.Status.COMPLETED)
        self.assertEqual(_qty(self.warehouse.id, variant.id), Decimal("14"))

        connections["default"].close()
        self.assertEqual(_qty(self.warehouse.id, variant.id), Decimal("14"))
        self.assertTrue(PurchaseInvoice.objects.filter(pk=received.id).exists())
        self.assertTrue(Sale.objects.filter(pk=sale.id).exists())

    def test_cancel_draft_addition_then_missing(self):
        size = catalog_service.create_catalog_item(ProductSize, name_ar="XS", name_en="XS")
        color = catalog_service.create_catalog_item(
            ProductColor, name_ar="أخضر", name_en="Green"
        )
        product = catalog_service.create_product(
            data={
                "name_ar": "صنف إلغاء",
                "season": self.season.id,
                "purchase_price": "10",
                "sale_price": "20",
                "size_ids": [size.id],
                "color_ids": [color.id],
            }
        )
        variant = ProductVariant.objects.get(product=product)
        addition = stock_service.create_addition(
            data={
                "warehouse": self.warehouse.id,
                "purpose": StockAddition.Purpose.OTHER,
                "lines": [{"variant": variant.id, "quantity": "4"}],
            },
            user=self.owner,
        )
        cancelled = stock_service.cancel_addition(addition.id)
        self.assertEqual(cancelled.status, StockAddition.Status.CANCELLED)
        self.assertEqual(_qty(self.warehouse.id, variant.id), Decimal("0"))
