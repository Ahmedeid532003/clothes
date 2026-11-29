/**
 * Studio customer statement body for vouchers `wm` / Customer Data statement shell.
 * Studio chrome opens a fullscreen "كشف حساب عميل" overlay; the report body was stubbed
 * ("نموذج كشف الحساب غير متوفر بعد") — this fills it with the installment ledger mock
 * used by `wm` (`m0` + customer balances).
 */
import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Search,
  X,
  Settings,
  LayoutGrid,
  List,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { ExportDataButton } from './ui/ExportDataButton';

type Lang = 'ar' | 'en';

export type StatementCustomer = {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  previousBalance?: number;
  installmentValue?: number;
  currentBalance: number;
  phone?: string;
};

type LedgerRow = {
  id: string;
  date: string;
  docNo: string;
  descAr: string;
  descEn: string;
  debit: number | null;
  credit: number | null;
  balance: number;
  notes: string;
};

function buildLedger(customer: StatementCustomer): LedgerRow[] {
  const opening = customer.previousBalance ?? customer.currentBalance + (customer.installmentValue ?? 0);
  const inst = customer.installmentValue ?? 500;
  const rows: LedgerRow[] = [
    {
      id: '1',
      date: '01/01/2026',
      docNo: 'OPEN',
      descAr: 'رصيد افتتاحي',
      descEn: 'Opening Balance',
      debit: opening,
      credit: null,
      balance: opening,
      notes: '',
    },
    {
      id: '2',
      date: '15/01/2026',
      docNo: 'INV-8801',
      descAr: 'فاتورة بيع بالتقسيط',
      descEn: 'Installment Sale Invoice',
      debit: inst * 2,
      credit: null,
      balance: opening + inst * 2,
      notes: customer.code,
    },
    {
      id: '3',
      date: '01/02/2026',
      docNo: 'COL-1001',
      descAr: 'تحصيل قسط',
      descEn: 'Installment Collection',
      debit: null,
      credit: inst,
      balance: opening + inst,
      notes: 'يناير-25',
    },
    {
      id: '4',
      date: '01/03/2026',
      docNo: 'COL-1002',
      descAr: 'تحصيل قسط',
      descEn: 'Installment Collection',
      debit: null,
      credit: Math.min(inst, customer.currentBalance || inst),
      balance: customer.currentBalance,
      notes: 'فبراير-25',
    },
  ];
  return rows;
}

type Props = {
  lang: Lang;
  customer: StatementCustomer;
  onToast?: (msg: string) => void;
};

export function CustomerStatementReport({ lang, customer, onToast }: Props) {
  const isAr = lang === 'ar';
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [colsOpen, setColsOpen] = useState(false);
  const [visible, setVisible] = useState({
    date: true,
    docNo: true,
    desc: true,
    debit: true,
    credit: true,
    balance: true,
    notes: true,
  });

  const ledger = useMemo(() => buildLedger(customer), [customer]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return ledger;
    return ledger.filter(
      (r) =>
        r.docNo.toLowerCase().includes(q) ||
        r.descAr.includes(search) ||
        r.descEn.toLowerCase().includes(q) ||
        r.notes.toLowerCase().includes(q),
    );
  }, [ledger, search, isAr]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
  const name = isAr ? customer.nameAr : customer.nameEn;

  const fmt = (n: number | null) =>
    n == null || n === 0 ? '—' : n.toLocaleString('en-US', { maximumFractionDigits: 2 });

  return (
    <div className="flex flex-col gap-3 -mx-[8px] font-[Cairo]" dir={isAr ? 'rtl' : 'ltr'}>
      {/* Summary strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 px-2">
        <div className="bg-white border border-gray-300 rounded-[12px] h-[72px] px-4 flex items-center justify-between shadow-sm">
          <span className="text-[11px] font-bold text-slate-500">{isAr ? 'العميل' : 'Customer'}</span>
          <div className="text-end">
            <p className="text-xs font-black text-slate-800">{name}</p>
            <p className="text-[10px] font-mono text-orange-600">{customer.code}</p>
          </div>
        </div>
        <div className="bg-white border border-gray-300 rounded-[12px] h-[72px] px-4 flex items-center justify-between shadow-sm">
          <span className="text-[11px] font-bold text-slate-500">
            {isAr ? 'رصيد سابق' : 'Prev Balance'}
          </span>
          <span className="text-sm font-black text-[#0a1945] font-mono">
            {(customer.previousBalance ?? 0).toLocaleString()}
          </span>
        </div>
        <div className="bg-white border border-gray-300 rounded-[12px] h-[72px] px-4 flex items-center justify-between shadow-sm">
          <span className="text-[11px] font-bold text-slate-500">
            {isAr ? 'رصيد حالى' : 'Current Balance'}
          </span>
          <span className="text-sm font-black text-emerald-600 font-mono">
            {customer.currentBalance.toLocaleString()}
          </span>
        </div>
      </div>

      <div className="bg-white border border-gray-300 rounded-[12px] overflow-hidden shadow-sm mx-2">
        <div className="p-[5px] h-[43px] border-b border-[#eaeff2] bg-slate-50/50 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setColsOpen(true)}
              className="w-[32px] h-[32px] flex items-center justify-center text-orange-500 bg-white border border-gray-300 hover:border-orange-400 hover:bg-orange-50 rounded-lg shadow-sm"
              title={isAr ? 'تخصيص الأعمدة' : 'Columns'}
            >
              <Settings size={15} />
            </button>
            <ExportDataButton
              lang={lang}
              hideText
              onToast={(m) => onToast?.(m)}
              className="w-[32px] h-[32px]"
            />
            <button
              type="button"
              onClick={() => setViewMode((m) => (m === 'table' ? 'cards' : 'table'))}
              className="h-[32px] px-3 flex items-center gap-1.5 bg-white border border-gray-300 rounded-[8px] text-[11px] font-black hover:border-orange-400"
            >
              {viewMode === 'table' ? <LayoutGrid size={14} className="text-orange-500" /> : <List size={14} className="text-orange-500" />}
              <span>{viewMode === 'table' ? (isAr ? 'بطاقات' : 'Cards') : isAr ? 'جدول' : 'Table'}</span>
            </button>
          </div>
          <div className="relative flex-1 max-w-[280px]">
            <Search
              size={13}
              className="absolute top-1/2 -translate-y-1/2 left-2.5 rtl:right-2.5 rtl:left-auto text-slate-400"
            />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={isAr ? 'بحث في الحركات...' : 'Search movements...'}
              className="w-full h-[32px] text-xs pl-8 pr-8 rtl:pr-8 rtl:pl-8 bg-white border border-gray-300 rounded-[8px] outline-none focus:border-orange-400 font-bold"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2 rtl:left-2 rtl:right-auto top-1/2 -translate-y-1/2 text-slate-400"
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>

        {viewMode === 'table' ? (
          <div className="overflow-x-auto min-h-[260px]">
            <table className="w-full text-xs font-bold text-slate-700 border-collapse">
              <thead>
                <tr className="bg-[#f06424] text-white font-extrabold border-b border-orange-600">
                  {visible.date && (
                    <th className="p-3 text-center border-e border-orange-400/50">
                      {isAr ? 'التاريخ' : 'Date'}
                    </th>
                  )}
                  {visible.docNo && (
                    <th className="p-3 text-center border-e border-orange-400/50">
                      {isAr ? 'رقم المستند' : 'Doc No'}
                    </th>
                  )}
                  {visible.desc && (
                    <th className="p-3 text-start border-e border-orange-400/50">
                      {isAr ? 'البيان' : 'Description'}
                    </th>
                  )}
                  {visible.debit && (
                    <th className="p-3 text-center border-e border-orange-400/50">
                      {isAr ? 'مدين' : 'Debit'}
                    </th>
                  )}
                  {visible.credit && (
                    <th className="p-3 text-center border-e border-orange-400/50">
                      {isAr ? 'دائن' : 'Credit'}
                    </th>
                  )}
                  {visible.balance && (
                    <th className="p-3 text-center border-e border-orange-400/50">
                      {isAr ? 'الرصيد' : 'Balance'}
                    </th>
                  )}
                  {visible.notes && (
                    <th className="p-3 text-center">{isAr ? 'ملاحظات' : 'Notes'}</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-300 bg-white">
                {pageRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-10 text-center text-slate-400">
                      {isAr ? 'لا توجد حركات' : 'No movements'}
                    </td>
                  </tr>
                ) : (
                  pageRows.map((r) => (
                    <tr key={r.id} className="h-10 hover:bg-slate-50">
                      {visible.date && (
                        <td className="px-3 text-center border-e border-gray-200 font-mono">
                          {r.date}
                        </td>
                      )}
                      {visible.docNo && (
                        <td className="px-3 text-center border-e border-gray-200 font-mono">
                          {r.docNo}
                        </td>
                      )}
                      {visible.desc && (
                        <td className="px-3 text-start border-e border-gray-200">
                          {isAr ? r.descAr : r.descEn}
                        </td>
                      )}
                      {visible.debit && (
                        <td className="px-3 text-center border-e border-gray-200 text-rose-600 font-black">
                          {fmt(r.debit)}
                        </td>
                      )}
                      {visible.credit && (
                        <td className="px-3 text-center border-e border-gray-200 text-emerald-600 font-black">
                          {fmt(r.credit)}
                        </td>
                      )}
                      {visible.balance && (
                        <td className="px-3 text-center border-e border-gray-200 font-black text-[#0a1945]">
                          {fmt(r.balance)}
                        </td>
                      )}
                      {visible.notes && (
                        <td className="px-3 text-center text-slate-500">{r.notes || '—'}</td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-3 grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-50/50 min-h-[260px]">
            {pageRows.map((r) => (
              <div
                key={r.id}
                className="bg-white border border-gray-200 rounded-lg p-3 shadow-2xs space-y-2"
              >
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-mono text-orange-600 bg-orange-50 px-1.5 py-0.5 rounded border border-orange-200">
                    {r.docNo}
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">{r.date}</span>
                </div>
                <p className="text-xs font-black text-slate-800">{isAr ? r.descAr : r.descEn}</p>
                <div className="grid grid-cols-3 gap-2 text-center text-[10px]">
                  <div className="bg-rose-50 rounded p-1.5">
                    <div className="text-rose-400 font-bold">{isAr ? 'مدين' : 'Debit'}</div>
                    <div className="font-black text-rose-700">{fmt(r.debit)}</div>
                  </div>
                  <div className="bg-emerald-50 rounded p-1.5">
                    <div className="text-emerald-500 font-bold">{isAr ? 'دائن' : 'Credit'}</div>
                    <div className="font-black text-emerald-700">{fmt(r.credit)}</div>
                  </div>
                  <div className="bg-slate-50 rounded p-1.5">
                    <div className="text-slate-400 font-bold">{isAr ? 'رصيد' : 'Bal'}</div>
                    <div className="font-black text-[#0a1945]">{fmt(r.balance)}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="p-2.5 border-t-2 border-dashed border-[#eaeff2] flex items-center justify-between text-xs text-slate-600">
          <div className="flex items-center gap-2 font-bold text-[11px]">
            <span>{isAr ? 'عرض' : 'Show'}</span>
            <span className="text-orange-600 font-black">{pageRows.length}</span>
            <span>{isAr ? 'من أصل' : 'from total'}</span>
            <span className="text-[#0a1945] font-black">{filtered.length}</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safePage === 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-7 w-7 border border-gray-300 rounded-lg bg-white disabled:opacity-40 flex items-center justify-center"
            >
              {isAr ? <ChevronRight size={13} /> : <ChevronLeft size={13} />}
            </button>
            <span className="px-2 font-mono font-bold">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage === totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="h-7 w-7 border border-gray-300 rounded-lg bg-white disabled:opacity-40 flex items-center justify-center"
            >
              {isAr ? <ChevronLeft size={13} /> : <ChevronRight size={13} />}
            </button>
          </div>
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="h-[27px] w-[44px] border border-gray-300 rounded-[8px] text-xs font-bold"
          >
            {[5, 10, 20].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
      </div>

      {colsOpen && (
        <div className="fixed inset-0 z-[220] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setColsOpen(false)} />
          <div className="relative w-full max-w-sm bg-white rounded-[12px] border border-gray-300 shadow-2xl overflow-hidden">
            <div className="h-[46px] bg-[#FF6900] text-white px-4 flex items-center justify-between">
              <span className="text-xs font-black">
                {isAr ? 'تخصيص أعمدة كشف الحساب' : 'Customize Statement Columns'}
              </span>
              <button type="button" onClick={() => setColsOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="p-3 space-y-2">
              {(
                [
                  ['date', isAr ? 'التاريخ' : 'Date'],
                  ['docNo', isAr ? 'رقم المستند' : 'Doc No'],
                  ['desc', isAr ? 'البيان' : 'Description'],
                  ['debit', isAr ? 'مدين' : 'Debit'],
                  ['credit', isAr ? 'دائن' : 'Credit'],
                  ['balance', isAr ? 'الرصيد' : 'Balance'],
                  ['notes', isAr ? 'ملاحظات' : 'Notes'],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center gap-2 px-2 py-1.5 rounded-lg border border-gray-200 text-xs font-bold cursor-pointer hover:bg-orange-50"
                >
                  <input
                    type="checkbox"
                    className="accent-[#FF6900]"
                    checked={!!visible[key]}
                    onChange={() => setVisible((v) => ({ ...v, [key]: !v[key] }))}
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
