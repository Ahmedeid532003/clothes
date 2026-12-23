/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * تقارير الموردين — واجهة Kipu مربوطة بالـ API / الداتابيز.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Banknote,
  Boxes,
  Building2,
  ChevronLeft,
  ClipboardList,
  Settings,
  Download,
  FileBarChart2,
  FileText,
  Filter,
  LayoutGrid,
  Loader2,
  Percent,
  Search,
  Table2,
  Tags,
  TrendingUp,
  Truck,
  X as XIcon,
  Phone,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '../lib/utils';
import { ApiRequestError } from '@/lib/api/errors';
import { ExportShareModal } from '@/lib/studioExportShare';
import {
  fetchSeasons,
  fetchSuppliers,
  type SeasonDto,
  type SupplierAccountStatement,
  type SupplierDto,
  type SupplierStatementRow,
} from '@/lib/api/inventory';
import {
  supplierReportsApi,
  type SupplierBalanceRow,
  type SupplierDiscountReportRow,
  type SupplierPaymentReportRow,
} from '@/lib/api/supplierReports';
import type { GeneralItemMovementReport } from '@/lib/api/generalItemMovement';
import type { PurchaseMovementRow } from '@/lib/api/purchaseReports';

type Lang = 'ar' | 'en';
type ReportId =
  | 'supplier-statement'
  | 'supplier-data-balances'
  | 'supplier-discounts'
  | 'purchases-returns-movement'
  | 'items-movement'
  | 'sale-discounts'
  | 'supplier-payments';

type UiParams = {
  supplierId: string;
  supplierLabel: string;
  seasonId: string;
  seasonLabel: string;
  fromDate: string;
  toDate: string;
  ignoreDates: boolean;
  showCountsOnly?: boolean;
  hideBranchBalances?: boolean;
  kind?: string;
};

const REPORTS: Array<{
  id: ReportId;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  icon: React.ElementType;
  needsSupplier?: boolean;
}> = [
  {
    id: 'supplier-statement',
    titleAr: 'كشف حساب مورد',
    titleEn: 'Supplier statement',
    descAr: 'حركة المشتريات والمرتجعات والخصومات والدفعات مع الرصيد الجاري',
    descEn: 'Purchases, returns, discounts, payments and running balance',
    icon: FileText,
    needsSupplier: true,
  },
  {
    id: 'supplier-data-balances',
    titleAr: 'تقرير بيانات وارصده الموردين',
    titleEn: 'Supplier data & balances',
    descAr: 'قائمة الموردين مع المدين والدائن والرصيد الحالي',
    descEn: 'Supplier list with debit, credit and current balance',
    icon: Building2,
  },
  {
    id: 'supplier-discounts',
    titleAr: 'تقرير خصم مورد',
    titleEn: 'Supplier discount report',
    descAr: 'إشعارات الخصم المرتبطة بحساب المورد',
    descEn: 'Discount notes posted to supplier accounts',
    icon: Percent,
  },
  {
    id: 'purchases-returns-movement',
    titleAr: 'تقرير حركه المشتريات ومردود المشتريات',
    titleEn: 'Purchases & returns movement',
    descAr: 'حركة فواتير الشراء والمرتجع حسب المورد والفترة',
    descEn: 'Purchase and return invoice lines by supplier/period',
    icon: Truck,
  },
  {
    id: 'items-movement',
    titleAr: 'تقرير مبيعات وحركه اصناف مورد',
    titleEn: 'Supplier items movement & sales',
    descAr: 'مشتريات ومرتجعات ومبيعات وأرصدة الفروع لكل صنف',
    descEn: 'Purchases, returns, sales and branch stock per item',
    icon: Boxes,
  },
  {
    id: 'sale-discounts',
    titleAr: 'خصومات الاوكازيون',
    titleEn: 'Okazion discounts',
    descAr: 'خصومات الأوكازيون المسجّلة على حساب المورد',
    descEn: 'Okazion discounts posted to supplier accounts',
    icon: Tags,
  },
  {
    id: 'supplier-payments',
    titleAr: 'دفعات الموردين',
    titleEn: 'Supplier payments',
    descAr: 'الدفعات المعتمدة نقداً وأوراق دفع',
    descEn: 'Approved cash and paper payments',
    icon: Banknote,
  },
];

function money(v: string | number | undefined, countsOnly?: boolean) {
  if (countsOnly) return '—';
  const n = Number(v || 0);
  if (!Number.isFinite(n)) return '—';
  return n.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

/** Blank when zero — matches statement screenshot cells. */
function moneyOrBlank(v: string | number | undefined) {
  const n = Number(v || 0);
  if (!Number.isFinite(n) || n === 0) return '';
  return n.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

function fmtDate(iso: string) {
  if (!iso) return '';
  const [y, m, d] = String(iso).slice(0, 10).split('-');
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

function supplierApiId(s: Record<string, any>) {
  const api = String(s.apiId || s.id || '').trim();
  if (api.includes('-') && api.length >= 30) return api;
  return String(s.apiId || '').trim();
}

function supplierLabel(s: Record<string, any>, isAr: boolean) {
  return String(
    s.name || s.name_ar || s.name_en || s.code || (isAr ? 'مورد' : 'Supplier'),
  );
}

function toSupplierOption(s: Record<string, any> | SupplierDto, isAr: boolean) {
  const id = supplierApiId(s as any) || String((s as any).id || '').trim();
  return { id, label: supplierLabel(s as any, isAr), code: String((s as any).code || '') };
}

type ParamsPopupProps = {
  lang: Lang;
  report: (typeof REPORTS)[number];
  suppliers: Array<Record<string, any>>;
  seasons: SeasonDto[];
  onClose: () => void;
  onSubmit: (p: UiParams) => void;
};

function SupplierReportParamsPopup({
  lang,
  report,
  suppliers,
  seasons,
  onClose,
  onSubmit,
}: ParamsPopupProps) {
  const isAr = lang === 'ar';
  const today = new Date().toISOString().slice(0, 10);
  const [supplierId, setSupplierId] = useState('');
  const [seasonId, setSeasonId] = useState('');
  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [ignoreDates, setIgnoreDates] = useState(true);
  const [showCountsOnly, setShowCountsOnly] = useState(false);
  const [hideBranchBalances, setHideBranchBalances] = useState(false);
  const [q, setQ] = useState('');
  const [liveSuppliers, setLiveSuppliers] = useState<SupplierDto[]>([]);
  const [loadingSuppliers, setLoadingSuppliers] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoadingSuppliers(true);
    void fetchSuppliers()
      .then((rows) => {
        if (!cancelled) setLiveSuppliers(Array.isArray(rows) ? rows : []);
      })
      .catch(() => {
        if (!cancelled) setLiveSuppliers([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingSuppliers(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const supplierOptions = useMemo(() => {
    const term = q.trim().toLowerCase();
    const fromProps = (suppliers || []).map((s) => toSupplierOption(s, isAr));
    const fromApi = liveSuppliers.map((s) => toSupplierOption(s, isAr));
    const byId = new Map<string, { id: string; label: string; code: string }>();
    for (const row of [...fromApi, ...fromProps]) {
      if (!row.id) continue;
      if (!byId.has(row.id)) byId.set(row.id, row);
    }
    return [...byId.values()].filter(
      (s) =>
        !term ||
        s.label.toLowerCase().includes(term) ||
        s.code.toLowerCase().includes(term) ||
        s.id.toLowerCase().includes(term),
    );
  }, [suppliers, liveSuppliers, isAr, q]);

  const selectedSupplier = supplierOptions.find((s) => s.id === supplierId);
  const selectedSeason = seasons.find((s) => s.id === seasonId);

  const submit = () => {
    if (report.needsSupplier && !supplierId) return;
    onSubmit({
      supplierId,
      supplierLabel: selectedSupplier?.label || '',
      seasonId,
      seasonLabel: selectedSeason?.name_ar || '',
      fromDate,
      toDate,
      ignoreDates,
      showCountsOnly,
      hideBranchBalances,
      kind: report.id === 'sale-discounts' ? 'okazion' : report.id === 'supplier-discounts' ? 'supplier' : '',
    });
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-white rounded-[8px] shadow-2xl w-[697px] max-w-[95vw] max-h-[90vh] overflow-hidden flex flex-col border border-gray-200"
        dir={isAr ? 'rtl' : 'ltr'}
      >
        <div className="bg-[#FF6900] h-[56px] px-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 bg-white/20 rounded-[8px] flex items-center justify-center shrink-0">
              <Filter size={18} className="text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[14px] font-black text-white leading-tight truncate">
                {isAr ? 'ادخل معاملات التقرير' : 'Enter report parameters'}
              </h2>
              <p className="text-[11px] font-bold text-white/90 truncate">
                {isAr ? report.titleAr : report.titleEn}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 hover:bg-black/10 rounded-lg text-white">
            <XIcon size={18} />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {report.id === 'items-movement' && (
            <div className="flex flex-col gap-2">
              <label className="flex items-center gap-2 h-[32px] px-3 bg-orange-50 border border-orange-100 rounded-[8px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={showCountsOnly}
                  onChange={(e) => setShowCountsOnly(e.target.checked)}
                  className="accent-[#FF6900]"
                />
                <span className="text-[11px] font-bold text-[#0a1945]">
                  {isAr ? 'عرض التقرير بالاعداد فقط بدون قيم' : 'Quantities only (hide values)'}
                </span>
              </label>
              <label className="flex items-center gap-2 h-[32px] px-3 bg-orange-50 border border-orange-100 rounded-[8px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={hideBranchBalances}
                  onChange={(e) => setHideBranchBalances(e.target.checked)}
                  className="accent-[#FF6900]"
                />
                <span className="text-[11px] font-bold text-[#0a1945]">
                  {isAr
                    ? 'عرض التقرير باجمالى الرصيد (بدون ارصدة الفروع)'
                    : 'Total balance only (hide branch columns)'}
                </span>
              </label>
            </div>
          )}

          <div className="rounded-xl border border-gray-300 bg-slate-50 p-3 space-y-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={ignoreDates}
                onChange={(e) => setIgnoreDates(e.target.checked)}
                className="accent-[#FF6900]"
              />
              <span className="text-[11px] font-bold text-slate-700">
                {isAr ? 'كل التواريخ (تجاهل نطاق التاريخ)' : 'All dates (ignore date range)'}
              </span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 mb-1 block">{isAr ? 'من تاريخ' : 'From'}</label>
                <input
                  type="date"
                  value={fromDate}
                  disabled={ignoreDates}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="w-full h-[38px] border border-gray-300 rounded-lg text-sm px-3 disabled:bg-gray-100"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 mb-1 block">{isAr ? 'الى تاريخ' : 'To'}</label>
                <input
                  type="date"
                  value={toDate}
                  disabled={ignoreDates}
                  onChange={(e) => setToDate(e.target.value)}
                  className="w-full h-[38px] border border-gray-300 rounded-lg text-sm px-3 disabled:bg-gray-100"
                />
              </div>
            </div>
          </div>

          {report.id !== 'supplier-data-balances' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-black text-slate-800 mb-1 block">
                  {isAr ? 'المورد' : 'Supplier'}
                  {report.needsSupplier ? ' *' : ''}
                </label>
                <div className="relative mb-1">
                  <Search size={13} className="absolute start-2 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder={isAr ? 'بحث…' : 'Search…'}
                    className="w-full h-8 ps-7 pe-2 text-xs border border-gray-300 rounded-lg"
                  />
                </div>
                <select
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  className="w-full h-10 border border-gray-300 rounded-lg text-xs font-bold px-2"
                >
                  <option value="">
                    {loadingSuppliers
                      ? isAr
                        ? 'جاري تحميل الموردين…'
                        : 'Loading suppliers…'
                      : report.needsSupplier
                        ? isAr
                          ? 'اختر المورد…'
                          : 'Select supplier…'
                        : isAr
                          ? 'كل الموردين'
                          : 'All suppliers'}
                  </option>
                  {supplierOptions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code ? `${s.code} — ${s.label}` : s.label}
                    </option>
                  ))}
                </select>
                {!loadingSuppliers && supplierOptions.length === 0 && (
                  <p className="text-[10px] text-red-500 font-bold mt-1">
                    {isAr ? 'لا يوجد موردون في النظام.' : 'No suppliers found.'}
                  </p>
                )}
              </div>
              <div>
                <label className="text-xs font-black text-slate-800 mb-1 block">{isAr ? 'الموسم' : 'Season'}</label>
                <select
                  value={seasonId}
                  onChange={(e) => setSeasonId(e.target.value)}
                  className="w-full h-10 border border-gray-300 rounded-lg text-xs font-bold px-2 mt-7 sm:mt-[28px]"
                >
                  <option value="">{isAr ? 'كل المواسم' : 'All seasons'}</option>
                  {seasons.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name_ar || s.name_en || s.code}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        <div className="h-[46px] px-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 h-[32px] border border-red-100 text-red-500 bg-red-50/50 rounded-[8px] text-[12px] font-bold"
          >
            {isAr ? 'الغاء ورجوع' : 'Cancel'}
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={report.needsSupplier && !supplierId}
            className="h-[32px] bg-[#FF6900] hover:bg-[#e05d00] disabled:opacity-50 text-white font-black px-8 rounded-[8px] text-[12px]"
          >
            {isAr ? 'عرض التقرير' : 'Show report'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function KpiCard({
  title,
  icon: Icon,
  leftLabel,
  leftValue,
  rightLabel,
  rightValue,
  accent,
}: {
  title: string;
  icon: React.ElementType;
  leftLabel: string;
  leftValue: string;
  rightLabel?: string;
  rightValue?: string;
  accent?: string;
}) {
  return (
    <div className="bg-white border border-gray-300 hover:border-orange-300 rounded-[12px] h-[84px] p-3 flex items-center gap-3 shadow-sm relative">
      <div className="w-10 h-10 bg-orange-50 text-orange-500 rounded-xl flex items-center justify-center shrink-0">
        <Icon size={20} />
      </div>
      <div className="flex-1 min-w-0">
        <h4 className="text-[11px] font-semibold text-[#141313] mb-1.5 truncate">{title}</h4>
        <div className="flex items-center gap-3">
          <div className="flex flex-col leading-none">
            <span className="text-[10px] font-bold text-slate-400 mb-1">{leftLabel}</span>
            <span className="text-[13px] font-black text-slate-800">{leftValue}</span>
          </div>
          {rightLabel != null && (
            <>
              <div className="w-px h-6 bg-slate-200" />
              <div className="flex flex-col leading-none">
                <span className="text-[10px] font-bold text-slate-400 mb-1">{rightLabel}</span>
                <span className="text-[13px] font-black text-slate-800">{rightValue}</span>
              </div>
            </>
          )}
        </div>
      </div>
      {accent != null && (
        <span className="absolute top-2 end-3 text-lg font-black text-orange-600">{accent}</span>
      )}
    </div>
  );
}

function rowPayment(r: SupplierStatementRow) {
  return Number(r.payment_cash || 0) + Number(r.payment_papers || 0);
}

function StatementResult({
  lang,
  data,
}: {
  lang: Lang;
  data: SupplierAccountStatement;
}) {
  const isAr = lang === 'ar';
  const s = data.summary;
  const credit = Number(s.closing_balance || 0) >= 0;
  const [view, setView] = useState<'table' | 'cards'>('table');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [exportOpen, setExportOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return data.rows;
    return data.rows.filter((r) =>
      [r.document_code, r.transaction_label, r.notes, r.date, r.season_name]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [data.rows, search]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize) || 1);
  const pageRows = filtered.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    setPage(1);
  }, [search, pageSize]);

  const th = 'p-2 border border-gray-300 text-center whitespace-nowrap';
  const td = 'p-2.5 border-r border-gray-300 text-center whitespace-nowrap font-mono text-[13px]';

  return (
    <div className="flex flex-col gap-5 -mx-[8px]">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title={isAr ? 'المشتريات' : 'Purchases'}
          icon={ClipboardList}
          leftLabel={isAr ? 'وارد' : 'In'}
          leftValue={money(s.columns?.purchases_total)}
          rightLabel={isAr ? 'خصم' : 'Disc.'}
          rightValue={money(s.columns?.purchases_discount)}
          accent={money(s.columns?.purchases_net)}
        />
        <KpiCard
          title={isAr ? 'مرتد مشتريات' : 'Returns'}
          icon={Banknote}
          leftLabel={isAr ? 'مرتجع' : 'Return'}
          leftValue={money(s.columns?.returns_total)}
          rightLabel={isAr ? 'خصم' : 'Disc.'}
          rightValue={money(s.columns?.returns_discount)}
          accent={money(s.columns?.returns_net)}
        />
        <KpiCard
          title={isAr ? 'اجمالى الخصومات' : 'Discounts'}
          icon={Percent}
          leftLabel={isAr ? 'اوكازيون' : 'Okazion'}
          leftValue={money(s.columns?.okazion_discount)}
          rightLabel={isAr ? 'صافي بعد خصم' : 'Net after'}
          rightValue={money(s.net_after_returns_discount)}
          accent={money(s.columns?.okazion_discount)}
        />
        <KpiCard
          title={isAr ? 'اجمالى الدفعات' : 'Payments'}
          icon={TrendingUp}
          leftLabel={isAr ? 'نقدى' : 'Cash'}
          leftValue={money(s.columns?.payment_cash)}
          rightLabel={isAr ? 'اوراق' : 'Papers'}
          rightValue={money(s.columns?.payment_papers)}
          accent={money(s.net_payments)}
        />
        <div
          className={cn(
            'col-span-1 md:col-span-2 border-2 rounded-[12px] h-[84px] p-3 flex items-center gap-3',
            credit ? 'bg-emerald-50/20 border-emerald-400' : 'bg-red-50/20 border-red-400',
          )}
        >
          <div
            className={cn(
              'w-10 h-10 rounded-xl flex items-center justify-center',
              credit ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700',
            )}
          >
            <Tags size={20} />
          </div>
          <div className="flex-1">
            <h4 className="text-[12px] font-black">{isAr ? 'الرصيد الحالى' : 'Current balance'}</h4>
            <p className="text-[11px] font-bold text-slate-600">
              {s.balance_label} — {isAr ? 'مبيعات بتكلفة المورد' : 'Supplier cost sales'}:{' '}
              {money(s.actual_supplier_sales)}
            </p>
          </div>
          <span className={cn('text-xl font-black font-mono', credit ? 'text-emerald-600' : 'text-red-600')}>
            {money(s.closing_balance)} {isAr ? 'ج.م' : 'EGP'}
          </span>
        </div>
      </div>

      <div className="bg-white border border-gray-300 rounded-[8px] overflow-hidden shadow-sm flex flex-col min-h-[427px]">
        <div className="p-[5px] min-h-[43px] border-b border-[#eaeff2] bg-slate-50/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 w-full">
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="w-[32px] h-[32px] flex items-center justify-center text-orange-500 bg-white border border-gray-300 hover:border-orange-400 rounded-lg"
              title={isAr ? 'تخصيص الأعمدة' : 'Columns'}
            >
              <Settings size={15} />
            </button>
            <button
              type="button"
              onClick={() => setExportOpen(true)}
              className="w-[32px] h-[32px] flex items-center justify-center text-orange-500 bg-white border border-gray-300 hover:border-orange-400 rounded-lg"
              title={isAr ? 'تصدير' : 'Export'}
            >
              <Download size={15} />
            </button>
            <ExportShareModal
              isOpen={exportOpen}
              onClose={() => setExportOpen(false)}
              title={isAr ? 'كشف حساب المورد' : 'Supplier statement'}
              data={filtered as any}
              lang={isAr ? 'ar' : 'en'}
            />
            <button
              type="button"
              onClick={() => setView(view === 'table' ? 'cards' : 'table')}
              className="h-[32px] px-3 flex items-center gap-1.5 bg-white border border-gray-300 rounded-[8px] hover:border-orange-400 text-[11px] font-black"
            >
              {view === 'table' ? (
                <>
                  <LayoutGrid size={14} className="text-[#0a1945]" />
                  <span>{isAr ? 'بطاقات' : 'Cards'}</span>
                </>
              ) : (
                <>
                  <Table2 size={14} className="text-orange-500" />
                  <span>{isAr ? 'جدول' : 'Table'}</span>
                </>
              )}
            </button>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto flex-1 max-w-md justify-end">
            <button
              type="button"
              className="w-[32px] h-[32px] flex items-center justify-center rounded-[8px] border bg-white text-orange-500 border-gray-300 hover:border-orange-400"
              title={isAr ? 'بحث متقدم' : 'Advanced filter'}
            >
              <Filter size={15} />
            </button>
            <div className="relative flex-1 flex items-center max-w-[300px]">
              <Search
                size={14}
                className="absolute left-3 rtl:right-3 rtl:left-auto text-slate-400 pointer-events-none"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isAr ? 'البحث بالاسم، الكود، الباركود...' : 'Search by name, code...'}
                className="w-full text-xs p-2 pl-8 pr-8 rtl:pr-8 rtl:pl-8 bg-white border border-gray-300 rounded-[8px] outline-none focus:border-orange-400 h-[32px]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-3 rtl:left-3 rtl:right-auto text-slate-400 hover:text-orange-500"
                >
                  <XIcon size={13} />
                </button>
              )}
            </div>
          </div>
        </div>

        {view === 'table' ? (
          <div className="overflow-x-auto max-h-[520px]">
            <table
              dir={isAr ? 'rtl' : 'ltr'}
              className="w-full text-center border-collapse border border-gray-300 text-xs font-bold text-slate-700"
            >
              <thead className="sticky top-0 z-20">
                <tr className="bg-slate-100 border-b border-gray-300">
                  <th rowSpan={2} className={th}>
                    {isAr ? 'تاريخ' : 'Date'}
                  </th>
                  <th rowSpan={2} className={th}>
                    {isAr ? 'رقم المستند' : 'Doc No.'}
                  </th>
                  <th rowSpan={2} className={th}>
                    {isAr ? 'نوع الحركه' : 'Type'}
                  </th>
                  <th colSpan={3} className={th}>
                    {isAr ? 'وارد' : 'Inward'}
                  </th>
                  <th colSpan={3} className={th}>
                    {isAr ? 'مرتد' : 'Return'}
                  </th>
                  <th rowSpan={2} className={th}>
                    {isAr ? 'خصومات' : 'Discounts'}
                  </th>
                  <th rowSpan={2} className={th}>
                    {isAr ? 'دفعات' : 'Payments'}
                  </th>
                  <th rowSpan={2} className={th}>
                    {isAr ? 'رصيد حالى' : 'Balance'}
                  </th>
                  <th rowSpan={2} className={th}>
                    {isAr ? 'ملاحظات' : 'Notes'}
                  </th>
                </tr>
                <tr className="bg-slate-50 border-b border-gray-300 text-[10px]">
                  <th className={th}>{isAr ? 'اجمالى' : 'Total'}</th>
                  <th className={th}>{isAr ? 'خصم' : 'Disc.'}</th>
                  <th className={th}>{isAr ? 'صافى' : 'Net'}</th>
                  <th className={th}>{isAr ? 'اجمالى' : 'Total'}</th>
                  <th className={th}>{isAr ? 'خصم' : 'Disc.'}</th>
                  <th className={th}>{isAr ? 'صافى' : 'Net'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-300">
                {pageRows.length === 0 ? (
                  <tr>
                    <td colSpan={13} className="p-8 text-slate-400 font-bold">
                      {isAr ? 'لا توجد قيود لهذه الفترة.' : 'No movements for this period.'}
                    </td>
                  </tr>
                ) : (
                  pageRows.map((r) => {
                    const pay = rowPayment(r);
                    return (
                      <tr key={r.id} className="hover:bg-slate-50 text-slate-700 border-b border-gray-300">
                        <td className={cn(td, 'text-slate-600')}>{fmtDate(r.date)}</td>
                        <td className={cn(td, 'font-black')}>
                          <button
                            type="button"
                            className="text-orange-500 hover:text-orange-600 hover:underline font-black cursor-pointer"
                          >
                            {r.document_code}
                          </button>
                        </td>
                        <td className={cn(td, 'font-sans text-slate-800')}>{r.transaction_label}</td>
                        <td className={cn(td, 'text-emerald-700 font-black')}>
                          {moneyOrBlank(r.purchases_total)}
                        </td>
                        <td className={cn(td, 'text-emerald-700 font-black')}>
                          {moneyOrBlank(r.purchases_discount)}
                        </td>
                        <td className={cn(td, 'text-emerald-700 font-black')}>
                          {moneyOrBlank(r.purchases_net)}
                        </td>
                        <td className={cn(td, 'text-red-700 font-black')}>
                          {moneyOrBlank(r.returns_total)}
                        </td>
                        <td className={cn(td, 'text-red-700 font-black')}>
                          {moneyOrBlank(r.returns_discount)}
                        </td>
                        <td className={cn(td, 'text-red-700 font-black')}>
                          {moneyOrBlank(r.returns_net)}
                        </td>
                        <td className={cn(td, 'text-slate-800')}>{moneyOrBlank(r.okazion_discount)}</td>
                        <td className={cn(td, 'text-slate-800')}>{moneyOrBlank(pay)}</td>
                        <td className={cn(td, 'text-slate-900 font-black text-[14px]')}>
                          {moneyOrBlank(r.balance)}
                        </td>
                        <td className={cn(td, 'font-sans text-[12px] text-slate-600 text-right pr-2')}>
                          {r.notes || ''}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 bg-slate-50/50">
            {pageRows.map((r) => (
              <div key={r.id} className="bg-white border border-gray-300 rounded-2xl p-4 text-xs font-bold space-y-2">
                <div className="flex justify-between border-b pb-2">
                  <span className="text-orange-500 font-black">{r.document_code}</span>
                  <span className="font-mono text-slate-500">{fmtDate(r.date)}</span>
                </div>
                <p className="text-slate-800 font-black">{r.transaction_label}</p>
                <div className="flex justify-between">
                  <span className="text-slate-500">{isAr ? 'رصيد' : 'Balance'}</span>
                  <span className="font-black">{money(r.balance)}</span>
                </div>
                {r.notes ? <p className="text-slate-500">{r.notes}</p> : null}
              </div>
            ))}
          </div>
        )}

        <div className="px-4 py-2 border-t border-black flex flex-col md:flex-row items-center justify-between gap-3 text-xs bg-slate-50/40 mt-auto rounded-b-[8px]">
          <div className="flex items-center gap-1.5 text-slate-500 font-bold">
            <span>{isAr ? 'عرض' : 'Show'}</span>
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="font-mono font-black bg-slate-200/50 border border-gray-300 rounded text-[#0a1945] h-[27px] w-[45px] text-xs"
            >
              {[5, 10, 25, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
            <span>{isAr ? 'من أصل' : 'of'}</span>
            <span className="font-mono font-black bg-orange-100/50 border border-orange-200 px-2 py-0.5 rounded text-[#f06424]">
              {filtered.length}
            </span>
          </div>
          <div className="flex items-center gap-1" dir="ltr">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="w-7 h-7 border border-gray-300 rounded-lg disabled:opacity-40 bg-white"
            >
              ‹
            </button>
            <span className="px-2 font-mono font-black text-[#0a1945]">
              {page}/{pageCount}
            </span>
            <button
              type="button"
              disabled={page >= pageCount}
              onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
              className="w-7 h-7 border border-gray-300 rounded-lg disabled:opacity-40 bg-white"
            >
              ›
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ItemsMovementResult({
  lang,
  data,
  countsOnly,
  hideBranches,
}: {
  lang: Lang;
  data: GeneralItemMovementReport;
  countsOnly?: boolean;
  hideBranches?: boolean;
}) {
  const isAr = lang === 'ar';
  const t = data.totals;
  const branches = hideBranches ? [] : data.branches || [];
  return (
    <div className="flex flex-col gap-5 -mx-[8px]">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title={isAr ? 'المشتريات' : 'Purchases'}
          icon={ClipboardList}
          leftLabel={isAr ? 'عدد' : 'Qty'}
          leftValue={money(t.purchased_qty)}
          rightLabel={isAr ? 'قيمه' : 'Value'}
          rightValue={money(t.purchased_value, countsOnly)}
        />
        <KpiCard
          title={isAr ? 'مردود مشتريات' : 'Returns'}
          icon={Banknote}
          leftLabel={isAr ? 'عدد' : 'Qty'}
          leftValue={money(t.return_qty)}
          rightLabel={isAr ? 'قيمه' : 'Value'}
          rightValue={money(t.return_value, countsOnly)}
        />
        <KpiCard
          title={isAr ? 'صافى مبيعات' : 'Net sales'}
          icon={TrendingUp}
          leftLabel={isAr ? 'عدد' : 'Qty'}
          leftValue={money(t.sold_qty)}
          rightLabel={isAr ? 'قيمه' : 'Value'}
          rightValue={money(t.sold_value, countsOnly)}
        />
        <KpiCard
          title={isAr ? 'رصيد حالى' : 'Balance'}
          icon={Tags}
          leftLabel={isAr ? 'عدد' : 'Qty'}
          leftValue={money(t.balance_qty)}
          rightLabel={isAr ? 'قيمه' : 'Value'}
          rightValue={money(t.balance_value, countsOnly)}
        />
      </div>
      <div className="bg-white border border-gray-300 rounded-[10px] overflow-hidden">
        <div className="overflow-x-auto max-h-[520px]">
          <table className="w-full text-xs font-bold border-collapse">
            <thead className="sticky top-0 bg-[#FF6900] text-white z-10">
              <tr>
                <th className="p-2 border border-orange-600">{isAr ? 'كود' : 'Code'}</th>
                <th className="p-2 border border-orange-600 min-w-[140px]">{isAr ? 'الصنف' : 'Item'}</th>
                <th className="p-2 border border-orange-600" colSpan={2}>
                  {isAr ? 'مشتريات' : 'Purchases'}
                </th>
                <th className="p-2 border border-orange-600" colSpan={2}>
                  {isAr ? 'مردود' : 'Returns'}
                </th>
                <th className="p-2 border border-orange-600" colSpan={2}>
                  {isAr ? 'مبيعات' : 'Sales'}
                </th>
                {branches.map((b) => (
                  <th key={b.branch_id} className="p-2 border border-orange-600 min-w-[80px]">
                    {b.branch_name}
                  </th>
                ))}
                <th className="p-2 border border-orange-600" colSpan={2}>
                  {isAr ? 'اجمالى الرصيد' : 'Balance'}
                </th>
              </tr>
              <tr className="bg-[#FF6900]">
                <th className="p-1 border border-orange-600" />
                <th className="p-1 border border-orange-600" />
                <th className="p-1 border border-orange-600">{isAr ? 'عدد' : 'Qty'}</th>
                <th className="p-1 border border-orange-600">{isAr ? 'قيمه' : 'Val'}</th>
                <th className="p-1 border border-orange-600">{isAr ? 'عدد' : 'Qty'}</th>
                <th className="p-1 border border-orange-600">{isAr ? 'قيمه' : 'Val'}</th>
                <th className="p-1 border border-orange-600">{isAr ? 'عدد' : 'Qty'}</th>
                <th className="p-1 border border-orange-600">{isAr ? 'قيمه' : 'Val'}</th>
                {branches.map((b) => (
                  <th key={`h-${b.branch_id}`} className="p-1 border border-orange-600">
                    {isAr ? 'رصيد' : 'Qty'}
                  </th>
                ))}
                <th className="p-1 border border-orange-600">{isAr ? 'عدد' : 'Qty'}</th>
                <th className="p-1 border border-orange-600">{isAr ? 'قيمه' : 'Val'}</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.length === 0 ? (
                <tr>
                  <td colSpan={10 + branches.length} className="p-8 text-center text-slate-400">
                    {isAr ? 'لا توجد أصناف.' : 'No items.'}
                  </td>
                </tr>
              ) : (
                data.rows.map((r) => (
                  <tr key={`${r.product_id}-${r.season_id}`} className="hover:bg-orange-50/40 border-b">
                    <td className="p-2 border border-gray-200 font-mono text-center">{r.product_code}</td>
                    <td className="p-2 border border-gray-200 text-start">{r.product_name}</td>
                    <td className="p-2 border border-gray-200 text-center">{money(r.purchased_qty)}</td>
                    <td className="p-2 border border-gray-200 text-center">
                      {money(r.purchased_value, countsOnly)}
                    </td>
                    <td className="p-2 border border-gray-200 text-center">{money(r.return_qty)}</td>
                    <td className="p-2 border border-gray-200 text-center">
                      {money(r.return_value, countsOnly)}
                    </td>
                    <td className="p-2 border border-gray-200 text-center">{money(r.sold_qty)}</td>
                    <td className="p-2 border border-gray-200 text-center">
                      {money(r.sold_value, countsOnly)}
                    </td>
                    {branches.map((b) => {
                      const hit = r.branch_stocks?.find((x) => x.branch_id === b.branch_id);
                      return (
                        <td key={b.branch_id} className="p-2 border border-gray-200 text-center">
                          {money(hit?.quantity || '0')}
                        </td>
                      );
                    })}
                    <td className="p-2 border border-gray-200 text-center font-black">{money(r.balance_qty)}</td>
                    <td className="p-2 border border-gray-200 text-center font-black">
                      {money(r.balance_value, countsOnly)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function SimpleTable({
  lang,
  columns,
  rows,
}: {
  lang: Lang;
  columns: Array<{ key: string; ar: string; en: string }>;
  rows: Array<Record<string, any>>;
}) {
  const isAr = lang === 'ar';
  return (
    <div className="bg-white border border-gray-300 rounded-[10px] overflow-hidden -mx-[8px]">
      <div className="overflow-x-auto max-h-[560px]">
        <table className="w-full text-xs font-bold border-collapse">
          <thead className="sticky top-0 bg-[#FF6900] text-white z-10">
            <tr>
              {columns.map((c) => (
                <th key={c.key} className="p-2 border border-orange-600">
                  {isAr ? c.ar : c.en}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="p-8 text-center text-slate-400">
                  {isAr ? 'لا توجد بيانات.' : 'No data.'}
                </td>
              </tr>
            ) : (
              rows.map((r, i) => (
                <tr key={r.id || i} className="hover:bg-orange-50/40 border-b">
                  {columns.map((c) => (
                    <td key={c.key} className="p-2 border border-gray-200 text-center">
                      {r[c.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

type Props = {
  lang?: Lang;
  suppliers?: Array<Record<string, any>>;
  products?: any[];
};

export function SupplierReportsTab({ lang = 'ar', suppliers = [] }: Props) {
  const isAr = lang === 'ar';
  const [activeId, setActiveId] = useState<ReportId | null>(null);
  const [paramsOpen, setParamsOpen] = useState(false);
  const [showContent, setShowContent] = useState(false);
  const [params, setParams] = useState<UiParams | null>(null);
  const [seasons, setSeasons] = useState<SeasonDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [statement, setStatement] = useState<SupplierAccountStatement | null>(null);
  const [itemsMov, setItemsMov] = useState<GeneralItemMovementReport | null>(null);
  const [balances, setBalances] = useState<SupplierBalanceRow[]>([]);
  const [balanceSummary, setBalanceSummary] = useState<any>(null);
  const [payments, setPayments] = useState<SupplierPaymentReportRow[]>([]);
  const [paymentSummary, setPaymentSummary] = useState<any>(null);
  const [discounts, setDiscounts] = useState<SupplierDiscountReportRow[]>([]);
  const [discountSummary, setDiscountSummary] = useState<any>(null);
  const [purchaseRows, setPurchaseRows] = useState<PurchaseMovementRow[]>([]);
  const [returnRows, setReturnRows] = useState<PurchaseMovementRow[]>([]);

  const activeMeta = useMemo(() => REPORTS.find((r) => r.id === activeId) || null, [activeId]);

  useEffect(() => {
    void fetchSeasons()
      .then(setSeasons)
      .catch(() => setSeasons([]));
  }, []);

  const loadReport = useCallback(async (reportId: ReportId, p: UiParams) => {
    setLoading(true);
    setError('');
    const from = p.ignoreDates ? undefined : p.fromDate;
    const to = p.ignoreDates ? undefined : p.toDate;
    try {
      if (reportId === 'supplier-statement') {
        const data = await supplierReportsApi.statement({
          supplier: p.supplierId,
          season: p.seasonId || undefined,
          from,
          to,
          view: 'detailed',
        });
        setStatement(data);
      } else if (reportId === 'items-movement') {
        const data = await supplierReportsApi.itemsMovement({
          supplier: p.supplierId || undefined,
          season: p.seasonId || undefined,
          date_from: from,
          date_to: to,
          valuation: 'purchase',
        });
        setItemsMov(data);
      } else if (reportId === 'supplier-data-balances') {
        const data = await supplierReportsApi.balances({});
        setBalances(data.rows || []);
        setBalanceSummary(data.summary);
      } else if (reportId === 'supplier-payments') {
        const data = await supplierReportsApi.payments({
          supplier: p.supplierId || undefined,
          from,
          to,
        });
        setPayments(data.rows || []);
        setPaymentSummary(data.summary);
      } else if (reportId === 'supplier-discounts' || reportId === 'sale-discounts') {
        const data = await supplierReportsApi.discounts({
          supplier: p.supplierId || undefined,
          season: p.seasonId || undefined,
          from,
          to,
          kind: reportId === 'sale-discounts' ? 'okazion' : 'supplier',
        });
        setDiscounts(data.rows || []);
        setDiscountSummary(data.summary);
      } else if (reportId === 'purchases-returns-movement') {
        const data = await supplierReportsApi.purchasesReturnsMovement({
          supplier: p.supplierId || undefined,
          seasons: p.seasonId || undefined,
          date_from: from,
          date_to: to,
        });
        setPurchaseRows(data.purchases);
        setReturnRows(data.returns);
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

  const resetAll = () => {
    setActiveId(null);
    setParamsOpen(false);
    setShowContent(false);
    setParams(null);
    setError('');
    setStatement(null);
    setItemsMov(null);
    setBalances([]);
    setPayments([]);
    setDiscounts([]);
    setPurchaseRows([]);
    setReturnRows([]);
  };

  return (
    <div className={cn('space-y-6 flex-1 font-sans', isAr && 'rtl font-[Cairo]')} dir={isAr ? 'rtl' : 'ltr'}>
      <AnimatePresence>
        {paramsOpen && activeMeta && (
          <SupplierReportParamsPopup
            lang={lang}
            report={activeMeta}
            suppliers={suppliers}
            seasons={seasons}
            onClose={() => {
              setParamsOpen(false);
              if (!showContent) setActiveId(null);
            }}
            onSubmit={(p) => {
              setParams(p);
              setParamsOpen(false);
              if (activeId) void loadReport(activeId, p);
            }}
          />
        )}
      </AnimatePresence>

      <div className="bg-white shadow-sm border border-gray-300 rounded-[12px] h-[76px] pt-[9px] pb-[9px] px-[10px] -mx-[8px]">
        <div className="flex items-center justify-between h-full gap-4">
          <div className="space-y-0.5 overflow-hidden min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate">
              <FileBarChart2 className="w-5 h-5 text-orange-500 shrink-0" />
              <span className="truncate">
                {showContent && activeMeta
                  ? isAr
                    ? activeMeta.titleAr
                    : activeMeta.titleEn
                  : isAr
                    ? 'تقارير الموردين'
                    : 'Supplier reports'}
              </span>
              {loading && <Loader2 className="w-4 h-4 animate-spin text-orange-500" />}
            </h2>
            <p className="text-[10px] sm:text-xs text-slate-500 truncate">
              {showContent && activeMeta
                ? isAr
                  ? activeMeta.descAr
                  : activeMeta.descEn
                : isAr
                  ? 'كشوف الحساب وحركة الأصناف والأرصدة والخصومات والدفعات'
                  : 'Statements, item movement, balances, discounts and payments'}
            </p>
          </div>
          {activeId && (
            <button
              type="button"
              onClick={resetAll}
              className="px-4 h-[32px] flex items-center gap-2 border border-red-200 text-red-500 bg-red-50/50 hover:bg-red-50 rounded-[8px] text-[12px] font-black shrink-0"
            >
              <ChevronLeft size={14} />
              {isAr ? 'الغاء ورجوع' : 'Back'}
            </button>
          )}
        </div>
      </div>

      {!showContent && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 -mx-[8px]">
          {REPORTS.map((r) => {
            const Icon = r.icon;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => openCard(r.id)}
                className="group text-start bg-white border border-gray-300 hover:border-orange-400 rounded-[12px] p-4 shadow-sm hover:shadow-md transition-all"
              >
                <div className="flex items-start gap-3">
                  <div className="p-3 bg-orange-50 text-orange-500 rounded-[8px] group-hover:bg-orange-500 group-hover:text-white transition-colors">
                    <Icon size={20} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-black text-slate-800 truncate">
                      {isAr ? r.titleAr : r.titleEn}
                    </h3>
                    <p className="text-[11px] text-slate-500 font-bold leading-relaxed mt-1 line-clamp-2">
                      {isAr ? r.descAr : r.descEn}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {showContent && error && (
        <div className="rounded-[8px] border border-red-200 bg-red-50 text-red-700 text-sm font-bold p-3 -mx-[8px]">
          {error}
        </div>
      )}

      {showContent && !error && activeId === 'supplier-statement' && statement && (
        <StatementResult lang={lang} data={statement} />
      )}
      {showContent && !error && activeId === 'items-movement' && itemsMov && (
        <ItemsMovementResult
          lang={lang}
          data={itemsMov}
          countsOnly={params?.showCountsOnly}
          hideBranches={params?.hideBranchBalances}
        />
      )}
      {showContent && !error && activeId === 'supplier-data-balances' && (
        <>
          {balanceSummary && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 -mx-[8px] mb-4">
              <KpiCard
                title={isAr ? 'اجمالى مدين' : 'Total debit'}
                icon={ClipboardList}
                leftLabel={isAr ? 'قيمة' : 'Amount'}
                leftValue={money(balanceSummary.debit_total)}
              />
              <KpiCard
                title={isAr ? 'اجمالى دائن' : 'Total credit'}
                icon={Banknote}
                leftLabel={isAr ? 'قيمة' : 'Amount'}
                leftValue={money(balanceSummary.credit_total)}
              />
              <KpiCard
                title={isAr ? 'صافي الارصدة' : 'Net balances'}
                icon={Tags}
                leftLabel={balanceSummary.balance_label}
                leftValue={money(balanceSummary.balance_total)}
              />
            </div>
          )}
          <SimpleTable
            lang={lang}
            columns={[
              { key: 'code', ar: 'كود', en: 'Code' },
              { key: 'name_ar', ar: 'المورد', en: 'Supplier' },
              { key: 'phone', ar: 'هاتف', en: 'Phone' },
              { key: 'group_ar', ar: 'مجموعة', en: 'Group' },
              { key: 'debit', ar: 'مدين', en: 'Debit' },
              { key: 'credit', ar: 'دائن', en: 'Credit' },
              { key: 'balance', ar: 'رصيد', en: 'Balance' },
              { key: 'balance_label', ar: 'حالة', en: 'Status' },
            ]}
            rows={balances.map((b) => ({
              ...b,
              debit: money(b.debit),
              credit: money(b.credit),
              balance: money(b.balance),
            }))}
          />
        </>
      )}
      {showContent &&
        !error &&
        (activeId === 'supplier-discounts' || activeId === 'sale-discounts') && (
          <>
            {discountSummary && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 -mx-[8px] mb-4">
                <KpiCard
                  title={isAr ? 'أوكازيون' : 'Okazion'}
                  icon={Tags}
                  leftLabel={isAr ? 'قيمة' : 'Amount'}
                  leftValue={money(discountSummary.okazion_total)}
                />
                <KpiCard
                  title={isAr ? 'خصم مورد' : 'Supplier disc.'}
                  icon={Percent}
                  leftLabel={isAr ? 'قيمة' : 'Amount'}
                  leftValue={money(discountSummary.supplier_discount_total)}
                />
                <KpiCard
                  title={isAr ? 'الاجمالى' : 'Total'}
                  icon={FileText}
                  leftLabel={isAr ? 'قيمة' : 'Amount'}
                  leftValue={money(discountSummary.grand_total)}
                />
              </div>
            )}
            <SimpleTable
              lang={lang}
              columns={[
                { key: 'date', ar: 'تاريخ', en: 'Date' },
                { key: 'document_code', ar: 'المستند', en: 'Doc' },
                { key: 'supplier_name', ar: 'المورد', en: 'Supplier' },
                { key: 'season_name', ar: 'الموسم', en: 'Season' },
                { key: 'kind_label', ar: 'النوع', en: 'Kind' },
                { key: 'amount', ar: 'المبلغ', en: 'Amount' },
              ]}
              rows={discounts.map((d) => ({ ...d, amount: money(d.amount) }))}
            />
          </>
        )}
      {showContent && !error && activeId === 'supplier-payments' && (
        <>
          {paymentSummary && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 -mx-[8px] mb-4">
              <KpiCard
                title={isAr ? 'نقدى' : 'Cash'}
                icon={Banknote}
                leftLabel={isAr ? 'قيمة' : 'Amount'}
                leftValue={money(paymentSummary.cash_total)}
              />
              <KpiCard
                title={isAr ? 'اوراق' : 'Papers'}
                icon={FileText}
                leftLabel={isAr ? 'قيمة' : 'Amount'}
                leftValue={money(paymentSummary.papers_total)}
              />
              <KpiCard
                title={isAr ? 'الاجمالى' : 'Total'}
                icon={TrendingUp}
                leftLabel={isAr ? 'قيمة' : 'Amount'}
                leftValue={money(paymentSummary.grand_total)}
              />
            </div>
          )}
          <SimpleTable
            lang={lang}
            columns={[
              { key: 'date', ar: 'تاريخ', en: 'Date' },
              { key: 'code', ar: 'كود', en: 'Code' },
              { key: 'supplier_name', ar: 'المورد', en: 'Supplier' },
              { key: 'payment_method', ar: 'الطريقة', en: 'Method' },
              { key: 'amount', ar: 'المبلغ', en: 'Amount' },
              { key: 'notes', ar: 'ملاحظات', en: 'Notes' },
            ]}
            rows={payments.map((p) => ({ ...p, amount: money(p.amount) }))}
          />
        </>
      )}
      {showContent && !error && activeId === 'purchases-returns-movement' && (
        <div className="space-y-6">
          <h3 className="text-sm font-black text-slate-800 -mx-[8px]">
            {isAr ? 'المشتريات' : 'Purchases'} ({purchaseRows.length})
          </h3>
          <SimpleTable
            lang={lang}
            columns={[
              { key: 'date_display', ar: 'تاريخ', en: 'Date' },
              { key: 'doc_number', ar: 'فاتورة', en: 'Invoice' },
              { key: 'name_ar', ar: 'الصنف', en: 'Item' },
              { key: 'quantity', ar: 'كمية', en: 'Qty' },
              { key: 'line_total', ar: 'قيمة', en: 'Amount' },
              { key: 'supplier_ar', ar: 'مورد', en: 'Supplier' },
            ]}
            rows={purchaseRows.map((r) => ({
              ...r,
              quantity: money(r.quantity),
              line_total: money(r.line_total),
            }))}
          />
          <h3 className="text-sm font-black text-slate-800 -mx-[8px]">
            {isAr ? 'مردود المشتريات' : 'Purchase returns'} ({returnRows.length})
          </h3>
          <SimpleTable
            lang={lang}
            columns={[
              { key: 'date_display', ar: 'تاريخ', en: 'Date' },
              { key: 'doc_number', ar: 'فاتورة', en: 'Invoice' },
              { key: 'name_ar', ar: 'الصنف', en: 'Item' },
              { key: 'quantity', ar: 'كمية', en: 'Qty' },
              { key: 'line_total', ar: 'قيمة', en: 'Amount' },
              { key: 'supplier_ar', ar: 'مورد', en: 'Supplier' },
            ]}
            rows={returnRows.map((r) => ({
              ...r,
              quantity: money(r.quantity),
              line_total: money(r.line_total),
            }))}
          />
        </div>
      )}
    </div>
  );
}
