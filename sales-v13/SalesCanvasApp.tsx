/**
 * Host shell for sales-v13 canvas (iframe embed pattern — mirrors customers-v13 / suppliers-v13).
 */
import React, { useEffect, useMemo, useState } from 'react';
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

  useEffect(() => {
    if (valid.has(initialSubTab) && initialSubTab !== activeSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab, valid, activeSubTab]);

  const goSubTab = (tab: string) => {
    setActiveSubTab(tab);
    onSubTabChange(tab);
  };

  const content = (() => {
    switch (activeSubTab) {
      case 'sales-orders':
        return <SalesOrdersTab lang={lang} />;
      case 'sales-order-fast':
        return <SalesOrderFastTab lang={lang} />;
      case 'new-sales-invoice-custom':
        return (
          <NewSalesInvoiceTab
            lang={lang}
            setActiveSubTab={goSubTab}
            onClose={() => goSubTab('sales-invoices')}
          />
        );
      case 'sales-invoices':
        return (
          <SalesInvoicesTab
            lang={lang}
            setActiveSubTab={goSubTab}
          />
        );
      case 'sales-returns':
        return <SalesReturnsTab lang={lang} />;
      case 'sales-quotations':
        return <SalesQuotationsTab lang={lang} />;
      case 'sales-reservations':
        return <SalesReservationsTab lang={lang} />;
      case 'sales-pos':
        return <SalesPosTab lang={lang} />;
      case 'sales-tax-invoices':
        return <SalesTaxInvoicesTab lang={lang} />;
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

  if (hideChrome) {
    return (
      <div
        className="h-full min-h-0 overflow-y-auto bg-slate-50 transition-all duration-300"
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
      >
        <div className="p-3 sm:p-5 space-y-6 max-w-7xl w-full mx-auto">{content}</div>
      </div>
    );
  }

  return (
    <div className="h-full min-h-0 overflow-y-auto bg-slate-50" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <div className="p-3 sm:p-5 space-y-6 max-w-7xl w-full mx-auto">{content}</div>
    </div>
  );
}
