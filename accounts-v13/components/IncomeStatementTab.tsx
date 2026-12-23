import React, { useEffect, useMemo, useState } from 'react';
import {
  TrendingUp,
  Download,
  Printer,
  ArrowUpRight,
  ArrowDownRight,
  CircleCheck,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { fetchIncomeStatementReport } from '@/lib/canvas/accountingPersistence';
import { fetchBranches } from '@/lib/api/branches';
import { whenCanvasAuthReady } from '@/lib/canvas/waitAuth';

type Lang = 'ar' | 'en';

type NamedAmount = {
  code?: string;
  nameAr: string;
  nameEn: string;
  amount: number;
};

const REVENUES: NamedAmount[] = [];

const COGS: NamedAmount[] = [];

const EXPENSES: NamedAmount[] = [];

const OTHER_ITEMS: NamedAmount[] = [];

export function IncomeStatementTab({ lang }: { lang: Lang }) {
  const isAr = lang === 'ar';
  const allBranchesLabel = isAr ? 'كل الفروع' : 'All Branches';
  const [branch, setBranch] = useState(allBranchesLabel);
  const [branchNames, setBranchNames] = useState<string[]>([]);
  const [fromDate, setFromDate] = useState('2026-09-01');
  const [toDate, setToDate] = useState(new Date().toISOString().split('T')[0]);
  const [revenues, setRevenues] = useState<NamedAmount[]>(REVENUES);
  const [expenses, setExpenses] = useState<NamedAmount[]>(EXPENSES);
  const [cogs] = useState<NamedAmount[]>(COGS);
  const [otherItems] = useState<NamedAmount[]>(OTHER_ITEMS);

  const branchFilterOptions = useMemo(
    () => [allBranchesLabel, ...branchNames],
    [allBranchesLabel, branchNames],
  );

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const branches = await fetchBranches().catch(() => []);
        if (cancelled) return;
        const names = (Array.isArray(branches) ? branches : [])
          .filter((b) => b.is_active !== false)
          .map((b) => (isAr ? b.name_ar || b.name_en : b.name_en || b.name_ar) || b.code)
          .filter(Boolean);
        setBranchNames(names);
      } catch (err) {
        console.error(err);
      }
    };
    const stop = whenCanvasAuthReady('mahaly-accounts-auth-ready', () => {
      void run();
    });
    return () => {
      cancelled = true;
      stop();
    };
  }, [isAr]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await fetchIncomeStatementReport({ from_date: fromDate, to_date: toDate });
        if (cancelled) return;
        setRevenues(
          ((data.revenues as any[]) || []).map((r) => ({
            code: String(r.code || ''),
            nameAr: String(r.name_ar || ''),
            nameEn: String(r.name_ar || ''),
            amount: Number(r.amount) || 0,
          })),
        );
        setExpenses(
          ((data.expenses as any[]) || []).map((r) => ({
            code: String(r.code || ''),
            nameAr: String(r.name_ar || ''),
            nameEn: String(r.name_ar || ''),
            amount: Number(r.amount) || 0,
          })),
        );
      } catch (err) {
        console.error(err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [fromDate, toDate]);

  const totalRevenue = revenues.reduce((sum, row) => sum + row.amount, 0);
  const totalCogs = cogs.reduce((sum, row) => sum + row.amount, 0);
  const grossProfit = totalRevenue - totalCogs;
  const grossMarginPct = totalRevenue > 0 ? ((grossProfit / totalRevenue) * 100).toFixed(1) : '0';
  const totalExpenses = expenses.reduce((sum, row) => sum + row.amount, 0);
  const operatingProfit = grossProfit - totalExpenses;
  const netProfit =
    operatingProfit + otherItems.reduce((sum, row) => sum + row.amount, 0);
  const netMarginPct = totalRevenue > 0 ? ((netProfit / totalRevenue) * 100).toFixed(1) : '0';

  const onPrint = () => {
    window.print();
  };

  const onExportCsv = () => {
    const header = isAr
      ? `البند المحاسبي,القيمة (ج.م)\n`
      : `Item,Amount (EGP)\n`;
    let body = `"${isAr ? 'إجمالي الإيرادات' : 'Total Revenue'}",${totalRevenue}\n`;
    body += `"${isAr ? 'تكلفة المبيعات' : 'COGS'}",${totalCogs}\n`;
    body += `"${isAr ? 'مجمل الربح' : 'Gross Profit'}",${grossProfit}\n`;
    body += `"${isAr ? 'إجمالي المصروفات التشغيلية' : 'Operating Expenses'}",${totalExpenses}\n`;
    body += `"${isAr ? 'صافي الربح النهائي' : 'Net Profit'}",${netProfit}\n`;
    const blob = new Blob(['\uFEFF' + header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.setAttribute('download', `income_statement_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div
      className={cn('space-y-4 flex-1', isAr ? 'rtl font-[Cairo]' : 'ltr')}
      dir={isAr ? 'rtl' : 'ltr'}
    >
      <div className="bg-white shadow-xs border border-gray-300 rounded-[12px] h-[76px] pt-[9px] pb-[9px] px-[12px] my-0 -mx-[8px]">
        <div className="flex items-center justify-between h-full gap-4">
          <div className="space-y-0.5 overflow-hidden text-left rtl:text-right">
            <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate">
              <TrendingUp className="w-5 h-5 text-[#FF6900] shrink-0" />
              <span className="truncate">
                {isAr ? 'قائمة الدخل (الأرباح والخسائر)' : 'Income Statement'}
              </span>
            </h2>
            <p className="text-[10px] sm:text-xs text-slate-500 truncate">
              {isAr
                ? 'تقرير نتائج الأعمال والإيرادات والمصروفات وصافي الربح/الخسارة عن الفترة'
                : 'Comprehensive Profit & Loss report showing revenues, cost of goods sold, expenses & net profit'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onExportCsv}
              className="h-8 px-3 border border-gray-300 hover:bg-slate-50 rounded-[8px] text-slate-700 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
            >
              <Download size={13} />
              <span>{isAr ? 'تصدير CSV' : 'Export CSV'}</span>
            </button>
            <button
              type="button"
              onClick={onPrint}
              className="h-8 px-4 bg-[#FF6900] hover:bg-[#e05d00] text-white rounded-[8px] text-xs font-black flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
            >
              <Printer size={13} />
              <span>{isAr ? 'طباعة قائمة الدخل' : 'Print Statement'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white p-3 rounded-[10px] border border-gray-200 shadow-2xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            <label className="text-[11px] font-bold text-slate-700 mb-1 block">
              {isAr ? 'الفرع:' : 'Branch:'}
            </label>
            <select
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              className="w-full bg-slate-50 border border-gray-300 rounded-[8px] p-2 text-xs font-bold text-slate-700 outline-none focus:border-[#FF6900]"
            >
              {branchFilterOptions.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[11px] font-bold text-slate-700 mb-1 block">
              {isAr ? 'من تاريخ:' : 'From Date:'}
            </label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full bg-slate-50 border border-gray-300 rounded-[8px] p-1.5 text-xs font-mono font-bold outline-none focus:border-[#FF6900]"
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-slate-700 mb-1 block">
              {isAr ? 'إلى تاريخ:' : 'To Date:'}
            </label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full bg-slate-50 border border-gray-300 rounded-[8px] p-1.5 text-xs font-mono font-bold outline-none focus:border-[#FF6900]"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="bg-white p-3 rounded-[10px] border border-gray-200 shadow-2xs">
          <div className="flex items-center justify-between text-gray-500 mb-1">
            <span className="text-[10px] font-bold">
              {isAr ? 'صافي المبيعات والإيراد' : 'Net Revenues'}
            </span>
            <ArrowUpRight size={14} className="text-emerald-500" />
          </div>
          <div className="text-base font-black text-slate-900 font-mono">
            {totalRevenue.toLocaleString()}{' '}
            <span className="text-[9px] text-gray-400">ج.م</span>
          </div>
        </div>
        <div className="bg-white p-3 rounded-[10px] border border-gray-200 shadow-2xs">
          <div className="flex items-center justify-between text-gray-500 mb-1">
            <span className="text-[10px] font-bold">
              {isAr ? 'تكلفة المبيعات (COGS)' : 'Cost of Goods Sold'}
            </span>
            <ArrowDownRight size={14} className="text-red-500" />
          </div>
          <div className="text-base font-black text-red-700 font-mono">
            {totalCogs.toLocaleString()}{' '}
            <span className="text-[9px] text-gray-400">ج.م</span>
          </div>
        </div>
        <div className="bg-white p-3 rounded-[10px] border border-gray-200 shadow-2xs">
          <div className="flex items-center justify-between text-gray-500 mb-1">
            <span className="text-[10px] font-bold">
              {isAr ? 'مجمل الربح التجاري' : 'Gross Profit'}
            </span>
            <span className="text-[10px] font-mono font-bold text-blue-600">{grossMarginPct}%</span>
          </div>
          <div className="text-base font-black text-blue-700 font-mono">
            {grossProfit.toLocaleString()}{' '}
            <span className="text-[9px] text-gray-400">ج.م</span>
          </div>
        </div>
        <div className="p-3 rounded-[10px] border bg-emerald-50 border-emerald-200 text-emerald-950 shadow-2xs">
          <div className="flex items-center justify-between text-emerald-800 mb-1">
            <span className="text-[10px] font-bold">
              {isAr ? 'صافي الربح للفترة' : 'Net Profit'}
            </span>
            <span className="text-[10px] font-mono font-black text-emerald-700">{netMarginPct}%</span>
          </div>
          <div className="text-base font-black text-emerald-700 font-mono">
            +{netProfit.toLocaleString()}{' '}
            <span className="text-[9px] text-emerald-600 font-bold">ج.م</span>
          </div>
          <span className="text-[9px] text-emerald-800 font-bold block mt-0.5">
            {isAr ? 'أداء مالي إيجابي ورابح' : 'Profitable performance'}
          </span>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-[12px] shadow-2xs overflow-hidden">
        <div className="p-3.5 bg-slate-100 border-b border-gray-200 flex items-center justify-between">
          <span className="font-bold text-xs text-slate-800">
            {isAr
              ? `قائمة الدخل التفصيلية للفترة من ${fromDate} إلى ${toDate}`
              : `Detailed Income Statement (${fromDate} to ${toDate})`}
          </span>
          <span className="text-[11px] font-mono text-gray-500 font-bold">{branch}</span>
        </div>

        <div className="divide-y divide-gray-200">
          <div className="p-3 space-y-2">
            <div className="flex items-center justify-between text-xs font-black text-slate-900">
              <span className="text-[#FF6900]">
                {isAr ? '1. الإيرادات التشغيلية والمبيعات' : '1. Operating Revenues'}
              </span>
              <span className="font-mono text-emerald-700 font-black">
                {totalRevenue.toLocaleString()} ج.م
              </span>
            </div>
            <div className="space-y-1 pr-4 rtl:pr-4 ltr:pl-4">
              {revenues.map((row, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between text-xs text-slate-700 py-0.5"
                >
                  <span className="flex items-center gap-2">
                    <span className="text-gray-400 font-mono text-[10px]">{row.code || '-'}</span>
                    <span>{isAr ? row.nameAr : row.nameEn}</span>
                  </span>
                  <span className="font-mono font-bold text-slate-800">
                    {row.amount.toLocaleString()} ج.م
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3 space-y-2 bg-slate-50/50">
            <div className="flex items-center justify-between text-xs font-black text-slate-900">
              <span className="text-red-700">
                {isAr
                  ? '2. تكلفة البضاعة المباعة (المشتريات والمخزون)'
                  : '2. Cost of Goods Sold (COGS)'}
              </span>
              <span className="font-mono text-red-700 font-black">
                ({totalCogs.toLocaleString()}) ج.م
              </span>
            </div>
            <div className="space-y-1 pr-4 rtl:pr-4 ltr:pl-4">
              {cogs.map((row, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between text-xs text-slate-700 py-0.5"
                >
                  <span>{isAr ? row.nameAr : row.nameEn}</span>
                  <span className="font-mono font-bold text-slate-800">
                    {row.amount.toLocaleString()} ج.م
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3 bg-blue-50/60 flex items-center justify-between text-xs font-black text-blue-950 border-y border-blue-200">
            <span>
              {isAr
                ? 'مجمل الربح (إجمالي الإيرادات - تكلفة المبيعات):'
                : 'Gross Profit (Revenues - COGS):'}
            </span>
            <span className="font-mono text-blue-900 text-sm">
              {grossProfit.toLocaleString()} ج.م ({grossMarginPct}%)
            </span>
          </div>

          <div className="p-3 space-y-2">
            <div className="flex items-center justify-between text-xs font-black text-slate-900">
              <span className="text-amber-800">
                {isAr
                  ? '3. المصروفات التشغيلية والعمومية والإدارية'
                  : '3. Operating & Administrative Expenses'}
              </span>
              <span className="font-mono text-amber-900 font-black">
                ({totalExpenses.toLocaleString()}) ج.م
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 pr-4 rtl:pr-4 ltr:pl-4">
              {expenses.map((row, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between text-xs text-slate-700 py-0.5 border-b border-dashed border-gray-100"
                >
                  <span className="truncate">{isAr ? row.nameAr : row.nameEn}</span>
                  <span className="font-mono font-bold text-slate-800 shrink-0">
                    {row.amount.toLocaleString()} ج.م
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3 bg-slate-100/70 flex items-center justify-between text-xs font-black text-slate-900 border-y border-gray-200">
            <span>
              {isAr
                ? 'صافي الربح التشغيلي قبل الإيرادات والمصروفات الأخرى:'
                : 'Operating Profit Before Other Items:'}
            </span>
            <span className="font-mono text-slate-900 text-sm">
              {operatingProfit.toLocaleString()} ج.م
            </span>
          </div>

          <div className="p-3 space-y-1">
            <div className="text-[11px] font-bold text-gray-500 mb-1">
              {isAr ? '4. بنود أخرى والضرائب:' : '4. Other Items & Taxes:'}
            </div>
            <div className="space-y-1 pr-4 rtl:pr-4 ltr:pl-4">
              {otherItems.map((row, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between text-xs text-slate-700 py-0.5"
                >
                  <span>{isAr ? row.nameAr : row.nameEn}</span>
                  <span className="font-mono font-bold text-slate-800">
                    {row.amount.toLocaleString()} ج.م
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-4 bg-emerald-100/70 flex items-center justify-between text-sm font-black text-emerald-950 border-t-2 border-emerald-400">
            <div className="flex items-center gap-2">
              <CircleCheck size={18} className="text-emerald-700" />
              <span>
                {isAr
                  ? 'صافي الربح النهائي للفترة (Net Profit):'
                  : 'Final Net Profit for the Period:'}
              </span>
            </div>
            <span className="font-mono text-emerald-900 text-base font-black">
              +{netProfit.toLocaleString()} ج.م ({netMarginPct}%)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
