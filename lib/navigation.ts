export type NavSubItem = {
  id: string;
  tab: string;
  /** Non-clickable group label in sidebar (AI Studio section headers). */
  sectionHeader?: boolean;
};

export type NavItem = {
  id: string;
  items: NavSubItem[];
};

/** Top analytics links — AI Studio order: dashboard then home (settings is last in sidebar). */
export const ANALYTICS_NAV = [
  { id: 'dashboard', tab: 'dashboard' },
  { id: 'home', tab: 'home' },
] as const;

/** الإعدادات — الضبط أولاً ثم عناصر Studio (ma7aly-erp.ai.studio) */
export const SETTINGS_NAV: NavItem[] = [
  {
    id: 'settings',
    items: [
      { id: 'control', tab: 'interface-settings' },
      { id: 'generalSettings', tab: 'general-settings' },
      { id: 'settingsUsers', tab: 'settings-users' },
      { id: 'permissionGroups', tab: 'permission-groups' },
      { id: 'userPermissions', tab: 'user-permissions' },
      { id: 'userActivity', tab: 'user-activity' },
    ],
  },
];

/** التقارير — AI Studio hub + report category screens */
export const REPORTS_NAV: NavItem[] = [
  {
    id: 'reports',
    items: [
      { id: 'reportsHub', tab: 'reports' },
      { id: 'salesReports', tab: 'sales-reports' },
      { id: 'purchaseReports', tab: 'purchase-reports' },
      { id: 'customerReports', tab: 'customer-reports' },
      { id: 'accountReports', tab: 'account-reports' },
      { id: 'sellerPerformance', tab: 'seller-performance' },
      { id: 'generalItemMovement', tab: 'general-item-movement' },
    ],
  },
];

export const SETTINGS_TABS = SETTINGS_NAV[0].items.map((i) => i.tab);

export function isSettingsRoute(tab: string): boolean {
  return tab === 'settings' || tab === 'control' || SETTINGS_TABS.includes(tab);
}

/** 10 V13 employees branches — same order as Studio الموظفين submenus */
export const HR_NAV: NavItem[] = [
  {
    id: 'employees',
    items: [
      { id: 'hrJobStructure', tab: 'hr-job-structure' },
      { id: 'workShifts', tab: 'work-shifts' },
      { id: 'employeeData', tab: 'employee-data' },
      { id: 'attendance', tab: 'attendance' },
      { id: 'leaves', tab: 'leaves' },
      { id: 'bonuses', tab: 'bonuses' },
      { id: 'deductions', tab: 'deductions' },
      { id: 'payroll', tab: 'payroll' },
      { id: 'payrollPayments', tab: 'payment-auth-types' },
      { id: 'employeeReports', tab: 'employee-reports' },
    ],
  },
];

/** عناصر إدارة المنتجات — تظهر تحت «المنتجات» في الشريط الجانبي (مثل المبيعات) */
export const MANAGEMENT_NAV: NavSubItem[] = [
  { id: 'pmProducts', tab: 'products-list' },
  { id: 'pmCategories', tab: 'product-categories' },
  { id: 'pmComposite', tab: 'composite-items' },
  { id: 'pmBundled', tab: 'bundled-items' },
  { id: 'pmTransfer', tab: 'item-transfer' },
  { id: 'pmIssue', tab: 'item-issue' },
  { id: 'pmAddition', tab: 'item-addition' },
  { id: 'pmDestruction', tab: 'item-destruction' },
  { id: 'pmPriceMod', tab: 'price-modification' },
  { id: 'pmOffers', tab: 'product-offers' },
  { id: 'pmInventoryCheck', tab: 'inventory-check' },
  { id: 'pmBarcode', tab: 'barcode-printing' },
  { id: 'pmReports', tab: 'product-reports-shortcut' },
];

export const MANAGEMENT_SECTION_NAV: NavItem[] = [
  { id: 'pmProductsGroup', items: MANAGEMENT_NAV },
];

/** عناصر إدارة المنتجات — تظهر داخل قسم قابل للطي (مثل الموردين). */
export const PRODUCT_MANAGEMENT_NAV: NavSubItem[] = [
  { id: 'warehouses', tab: 'warehouses' },
  { id: 'seasons', tab: 'seasons' },
  { id: 'stockTransfers', tab: 'stock-transfers' },
  { id: 'stockDisbursements', tab: 'stock-disbursements' },
  { id: 'stockAdditions', tab: 'stock-additions' },
  { id: 'stockScrap', tab: 'stock-scrap' },
  { id: 'stockBalances', tab: 'stock-balances' },
  { id: 'stockValuation', tab: 'stock-valuation' },
  { id: 'stockCount', tab: 'stock-count' },
  { id: 'products', tab: 'products' },
  { id: 'compositeProducts', tab: 'composite-products' },
  { id: 'productSections', tab: 'product-sections' },
  { id: 'brands', tab: 'brands' },
  { id: 'classifications', tab: 'classifications' },
  { id: 'sizes', tab: 'sizes' },
  { id: 'colors', tab: 'colors' },
  { id: 'priceAdjustments', tab: 'price-adjustments' },
  { id: 'barcodePrint', tab: 'barcode-print' },
];

/** إدارة المنتجات — مجموعة واحدة قابلة للطي في الشريط الجانبي */
export const PRODUCT_NAV: NavItem[] = [
  { id: 'productManagement', items: PRODUCT_MANAGEMENT_NAV },
];

/** @deprecated استخدم PRODUCT_NAV */
export const INVENTORY_NAV: NavItem[] = PRODUCT_NAV;

/** @deprecated use ERP_NAV */
export const ERP_PURCHASES_NAV: NavItem[] = [];

/** POS = plan branches only (switch via TeamSwitcher); no separate POS points. */
export const POS_NAV: NavItem[] = [
  {
    id: 'pos',
    items: [
      { id: 'posScreen', tab: 'pos' },
      { id: 'posBarcode', tab: 'pos-barcode' },
    ],
  },
];

/** الحسابات — نفس ترتيب ma7aly-erp.ai.studio */
export const ACCOUNTING_NAV: NavItem[] = [
  {
    id: 'accounting',
    items: [
      { id: 'accountCategories', tab: 'account-categories' },
      { id: 'bankAccountsCategory', tab: 'bank-accounts-category' },
      { id: 'visaMachinesCategory', tab: 'visa-machines-category' },
      { id: 'salesPaymentMethods', tab: 'sales-payment-methods' },
      { id: 'expenseTypesCategory', tab: 'expense-types-category' },
      { id: 'accountExpenses', tab: 'account-expenses' },
      { id: 'chartOfAccounts', tab: 'chart-of-accounts' },
      { id: 'journalEntries', tab: 'journal-entries' },
      { id: 'generalLedger', tab: 'general-ledger' },
      { id: 'trialBalance', tab: 'trial-balance' },
      { id: 'incomeStatement', tab: 'income-statement' },
      { id: 'accountChequeDisbursements', tab: 'account-cheque-disbursements' },
      { id: 'shiftManagement', tab: 'shift-management' },
      { id: 'accountReports', tab: 'account-reports' },
    ],
  },
];

/** سندات دفع / قبض — نفس ترتيب ma7aly-erp.ai.studio */
export const VOUCHERS_NAV: NavItem[] = [
  {
    id: 'vouchers',
    items: [
      { id: 'disbursals', tab: 'disbursals' },
      { id: 'voucherSupplierPayments', tab: 'voucher-supplier-payments' },
      { id: 'chequeDisbursements', tab: 'cheque-disbursements' },
      { id: 'voucherExpenses', tab: 'voucher-expenses' },
      { id: 'ownerWithdrawals', tab: 'owner-withdrawals' },
      { id: 'ownerDeposits', tab: 'owner-deposits' },
      { id: 'bankDeposits', tab: 'bank-deposits' },
      { id: 'voucherPaymentSystems', tab: 'voucher-payment-systems' },
      { id: 'voucherInstallments', tab: 'voucher-installments' },
      { id: 'voucherCustomerPayments', tab: 'voucher-customer-payments' },
    ],
  },
];

/** Customers menu — same structure/labels as ma7aly-erp.ai.studio */
export const CRM_NAV: NavItem[] = [
  {
    id: 'customers',
    items: [
      { id: 'customerCategories', tab: 'customer-categories' },
      { id: 'sectionIndividualCustomers', tab: 'section-individual', sectionHeader: true },
      { id: 'customerDataIndividual', tab: 'customer-data' },
      { id: 'customerPaymentSystems', tab: 'customer-payment-systems' },
      { id: 'customerInstallments', tab: 'customer-installments' },
      { id: 'sectionCorporateCustomers', tab: 'section-corporate', sectionHeader: true },
      { id: 'customerDataCorporate', tab: 'customer-data-corporate' },
      { id: 'customerPayments', tab: 'customer-payments' },
      { id: 'customerInventory', tab: 'customer-inventory' },
      { id: 'customerReports', tab: 'customer-reports' },
    ],
  },
];

export const ERP_NAV: NavItem[] = [
  /** AI Studio order: suppliers → purchases → sales */
  {
    id: 'suppliers',
    items: [
      { id: 'supplierCategories', tab: 'supplier-categories' },
      { id: 'supplierData', tab: 'supplier-data' },
      { id: 'saleDiscountNote', tab: 'sale-discount-note' },
      { id: 'supplierDiscountNote', tab: 'supplier-discount-note' },
      { id: 'supplierPayments', tab: 'supplier-payments' },
      { id: 'supplierReports', tab: 'supplier-reports' },
    ],
  },
  {
    id: 'purchases',
    items: [
      { id: 'purchaseInvoices', tab: 'purchase-invoices' },
      { id: 'purchaseReturns', tab: 'purchase-returns' },
      { id: 'purchaseAlerts', tab: 'purchase-alerts' },
      { id: 'purchaseOrders', tab: 'purchase-orders' },
      { id: 'shippingCompanies', tab: 'shipping-companies' },
      { id: 'purchaseReports', tab: 'purchase-reports' },
    ],
  },
  {
    id: 'sales',
    items: [
      { id: 'salesOrders', tab: 'sales-orders' },
      { id: 'salesOrderFast', tab: 'sales-order-fast' },
      { id: 'newSalesInvoiceCustom', tab: 'new-sales-invoice-custom' },
      { id: 'salesInvoices', tab: 'sales-invoices' },
      { id: 'salesReturns', tab: 'sales-returns' },
      { id: 'salesQuotations', tab: 'sales-quotations' },
      { id: 'salesReservations', tab: 'sales-reservations' },
      { id: 'salesPos', tab: 'sales-pos' },
      { id: 'salesTaxInvoices', tab: 'sales-tax-invoices' },
      { id: 'salesReports', tab: 'sales-reports' },
    ],
  },
];
