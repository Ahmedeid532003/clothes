import React, { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { AppSidebar } from "@/components/app-sidebar";
import { LoginPage } from "@/components/auth/LoginPage";
import { DashboardHome } from "@/components/dashboard/Home";
import { ProfilePage } from "@/components/profile/ProfilePage";
import { InterfaceSettingsPage } from "@/components/settings/InterfaceSettingsPage";
import { GeneralSettingsPage } from "@/components/settings/GeneralSettingsPage";
import { SettingsUsersPage } from "@/components/settings/SettingsUsersPage";
import { PermissionGroupsPage } from "@/components/settings/PermissionGroupsPage";
import { UserPermissionsPage } from "@/components/settings/UserPermissionsPage";
import { UserActivityPage } from "@/components/settings/UserActivityPage";
import { DashboardMain } from "@/components/dashboard/DashboardMain";
import { Music1ProductCanvas } from "@/components/product/Music1ProductCanvas";
import { EmployeesCanvasPage } from "@/components/hr/EmployeesCanvasPage";
import { isEmployeesCanvasRoute } from "@/components/hr/employeesCanvasNav";
import { PurchasesCanvasPage } from "@/components/purchases/PurchasesCanvasPage";
import { PurchaseReportsPage } from "@/components/purchases/PurchaseReportsPage";
import { PurchaseInvoicesPage } from "@/components/purchases/PurchaseInvoicesPage";
import { PurchaseOrdersPage } from "@/components/purchases/PurchaseOrdersPage";
import { ReorderAlertsPage } from "@/components/purchases/ReorderAlertsPage";
import { isPurchasesCanvasRoute } from "@/components/purchases/purchasesCanvasNav";
import { SuppliersCanvasPage } from "@/components/suppliers/SuppliersCanvasPage";
import { isSuppliersCanvasRoute } from "@/components/suppliers/suppliersCanvasNav";
import { CustomersCanvasPage } from "@/components/customers/CustomersCanvasPage";
import { isCustomersCanvasRoute } from "@/components/customers/customersCanvasNav";
import { SalesCanvasPage } from "@/components/sales/SalesCanvasPage";
import { isSalesCanvasRoute } from "@/components/sales/salesCanvasNav";
import { VouchersCanvasPage } from "@/components/vouchers/VouchersCanvasPage";
import { isVouchersCanvasRoute } from "@/components/vouchers/vouchersCanvasNav";
import { AccountsCanvasPage } from "@/components/accounts/AccountsCanvasPage";
import { isAccountsCanvasRoute } from "@/components/accounts/accountsCanvasNav";
import { ReportsCanvasPage } from "@/components/reports/ReportsCanvasPage";
import { isReportsCanvasRoute } from "@/components/reports/reportsCanvasNav";
import { PosBarcodePage } from '@/components/pos/PosBarcodePage';
import { PosIntegratedPage } from '@/components/pos/PosIntegratedPage';
import { LanguageSwitcher } from "@/components/language-switcher";
import { FullscreenToggle } from "@/components/fullscreen-toggle";
import { HeaderInstallPin } from "@/components/header-install-pin";
import { HeaderNotificationCenter } from "@/components/header-notification-center";
import { TeamSwitcher } from "@/components/team-switcher";
import { TenantAppLayout } from "@/components/layout/TenantAppLayout";
import { SubscriptionBanner } from "@/components/subscription/SubscriptionBanner";
import { useAuth } from "@/lib/auth/AuthContext";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { entityName } from "@/lib/entity-name";
import { canViewPage, firstAllowedTab } from "@/lib/permissions/access";
import { ACCOUNTING_NAV, ANALYTICS_NAV, CRM_NAV, ERP_NAV, HR_NAV, MANAGEMENT_NAV, MANAGEMENT_SECTION_NAV, POS_NAV, PRODUCT_MANAGEMENT_NAV, REPORTS_NAV, SETTINGS_NAV, VOUCHERS_NAV } from "@/lib/navigation";
import { CashVoucherPage } from "@/components/vouchers/CashVoucherPage";
import { CustomerCollectionPage } from "@/components/vouchers/CustomerCollectionPage";
import { GalleryVerticalEndIcon, Bell } from "lucide-react";
import { CustomerTypesPage } from "@/components/customers/CustomerTypesPage";
import { CustomerGroupsPage } from "@/components/customers/CustomerGroupsPage";
import { CustomersPage } from "@/components/customers/CustomersPage";
import { CustomerCrmDashboardPage } from "@/components/customers/CustomerCrmDashboardPage";
import { CustomerArrearsPage } from "@/components/customers/CustomerArrearsPage";
import { CustomerAccountStatementPage } from "@/components/customers/CustomerAccountStatementPage";
import { InstallmentsHubPage } from "@/components/customers/InstallmentsHubPage";
import { ConsignmentHubPage } from "@/components/customers/ConsignmentHubPage";
import { CustomerStockCountPage } from "@/components/customers/CustomerStockCountPage";
import { GeneralExpensesPage } from "@/components/accounting/GeneralExpensesPage";
import { PayrollAdvancesPage } from "@/components/accounting/PayrollAdvancesPage";
import { PaymentChequesTrackingPage } from "@/components/accounting/PaymentChequesTrackingPage";
import { CashShiftsPage } from "@/components/accounting/CashShiftsPage";
import { EnterpriseCashBalancesPage } from "@/components/accounting/EnterpriseCashBalancesPage";
import { ShiftHandoversPage } from "@/components/accounting/ShiftHandoversPage";
import { TreasuryMovementsPage } from "@/components/accounting/TreasuryMovementsPage";
import { PendingShiftsPage } from "@/components/accounting/PendingShiftsPage";
import { ChartOfAccountsPage } from "@/components/accounting/ChartOfAccountsPage";
import { CurrenciesPage } from "@/components/accounting/CurrenciesPage";
import { AssetDepreciationPage } from "@/components/accounting/AssetDepreciationPage";
import { ExpensesHub } from "@/components/accounting/ExpensesHub";
import { BanksPage } from "@/components/banking/BanksPage";
import { BankAccountsPage } from "@/components/banking/BankAccountsPage";
import { ChequesPage } from "@/components/banking/ChequesPage";
import { CardTransactionsPage } from "@/components/banking/CardTransactionsPage";
import { EWalletsPage } from "@/components/banking/EWalletsPage";
import { BankingStatementsPage } from "@/components/banking/BankingStatementsPage";
import { PaymentMethodsDashboardPage } from "@/components/banking/PaymentMethodsDashboardPage";
import { JournalEntriesPage } from "@/components/accounting/JournalEntriesPage";
import {
  TrialBalancePage,
  BalanceSheetPage,
  IncomeStatementPage,
  GeneralLedgerPage,
} from "@/components/accounting/FinancialReportsPages";
import {
  BrandsPage,
  ClassificationsPage,
  ColorsPage,
  ProductSectionsPage,
  SizesPage,
  SupplierGroupsPage,
  SupplierTypesPage,
} from "@/components/inventory/InventoryPages";
import { WarehousesPage } from "@/components/inventory/WarehousesPage";
import { ProductsPage } from "@/components/inventory/ProductsPage";
import { StockBalancesPage } from "@/components/inventory/StockBalancesPage";
import { SeasonsPage } from "@/components/inventory/SeasonsPage";
import { SuppliersPage } from "@/components/inventory/SuppliersPage";
import { StockPermitsHubPage } from "@/components/inventory/StockPermitsHubPage";
import { StockValuationPage } from "@/components/inventory/StockValuationPage";
import { StockCountPage } from "@/components/inventory/StockCountPage";
import { OrdersHubPage } from "@/components/orders/OrdersHubPage";
import { SupplierGroupInventoryPage } from "@/components/inventory/SupplierGroupInventoryPage";
import { CompositeProductsPage } from "@/components/inventory/CompositeProductsPage";
import { PriceAdjustmentsPage } from "@/components/inventory/PriceAdjustmentsPage";
import { OkazionNoticeHubPage } from "@/components/inventory/OkazionNoticeHubPage";
import { StoreOfferHubPage } from "@/components/inventory/StoreOfferHubPage";
import { BarcodePrintPage } from "@/components/inventory/BarcodePrintPage";
import { isProductModuleNavOnly, isProductModuleRoute } from "@/components/product/productModuleNav";
import { SupplierAccountsPage } from "@/components/inventory/SupplierAccountsPage";
import { SupplierPaymentsPage } from "@/components/suppliers/SupplierPaymentsPage";
import { SupplierWeeklyReportsPage } from "@/components/suppliers/SupplierWeeklyReportsPage";
import { GeneralItemMovementReportPage } from "@/components/reports/GeneralItemMovementReportPage";
import { SalesInvoicesPage } from "@/components/sales/SalesInvoicesPage";
import { SalesReturnsPage } from "@/components/sales/SalesReturnsPage";
import { TaxInvoicesPage } from "@/components/sales/TaxInvoicesPage";
import { CustomerReservationsPage, SalesQuotationsPage } from "@/components/sales/DraftSalesDocuments";
import { InstallmentCollectionPage } from "@/components/sales/InstallmentCollectionPage";
import { InstallmentFollowUpPage } from "@/components/customers/InstallmentFollowUpPage";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { SellerPerformancePage } from "@/components/reports/SellerPerformancePage";

const TAB_ORDER = [
  ...ANALYTICS_NAV.map((n) => n.tab),
  ...SETTINGS_NAV.flatMap((g) => g.items.map((i) => i.tab)),
  'settings',
  'interface-settings',
  ...MANAGEMENT_NAV.map((i) => i.tab),
  ...PRODUCT_MANAGEMENT_NAV.map((i) => i.tab),
  ...ERP_NAV.flatMap((g) => g.items.map((i) => i.tab)),
  ...ACCOUNTING_NAV.flatMap((g) => g.items.map((i) => i.tab)),
  ...VOUCHERS_NAV.flatMap((g) => g.items.map((i) => i.tab)),
  ...REPORTS_NAV.flatMap((g) => g.items.map((i) => i.tab)),
  ...CRM_NAV.flatMap((g) => g.items.filter((i) => !i.sectionHeader).map((i) => i.tab)),
  ...POS_NAV.flatMap((g) => g.items.map((i) => i.tab)),
  'departments',
];

type PriceAdjustScope = 'card' | 'supplier';

type NavigateDetail = string | { tab: string; priceAdjustScope?: PriceAdjustScope };

type ShellNavItem = {
  id: string;
  tab: string;
  label: string;
  group: string;
};

type ModuleKey =
  | 'hr'
  | 'employees'
  | 'attendance'
  | 'payroll'
  | 'crm'
  | 'sales'
  | 'purchases'
  | 'inventory'
  | 'accounting'
  | 'reports'
  | 'settings'
  | 'dashboard';

type ModuleContext = {
  key: ModuleKey;
  title: string;
  description: string;
  activePageLabel: string;
  relatedPages: { tab: string; label: string }[];
};

function navigateTo(tab: string) {
  window.dispatchEvent(new CustomEvent('app:navigate', { detail: tab }));
}

function moduleKeyForTab(tab: string): ModuleKey {
  if (
    tab === 'profile' ||
    tab === 'settings' ||
    tab === 'interface-settings' ||
    tab === 'control' ||
    tab === 'general-settings' ||
    tab === 'settings-users' ||
    tab === 'permission-groups' ||
    tab === 'user-permissions' ||
    tab === 'user-activity'
  )
    return 'settings';
  if (tab === 'dashboard' || tab === 'home' || tab === 'product' || tab === 'product-management') return 'dashboard';
  if (['hr-job-structure', 'departments', 'hr-sections', 'work-shifts', 'job-titles', 'employee-groups', 'employee-data', 'employee-reports', 'create-users', 'leaves'].includes(tab)) return 'employees';
  if (['attendance', 'attendance-import', 'official-holidays'].includes(tab)) return 'attendance';
  if (['bonuses', 'deduction-items', 'deductions', 'allowance-items', 'employee-commissions', 'payroll', 'payment-auth-types', 'payroll-payments'].includes(tab)) return 'payroll';
  if (tab.startsWith('customer-') || tab === 'customers' || tab === 'installment-collection') return 'crm';
  if (
    tab.startsWith('sales-') ||
    tab === 'new-sales-invoice-custom' ||
    ['tax-invoices', 'customer-reservations', 'seller-performance', 'pos', 'pos-barcode', 'scan-orders'].includes(tab)
  )
    return 'sales';
  if (['purchase-invoices', 'purchase-returns', 'purchase-alerts', 'purchase-orders', 'shipping-companies', 'purchase-reports', 'purchase-return-invoices', 'reorder-alerts', 'supplier-payments'].includes(tab)) return 'purchases';
  if (
    [
      'disbursals',
      'voucher-salary',
      'voucher-supplier-payments',
      'cheque-disbursements',
      'voucher-cheques',
      'voucher-expenses',
      'owner-withdrawals',
      'owner-deposits',
      'bank-deposits',
      'voucher-payment-systems',
      'voucher-installments',
      'voucher-customer-payments',
      'customer-payments',
    ].includes(tab)
  )
    return 'accounting';
  if (
    isAccountsCanvasRoute(tab) ||
    [
      'chart-of-accounts',
      'currencies',
      'asset-depreciation',
      'general-expenses',
      'payroll-advances',
      'expense-types',
      'expense-vouchers',
      'cash-shifts',
      'shift-handovers',
      'treasury-movements',
      'pending-shifts',
      'enterprise-cash-balances',
      'banks',
      'bank-accounts',
      'cheques',
      'card-transactions',
      'e-wallets',
      'banking-statements',
      'payment-methods-dashboard',
      'journal-entries',
      'trial-balance',
      'balance-sheet',
      'income-statement',
      'general-ledger',
    ].includes(tab)
  )
    return 'accounting';
  if (['warehouses', 'seasons', 'stock-balances', 'stock-valuation', 'suppliers', 'supplier-inventories', 'supplier-weekly-reports', 'supplier-accounts', 'supplier-discounts', 'store-discounts', 'supplier-types', 'supplier-groups', 'product-categories', 'products-list', 'composite-items', 'bundled-items', 'item-transfer', 'item-issue', 'item-addition', 'item-destruction', 'price-modification', 'inventory-check', 'barcode-printing', 'product-reports-shortcut', 'products', 'composite-products', 'product-sections', 'brands', 'classifications', 'sizes', 'colors', 'price-adjustments', 'barcode-print', 'stock-transfers', 'stock-disbursements', 'stock-additions', 'stock-scrap', 'stock-count', 'mgmt-dashboard', 'mgmt-setup', 'mgmt-catalog', 'mgmt-inventory', 'mgmt-permits', 'mgmt-audit', 'mgmt-style-builder'].includes(tab)) return 'inventory';
  return 'hr';
}

function moduleCopy(key: ModuleKey, isRtl: boolean) {
  const copy: Record<ModuleKey, { title: string; description: string }> = {
    dashboard: {
      title: isRtl ? 'الرؤية التنفيذية' : 'Executive Dashboard',
      description: isRtl ? 'مؤشرات ومهام وتنبيهات المنشأة في مساحة قيادة واحدة.' : 'KPI, tasks, alerts, and executive visibility in one command space.',
    },
    hr: {
      title: isRtl ? 'الموارد البشرية' : 'Human Resources',
      description: isRtl ? 'تصميم موحد لعمليات شؤون العاملين والتحكم الإداري.' : 'Unified workspace for HR operations and workforce governance.',
    },
    employees: {
      title: isRtl ? 'الموظفين والهيكل' : 'Employees & Structure',
      description: isRtl ? 'إدارة الموظفين، الإدارات، الأقسام، المسميات، والشيفتات بنمط ERP واضح.' : 'Manage employees, departments, sections, titles, and shifts with ERP clarity.',
    },
    attendance: {
      title: isRtl ? 'الحضور والانصراف' : 'Attendance Operations',
      description: isRtl ? 'متابعة الحضور، الإجازات، الاستيراد، والاستثناءات من واجهة تشغيلية واحدة.' : 'Track attendance, leaves, imports, and exceptions from one operational view.',
    },
    payroll: {
      title: isRtl ? 'الرواتب والاستحقاقات' : 'Payroll & Compensation',
      description: isRtl ? 'مركز احترافي للرواتب، المكافآت، الخصومات، البدلات، والعمولات.' : 'Professional hub for payroll, bonuses, deductions, allowances, and commissions.',
    },
    crm: {
      title: isRtl ? 'إدارة العملاء CRM' : 'Customer CRM',
      description: isRtl ? 'رحلة العميل، التحصيل، الأقساط، المديونيات، والتفاعل التجاري.' : 'Customer journey, collections, installments, arrears, and commercial engagement.',
    },
    sales: {
      title: isRtl ? 'المبيعات ونقاط البيع' : 'Sales & POS',
      description: isRtl ? 'فواتير، مرتجعات، عروض أسعار، حجوزات، وفواتير ضريبية بتجربة سريعة.' : 'Invoices, returns, quotations, reservations, tax documents, and POS execution.',
    },
    purchases: {
      title: isRtl ? 'المشتريات والموردون' : 'Purchases & Suppliers',
      description: isRtl ? 'فواتير شراء، مرتجعات، مدفوعات موردين، وتحكم كامل بدورة التوريد.' : 'Purchase invoices, returns, supplier payments, and procurement control.',
    },
    inventory: {
      title: isRtl ? 'المخزون والمنتجات' : 'Inventory & Products',
      description: isRtl ? 'المستودعات، المنتجات، الأرصدة، التحويلات، الجرد، والباركود.' : 'Warehouses, products, balances, transfers, counts, valuation, and barcode flows.',
    },
    accounting: {
      title: isRtl ? 'الحسابات والخزائن' : 'Accounting & Treasury',
      description: isRtl ? 'شجرة الحسابات، المصروفات، الخزائن، البنوك، المحافظ، والشيكات.' : 'Chart of accounts, expenses, shifts, banks, wallets, cards, and cheques.',
    },
    reports: {
      title: isRtl ? 'التقارير المالية' : 'Financial Reports',
      description: isRtl ? 'قيود، ميزان مراجعة، أستاذ عام، قائمة دخل، ومركز مالي.' : 'Journals, trial balance, general ledger, income statement, and balance sheet.',
    },
    settings: {
      title: isRtl ? 'الإعدادات والحساب' : 'Settings & Account',
      description: isRtl ? 'إعدادات المستخدم، الصلاحيات، وسلوك الواجهة.' : 'User profile, preferences, permissions, and interface behavior.',
    },
  };
  return copy[key];
}

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  /** Keep Studio iframes alive so leaving/returning does not wipe loaded Turso data. */
  const [employeesCanvasMounted, setEmployeesCanvasMounted] = useState(false);
  const lastEmployeesTabRef = React.useRef('hr-job-structure');
  const [suppliersCanvasMounted, setSuppliersCanvasMounted] = useState(false);
  const lastSuppliersTabRef = React.useRef('supplier-data');
  const [purchasesCanvasMounted, setPurchasesCanvasMounted] = useState(false);
  const lastPurchasesTabRef = React.useRef('purchase-invoices');
  const [customersCanvasMounted, setCustomersCanvasMounted] = useState(false);
  const lastCustomersTabRef = React.useRef('customer-data');
  const [salesCanvasMounted, setSalesCanvasMounted] = useState(false);
  const lastSalesTabRef = React.useRef('sales-invoices');
  const [vouchersCanvasMounted, setVouchersCanvasMounted] = useState(false);
  const lastVouchersTabRef = React.useRef('disbursals');
  const [accountsCanvasMounted, setAccountsCanvasMounted] = useState(false);
  const lastAccountsTabRef = React.useRef('account-categories');
  const [productCanvasMounted, setProductCanvasMounted] = useState(false);
  const lastProductTabRef = React.useRef('product-management');
  const [priceAdjustScope, setPriceAdjustScope] = useState<PriceAdjustScope | undefined>();
  const { t, dir, isRtl } = useLanguage();
  const {
    user,
    tenant,
    branches,
    activeBranchId,
    setActiveBranchId,
    canSwitchAllBranches,
    loading,
    logout,
  } = useAuth();

  useEffect(() => {
    if (activeTab === 'product') {
      setActiveTab('product-management');
    }
  }, [activeTab]);

  useEffect(() => {
    if (isEmployeesCanvasRoute(activeTab)) {
      lastEmployeesTabRef.current = activeTab;
      setEmployeesCanvasMounted(true);
    }
    if (isSuppliersCanvasRoute(activeTab)) {
      lastSuppliersTabRef.current = activeTab;
      setSuppliersCanvasMounted(true);
    }
    if (isPurchasesCanvasRoute(activeTab)) {
      lastPurchasesTabRef.current = activeTab;
      setPurchasesCanvasMounted(true);
    }
    if (isCustomersCanvasRoute(activeTab)) {
      lastCustomersTabRef.current = activeTab;
      setCustomersCanvasMounted(true);
    }
    if (isSalesCanvasRoute(activeTab)) {
      lastSalesTabRef.current = activeTab;
      setSalesCanvasMounted(true);
    }
    if (isVouchersCanvasRoute(activeTab)) {
      lastVouchersTabRef.current = activeTab;
      setVouchersCanvasMounted(true);
    }
    if (isAccountsCanvasRoute(activeTab)) {
      lastAccountsTabRef.current = activeTab;
      setAccountsCanvasMounted(true);
    }
    if (isProductModuleRoute(activeTab)) {
      lastProductTabRef.current = activeTab;
      setProductCanvasMounted(true);
    }
  }, [activeTab]);

  useEffect(() => {
    if (!user) return;
    if (activeTab === 'profile') return;
    if (!canViewPage(user, activeTab)) {
      const fallback = firstAllowedTab(user, TAB_ORDER) ?? 'home';
      setActiveTab(fallback);
    }
  }, [user, activeTab]);

  useEffect(() => {
    const onNavigate = (e: Event) => {
      const detail = (e as CustomEvent<NavigateDetail>).detail;
      if (typeof detail === 'string') {
        setActiveTab(detail === 'create-users' ? 'employee-data' : detail);
        return;
      }
      if (detail?.tab) {
        setActiveTab(detail.tab === 'create-users' ? 'employee-data' : detail.tab);
        if (detail.priceAdjustScope) setPriceAdjustScope(detail.priceAdjustScope);
      }
    };
    window.addEventListener('app:navigate', onNavigate as EventListener);
    return () => window.removeEventListener('app:navigate', onNavigate as EventListener);
  }, []);

  const shellNavItems = useMemo<ShellNavItem[]>(() => {
    const groupedItems = [
      ...HR_NAV,
      ...ERP_NAV,
      ...ACCOUNTING_NAV,
      ...VOUCHERS_NAV,
      ...REPORTS_NAV,
      ...POS_NAV,
      ...CRM_NAV,
      ...MANAGEMENT_SECTION_NAV,
    ];

    const analytics = ANALYTICS_NAV.map((item) => ({
      id: item.id,
      tab: item.tab,
      label: t(`nav.${item.id}`),
      group: t('nav.analytics'),
    }));

    const settingsItems = SETTINGS_NAV.flatMap((group) =>
      group.items.map((item) => ({
        id: item.id,
        tab: item.tab,
        label: t(`nav.${item.id}`),
        group: t(`nav.${group.id}`),
      })),
    );

    const modules = groupedItems.flatMap((group) =>
      group.items.map((item) => ({
        id: item.id,
        tab: item.tab,
        label: t(`nav.${item.id}`),
        group: t(`nav.${group.id}`),
      })),
    );

    return [...analytics, ...settingsItems, ...modules].filter((item) => !user || canViewPage(user, item.tab));
  }, [t, user]);

  const activeNavItem = useMemo(() => {
    if (activeTab === 'profile') {
      return {
        id: 'profile',
        tab: 'profile',
        label: isRtl ? 'الملف الشخصي' : 'Profile',
        group: isRtl ? 'إعدادات الحساب' : 'Account',
      };
    }
    if (activeTab === 'settings' || activeTab === 'interface-settings' || activeTab === 'control') {
      return {
        id: 'control',
        tab: 'interface-settings',
        label: isRtl ? 'الضبط' : 'Control',
        group: isRtl ? 'الإعدادات' : 'Settings',
      };
    }
    if (
      activeTab === 'general-settings' ||
      activeTab === 'settings-users' ||
      activeTab === 'permission-groups' ||
      activeTab === 'user-permissions' ||
      activeTab === 'user-activity'
    ) {
      const item = SETTINGS_NAV[0].items.find((i) => i.tab === activeTab);
      return {
        id: item?.id ?? activeTab,
        tab: activeTab,
        label: item ? t(`nav.${item.id}`) : activeTab,
        group: isRtl ? 'الإعدادات' : 'Settings',
      };
    }
    return shellNavItems.find((item) => item.tab === activeTab) ?? {
      id: activeTab,
      tab: activeTab,
      label: t('app.name'),
      group: isRtl ? 'النظام' : 'System',
    };
  }, [activeTab, isRtl, shellNavItems, t]);

  const activeModuleKey = moduleKeyForTab(activeTab);
  const moduleContext = useMemo<ModuleContext>(() => {
    const copy = moduleCopy(activeModuleKey, isRtl);
    const relatedPages = shellNavItems
      .filter((item) => moduleKeyForTab(item.tab) === activeModuleKey)
      .slice(0, 12)
      .map((item) => ({ tab: item.tab, label: item.label }));

    return {
      key: activeModuleKey,
      title: copy.title,
      description: copy.description,
      activePageLabel: activeNavItem.label,
      relatedPages,
    };
  }, [activeModuleKey, activeNavItem.label, isRtl, shellNavItems]);

  const shellCopy = {
    notifications: isRtl ? 'مركز التنبيهات' : 'Notification center',
  };

  const branchTeams = useMemo(() => {
    if (branches.length === 0) {
      return [
        {
          id: 'default',
          name: tenant?.name ?? t('teams.downtown'),
          logo: <GalleryVerticalEndIcon className="size-4" />,
          plan: tenant?.name ?? t('teams.plan'),
        },
      ];
    }
    return branches.map((branch) => {
      const name = entityName(branch);
      return {
        id: branch.id,
        name,
        plan: tenant?.name ?? t('teams.plan'),
        imageUrl: branch.image_url,
        logo: branch.image_url ? (
          <img src={branch.image_url} alt={name} className="size-full object-cover rounded-md" />
        ) : (
          <GalleryVerticalEndIcon className="size-4" />
        ),
      };
    });
  }, [branches, t, tenant?.name]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100" role="status">
        <p className="text-slate-500">{t('auth.signingIn')}</p>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  const isProductCanvas =
    isProductModuleRoute(activeTab) && !isProductModuleNavOnly(activeTab);
  // sales/purchase/customer reports are owned by their modules (Studio parity), not reports hub stubs
  const isReportsCanvas =
    isReportsCanvasRoute(activeTab) &&
    activeTab !== 'sales-reports' &&
    activeTab !== 'purchase-reports' &&
    activeTab !== 'customer-reports';
  const isPurchasesCanvas = isPurchasesCanvasRoute(activeTab) && !isReportsCanvas;
  // Studio canvas UI (design) — org CRUD is wired to Turso API inside employees-v13.
  const isEmployeesCanvas = isEmployeesCanvasRoute(activeTab);
  const isSuppliersCanvas = isSuppliersCanvasRoute(activeTab);
  const isCustomersCanvas = isCustomersCanvasRoute(activeTab) && !isReportsCanvas;
  const isSalesCanvas = isSalesCanvasRoute(activeTab) && !isReportsCanvas;
  const isVouchersCanvas = isVouchersCanvasRoute(activeTab);
  const isAccountsCanvas = isAccountsCanvasRoute(activeTab) && !isReportsCanvas;

  if (
    (isProductCanvas || isPurchasesCanvas || isEmployeesCanvas || isSuppliersCanvas || isCustomersCanvas || isSalesCanvas || isVouchersCanvas || isAccountsCanvas || isReportsCanvas) &&
    !canViewPage(user, activeTab)
  ) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 p-6">
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-amber-900 max-w-lg">
          <p className="font-semibold">{t('app.noAccessTitle')}</p>
          <p className="text-sm mt-1">{t('app.noAccessDesc')}</p>
        </div>
      </div>
    );
  }

  /* Suppliers: same shell as product — ERP icon rail outside, canvas in inset */
  const renderContent = () => renderPageBody();

  const renderPageBody = () => {
    if (activeTab === 'profile') {
      return <ProfilePage onBack={() => setActiveTab('home')} />;
    }
    if (!canViewPage(user, activeTab)) {
      return (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-amber-900">
          <p className="font-semibold">{t('app.noAccessTitle')}</p>
          <p className="text-sm mt-1">{t('app.noAccessDesc')}</p>
        </div>
      );
    }
    switch (activeTab) {
      case 'home':
        return <DashboardHome />;
      case 'dashboard':
        return <DashboardMain />;
      case 'settings':
      case 'interface-settings':
      case 'control':
        return <InterfaceSettingsPage />;
      case 'general-settings':
        return <GeneralSettingsPage />;
      case 'settings-users':
        return <SettingsUsersPage />;
      case 'permission-groups':
        return <PermissionGroupsPage />;
      case 'user-permissions':
        return <UserPermissionsPage />;
      case 'user-activity':
        return <UserActivityPage />;
      // HR routes: Studio Canvas only (never blue ERP HR pages).
      // Hosted via keep-alive EmployeesCanvasPage when isEmployeesCanvasRoute.
      case 'create-users':
      case 'hr-job-structure':
      case 'departments':
      case 'hr-sections':
      case 'work-shifts':
      case 'job-titles':
      case 'employee-groups':
      case 'employee-data':
      case 'employee-reports':
      case 'bonuses':
      case 'deductions':
      case 'deduction-items':
      case 'allowance-items':
      case 'official-holidays':
      case 'leaves':
      case 'leave-types':
      case 'attendance':
      case 'attendance-import':
      case 'employee-commissions':
      case 'payroll':
      case 'payment-auth-types':
      case 'payroll-payments':
        return null;
      case 'shipping-companies':
      case 'purchase-invoices':
      case 'purchase-returns':
      case 'purchase-return-invoices':
      case 'purchase-orders':
      case 'purchase-alerts':
      case 'reorder-alerts':
      case 'purchase-reports':
        // Hosted via keep-alive PurchasesCanvasPage
        return null;
      case 'scan-orders':
        return <OrdersHubPage />;
      case 'sales-invoices':
        return <SalesInvoicesPage />;
      case 'sales-returns':
        return <SalesReturnsPage />;
      case 'tax-invoices':
        return <TaxInvoicesPage />;
      case 'sales-quotations':
        return <SalesQuotationsPage />;
      case 'customer-reservations':
        return <CustomerReservationsPage />;
      case 'seller-performance':
        return <SellerPerformancePage />;
      case 'pos':
        return <PosIntegratedPage onClose={() => setActiveTab('home')} />;
      case 'pos-barcode':
        return <PosBarcodePage onClose={() => setActiveTab('home')} />;
      case 'warehouses':
        return <WarehousesPage />;
      case 'seasons':
        return <SeasonsPage />;
      case 'product-sections':
        return <ProductSectionsPage />;
      case 'brands':
        return <BrandsPage />;
      case 'classifications':
        return <ClassificationsPage />;
      case 'sizes':
        return <SizesPage />;
      case 'colors':
        return <ColorsPage />;
      case 'products':
        return <ProductsPage />;
      case 'composite-products':
        return <CompositeProductsPage />;
      case 'price-adjustments':
        return <PriceAdjustmentsPage initialScope={priceAdjustScope} />;
      case 'barcode-print':
        return <BarcodePrintPage />;
      case 'stock-transfers':
        return <StockPermitsHubPage permitKind="transfer" />;
      case 'stock-disbursements':
        return <StockPermitsHubPage permitKind="disbursement" />;
      case 'stock-additions':
        return <StockPermitsHubPage permitKind="addition" />;
      case 'stock-scrap':
        return <StockPermitsHubPage permitKind="scrap" />;
      case 'stock-count':
        return <StockCountPage />;
      case 'stock-balances':
        return <StockBalancesPage />;
      case 'stock-valuation':
        return <StockValuationPage />;
      case 'general-item-movement':
        return <GeneralItemMovementReportPage />;
      case 'supplier-inventories':
        return <SupplierGroupInventoryPage />;
      case 'supplier-accounts':
        return <SupplierAccountsPage />;
      case 'supplier-payments':
        return <SupplierPaymentsPage />;
      case 'supplier-discounts':
        return <OkazionNoticeHubPage />;
      case 'store-discounts':
        return <StoreOfferHubPage />;
      case 'supplier-types':
        return <SupplierTypesPage />;
      case 'supplier-groups':
        return <SupplierGroupsPage />;
      case 'customer-dashboard':
        return <CustomerCrmDashboardPage />;
      case 'customer-types':
        return <CustomerTypesPage />;
      case 'customer-groups':
        return <CustomerGroupsPage />;
      case 'customers':
        return <CustomersPage />;
      case 'customer-arrears':
        return <CustomerArrearsPage />;
      case 'customer-accounts':
        return <CustomerAccountStatementPage />;
      case 'customer-installments':
        return <InstallmentsHubPage />;
      case 'installment-collection':
        return <InstallmentCollectionPage />;
      case 'installment-follow-up':
        return <InstallmentFollowUpPage />;
      case 'customer-consignment':
        return <ConsignmentHubPage />;
      case 'customer-stock-count':
        return <CustomerStockCountPage />;
      case 'suppliers':
      case 'supplier-data':
        return <SuppliersPage />;
      case 'supplier-weekly-reports':
        return <SupplierWeeklyReportsPage />;
      case 'general-expenses':
      case 'expense-types':
      case 'expense-vouchers': {
        const expensesView = activeTab === 'expense-types' ? 'items' : 'records';
        return (
          <ExpensesHub activeTab="general-expenses">
            <GeneralExpensesPage initialView={expensesView} />
          </ExpensesHub>
        );
      }
      case 'payroll-advances':
        return (
          <ExpensesHub activeTab="payroll-advances">
            <PayrollAdvancesPage />
          </ExpensesHub>
        );
      case 'voucher-salary':
        return (
          <ExpensesHub activeTab="payroll-advances">
            <PayrollAdvancesPage />
          </ExpensesHub>
        );
      case 'voucher-supplier-payments':
        return <SupplierPaymentsPage />;
      case 'voucher-cheques':
        return (
          <ExpensesHub activeTab="payment-cheques">
            <PaymentChequesTrackingPage />
          </ExpensesHub>
        );
      case 'voucher-expenses':
        return (
          <ExpensesHub activeTab="general-expenses">
            <GeneralExpensesPage initialView="records" />
          </ExpensesHub>
        );
      case 'owner-withdrawals':
        return <CashVoucherPage kind="owner_withdrawal" />;
      case 'owner-deposits':
        return <CashVoucherPage kind="owner_deposit" />;
      case 'bank-deposits':
        return <CashVoucherPage kind="bank_deposit" />;
      case 'voucher-installments':
        return <CustomerCollectionPage kind="individual" />;
      case 'customer-payments':
        return <CustomerCollectionPage kind="establishment" />;
      case 'payment-cheques':
        return (
          <ExpensesHub activeTab="payment-cheques">
            <PaymentChequesTrackingPage />
          </ExpensesHub>
        );
      case 'cash-shifts':
        return (
          <ExpensesHub activeTab="cash-shifts">
            <CashShiftsPage />
          </ExpensesHub>
        );
      case 'shift-handovers':
        return (
          <ExpensesHub activeTab="shift-handovers">
            <ShiftHandoversPage />
          </ExpensesHub>
        );
      case 'treasury-movements':
        return (
          <ExpensesHub activeTab="treasury-movements">
            <TreasuryMovementsPage />
          </ExpensesHub>
        );
      case 'pending-shifts':
        return (
          <ExpensesHub activeTab="pending-shifts">
            <PendingShiftsPage />
          </ExpensesHub>
        );
      case 'enterprise-cash-balances':
        return (
          <ExpensesHub activeTab="enterprise-cash-balances">
            <EnterpriseCashBalancesPage />
          </ExpensesHub>
        );
      case 'banks':
        return <BanksPage />;
      case 'bank-accounts':
        return <BankAccountsPage />;
      case 'cheques':
        return <ChequesPage />;
      case 'card-transactions':
        return <CardTransactionsPage />;
      case 'e-wallets':
        return <EWalletsPage />;
      case 'banking-statements':
        return <BankingStatementsPage />;
      case 'payment-methods-dashboard':
        return <PaymentMethodsDashboardPage />;
      case 'chart-of-accounts':
        return <ChartOfAccountsPage />;
      case 'currencies':
        return <CurrenciesPage />;
      case 'asset-depreciation':
        return <AssetDepreciationPage />;
      case 'journal-entries':
        return <JournalEntriesPage />;
      case 'trial-balance':
        return <TrialBalancePage />;
      case 'balance-sheet':
        return <BalanceSheetPage />;
      case 'income-statement':
        return <IncomeStatementPage />;
      case 'general-ledger':
        return <GeneralLedgerPage />;
      default:
        return <DashboardHome />;
    }
  };

  const headerToggle = (
    <div className="app-topbar-start">
      <SidebarTrigger className="app-icon-button app-split-trigger" title="Toggle Sidebar" />
    </div>
  );

  const headerSpacer = (
    <div className="app-topbar-spacer" aria-hidden style={{ flex: '1 1 auto', minWidth: 12 }} />
  );

  const headerActions = (
    <div
      className="app-topbar-actions"
      role="toolbar"
      aria-label={isRtl ? 'أدوات الهيدر' : 'Header tools'}
      style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 8 }}
    >
      {/* Reversed pack: Fullscreen · تثبيت · EN · Bell · Branch */}
      <FullscreenToggle className="app-icon-button app-fullscreen-trigger" />
      <HeaderInstallPin />
      <LanguageSwitcher variant="header" />
      <HeaderNotificationCenter onNavigate={setActiveTab} />
      <TeamSwitcher
        variant="header"
        teams={branchTeams}
        activeTeamId={activeBranchId}
        onTeamChange={(id) => setActiveBranchId(id)}
        showAllBranches={canSwitchAllBranches}
        onAllBranches={() => setActiveBranchId(null)}
      />
    </div>
  );

  const appHeader = (
    <header className="app-shell-header">
      {/* Fixed: sidebar toggle LEFT (شمال), tools RIGHT — Arabic + English */}
      <div
        className="app-topbar-primary"
        style={{
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'flex-start',
          width: '100%',
          gap: 8,
        }}
      >
        {headerToggle}
        {headerSpacer}
        {headerActions}
      </div>
    </header>
  );

  const isAnyStudioCanvas =
    isProductCanvas ||
    isPurchasesCanvas ||
    isEmployeesCanvas ||
    isSuppliersCanvas ||
    isCustomersCanvas ||
    isSalesCanvas ||
    isVouchersCanvas ||
    isAccountsCanvas ||
    isReportsCanvas;

  const mainContent = (
    <SidebarInset
      data-product-canvas={isProductCanvas ? 'true' : undefined}
      data-purchases-canvas={isPurchasesCanvas ? 'true' : undefined}
      data-employees-canvas={isEmployeesCanvas ? 'true' : undefined}
      data-suppliers-canvas={isSuppliersCanvas ? 'true' : undefined}
      data-customers-canvas={isCustomersCanvas ? 'true' : undefined}
      data-sales-canvas={isSalesCanvas ? 'true' : undefined}
      data-vouchers-canvas={isVouchersCanvas ? 'true' : undefined}
      data-accounts-canvas={isAccountsCanvas ? 'true' : undefined}
      data-reports-canvas={isReportsCanvas ? 'true' : undefined}
      className={
        isAnyStudioCanvas
          ? 'music1-canvas-inset flex h-dvh min-h-dvh min-w-0 flex-1 flex-col overflow-hidden p-0'
          : 'flex min-h-svh flex-col overflow-hidden'
      }
    >
      {/* Sticky ERP header on every tenant page (including Studio canvases) */}
      <div className="app-sticky-shell sticky top-0 z-[70] shrink-0">
        {appHeader}
        <SubscriptionBanner subscription={tenant?.subscription} sticky />
      </div>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {employeesCanvasMounted ? (
          <div
            className={
              isEmployeesCanvas
                ? 'flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden'
                : 'hidden'
            }
            aria-hidden={!isEmployeesCanvas}
          >
            <EmployeesCanvasPage
              activeTab={isEmployeesCanvas ? activeTab : lastEmployeesTabRef.current}
              onNavigate={setActiveTab}
            />
          </div>
        ) : null}
        {suppliersCanvasMounted ? (
          <div
            className={
              isSuppliersCanvas
                ? 'flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden'
                : 'hidden'
            }
            aria-hidden={!isSuppliersCanvas}
          >
            <SuppliersCanvasPage
              activeTab={isSuppliersCanvas ? activeTab : lastSuppliersTabRef.current}
              onNavigate={setActiveTab}
            />
          </div>
        ) : null}
        {purchasesCanvasMounted ? (
          <div
            className={
              isPurchasesCanvas
                ? 'flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden'
                : 'hidden'
            }
            aria-hidden={!isPurchasesCanvas}
          >
            <PurchasesCanvasPage
              activeTab={isPurchasesCanvas ? activeTab : lastPurchasesTabRef.current}
              onNavigate={setActiveTab}
            />
          </div>
        ) : null}
        {customersCanvasMounted ? (
          <div
            className={
              isCustomersCanvas
                ? 'flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden'
                : 'hidden'
            }
            style={isCustomersCanvas ? undefined : { display: 'none' }}
            aria-hidden={!isCustomersCanvas}
          >
            <CustomersCanvasPage
              activeTab={isCustomersCanvas ? activeTab : lastCustomersTabRef.current}
              onNavigate={setActiveTab}
            />
          </div>
        ) : null}
        {salesCanvasMounted ? (
          <div
            className={
              isSalesCanvas
                ? 'flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden'
                : 'hidden'
            }
            aria-hidden={!isSalesCanvas}
          >
            <SalesCanvasPage
              activeTab={isSalesCanvas ? activeTab : lastSalesTabRef.current}
              onNavigate={setActiveTab}
            />
          </div>
        ) : null}
        {vouchersCanvasMounted ? (
          <div
            className={
              isVouchersCanvas
                ? 'flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden'
                : 'hidden'
            }
            style={isVouchersCanvas ? undefined : { display: 'none' }}
            aria-hidden={!isVouchersCanvas}
          >
            <VouchersCanvasPage
              activeTab={isVouchersCanvas ? activeTab : lastVouchersTabRef.current}
              onNavigate={setActiveTab}
            />
          </div>
        ) : null}
        {accountsCanvasMounted ? (
          <div
            className={
              isAccountsCanvas
                ? 'flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden'
                : 'hidden'
            }
            aria-hidden={!isAccountsCanvas}
          >
            <AccountsCanvasPage
              activeTab={isAccountsCanvas ? activeTab : lastAccountsTabRef.current}
              onNavigate={setActiveTab}
            />
          </div>
        ) : null}
        {productCanvasMounted ? (
          <div
            className={
              isProductCanvas
                ? 'flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden'
                : 'hidden'
            }
            aria-hidden={!isProductCanvas}
          >
            <Music1ProductCanvas
              activeTab={isProductCanvas ? activeTab : lastProductTabRef.current}
              onNavigate={setActiveTab}
            />
          </div>
        ) : null}
        {isEmployeesCanvas ||
        isSuppliersCanvas ||
        isPurchasesCanvas ||
        isCustomersCanvas ||
        isSalesCanvas ||
        isVouchersCanvas ||
        isAccountsCanvas ||
        isProductCanvas ? null : isReportsCanvas ? (
          <ReportsCanvasPage activeTab={activeTab} onNavigate={setActiveTab} />
        ) : (
          <TenantAppLayout
            chromeOutside
            pageKey={activeTab}
            moduleContext={moduleContext}
          >
            {renderContent()}
          </TenantAppLayout>
        )}
      </div>
    </SidebarInset>
  );

  return (
    <SidebarProvider dir={dir} defaultOpen className="min-h-svh">
      {isRtl ? (
        <>
          {mainContent}
          <AppSidebar
            activeTab={activeTab}
            onTabChange={setActiveTab}
            side="right"
            user={{
              name: user.username || user.full_name,
              email: tenant?.name ?? user.username,
              avatar: user.avatar_url ?? '',
            }}
            onLogout={logout}
            onProfile={() => setActiveTab('profile')}
          />
        </>
      ) : (
        <>
          <AppSidebar
            activeTab={activeTab}
            onTabChange={setActiveTab}
            side="left"
            user={{
              name: user.username || user.full_name,
              email: tenant?.name ?? user.username,
              avatar: user.avatar_url ?? '',
            }}
            onLogout={logout}
            onProfile={() => setActiveTab('profile')}
          />
          {mainContent}
        </>
      )}
    </SidebarProvider>
  );
}
