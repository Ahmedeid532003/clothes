/**
 * Host for original PurchasesTab screens only.
 * No internal Ma7aly sidebar/header — ERP sidebar handles navigation.
 */
import React, { useCallback, useEffect, useState } from 'react';
import {
  initialActivities,
  initialProducts,
  type Product,
  type RecentActivity,
} from './mockData';
import {
  PurchasesTab,
  type PurchaseInvoice,
  type PurchaseOrder,
  type PurchaseReturn,
} from './components/PurchasesTab';
import type { ShippingCompany } from './components/ShippingCompaniesTab';
import {
  loadCanvasPurchaseInvoices,
  loadCanvasPurchaseOrders,
  loadCanvasPurchaseProducts,
  loadCanvasPurchaseReturns,
  loadCanvasPurchaseSuppliers,
  loadCanvasShippingCompanies,
} from './purchasePersistence';
import type { CanvasSupplier } from '@/suppliers-v13/supplierPersistence';
import {
  emptyCatalogs,
  loadPurchaseSystemMeta,
  type PurchaseSystemMeta,
} from './purchaseSystemMeta';
import { loadSettled } from '@/lib/canvas/useMasterHydrate';
import { whenCanvasAuthReady } from '@/lib/canvas/waitAuth';
import { hasAccessToken } from '@/lib/canvas/iframeAuth';

export const PURCHASES_SUBMENUS = [
  { id: 'purchase-invoices', labelEn: 'Purchase Invoices', labelAr: 'فواتير المشتريات' },
  { id: 'purchase-returns', labelEn: 'Purchase Returns', labelAr: 'مرتد مشتريات' },
  { id: 'purchase-alerts', labelEn: 'Purchase Alerts', labelAr: 'تنبيهات لشراء منتجات' },
  { id: 'purchase-orders', labelEn: 'Purchase Orders', labelAr: 'اوامر شراء' },
  { id: 'shipping-companies', labelEn: 'Shipping Companies', labelAr: 'شركات الشحن' },
  { id: 'purchase-reports', labelEn: 'Purchase Reports', labelAr: 'تقارير المشتريات' },
] as const;

export type PurchasesSubTabId = (typeof PURCHASES_SUBMENUS)[number]['id'];

const initialShippingCompanies: ShippingCompany[] = [];
const initialPurchaseReturns: PurchaseReturn[] = [];
const initialPurchaseInvoices: PurchaseInvoice[] = [];

type Props = {
  initialSubTab?: string;
  lang?: 'en' | 'ar';
  onExit?: () => void;
  onSubTabChange?: (tab: string) => void;
};

function normalizeSubTab(tab?: string): PurchasesSubTabId {
  if (tab && PURCHASES_SUBMENUS.some((s) => s.id === tab)) {
    return tab as PurchasesSubTabId;
  }
  return 'purchase-invoices';
}

export default function PurchasesCanvasApp({
  initialSubTab,
  lang: langProp = 'ar',
  onSubTabChange,
}: Props) {
  const [lang, setLang] = useState<'en' | 'ar'>(langProp);
  const [activeSubTab, setActiveSubTab] = useState<string>(normalizeSubTab(initialSubTab));
  const [toast, setToast] = useState<string | null>(null);
  const [hydrateError, setHydrateError] = useState('');

  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [suppliers, setSuppliers] = useState<CanvasSupplier[]>([]);
  const [treasury, setTreasury] = useState(8420.5);
  const [bankBalance, setBankBalance] = useState(15200);
  const [activities, setActivities] = useState<RecentActivity[]>(initialActivities);
  const [purchaseInvoices, setPurchaseInvoices] = useState<PurchaseInvoice[]>(initialPurchaseInvoices);
  const [purchaseReturns, setPurchaseReturns] = useState<PurchaseReturn[]>(initialPurchaseReturns);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [shippingCompanies, setShippingCompanies] =
    useState<ShippingCompany[]>(initialShippingCompanies);
  const [systemMeta, setSystemMeta] = useState<PurchaseSystemMeta>({
    catalogs: emptyCatalogs(),
    seasons: [],
    branches: [],
    warehouses: [],
    scanOrders: [],
  });

  useEffect(() => {
    setActiveSubTab(normalizeSubTab(initialSubTab));
  }, [initialSubTab]);

  useEffect(() => {
    setLang(langProp);
  }, [langProp]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  const hydrate = useCallback(async () => {
    if (!hasAccessToken()) return;
    setHydrateError('');
    const { results, errors } = await loadSettled({
      invoices: () => loadCanvasPurchaseInvoices(),
      products: () => loadCanvasPurchaseProducts(),
      suppliers: () => loadCanvasPurchaseSuppliers(),
      orders: () => loadCanvasPurchaseOrders(),
      shippers: () => loadCanvasShippingCompanies(),
      returns: () => loadCanvasPurchaseReturns(),
      meta: () => loadPurchaseSystemMeta(),
    });

    if (results.invoices) setPurchaseInvoices(results.invoices as PurchaseInvoice[]);
    if (results.products) setProducts(results.products as Product[]);
    if (results.suppliers && (results.suppliers as CanvasSupplier[]).length) {
      setSuppliers(results.suppliers as CanvasSupplier[]);
    }
    if (results.orders) setPurchaseOrders(results.orders as PurchaseOrder[]);
    if (results.shippers && (results.shippers as ShippingCompany[]).length) {
      setShippingCompanies(results.shippers as ShippingCompany[]);
    }
    if (results.returns) setPurchaseReturns(results.returns as PurchaseReturn[]);
    if (results.meta) setSystemMeta(results.meta);

    const errParts = Object.entries(errors).map(([k, v]) => `${k}: ${v}`);
    if (errParts.length) {
      console.error('[purchases hydrate]', errors);
      if (errors.suppliers) setHydrateError(String(errors.suppliers));
    }
  }, []);

  useEffect(() => {
    return whenCanvasAuthReady('mahaly-purchases-auth-ready', () => {
      void hydrate();
    });
  }, [hydrate]);

  const showStateToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2200);
  };

  const selectSubTab = (id: string) => {
    setActiveSubTab(id);
    onSubTabChange?.(id);
  };

  return (
    <div
      className="h-[100svh] w-full overflow-y-auto bg-slate-50 font-sans p-3 sm:p-5"
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
    >
      {hydrateError && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900">
          <span>
            {lang === 'ar'
              ? `تعذر تحميل الموردين: ${hydrateError}`
              : `Failed to load suppliers: ${hydrateError}`}
          </span>
          <button
            type="button"
            onClick={() => void hydrate()}
            className="h-8 rounded-[6px] border border-amber-400 bg-white px-3 font-black text-amber-800 hover:bg-amber-100"
          >
            {lang === 'ar' ? 'إعادة المحاولة' : 'Retry'}
          </button>
        </div>
      )}
      <PurchasesTab
        lang={lang}
        activeSubTab={activeSubTab}
        setActiveSubTab={selectSubTab}
        products={products}
        setProducts={setProducts}
        suppliers={suppliers}
        treasury={treasury}
        setTreasury={setTreasury}
        bankBalance={bankBalance}
        setBankBalance={setBankBalance}
        activities={activities}
        setActivities={setActivities}
        showStateToast={showStateToast}
        purchaseInvoices={purchaseInvoices}
        setPurchaseInvoices={setPurchaseInvoices}
        purchaseReturns={purchaseReturns}
        setPurchaseReturns={setPurchaseReturns}
        purchaseOrders={purchaseOrders}
        setPurchaseOrders={setPurchaseOrders}
        groups={systemMeta.catalogs.groups}
        systemMeta={systemMeta}
        shippingCompanies={shippingCompanies}
        setShippingCompanies={setShippingCompanies}
      />

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-[100] -translate-x-1/2 rounded-xl bg-[#0a1945] px-4 py-2.5 text-xs font-bold text-white shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
