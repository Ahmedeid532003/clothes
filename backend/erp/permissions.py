"""صلاحيات DRF حسب صفحات النظام."""

from rest_framework.permissions import BasePermission

from erp.branch_access import effective_permissions

PAGE_ALIASES: dict[str, list[str]] = {
    "card-transactions": ["visa-machines", "account-categories", "bank-accounts"],
    "visa-machines": ["card-transactions", "account-categories"],
    "e-wallets": ["sales-payment-methods", "account-categories", "bank-accounts"],
    "sales-payment-methods": ["e-wallets", "account-categories"],
    "leave-types": ["official-holidays", "hr-job-structure", "leaves", "employee-data"],
    "official-holidays": ["leave-types", "hr-job-structure"],
    "leaves": ["leave-types", "employee-data", "employee-reports", "hr-job-structure"],
    "payroll-payments": ["bonuses", "voucher-salary", "expense-vouchers"],
    "payment-auth-types": ["bonuses", "payroll-payments", "voucher-salary", "expense-vouchers"],
    "voucher-salary": ["payroll-payments", "bonuses"],
    "attendance-import": ["attendance"],
    "employee-data": ["employee-reports", "create-users"],
    "create-users": ["employee-data", "employee-reports"],
    "employee-commissions": ["employee-reports"],
    "attendance": ["employee-reports", "attendance-import"],
    "bonuses": ["employee-reports", "deductions"],
    "deductions": ["employee-reports", "bonuses"],
    "warehouses": ["mgmt-inventory", "inventory-management"],
    "mgmt-inventory": ["warehouses", "inventory-management", "mgmt-dashboard"],
    "inventory-management": ["warehouses", "mgmt-inventory"],
    "mgmt-dashboard": ["inventory-management", "products", "stock-balances", "mgmt-inventory"],
    "suppliers": ["supplier-data"],
    "supplier-data": ["suppliers"],
    "supplier-accounts": ["supplier-reports", "suppliers", "supplier-data"],
    "supplier-reports": ["supplier-accounts", "suppliers", "supplier-data"],
    "supplier-payments": ["supplier-reports", "suppliers"],
    "supplier-discounts": ["supplier-reports", "store-discounts", "suppliers", "sale-discount-note"],
    "sale-discount-note": ["supplier-discounts", "suppliers", "price-adjustments"],
    "general-item-movement": ["supplier-reports", "supplier-inventories", "suppliers"],
    "customer-installments": [
        "customer-payment-systems",
        "voucher-payment-systems",
        "installment-collection",
    ],
    "customer-payment-systems": ["customer-installments", "voucher-payment-systems"],
    "voucher-payment-systems": ["customer-payment-systems", "customer-installments"],
}


def _page_allowed(perms: dict, page_key: str) -> bool:
    if perms.get("pages", {}).get(page_key):
        return True
    for alias in PAGE_ALIASES.get(page_key, []):
        if perms.get("pages", {}).get(alias):
            return True
    return False


def can_access_page(user, page_key: str) -> bool:
    if not user or not user.is_authenticated:
        return False
    if getattr(user, "is_owner", False):
        return True
    perms = effective_permissions(user)
    return _page_allowed(perms, page_key)


def can_perform_action(user, page_key: str, action: str) -> bool:
    if not user or not user.is_authenticated:
        return False
    if getattr(user, "is_owner", False):
        return True
    if not can_access_page(user, page_key):
        return False
    perms = effective_permissions(user)
    if perms.get("actions", {}).get(page_key, {}).get(action):
        return True
    for alias in PAGE_ALIASES.get(page_key, []):
        if perms.get("actions", {}).get(alias, {}).get(action):
            return True
    return False


def can_use_feature(user, page_key: str, feature_key: str) -> bool:
    if not user or not user.is_authenticated:
        return False
    if getattr(user, "is_owner", False):
        return True
    if not can_access_page(user, page_key):
        return False
    perms = effective_permissions(user)
    return bool(perms.get("features", {}).get(page_key, {}).get(feature_key))


class IsOwner(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_owner)


class HasPagePermission(BasePermission):
    """يتطلب page_key على الـ view."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.is_owner:
            return True
        page_key = getattr(view, "required_page", None)
        if not page_key:
            return True
        if request.method in ("GET", "HEAD", "OPTIONS"):
            return can_access_page(user, page_key)
        return can_perform_action(user, page_key, "update") or can_access_page(
            user, page_key
        )


class HasPosOrBarcodePage(BasePermission):
    """نقطة البيع / البائعون — صلاحية POS أو شاشات المبيعات."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.is_owner:
            return True
        return (
            can_access_page(user, "pos-barcode")
            or can_access_page(user, "pos")
            or can_access_page(user, "sales")
            or can_access_page(user, "sales-invoices")
            or can_access_page(user, "sales-orders")
        )


class HasPageAction(BasePermission):
    """يتطلب page_key + action_key على الـ view للكتابة."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if getattr(user, "is_owner", False):
            return True
        page_key = getattr(view, "required_page", None)
        action = getattr(view, "required_action", "view")
        # scan-orders ↔ sales order screens (same barcode-order feature)
        page_aliases = {
            "scan-orders": ("scan-orders", "sales-orders", "sales-order-fast", "sales"),
        }
        keys = page_aliases.get(page_key, (page_key,)) if page_key else ()
        if request.method in ("GET", "HEAD", "OPTIONS"):
            if not page_key:
                return True
            return any(can_access_page(user, k) for k in keys if k)
        # POST/PATCH/DELETE: الافتراضي على الـ view غالباً "view" بينما الكتابة تحتاج "update"
        if action == "view":
            action = "update"
        if page_key:
            return any(can_perform_action(user, k, action) for k in keys if k)
        return True


class HasHrRegistrationAccess(BasePermission):
    """تسجيل موظف / صلاحيات — employee-data أو create-users."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.is_owner:
            return True
        return can_access_page(user, "employee-data") or can_access_page(user, "create-users")


CUSTOMER_MODULE_PAGES = (
    "customers",
    "customer-types",
    "customer-groups",
    "customer-dashboard",
    "customer-arrears",
    "customer-accounts",
    "customer-installments",
    "installment-follow-up",
    "customer-consignment",
    "customer-stock-count",
)


class HasAnyCustomerModulePage(BasePermission):
    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.is_owner:
            return True
        pages = getattr(view, "customer_pages", None) or CUSTOMER_MODULE_PAGES
        return any(can_access_page(user, p) for p in pages)


SUPPLIER_MODULE_PAGES = (
    "suppliers",
    "supplier-data",
    "supplier-types",
    "supplier-groups",
    "supplier-categories",
    "supplier-departments",
    "supplier-payments",
    "supplier-accounts",
    "supplier-inventories",
    "general-item-movement",
    "supplier-weekly-reports",
    "supplier-discounts",
    "sale-discount-note",
    "store-discounts",
)


class HasAnySupplierModulePage(BasePermission):
    """صلاحية عرض أي صفحة ضمن وحدة الموردين (للبيانات المشتركة مثل meta)."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.is_owner:
            return True
        pages = getattr(view, "supplier_pages", None) or SUPPLIER_MODULE_PAGES
        return any(can_access_page(user, p) for p in pages)


PRICE_ADJUSTMENT_PAGES = (
    "price-adjustments",
    "supplier-discounts",
    "sale-discount-note",
    "store-discounts",
)


class HasAnyPriceAdjustmentPage(BasePermission):
    """صلاحية شاشات تعديل الأسعار (كارت / مورد / صفحة موحّدة)."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.is_owner:
            return True
        pages = getattr(view, "price_adjustment_pages", None) or PRICE_ADJUSTMENT_PAGES
        if request.method in ("GET", "HEAD", "OPTIONS"):
            return any(can_access_page(user, p) for p in pages)
        return any(can_perform_action(user, p, "update") for p in pages)


class SupplierMasterDataRead(BasePermission):
    """قراءة قوائم الموردين/المجموعات لشاشات ERP المرتبطة."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.is_owner:
            return True
        if request.method not in ("GET", "HEAD", "OPTIONS"):
            return False
        pages = tuple(SUPPLIER_MODULE_PAGES) + ("price-adjustments", "purchases")
        return any(can_access_page(user, p) for p in pages)


PURCHASE_MODULE_PAGES = (
    "purchase-invoices",
    "purchase-return-invoices",
    "reorder-alerts",
    "purchase-orders",
)


class HasPurchaseModulePage(BasePermission):
    """صلاحية شاشات المشتريات — من يملك فواتير الشراء يرى أوامر الشراء وحد الطلب."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.is_owner:
            return True
        page_key = getattr(view, "required_page", None)
        if request.method in ("GET", "HEAD", "OPTIONS"):
            if page_key and can_access_page(user, page_key):
                return True
            return any(can_access_page(user, p) for p in PURCHASE_MODULE_PAGES)
        action = getattr(view, "required_action", "view")
        if action == "view":
            action = "update"
        if page_key and can_perform_action(user, page_key, action):
            return True
        return can_perform_action(user, "purchase-invoices", action)


class SupplierCatalogWrite(BasePermission):
    """إنشاء/تعديل تصنيفات وأقسام الموردين من شاشة الموردين أو صفحتها المخصصة."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.is_owner:
            return True
        page_key = getattr(view, "required_page", None)
        if page_key and can_perform_action(user, page_key, "update"):
            return True
        return can_perform_action(user, "suppliers", "update")
