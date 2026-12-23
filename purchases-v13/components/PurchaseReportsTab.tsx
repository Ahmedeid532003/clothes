/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * تقارير المشتريات — ديزاين Y1 مربوط بـ Turso purchase reports API.
 */
import React, { useCallback, useMemo, useState } from 'react';
import {
  ChevronLeft,
  FileBarChart2,
  FileText,
  Loader2,
  RotateCcw,
  ShoppingCart,
  TrendingUp,
} from 'lucide-react';
import { cn } from '../lib/utils';
import {
  PurchaseReportParamsPopup,
  type PurchaseReportUiParams,
} from './PurchaseReportParamsPopup';
import { ItemPriceMovementReport } from './ItemPriceMovementReport';
import {
  purchaseReportsApi,
  type PriceMovementItem,
  type PurchaseMovementRow,
  type PurchaseReportQuery,
  type TopPurchasedItem,
} from '@/lib/api/purchaseReports';
import { ApiRequestError } from '@/lib/api/errors';
import type { PurchaseSystemMeta } from '../purchaseSystemMeta';

type Lang = 'ar' | 'en';
type ReportId =
  | 'price-movement'
  | 'purchase-movement'
  | 'purchase-returns-movement'
  | 'top-purchased-items';

const REPORTS: Array<{
  id: ReportId;
  icon: typeof TrendingUp;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
}> = [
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

function toApiQuery(p: PurchaseReportUiParams): PurchaseReportQuery {
  return {
    date_from: p.fromDate || undefined,
    date_to: p.toDate || undefined,
    product: p.productId || undefined,
    product_q: p.productQ || undefined,
    seasons: p.seasons.length ? p.seasons.join(',') : undefined,
    brands: p.brands.length ? p.brands.join(',') : undefined,
    sections: p.sections.length ? p.sections.join(',') : undefined,
    branches: p.branches.length ? p.branches.join(',') : undefined,
    supplier: p.supplierId || undefined,
  };
}

type Props = {
  lang: Lang;
  products?: any[];
  suppliers?: Array<Record<string, any>>;
  systemMeta?: PurchaseSystemMeta;
};

function MovementTable({
  isAr,
  rows,
  totals,
  loading,
  error,
}: {
  isAr: boolean;
  rows: PurchaseMovementRow[];
  totals: { quantity: string; amount: string; lines: number } | null;
  loading: boolean;
  error: string;
}) {
  if (loading) {
    return <p className="p-10 text-center text-sm font-bold text-slate-500">{isAr ? 'جاري التحميل…' : 'Loading…'}</p>;
  }
  if (error) {
    return <p className="p-10 text-center text-sm font-bold text-rose-600">{error}</p>;
  }
  if (!rows.length) {
    return (
      <p className="p-10 text-center text-sm font-bold text-slate-400">
        {isAr ? 'لا توجد حركات مطابقة للمعاملات المحددة.' : 'No movements match the selected parameters.'}
      </p>
    );
  }
  return (
    <div className="space-y-3 -mx-[8px]">
      {totals && (
        <div className="flex flex-wrap gap-2 px-1">
          <span className="bg-white border border-[#FF6900] text-[#FF6900] text-[11px] font-black px-3 py-1.5 rounded-full">
            {isAr ? `الأسطر: ${totals.lines}` : `Lines: ${totals.lines}`}
          </span>
          <span className="bg-white border border-gray-300 text-slate-700 text-[11px] font-black px-3 py-1.5 rounded-full">
            {isAr ? `الكمية: ${totals.quantity}` : `Qty: ${totals.quantity}`}
          </span>
          <span className="bg-white border border-gray-300 text-slate-700 text-[11px] font-black px-3 py-1.5 rounded-full">
            {isAr ? `القيمة: ${totals.amount}` : `Amount: ${totals.amount}`}
          </span>
        </div>
      )}
      <div className="bg-white border border-gray-200 rounded-[8px] overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[12px] font-bold text-slate-700 min-w-[980px]">
            <thead>
              <tr className="bg-[#FF6900] text-white select-none">
                <th className="px-3 py-2.5 text-center whitespace-nowrap font-extrabold">{isAr ? 'التاريخ' : 'Date'}</th>
                <th className="px-3 py-2.5 text-center whitespace-nowrap font-extrabold">{isAr ? 'المستند' : 'Doc'}</th>
                <th className="px-3 py-2.5 text-center whitespace-nowrap font-extrabold">{isAr ? 'الباركود' : 'Barcode'}</th>
                <th className="px-3 py-2.5 text-center whitespace-nowrap font-extrabold">{isAr ? 'الصنف' : 'Item'}</th>
                <th className="px-3 py-2.5 text-center whitespace-nowrap font-extrabold">{isAr ? 'المورد' : 'Supplier'}</th>
                <th className="px-3 py-2.5 text-center whitespace-nowrap font-extrabold">{isAr ? 'الفرع' : 'Branch'}</th>
                <th className="px-3 py-2.5 text-center whitespace-nowrap font-extrabold">{isAr ? 'الكمية' : 'Qty'}</th>
                <th className="px-3 py-2.5 text-center whitespace-nowrap font-extrabold">{isAr ? 'سعر' : 'Cost'}</th>
                <th className="px-3 py-2.5 text-center whitespace-nowrap font-extrabold">{isAr ? 'الإجمالي' : 'Total'}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, idx) => (
                <tr key={`${r.doc_id}-${r.product_id}-${idx}`} className="bg-white hover:bg-orange-50/40 transition-colors">
                  <td className="px-3 py-2.5 text-center whitespace-nowrap border border-gray-200">{r.date_display}</td>
                  <td className="px-3 py-2.5 text-center whitespace-nowrap border border-gray-200">
                    <span className="text-[#2563eb] font-black hover:underline cursor-pointer">{r.doc_number}</span>
                  </td>
                  <td className="px-3 py-2.5 text-center whitespace-nowrap border border-gray-200 font-mono">{r.barcode || r.code}</td>
                  <td className="px-3 py-2.5 text-center whitespace-nowrap border border-gray-200">{isAr ? r.name_ar : r.name_en || r.name_ar}</td>
                  <td className="px-3 py-2.5 text-center whitespace-nowrap border border-gray-200">{isAr ? r.supplier_ar : r.supplier_en || r.supplier_ar}</td>
                  <td className="px-3 py-2.5 text-center whitespace-nowrap border border-gray-200">{isAr ? r.branch_ar : r.branch_en || r.branch_ar}</td>
                  <td className="px-3 py-2.5 text-center whitespace-nowrap border border-gray-200 font-black text-[#FF6900]">{r.quantity}</td>
                  <td className="px-3 py-2.5 text-center whitespace-nowrap border border-gray-200">{r.unit_cost}</td>
                  <td className="px-3 py-2.5 text-center whitespace-nowrap border border-gray-200 font-black">{r.line_total}</td>
                </tr>
              ))}
            </tbody>
            {totals && (
              <tfoot>
                <tr className="bg-orange-50 font-black text-[#0a1945]">
                  <td className="px-3 py-2.5 text-center border border-gray-200" colSpan={6}>
                    {isAr ? 'الإجمالي' : 'Total'}
                  </td>
                  <td className="px-3 py-2.5 text-center border border-gray-200 text-[#FF6900]">{totals.quantity}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">—</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200 text-[#FF6900]">{totals.amount}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
}

function TopPurchasedTable({
  isAr,
  items,
  totals,
  loading,
  error,
}: {
  isAr: boolean;
  items: TopPurchasedItem[];
  totals: { quantity: string; amount: string } | null;
  loading: boolean;
  error: string;
}) {
  if (loading) {
    return <p className="p-10 text-center text-sm font-bold text-slate-500">{isAr ? 'جاري التحميل…' : 'Loading…'}</p>;
  }
  if (error) {
    return <p className="p-10 text-center text-sm font-bold text-rose-600">{error}</p>;
  }
  if (!items.length) {
    return (
      <p className="p-10 text-center text-sm font-bold text-slate-400">
        {isAr ? 'لا توجد أصناف مطابقة للمعاملات المحددة.' : 'No items match the selected parameters.'}
      </p>
    );
  }
  return (
    <div className="space-y-3 -mx-[8px]">
      {totals && (
        <div className="flex flex-wrap gap-2 px-1">
          <span className="bg-white border border-[#FF6900] text-[#FF6900] text-[11px] font-black px-3 py-1.5 rounded-full">
            {isAr ? `الأصناف: ${items.length}` : `Items: ${items.length}`}
          </span>
          <span className="bg-white border border-gray-300 text-slate-700 text-[11px] font-black px-3 py-1.5 rounded-full">
            {isAr ? `إجمالي الكمية: ${totals.quantity}` : `Total qty: ${totals.quantity}`}
          </span>
          <span className="bg-white border border-gray-300 text-slate-700 text-[11px] font-black px-3 py-1.5 rounded-full">
            {isAr ? `إجمالي القيمة: ${totals.amount}` : `Total amount: ${totals.amount}`}
          </span>
        </div>
      )}
      <div className="bg-white border border-gray-200 rounded-[8px] overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[12px] font-bold text-slate-700 min-w-[900px]">
            <thead>
              <tr className="bg-[#FF6900] text-white select-none">
                <th className="px-3 py-2.5 text-center font-extrabold">#</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'الباركود' : 'Barcode'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'الصنف' : 'Item'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'البراند' : 'Brand'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'الكمية' : 'Qty'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'القيمة' : 'Amount'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'متوسط التكلفة' : 'Avg cost'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'آخر سعر' : 'Last price'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'فواتير' : 'Invoices'}</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it, idx) => (
                <tr key={it.product_id} className="bg-white hover:bg-orange-50/40 transition-colors">
                  <td className="px-3 py-2.5 text-center border border-gray-200 font-black text-[#FF6900]">{it.rank || idx + 1}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200 font-mono">{it.barcode || it.code}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">{isAr ? it.name_ar : it.name_en || it.name_ar}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">{isAr ? it.brand_ar : it.brand_en || it.brand_ar}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200 font-black text-[#FF6900]">{it.quantity}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200 font-black">{it.amount}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">{it.avg_cost}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">{it.last_price}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">{it.invoice_count}</td>
                </tr>
              ))}
            </tbody>
            {totals && (
              <tfoot>
                <tr className="bg-orange-50 font-black text-[#0a1945]">
                  <td className="px-3 py-2.5 text-center border border-gray-200" colSpan={4}>
                    {isAr ? 'الإجمالي' : 'Total'}
                  </td>
                  <td className="px-3 py-2.5 text-center border border-gray-200 text-[#FF6900]">{totals.quantity}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200 text-[#FF6900]">{totals.amount}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200" colSpan={3}>
                    —
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
}

export function PurchaseReportsTab({
  lang,
  products = [],
  suppliers = [],
  systemMeta,
}: Props) {
  const isAr = lang === 'ar';
  const [activeId, setActiveId] = useState<ReportId | null>(null);
  const [paramsOpen, setParamsOpen] = useState(false);
  const [showContent, setShowContent] = useState(false);
  const [params, setParams] = useState<PurchaseReportUiParams | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [priceItems, setPriceItems] = useState<PriceMovementItem[]>([]);
  const [movementRows, setMovementRows] = useState<PurchaseMovementRow[]>([]);
  const [movementTotals, setMovementTotals] = useState<{ quantity: string; amount: string; lines: number } | null>(null);
  const [topItems, setTopItems] = useState<TopPurchasedItem[]>([]);
  const [topTotals, setTopTotals] = useState<{ quantity: string; amount: string } | null>(null);

  const activeMeta = useMemo(() => REPORTS.find((r) => r.id === activeId) || null, [activeId]);

  const loadReport = useCallback(async (reportId: ReportId, p: PurchaseReportUiParams) => {
    setLoading(true);
    setError('');
    const q = toApiQuery(p);
    try {
      if (reportId === 'price-movement') {
        const data = await purchaseReportsApi.priceMovement(q);
        setPriceItems(data.items || []);
        setMovementRows([]);
        setTopItems([]);
        setMovementTotals(null);
        setTopTotals(null);
      } else if (reportId === 'purchase-movement') {
        const data = await purchaseReportsApi.purchaseMovement(q);
        setMovementRows(data.rows || []);
        setMovementTotals(data.totals || null);
        setPriceItems([]);
        setTopItems([]);
        setTopTotals(null);
      } else if (reportId === 'purchase-returns-movement') {
        const data = await purchaseReportsApi.purchaseReturnsMovement(q);
        setMovementRows(data.rows || []);
        setMovementTotals(data.totals || null);
        setPriceItems([]);
        setTopItems([]);
        setTopTotals(null);
      } else {
        const data = await purchaseReportsApi.topPurchasedItems(q);
        setTopItems(data.items || []);
        setTopTotals(data.totals || null);
        setPriceItems([]);
        setMovementRows([]);
        setMovementTotals(null);
      }
      setShowContent(true);
    } catch (e) {
      setError(e instanceof ApiRequestError ? e.message : e instanceof Error ? e.message : String(e));
      setShowContent(true);
    } finally {
      setLoading(false);
    }
  }, []);

  const openCard = (id: ReportId) => {
    setActiveId(id);
    setParams(null);
    setParamsOpen(true);
    setShowContent(false);
    setError('');
  };

  const handleParamsSubmit = (p: PurchaseReportUiParams) => {
    if (!activeId) return;
    setParams(p);
    setParamsOpen(false);
    void loadReport(activeId, p);
  };

  const resetAll = () => {
    setActiveId(null);
    setParamsOpen(false);
    setShowContent(false);
    setParams(null);
    setError('');
    setPriceItems([]);
    setMovementRows([]);
    setTopItems([]);
    setMovementTotals(null);
    setTopTotals(null);
  };

  return (
    <div className={cn('space-y-6 flex-1 font-sans', isAr && 'rtl font-[Cairo]')} dir={isAr ? 'rtl' : 'ltr'}>
      {paramsOpen && activeMeta && (
        <PurchaseReportParamsPopup
          lang={lang}
          reportTitle={isAr ? activeMeta.titleAr : activeMeta.titleEn}
          products={products}
          suppliers={suppliers}
          systemMeta={systemMeta}
          onClose={() => {
            setParamsOpen(false);
            if (!showContent) setActiveId(null);
          }}
          onSubmit={handleParamsSubmit}
        />
      )}

      <div className="bg-white shadow-sm border border-gray-300 rounded-[12px] h-[76px] pt-[9px] pb-[9px] px-[10px] my-0 -mx-[8px]">
        <div className="flex items-center justify-between h-full gap-4">
          <div className="space-y-0.5 overflow-hidden text-left rtl:text-right min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate">
              <FileBarChart2 className="w-5 h-5 text-orange-500 shrink-0" />
              <span className="truncate">
                {showContent && activeMeta
                  ? isAr
                    ? activeMeta.titleAr
                    : activeMeta.titleEn
                  : isAr
                    ? 'تقارير المشتريات'
                    : 'Purchase Reports'}
              </span>
              {loading && <Loader2 className="w-4 h-4 animate-spin text-orange-500" />}
            </h2>
            <p className="text-[10px] sm:text-xs text-slate-500 truncate">
              {showContent && activeMeta
                ? isAr
                  ? activeMeta.descAr
                  : activeMeta.descEn
                : isAr
                  ? 'التقارير والإحصائيات والتحليلات لعمليات المشتريات'
                  : 'Reports, statistics and analysis for purchase operations'}
            </p>
          </div>
          {activeId && (
            <div className="flex flex-col items-stretch gap-1.5 shrink-0 min-w-[150px] h-[70px]">
              <button
                type="button"
                onClick={resetAll}
                className="px-4 h-[32px] flex items-center justify-center gap-2 border border-red-200 text-red-500 bg-red-50/50 hover:bg-red-50 rounded-[8px] text-[12px] font-black transition cursor-pointer mt-[2px] -mb-[2px]"
              >
                <ChevronLeft size={14} strokeWidth={2.5} />
                <span className="whitespace-nowrap">{isAr ? 'الغاء ورجوع' : 'Cancel & Return'}</span>
              </button>
              {showContent && (
                <button
                  type="button"
                  onClick={() => setParamsOpen(true)}
                  className="px-4 h-[32px] flex items-center justify-center bg-[#FF6900] text-white hover:bg-[#e05d00] rounded-[8px] text-[12px] font-black transition cursor-pointer shadow-sm -mt-[1px]"
                >
                  <span className="whitespace-nowrap">{isAr ? 'عرض معاملات التقرير' : 'Report Parameters'}</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="mt-8 flex-1">
        {showContent && activeId ? (
          activeId === 'price-movement' ? (
            <ItemPriceMovementReport lang={lang} items={priceItems} loading={loading} error={error} />
          ) : activeId === 'top-purchased-items' ? (
            <TopPurchasedTable isAr={isAr} items={topItems} totals={topTotals} loading={loading} error={error} />
          ) : (
            <MovementTable isAr={isAr} rows={movementRows} totals={movementTotals} loading={loading} error={error} />
          )
        ) : (
          <div className="-mx-[8px]">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
              {REPORTS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => openCard(r.id)}
                  className="bg-white border border-gray-300 hover:border-orange-300 rounded-[8px] p-5 text-left rtl:text-right flex items-start gap-4 transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md hover:-translate-y-0.5 group"
                >
                  <div className="p-3 bg-orange-50 text-orange-500 rounded-[8px] shrink-0 group-hover:bg-orange-500 group-hover:text-white transition-colors">
                    <r.icon size={24} />
                  </div>
                  <div className="space-y-1 flex-1 min-w-0">
                    <h4 className="text-sm font-black text-[#0a1945] truncate">{isAr ? r.titleAr : r.titleEn}</h4>
                    <p className="text-[11px] text-slate-500 leading-relaxed font-medium whitespace-normal line-clamp-2">
                      {isAr ? r.descAr : r.descEn}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
