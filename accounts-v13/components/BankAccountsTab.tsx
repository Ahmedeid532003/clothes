import React, { useEffect, useMemo, useState } from 'react';
import {
  Landmark,
  Plus,
  Search,
  X,
  Settings,
  List,
  Grid,
  Filter,
  GripVertical,
  Edit2,
  Trash2,
  Eye,
  Save,
  Undo2,
  Printer,
  RefreshCw,
  ArrowDownLeft,
  ArrowUpRight,
} from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';
import { ExportDataButton } from './ui/ExportDataButton';
import {
  loadCanvasBankAccounts,
  persistCanvasBankAccount,
  removeCanvasBankAccount,
  type CanvasBankAccount,
} from '@/lib/canvas/bankAccountPersistence';
import { whenCanvasAuthReady } from '@/lib/canvas/waitAuth';

type Lang = 'ar' | 'en';
type BankAccount = {
  id: string;
  apiId?: string;
  bankId?: string;
  bankName: string;
  accountNumber: string;
  iban: string;
  employeeName: string;
  balance: number;
};

type ColumnKey = 'bankName' | 'accountNumber' | 'iban' | 'employeeName' | 'balance';

type Movement = {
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

function bankAccountFromCanvas(c: CanvasBankAccount): BankAccount {
  return {
    id: c.id,
    apiId: c.apiId,
    bankId: c.bankId,
    bankName: c.bankName,
    accountNumber: c.accountNumber,
    iban: c.iban,
    employeeName: c.employeeName,
    balance: c.balance,
  };
}

function money(n: number) {
  return `${n.toLocaleString('ar-EG', { minimumFractionDigits: 2 })} ج.م`;
}

function buildMovements(bank: BankAccount, isAr: boolean): Movement[] {
  return [];
}

function BankMovementModal({
  bankEntry,
  onClose,
  lang,
}: {
  bankEntry: BankAccount;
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

  const all = useMemo(() => buildMovements(bankEntry, isAr), [bankEntry, isAr]);
  const filtered = useMemo(
    () =>
      all.filter((m) => {
        if (!showAll && ((fromDate && m.date < fromDate) || (toDate && m.date > toDate))) return false;
        if (branch !== 'all' && m.branch !== branch) return false;
        return true;
      }),
    [all, showAll, fromDate, toDate, branch],
  );
  const inflow = useMemo(
    () => filtered.filter((m) => m.type === 'in').reduce((s, m) => s + m.amount, 0),
    [filtered],
  );
  const outflow = useMemo(
    () => filtered.filter((m) => m.type === 'out').reduce((s, m) => s + m.amount, 0),
    [filtered],
  );
  const balance = bankEntry.balance ?? inflow - outflow;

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
              <Landmark size={18} className="text-white" />
            </div>
            <div>
              <h3 className="text-[14px] sm:text-[15px] font-black text-white leading-tight">
                {isAr ? 'تفاصيل حركة الحساب البنكي' : 'Bank Account Movement Details'}
              </h3>
              <p className="text-[11px] text-white/80 font-mono font-bold">
                {bankEntry.bankName} - {bankEntry.accountNumber} ({bankEntry.employeeName})
              </p>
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
              title={isAr ? 'تحديث حركات الحساب' : 'Refresh movements'}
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
                <span className="text-base sm:text-lg font-black font-mono text-emerald-800">{money(inflow)}</span>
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
                <span className="text-base sm:text-lg font-black font-mono text-rose-800">{money(outflow)}</span>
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
                <span className="text-base sm:text-lg font-black font-mono text-amber-900">{money(balance)}</span>
              </div>
              <div className="w-9 h-9 rounded-full bg-amber-100 flex items-center justify-center text-amber-800 shrink-0">
                <Landmark size={18} />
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
                          {m.type === 'in' ? money(m.amount) : '-'}
                        </td>
                        <td className="px-3 text-center font-mono font-bold text-rose-600 whitespace-nowrap">
                          {m.type === 'out' ? money(m.amount) : '-'}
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
                        {money(m.amount)}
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
                {money(selectedDoc.amount)}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function BankAccountsTab({ lang }: { lang: Lang }) {
  const isAr = lang === 'ar';
  const [toast, setToast] = useState<string | null>(null);
  const [rows, setRows] = useState<BankAccount[]>([]);
  const [search, setSearch] = useState('');
  const [menuId, setMenuId] = useState<string | null>(null);
  const [movementFor, setMovementFor] = useState<BankAccount | null>(null);
  const [editing, setEditing] = useState<BankAccount | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [iban, setIban] = useState('');
  const [employeeName, setEmployeeName] = useState('');
  const [headerFilter, setHeaderFilter] = useState(false);
  const [fBank, setFBank] = useState('');
  const [fAccount, setFAccount] = useState('');
  const [fIban, setFIban] = useState('');
  const [fEmployee, setFEmployee] = useState('');
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [columns, setColumns] = useState<{ key: ColumnKey; label: string; visible: boolean }[]>([
    { key: 'bankName', label: isAr ? 'اسم البنك' : 'Bank Name', visible: true },
    { key: 'accountNumber', label: isAr ? 'رقم الحساب' : 'Account Number', visible: true },
    { key: 'iban', label: isAr ? 'رقم IBAN' : 'IBAN', visible: true },
    { key: 'employeeName', label: isAr ? 'اسم الموظف' : 'Employee Name', visible: true },
    { key: 'balance', label: isAr ? 'الرصيد الحالي' : 'Current Balance', visible: true },
  ]);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const list = await loadCanvasBankAccounts();
        if (cancelled) return;
        setRows(list.map(bankAccountFromCanvas));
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
  }, []);

  const resetHeaderFilters = () => {
    setFBank('');
    setFAccount('');
    setFIban('');
    setFEmployee('');
  };

  const filtered = useMemo(() => {
    return rows.filter((row) => {
      if (search.trim()) {
        const q = search.toLowerCase().trim();
        if (
          !(
            row.bankName.toLowerCase().includes(q) ||
            row.accountNumber.toLowerCase().includes(q) ||
            row.iban.toLowerCase().includes(q) ||
            row.employeeName.toLowerCase().includes(q)
          )
        ) {
          return false;
        }
      }
      if (fBank && !row.bankName.toLowerCase().includes(fBank.toLowerCase())) return false;
      if (fAccount && !row.accountNumber.toLowerCase().includes(fAccount.toLowerCase())) return false;
      if (fIban && !row.iban.toLowerCase().includes(fIban.toLowerCase())) return false;
      if (fEmployee && !row.employeeName.toLowerCase().includes(fEmployee.toLowerCase())) return false;
      return true;
    });
  }, [rows, search, fBank, fAccount, fIban, fEmployee]);

  const visibleCols = useMemo(() => columns.filter((c) => c.visible), [columns]);

  const openAdd = () => {
    setEditing(null);
    setBankName('');
    setAccountNumber('');
    setIban('');
    setEmployeeName('');
    setModalOpen(true);
  };

  const openEdit = (row: BankAccount) => {
    setEditing(row);
    setBankName(row.bankName);
    setAccountNumber(row.accountNumber);
    setIban(row.iban);
    setEmployeeName(row.employeeName);
    setModalOpen(true);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    if (!bankName.trim() || !accountNumber.trim()) return;
    const canvasRow: CanvasBankAccount = {
      id: editing?.id || `tmp-${Date.now()}`,
      apiId: editing?.apiId,
      bankId: editing?.bankId,
      bankName: bankName.trim(),
      accountNumber: accountNumber.trim(),
      iban: iban.trim(),
      employeeName: employeeName.trim(),
      balance: editing?.balance ?? 0,
    };
    setSaving(true);
    try {
      const saved = await persistCanvasBankAccount(canvasRow, { isNew: !editing?.apiId });
      const next = bankAccountFromCanvas(saved);
      if (editing) {
        setRows((prev) => prev.map((r) => (r.id === editing.id ? { ...next, iban: iban.trim() } : r)));
        notify(isAr ? 'تم تعديل حساب البنك بنجاح' : 'Bank account updated successfully');
      } else {
        setRows((prev) => [{ ...next, iban: iban.trim() }, ...prev]);
        notify(isAr ? 'تم إضافة حساب بنكي جديد بنجاح' : 'New bank account added successfully');
      }
      setModalOpen(false);
    } catch (err: unknown) {
      console.error(err);
      const message = err instanceof Error ? err.message : '';
      alert(message || (isAr ? 'فشل حفظ الحساب البنكي' : 'Failed to save bank account'));
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (id: string) => {
    const { confirmDelete } = await import('@/components/ui/confirm-dialog');
    const ok = await confirmDelete(
      isAr ? 'هل أنت متأكد من حذف الحساب البنكي؟' : 'Are you sure you want to delete this bank account?',
      { isAr },
    );
    if (!ok) return;
    const row = rows.find((r) => r.id === id);
    if (!row) return;
    try {
      const canvasRow: CanvasBankAccount = {
        id: row.id,
        apiId: row.apiId,
        bankId: row.bankId,
        bankName: row.bankName,
        accountNumber: row.accountNumber,
        iban: row.iban,
        employeeName: row.employeeName,
        balance: row.balance,
      };
      await removeCanvasBankAccount(canvasRow);
      setRows((prev) => prev.filter((r) => r.id !== id));
      notify(isAr ? 'تم الحذف بنجاح' : 'Deleted successfully');
    } catch (err: unknown) {
      console.error(err);
      const message = err instanceof Error ? err.message : '';
      alert(message || (isAr ? 'فشل الحذف' : 'Delete failed'));
    }
  };

  const actionMenu = (row: BankAccount) =>
    menuId === row.id && (
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'absolute top-full mt-1 min-w-[150px] w-max bg-white rounded-[8px] shadow-xl border border-slate-200 py-1 z-[150] font-[Cairo]',
          isAr ? 'right-0 text-right' : 'left-0 text-left',
        )}
      >
        <button
          type="button"
          onClick={() => {
            setMenuId(null);
            openEdit(row);
          }}
          className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-slate-700 hover:text-[#FF6900] hover:bg-orange-50/50 transition-colors cursor-pointer text-start"
        >
          <Edit2 size={15} className="text-slate-400 shrink-0" />
          <span>{isAr ? 'تعديل' : 'Edit'}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setMenuId(null);
            setMovementFor(row);
          }}
          className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-slate-700 hover:text-[#FF6900] hover:bg-orange-50/50 transition-colors cursor-pointer text-start"
        >
          <Eye size={15} className="text-slate-400 shrink-0" />
          <span>{isAr ? 'عرض حركة الحساب' : 'View Account Movement'}</span>
        </button>
        <div className="my-1 border-t border-slate-100" />
        <button
          type="button"
          onClick={() => {
            setMenuId(null);
            onDelete(row.id);
          }}
          className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-slate-700 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer text-start"
        >
          <Trash2 size={15} className="text-red-500 shrink-0 stroke-[2]" />
          <span>{isAr ? 'حذف' : 'Delete'}</span>
        </button>
      </div>
    );

  return (
    <div className={cn('space-y-4 font-[Cairo]', isAr ? 'rtl text-right' : 'ltr text-left')}>
      {toast && (
        <div className="fixed bottom-5 left-5 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-xl z-[300] animate-bounce flex items-center gap-2 text-xs font-bold">
          <span className="w-2 h-2 rounded-full bg-[#FF6900] animate-pulse" />
          <span>{toast}</span>
        </div>
      )}

      <div className="bg-white shadow-sm border border-gray-300 rounded-[8px] h-[76px] pt-[9px] pb-[9px] px-[10px] mb-[18px] -mx-[8px]">
        <div className="flex items-center justify-between h-full gap-4">
          <div className="space-y-0.5 overflow-hidden">
            <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate">
              <Landmark className="w-5 h-5 text-[#FF6900] shrink-0" />
              <span className="truncate">{isAr ? 'حسابات البنوك' : 'Bank Accounts'}</span>
            </h2>
            <p className="text-[10px] sm:text-xs text-slate-500 truncate">
              {isAr
                ? 'إدارة وتصنيف حسابات البنوك الخاصة بالشركة ومتابعة أرصدتها وحركاتها'
                : 'Manage company bank accounts, balances and transactions'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openAdd}
              className="px-3 w-[70px] sm:w-auto sm:min-w-[190px] bg-[#FF6900] hover:bg-[#e65c00] text-white font-extrabold rounded-lg shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer text-xs uppercase tracking-wider h-[36px]"
            >
              <Plus size={16} />
              <span className="text-[11px] whitespace-nowrap font-black hidden sm:inline-block">
                {isAr ? 'اضافه حساب بنكي' : 'Add Bank Account'}
              </span>
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-[8px] shadow-sm border border-gray-200 overflow-hidden -mx-[8px] flex flex-col justify-between">
        <div className="hidden sm:flex h-[50px] px-3 border-b border-gray-200 items-center justify-between gap-3 bg-white shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setColumnsOpen(true)}
              className="w-[32px] h-[32px] flex items-center justify-center text-orange-500 bg-white border border-gray-300 hover:border-orange-400 hover:bg-orange-50 rounded-[6px] shadow-none transition-all cursor-pointer active:scale-95 shrink-0"
              title={isAr ? 'تخصيص الأعمدة' : 'Customize Columns'}
            >
              <Settings size={15} />
            </button>
            <ExportDataButton
              hideText
              lang={lang}
              className="w-[32px] h-[32px] shrink-0"
              buttonClassName="rounded-[6px] shadow-none bg-white text-orange-500 border border-gray-300 hover:border-orange-400 hover:bg-orange-50"
              onToast={notify}
            />
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'table' ? 'cards' : 'table')}
              className="h-[32px] px-2 flex items-center justify-center gap-1 bg-white border border-gray-300 rounded-[6px] hover:border-orange-400 hover:text-orange-500 text-slate-700 shadow-none transition-all cursor-pointer select-none font-bold text-[11px] shrink-0"
              title={isAr ? 'تبديل العرض' : 'Toggle View'}
            >
              {viewMode === 'table' ? (
                <>
                  <Grid size={14} className="text-[#FF6900]" />
                  <span>{isAr ? 'بطاقات' : 'Cards'}</span>
                </>
              ) : (
                <>
                  <List size={14} className="text-[#FF6900]" />
                  <span>{isAr ? 'جدول' : 'Table'}</span>
                </>
              )}
            </button>
          </div>
          <div className="flex items-center gap-2 flex-1 max-w-md justify-end">
            <button
              type="button"
              onClick={() => setHeaderFilter(!headerFilter)}
              className={cn(
                'w-[32px] h-[32px] flex items-center justify-center rounded-[6px] border transition-all cursor-pointer select-none shrink-0 shadow-none',
                headerFilter
                  ? 'bg-[#0a1945] text-white border-[#0a1945]'
                  : 'bg-white text-orange-500 border-gray-300 hover:border-orange-400 hover:bg-orange-50',
              )}
              title={isAr ? 'تصفية (بحث متقدم برؤوس الأعمدة)' : 'Filter by Column Headers'}
            >
              <Filter size={15} />
            </button>
            <div className="relative flex-1 max-w-[280px]">
              <Search
                size={14}
                className="absolute left-3 rtl:right-3 rtl:left-auto top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                type="text"
                placeholder={isAr ? 'بحث...' : 'Search...'}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-[32px] text-xs pl-8 pr-8 rtl:pr-8 rtl:pl-8 bg-white border border-gray-300 rounded-[6px] outline-none focus:border-[#FF6900] transition-colors font-bold text-slate-700 shadow-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 rtl:left-2.5 rtl:right-auto top-1/2 -translate-y-1/2 text-slate-400 hover:text-orange-500 transition-colors"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="sm:hidden flex items-center gap-2 w-full p-2 bg-white border-b border-gray-200">
          <ExportDataButton
            hideText
            lang={lang}
            className="w-[36px] h-[36px] shrink-0"
            buttonClassName="w-[36px] h-[36px] rounded-[8px] bg-white text-orange-500 border border-gray-300 flex items-center justify-center"
            onToast={notify}
          />
          <div className="relative flex-1">
            <Search
              size={14}
              className="absolute left-3 rtl:right-3 rtl:left-auto top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              placeholder={isAr ? 'بحث...' : 'Search...'}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-[36px] text-xs pl-8 pr-8 rtl:pr-8 rtl:pl-8 bg-white border border-gray-300 rounded-[8px] outline-none focus:border-[#FF6900] font-bold text-slate-700"
            />
          </div>
          <button
            type="button"
            onClick={() => setColumnsOpen(true)}
            className="w-[36px] h-[36px] rounded-[8px] border border-gray-300 text-orange-500 bg-white flex items-center justify-center shrink-0"
          >
            <Settings size={18} />
          </button>
        </div>

        {viewMode === 'table' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left rtl:text-right border-collapse">
              <thead className="text-xs uppercase bg-[#FF6900] text-white select-none">
                <tr className="bg-[#FF6900] text-white font-extrabold border-b border-orange-600 h-[38px]">
                  <th className="w-[36px] min-w-[36px] max-w-[36px] px-1 py-3 text-center font-bold border-e border-orange-400/50">
                    {headerFilter && (
                      <button
                        type="button"
                        onClick={resetHeaderFilters}
                        className="text-red-500 hover:text-red-700 stroke-[2.5] cursor-pointer inline-flex items-center justify-center"
                        title={isAr ? 'تصفير الفلاتر' : 'Reset Filters'}
                      >
                        <X size={16} />
                      </button>
                    )}
                  </th>
                  {visibleCols.map((c) => (
                    <th key={c.key} className="px-4 py-3 font-bold border-e border-orange-400/50 whitespace-nowrap">
                      {c.label}
                    </th>
                  ))}
                </tr>
                {headerFilter && (
                  <tr className="bg-white border-b border-gray-200 text-slate-700 animate-in fade-in slide-in-from-top-1 duration-150">
                    <td className="p-1 text-center border-e border-gray-200" />
                    {visibleCols.map((c) => (
                      <td key={c.key} className="p-[1.5px] border-e border-gray-200">
                        {c.key === 'bankName' && (
                          <input
                            type="text"
                            value={fBank}
                            onChange={(e) => setFBank(e.target.value)}
                            placeholder={isAr ? 'بحث...' : 'Search...'}
                            className="w-full h-[34px] px-2 text-xs rounded-[3px] bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white focus:outline-none"
                          />
                        )}
                        {c.key === 'accountNumber' && (
                          <input
                            type="text"
                            value={fAccount}
                            onChange={(e) => setFAccount(e.target.value)}
                            placeholder={isAr ? 'بحث...' : 'Search...'}
                            className="w-full h-[34px] px-2 text-xs rounded-[3px] bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white focus:outline-none"
                          />
                        )}
                        {c.key === 'iban' && (
                          <input
                            type="text"
                            value={fIban}
                            onChange={(e) => setFIban(e.target.value)}
                            placeholder={isAr ? 'بحث...' : 'Search...'}
                            className="w-full h-[34px] px-2 text-xs rounded-[3px] bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white focus:outline-none"
                          />
                        )}
                        {c.key === 'employeeName' && (
                          <input
                            type="text"
                            value={fEmployee}
                            onChange={(e) => setFEmployee(e.target.value)}
                            placeholder={isAr ? 'بحث...' : 'Search...'}
                            className="w-full h-[34px] px-2 text-xs rounded-[3px] bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white focus:outline-none"
                          />
                        )}
                        {c.key === 'balance' && <div className="h-[34px]" />}
                      </td>
                    ))}
                  </tr>
                )}
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white font-bold text-slate-700">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={visibleCols.length + 1} className="p-10 text-center text-slate-400">
                      {isAr ? 'لا توجد حسابات بنكية مسجلة' : 'No bank accounts found'}
                    </td>
                  </tr>
                ) : (
                  filtered.map((row) => (
                    <tr key={row.id} className="h-[40px] hover:bg-slate-50 transition-colors border-b border-gray-200">
                      <td className="px-1 py-1 text-center relative border-e border-gray-200">
                        <div className="flex items-center justify-center">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setMenuId(menuId === row.id ? null : row.id);
                            }}
                            className={cn(
                              'w-7 h-7 rounded-[4px] flex items-center justify-center transition-all duration-150 cursor-pointer',
                              menuId === row.id
                                ? 'border border-[#FF6900] text-[#FF6900] bg-orange-50/30'
                                : 'border border-transparent hover:border-[#FF6900] text-slate-500 hover:text-[#FF6900] hover:bg-orange-50/20',
                            )}
                          >
                            <GripVertical size={16} />
                          </button>
                          {actionMenu(row)}
                        </div>
                      </td>
                      {visibleCols.map((c) => (
                        <td key={c.key} className="px-4 py-2 text-xs border-e border-gray-200 whitespace-nowrap">
                          {c.key === 'bankName' && row.bankName}
                          {c.key === 'accountNumber' && <span className="font-mono">{row.accountNumber}</span>}
                          {c.key === 'iban' && (
                            <span className="font-mono text-[11px] text-slate-500">{row.iban}</span>
                          )}
                          {c.key === 'employeeName' && row.employeeName}
                          {c.key === 'balance' && (
                            <span className="font-mono text-emerald-600 font-bold text-sm">{money(row.balance ?? 0)}</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map((row) => (
              <div
                key={row.id}
                className="bg-white border border-gray-300 rounded-[12px] p-4 shadow-2xs relative space-y-3"
              >
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-orange-50 text-[#FF6900] border border-orange-200">
                    {row.bankName}
                  </span>
                  <button
                    type="button"
                    onClick={() => setMenuId(menuId === row.id ? null : row.id)}
                    className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:text-[#FF6900] bg-slate-50"
                  >
                    <GripVertical size={16} />
                  </button>
                  {menuId === row.id && (
                    <div className="absolute left-3 top-12 min-w-[160px] bg-white rounded-lg shadow-xl border border-slate-200 py-1 z-[150] text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setMenuId(null);
                          openEdit(row);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-orange-50"
                      >
                        <Edit2 size={14} className="text-slate-400" />
                        <span>{isAr ? 'تعديل' : 'Edit'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuId(null);
                          setMovementFor(row);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-orange-50"
                      >
                        <Eye size={14} className="text-slate-400" />
                        <span>{isAr ? 'عرض حركة الحساب' : 'View Account Movement'}</span>
                      </button>
                      <div className="my-1 border-t border-slate-100" />
                      <button
                        type="button"
                        onClick={() => {
                          setMenuId(null);
                          onDelete(row.id);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50"
                      >
                        <Trash2 size={14} className="text-red-500" />
                        <span>{isAr ? 'حذف' : 'Delete'}</span>
                      </button>
                    </div>
                  )}
                </div>
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">{isAr ? 'رقم الحساب:' : 'Account No:'}</span>
                    <span className="font-mono font-bold text-slate-800">{row.accountNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">{isAr ? 'اسم الموظف:' : 'Employee:'}</span>
                    <span className="font-bold text-slate-800">{row.employeeName}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-100">
                    <span className="text-slate-400">{isAr ? 'الرصيد الحالي:' : 'Current Balance:'}</span>
                    <span className="font-mono font-black text-emerald-600 text-sm">{money(row.balance ?? 0)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs font-[Cairo]">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="relative w-full max-w-lg bg-white rounded-[12px] shadow-2xl overflow-hidden border border-slate-200"
            dir={isAr ? 'rtl' : 'ltr'}
          >
            <div className="px-4 flex items-center justify-between bg-[#FF6900] text-white h-[48px] sm:h-[56px] shrink-0 rounded-t-[12px]">
              <div className="flex items-center gap-2">
                <Landmark size={20} className="text-white" />
                <h3 className="font-black text-white text-[15px] sm:text-[16px]">
                  {editing
                    ? isAr
                      ? 'تعديل بيانات الحساب البنكي'
                      : 'Edit Bank Account'
                    : isAr
                      ? 'إضافة حساب بنكي جديد'
                      : 'Add New Bank Account'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-all cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={onSubmit}>
              <div className="p-5 space-y-4 text-xs font-bold text-slate-700">
                <div>
                  <label className="block text-slate-700 mb-1.5">{isAr ? 'اسم البنك:' : 'Bank Name:'}</label>
                  <input
                    type="text"
                    required
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder={isAr ? 'مثال: البنك الأهلي المصري' : 'e.g. National Bank of Egypt'}
                    className="w-full h-[38px] px-3 border border-gray-300 rounded-[8px] focus:outline-none focus:border-[#FF6900]"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1.5">{isAr ? 'رقم الحساب:' : 'Account Number:'}</label>
                  <input
                    type="text"
                    required
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    placeholder={isAr ? 'مثال: 1029384756101' : 'e.g. 1029384756101'}
                    className="w-full h-[38px] px-3 border border-gray-300 rounded-[8px] focus:outline-none focus:border-[#FF6900] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1.5">{isAr ? 'رقم IBAN:' : 'IBAN Number:'}</label>
                  <input
                    type="text"
                    value={iban}
                    onChange={(e) => setIban(e.target.value)}
                    placeholder={isAr ? 'مثال: EG3800020001029384756101001' : 'e.g. EG380002...'}
                    className="w-full h-[38px] px-3 border border-gray-300 rounded-[8px] focus:outline-none focus:border-[#FF6900] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1.5">
                    {isAr ? 'اسم الموظف المسؤول:' : 'Responsible Employee:'}
                  </label>
                  <input
                    type="text"
                    value={employeeName}
                    onChange={(e) => setEmployeeName(e.target.value)}
                    placeholder={isAr ? 'مثال: أحمد محمود' : 'e.g. Ahmed Mahmoud'}
                    className="w-full h-[38px] px-3 border border-gray-300 rounded-[8px] focus:outline-none focus:border-[#FF6900]"
                  />
                </div>
              </div>
              <div className="px-4 py-3 bg-[#f3f4f6] border-t border-slate-200 flex justify-between items-center shrink-0">
                <button
                  type="submit"
                  disabled={saving}
                  className={cn(
                    'px-5 py-2 bg-[#FF6900] hover:bg-orange-600 text-white font-bold text-xs rounded-lg transition-all flex items-center gap-1.5 shadow-2xs',
                    saving ? 'opacity-60 cursor-not-allowed pointer-events-none' : 'cursor-pointer',
                  )}
                >
                  <Save size={16} />
                  <span>{saving ? (isAr ? 'جاري الحفظ…' : 'Saving…') : isAr ? 'حفظ البيانات' : 'Save Data'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Undo2 size={16} className={isAr ? '' : 'rotate-180'} />
                  <span>{isAr ? 'إلغاء ورجوع' : 'Cancel'}</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {columnsOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/50 font-[Cairo]">
          <div className="bg-white rounded-[12px] border border-gray-300 shadow-2xl w-full max-w-sm overflow-hidden" dir={isAr ? 'rtl' : 'ltr'}>
            <div className="h-12 px-4 bg-[#FF6900] text-white flex items-center justify-between">
              <span className="font-black text-sm">{isAr ? 'تخصيص الأعمدة' : 'Customize Columns'}</span>
              <button type="button" onClick={() => setColumnsOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="p-4 space-y-2">
              {columns.map((c) => (
                <label key={c.key} className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={c.visible}
                    onChange={() =>
                      setColumns((prev) =>
                        prev.map((x) => (x.key === c.key ? { ...x, visible: !x.visible } : x)),
                      )
                    }
                    className="rounded border-gray-300 text-[#FF6900] focus:ring-[#FF6900]"
                  />
                  {c.label}
                </label>
              ))}
            </div>
            <div className="px-4 py-3 bg-slate-50 border-t flex justify-end">
              <button
                type="button"
                onClick={() => setColumnsOpen(false)}
                className="px-4 py-2 bg-[#FF6900] text-white text-xs font-bold rounded-lg"
              >
                {isAr ? 'تم' : 'Done'}
              </button>
            </div>
          </div>
        </div>
      )}

      {movementFor && (
        <BankMovementModal bankEntry={movementFor} onClose={() => setMovementFor(null)} lang={lang} />
      )}
    </div>
  );
}

/** Alias used by AccountsCanvasApp */
export function BankAccountsCategoryTab({ lang }: { lang: Lang }) {
  return <BankAccountsTab lang={lang} />;
}
