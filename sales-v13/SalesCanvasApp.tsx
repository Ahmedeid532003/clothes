/**
 * Host shell for sales-v13 canvas (iframe embed pattern — mirrors customers-v13 / suppliers-v13).
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ShoppingBag } from 'lucide-react';
import { SalesOrdersTab } from './components/SalesOrdersTab';
import { SalesOrderFastTab } from './components/SalesOrderFastTab';
import { NewSalesInvoiceTab } from './components/NewSalesInvoiceTab';
import { SalesInvoicesTab } from './components/SalesInvoicesTab';
import { SalesReturnsTab } from './components/SalesReturnsTab';
import { SalesQuotationsTab } from './components/SalesQuotationsTab';
import { SalesReservationsTab } from './components/SalesReservationsTab';
import { SalesPosTab } from './components/SalesPosTab';
import { SalesTaxInvoicesTab } from './components/SalesTaxInvoicesTab';
import { SalesReportsTab } from './components/SalesReportsTab';
import {
  loadCanvasSalesInvoices,
  loadCanvasSalesProducts,
} from './salesPersistence';
import { loadCustomerCanvasData } from '@/customers-v13/customerPersistence';
import { loadSettled } from '@/lib/canvas/useMasterHydrate';
import { whenCanvasAuthReady } from '@/lib/canvas/waitAuth';
import { hasAccessToken } from '@/lib/canvas/iframeAuth';

export const SALES_SUBMENUS = [
  {
    id: 'sales-orders',
    labelEn: 'Sales Order — General',
    labelAr: 'اوردر بيع شاشه عامه',
  },
  {
    id: 'sales-order-fast',
    labelEn: 'Fast Sales Order',
    labelAr: 'اورد بيع',
  },
  {
    id: 'new-sales-invoice-custom',
    labelEn: 'New Sales Invoice',
    labelAr: 'فاتوره بيع جديده',
  },
  {
    id: 'sales-invoices',
    labelEn: 'Sales Invoices',
    labelAr: 'فواتير المبيعات',
  },
  {
    id: 'sales-returns',
    labelEn: 'Sales Returns',
    labelAr: 'فواتير مردود المبيعات',
  },
  {
    id: 'sales-quotations',
    labelEn: 'Price Quotations',
    labelAr: 'عروض الاسعار',
  },
  {
    id: 'sales-reservations',
    labelEn: 'Customer Reservations',
    labelAr: 'حجوزات العملاء',
  },
  {
    id: 'sales-pos',
    labelEn: 'Point of Sale — POS',
    labelAr: 'نقاط البيع - POS',
  },
  {
    id: 'sales-tax-invoices',
    labelEn: 'Tax Invoices',
    labelAr: 'فواتير ضريبيه',
  },
  {
    id: 'sales-reports',
    labelEn: 'Sales Reports',
    labelAr: 'تقارير المبيعات',
  },
] as const;

export type SalesSubTabId = (typeof SALES_SUBMENUS)[number]['id'];

type Props = {
  lang: 'en' | 'ar';
  initialSubTab: string;
  onSubTabChange: (tab: string) => void;
  hideChrome?: boolean;
};

export default function SalesCanvasApp({
  lang,
  initialSubTab,
  onSubTabChange,
  hideChrome = true,
}: Props) {
  const valid = useMemo(() => new Set<string>(SALES_SUBMENUS.map((s) => s.id)), []);
  const [activeSubTab, setActiveSubTab] = useState<string>(
    valid.has(initialSubTab) ? initialSubTab : 'sales-invoices',
  );
  const [salesInvoices, setSalesInvoices] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [hydrateError, setHydrateError] = useState('');

  useEffect(() => {
    if (valid.has(initialSubTab) && initialSubTab !== activeSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab, valid, activeSubTab]);

  const hydrate = useCallback(async () => {
    if (!hasAccessToken()) return;
    setHydrateError('');
    const { results, errors } = await loadSettled({
      invoices: () => loadCanvasSalesInvoices(),
      products: () => loadCanvasSalesProducts(),
      customers: () => loadCustomerCanvasData('all'),
    });
    if (results.invoices) setSalesInvoices(results.invoices as any[]);
    if (results.products) setProducts(results.products as any[]);
    if (results.customers) {
      const rows = (results.customers as { customers?: any[] }).customers || [];
      setCustomers(rows);
    }
    if (errors.customers) {
      console.error('[sales hydrate customers]', errors.customers);
      setHydrateError(String(errors.customers));
    }
  }, []);

  useEffect(() => {
    return whenCanvasAuthReady('mahaly-sales-auth-ready', () => {
      void hydrate();
    });
  }, [hydrate]);

  const goSubTab = (tab: string) => {
    setActiveSubTab(tab);
    onSubTabChange(tab);
  };

  const content = (() => {
    switch (activeSubTab) {
      case 'sales-orders':
        return <SalesOrdersTab lang={lang} products={products} />;
      case 'sales-order-fast':
        return <SalesOrderFastTab lang={lang} products={products} />;
      case 'new-sales-invoice-custom':
        return (
          <NewSalesInvoiceTab
            lang={lang}
            products={products}
            customers={customers}
            salesInvoices={salesInvoices}
            setSalesInvoices={setSalesInvoices}
            setActiveSubTab={goSubTab}
            onClose={() => goSubTab('sales-invoices')}
          />
        );
      case 'sales-invoices':
        return (
          <SalesInvoicesTab
            lang={lang}
            products={products}
            customers={customers}
            salesInvoices={salesInvoices}
            setSalesInvoices={setSalesInvoices}
            setActiveSubTab={goSubTab}
          />
        );
      case 'sales-returns':
        return <SalesReturnsTab lang={lang} customers={customers} products={products} />;
      case 'sales-quotations':
        return (
          <SalesQuotationsTab
            lang={lang}
            customers={customers}
            products={products}
            salesInvoices={salesInvoices}
            setSalesInvoices={setSalesInvoices}
            setActiveSubTab={goSubTab}
          />
        );
      case 'sales-reservations':
        return (
          <SalesReservationsTab
            lang={lang}
            customers={customers}
            products={products}
            salesInvoices={salesInvoices}
            setSalesInvoices={setSalesInvoices}
            setActiveSubTab={goSubTab}
          />
        );
      case 'sales-pos':
        return (
          <SalesPosTab
            lang={lang}
            customers={customers}
            setSalesInvoices={setSalesInvoices}
            setActiveSubTab={goSubTab}
          />
        );
      case 'sales-tax-invoices':
        return (
          <SalesTaxInvoicesTab
            lang={lang}
            customers={customers}
            products={products}
            setSalesInvoices={setSalesInvoices}
          />
        );
      case 'sales-reports':
        return <SalesReportsTab lang={lang} />;
      default:
        return (
          <div className="bg-white border border-slate-100 rounded-3xl p-12 shadow-xs flex flex-col items-center justify-center text-center min-h-[400px]">
            <div className="w-16 h-16 bg-orange-50 text-orange-500 rounded-2xl flex items-center justify-center mb-6">
              <ShoppingBag size={32} />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">
              {lang === 'ar' ? 'وحدة إدارة المبيعات' : 'Sales Management'}
            </h3>
          </div>
        );
    }
  })();

  const body = (
    <>
      {hydrateError && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900">
          <span>
            {lang === 'ar'
              ? `تعذر تحميل العملاء: ${hydrateError}`
              : `Failed to load customers: ${hydrateError}`}
          </span>
          <button
            type="button"
            onClick={() => void hydrate()}
            className="h-8 rounded-[6px] border border-amber-400 bg-white px-3 font-black text-amber-800"
          >
            {lang === 'ar' ? 'إعادة المحاولة' : 'Retry'}
          </button>
        </div>
      )}
      {content}
    </>
  );

  if (hideChrome) {
    return (
      <div
        className="h-full min-h-0 overflow-y-auto bg-slate-50 transition-all duration-300"
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
      >
        <div className="p-3 sm:p-5 space-y-6 max-w-7xl w-full mx-auto">{body}</div>
      </div>
    );
  }

  return (
    <div className="h-full min-h-0 overflow-y-auto bg-slate-50" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <div className="p-3 sm:p-5 space-y-6 max-w-7xl w-full mx-auto">{body}</div>
    </div>
  );
}
