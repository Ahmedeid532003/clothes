import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CreditCard,
  FileBarChart2,
  FileSpreadsheet,
  FileText,
  Package,
  Percent,
  RotateCcw,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
  User,
  Users,
} from 'lucide-react';
import { cn } from '../lib/utils';

type ReportCard = {
  id: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
};

function ReportCardsScreen({
  lang,
  titleAr,
  titleEn,
  descAr,
  descEn,
  reports,
  comingSoon,
}: {
  lang: 'ar' | 'en';
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  reports: ReportCard[];
  comingSoon?: boolean;
}) {
  const isAr = lang === 'ar';
  const [activeReport, setActiveReport] = useState<string | null>(null);
  const active = reports.find((r) => r.id === activeReport);

  if (comingSoon) {
    return (
      <div
        className={cn(
          'flex items-center justify-center h-64 text-slate-500 font-bold',
          isAr ? 'rtl font-[Cairo]' : 'ltr',
        )}
        dir={isAr ? 'rtl' : 'ltr'}
      >
        {isAr ? `${titleAr} - قريباً` : `${titleEn} - Coming Soon`}
      </div>
    );
  }

  return (
    <div className={cn('space-y-6 flex-1', isAr ? 'rtl font-[Cairo]' : 'ltr')} dir={isAr ? 'rtl' : 'ltr'}>
      <div className="bg-white shadow-sm border border-gray-300 rounded-[12px] h-[76px] pt-[9px] pb-[9px] px-[10px] -mx-[8px]">
        <div className="flex items-center justify-between h-full gap-4">
          <div className="space-y-0.5 overflow-hidden">
            <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate">
              <FileBarChart2 className="w-5 h-5 text-orange-500 shrink-0" />
              <span className="truncate">
                {active ? (isAr ? active.titleAr : active.titleEn) : isAr ? titleAr : titleEn}
              </span>
            </h2>
            <p className="text-[10px] sm:text-xs text-slate-500 truncate">
              {active ? (isAr ? active.descAr : active.descEn) : isAr ? descAr : descEn}
            </p>
          </div>
          {activeReport && (
            <button
              type="button"
              onClick={() => setActiveReport(null)}
              className="px-4 h-[32px] flex items-center justify-center gap-2 border border-red-200 text-red-500 bg-red-50/50 hover:bg-red-50 rounded-[8px] text-[12px] font-black shrink-0"
            >
              <ArrowLeft size={14} strokeWidth={2.5} />
              {isAr ? 'الغاء ورجوع' : 'Cancel & Return'}
            </button>
          )}
        </div>
      </div>

      {!activeReport ? (
        <div className="-mx-[8px]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reports.map((report) => (
              <button
                key={report.id}
                type="button"
                onClick={() => setActiveReport(report.id)}
                className="bg-white border border-gray-300 hover:border-orange-300 rounded-[8px] p-5 text-left rtl:text-right flex items-start gap-4 transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md hover:-translate-y-0.5 group"
              >
                <div className="p-3 bg-orange-50 text-orange-500 rounded-[8px] shrink-0 group-hover:bg-orange-500 group-hover:text-white transition-colors">
                  <report.icon size={24} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-black text-slate-800 mb-1">
                    {isAr ? report.titleAr : report.titleEn}
                  </h3>
                  <p className="text-[11px] text-slate-500 font-bold leading-relaxed">
                    {isAr ? report.descAr : report.descEn}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-white border border-orange-500 rounded-3xl p-8 shadow-sm min-h-[400px] flex flex-col items-center justify-center text-center -mx-[8px]">
          <span className="text-slate-400 font-sans text-xs">
            {isAr
              ? 'هذا التقرير قيد التطوير وسيتم ربطه بالصفحة الخاصة به قريباً'
              : 'This report is under development and will be linked to its page soon'}
          </span>
        </div>
      )}
    </div>
  );
}

export function SalesReportsCategoryTab({ lang }: { lang: 'ar' | 'en' }) {
  // AI Studio sales module shows Coming Soon for sales reports
  return (
    <ReportCardsScreen
      lang={lang}
      titleAr="تقارير المبيعات"
      titleEn="Sales Reports"
      descAr="التقارير والإحصائيات والتحليلات لعمليات المبيعات"
      descEn="Reports, statistics and analysis for sales operations"
      reports={[]}
      comingSoon
    />
  );
}

export function PurchaseReportsCategoryTab({ lang }: { lang: 'ar' | 'en' }) {
  const reports: ReportCard[] = [
    {
      id: 'price-movement',
      icon: TrendingUp,
      titleAr: 'تقرير حركه سعر الاصناف',
      titleEn: 'Item Price Movement Report',
      descAr: 'تقرير لمعرفه مدى التغير فى اسعار شراء الاصناف',
      descEn: 'Report to see changes in item purchase prices',
    },
    {
      id: 'purchase-movement',
      icon: ShoppingCart,
      titleAr: 'تقرير حركه المشتريات',
      titleEn: 'Purchase Movement Report',
      descAr: 'تقرير يعرض حركه المشتريات لفرع/ كل الفروع',
      descEn: 'Report showing purchase movement for a branch or all branches',
    },
    {
      id: 'purchase-returns-movement',
      icon: RotateCcw,
      titleAr: 'تقرير حركه مرتد مشتريات',
      titleEn: 'Purchase Returns Movement Report',
      descAr: 'تقرير يعرض حركه مرتد مشتريات فرع / مورد معين',
      descEn: 'Report showing purchase returns movement for a specific branch or supplier',
    },
    {
      id: 'top-purchased-items',
      icon: FileText,
      titleAr: 'تقرير الاصناف الاكثر شراء',
      titleEn: 'Top Purchased Items Report',
      descAr: 'تقرير يعرض الاصناف الأكثر شراءً وتحليلاً لمعدلات الشراء',
      descEn: 'Report showing the most purchased items and analysis of purchase rates',
    },
  ];
  return (
    <ReportCardsScreen
      lang={lang}
      titleAr="تقارير المشتريات"
      titleEn="Purchase Reports"
      descAr="التقارير والإحصائيات والتحليلات لعمليات المشتريات"
      descEn="Reports, statistics and analysis for purchase operations"
      reports={reports}
    />
  );
}

export function CustomerReportsCategoryTab({ lang }: { lang: 'ar' | 'en' }) {
  const reports: ReportCard[] = [
    {
      id: 'customer-data',
      icon: Users,
      titleAr: 'تقرير بيانات العملاء',
      titleEn: 'Customer Data Report',
      descAr: 'تقرير شامل ببيانات العملاء وتصنيفاتهم',
      descEn: 'Comprehensive customer master data report',
    },
    {
      id: 'customer-statement',
      icon: FileSpreadsheet,
      titleAr: 'كشف حساب عميل',
      titleEn: 'Customer Statement',
      descAr: 'تفاصيل حركات وحسابات العميل',
      descEn: 'Customer account transactions and balance',
    },
    {
      id: 'installments',
      icon: CreditCard,
      titleAr: 'تقرير أقساط العملاء',
      titleEn: 'Installments Report',
      descAr: 'متابعة الأقساط المستحقة والمسددة',
      descEn: 'Due and paid installments tracking',
    },
    {
      id: 'collections',
      icon: Percent,
      titleAr: 'تقرير التحصيلات',
      titleEn: 'Collections Report',
      descAr: 'تحصيلات العملاء حسب الفترة والفرع',
      descEn: 'Collections by period and branch',
    },
    {
      id: 'corporate-inventory',
      icon: ShoppingBag,
      titleAr: 'تقرير جرد عملاء المنشآت',
      titleEn: 'Corporate Inventory Report',
      descAr: 'نتائج جرد منتجات عملاء المنشآت',
      descEn: 'Corporate customer stock count results',
    },
    {
      id: 'balances',
      icon: FileText,
      titleAr: 'تقرير أرصدة العملاء',
      titleEn: 'Customer Balances',
      descAr: 'أرصدة مدينة ودائنة للعملاء',
      descEn: 'Customer debit and credit balances',
    },
  ];
  return (
    <ReportCardsScreen
      lang={lang}
      titleAr="تقارير العملاء"
      titleEn="Customer Reports"
      descAr="التقارير والإحصائيات والتحليلات لبيانات العملاء"
      descEn="Reports, statistics and analysis for customer data"
      reports={reports}
    />
  );
}

export function AccountReportsCategoryTab({ lang }: { lang: 'ar' | 'en' }) {
  const reports: ReportCard[] = [
    {
      id: 'trial',
      icon: FileBarChart2,
      titleAr: 'ميزان المراجعة',
      titleEn: 'Trial Balance',
      descAr: 'أرصدة الحسابات المدينة والدائنة',
      descEn: 'Debit and credit account balances',
    },
    {
      id: 'income',
      icon: TrendingUp,
      titleAr: 'قائمة الدخل',
      titleEn: 'Income Statement',
      descAr: 'الإيرادات والمصروفات وصافي الربح',
      descEn: 'Revenue, expenses and net profit',
    },
    {
      id: 'cashflow',
      icon: CreditCard,
      titleAr: 'التدفقات النقدية',
      titleEn: 'Cash Flow',
      descAr: 'حركة النقدية الداخلة والخارجة',
      descEn: 'Inbound and outbound cash movement',
    },
    {
      id: 'ledger',
      icon: FileSpreadsheet,
      titleAr: 'دفتر الأستاذ',
      titleEn: 'General Ledger',
      descAr: 'تفصيل حركات الحسابات',
      descEn: 'Detailed account movements',
    },
  ];
  return (
    <ReportCardsScreen
      lang={lang}
      titleAr="تقارير الحسابات"
      titleEn="Accounts Reports"
      descAr="عرض التقارير المحاسبيه المختلفه"
      descEn="View various financial and accounting reports"
      reports={reports}
    />
  );
}

export function SellerPerformanceCategoryTab({ lang }: { lang: 'ar' | 'en' }) {
  const isAr = lang === 'ar';
  const rows = useMemo(
    () => [
      { seller: isAr ? 'أحمد محمود' : 'Ahmed Mahmoud', invoices: 42, total: 185400 },
      { seller: isAr ? 'سارة علي' : 'Sara Ali', invoices: 37, total: 162150 },
      { seller: isAr ? 'كريم حسن' : 'Karim Hassan', invoices: 29, total: 128900 },
      { seller: isAr ? 'نور إبراهيم' : 'Nour Ibrahim', invoices: 21, total: 97450 },
    ],
    [isAr],
  );

  return (
    <div className={cn('space-y-6 flex-1', isAr ? 'rtl font-[Cairo]' : 'ltr')} dir={isAr ? 'rtl' : 'ltr'}>
      <div className="bg-white shadow-sm border border-gray-300 rounded-[12px] h-[76px] px-[10px] py-3 -mx-[8px] flex items-center gap-3">
        <User className="w-5 h-5 text-orange-500" />
        <div>
          <h2 className="text-base font-bold text-slate-800">{isAr ? 'مبيعات البائعين' : 'Seller Performance'}</h2>
          <p className="text-[10px] text-slate-500">
            {isAr ? 'أداء البائعين وإجمالي الفواتير لكل بائع' : 'Seller performance and invoice totals'}
          </p>
        </div>
      </div>
      <div className="bg-white border border-gray-300 rounded-lg -mx-[8px] shadow-sm overflow-hidden">
        <table className="w-full text-xs font-bold">
          <thead>
            <tr className="bg-[#f06424] text-white font-extrabold">
              <th className="p-3.5 text-start">{isAr ? 'البائع' : 'Seller'}</th>
              <th className="p-3.5 text-center">{isAr ? 'عدد الفواتير' : 'Invoices'}</th>
              <th className="p-3.5 text-center">{isAr ? 'القيمة' : 'Value'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-300">
            {rows.map((row) => (
              <tr key={row.seller} className="hover:bg-slate-50">
                <td className="p-3">{row.seller}</td>
                <td className="p-3 text-center">{row.invoices}</td>
                <td className="p-3 text-center font-black text-[#FF6900]">{row.total.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function GeneralItemMovementCategoryTab({ lang }: { lang: 'ar' | 'en' }) {
  const isAr = lang === 'ar';
  const rows = useMemo(
    () => [
      { sku: 'SKU-DEN-01', name: 'Slim Fit Denim Jeans', inQty: 120, outQty: 85, bal: 35 },
      { sku: 'SKU-TSH-01', name: 'Classic Summer T-Shirt', inQty: 200, outQty: 146, bal: 54 },
      { sku: 'SKU-SHO-04', name: 'Leather Casual Sneakers', inQty: 90, outQty: 70, bal: 20 },
      { sku: 'SKU-DRS-02', name: 'Elegant Evening Dress', inQty: 40, outQty: 12, bal: 28 },
    ],
    [],
  );

  return (
    <div className={cn('space-y-6 flex-1', isAr ? 'rtl font-[Cairo]' : 'ltr')} dir={isAr ? 'rtl' : 'ltr'}>
      <div className="bg-white shadow-sm border border-gray-300 rounded-[12px] h-[76px] px-[10px] py-3 -mx-[8px] flex items-center gap-3">
        <Package className="w-5 h-5 text-orange-500" />
        <div>
          <h2 className="text-base font-bold text-slate-800">
            {isAr ? 'تقرير حركة أصناف عام' : 'General Item Movement'}
          </h2>
          <p className="text-[10px] text-slate-500">
            {isAr ? 'وارد / منصرف / رصيد للأصناف' : 'Inbound / outbound / balance by item'}
          </p>
        </div>
      </div>
      <div className="bg-white border border-gray-300 rounded-lg -mx-[8px] shadow-sm overflow-hidden">
        <table className="w-full text-xs font-bold">
          <thead>
            <tr className="bg-[#f06424] text-white font-extrabold">
              <th className="p-3.5 text-start">SKU</th>
              <th className="p-3.5 text-start">{isAr ? 'الصنف' : 'Item'}</th>
              <th className="p-3.5 text-center">{isAr ? 'وارد' : 'In'}</th>
              <th className="p-3.5 text-center">{isAr ? 'منصرف' : 'Out'}</th>
              <th className="p-3.5 text-center">{isAr ? 'رصيد' : 'Balance'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-300">
            {rows.map((row) => (
              <tr key={row.sku} className="hover:bg-slate-50">
                <td className="p-3 font-mono">{row.sku}</td>
                <td className="p-3">{row.name}</td>
                <td className="p-3 text-center text-emerald-600">{row.inQty}</td>
                <td className="p-3 text-center text-red-500">{row.outQty}</td>
                <td className="p-3 text-center font-black text-[#FF6900]">{row.bal}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
