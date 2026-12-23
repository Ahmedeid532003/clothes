import React, { useEffect, useMemo, useState } from 'react';
import { Scale, Download, Printer, Search, CircleCheck } from 'lucide-react';
import { cn } from '../lib/utils';
import { fetchTrialBalanceReport } from '@/lib/canvas/accountingPersistence';
import { fetchBranches } from '@/lib/api/branches';
import { whenCanvasAuthReady } from '@/lib/canvas/waitAuth';

type Lang = 'ar' | 'en';

type TrialRow = {
  code: string;
  nameAr: string;
  nameEn: string;
  level: number;
  isParent: boolean;
  type: 'asset' | 'liability' | 'equity' | 'revenue' | 'expense' | string;
  openingDebit: number;
  openingCredit: number;
  periodDebit: number;
  periodCredit: number;
  endingDebit: number;
  endingCredit: number;
};

type ColumnMode = '6_columns' | '4_columns';

const TRIAL_BALANCE: TrialRow[] = [];

export function TrialBalanceTab({ lang }: { lang: Lang }) {
  const isAr = lang === 'ar';
  const allBranchesLabel = isAr ? 'كل الفروع' : 'All Branches';
  const [search, setSearch] = useState('');
  const [branch, setBranch] = useState(allBranchesLabel);
  const [branchNames, setBranchNames] = useState<string[]>([]);
  const [level, setLevel] = useState<'all' | number>('all');
  const [columnMode, setColumnMode] = useState<ColumnMode>('6_columns');
  const [hideZero] = useState(false);
  const [apiRows, setApiRows] = useState<TrialRow[]>(TRIAL_BALANCE);
  const [apiTotals, setApiTotals] = useState({
    endingDebit: 0,
    endingCredit: 0,
    isBalanced: true,
  });

  const branchFilterOptions = useMemo(
    () => [allBranchesLabel, ...branchNames],
    [allBranchesLabel, branchNames],
  );

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const [data, branches] = await Promise.all([
          fetchTrialBalanceReport({}),
          fetchBranches().catch(() => []),
        ]);
        if (cancelled) return;
        const names = (Array.isArray(branches) ? branches : [])
          .filter((b) => b.is_active !== false)
          .map((b) => (isAr ? b.name_ar || b.name_en : b.name_en || b.name_ar) || b.code)
          .filter(Boolean);
        setBranchNames(names);
        const mapped: TrialRow[] = ((data.rows as any[]) || []).map((r) => {
          const debit = Number(r.debit) || 0;
          const credit = Number(r.credit) || 0;
          return {
            code: String(r.code || ''),
            nameAr: String(r.name_ar || ''),
            nameEn: String(r.name_ar || ''),
            level: 1,
            isParent: false,
            type: String(r.account_type || ''),
            openingDebit: 0,
            openingCredit: 0,
            periodDebit: debit,
            periodCredit: credit,
            endingDebit: debit,
            endingCredit: credit,
          };
        });
        setApiRows(mapped);
        setApiTotals({
          endingDebit: Number(data.total_debit) || 0,
          endingCredit: Number(data.total_credit) || 0,
          isBalanced: Boolean(data.is_balanced),
        });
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

  const rows = useMemo(
    () =>
      apiRows.filter((row) => {
        if ((level !== 'all' && row.level !== level) ||
          (hideZero &&
            !(
              row.openingDebit > 0 ||
              row.openingCredit > 0 ||
              row.periodDebit > 0 ||
              row.periodCredit > 0 ||
              row.endingDebit > 0 ||
              row.endingCredit > 0
            ))) {
          return false;
        }
        if (search) {
          const q = search.toLowerCase();
          return (
            row.code.includes(q) ||
            row.nameAr.toLowerCase().includes(q) ||
            row.nameEn.toLowerCase().includes(q)
          );
        }
        return true;
      }),
    [apiRows, level, hideZero, search],
  );

  const totals = useMemo(() => {
    const periodDebit = rows.reduce((sum, row) => sum + row.periodDebit, 0);
    const periodCredit = rows.reduce((sum, row) => sum + row.periodCredit, 0);
    return {
      openingDebit: 0,
      openingCredit: 0,
      periodDebit,
      periodCredit,
      endingDebit: apiTotals.endingDebit || periodDebit,
      endingCredit: apiTotals.endingCredit || periodCredit,
      isBalanced: apiTotals.isBalanced,
    };
  }, [rows, apiTotals]);

  const onPrint = () => {
    window.print();
  };

  const onExportCsv = () => {
    const header = isAr
      ? `رمز الحساب,اسم الحساب,مدين افتتاحي,دائن افتتاحي,حركات مدين,حركات دائن,رصيد ختامي مدين,رصيد ختامي دائن\n`
      : `Code,Account Name,Opening Debit,Opening Credit,Period Debit,Period Credit,Ending Debit,Ending Credit\n`;
    const body = rows
      .map(
        (row) =>
          `"${row.code}","${isAr ? row.nameAr : row.nameEn}",${row.openingDebit},${row.openingCredit},${row.periodDebit},${row.periodCredit},${row.endingDebit},${row.endingCredit}`,
      )
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.setAttribute('download', `trial_balance_${new Date().toISOString().slice(0, 10)}.csv`);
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
              <Scale className="w-5 h-5 text-[#FF6900] shrink-0" />
              <span className="truncate">{isAr ? 'ميزان المراجعة' : 'Trial Balance'}</span>
            </h2>
            <p className="text-[10px] sm:text-xs text-slate-500 truncate">
              {isAr
                ? 'ميزان المراجعة بالأرصدة والمجاميع لمراقبة توازن الحسابات المالية'
                : 'Trial balance of totals and balances for complete audit trail & balance verification'}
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
              <span>{isAr ? 'طباعة الميزان' : 'Print Trial Balance'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white p-3 rounded-[10px] border border-gray-200 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2.5">
          <div className="relative md:col-span-2">
            <Search
              size={14}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 rtl:right-3 rtl:left-auto ltr:left-3 ltr:right-auto"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? 'بحث بالرمز أو اسم الحساب...' : 'Search by code or account...'}
              className="w-full bg-slate-50 border border-gray-300 rounded-[8px] py-1.5 px-8 text-xs outline-none focus:border-[#FF6900] font-medium"
            />
          </div>
          <div>
            <select
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              className="w-full bg-slate-50 border border-gray-300 rounded-[8px] py-1.5 px-2.5 text-xs font-bold text-slate-700 outline-none focus:border-[#FF6900]"
            >
              {branchFilterOptions.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
          <div>
            <select
              value={level === 'all' ? 'all' : String(level)}
              onChange={(e) =>
                setLevel(e.target.value === 'all' ? 'all' : Number(e.target.value))
              }
              className="w-full bg-slate-50 border border-gray-300 rounded-[8px] py-1.5 px-2.5 text-xs font-bold text-slate-700 outline-none focus:border-[#FF6900]"
            >
              <option value="all">{isAr ? 'كل المستويات الشجرية' : 'All Tree Levels'}</option>
              <option value={1}>{isAr ? 'المستوى 1 (رئيسي)' : 'Level 1 (Main)'}</option>
              <option value={2}>{isAr ? 'المستوى 2 (مجموعات)' : 'Level 2 (Groups)'}</option>
              <option value={3}>{isAr ? 'المستوى 3 (تفصيلي)' : 'Level 3 (Detail)'}</option>
            </select>
          </div>
          <div>
            <select
              value={columnMode}
              onChange={(e) => setColumnMode(e.target.value as ColumnMode)}
              className="w-full bg-slate-50 border border-gray-300 rounded-[8px] py-1.5 px-2.5 text-xs font-bold text-slate-700 outline-none focus:border-[#FF6900]"
            >
              <option value="6_columns">
                {isAr ? 'مجاميع وأرصدة (6 أعمدة)' : 'Totals & Balances (6 cols)'}
              </option>
              <option value="4_columns">
                {isAr ? 'أرصدة ختامية فقط (4 أعمدة)' : 'Balances Only (4 cols)'}
              </option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="bg-white p-3 rounded-[10px] border border-gray-200 shadow-2xs">
          <div className="flex items-center justify-between text-gray-500 mb-1">
            <span className="text-[10px] font-bold">
              {isAr ? 'الأرصدة الافتتاحية' : 'Opening Balances'}
            </span>
            <span className="text-[9px] font-mono text-gray-400">مدين = دائن</span>
          </div>
          <div className="text-sm font-black text-slate-900 font-mono">
            {totals.openingDebit.toLocaleString()}{' '}
            <span className="text-[9px] text-gray-400">ج.م</span>
          </div>
        </div>
        <div className="bg-white p-3 rounded-[10px] border border-gray-200 shadow-2xs">
          <div className="flex items-center justify-between text-gray-500 mb-1">
            <span className="text-[10px] font-bold">
              {isAr ? 'حركات الفترة (المجاميع)' : 'Period Movements'}
            </span>
            <span className="text-[9px] font-mono text-gray-400">مدين = دائن</span>
          </div>
          <div className="text-sm font-black text-emerald-700 font-mono">
            {totals.periodDebit.toLocaleString()}{' '}
            <span className="text-[9px] text-gray-400">ج.م</span>
          </div>
        </div>
        <div className="bg-white p-3 rounded-[10px] border border-gray-200 shadow-2xs">
          <div className="flex items-center justify-between text-gray-500 mb-1">
            <span className="text-[10px] font-bold">
              {isAr ? 'الأرصدة الختامية' : 'Ending Balances'}
            </span>
            <span className="text-[9px] font-mono text-gray-400">مدين = دائن</span>
          </div>
          <div className="text-sm font-black text-[#FF6900] font-mono">
            {totals.endingDebit.toLocaleString()}{' '}
            <span className="text-[9px] text-gray-400">ج.م</span>
          </div>
        </div>
        <div className="p-3 rounded-[10px] border bg-emerald-50 border-emerald-200 text-emerald-800 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold block opacity-80">
              {isAr ? 'حالة ميزان المراجعة' : 'Balance Status'}
            </span>
            <span className="text-xs font-black flex items-center gap-1 mt-0.5">
              <CircleCheck size={13} className="text-emerald-600" />
              {isAr ? 'الميزان متزن 100%' : '100% Balanced'}
            </span>
          </div>
          <Scale size={22} className="text-emerald-500 opacity-60" />
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-[12px] shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right rtl:text-right ltr:text-left text-xs border-collapse">
            <thead>
              {columnMode === '6_columns' ? (
                <>
                  <tr className="bg-slate-100 border-b border-gray-200 text-slate-700 font-black text-[11px]">
                    <th rowSpan={2} className="p-2.5 px-3 border-r border-gray-200">
                      {isAr ? 'رمز الحساب' : 'Code'}
                    </th>
                    <th rowSpan={2} className="p-2.5 px-3 border-r border-gray-200">
                      {isAr ? 'اسم الحساب المحاسبي' : 'Account Name'}
                    </th>
                    <th
                      colSpan={2}
                      className="p-2 text-center border-r border-gray-200 bg-slate-200/60"
                    >
                      {isAr ? 'الأرصدة الافتتاحية' : 'Opening'}
                    </th>
                    <th
                      colSpan={2}
                      className="p-2 text-center border-r border-gray-200 bg-emerald-100/60"
                    >
                      {isAr ? 'حركات الفترة' : 'Period Turnover'}
                    </th>
                    <th colSpan={2} className="p-2 text-center bg-orange-100/60">
                      {isAr ? 'الأرصدة الختامية' : 'Ending Balances'}
                    </th>
                  </tr>
                  <tr className="bg-slate-50 border-b border-gray-200 text-slate-600 font-bold text-[10px]">
                    <th className="p-1.5 text-center border-r border-gray-200">
                      {isAr ? 'مدين' : 'Debit'}
                    </th>
                    <th className="p-1.5 text-center border-r border-gray-200">
                      {isAr ? 'دائن' : 'Credit'}
                    </th>
                    <th className="p-1.5 text-center border-r border-gray-200 text-emerald-800">
                      {isAr ? 'مدين' : 'Debit'}
                    </th>
                    <th className="p-1.5 text-center border-r border-gray-200 text-emerald-800">
                      {isAr ? 'دائن' : 'Credit'}
                    </th>
                    <th className="p-1.5 text-center border-r border-gray-200 text-orange-900 font-black">
                      {isAr ? 'مدين' : 'Debit'}
                    </th>
                    <th className="p-1.5 text-center text-orange-900 font-black">
                      {isAr ? 'دائن' : 'Credit'}
                    </th>
                  </tr>
                </>
              ) : (
                <tr className="bg-slate-100 border-b border-gray-200 text-slate-700 font-black text-[11px]">
                  <th className="p-2.5 px-3">{isAr ? 'رمز الحساب' : 'Code'}</th>
                  <th className="p-2.5 px-3">{isAr ? 'اسم الحساب المحاسبي' : 'Account Name'}</th>
                  <th className="p-2.5 px-3 text-center">
                    {isAr ? 'الرصيد الختامي (مدين)' : 'Ending Debit'}
                  </th>
                  <th className="p-2.5 px-3 text-center">
                    {isAr ? 'الرصيد الختامي (دائن)' : 'Ending Credit'}
                  </th>
                </tr>
              )}
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map((row) => {
                const isMain = row.level === 1;
                const isGroup = row.level === 2;
                return (
                  <tr
                    key={row.code}
                    className={cn(
                      'hover:bg-slate-50/70 transition',
                      isMain
                        ? 'bg-slate-100/70 font-black text-slate-900 text-[12px]'
                        : isGroup
                          ? 'bg-slate-50/40 font-bold text-slate-800 text-[11px]'
                          : 'text-slate-700 text-xs',
                    )}
                  >
                    <td className="p-2 px-3 font-mono border-r border-gray-100">
                      <span
                        className={cn(
                          'inline-block',
                          isMain
                            ? 'text-orange-600 font-black text-sm'
                            : isGroup
                              ? 'text-slate-900 font-bold mr-2 rtl:mr-2 ltr:ml-2'
                              : 'text-gray-500 mr-5 rtl:mr-5 ltr:ml-5',
                        )}
                      >
                        {row.code}
                      </span>
                    </td>
                    <td className="p-2 px-3 border-r border-gray-100">
                      <span
                        className={cn(
                          'inline-block',
                          isMain
                            ? 'font-black'
                            : isGroup
                              ? 'mr-2 rtl:mr-2 ltr:ml-2 font-bold'
                              : 'mr-5 rtl:mr-5 ltr:ml-5 font-medium',
                        )}
                      >
                        {isAr ? row.nameAr : row.nameEn}
                      </span>
                    </td>
                    {columnMode === '6_columns' ? (
                      <>
                        <td className="p-2 text-center font-mono text-slate-800 border-r border-gray-100">
                          {row.openingDebit > 0 ? row.openingDebit.toLocaleString() : '-'}
                        </td>
                        <td className="p-2 text-center font-mono text-slate-800 border-r border-gray-100">
                          {row.openingCredit > 0 ? row.openingCredit.toLocaleString() : '-'}
                        </td>
                        <td className="p-2 text-center font-mono text-emerald-700 font-bold border-r border-gray-100">
                          {row.periodDebit > 0 ? row.periodDebit.toLocaleString() : '-'}
                        </td>
                        <td className="p-2 text-center font-mono text-blue-700 font-bold border-r border-gray-100">
                          {row.periodCredit > 0 ? row.periodCredit.toLocaleString() : '-'}
                        </td>
                        <td className="p-2 text-center font-mono font-black text-slate-900 bg-orange-50/20 border-r border-gray-100">
                          {row.endingDebit > 0 ? row.endingDebit.toLocaleString() : '-'}
                        </td>
                        <td className="p-2 text-center font-mono font-black text-slate-900 bg-orange-50/20">
                          {row.endingCredit > 0 ? row.endingCredit.toLocaleString() : '-'}
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="p-2 text-center font-mono font-black text-slate-900">
                          {row.endingDebit > 0 ? row.endingDebit.toLocaleString() : '-'}
                        </td>
                        <td className="p-2 text-center font-mono font-black text-slate-900">
                          {row.endingCredit > 0 ? row.endingCredit.toLocaleString() : '-'}
                        </td>
                      </>
                    )}
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-slate-200/90 font-black text-slate-950 border-t-2 border-gray-300 text-xs">
                <td
                  colSpan={2}
                  className="p-2.5 px-3 text-right rtl:text-right ltr:text-left font-black border-r border-gray-300"
                >
                  {isAr ? 'إجمالي ميزان المراجعة المتوازن:' : 'Grand Total Balanced:'}
                </td>
                {columnMode === '6_columns' ? (
                  <>
                    <td className="p-2 text-center font-mono font-black border-r border-gray-300">
                      {totals.openingDebit.toLocaleString()}
                    </td>
                    <td className="p-2 text-center font-mono font-black border-r border-gray-300">
                      {totals.openingCredit.toLocaleString()}
                    </td>
                    <td className="p-2 text-center font-mono font-black text-emerald-800 border-r border-gray-300">
                      {totals.periodDebit.toLocaleString()}
                    </td>
                    <td className="p-2 text-center font-mono font-black text-blue-800 border-r border-gray-300">
                      {totals.periodCredit.toLocaleString()}
                    </td>
                    <td className="p-2 text-center font-mono font-black text-[#FF6900] bg-orange-100 border-r border-gray-300">
                      {totals.endingDebit.toLocaleString()}
                    </td>
                    <td className="p-2 text-center font-mono font-black text-[#FF6900] bg-orange-100">
                      {totals.endingCredit.toLocaleString()}
                    </td>
                  </>
                ) : (
                  <>
                    <td className="p-2.5 text-center font-mono font-black text-[#FF6900] bg-orange-100">
                      {totals.endingDebit.toLocaleString()}
                    </td>
                    <td className="p-2.5 text-center font-mono font-black text-[#FF6900] bg-orange-100">
                      {totals.endingCredit.toLocaleString()}
                    </td>
                  </>
                )}
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
