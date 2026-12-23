"""
Cross-module master-picker integrity (supplier→purchase, customer→sale, warehouse, product).
Isolated Django test DB only — never production Turso.
"""

from __future__ import annotations

from unittest.mock import patch

from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from erp.catalog_models import ProductColor, ProductSize
from erp.customer_models import Customer, CustomerGroup, CustomerType
from erp.db import erp_alias
from erp.models import Branch, BranchWarehouse, InventorySettings, Season, User, Warehouse
from erp.product_models import ProductVariant
from erp.purchase_models import PurchaseInvoice
from erp.services import catalog as catalog_service
from erp.services import purchases as purchase_service
from erp.supplier_models import Supplier, SupplierGroup, SupplierType
from saas.models import Plan, Tenant


@override_settings(CLOUD_SHARED_DB=True)
class MasterPickerIntegrationTests(TestCase):
    databases = {"default"}

    def setUp(self):
        self.assertEqual(erp_alias(), "default")
        self._ensure_patch = patch("tenancy.services.ensure_tenant_connection")
        self._ensure_patch.start()
        self.addCleanup(self._ensure_patch.stop)

        self.owner = User.objects.create(
            username="picker@test",
            employee_code="PCK1",
            full_name="Picker Owner",
            is_owner=True,
            is_active=True,
        )
        self.owner.set_password("testpass123")
        self.owner.save()

        self.branch = Branch.objects.create(
            code="brp1", name_ar="فرع بيكير", is_active=True
        )
        self.warehouse = Warehouse.objects.create(
            code="whp1",
            name_ar="مخزن بيكير",
            primary_branch=self.branch,
            is_active=True,
        )
        BranchWarehouse.objects.create(
            branch=self.branch, warehouse=self.warehouse, is_default=True
        )
        self.owner.default_branch = self.branch
        self.owner.save(update_fields=["default_branch"])

        self.season = Season.objects.create(
            code="ssp1",
            name_ar="موسم بيكير",
            is_open=True,
            is_current=True,
        )
        self.size = ProductSize.objects.create(code="MP", name_ar="M", is_active=True)
        self.color = ProductColor.objects.create(
            code="RED", name_ar="أحمر", is_active=True
        )

        st = SupplierType.objects.create(code="STP", name_ar="محلي", is_active=True)
        sg = SupplierGroup.objects.create(code="SGP", name_ar="مجموعة", is_active=True)
        self.supplier = Supplier.objects.create(
            code="SUPP-PICK",
            name_ar="مورد قائمة الشراء",
            name_en="Purchase Picker Supplier",
            supplier_type=st,
            supplier_group=sg,
            is_active=True,
        )

        ct = CustomerType.objects.create(
            code="CTI", name_ar="فرد", slug="individual", is_active=True
        )
        cg = CustomerGroup.objects.create(code="CGI", name_ar="عملاء", is_active=True)
        self.customer = Customer.objects.create(
            code="CUST-PICK",
            name_ar="عميل قائمة البيع",
            name_en="Sales Picker Customer",
            customer_type=ct,
            customer_group=cg,
            is_active=True,
        )

        InventorySettings.objects.update_or_create(
            pk=1, defaults={"pos_require_seller_on_scan": False}
        )

        self.product = catalog_service.create_product(
            data={
                "name_ar": "صنف بيكير",
                "season": self.season.id,
                "supplier": self.supplier.id,
                "purchase_price": "50",
                "sale_price": "100",
                "size_ids": [self.size.id],
                "color_ids": [self.color.id],
            }
        )
        self.variant = ProductVariant.objects.get(product=self.product)

        self.plan = Plan.objects.create(
            code="test-pick",
            name="Test Pick Plan",
            max_branches=5,
            max_users=10,
            max_concurrent_users=5,
        )
        self.tenant = Tenant.objects.create(
            name="Picker Tenant",
            slug="pickertenant",
            db_name="test_picker_tenant_db",
            status=Tenant.Status.ACTIVE,
            plan=self.plan,
        )
        self.client = APIClient()
        self.client.force_authenticate(user=self.owner)

    def test_supplier_appears_on_list_endpoint_used_by_purchase_invoice(self):
        resp = self.client.get(
            "/api/v1/inventory/suppliers/",
            HTTP_X_TENANT_SLUG=self.tenant.slug,
        )
        self.assertEqual(resp.status_code, 200)
        rows = resp.json()
        self.assertTrue(isinstance(rows, list))
        ids = {str(r.get("id")) for r in rows}
        self.assertIn(str(self.supplier.id), ids)
        hit = next(r for r in rows if str(r["id"]) == str(self.supplier.id))
        self.assertEqual(hit.get("name_ar"), "مورد قائمة الشراء")

    def test_purchase_invoice_saves_and_reloads_real_supplier_fk(self):
        inv = purchase_service.create_purchase_invoice(
            data={
                "supplier": self.supplier.id,
                "season": self.season.id,
                "warehouse": self.warehouse.id,
                "branch": self.branch.id,
                "payment_method": PurchaseInvoice.PaymentMethod.CREDIT,
                "lines": [
                    {
                        "variant": self.variant.id,
                        "quantity": "2",
                        "unit_cost": "45",
                        "discount_percent": "0",
                        "tax_percent": "0",
                    }
                ],
            },
            user=self.owner,
        )
        self.assertEqual(str(inv.supplier_id), str(self.supplier.id))

        reloaded = PurchaseInvoice.objects.using(erp_alias()).get(pk=inv.id)
        self.assertEqual(str(reloaded.supplier_id), str(self.supplier.id))
        self.assertEqual(reloaded.supplier.name_ar, "مورد قائمة الشراء")

        # List endpoint used by purchases canvas returns the invoice with supplier
        resp = self.client.get(
            "/api/v1/purchases/invoices/",
            HTTP_X_TENANT_SLUG=self.tenant.slug,
        )
        self.assertEqual(resp.status_code, 200)
        rows = resp.json()
        hit = next((r for r in rows if str(r.get("id")) == str(inv.id)), None)
        self.assertIsNotNone(hit)
        self.assertEqual(str(hit["supplier"]), str(self.supplier.id))
        self.assertEqual(hit.get("supplier_name"), "مورد قائمة الشراء")

    def test_customer_appears_on_list_endpoint_used_by_sales(self):
        resp = self.client.get(
            "/api/v1/inventory/customers/",
            HTTP_X_TENANT_SLUG=self.tenant.slug,
        )
        self.assertEqual(resp.status_code, 200)
        rows = resp.json()
        ids = {str(r.get("id")) for r in rows}
        self.assertIn(str(self.customer.id), ids)

    def test_product_and_warehouse_visible_to_purchase_flow(self):
        prod_resp = self.client.get(
            "/api/v1/inventory/products/",
            HTTP_X_TENANT_SLUG=self.tenant.slug,
        )
        self.assertEqual(prod_resp.status_code, 200)
        prod_ids = {str(r.get("id")) for r in prod_resp.json()}
        self.assertIn(str(self.product.id), prod_ids)

        wh_resp = self.client.get(
            "/api/v1/organization/warehouses/",
            HTTP_X_TENANT_SLUG=self.tenant.slug,
        )
        self.assertEqual(wh_resp.status_code, 200)
        wh_ids = {str(r.get("id")) for r in wh_resp.json()}
        self.assertIn(str(self.warehouse.id), wh_ids)

    def test_employee_list_endpoint_reachable(self):
        """HR list is auth-gated; shape varies (array / results). Owner may be filtered from staff lists."""
        resp = self.client.get(
            "/api/v1/hr/employees/",
            HTTP_X_TENANT_SLUG=self.tenant.slug,
        )
        self.assertIn(resp.status_code, (200, 403))
        if resp.status_code == 200:
            data = resp.json()
            self.assertTrue(isinstance(data, (list, dict)))
