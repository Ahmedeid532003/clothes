"use client"

import * as React from "react"

import {
  NavMain } from "@/components/nav-main"
import { NavUser } from "@/components/nav-user"
import { NavAnalytics } from "@/components/nav-analytics"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
  useSidebar,
  } from "@/components/ui/sidebar"
import { useLanguage } from "@/lib/i18n/LanguageContext"
import { useAuth } from "@/lib/auth/AuthContext"
import { canViewPage } from "@/lib/permissions/access"
import {
  ACCOUNTING_NAV,
  ANALYTICS_NAV,
  CRM_NAV,
  ERP_NAV,
  HR_NAV,
  MANAGEMENT_SECTION_NAV,
  REPORTS_NAV,
  SETTINGS_NAV,
  SETTINGS_TABS,
  VOUCHERS_NAV,
  } from "@/lib/navigation"
import { isProductModuleRoute } from "@/components/product/productModuleNav"
import { isPurchasesCanvasRoute } from "@/components/purchases/purchasesCanvasNav"
import { isEmployeesCanvasRoute } from "@/components/hr/employeesCanvasNav"
import { isSuppliersCanvasRoute } from "@/components/suppliers/suppliersCanvasNav"
import { isCustomersCanvasRoute } from "@/components/customers/customersCanvasNav"
import { isSalesCanvasRoute } from "@/components/sales/salesCanvasNav"
import { isVouchersCanvasRoute } from "@/components/vouchers/vouchersCanvasNav"
import { isAccountsCanvasRoute } from "@/components/accounts/accountsCanvasNav"
import { isReportsCanvasRoute } from "@/components/reports/reportsCanvasNav"
import { tenantHasCrm,
  tenantHasModule } from "@/lib/modules"
import {
  Settings,
  UsersIcon,
  Building2Icon,
  LayersIcon,
  BriefcaseIcon,
  UsersRoundIcon,
  UserSquareIcon,
  UserPlusIcon,
  UserCircleIcon,
  TagsIcon,
  TagsIcon as CustomerTagsIcon,
  GiftIcon,
  AwardIcon,
  TrendingDownIcon,
  MinusCircleIcon,
  CalendarOffIcon,
  TrendingUpIcon,
  PlusCircleIcon,
  ClockIcon,
  BanknoteIcon,
  TruckIcon,
  DatabaseIcon,
  WarehouseIcon,
  PackageIcon,
  FileTextIcon,
  Undo2Icon,
  ClipboardListIcon,
  BadgePercentIcon,
  LandmarkIcon,
  WalletIcon,
  ShoppingBagIcon,
  ShoppingCart,
  StoreIcon,
  LayoutGrid,
  LayoutDashboardIcon,
  House,
  ChartColumn,
  BarChart3Icon,
  ClipboardCheckIcon,
  BoxesIcon,
  PrinterIcon,
  ArrowLeftRight,
  ShieldAlert,
  GitBranch,
  Coins,
  Building2,
  BookOpen,
  Scale,
  PieChart,
  TrendingUp,
  BookMarked,
  ArrowUpFromLine,
  ArrowDownToLine,
  CreditCard,
  Smartphone,
  FileSpreadsheet,
  ScanBarcode,
  Sparkles,
  Shirt,
  Receipt,
  Shield,
  ShieldCheck,
  Activity,
  UsersRound,
  BadgePercentIcon as PriceTagIcon,
} from "lucide-react"

const SUB_ICONS: Record<string, React.ReactNode> = {
  control: <Settings className="h-4 w-4 shrink-0" />,
  generalSettings: <Settings className="h-4 w-4 shrink-0" />,
  settingsUsers: <UsersRound className="h-4 w-4 shrink-0" />,
  permissionGroups: <Shield className="h-4 w-4 shrink-0" />,
  userPermissions: <ShieldCheck className="h-4 w-4 shrink-0" />,
  userActivity: <Activity className="h-4 w-4 shrink-0" />,
  hrJobStructure: <GitBranch className="h-4 w-4 shrink-0" />,
  createUsers: <UserPlusIcon className="h-4 w-4 shrink-0" />,
  departments: <Building2Icon className="h-4 w-4 shrink-0" />,
  sections: <LayersIcon className="h-4 w-4 shrink-0" />,
  jobTitles: <BriefcaseIcon className="h-4 w-4 shrink-0" />,
  employeeGroups: <UsersRoundIcon className="h-4 w-4 shrink-0" />,
  employeeData: <UserSquareIcon className="h-4 w-4 shrink-0" />,
  employeeReports: <FileTextIcon className="h-4 w-4 shrink-0" />,
  bonusItems: <GiftIcon className="h-4 w-4 shrink-0" />,
  bonuses: <AwardIcon className="h-4 w-4 shrink-0" />,
  deductionItems: <TrendingDownIcon className="h-4 w-4 shrink-0" />,
  deductions: <MinusCircleIcon className="h-4 w-4 shrink-0" />,
  leaves: <CalendarOffIcon className="h-4 w-4 shrink-0" />,
  leaveTypes: <CalendarOffIcon className="h-4 w-4 shrink-0" />,
  officialHolidays: <CalendarOffIcon className="h-4 w-4 shrink-0" />,
  allowanceItems: <TrendingUpIcon className="h-4 w-4 shrink-0" />,
  allowances: <PlusCircleIcon className="h-4 w-4 shrink-0" />,
  attendance: <ClipboardListIcon className="h-4 w-4 shrink-0" />,
  attendanceImport: <ClockIcon className="h-4 w-4 shrink-0" />,
  employeeCommissions: <AwardIcon className="h-4 w-4 shrink-0" />,
  payroll: <BanknoteIcon className="h-4 w-4 shrink-0" />,
  paymentAuthTypes: <BanknoteIcon className="h-4 w-4 shrink-0" />,
  payrollPayments: <BanknoteIcon className="h-4 w-4 shrink-0" />,
  supplierPayments: <BanknoteIcon className="h-4 w-4 shrink-0" />,
  supplierGroups: <UsersIcon className="h-4 w-4 shrink-0" />,
  supplierTypes: <TagsIcon className="h-4 w-4 shrink-0" />,
  supplierCategories: <TagsIcon className="h-4 w-4 shrink-0" />,
  saleDiscountNote: <BadgePercentIcon className="h-4 w-4 shrink-0" />,
  supplierDiscountNote: <BadgePercentIcon className="h-4 w-4 shrink-0" />,
  supplierReports: <BarChart3Icon className="h-4 w-4 shrink-0" />,
  supplierInventories: <ClipboardListIcon className="h-4 w-4 shrink-0" />,
  generalItemMovement: <BarChart3Icon className="h-4 w-4 shrink-0" />,
  supplierWeeklyReports: <FileTextIcon className="h-4 w-4 shrink-0" />,
  supplierAccounts: <LandmarkIcon className="h-4 w-4 shrink-0" />,
  supplierDiscounts: <BadgePercentIcon className="h-4 w-4 shrink-0" />,
  storeDiscounts: <PriceTagIcon className="h-4 w-4 shrink-0" />,
  supplierData: <DatabaseIcon className="h-4 w-4 shrink-0" />,
  saleDiscounts: <BadgePercentIcon className="h-4 w-4 shrink-0" />,
  scanOrders: <ScanBarcode className="h-4 w-4 shrink-0" />,
  salesOrders: <ClipboardListIcon className="h-4 w-4 shrink-0" />,
  salesOrderFast: <ScanBarcode className="h-4 w-4 shrink-0" />,
  newSalesInvoiceCustom: <FileTextIcon className="h-4 w-4 shrink-0" />,
  salesInvoices: <FileTextIcon className="h-4 w-4 shrink-0" />,
  salesReturns: <Undo2Icon className="h-4 w-4 shrink-0" />,
  salesQuotations: <FileTextIcon className="h-4 w-4 shrink-0" />,
  salesReservations: <ClipboardListIcon className="h-4 w-4 shrink-0" />,
  salesPos: <StoreIcon className="h-4 w-4 shrink-0" />,
  salesTaxInvoices: <BadgePercentIcon className="h-4 w-4 shrink-0" />,
  reportsHub: <ChartColumn className="h-4 w-4 shrink-0" />,
  salesReports: <BarChart3Icon className="h-4 w-4 shrink-0" />,
  taxInvoices: <BadgePercentIcon className="h-4 w-4 shrink-0" />,
  customerReservations: <ClipboardListIcon className="h-4 w-4 shrink-0" />,
  sellerPerformance: <BarChart3Icon className="h-4 w-4 shrink-0" />,
  purchasesWorkspace: <TruckIcon className="h-4 w-4 shrink-0" />,
  purchaseInvoices: <FileTextIcon className="h-4 w-4 shrink-0" />,
  purchaseReturns: <Undo2Icon className="h-4 w-4 shrink-0" />,
  purchaseAlerts: <ShieldAlert className="h-4 w-4 shrink-0" />,
  purchaseOrders: <ClipboardListIcon className="h-4 w-4 shrink-0" />,
  shippingCompanies: <TruckIcon className="h-4 w-4 shrink-0" />,
  purchaseReports: <BarChart3Icon className="h-4 w-4 shrink-0" />,
  purchaseReturnInvoices: <Undo2Icon className="h-4 w-4 shrink-0" />,
  warehouses: <WarehouseIcon className="h-4 w-4 shrink-0" />,
  seasons: <TagsIcon className="h-4 w-4 shrink-0" />,
  productSections: <LayersIcon className="h-4 w-4 shrink-0" />,
  brands: <TagsIcon className="h-4 w-4 shrink-0" />,
  classifications: <LayersIcon className="h-4 w-4 shrink-0" />,
  sizes: <TagsIcon className="h-4 w-4 shrink-0" />,
  colors: <TagsIcon className="h-4 w-4 shrink-0" />,
  products: <PackageIcon className="h-4 w-4 shrink-0" />,
  stockBalances: <DatabaseIcon className="h-4 w-4 shrink-0" />,
  stockTransfers: <Undo2Icon className="h-4 w-4 shrink-0" />,
  stockDisbursements: <ArrowUpFromLine className="h-4 w-4 shrink-0" />,
  stockAdditions: <ArrowDownToLine className="h-4 w-4 shrink-0" />,
  stockScrap: <MinusCircleIcon className="h-4 w-4 shrink-0" />,
  stockValuation: <BarChart3Icon className="h-4 w-4 shrink-0" />,
  stockCount: <ClipboardCheckIcon className="h-4 w-4 shrink-0" />,
  compositeProducts: <BoxesIcon className="h-4 w-4 shrink-0" />,
  mgmtDashboard: <LayoutDashboardIcon className="h-4 w-4 shrink-0" />,
  mgmtSetup: <TagsIcon className="h-4 w-4 shrink-0" />,
  mgmtCatalog: <PackageIcon className="h-4 w-4 shrink-0" />,
  mgmtInventory: <WarehouseIcon className="h-4 w-4 shrink-0" />,
  mgmtPermits: <ArrowLeftRight className="h-4 w-4 shrink-0" />,
  mgmtAudit: <ClipboardCheckIcon className="h-4 w-4 shrink-0" />,
  mgmtStyleBuilder: <Sparkles className="h-4 w-4 shrink-0" />,
  pmCategories: <LayersIcon className="h-4 w-4 shrink-0" />,
  pmProducts: <PackageIcon className="h-4 w-4 shrink-0" />,
  pmComposite: <BoxesIcon className="h-4 w-4 shrink-0" />,
  pmBundled: <Shirt className="h-4 w-4 shrink-0" />,
  pmTransfer: <ArrowLeftRight className="h-4 w-4 shrink-0" />,
  pmIssue: <ArrowUpFromLine className="h-4 w-4 shrink-0" />,
  pmAddition: <ArrowDownToLine className="h-4 w-4 shrink-0" />,
  pmDestruction: <MinusCircleIcon className="h-4 w-4 shrink-0" />,
  pmPriceMod: <PriceTagIcon className="h-4 w-4 shrink-0" />,
  pmOffers: <BadgePercentIcon className="h-4 w-4 shrink-0" />,
  pmInventoryCheck: <ClipboardCheckIcon className="h-4 w-4 shrink-0" />,
  pmBarcode: <PrinterIcon className="h-4 w-4 shrink-0" />,
  pmReports: <BarChart3Icon className="h-4 w-4 shrink-0" />,
  priceAdjustments: <PriceTagIcon className="h-4 w-4 shrink-0" />,
  barcodePrint: <PrinterIcon className="h-4 w-4 shrink-0" />,
  suppliers: <TruckIcon className="h-4 w-4 shrink-0" />,
  posScreen: <StoreIcon className="h-4 w-4 shrink-0" />,
  posBarcode: <ScanBarcode className="h-4 w-4 shrink-0" />,
  generalExpenses: <FileTextIcon className="h-4 w-4 shrink-0" />,
  payrollAdvances: <WalletIcon className="h-4 w-4 shrink-0" />,
  paymentCheques: <FileTextIcon className="h-4 w-4 shrink-0" />,
  cashShifts: <ClockIcon className="h-4 w-4 shrink-0" />,
  shiftHandovers: <ArrowLeftRight className="h-4 w-4 shrink-0" />,
  treasuryMovements: <BanknoteIcon className="h-4 w-4 shrink-0" />,
  pendingShifts: <ShieldAlert className="h-4 w-4 shrink-0" />,
  enterpriseCashBalances: <Coins className="h-4 w-4 shrink-0" />,
  banks: <LandmarkIcon className="h-4 w-4 shrink-0" />,
  bankAccounts: <LandmarkIcon className="h-4 w-4 shrink-0" />,
  cheques: <FileTextIcon className="h-4 w-4 shrink-0" />,
  cardTransactions: <CreditCard className="h-4 w-4 shrink-0" />,
  eWallets: <Smartphone className="h-4 w-4 shrink-0" />,
  bankingStatements: <FileSpreadsheet className="h-4 w-4 shrink-0" />,
  paymentMethodsDashboard: <CreditCard className="h-4 w-4 shrink-0" />,
  accountCategories: <TagsIcon className="h-4 w-4 shrink-0" />,
  bankAccountsCategory: <LandmarkIcon className="h-4 w-4 shrink-0" />,
  visaMachinesCategory: <CreditCard className="h-4 w-4 shrink-0" />,
  salesPaymentMethods: <Smartphone className="h-4 w-4 shrink-0" />,
  expenseTypesCategory: <TagsIcon className="h-4 w-4 shrink-0" />,
  accountExpenses: <BanknoteIcon className="h-4 w-4 shrink-0" />,
  chartOfAccounts: <GitBranch className="h-4 w-4 shrink-0" />,
  currencies: <Coins className="h-4 w-4 shrink-0" />,
  assetDepreciation: <Building2 className="h-4 w-4 shrink-0" />,
  journalEntries: <BookOpen className="h-4 w-4 shrink-0" />,
  trialBalance: <Scale className="h-4 w-4 shrink-0" />,
  balanceSheet: <PieChart className="h-4 w-4 shrink-0" />,
  incomeStatement: <TrendingUp className="h-4 w-4 shrink-0" />,
  generalLedger: <BookMarked className="h-4 w-4 shrink-0" />,
  accountChequeDisbursements: <FileTextIcon className="h-4 w-4 shrink-0" />,
  shiftManagement: <ClockIcon className="h-4 w-4 shrink-0" />,
  accountReports: <FileSpreadsheet className="h-4 w-4 shrink-0" />,
  customerCategories: <CustomerTagsIcon className="h-4 w-4 shrink-0" />,
  customerDataIndividual: <UserCircleIcon className="h-4 w-4 shrink-0" />,
  customerPaymentSystems: <BanknoteIcon className="h-4 w-4 shrink-0" />,
  customerInstallments: <BanknoteIcon className="h-4 w-4 shrink-0" />,
  customerDataCorporate: <Building2Icon className="h-4 w-4 shrink-0" />,
  customerPayments: <Building2Icon className="h-4 w-4 shrink-0" />,
  customerInventory: <ClipboardListIcon className="h-4 w-4 shrink-0" />,
  customerReports: <FileSpreadsheet className="h-4 w-4 shrink-0" />,
  customerDashboard: <LayoutDashboardIcon className="h-4 w-4 shrink-0" />,
  customerTypes: <CustomerTagsIcon className="h-4 w-4 shrink-0" />,
  customerGroups: <UsersIcon className="h-4 w-4 shrink-0" />,
  customersList: <UserCircleIcon className="h-4 w-4 shrink-0" />,
  customerAccounts: <FileSpreadsheet className="h-4 w-4 shrink-0" />,
  customerArrears: <ShieldAlert className="h-4 w-4 shrink-0" />,
  installmentCollection: <BanknoteIcon className="h-4 w-4 shrink-0" />,
  installmentFollowUp: <ClipboardCheckIcon className="h-4 w-4 shrink-0" />,
  customerConsignment: <PackageIcon className="h-4 w-4 shrink-0" />,
  customerStockCount: <ClipboardListIcon className="h-4 w-4 shrink-0" />,
  hrSections: <LayersIcon className="h-4 w-4 shrink-0" />,
  workShifts: <ClockIcon className="h-4 w-4 shrink-0" />,
  disbursals: <WalletIcon className="h-4 w-4 shrink-0" />,
  voucherSalary: <WalletIcon className="h-4 w-4 shrink-0" />,
  voucherSupplierPayments: <TruckIcon className="h-4 w-4 shrink-0" />,
  chequeDisbursements: <FileTextIcon className="h-4 w-4 shrink-0" />,
  voucherCheques: <FileTextIcon className="h-4 w-4 shrink-0" />,
  voucherExpenses: <BanknoteIcon className="h-4 w-4 shrink-0" />,
  ownerWithdrawals: <ArrowUpFromLine className="h-4 w-4 shrink-0" />,
  ownerDeposits: <ArrowDownToLine className="h-4 w-4 shrink-0" />,
  bankDeposits: <LandmarkIcon className="h-4 w-4 shrink-0" />,
  voucherPaymentSystems: <BanknoteIcon className="h-4 w-4 shrink-0" />,
  voucherInstallments: <UserCircleIcon className="h-4 w-4 shrink-0" />,
  voucherCustomerPayments: <Building2Icon className="h-4 w-4 shrink-0" />,
}

/** Sidebar group icons for Kipu shell navigation (lucide). */
const GROUP_ICONS: Record<string, React.ReactNode> = {
  employees: <UsersIcon />,
  sales: <ShoppingCart />,
  suppliers: <Building2 />,
  purchases: <FileTextIcon />,
  purchaseSuppliers: <Building2 />,
  productManagement: <PackageIcon />,
  pmProductsGroup: <PackageIcon />,
  management: <PackageIcon />,
  pos: <StoreIcon />,
  expenses: <WalletIcon />,
  banking: <LandmarkIcon />,
  accounting: <WalletIcon />,
  accountingCore: <WalletIcon />,
  financialReports: <FileTextIcon />,
  customers: <UserPlusIcon />,
  vouchers: <Receipt />,
  reports: <ChartColumn />,
  settings: <Settings />,
}

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  activeTab?: string
  onTabChange?: (tab: string) => void
  user?: { name: string; email: string; avatar?: string }
  onLogout?: () => void
  onProfile?: () => void
}

export function AppSidebar({ activeTab, onTabChange, side, user: userProp, onLogout, onProfile, ...props }: AppSidebarProps) {
  const { t, dir, isRtl } = useLanguage()
  const { tenant, user: authUser } = useAuth()
  const { isMobile, setOpenMobile } = useSidebar()
  const [openSection, setOpenSection] = React.useState<string | null>(null)

  const handleTabChange = React.useCallback(
    (tab: string) => {
      onTabChange?.(tab)
      if (isMobile) setOpenMobile(false)
    },
    [onTabChange, isMobile, setOpenMobile],
  )

  React.useEffect(() => {
    if (activeTab && isProductModuleRoute(activeTab)) {
      setOpenSection('pmProductsGroup')
    } else if (activeTab && isSuppliersCanvasRoute(activeTab)) {
      setOpenSection('suppliers')
    } else if (activeTab && isPurchasesCanvasRoute(activeTab)) {
      setOpenSection('purchases')
    } else if (activeTab && isEmployeesCanvasRoute(activeTab)) {
      setOpenSection('employees')
    } else if (activeTab && isCustomersCanvasRoute(activeTab)) {
      setOpenSection('customers')
    } else if (activeTab && isSalesCanvasRoute(activeTab)) {
      setOpenSection('sales')
    } else if (activeTab && isVouchersCanvasRoute(activeTab)) {
      setOpenSection('vouchers')
    } else if (activeTab && isAccountsCanvasRoute(activeTab)) {
      setOpenSection('accounting')
    } else if (activeTab && isReportsCanvasRoute(activeTab)) {
      setOpenSection('reports')
    } else if (
      activeTab &&
      REPORTS_NAV[0].items.some((sub) => sub.tab === activeTab)
    ) {
      setOpenSection('reports')
    } else if (
      activeTab === 'settings' ||
      activeTab === 'interface-settings' ||
      activeTab === 'control' ||
      (activeTab && SETTINGS_TABS.includes(activeTab))
    ) {
      setOpenSection('settings')
    }
  }, [activeTab])

  const sidebarSide = side ?? (isRtl ? 'right' : 'left')

  const user = {
    name: userProp?.name ?? authUser?.username ?? authUser?.full_name ?? "User",
    email: userProp?.email ?? tenant?.name ?? authUser?.username ?? "",
    avatar: userProp?.avatar ?? authUser?.avatar_url ?? "",
  }

  const analytics = ANALYTICS_NAV
    .filter((item) => item.id === 'dashboard' || item.id === 'home' || canViewPage(authUser, item.tab))
    .map((item) => ({
      id: item.id,
      name: t(`nav.${item.id}`),
      tab: item.tab,
      icon: item.id === 'dashboard' ? <LayoutGrid /> : <House />,
      isActive: item.tab === activeTab,
    }))

  const buildNavItems = (groups: typeof HR_NAV) =>
    groups
      .map((group) => ({
        id: group.id,
        title: t(`nav.${group.id}`),
        icon: GROUP_ICONS[group.id],
        isActive:
          group.items.some((sub) => sub.tab === activeTab) ||
          (group.id === 'settings' &&
            (activeTab === 'settings' ||
              activeTab === 'interface-settings' ||
              activeTab === 'control' ||
              (!!activeTab && SETTINGS_TABS.includes(activeTab)))) ||
          (group.id === 'pmProductsGroup' && !!activeTab && isProductModuleRoute(activeTab)),
        items: group.items
          .filter((sub) => sub.sectionHeader || canViewPage(authUser, sub.tab))
          .map((sub) => ({
            id: sub.id,
            title: t(`nav.${sub.id}`),
            tab: sub.tab,
            icon: SUB_ICONS[sub.id],
            isActive:
              !sub.sectionHeader &&
              (sub.tab === activeTab ||
                (sub.id === 'control' &&
                  (activeTab === 'settings' ||
                    activeTab === 'interface-settings' ||
                    activeTab === 'control'))),
            sectionHeader: !!sub.sectionHeader,
          })),
      }))
      .filter((g) => g.items.some((sub) => !sub.sectionHeader))

  const employeesNav = tenantHasModule(tenant, 'hr') ? buildNavItems(HR_NAV) : []
  const managementNav = buildNavItems(MANAGEMENT_SECTION_NAV).map((group) =>
    group.id === 'pmProductsGroup'
      ? { ...group, title: t('nav.productManagement') }
      : group,
  )
  const erpNav = tenantHasModule(tenant, 'purchases') ? buildNavItems(ERP_NAV) : []
  const suppliersNav = erpNav.filter((g) => g.id === 'suppliers')
  const purchasesNav = erpNav.filter((g) => g.id === 'purchases')
  const salesNav = erpNav.filter((g) => g.id === 'sales')
  const crmNav = tenantHasCrm(tenant) ? buildNavItems(CRM_NAV) : []
  const accountingNav = tenantHasModule(tenant, 'accounting')
    ? buildNavItems(ACCOUNTING_NAV)
    : []
  const vouchersNav = tenantHasModule(tenant, 'accounting')
    ? buildNavItems(VOUCHERS_NAV)
    : []
  const reportsNav = buildNavItems(REPORTS_NAV)
  const settingsNav = buildNavItems(SETTINGS_NAV)

  const renderGroup = (items: ReturnType<typeof buildNavItems>) =>
    items.length > 0 ? (
      <NavMain
        items={items}
        hideLabel
        openSection={openSection}
        onOpenChange={setOpenSection}
        onItemClick={handleTabChange}
      />
    ) : null

  return (
    <Sidebar
      collapsible="icon"
      side={sidebarSide}
      dir={dir}
      className="app-sidebar-aistudio border-none"
      {...props}
    >
      <SidebarHeader className="app-sidebar-brand-header app-sidebar-top-dock">
        <div className="app-sidebar-brand" title="Kipu">
          <img
            className="app-sidebar-brand-mark"
            src="/kipu-mark-transparent.png"
            alt=""
            width={36}
            height={36}
            decoding="async"
            draggable={false}
          />
          <div className="app-sidebar-brand-copy">
            <strong>Kipu</strong>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent className="app-sidebar-flat-nav sidebar-scrollbar">
        <div className="app-sidebar-main-stack">
          <NavAnalytics analytics={analytics} onItemClick={handleTabChange} />
          {renderGroup(employeesNav)}
          {renderGroup(managementNav)}
          {renderGroup(suppliersNav)}
          {renderGroup(purchasesNav)}
          {renderGroup(crmNav)}
          {renderGroup(salesNav)}
          {renderGroup(vouchersNav)}
          {renderGroup(accountingNav)}
          {renderGroup(reportsNav)}
        </div>
        <div className="app-sidebar-bottom-stack">
          {renderGroup(settingsNav)}
        </div>
      </SidebarContent>
      <SidebarFooter className="app-sidebar-footer-dock">
        <NavUser user={user} onLogout={onLogout} onProfile={onProfile} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
