/**
 * Ported from AI Studio Qb (+ Cy/ky) — المحافظ الالكترونيه. Keep UI parity.
 */
import React, { useEffect, useMemo, useState } from 'react';
import {
  Smartphone,
  Plus,
  Settings,
  List,
  Grid,
  Filter,
  Search,
  X,
  Eye,
  Edit2,
  Eraser,
  Trash2,
  GripVertical,
  Save,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '../lib/utils';
import { ExportDataButton } from './ui/ExportDataButton';
import { AccountMovementModal, type Movement } from './AccountMovementModal';
import {
  loadCanvasEWallets,
  persistCanvasEWallet,
  removeCanvasEWallet,
  type CanvasEWallet,
} from '@/lib/canvas/eWalletPersistence';
import { whenCanvasAuthReady } from '@/lib/canvas/waitAuth';
import { bankAccountsApi } from '@/lib/api/banking';
import { fetchEmployees } from '@/lib/api/employees';

type Lang = 'ar' | 'en';

type EWallet = {
  id: string;
  apiId?: string;
  providerId?: string;
  methodName: 'wallet' | 'insta';
  phoneNumber: string;
  employeeName: string;
  bankAccount?: string;
  bankAccountId?: string;
  isLinkedToBank?: boolean;
  isEmployeeActive?: boolean;
  balance: number;
};

const INITIAL: EWallet[] = [];

function money(n: number, isAr: boolean) {
  return `${(n ?? 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ${isAr ? 'ج.م' : 'EGP'}`;
}

function methodLabel(m: string, isAr: boolean) {
  if (m === 'wallet') return isAr ? 'محفظة الكترونية' : 'E-Wallet';
  if (m === 'insta') return isAr ? 'انستا' : 'InstaPay';
  return m;
}

function methodFromProviderName(name: string): 'wallet' | 'insta' {
  const n = String(name || '').trim().toLowerCase();
  if (n === 'insta' || n === 'instapay' || n.includes('insta')) return 'insta';
  return 'wallet';
}

function eWalletFromCanvas(c: CanvasEWallet): EWallet {
  const methodName = methodFromProviderName(c.providerName);
  const bankAccountId = c.bankAccountId || undefined;
  const isLinkedToBank = methodName === 'insta' && !!bankAccountId;
  return {
    id: c.id,
    apiId: c.apiId,
    providerId: c.providerId,
    methodName,
    phoneNumber: c.walletNumber,
    employeeName: isLinkedToBank ? '' : c.employeeName || '',
    bankAccount: c.bankAccountLabel || '',
    bankAccountId,
    isLinkedToBank,
    isEmployeeActive: !isLinkedToBank,
    balance: c.balance,
  };
}

function eWalletToCanvas(row: EWallet): CanvasEWallet {
  const linked = row.methodName === 'insta' && row.isLinkedToBank && row.bankAccountId;
  return {
    id: row.id,
    apiId: row.apiId,
    providerName: row.methodName,
    walletNumber: row.phoneNumber,
    employeeName: linked ? '' : row.employeeName,
    balance: row.balance,
    providerId: row.providerId,
    bankAccountId: linked ? row.bankAccountId : null,
    bankAccountLabel: linked ? row.bankAccount : '',
  };
}

function buildMovements(wallet: EWallet, isAr: boolean): Movement[] {
  return [];
}

function SearchableSelect({
  label,
  placeholder,
  options,
  value,
  onChange,
  isAr,
  disabled,
  triggerClassName,
}: {
  label?: string;
  placeholder: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
  isAr: boolean;
  disabled?: boolean;
  triggerClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const ref = React.useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);
  const filtered = useMemo(
    () => (q ? options.filter((o) => o.toLowerCase().includes(q.toLowerCase())) : options),
    [options, q],
  );
  return (
    <div className={cn('space-y-1 w-full relative', disabled && 'pointer-events-none')} ref={ref}>
      {label && <label className="block text-xs font-bold text-slate-700">{label}</label>}
      <div
        onClick={() => !disabled && setOpen(!open)}
        className={cn(
          'w-full h-[38px] border border-gray-300 rounded-[8px] py-1.5 px-3 text-xs outline-none bg-slate-50 hover:bg-white transition-all shadow-sm font-semibold text-slate-800 flex items-center justify-between cursor-pointer select-none',
          open && 'border-orange-500 ring-2 ring-orange-100 bg-white',
          triggerClassName,
        )}
      >
        <span className={cn('truncate', !value && 'text-slate-400 font-normal')}>{value || placeholder}</span>
        <span className={cn('text-slate-400 text-[10px]', open && 'text-orange-500')}>▾</span>
      </div>
      <AnimatePresence>
        {open && !disabled && (
          <motion.div
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            className="absolute z-[999] mt-1 w-full bg-white border border-gray-300 rounded-[5px] shadow-2xl overflow-hidden flex flex-col"
          >
            <div className="p-2 border-b border-gray-200 bg-slate-50">
              <input
                type="text"
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={isAr ? 'بحث سريع...' : 'Quick search...'}
                className="w-full bg-white border border-gray-300 rounded-[5px] py-1.5 px-3 text-xs outline-none focus:border-orange-500 font-bold"
              />
            </div>
            <div className="p-1 max-h-[220px] overflow-y-auto">
              {filtered.length === 0 && !q.trim() ? (
                <div className="p-4 text-center text-slate-400 text-xs font-bold italic">
                  {isAr ? 'لا يوجد موظفون — اكتب الاسم يدوياً' : 'No employees — type a name'}
                </div>
              ) : null}
              {q.trim() && !filtered.some((o) => o === q.trim()) ? (
                <div
                  onClick={() => {
                    onChange(q.trim());
                    setOpen(false);
                    setQ('');
                  }}
                  className="px-3 py-2 text-xs font-bold cursor-pointer rounded-lg text-[#FF6900] hover:bg-orange-50"
                >
                  {isAr ? `استخدام «${q.trim()}»` : `Use “${q.trim()}”`}
                </div>
              ) : null}
              {filtered.map((opt) => (
                <div
                  key={opt}
                  onClick={() => {
                    onChange(opt);
                    setOpen(false);
                    setQ('');
                  }}
                  className={cn(
                    'px-3 py-2 text-xs font-bold cursor-pointer rounded-lg transition-colors',
                    value === opt ? 'bg-orange-500 text-white' : 'text-slate-700 hover:bg-orange-50',
                  )}
                >
                  {opt}
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ZeroWalletBalanceModal({
  wallet,
  onClose,
  onConfirm,
  lang,
}: {
  wallet: EWallet;
  onClose: () => void;
  onConfirm: () => void;
  lang: Lang;
}) {
  const isAr = lang === 'ar';
  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs font-[Cairo]">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="relative w-full max-w-md bg-white rounded-[12px] shadow-2xl overflow-hidden border border-red-200"
        dir={isAr ? 'rtl' : 'ltr'}
      >
        <div className="px-4 flex items-center justify-between bg-red-600 text-white h-[50px] shrink-0 rounded-t-[12px]">
          <div className="flex items-center gap-2">
            <AlertTriangle size={20} className="text-white" />
            <h3 className="font-black text-[15px]">
              {isAr ? 'تأكيد تصفير رصيد المحفظة' : 'Confirm Zero Wallet Balance'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 hover:bg-white/20 rounded-lg transition-all text-white cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>
        <div className="p-5 space-y-4 text-xs font-bold text-slate-700">
          <div className="bg-red-50 border border-red-200 p-3.5 rounded-xl flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0 border border-red-200">
              <Eraser size={20} className="stroke-[2.5]" />
            </div>
            <div className="space-y-0.5">
              <span className="text-slate-900 font-black block text-sm">
                {wallet.phoneNumber} - {wallet.employeeName}
              </span>
              <span className="text-red-700 font-mono text-xs block">
                {isAr ? 'الرصيد الحالي المستهدف بالتصفير: ' : 'Target Balance to Zero: '}
                {money(wallet.balance ?? 0, isAr)}
              </span>
            </div>
          </div>
          <p className="text-slate-600 font-medium text-xs leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-200">
            {isAr
              ? 'هل أنت أصلًا متأكد من تصفير رصيد هذه المحفظة؟ سيتم إدراج حركة تسوية وتصفير بالرصيد وتحويل رصيد المحفظة الفعلي إلى 0.00 ج.م.'
              : 'Are you sure you want to zero the balance for this wallet? A settlement entry will be recorded and the wallet balance will become 0.00 EGP.'}
          </p>
        </div>
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 h-[36px] rounded-[8px] border border-slate-300 bg-white text-slate-700 font-bold hover:bg-slate-100 transition-colors text-xs cursor-pointer"
          >
            {isAr ? 'إلغاء ورجوع' : 'Cancel'}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-5 h-[36px] rounded-[8px] bg-red-600 hover:bg-red-700 text-white font-black transition-colors text-xs cursor-pointer shadow-sm flex items-center gap-1.5"
          >
            <Eraser size={15} />
            <span>{isAr ? 'تأكيد تصفير الرصيد' : 'Zero Balance Now'}</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}

export function EWalletsTab({ lang }: { lang: Lang }) {
  const isAr = lang === 'ar';
  const [rows, setRows] = useState<EWallet[]>(INITIAL);
  const [search, setSearch] = useState('');
  const [menuId, setMenuId] = useState<string | null>(null);
  const [viewing, setViewing] = useState<EWallet | null>(null);
  const [movementFor, setMovementFor] = useState<EWallet | null>(null);
  const [zeroFor, setZeroFor] = useState<EWallet | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [headerFilter, setHeaderFilter] = useState(false);
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [methodName, setMethodName] = useState<'wallet' | 'insta'>('wallet');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [employeeName, setEmployeeName] = useState('');
  const [isLinkedToBank, setIsLinkedToBank] = useState(false);
  const [bankAccount, setBankAccount] = useState('');
  const [bankAccountId, setBankAccountId] = useState('');
  const [bankOptions, setBankOptions] = useState<{ id: string; label: string }[]>([]);
  const [employeeOptions, setEmployeeOptions] = useState<string[]>([]);
  const [filterMethod, setFilterMethod] = useState('ALL');
  const [filterPhone, setFilterPhone] = useState('');
  const [filterEmployee, setFilterEmployee] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [columns, setColumns] = useState({
    methodName: true,
    phoneNumber: true,
    employeeName: true,
    bankAccount: true,
    currentBalance: true,
  });

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    const close = () => setMenuId(null);
    if (menuId) window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [menuId]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const [list, accounts, employees] = await Promise.all([
          loadCanvasEWallets(),
          bankAccountsApi.list().catch(() => []),
          fetchEmployees({ compact: true }).catch(() => []),
        ]);
        if (cancelled) return;
        setRows(list.map(eWalletFromCanvas));
        setBankOptions(
          (Array.isArray(accounts) ? accounts : [])
            .filter((a) => a.is_active !== false)
            .map((a) => ({
              id: a.id,
              label: `${a.bank_name || ''} - ${a.account_number || a.name_ar || ''}`.replace(/^\s*-\s*/, '').trim(),
            })),
        );
        const names = (Array.isArray(employees) ? employees : [])
          .filter((e) => e.is_active !== false)
          .map((e) => String(e.full_name || e.username || e.employee_code || '').trim())
          .filter(Boolean);
        setEmployeeOptions(Array.from(new Set(names)));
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

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return rows.filter((row) => {
      if (filterMethod !== 'ALL' && filterMethod !== 'all' && row.methodName !== filterMethod) return false;
      if (filterPhone && !row.phoneNumber.includes(filterPhone)) return false;
      if (filterEmployee && !row.employeeName.toLowerCase().includes(filterEmployee.toLowerCase())) return false;
      if (!q) return true;
      return (
        row.methodName.toLowerCase().includes(q) ||
        methodLabel(row.methodName, isAr).toLowerCase().includes(q) ||
        row.phoneNumber.toLowerCase().includes(q) ||
        row.employeeName.toLowerCase().includes(q) ||
        (row.bankAccount || '').toLowerCase().includes(q)
      );
    });
  }, [rows, search, filterMethod, filterPhone, filterEmployee, isAr]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize) || 1);
  const safePage = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [search, filterMethod, filterPhone, filterEmployee, pageSize]);

  const resetForm = () => {
    setEditingId(null);
    setMethodName('wallet');
    setPhoneNumber('');
    setEmployeeName('');
    setIsLinkedToBank(false);
    setBankAccount('');
    setBankAccountId('');
  };

  const openAdd = () => {
    resetForm();
    setModalOpen(true);
  };

  const openEdit = (row: EWallet) => {
    setEditingId(row.id);
    setMethodName(row.methodName);
    setPhoneNumber(row.phoneNumber);
    setEmployeeName(row.employeeName || '');
    setIsLinkedToBank(!!row.isLinkedToBank || !!row.bankAccountId);
    setBankAccount(row.bankAccount || '');
    setBankAccountId(row.bankAccountId || '');
    setModalOpen(true);
  };

  const onSave = async () => {
    if (saving) return;
    if (!phoneNumber.trim()) {
      window.alert(isAr ? 'يرجى إدخال رقم الهاتف.' : 'Please enter a phone number.');
      return;
    }
    if (methodName === 'insta' && isLinkedToBank && !bankAccountId) {
      window.alert(isAr ? 'يرجى اختيار الحساب البنكي.' : 'Please select a bank account.');
      return;
    }
    if (!(methodName === 'insta' && isLinkedToBank) && !employeeName) {
      window.alert(isAr ? 'يرجى اختيار الموظف المسؤول.' : 'Please select a responsible employee.');
      return;
    }
    const existing = editingId ? rows.find((r) => r.id === editingId) : undefined;
    const draft: EWallet = {
      id: editingId || `tmp-${Date.now()}`,
      apiId: existing?.apiId,
      providerId: existing?.providerId,
      methodName,
      phoneNumber,
      employeeName: methodName === 'insta' && isLinkedToBank ? '' : employeeName,
      bankAccount: methodName === 'insta' && isLinkedToBank ? bankAccount : '',
      bankAccountId: methodName === 'insta' && isLinkedToBank ? bankAccountId : undefined,
      isLinkedToBank: methodName === 'insta' && isLinkedToBank,
      isEmployeeActive: !(methodName === 'insta' && isLinkedToBank),
      balance: existing?.balance ?? 0,
    };
    setSaving(true);
    try {
      const saved = await persistCanvasEWallet(eWalletToCanvas(draft), { isNew: !existing?.apiId });
      const next = eWalletFromCanvas(saved);
      if (editingId) {
        setRows((prev) => prev.map((r) => (r.id === editingId ? next : r)));
        notify(isAr ? 'تم التعديل بنجاح' : 'Updated successfully');
      } else {
        setRows((prev) => [next, ...prev]);
        notify(isAr ? 'تمت الإضافة بنجاح' : 'Added successfully');
      }
      setModalOpen(false);
      resetForm();
    } catch (err: unknown) {
      console.error(err);
      const message = err instanceof Error ? err.message : '';
      alert(message || (isAr ? 'فشل حفظ المحفظة' : 'Failed to save e-wallet'));
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (id: string) => {
    const { confirmDelete } = await import('@/components/ui/confirm-dialog');
    const ok = await confirmDelete(isAr ? 'هل أنت متأكد من الحذف؟' : 'Are you sure you want to delete?', { isAr });
    if (!ok) return;
    const row = rows.find((r) => r.id === id);
    if (!row) return;
    try {
      await removeCanvasEWallet(eWalletToCanvas(row));
      setRows((prev) => prev.filter((r) => r.id !== id));
      notify(isAr ? 'تم الحذف بنجاح' : 'Deleted successfully');
    } catch (err: unknown) {
      console.error(err);
      const message = err instanceof Error ? err.message : '';
      alert(message || (isAr ? 'فشل الحذف' : 'Delete failed'));
    }
  };

  const onZero = (id: string) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, balance: 0 } : r)));
    setZeroFor(null);
    notify(isAr ? 'تم تصفير رصيد المحفظة بنجاح' : 'Wallet balance zeroed successfully');
  };

  const actionMenu = (row: EWallet) =>
    menuId === row.id && (
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'absolute top-full mt-1 min-w-[130px] w-max bg-white rounded-[8px] shadow-xl border border-slate-200 py-1 z-[150] font-[Cairo]',
          isAr ? 'right-0 text-right' : 'left-0 text-left',
        )}
      >
        <button
          type="button"
          onClick={() => {
            setMenuId(null);
            setViewing(row);
          }}
          className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-slate-700 hover:text-[#FF6900] hover:bg-orange-50/50 transition-colors cursor-pointer group text-start"
        >
          <Eye size={15} className="text-slate-400 group-hover:text-[#FF6900] transition-colors shrink-0" />
          <span>{isAr ? 'عرض' : 'View'}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setMenuId(null);
            openEdit(row);
          }}
          className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-slate-700 hover:text-[#FF6900] hover:bg-orange-50/50 transition-colors cursor-pointer group text-start"
        >
          <Edit2 size={15} className="text-slate-400 group-hover:text-[#FF6900] transition-colors shrink-0" />
          <span>{isAr ? 'تعديل' : 'Edit'}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setMenuId(null);
            setMovementFor(row);
          }}
          className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-slate-700 hover:text-[#FF6900] hover:bg-orange-50/50 transition-colors cursor-pointer group text-start"
        >
          <Eye size={15} className="text-slate-400 group-hover:text-[#FF6900] transition-colors shrink-0" />
          <span>{isAr ? 'عرض حركة المحفظة' : 'View Wallet Movement'}</span>
        </button>
        <div className="my-1 border-t-2 border-red-500/80" />
        <button
          type="button"
          onClick={() => {
            setMenuId(null);
            setZeroFor(row);
          }}
          className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[13px] font-bold text-red-600 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer group text-start"
        >
          <Eraser size={15} className="text-red-500 group-hover:text-red-600 transition-colors shrink-0 stroke-[2.5]" />
          <span>{isAr ? 'تصفير رصيد المحفظة' : 'Zero Wallet Balance'}</span>
        </button>
        <div className="my-1 border-t border-slate-100" />
        <button
          type="button"
          onClick={() => {
            setMenuId(null);
            onDelete(row.id);
          }}
          className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-slate-700 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer group text-start"
        >
          <Trash2 size={15} className="text-red-500 group-hover:text-red-600 transition-colors shrink-0 stroke-[2]" />
          <span>{isAr ? 'حذف' : 'Delete'}</span>
        </button>
      </div>
    );

  return (
    <div className={cn('space-y-4', isAr ? 'rtl font-[Cairo]' : 'ltr')}>
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-4 right-4 z-[200] bg-emerald-500 text-white px-6 py-3 rounded-xl shadow-lg flex items-center gap-3 font-bold"
          >
            <CheckCircle2 className="w-5 h-5" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="bg-white shadow-sm border border-gray-300 rounded-[8px] h-[76px] pt-[9px] pb-[9px] px-[10px] mb-[18px] -mx-[8px]">
        <div className="flex items-center justify-between h-full gap-4">
          <div className="space-y-0.5 overflow-hidden">
            <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate">
              <Smartphone className="w-5 h-5 text-[#FF6900] shrink-0" />
              <span className="truncate">{isAr ? 'المحافظ الالكترونيه' : 'E-Wallets'}</span>
            </h2>
            <p className="text-[10px] sm:text-xs text-slate-500 truncate">
              {isAr ? 'اضافه ارقام محافظ او انستا لاستقبال المدفوعات' : 'Add wallet or Insta numbers to receive payments'}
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
                {isAr ? 'اضافه محفظه الكترونيه' : 'Add E-Wallet'}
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
                  className="absolute right-2.5 rtl:left-2.5 rtl:right-auto top-1/2 -translate-y-1/2 text-slate-400 hover:text-orange-500"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>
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
                        onClick={() => {
                          setFilterMethod('ALL');
                          setFilterPhone('');
                          setFilterEmployee('');
                        }}
                        className="text-red-500 hover:text-red-700 cursor-pointer inline-flex"
                      >
                        <X size={16} />
                      </button>
                    )}
                  </th>
                  {columns.methodName && (
                    <th className="px-4 py-3 font-bold border-e border-orange-400/50 whitespace-nowrap">
                      {isAr ? 'وسيله الدفع' : 'Payment Method'}
                    </th>
                  )}
                  {columns.phoneNumber && (
                    <th className="px-4 py-3 font-bold border-e border-orange-400/50 whitespace-nowrap">
                      {isAr ? 'رقم الهاتف' : 'Phone Number'}
                    </th>
                  )}
                  {columns.employeeName && (
                    <th className="px-4 py-3 font-bold border-e border-orange-400/50 whitespace-nowrap">
                      {isAr ? 'الموظف المسؤول' : 'Responsible Employee'}
                    </th>
                  )}
                  {columns.bankAccount && (
                    <th className="px-4 py-3 font-bold border-e border-orange-400/50 whitespace-nowrap">
                      {isAr ? 'الحساب البنكى' : 'Bank Account'}
                    </th>
                  )}
                  {columns.currentBalance && (
                    <th className="px-4 py-3 font-bold border-e border-orange-400/50 whitespace-nowrap">
                      {isAr ? 'الرصيد الحالي' : 'Current Balance'}
                    </th>
                  )}
                </tr>
                {headerFilter && (
                  <tr className="bg-white border-b border-gray-200 text-slate-700">
                    <td className="p-1 text-center border-e border-gray-200" />
                    {columns.methodName && (
                      <td className="p-[1.5px] border-e border-gray-200 h-[34px]">
                        <select
                          value={filterMethod}
                          onChange={(e) => setFilterMethod(e.target.value)}
                          className="w-full h-full text-xs px-2 bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white rounded-[3px] outline-none font-bold text-slate-700"
                        >
                          <option value="ALL">{isAr ? 'الكل' : 'All'}</option>
                          <option value="wallet">{isAr ? 'محفظة الكترونية' : 'E-Wallet'}</option>
                          <option value="insta">{isAr ? 'انستا' : 'InstaPay'}</option>
                        </select>
                      </td>
                    )}
                    {columns.phoneNumber && (
                      <td className="p-[1.5px] border-e border-gray-200">
                        <input
                          type="text"
                          value={filterPhone}
                          onChange={(e) => setFilterPhone(e.target.value)}
                          placeholder={isAr ? 'بحث...' : 'Search...'}
                          className="w-full h-[34px] px-2 text-xs rounded-[3px] bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white focus:outline-none"
                        />
                      </td>
                    )}
                    {columns.employeeName && (
                      <td className="p-[1.5px] border-e border-gray-200">
                        <input
                          type="text"
                          value={filterEmployee}
                          onChange={(e) => setFilterEmployee(e.target.value)}
                          placeholder={isAr ? 'بحث...' : 'Search...'}
                          className="w-full h-[34px] px-2 text-xs rounded-[3px] bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white focus:outline-none"
                        />
                      </td>
                    )}
                    {columns.bankAccount && <td className="p-[1.5px] border-e border-gray-200"><div className="h-[34px]" /></td>}
                    {columns.currentBalance && <td className="p-[1.5px] border-e border-gray-200"><div className="h-[34px]" /></td>}
                  </tr>
                )}
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white font-bold text-slate-700">
                {paged.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-10 text-center text-slate-400">
                      {isAr ? 'لا توجد محافظ مسجلة' : 'No e-wallets found'}
                    </td>
                  </tr>
                ) : (
                  paged.map((row) => (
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
                              'w-7 h-7 rounded-[4px] flex items-center justify-center transition-all duration-150 cursor-pointer group',
                              menuId === row.id
                                ? 'border border-[#FF6900] text-[#FF6900] bg-orange-50/30 shadow-2xs'
                                : 'border border-transparent hover:border-[#FF6900] text-slate-500 hover:text-[#FF6900] hover:bg-orange-50/20',
                            )}
                            title={isAr ? 'خيارات الإجراءات' : 'Action options'}
                          >
                            <GripVertical size={16} className="transition-colors" />
                          </button>
                          {actionMenu(row)}
                        </div>
                      </td>
                      {columns.methodName && (
                        <td className="h-[40px] px-4 py-0 font-bold text-xs border-e border-gray-200 whitespace-nowrap align-middle">
                          {methodLabel(row.methodName, isAr)}
                        </td>
                      )}
                      {columns.phoneNumber && (
                        <td className="h-[40px] px-4 py-0 font-mono text-xs border-e border-gray-200 whitespace-nowrap align-middle">
                          {row.phoneNumber}
                        </td>
                      )}
                      {columns.employeeName && (
                        <td className="h-[40px] px-4 py-0 text-xs border-e border-gray-200 whitespace-nowrap align-middle">
                          {row.employeeName || '-'}
                        </td>
                      )}
                      {columns.bankAccount && (
                        <td className="h-[40px] px-4 py-0 text-xs border-e border-gray-200 whitespace-nowrap align-middle">
                          {row.bankAccount || '-'}
                        </td>
                      )}
                      {columns.currentBalance && (
                        <td className="h-[40px] px-4 py-0 font-mono font-black text-emerald-600 align-middle border-e border-gray-200">
                          {money(row.balance ?? 0, isAr)}
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {paged.map((row) => (
              <div key={row.id} className="bg-white border border-gray-300 rounded-[12px] p-4 shadow-2xs relative space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-orange-50 text-[#FF6900] border border-orange-200">
                    {row.phoneNumber}
                  </span>
                  <button
                    type="button"
                    onClick={() => setMenuId(menuId === row.id ? null : row.id)}
                    className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:text-[#FF6900] bg-slate-50"
                  >
                    <GripVertical size={16} />
                  </button>
                  {actionMenu(row)}
                </div>
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">{isAr ? 'وسيله الدفع' : 'Payment Method'}:</span>
                    <span className="font-bold text-slate-800">{methodLabel(row.methodName, isAr)}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">{isAr ? 'الموظف المسؤول' : 'Employee'}:</span>
                    <span className="font-bold text-slate-800">{row.employeeName || '-'}</span>
                  </div>
                  <div className="flex justify-between gap-2 pt-2 border-t border-slate-100">
                    <span className="text-slate-400">{isAr ? 'الرصيد الحالي' : 'Balance'}:</span>
                    <span className="font-mono font-black text-emerald-600 text-sm">{money(row.balance ?? 0, isAr)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="px-3 py-2.5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-600">
          <div className="flex items-center gap-2">
            <span>{isAr ? 'عرض' : 'Show'}</span>
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value) || 10)}
              className="h-8 px-2 border border-slate-300 rounded-md bg-white"
            >
              {[5, 10, 15, 20, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-8 px-2 rounded-md border border-slate-300 bg-white disabled:opacity-40"
            >
              {isAr ? 'السابق' : 'Prev'}
            </button>
            <span className="px-2">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="h-8 px-2 rounded-md border border-slate-300 bg-white disabled:opacity-40"
            >
              {isAr ? 'التالي' : 'Next'}
            </button>
          </div>
          <span>
            {isAr
              ? `عرض ${paged.length} من أصل ${filtered.length}`
              : `Showing ${paged.length} of ${filtered.length}`}
          </span>
        </div>
      </div>

      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-[12px] shadow-2xl overflow-hidden border border-gray-300 flex flex-col"
              dir={isAr ? 'rtl' : 'ltr'}
            >
              <div className="px-4 flex items-center justify-between bg-[#FF6900] text-white h-[48px] sm:h-[56px] shrink-0 rounded-t-[12px]">
                <div className="flex items-center gap-2">
                  <Smartphone size={18} className="text-white" />
                  <h3 className="font-black text-[15px] sm:text-[16px]">
                    {editingId
                      ? isAr
                        ? 'تعديل محفظة الكترونية'
                        : 'Edit E-Wallet'
                      : isAr
                        ? 'اضافه محفظه الكترونيه'
                        : 'Add E-Wallet'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-1 hover:bg-white/20 rounded-lg transition-all text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-4 sm:p-5 space-y-3 flex-1">
                <div className="space-y-1">
                  <label className="block text-[12px] font-bold text-gray-700">
                    {isAr ? 'وسيله الدفع' : 'Payment Method'}
                  </label>
                  <select
                    value={methodName}
                    onChange={(e) => {
                      const v = e.target.value as 'wallet' | 'insta';
                      setMethodName(v);
                      if (v === 'insta') {
                        setIsLinkedToBank(true);
                        setEmployeeName('');
                      } else {
                        setIsLinkedToBank(false);
                        setBankAccount('');
                        setBankAccountId('');
                      }
                    }}
                    className="w-full h-[38px] border border-gray-300 rounded-[8px] px-3 text-sm focus:border-[#FF6900] outline-none bg-white font-bold"
                  >
                    <option value="wallet">{isAr ? 'محفظة الكترونية' : 'E-Wallet'}</option>
                    <option value="insta">{isAr ? 'انستا' : 'InstaPay'}</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-[12px] font-bold text-gray-700">
                    {isAr ? 'رقم الهاتف' : 'Phone Number'}
                  </label>
                  <input
                    type="text"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="w-full h-[38px] border border-gray-300 rounded-[8px] px-3 text-sm focus:border-[#FF6900] outline-none bg-white font-mono font-bold"
                    placeholder="01xxxxxxxxx"
                  />
                </div>
                {methodName === 'insta' && (
                  <div className="space-y-2 bg-blue-50/30 p-2.5 rounded-xl border border-blue-100">
                    <label className="flex items-center gap-2 cursor-pointer group">
                      <input
                        type="checkbox"
                        checked={isLinkedToBank}
                        onChange={(e) => {
                          setIsLinkedToBank(e.target.checked);
                          if (e.target.checked) setEmployeeName('');
                        }}
                        className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
                      />
                      <span className="text-[12px] font-black text-blue-800 group-hover:text-blue-600 transition-colors">
                        {isAr ? 'مرتبط بحساب بنكى' : 'Linked to Bank Account'}
                      </span>
                    </label>
                    <SearchableSelect
                      label={isAr ? 'الحساب البنكى المرتبط' : 'Linked Bank Account'}
                      placeholder={isAr ? 'اختر حساب بنكى...' : 'Select Bank Account...'}
                      options={bankOptions.map((b) => b.label)}
                      value={bankAccount}
                      onChange={(label) => {
                        setBankAccount(label);
                        const hit = bankOptions.find((b) => b.label === label);
                        setBankAccountId(hit?.id || '');
                      }}
                      isAr={isAr}
                      disabled={!isLinkedToBank}
                      triggerClassName={cn(
                        'rounded-[8px] h-[36px] shadow-sm',
                        !isLinkedToBank && 'bg-slate-100 opacity-60 cursor-not-allowed',
                      )}
                    />
                  </div>
                )}
                <div className="space-y-1">
                  <label
                    className={cn(
                      'block text-[12px] font-bold text-gray-700',
                      isLinkedToBank && methodName === 'insta' && 'opacity-50',
                    )}
                  >
                    {isAr ? 'الموظف المسؤول' : 'Responsible Employee'}
                  </label>
                  <SearchableSelect
                    placeholder={isAr ? 'اختر الموظف المسؤول...' : 'Select Responsible Employee...'}
                    options={employeeOptions}
                    value={employeeName}
                    onChange={(v) => {
                      setEmployeeName(v);
                      if (v) {
                        setIsLinkedToBank(false);
                        setBankAccount('');
                        setBankAccountId('');
                      }
                    }}
                    isAr={isAr}
                    disabled={methodName === 'insta' && isLinkedToBank}
                    triggerClassName={cn(
                      'rounded-[8px] h-[38px] shadow-sm',
                      methodName === 'insta' && isLinkedToBank && 'bg-slate-100 opacity-60 cursor-not-allowed',
                    )}
                  />
                </div>
              </div>
              <div className="px-4 sm:px-6 py-3.5 bg-slate-50 border-t border-gray-200 flex justify-end items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 h-[36px] rounded-[8px] border border-gray-300 bg-white text-gray-700 font-bold hover:bg-gray-100 transition-colors cursor-pointer text-xs"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void onSave()}
                  className={cn(
                    'px-6 h-[36px] rounded-[8px] text-white bg-[#FF6900] font-bold hover:bg-[#e65c00] transition-colors flex items-center justify-center gap-2 shadow-sm text-xs',
                    saving ? 'opacity-60 cursor-not-allowed pointer-events-none' : 'cursor-pointer',
                  )}
                >
                  <Save className="w-4 h-4" />
                  {saving ? (isAr ? 'جاري الحفظ…' : 'Saving…') : isAr ? 'حفظ' : 'Save'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {viewing && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setViewing(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-[12px] shadow-2xl overflow-hidden border border-gray-300 max-h-[85vh] flex flex-col"
              dir={isAr ? 'rtl' : 'ltr'}
            >
              <div className="px-4 flex items-center justify-between bg-[#FF6900] text-white h-[48px] sm:h-[56px] shrink-0 rounded-t-[12px]">
                <div className="flex items-center gap-2">
                  <Eye size={18} className="text-white" />
                  <h3 className="font-black text-[15px] sm:text-[16px]">
                    {isAr ? 'بيانات المحفظة الإلكترونية' : 'E-Wallet Details'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setViewing(null)}
                  className="p-1 hover:bg-white/20 rounded-lg text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-4 sm:p-6 space-y-3 font-[Cairo] overflow-y-auto flex-1">
                <div className="bg-slate-50 p-3.5 rounded-[8px] border border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">{isAr ? 'وسيلة الدفع' : 'Payment Method'}</span>
                  <span className="text-sm font-black text-[#FF6900] bg-orange-50 px-3 py-1 rounded-md border border-orange-200">
                    {methodLabel(viewing.methodName, isAr)}
                  </span>
                </div>
                <div className="bg-slate-50 p-3.5 rounded-[8px] border border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">{isAr ? 'رقم الهاتف' : 'Phone Number'}</span>
                  <span className="text-sm font-mono font-bold text-slate-800" dir="ltr">
                    {viewing.phoneNumber}
                  </span>
                </div>
                <div className="bg-slate-50 p-3.5 rounded-[8px] border border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">{isAr ? 'اسم الموظف' : 'Employee Name'}</span>
                  <span className="text-sm font-bold text-slate-800">{viewing.employeeName || '-'}</span>
                </div>
                {viewing.bankAccount && (
                  <div className="bg-blue-50/40 p-3.5 rounded-[8px] border border-blue-200 flex items-center justify-between">
                    <span className="text-xs font-bold text-blue-600">
                      {isAr ? 'الحساب البنكي المرتبط' : 'Linked Bank Account'}
                    </span>
                    <span className="text-sm font-black text-blue-800">{viewing.bankAccount}</span>
                  </div>
                )}
                <div className="bg-emerald-50/50 p-3.5 rounded-[8px] border border-emerald-200 flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-700">{isAr ? 'الرصيد الحالي' : 'Current Balance'}</span>
                  <span className="text-sm font-mono font-black text-emerald-700">{money(viewing.balance ?? 0, isAr)}</span>
                </div>
              </div>
              <div className="px-4 sm:px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
                <button
                  type="button"
                  onClick={() => setViewing(null)}
                  className="px-6 h-[36px] rounded-[8px] border border-slate-300 bg-white text-slate-700 font-bold hover:bg-slate-100 transition-colors text-xs cursor-pointer"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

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
              {(
                [
                  ['methodName', isAr ? 'وسيله الدفع' : 'Payment Method'],
                  ['phoneNumber', isAr ? 'رقم الهاتف' : 'Phone Number'],
                  ['employeeName', isAr ? 'الموظف المسؤول' : 'Responsible Employee'],
                  ['bankAccount', isAr ? 'الحساب البنكى' : 'Bank Account'],
                  ['currentBalance', isAr ? 'الرصيد الحالي' : 'Current Balance'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={columns[key]}
                    onChange={() => setColumns((prev) => ({ ...prev, [key]: !prev[key] }))}
                    className="rounded border-gray-300 text-[#FF6900] focus:ring-[#FF6900]"
                  />
                  {label}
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

      <AnimatePresence>
        {zeroFor && (
          <ZeroWalletBalanceModal
            wallet={zeroFor}
            lang={lang}
            onClose={() => setZeroFor(null)}
            onConfirm={() => onZero(zeroFor.id)}
          />
        )}
      </AnimatePresence>

      {movementFor && (
        <AccountMovementModal
          lang={lang}
          icon={Smartphone}
          titleAr="تفاصيل حركة المحفظة"
          titleEn="Wallet Movement Details"
          subtitle={`${movementFor.phoneNumber} - ${movementFor.employeeName || '-'} (${methodLabel(movementFor.methodName, isAr)})`}
          balance={Number(movementFor.balance ?? 0)}
          movements={buildMovements(movementFor, isAr)}
          onClose={() => setMovementFor(null)}
        />
      )}
    </div>
  );
}

/** Route alias: sales-payment-methods */
export function SalesPaymentMethodsTab({ lang }: { lang: Lang }) {
  return <EWalletsTab lang={lang} />;
}
