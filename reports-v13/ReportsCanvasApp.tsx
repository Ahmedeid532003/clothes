/**
 * Host shell for reports-v13 canvas (Kipu التقارير — docs/UI-DESIGN-OWNERSHIP.md).
 */
import React, { useEffect, useMemo, useState } from 'react';
import { ChartColumn } from 'lucide-react';
import { ReportsHubTab } from './components/ReportsHubTab';
import {
  AccountReportsCategoryTab,
  CustomerReportsCategoryTab,
  GeneralItemMovementCategoryTab,
  PurchaseReportsCategoryTab,
  SalesReportsCategoryTab,
  SellerPerformanceCategoryTab,
} from './components/ReportCategoryTabs';

export const REPORTS_SUBMENUS = [
  { id: 'reports-hub', labelEn: 'Operations Analytics', labelAr: 'تقارير وتحليلات العمليات' },
  { id: 'sales-reports', labelEn: 'Sales Reports', labelAr: 'تقارير المبيعات' },
  { id: 'purchase-reports', labelEn: 'Purchase Reports', labelAr: 'تقارير المشتريات' },
  { id: 'customer-reports', labelEn: 'Customer Reports', labelAr: 'تقارير العملاء' },
  { id: 'account-reports', labelEn: 'Account Reports', labelAr: 'تقارير الحسابات' },
  { id: 'seller-performance', labelEn: 'Seller Performance', labelAr: 'مبيعات البائعين' },
  { id: 'general-item-movement', labelEn: 'General Item Movement', labelAr: 'تقرير حركة أصناف عام' },
] as const;

export type ReportsSubTabId = (typeof REPORTS_SUBMENUS)[number]['id'];

type Props = {
  lang: 'en' | 'ar';
  initialSubTab: string;
  onSubTabChange: (tab: string) => void;
  hideChrome?: boolean;
};

export default function ReportsCanvasApp({
  lang,
  initialSubTab,
  onSubTabChange: _onSubTabChange,
  hideChrome = true,
}: Props) {
  const valid = useMemo(() => new Set<string>(REPORTS_SUBMENUS.map((s) => s.id)), []);
  const [activeSubTab, setActiveSubTab] = useState<string>(
    valid.has(initialSubTab) ? initialSubTab : 'reports-hub',
  );

  useEffect(() => {
    if (valid.has(initialSubTab) && initialSubTab !== activeSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab, valid, activeSubTab]);

  const content = (() => {
    switch (activeSubTab) {
      case 'reports-hub':
        return <ReportsHubTab lang={lang} />;
      case 'sales-reports':
        return <SalesReportsCategoryTab lang={lang} />;
      case 'purchase-reports':
        return <PurchaseReportsCategoryTab lang={lang} />;
      case 'customer-reports':
        return <CustomerReportsCategoryTab lang={lang} />;
      case 'account-reports':
        return <AccountReportsCategoryTab lang={lang} />;
      case 'seller-performance':
        return <SellerPerformanceCategoryTab lang={lang} />;
      case 'general-item-movement':
        return <GeneralItemMovementCategoryTab lang={lang} />;
      default:
        return (
          <div className="bg-white border border-slate-100 rounded-3xl p-12 shadow-xs flex flex-col items-center justify-center text-center min-h-[400px]">
            <div className="w-16 h-16 bg-orange-50 text-orange-500 rounded-2xl flex items-center justify-center mb-6">
              <ChartColumn size={32} />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">
              {lang === 'ar' ? 'التقارير' : 'Reports'}
            </h3>
          </div>
        );
    }
  })();

  return (
    <div
      className="h-full min-h-0 overflow-y-auto bg-slate-50 transition-all duration-300"
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
    >
      <div className={hideChrome ? 'p-3 sm:p-5 space-y-6 max-w-7xl w-full mx-auto' : 'p-3 sm:p-5 space-y-6 max-w-7xl w-full mx-auto'}>
        {content}
      </div>
    </div>
  );
}
