import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Download,
  Printer,
  Search,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  CircleCheck,
} from 'lucide-react';
import { cn } from '../lib/utils';
import {
  loadChartOfAccounts,
  fetchGeneralLedgerReport,
} from '@/lib/canvas/accountingPersistence';
import { fetchBranches } from '@/lib/api/branches';
import { whenCanvasAuthReady } from '@/lib/canvas/waitAuth';

type Lang = 'ar' | 'en';

type LedgerAccount = {
  code: string;
  name: string;
  nature: 'debit' | 'credit';
  opening: number;
};

type LedgerMovement = {
  id: string;
  date: string;
  voucherNumber: string;
  referenceNo: string;
  branch: string;
  description: string;
  debit: number;
  credit: number;
  runningBalance: number;
  balanceType: 'debit' | 'credit';
};

const LEDGER_ACCOUNTS: LedgerAccount[] = [];

const LEDGER_MOVEMENTS: Record<string, LedgerMovement[]> = {};

const EMPTY_ACCOUNT: LedgerAccount = {
  code: '—',
  name: '—',
  nature: 'debit',
  opening: 0,
};

export function GeneralLedgerTab({ lang }: { lang: Lang }) {
  const isAr = lang === 'ar';
  const allBranchesLabel = isAr ? 'كل الفروع' : 'All Branches';
  const [accountCode, setAccountCode] = useState('');
  const [branch, setBranch] = useState(allBranchesLabel);
  const [branchNames, setBranchNames] = useState<string[]>([]);
  const [fromDate, setFromDate] = useState('2026-09-01');
  const [toDate, setToDate] = useState(new Date().toISOString().split('T')[0]);
  const [search, setSearch] = useState('');
  const [accounts, setAccounts] = useState<LedgerAccount[]>(LEDGER_ACCOUNTS);
  const [accountIdByCode, setAccountIdByCode] = useState<Record<string, string>>({});
  const [rawMovements, setRawMovements] = useState<LedgerMovement[]>([]);

  const branchFilterOptions = useMemo(
    () => [allBranchesLabel, ...branchNames],
    [allBranchesLabel, branchNames],
  );

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const [rows, branches] = await Promise.all([
          loadChartOfAccounts(),
          fetchBranches().catch(() => []),
        ]);
        if (cancelled) return;
        const map: Record<string, string> = {};
        const list: LedgerAccount[] = rows.map((a) => {
          map[a.code] = a.id;
          return {
            code: a.code,
            name: a.nameAr,
            nature: (a.nature as 'debit' | 'credit') || 'debit',
            opening: 0,
          };
        });
        setAccounts(list);
        setAccountIdByCode(map);
        if (!accountCode && list[0]) setAccountCode(list[0].code);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAr]);

  useEffect(() => {
    const accountId = accountIdByCode[accountCode];
    if (!accountId || !fromDate || !toDate) {
      setRawMovements([]);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const data = await fetchGeneralLedgerReport({
          account: accountId,
          from_date: fromDate,
          to_date: toDate,
        });
        if (cancelled) return;
        const lines = ((data.lines as any[]) || (data.movements as any[]) || []).map(
          (row: any, idx: number) => ({
            id: String(row.id || idx),
            date: String(row.entry_date || row.date || ''),
            voucherNumber: String(row.entry_code || row.voucherNumber || row.code || ''),
            referenceNo: String(row.reference || row.referenceNo || ''),
            branch: String(row.branch_name || row.branch || ''),
            description: String(row.memo || row.description || ''),
            debit: Number(row.debit) || 0,
            credit: Number(row.credit) || 0,
            runningBalance: Number(row.running_balance || row.balance) || 0,
            balanceType: (Number(row.running_balance || row.balance) || 0) >= 0 ? 'debit' : 'credit',
          }),
        ) as LedgerMovement[];
        setRawMovements(lines);
      } catch (err) {
        console.error(err);
        setRawMovements([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [accountCode, accountIdByCode, fromDate, toDate]);

  const account = useMemo(
    () => accounts.find((a) => a.code === accountCode) || accounts[0] || EMPTY_ACCOUNT,
    [accounts, accountCode],
  );

  const movements = useMemo(
    () =>
      rawMovements.filter((row) => {
        if (branch !== allBranchesLabel && row.branch !== branch) return false;
        if (fromDate && row.date < fromDate) return false;
        if (toDate && row.date > toDate) return false;
        if (search) {
          const q = search.toLowerCase();
          return (
            row.voucherNumber.toLowerCase().includes(q) ||
            row.description.toLowerCase().includes(q) ||
            row.referenceNo.toLowerCase().includes(q) ||
            row.branch.toLowerCase().includes(q)
          );
        }
        return true;
      }),
    [rawMovements, branch, allBranchesLabel, fromDate, toDate, search],
  );

  const totalDebit = movements.reduce((sum, row) => sum + row.debit, 0);
  const totalCredit = movements.reduce((sum, row) => sum + row.credit, 0);
  const endingBalance =
    account.nature === 'debit'
      ? account.opening + totalDebit - totalCredit
      : account.opening + totalCredit - totalDebit;

  const onPrint = () => {
    window.print();
  };

  const onExportCsv = () => {
    const header = isAr
      ? `التاريخ,رقم القيد,المرجع,الفرع,البيان,مدين,دائن,الرصيد\n`
      : `Date,Voucher,Ref,Branch,Memo,Debit,Credit,Balance\n`;
    const body = movements
      .map(
        (row) =>
          `"${row.date}","${row.voucherNumber}","${row.referenceNo}","${row.branch}","${row.description}",${row.debit},${row.credit},${row.runningBalance}`,
      )
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.setAttribute('download', `general_ledger_${accountCode}_${new Date().toISOString().slice(0, 10)}.csv`);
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
              <BookOpen className="w-5 h-5 text-[#FF6900] shrink-0" />
              <span className="truncate">{isAr ? 'دفتر الأستاذ العام' : 'General Ledger'}</span>
            </h2>
            <p className="text-[10px] sm:text-xs text-slate-500 truncate">
              {isAr
                ? 'عرض وتدقيق حركات الحسابات المحاسبية والأرصدة الافتتاحية والختامية'
                : 'View account activity, opening balances, transactions and ending balances'}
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
              <span>{isAr ? 'طباعة كشف الحساب' : 'Print Ledger'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white p-3 rounded-[10px] border border-gray-200 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
          <div>
            <label className="text-[11px] font-bold text-slate-700 mb-1 block">
              {isAr ? 'اختيار الحساب المحاسبي:' : 'Select Account:'}
            </label>
            <select
              value={accountCode}
              onChange={(e) => setAccountCode(e.target.value)}
              className="w-full bg-slate-50 border border-gray-300 rounded-[8px] p-2 text-xs font-bold text-slate-800 outline-none focus:border-[#FF6900]"
            >
              {accounts.map((a) => (
                <option key={a.code} value={a.code}>
                  {a.code} - {a.name}
                </option>
              ))}
            </select>
          </div>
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
            <span className="text-[10px] font-bold">{isAr ? 'الرصيد الافتتاحي' : 'Opening Balance'}</span>
            <Layers size={14} className="text-slate-600" />
          </div>
          <div className="text-base font-black text-slate-900 font-mono">
            {account.opening.toLocaleString()}{' '}
            <span className="text-[9px] text-gray-400">ج.م</span>
          </div>
          <span className="text-[9px] text-gray-400 font-bold block mt-0.5">
            {account.nature === 'debit'
              ? isAr
                ? 'طبيعة الحساب: مدين'
                : 'Debit nature'
              : isAr
                ? 'طبيعة الحساب: دائن'
                : 'Credit nature'}
          </span>
        </div>

        <div className="bg-white p-3 rounded-[10px] border border-gray-200 shadow-2xs">
          <div className="flex items-center justify-between text-gray-500 mb-1">
            <span className="text-[10px] font-bold">
              {isAr ? 'إجمالي حركات المدين' : 'Total Period Debit'}
            </span>
            <ArrowUpRight size={14} className="text-emerald-600" />
          </div>
          <div className="text-base font-black text-emerald-700 font-mono">
            +{totalDebit.toLocaleString()} <span className="text-[9px] text-gray-400">ج.م</span>
          </div>
        </div>

        <div className="bg-white p-3 rounded-[10px] border border-gray-200 shadow-2xs">
          <div className="flex items-center justify-between text-gray-500 mb-1">
            <span className="text-[10px] font-bold">
              {isAr ? 'إجمالي حركات الدائن' : 'Total Period Credit'}
            </span>
            <ArrowDownRight size={14} className="text-blue-600" />
          </div>
          <div className="text-base font-black text-blue-700 font-mono">
            -{totalCredit.toLocaleString()} <span className="text-[9px] text-gray-400">ج.م</span>
          </div>
        </div>

        <div className="bg-white p-3 rounded-[10px] border border-[#FF6900]/30 shadow-2xs bg-orange-50/20">
          <div className="flex items-center justify-between text-gray-500 mb-1">
            <span className="text-[10px] font-bold text-orange-950">
              {isAr ? 'الرصيد الختامي الحالي' : 'Ending Balance'}
            </span>
            <CircleCheck size={14} className="text-[#FF6900]" />
          </div>
          <div className="text-base font-black text-[#FF6900] font-mono">
            {endingBalance.toLocaleString()} <span className="text-[9px] opacity-70">ج.م</span>
          </div>
          <span className="text-[9px] font-bold text-slate-700 block mt-0.5">
            {endingBalance >= 0
              ? account.nature === 'debit'
                ? isAr
                  ? 'رصيد مدين'
                  : 'Debit'
                : isAr
                  ? 'رصيد دائن'
                  : 'Credit'
              : isAr
                ? 'رصيد شاذ / سالب'
                : 'Overdraft'}
          </span>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-[12px] shadow-2xs overflow-hidden">
        <div className="p-3 bg-slate-50 border-b border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="font-bold text-xs text-slate-800 flex items-center gap-2">
            <span className="text-[#FF6900] font-mono font-black">{account.code}</span>
            <span>-</span>
            <span>{account.name}</span>
          </div>
          <div className="relative w-full sm:w-64">
            <Search
              size={13}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 rtl:right-2.5 rtl:left-auto ltr:left-2.5 ltr:right-auto"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? 'بحث في حركات الحساب...' : 'Search transactions...'}
              className="w-full bg-white border border-gray-300 rounded-[6px] py-1 px-7 text-xs outline-none focus:border-[#FF6900]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right rtl:text-right ltr:text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100/80 border-b border-gray-200 text-slate-700 font-black text-[11px]">
                <th className="p-2.5 px-3">{isAr ? 'التاريخ' : 'Date'}</th>
                <th className="p-2.5 px-3">{isAr ? 'رقم القيد' : 'Voucher #'}</th>
                <th className="p-2.5 px-3">{isAr ? 'المرجع' : 'Ref'}</th>
                <th className="p-2.5 px-3">{isAr ? 'الفرع' : 'Branch'}</th>
                <th className="p-2.5 px-3">{isAr ? 'البيان / الشرح' : 'Description / Memo'}</th>
                <th className="p-2.5 px-3 text-center">{isAr ? 'مدين (Debit)' : 'Debit'}</th>
                <th className="p-2.5 px-3 text-center">{isAr ? 'دائن (Credit)' : 'Credit'}</th>
                <th className="p-2.5 px-3 text-center">
                  {isAr ? 'الرصيد التراكمي' : 'Running Balance'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              <tr className="bg-slate-50/70 font-bold text-slate-600">
                <td className="p-2 px-3 font-mono text-[10px]">{fromDate || '2026-09-01'}</td>
                <td className="p-2 px-3 font-mono text-gray-400">-</td>
                <td className="p-2 px-3 font-mono text-gray-400">-</td>
                <td className="p-2 px-3">{branch}</td>
                <td className="p-2 px-3 font-bold text-slate-800">
                  {isAr ? 'رصيد منقول / افتتاحي أول الفترة' : 'Opening Balance Brought Forward'}
                </td>
                <td className="p-2 px-3 text-center font-mono">
                  {account.nature === 'debit' ? account.opening.toLocaleString() : '-'}
                </td>
                <td className="p-2 px-3 text-center font-mono">
                  {account.nature === 'credit' ? account.opening.toLocaleString() : '-'}
                </td>
                <td className="p-2 px-3 text-center font-mono font-black text-slate-900">
                  {account.opening.toLocaleString()}
                </td>
              </tr>

              {movements.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-6 text-center text-gray-400">
                    {isAr
                      ? 'لا توجد حركات إضافية مسجلة على هذا الحساب خلال الفترة المحددة'
                      : 'No movements found for this account in the selected period'}
                  </td>
                </tr>
              ) : (
                movements.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70 transition">
                    <td className="p-2.5 px-3 font-mono text-[10px] text-slate-600">{row.date}</td>
                    <td className="p-2.5 px-3 font-mono font-black text-orange-600">
                      {row.voucherNumber}
                    </td>
                    <td className="p-2.5 px-3 font-mono text-slate-500">{row.referenceNo}</td>
                    <td className="p-2.5 px-3 text-slate-600">{row.branch}</td>
                    <td className="p-2.5 px-3 font-medium text-slate-900">{row.description}</td>
                    <td className="p-2.5 px-3 text-center font-mono font-bold text-emerald-700">
                      {row.debit > 0 ? row.debit.toLocaleString() : '-'}
                    </td>
                    <td className="p-2.5 px-3 text-center font-mono font-bold text-blue-700">
                      {row.credit > 0 ? row.credit.toLocaleString() : '-'}
                    </td>
                    <td className="p-2.5 px-3 text-center font-mono font-black text-slate-900 bg-slate-50/30">
                      {row.runningBalance.toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot>
              <tr className="bg-slate-200/80 font-black text-slate-900 border-t-2 border-gray-300 text-xs">
                <td
                  colSpan={5}
                  className="p-2.5 px-3 text-right rtl:text-right ltr:text-left font-black"
                >
                  {isAr
                    ? 'إجمالي حركات الفترة والرصيد الختامي:'
                    : 'Total Movements & Ending Balance:'}
                </td>
                <td className="p-2.5 px-3 text-center font-mono font-black text-emerald-800">
                  {totalDebit.toLocaleString()}
                </td>
                <td className="p-2.5 px-3 text-center font-mono font-black text-blue-800">
                  {totalCredit.toLocaleString()}
                </td>
                <td className="p-2.5 px-3 text-center font-mono font-black text-[#FF6900] bg-orange-100/50">
                  {endingBalance.toLocaleString()}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
