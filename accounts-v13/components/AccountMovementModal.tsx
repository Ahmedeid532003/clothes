import React, { useMemo, useState } from 'react';
import {
  Printer,
  X,
  RefreshCw,
  ArrowDownLeft,
  ArrowUpRight,
  Undo2,
  type LucideIcon,
} from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';

export type Movement = {
  id: string;
  date: string;
  docNo: string;
  docType: string;
  statement: string;
  party: string;
  type: 'in' | 'out';
  amount: number;
  branch: string;
};

type Lang = 'ar' | 'en';

function money(n: number, isAr = true) {
  return `${n.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ${isAr ? 'ج.م' : 'EGP'}`;
}

export function AccountMovementModal({
  titleAr,
  titleEn,
  subtitle,
  icon: Icon,
  balance,
  movements,
  onClose,
  lang,
}: {
  titleAr: string;
  titleEn: string;
  subtitle: string;
  icon: LucideIcon;
  balance: number;
  movements: Movement[];
  onClose: () => void;
  lang: Lang;
}) {
  const isAr = lang === 'ar';
  const [branch, setBranch] = useState('all');
  const [fromDate, setFromDate] = useState('2024-01-01');
  const [toDate, setToDate] = useState('2026-12-31');
  const [showAll, setShowAll] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<Movement | null>(null);

  const filtered = useMemo(
    () =>
      movements.filter((m) => {
        if (!showAll && ((fromDate && m.date < fromDate) || (toDate && m.date > toDate))) return false;
        if (branch !== 'all' && m.branch !== branch) return false;
        return true;
      }),
    [movements, showAll, fromDate, toDate, branch],
  );
  const inflow = useMemo(
    () => filtered.filter((m) => m.type === 'in').reduce((s, m) => s + m.amount, 0),
    [filtered],
  );
  const outflow = useMemo(
    () => filtered.filter((m) => m.type === 'out').reduce((s, m) => s + m.amount, 0),
    [filtered],
  );

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-[110] p-2 sm:p-4 font-[Cairo]">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white rounded-[12px] w-full max-w-5xl border border-gray-300 shadow-2xl overflow-hidden flex flex-col h-[90vh] sm:h-[820px] max-h-[95vh] relative"
        dir={isAr ? 'rtl' : 'ltr'}
      >
        <div className="px-4 h-[50px] sm:h-[56px] bg-[#FF6900] text-white flex items-center justify-between rounded-t-[12px] shrink-0 border-b border-orange-600/30 select-none">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-white/20 rounded-[6px] flex items-center justify-center shrink-0">
              <Icon size={18} className="text-white" />
            </div>
            <div>
              <h3 className="text-[14px] sm:text-[15px] font-black text-white leading-tight">
                {isAr ? titleAr : titleEn}
              </h3>
              <p className="text-[11px] text-white/80 font-mono font-bold">{subtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => window.print()}
              className="w-8 h-8 rounded-[6px] bg-white/20 hover:bg-white/30 text-white flex items-center justify-center"
              title={isAr ? 'طباعة' : 'Print'}
            >
              <Printer size={16} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-[6px] bg-white/20 hover:bg-white/30 text-white flex items-center justify-center ms-1"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="p-3 sm:p-4 pt-[3px] flex-1 flex flex-col overflow-y-auto overflow-x-hidden bg-slate-50/50">
          <div className="w-full flex items-center justify-end gap-1.5 shrink-0 mt-[3px] mb-[8px]">
            <button
              type="button"
              onClick={() => {
                setRefreshing(true);
                setTimeout(() => setRefreshing(false), 500);
              }}
              className={cn(
                'w-[30px] h-[30px] rounded-full border flex items-center justify-center transition-all cursor-pointer shadow-2xs active:scale-95 shrink-0',
                refreshing
                  ? 'border-[#FF6900] bg-orange-50/80 text-[#FF6900]'
                  : 'border-gray-300 bg-white text-slate-600 hover:border-orange-400 hover:text-[#FF6900]',
              )}
            >
              <RefreshCw size={14} className={cn('transition-transform duration-500', refreshing && 'animate-spin')} />
            </button>
            <label
              className={cn(
                'flex items-center gap-2 px-3 h-[30px] rounded-[5px] border cursor-pointer select-none transition-all w-full sm:w-[335px]',
                showAll
                  ? 'bg-slate-800 text-white border-slate-800 shadow-2xs font-bold'
                  : 'bg-white text-slate-700 border-gray-300 hover:border-slate-400 font-semibold',
              )}
            >
              <input
                type="checkbox"
                checked={showAll}
                onChange={(e) => setShowAll(e.target.checked)}
                className="w-3.5 h-3.5 rounded border-gray-300 text-[#FF6900] focus:ring-[#FF6900] cursor-pointer"
              />
              <span className="text-[11px] whitespace-nowrap">
                {isAr ? 'عرض كافة الحركات بدون تقيد بفترة' : 'Show all movements without date restriction'}
              </span>
            </label>
          </div>

          <div className="bg-white border border-gray-300 rounded-[10px] p-2.5 sm:p-3 mb-3 shadow-2xs shrink-0">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-center">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  {isAr ? 'من تاريخ:' : 'From Date:'}
                </label>
                <input
                  type="date"
                  disabled={showAll}
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="w-full h-[32px] px-2 text-xs border border-gray-300 rounded-[6px] focus:outline-none focus:border-[#FF6900] disabled:bg-slate-100 disabled:text-slate-400"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  {isAr ? 'إلى تاريخ:' : 'To Date:'}
                </label>
                <input
                  type="date"
                  disabled={showAll}
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="w-full h-[32px] px-2 text-xs border border-gray-300 rounded-[6px] focus:outline-none focus:border-[#FF6900] disabled:bg-slate-100 disabled:text-slate-400"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  {isAr ? 'الفرع:' : 'Branch:'}
                </label>
                <select
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  className="w-full h-[32px] px-2 text-xs border border-gray-300 rounded-[6px] focus:outline-none focus:border-[#FF6900] bg-white"
                >
                  <option value="all">{isAr ? 'جميع الفروع' : 'All Branches'}</option>
                  <option value="cairo">{isAr ? 'فرع القاهرة' : 'Cairo Branch'}</option>
                  <option value="giza">{isAr ? 'فرع الجيزة' : 'Giza Branch'}</option>
                  <option value="alex">{isAr ? 'فرع الإسكندرية' : 'Alexandria Branch'}</option>
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-3 shrink-0">
            <div className="bg-emerald-50/80 border border-emerald-200/80 rounded-[10px] p-3 shadow-2xs flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-emerald-700 block">
                  {isAr ? 'إجمالي وارد' : 'Total Inflow'}
                </span>
                <span className="text-base sm:text-lg font-black font-mono text-emerald-800">{money(inflow, isAr)}</span>
              </div>
              <div className="w-9 h-9 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 shrink-0">
                <ArrowDownLeft size={18} />
              </div>
            </div>
            <div className="bg-rose-50/80 border border-rose-200/80 rounded-[10px] p-3 shadow-2xs flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-rose-700 block">
                  {isAr ? 'إجمالي صادر' : 'Total Outflow'}
                </span>
                <span className="text-base sm:text-lg font-black font-mono text-rose-800">{money(outflow, isAr)}</span>
              </div>
              <div className="w-9 h-9 rounded-full bg-rose-100 flex items-center justify-center text-rose-700 shrink-0">
                <ArrowUpRight size={18} />
              </div>
            </div>
            <div className="bg-amber-50/80 border border-amber-200/80 rounded-[10px] p-3 shadow-2xs flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-amber-800 block">
                  {isAr ? 'رصيد حالي' : 'Current Balance'}
                </span>
                <span className="text-base sm:text-lg font-black font-mono text-amber-900">{money(balance, isAr)}</span>
              </div>
              <div className="w-9 h-9 rounded-full bg-amber-100 flex items-center justify-center text-amber-800 shrink-0">
                <Icon size={18} />
              </div>
            </div>
          </div>

          <div className="flex-1 min-h-0 flex flex-col bg-white border border-gray-300 rounded-[10px] shadow-2xs overflow-hidden">
            <div className="hidden md:block overflow-auto flex-1">
              <table className="w-full text-right text-xs border-collapse">
                <thead className="sticky top-0 bg-slate-100 text-slate-700 font-bold border-b border-gray-300 z-10">
                  <tr className="h-[38px]">
                    <th className="px-3 text-right">{isAr ? 'التاريخ' : 'Date'}</th>
                    <th className="px-3 text-right">{isAr ? 'رقم المستند' : 'Doc No'}</th>
                    <th className="px-3 text-right">{isAr ? 'نوع المستند' : 'Doc Type'}</th>
                    <th className="px-3 text-right">{isAr ? 'البيان' : 'Statement'}</th>
                    <th className="px-3 text-right">{isAr ? 'الجهة / الملاحظات' : 'Party / Notes'}</th>
                    <th className="px-3 text-center">{isAr ? 'الوارد' : 'Inflow'}</th>
                    <th className="px-3 text-center">{isAr ? 'الصادر' : 'Outflow'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 font-medium text-slate-800">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-8 text-slate-400 font-bold">
                        {isAr ? 'لا توجد حركات مسجلة لهذه الفترة' : 'No movements recorded for this period'}
                      </td>
                    </tr>
                  ) : (
                    filtered.map((m) => (
                      <tr key={m.id} className="h-[40px] hover:bg-orange-50/20 transition-colors">
                        <td className="px-3 whitespace-nowrap font-mono text-[11px] text-slate-600">{m.date}</td>
                        <td className="px-3 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedDoc(m)}
                            className="text-[#FF6900] hover:underline font-mono font-bold cursor-pointer"
                          >
                            {m.docNo}
                          </button>
                        </td>
                        <td className="px-3 whitespace-nowrap font-bold text-slate-700">{m.docType}</td>
                        <td className="px-3 max-w-[220px] truncate text-slate-600" title={m.statement}>
                          {m.statement}
                        </td>
                        <td className="px-3 whitespace-nowrap text-slate-600">{m.party || '-'}</td>
                        <td className="px-3 text-center font-mono font-bold text-emerald-600 whitespace-nowrap">
                          {m.type === 'in' ? money(m.amount, isAr) : '-'}
                        </td>
                        <td className="px-3 text-center font-mono font-bold text-rose-600 whitespace-nowrap">
                          {m.type === 'out' ? money(m.amount, isAr) : '-'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="md:hidden p-2.5 space-y-2.5 overflow-y-auto flex-1">
              {filtered.length === 0 ? (
                <div className="text-center py-8 text-slate-400 font-bold text-xs">
                  {isAr ? 'لا توجد حركات مسجلة' : 'No movements recorded'}
                </div>
              ) : (
                filtered.map((m) => (
                  <div
                    key={m.id}
                    className={cn(
                      'p-3 rounded-xl border text-xs space-y-2 shadow-2xs',
                      m.type === 'in' ? 'bg-emerald-50/40 border-emerald-200/80' : 'bg-rose-50/40 border-rose-200/80',
                    )}
                  >
                    <div className="flex items-center justify-between pb-1.5 border-b border-slate-200/60">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] text-slate-500">{m.date}</span>
                        <button
                          type="button"
                          onClick={() => setSelectedDoc(m)}
                          className="font-mono font-bold text-[#FF6900] hover:underline"
                        >
                          {m.docNo}
                        </button>
                      </div>
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded-md text-[10px] font-bold',
                          m.type === 'in' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800',
                        )}
                      >
                        {m.type === 'in' ? (isAr ? 'وارد' : 'Inflow') : isAr ? 'صادر' : 'Outflow'}
                      </span>
                    </div>
                    <div className="font-bold text-slate-800">{m.docType}</div>
                    <div className="text-[11px] text-slate-600 leading-snug">{m.statement}</div>
                    <div className="pt-1.5 border-t border-slate-200/60 flex items-center justify-between">
                      <span className="text-[10px] text-slate-500">{m.party || '-'}</span>
                      <span
                        className={cn(
                          'font-mono font-black text-sm',
                          m.type === 'in' ? 'text-emerald-700' : 'text-rose-700',
                        )}
                      >
                        {money(m.amount, isAr)}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="px-4 py-3 bg-[#f3f4f6] border-t border-gray-300 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs rounded-[8px] transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Undo2 size={16} className={isAr ? '' : 'rotate-180'} />
            <span>{isAr ? 'إغلاق الشاشة' : 'Close Window'}</span>
          </button>
        </div>
      </motion.div>

      {selectedDoc && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-[12px] border border-gray-300 shadow-2xl w-full max-w-md overflow-hidden" dir={isAr ? 'rtl' : 'ltr'}>
            <div className="h-12 px-4 bg-[#FF6900] text-white flex items-center justify-between">
              <span className="font-black text-sm">{selectedDoc.docNo}</span>
              <button type="button" onClick={() => setSelectedDoc(null)} className="text-white/90">
                <X size={18} />
              </button>
            </div>
            <div className="p-4 space-y-2 text-xs font-bold text-slate-700">
              <p>
                <span className="text-slate-400">{isAr ? 'النوع: ' : 'Type: '}</span>
                {selectedDoc.docType}
              </p>
              <p>
                <span className="text-slate-400">{isAr ? 'البيان: ' : 'Statement: '}</span>
                {selectedDoc.statement}
              </p>
              <p>
                <span className="text-slate-400">{isAr ? 'الجهة: ' : 'Party: '}</span>
                {selectedDoc.party}
              </p>
              <p className={selectedDoc.type === 'in' ? 'text-emerald-700' : 'text-rose-700'}>
                {money(selectedDoc.amount, isAr)}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
