/**
 * Studio `wm` — تحصيل اقساط عملاء - فرد (Customer Installments Collection - Individual)
 * Exact port from ma7aly-erp.ai.studio vouchers submenu.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Wallet,
  Plus,
  Search,
  X,
  Filter,
  Settings,
  LayoutGrid,
  List,
  MoreVertical,
  Eye,
  Edit2,
  Trash2,
  RefreshCw,
  FileText,
  Banknote,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Check,
  CheckSquare,
  Square,
  GripVertical,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  Printer,
  RotateCcw,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { ExportShareModal } from './ExportShareModal';
import { CustomerStatementReport } from './CustomerStatementReport';
import {
  customerCollectionApi,
  type CollectionCustomer,
} from '@/lib/api/cashVouchers';
import {
  receivablesApi,
  type InstallmentCollectionLine,
} from '@/lib/api/receivables';
import { whenCanvasAuthReady } from '@/lib/canvas/waitAuth';

type Lang = 'ar' | 'en';

type InstallmentCustomer = {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  previousBalance: number;
  installmentValue: number;
  currentBalance: number;
};

type PickerCustomer = {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  phone: string;
  idNumber: string;
  group: string;
  currentBalance: number;
  notes: string;
};

type ScheduleRow = {
  id: string;
  contractId?: string;
  dueDate: string;
  installmentValue: number;
  lateFee: number;
  totalInstallment: number;
  paid: number;
  remaining: number;
  notes: string;
  paymentDate: string;
};

type PayMethod = 'cash' | 'visa' | 'wallet_insta';

type PayRow = {
  id: string;
  method: PayMethod;
  amount: string;
  notes: string;
  operationNo: string;
  machine: string;
  wallet: string;
};

/** Studio internal list — hydrated from Turso collection API */
const INITIAL_ROWS: InstallmentCustomer[] = [];

function collectionToInstallmentRow(c: CollectionCustomer): InstallmentCustomer {
  return {
    id: c.id,
    code: c.code,
    nameAr: c.name_ar || c.code,
    nameEn: c.name_en || c.name_ar || c.code,
    previousBalance: Number(c.previous_balance) || 0,
    installmentValue: Number(c.installment_value) || 0,
    currentBalance: Number(c.current_balance) || 0,
  };
}

function collectionToPicker(c: CollectionCustomer): PickerCustomer {
  return {
    id: c.id,
    code: c.code,
    nameAr: c.name_ar || c.code,
    nameEn: c.name_en || c.name_ar || c.code,
    phone: c.phone || '',
    idNumber: c.national_id || '',
    group: c.group_name || '',
    currentBalance: Number(c.current_balance) || 0,
    notes: c.notes || '',
  };
}

function todayIso() {
  return new Date().toISOString().split('T')[0];
}

function lineToScheduleRow(ln: InstallmentCollectionLine): ScheduleRow {
  const penalty = Number(ln.penalty_amount) || 0;
  const balance = Number(ln.balance) || 0;
  const principal = Math.max(0, balance - penalty);
  return {
    id: ln.id,
    contractId: ln.contract_id,
    dueDate: ln.effective_due_date || ln.due_date || todayIso(),
    installmentValue: principal || Number(ln.amount_due) || 0,
    lateFee: penalty,
    totalInstallment: Number(ln.total_amount) || balance,
    paid: Number(ln.amount_paid) || 0,
    remaining: balance,
    notes: ln.notes || '',
    paymentDate: todayIso(),
  };
}

function buildScheduleFromCustomer(c: CollectionCustomer | InstallmentCustomer | PickerCustomer | null): ScheduleRow[] {
  if (!c) return [];
  const total =
    'current_balance' in c
      ? Math.max(0, Number((c as CollectionCustomer).current_balance) || 0)
      : Math.max(0, Number((c as InstallmentCustomer).currentBalance) || 0);
  const instRaw =
    'installment_value' in c
      ? Number((c as CollectionCustomer).installment_value) || 0
      : Number((c as InstallmentCustomer).installmentValue) || 0;
  const inst = Math.max(100, instRaw || Math.round(total / 4) || 500);
  const count = Math.max(1, Math.min(6, Math.ceil((total || inst) / inst)));
  const rows: ScheduleRow[] = [];
  const baseDate = new Date();
  let rem = total;
  for (let i = 0; i < count; i++) {
    const d = new Date(baseDate);
    d.setMonth(d.getMonth() + i);
    const val = i === count - 1 ? Math.max(0, rem) : Math.min(inst, rem);
    rem = Math.max(0, rem - val);
    rows.push({
      id: `inst-${i + 1}`,
      dueDate: d.toISOString().split('T')[0],
      installmentValue: val || inst,
      lateFee: 0,
      totalInstallment: val || inst,
      paid: 0,
      remaining: val || inst,
      notes: '',
      paymentDate: todayIso(),
    });
  }
  return rows;
}

async function loadRealSchedule(
  customerId: string,
  _fallback: CollectionCustomer | InstallmentCustomer | PickerCustomer | null,
): Promise<{ rows: ScheduleRow[]; contractId: string | null; lockedTotal: number }> {
  try {
    const overview = await receivablesApi.installmentCollection(customerId, true);
    const lines = Array.isArray(overview?.lines) ? overview.lines : [];
    const rows = lines.map(lineToScheduleRow);
    const lockedTotal = rows.reduce((s, r) => s + (Number(r.remaining) || 0), 0);
    return { rows, contractId: rows[0]?.contractId || null, lockedTotal };
  } catch (err) {
    console.error(err);
    return { rows: [], contractId: null, lockedTotal: 0 };
  }
}

/** Studio `m0` — installment schedule sample */
const INITIAL_SCHEDULE: ScheduleRow[] = [];

const METHODS: { id: PayMethod; ar: string; en: string }[] = [
  { id: 'cash', ar: 'كاش', en: 'Cash' },
  { id: 'visa', ar: 'فيزا', en: 'Visa' },
  { id: 'wallet_insta', ar: 'محفظه او انستا', en: 'Wallet / Insta' },
];

const COL_LABELS: Record<string, { ar: string; en: string }> = {
  code: { ar: 'كود العميل', en: 'Customer Code' },
  name: { ar: 'اسم العميل', en: 'Customer Name' },
  previousBalance: { ar: 'رصيد سابق', en: 'Prev Balance' },
  installmentValue: { ar: 'قيمة القسط', en: 'Installment Value' },
  currentBalance: { ar: 'رصيد حالي', en: 'Current Balance' },
  actions: { ar: 'اجراءات', en: 'Actions' },
};

const newPayRow = (method: PayMethod = 'cash'): PayRow => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  method,
  amount: '',
  notes: '',
  operationNo: '',
  machine: '',
  wallet: '',
});

function fmt(n: number) {
  return Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });
}

function CustomizeColumnsModal({
  isOpen,
  onClose,
  visible,
  onApply,
  lang,
}: {
  isOpen: boolean;
  onClose: () => void;
  visible: Record<string, boolean>;
  onApply: (next: Record<string, boolean>) => void;
  lang: Lang;
}) {
  const isAr = lang === 'ar';
  const [draft, setDraft] = useState(visible);
  useEffect(() => {
    if (isOpen) setDraft(visible);
  }, [isOpen, visible]);
  if (!isOpen) return null;
  const keys = Object.keys(COL_LABELS);
  const enabled = keys.filter((key) => draft[key]).length;
  const allOn = keys.length > 0 && enabled === keys.length;
  const toggleAll = () => {
    const next = !allOn;
    const updated = { ...draft };
    keys.forEach((key) => {
      updated[key] = next;
    });
    setDraft(updated);
  };
  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
      onClick={onClose}
      dir={isAr ? 'rtl' : 'ltr'}
    >
      <div
        className="bg-white rounded-[8px] w-full max-w-xl shadow-2xl overflow-hidden border border-gray-200 flex flex-col font-[Cairo]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#FF6900] text-white h-[56px] min-h-[56px] px-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
              <Settings size={18} className="text-white" />
            </div>
            <div className="flex flex-col justify-center">
              <h3 className="text-[14px] font-black text-white leading-tight">
                {isAr ? 'شاشة تخصيص الأعمدة' : 'Customize Columns'}
              </h3>
              <span className="text-[11px] text-white/95 font-bold leading-tight mt-0.5">
                {isAr ? 'أقساط العملاء - فرد' : 'Customer Installments - Individual'}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 hover:bg-white/20 text-white rounded-lg transition-colors cursor-pointer"
            title={isAr ? 'إغلاق' : 'Close'}
          >
            <X size={18} />
          </button>
        </div>
        <div className="p-4 sm:p-5 max-h-[70vh] overflow-y-auto bg-white">
          <div className="flex items-center justify-between mb-3 px-0.5">
            <p className="text-xs font-bold text-slate-500">
              {isAr ? 'اختر الأعمدة المراد إظهارها في الجدول:' : 'Select columns to display in table:'}
            </p>
            <span className="text-[11px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
              {isAr ? `${enabled} من ${keys.length} أعمدة مفعلة` : `${enabled} of ${keys.length} selected`}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {keys.map((key) => {
              const on = !!draft[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, [key]: !prev[key] }))}
                  className={cn(
                    'h-[38px] min-h-[38px] px-3 rounded-[5px] border transition-all duration-150 flex items-center gap-2.5 select-none cursor-pointer text-start active:scale-[0.98]',
                    on
                      ? 'border-[#FF6900] bg-orange-50/40 text-[#FF6900] shadow-2xs'
                      : 'border-transparent bg-slate-50 text-slate-700 hover:bg-slate-100',
                  )}
                >
                  <GripVertical size={15} className={cn('shrink-0', on ? 'text-[#FF6900]' : 'text-slate-400')} />
                  <span className={cn('text-[12px] font-bold truncate flex-1 leading-none', on ? 'text-[#FF6900]' : 'text-slate-700')}>
                    {isAr ? COL_LABELS[key].ar : COL_LABELS[key].en}
                  </span>
                  {on && <Check size={14} className="text-[#FF6900] shrink-0 stroke-[2.5]" />}
                </button>
              );
            })}
          </div>
        </div>
        <div className="bg-[#f3f4f6] px-4 h-[46px] min-h-[46px] border-t border-gray-200 flex items-center justify-between shrink-0">
          <label className="flex items-center gap-2 cursor-pointer select-none group">
            <span className="relative flex items-center justify-center">
              <input
                type="checkbox"
                checked={allOn}
                onChange={toggleAll}
                className="peer h-4 w-4 cursor-pointer appearance-none rounded-[5px] border-2 border-gray-300 bg-white checked:border-[#FF6900] checked:bg-[#FF6900] transition-all"
              />
              <svg
                className="pointer-events-none absolute h-2.5 w-2.5 text-white opacity-0 peer-checked:opacity-100 transition-opacity"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </span>
            <span className="text-xs font-bold text-slate-700 group-hover:text-[#FF6900] transition-colors">
              {isAr ? 'اختيار الكل' : 'Select All'}
            </span>
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-[32px] px-3.5 border border-red-100 text-red-500 bg-red-50/50 hover:bg-red-50 rounded-[8px] text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
            >
              <span>{isAr ? 'الغاء ورجوع' : 'Cancel'}</span>
              {isAr ? <ChevronLeft size={13} className="opacity-70" /> : <ChevronRight size={13} className="opacity-70" />}
            </button>
            <button
              type="button"
              onClick={() => {
                onApply(draft);
                onClose();
              }}
              className="h-[32px] px-4 bg-[#FF6900] hover:bg-[#e05d00] text-white rounded-[8px] text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
            >
              <Check size={14} className="stroke-[2.5]" />
              <span>{isAr ? 'تطبيق' : 'Apply'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function RowActionsMenu({
  isAr,
  onCollect,
  onView,
  onRestructure,
  onStatement,
  onEdit,
  onDelete,
}: {
  isAr: boolean;
  onCollect: () => void;
  onView: () => void;
  onRestructure: () => void;
  onStatement: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative customer-action-dropdown">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className="w-7 h-7 flex items-center justify-center rounded-[4px] hover:bg-slate-100 text-slate-500"
        title={isAr ? 'خيارات' : 'Options'}
      >
        <MoreVertical size={16} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
          <div className="absolute top-full ltr:left-5 rtl:right-5 mt-1 min-w-[180px] w-max bg-white rounded-lg shadow-xl border border-gray-200 z-[100] py-1 overflow-hidden h-auto text-start">
            <button
              type="button"
              onClick={() => {
                onCollect();
                setOpen(false);
              }}
              className="w-full text-start px-4 py-2.5 text-[12.5px] font-bold text-slate-700 hover:bg-orange-50 hover:text-[#f06424] flex items-center gap-2.5 transition-colors cursor-pointer border-b border-gray-100"
            >
              <Plus size={13} className="text-orange-500" />
              {isAr ? 'تحصيل قسط' : 'Collect Installment'}
            </button>
            <button
              type="button"
              onClick={() => {
                onView();
                setOpen(false);
              }}
              className="w-full text-start px-4 py-2.5 text-[12.5px] font-bold text-slate-700 hover:bg-orange-50 hover:text-[#f06424] flex items-center gap-2.5 transition-colors cursor-pointer border-b border-gray-100"
            >
              <Eye size={13} className="text-blue-500" />
              {isAr ? 'عرض التفاصيل' : 'View Details'}
            </button>
            <button
              type="button"
              onClick={() => {
                onRestructure();
                setOpen(false);
              }}
              className="w-full text-start px-4 py-2.5 text-[12.5px] font-bold text-slate-700 hover:bg-orange-50 hover:text-[#f06424] flex items-center gap-2.5 transition-colors cursor-pointer border-b border-gray-100"
            >
              <RefreshCw size={13} className="text-blue-500" />
              {isAr ? 'هيكلة أقساط' : 'Restructure Installments'}
            </button>
            <button
              type="button"
              onClick={() => {
                onStatement();
                setOpen(false);
              }}
              className="w-full text-start px-4 py-2.5 text-[12.5px] font-bold text-slate-700 hover:bg-orange-50 hover:text-[#f06424] flex items-center gap-2.5 transition-colors cursor-pointer border-b border-gray-100"
            >
              <FileText size={13} className="text-emerald-500" />
              {isAr ? 'كشف حساب' : 'Statement'}
            </button>
            <button
              type="button"
              onClick={() => {
                onEdit();
                setOpen(false);
              }}
              className="w-full text-start px-4 py-2.5 text-[12.5px] font-bold text-slate-700 hover:bg-orange-50 hover:text-[#f06424] flex items-center gap-2.5 transition-colors cursor-pointer border-b border-gray-100"
            >
              <Edit2 size={13} className="text-amber-500" />
              {isAr ? 'تعديل' : 'Edit'}
            </button>
            <button
              type="button"
              onClick={() => {
                onDelete();
                setOpen(false);
              }}
              className="w-full text-start px-4 py-2.5 text-[12.5px] font-bold text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 transition-colors cursor-pointer"
            >
              <Trash2 size={13} />
              {isAr ? 'حذف' : 'Delete'}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export function CustomerInstallmentsTab({
  lang,
  actionCustomer,
  setActionCustomer,
  modalOnly = false,
  onCloseModal,
  actionRestructure = false,
}: {
  lang: Lang;
  customers?: unknown[];
  actionCustomer?: {
    id?: string;
    code?: string;
    nameAr?: string;
    nameEn?: string;
    balance?: number;
    restructure?: boolean;
  } | null;
  setActionCustomer?: (c: unknown) => void;
  modalOnly?: boolean;
  onCloseModal?: () => void;
  actionRestructure?: boolean;
}) {
  const isAr = lang === 'ar';

  const [rows, setRows] = useState<InstallmentCustomer[]>(INITIAL_ROWS);
  const [pickerCustomers, setPickerCustomers] = useState<PickerCustomer[]>([]);
  const [search, setSearch] = useState('');
  const [advOpen, setAdvOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [visible, setVisible] = useState({
    code: true,
    name: true,
    previousBalance: true,
    installmentValue: true,
    currentBalance: true,
    actions: true,
  });
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [fCode, setFCode] = useState('');
  const [fName, setFName] = useState('');
  const [fPrev, setFPrev] = useState('');
  const [fInst, setFInst] = useState('');
  const [fCurr, setFCurr] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [isRestructuring, setIsRestructuring] = useState(false);
  const [selected, setSelected] = useState<PickerCustomer | null>(null);
  const [pickQuery, setPickQuery] = useState('');
  const [pickOpen, setPickOpen] = useState(false);
  const [discount, setDiscount] = useState('');
  const [onlyRemaining, setOnlyRemaining] = useState(false);
  const [schedule, setSchedule] = useState<ScheduleRow[]>(() => INITIAL_SCHEDULE.map((r) => ({ ...r })));
  const [activeContractId, setActiveContractId] = useState<string | null>(null);
  const [lockedScheduleTotal, setLockedScheduleTotal] = useState(0);
  const [scheduleLoading, setScheduleLoading] = useState(false);
  const [payRows, setPayRows] = useState<PayRow[]>([newPayRow()]);
  const [statementCustomer, setStatementCustomer] = useState<InstallmentCustomer | null>(null);
  const pickRef = useRef<HTMLDivElement>(null);
  const actionHandledRef = useRef<string | null>(null);

  const openStatement = (row: InstallmentCustomer) => {
    // Studio `wm` fires toast; Customer Data shell opens fullscreen statement report.
    notify(isAr ? 'كشف حساب عميل' : 'Customer Statement');
    setStatementCustomer(row);
  };

  const sortIcon = (key: string) => {
    if (sort?.key !== key) return <ArrowUpDown size={12} className="text-white/60 shrink-0" />;
    return sort.direction === 'asc' ? (
      <ArrowUp size={12} className="text-white shrink-0" />
    ) : (
      <ArrowDown size={12} className="text-white shrink-0" />
    );
  };

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (pickRef.current && !pickRef.current.contains(e.target as Node)) setPickOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const list = await customerCollectionApi.list('individual');
        if (cancelled) return;
        const arr = Array.isArray(list) ? list : [];
        setRows(arr.map(collectionToInstallmentRow));
        setPickerCustomers(arr.map(collectionToPicker));
      } catch (err) {
        console.error(err);
      }
    };
    const stopVouchers = whenCanvasAuthReady('mahaly-vouchers-auth-ready', () => {
      void run();
    });
    const stopCustomers = whenCanvasAuthReady('mahaly-customers-auth-ready', () => {
      void run();
    });
    return () => {
      cancelled = true;
      stopVouchers();
      stopCustomers();
    };
  }, []);

  useEffect(() => {
    if (!actionCustomer?.id) {
      actionHandledRef.current = null;
      return;
    }
    if (actionHandledRef.current === actionCustomer.id) return;
    const hit =
      rows.find(
        (r) =>
          r.id === actionCustomer.id ||
          r.code === actionCustomer.code ||
          r.code === actionCustomer.id ||
          r.id === actionCustomer.code,
      ) ||
      ({
        id: String(actionCustomer.id),
        code: actionCustomer.code || String(actionCustomer.id),
        nameAr: actionCustomer.nameAr || '',
        nameEn: actionCustomer.nameEn || actionCustomer.nameAr || '',
        previousBalance: Number(actionCustomer.balance) || 0,
        installmentValue: 0,
        currentBalance: Number(actionCustomer.balance) || 0,
      } satisfies InstallmentCustomer);
    actionHandledRef.current = actionCustomer.id;
    openCollect(hit, Boolean(actionRestructure || actionCustomer.restructure));
    setActionCustomer?.(null);
    // openCollect is stable enough for one-shot deep-link from customer data
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actionCustomer, rows]);

  const resetAdv = () => {
    setFCode('');
    setFName('');
    setFPrev('');
    setFInst('');
    setFCurr('');
  };

  const filtered = useMemo(() => {
    let list = rows;
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (r) =>
          (r.nameAr && r.nameAr.includes(search)) ||
          (r.nameEn && r.nameEn.toLowerCase().includes(q)) ||
          (r.code && r.code.toLowerCase().includes(q)),
      );
    }
    if (advOpen) {
      if (fCode) list = list.filter((r) => r.code.toLowerCase().includes(fCode.toLowerCase()));
      if (fName) {
        const q = fName.toLowerCase();
        list = list.filter(
          (r) =>
            (r.nameAr && r.nameAr.toLowerCase().includes(q)) ||
            (r.nameEn && r.nameEn.toLowerCase().includes(q)),
        );
      }
      if (fPrev) list = list.filter((r) => String(r.previousBalance).includes(fPrev));
      if (fInst) list = list.filter((r) => String(r.installmentValue).includes(fInst));
      if (fCurr) list = list.filter((r) => String(r.currentBalance).includes(fCurr));
    }
    if (sort) {
      list = [...list].sort((a, b) => {
        let av: string | number = (a as any)[sort.key];
        let bv: string | number = (b as any)[sort.key];
        if (sort.key === 'name') {
          av = isAr ? a.nameAr : a.nameEn;
          bv = isAr ? b.nameAr : b.nameEn;
        }
        if (av === bv) return 0;
        if (av == null) return 1;
        if (bv == null) return -1;
        const cmp =
          typeof av === 'number' && typeof bv === 'number'
            ? av - bv
            : String(av).localeCompare(String(bv), isAr ? 'ar' : 'en');
        return sort.direction === 'asc' ? cmp : -cmp;
      });
    }
    return list;
  }, [rows, search, advOpen, fCode, fName, fPrev, fInst, fCurr, sort, isAr]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
  const allPageSelected = pageRows.length > 0 && pageRows.every((r) => selectedIds.includes(r.id));

  const toggleSort = (key: string) =>
    setSort((s) =>
      s?.key === key ? (s.direction === 'asc' ? { key, direction: 'desc' } : null) : { key, direction: 'asc' },
    );

  const toggleSelect = (id: string) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const paidTotal = useMemo(
    () => payRows.reduce((s, r) => s + (Number(r.amount) || 0), 0),
    [payRows],
  );
  const currentBal = selected?.currentBalance ?? 0;
  const remaining = Math.max(0, currentBal - paidTotal - (Number(discount) || 0));

  const computedSchedule = useMemo(() => {
    let pool = paidTotal;
    return schedule.map((r) => {
      const totalDue = r.installmentValue + (Number(r.lateFee) || 0);
      const paidHere = Math.min(totalDue, Math.max(0, pool));
      pool = Math.max(0, pool - paidHere);
      return {
        ...r,
        totalInstallment: totalDue,
        paid: paidHere,
        remaining: Math.max(0, totalDue - paidHere),
      };
    });
  }, [schedule, paidTotal]);

  const visibleSchedule = onlyRemaining
    ? computedSchedule.filter((r) => r.remaining > 0)
    : computedSchedule;

  const pickResults = useMemo(() => {
    const q = pickQuery.trim().toLowerCase();
    const list = q
      ? pickerCustomers.filter(
          (c) =>
            c.nameAr.includes(pickQuery) ||
            c.nameEn.toLowerCase().includes(q) ||
            c.code.toLowerCase().includes(q) ||
            c.phone.includes(q) ||
            c.idNumber.includes(q),
        )
      : pickerCustomers;
    return list;
  }, [pickQuery, pickerCustomers]);

  const openCollect = (row?: InstallmentCustomer, restructure = false) => {
    setIsRestructuring(restructure);
    setPickQuery('');
    setPickOpen(false);
    setDiscount('');
    setOnlyRemaining(false);
    setPayRows([newPayRow()]);
    setActiveContractId(null);
    setLockedScheduleTotal(0);
    setModalOpen(true);

    if (!row) {
      setSelected(null);
      setSchedule(INITIAL_SCHEDULE.map((r) => ({ ...r })));
      return;
    }

    const hit =
      pickerCustomers.find((c) => c.code === row.code || c.id === row.id) ||
      ({
        id: row.id,
        code: row.code,
        nameAr: row.nameAr,
        nameEn: row.nameEn,
        phone: '',
        idNumber: '',
        group: '',
        currentBalance: row.currentBalance,
        notes: '',
      } as PickerCustomer);
    const selectedRow = { ...hit, currentBalance: row.currentBalance };
    setSelected(selectedRow);
    setSchedule([]);
    setScheduleLoading(true);
    const customerKey = selectedRow.id || row.id || row.code;
    void loadRealSchedule(customerKey, row).then(({ rows: sched, contractId, lockedTotal }) => {
      setSchedule(sched);
      setActiveContractId(contractId);
      setLockedScheduleTotal(lockedTotal);
      setScheduleLoading(false);
    });
  };

  const closeModal = () => {
    setModalOpen(false);
    setSelected(null);
    setIsRestructuring(false);
    setActiveContractId(null);
    setLockedScheduleTotal(0);
    setScheduleLoading(false);
    onCloseModal?.();
  };

  const addMethod = () => {
    if (payRows.length >= 3) return;
    const next = METHODS.find((m) => !payRows.some((r) => r.method === m.id))?.id ?? 'cash';
    setPayRows((prev) => [...prev, newPayRow(next)]);
  };

  const onCollectSubmit = async () => {
    if (!selected) {
      notify(isAr ? 'يرجى اختيار عميل أولاً' : 'Please select a customer first');
      return;
    }
    if (isRestructuring) {
      const sum = schedule.reduce(
        (s, r) => s + (Number(r.installmentValue) || 0) + (Number(r.lateFee) || 0),
        0,
      );
      const target = lockedScheduleTotal || currentBal;
      if (Math.abs(sum - target) > 0.01) {
        notify(
          isAr
            ? 'يجب أن تتساوى قيمة الأقساط مع الرصيد الحالي'
            : 'Installment sum must equal current balance',
        );
        return;
      }
      if (!activeContractId) {
        notify(
          isAr
            ? 'لا يوجد عقد أقساط نشط لإعادة الهيكلة'
            : 'No active installment contract to restructure',
        );
        return;
      }
      try {
        await receivablesApi.restructureContract(activeContractId, {
          expected_total: String(target),
          lines: schedule.map((r) => ({
            id: r.id.startsWith('inst-') ? undefined : r.id,
            due_date: r.dueDate,
            balance: String(
              Math.max(0, (Number(r.installmentValue) || 0) + (Number(r.lateFee) || 0)),
            ),
          })),
        });
        const refreshed = await customerCollectionApi.list('individual');
        const arr = Array.isArray(refreshed) ? refreshed : [];
        setRows(arr.map(collectionToInstallmentRow));
        setPickerCustomers(arr.map(collectionToPicker));
        notify(isAr ? 'تم حفظ الهيكلة بنجاح' : 'Restructure saved successfully');
        closeModal();
      } catch (err: any) {
        console.error(err);
        alert(
          (err && (err.message || err.body?.detail)) ||
            (isAr ? 'فشل حفظ الهيكلة' : 'Failed to save restructure'),
        );
      }
      return;
    }
    if (paidTotal <= 0) {
      notify(
        isAr
          ? 'يرجى إدخال قيمة التحصيل في وسائل الدفع'
          : 'Please enter collection amount in payment methods',
      );
      return;
    }
    try {
      const payments = payRows
        .filter((r) => Number(r.amount) > 0)
        .map((r) => ({
          method: r.method,
          amount: String(Number(r.amount) || 0),
          operation_number: r.operationNo || undefined,
          notes: r.notes || undefined,
        }));
      const result = await customerCollectionApi.collect('individual', {
        customer: selected.id,
        payments,
      });
      const updated = result.customer
        ? collectionToInstallmentRow(result.customer)
        : {
            id: selected.id,
            code: selected.code,
            nameAr: selected.nameAr,
            nameEn: selected.nameEn,
            previousBalance: currentBal,
            installmentValue:
              rows.find((r) => r.id === selected.id || r.code === selected.code)?.installmentValue || 0,
            currentBalance: Math.max(0, currentBal - paidTotal),
          };
      setRows((prev) => {
        const idx = prev.findIndex((r) => r.id === updated.id || r.code === updated.code);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], ...updated, previousBalance: currentBal };
          return next;
        }
        return [updated, ...prev];
      });
      setPickerCustomers((prev) => {
        const mapped = collectionToPicker({
          id: updated.id,
          code: updated.code,
          name_ar: updated.nameAr,
          name_en: updated.nameEn,
          phone: selected.phone,
          whatsapp: '',
          national_id: selected.idNumber,
          group_name: selected.group,
          type_name: '',
          notes: selected.notes,
          previous_balance: String(updated.previousBalance),
          installment_value: String(updated.installmentValue),
          current_balance: String(updated.currentBalance),
        });
        const idx = prev.findIndex((c) => c.id === mapped.id || c.code === mapped.code);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = mapped;
          return next;
        }
        return [mapped, ...prev];
      });
      notify(
        isAr
          ? `تم تحصيل مبلغ ${Number(result.collected || paidTotal).toFixed(2)} ج.م بنجاح`
          : `Collected ${Number(result.collected || paidTotal).toFixed(2)} successfully`,
      );
      closeModal();
    } catch (err: any) {
      console.error(err);
      alert(
        (err && (err.message || err.body?.detail)) ||
          (isAr ? 'فشل تحصيل القسط' : 'Failed to collect installment'),
      );
    }
  };

  const nameOf = (r: InstallmentCustomer) => (isAr ? r.nameAr : r.nameEn);

  const FilterCell = ({
    value,
    onChange,
    center,
  }: {
    value: string;
    onChange: (v: string) => void;
    center?: boolean;
  }) => (
    <div className="relative flex items-center h-full w-full">
      <input
        type="text"
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setPage(1);
        }}
        placeholder={isAr ? 'بحث...' : 'Search...'}
        className={cn(
          'w-full h-full text-xs px-2 rtl:pl-7 rtl:pr-2 ltr:pr-7 ltr:pl-2 bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white rounded-[3px] outline-none font-bold text-slate-700 placeholder:text-slate-400 placeholder:font-normal transition-colors',
          center ? 'text-center font-mono' : 'text-right rtl:text-right',
        )}
      />
      <Search
        size={12}
        className="absolute rtl:left-2 rtl:right-auto ltr:right-2 ltr:left-auto top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
      />
    </div>
  );

  return (
    <div className={cn('space-y-0', isAr ? 'rtl font-[Cairo]' : 'ltr')} dir={isAr ? 'rtl' : 'ltr'}>
      {toast && (
        <div className="fixed bottom-4 right-4 z-[100] flex items-center gap-2 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl">
          <CheckCircle2 className="w-5 h-5 text-green-400" />
          <span className="text-xs font-bold">{toast}</span>
        </div>
      )}

      {!modalOnly && (
      <>
      {/* Header — Studio exact */}
      <div className="bg-white shadow-sm border border-gray-300 rounded-[12px] h-[76px] pt-[9px] pb-[9px] px-[10px] my-0 -mx-[8px] mb-6">
        <div className="flex items-center justify-between h-full gap-4">
          <div className="space-y-0.5 overflow-hidden">
            <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate">
              <Wallet className="w-5 h-5 text-orange-500 shrink-0" />
              <span className="truncate">
                {isAr ? 'تحصيل اقساط عملاء - فرد' : 'Customer Installments Collection - Individual'}
              </span>
            </h2>
            <p className="text-[10px] sm:text-xs text-slate-500 truncate">
              {isAr
                ? 'إدارة تحصيل أقساط عملاء - فرد'
                : 'Manage individual customer installment collections'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openCollect(undefined, false)}
              className="px-3 w-[70px] md:w-[190px] bg-[#FF6900] hover:bg-[#e65e00] text-white font-extrabold rounded-[8px] shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer text-xs uppercase tracking-wider h-[36px]"
            >
              <Plus size={15} />
              <span className="text-[11px] whitespace-nowrap font-black hidden md:inline-block">
                {isAr ? 'تحصيل قسط من عميل - فرد' : 'Collect Individual Installment'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Desktop table card */}
      <div className="mt-8 hidden md:block">
        <div className="bg-white border border-gray-300 rounded-[12px] overflow-visible shadow-sm relative pt-[13px] min-h-fit -mx-[8px]">
          <div className="p-[5px] mt-[-13px] h-[43px] border-b border-[#eaeff2] bg-slate-50/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3.5 w-full rounded-t-[12px]">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCustomizeOpen(true)}
                className="w-[32px] h-[32px] flex items-center justify-center text-orange-500 bg-white border border-gray-300 hover:border-orange-400 hover:bg-orange-50 rounded-lg shadow-sm transition-all cursor-pointer active:scale-95 shrink-0"
                title={isAr ? 'تخصيص الأعمدة' : 'Columns'}
              >
                <Settings size={15} />
              </button>
              <button
                type="button"
                onClick={() => setExportOpen(true)}
                className="w-[32px] h-[32px] bg-white border border-gray-300 hover:border-orange-400 hover:bg-orange-50 text-slate-650 transition-all rounded-[8px] flex items-center justify-center text-orange-500"
                title={isAr ? 'تصدير' : 'Export'}
              >
                <FileText size={15} />
              </button>
              <button
                type="button"
                onClick={() => setViewMode((m) => (m === 'table' ? 'cards' : 'table'))}
                className="h-[32px] px-3 flex items-center justify-center gap-1.5 bg-white border border-gray-300 rounded-[8px] hover:border-orange-400 hover:text-orange-500 text-slate-650 hover:shadow-xs transition cursor-pointer select-none font-black text-[11px]"
              >
                {viewMode === 'table' ? (
                  <>
                    <LayoutGrid size={14} className="text-orange-500" />
                    <span>{isAr ? 'بطاقات' : 'Cards'}</span>
                  </>
                ) : (
                  <>
                    <List size={14} className="text-orange-500" />
                    <span>{isAr ? 'جدول' : 'Table'}</span>
                  </>
                )}
              </button>
            </div>
            <div className="flex items-center gap-2.5 w-full sm:w-auto flex-1 max-w-md justify-end">
              <button
                type="button"
                onClick={() => setAdvOpen((v) => !v)}
                className={cn(
                  'w-[32px] h-[32px] flex items-center justify-center rounded-[8px] border transition-all cursor-pointer active:scale-95 select-none shrink-0',
                  advOpen
                    ? 'bg-[#0a1945] text-white border-[#0a1945] shadow-md'
                    : 'bg-white text-orange-500 border-gray-300 hover:border-orange-400 hover:bg-orange-50',
                )}
                title={isAr ? 'تصفية متقدمة' : 'Advanced Filters'}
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
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder={isAr ? 'البحث بالاسم، الكود، الباركود...' : 'Search...'}
                  className="w-full text-xs p-2 pl-8 pr-8 rtl:pr-8 rtl:pl-8 bg-white border border-gray-300 rounded-[8px] outline-none focus:border-orange-400 transition h-[32px]"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    className="absolute right-2 rtl:left-2 rtl:right-auto text-slate-400"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>
          </div>

          {selectedIds.length > 0 && (
            <div className="mx-2 my-2 flex items-center justify-between bg-orange-50 border border-orange-200 px-3 py-1.5 rounded-[8px] text-xs font-bold text-orange-800">
              <span>
                {isAr ? `محدد: ${selectedIds.length}` : `Selected: ${selectedIds.length}`}
              </span>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="text-orange-700 hover:text-orange-900 underline text-xs cursor-pointer font-bold"
              >
                {isAr ? 'إلغاء التحديد' : 'Clear selection'}
              </button>
            </div>
          )}

          {viewMode === 'table' ? (
            <div className="overflow-x-auto relative min-h-[300px] bg-white">
              <table className="w-full text-left rtl:text-right border-collapse text-xs font-bold text-slate-700">
                <thead className="sticky top-0 z-10 bg-orange-500 text-white select-none">
                  <tr className="bg-[#f06424] text-white font-extrabold border-b border-orange-600">
                    <th className="w-[36px] min-w-[36px] max-w-[36px] p-0 text-center select-none border-e border-orange-400/50" />
                    {selectedIds.length > 0 && (
                      <th className="w-[36px] min-w-[36px] max-w-[36px] p-0 text-center border-e border-orange-400/50">
                        <div className="flex items-center justify-center">
                          <input
                            type="checkbox"
                            checked={allPageSelected}
                            onChange={() => {
                              if (allPageSelected) setSelectedIds([]);
                              else setSelectedIds(pageRows.map((r) => r.id));
                            }}
                            className="w-4 h-4 rounded cursor-pointer accent-[#FF6900]"
                          />
                        </div>
                      </th>
                    )}
                    {visible.code && (
                      <th
                        onClick={() => toggleSort('code')}
                        className="p-3.5 h-[35.5px] text-center uppercase tracking-wider cursor-pointer hover:bg-orange-600/50 transition-colors border-e border-orange-400/50"
                      >
                        <div className="flex items-center justify-center gap-1.5">
                          {isAr ? 'كود العميل' : 'Customer Code'}
                          {sortIcon('code')}
                        </div>
                      </th>
                    )}
                    {visible.name && (
                      <th
                        onClick={() => toggleSort('name')}
                        className="p-3.5 h-[35.5px] text-start uppercase tracking-wider cursor-pointer hover:bg-orange-600/50 transition-colors border-e border-orange-400/50"
                      >
                        <div className="flex items-center justify-start gap-1.5">
                          {isAr ? 'اسم العميل' : 'Customer Name'}
                          {sortIcon('name')}
                        </div>
                      </th>
                    )}
                    {visible.previousBalance && (
                      <th
                        onClick={() => toggleSort('previousBalance')}
                        className="p-3.5 h-[35.5px] text-center uppercase tracking-wider cursor-pointer hover:bg-orange-600/50 transition-colors border-e border-orange-400/50"
                      >
                        <div className="flex items-center justify-center gap-1.5">
                          {isAr ? 'رصيد سابق' : 'Prev Balance'}
                          {sortIcon('previousBalance')}
                        </div>
                      </th>
                    )}
                    {visible.installmentValue && (
                      <th
                        onClick={() => toggleSort('installmentValue')}
                        className="p-3.5 h-[35.5px] text-center uppercase tracking-wider cursor-pointer hover:bg-orange-600/50 transition-colors border-e border-orange-400/50"
                      >
                        <div className="flex items-center justify-center gap-1.5">
                          {isAr ? 'قيمة القسط' : 'Installment Value'}
                          {sortIcon('installmentValue')}
                        </div>
                      </th>
                    )}
                    {visible.currentBalance && (
                      <th
                        onClick={() => toggleSort('currentBalance')}
                        className="p-3.5 h-[35.5px] text-center uppercase tracking-wider cursor-pointer hover:bg-orange-600/50 transition-colors border-e border-orange-400/50"
                      >
                        <div className="flex items-center justify-center gap-1.5">
                          {isAr ? 'رصيد حالى' : 'Current Balance'}
                          {sortIcon('currentBalance')}
                        </div>
                      </th>
                    )}
                  </tr>
                  {advOpen && (
                    <tr className="bg-white border-b border-gray-200 text-slate-700 animate-in fade-in slide-in-from-top-1 duration-150">
                      <td className="w-[36px] min-w-[36px] max-w-[36px] p-[1.5px] text-center border-e border-gray-200 h-[34px]">
                        <button
                          type="button"
                          onClick={resetAdv}
                          title={isAr ? 'مسح وإعادة ضبط كل فلاتر البحث' : 'Reset all filters'}
                          className="w-full h-full flex items-center justify-center rounded-[3px] hover:bg-red-50 text-red-500 hover:text-red-700 cursor-pointer transition-colors"
                        >
                          <X size={15} className="text-red-500 hover:text-red-700 stroke-[2.5]" />
                        </button>
                      </td>
                      {selectedIds.length > 0 && (
                        <td className="w-[36px] min-w-[36px] max-w-[36px] p-[1.5px] border-e border-gray-200 h-[34px]" />
                      )}
                      {visible.code && (
                        <td className="p-[1.5px] border-e border-gray-200 h-[34px]">
                          <FilterCell value={fCode} onChange={setFCode} center />
                        </td>
                      )}
                      {visible.name && (
                        <td className="p-[1.5px] border-e border-gray-200 h-[34px]">
                          <FilterCell value={fName} onChange={setFName} />
                        </td>
                      )}
                      {visible.previousBalance && (
                        <td className="p-[1.5px] border-e border-gray-200 h-[34px]">
                          <FilterCell value={fPrev} onChange={setFPrev} center />
                        </td>
                      )}
                      {visible.installmentValue && (
                        <td className="p-[1.5px] border-e border-gray-200 h-[34px]">
                          <FilterCell value={fInst} onChange={setFInst} center />
                        </td>
                      )}
                      {visible.currentBalance && (
                        <td className="p-[1.5px] border-e border-gray-200 h-[34px]">
                          <FilterCell value={fCurr} onChange={setFCurr} center />
                        </td>
                      )}
                    </tr>
                  )}
                </thead>
                <tbody className="bg-white divide-y divide-gray-300">
                  {pageRows.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-400">
                        <Search className="w-12 h-12 mx-auto mb-3 opacity-20" />
                        <p>{isAr ? 'لا توجد نتائج مطابقة' : 'No records found.'}</p>
                      </td>
                    </tr>
                  ) : (
                    pageRows.map((row) => {
                      const isSel = selectedIds.includes(row.id);
                      return (
                        <tr
                          key={row.id}
                          onClick={() => toggleSelect(row.id)}
                          className={cn(
                            'hover:bg-slate-50 transition-colors cursor-pointer',
                            isSel && 'bg-orange-50',
                          )}
                        >
                          <td
                            className="w-[36px] min-w-[36px] max-w-[36px] p-0 text-center relative customer-action-dropdown border-e border-gray-200"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <RowActionsMenu
                              isAr={isAr}
                              onCollect={() => openCollect(row, false)}
                              onView={() => openCollect(row, false)}
                              onRestructure={() => openCollect(row, true)}
                              onStatement={() => openStatement(row)}
                              onEdit={() => openCollect(row, false)}
                              onDelete={() => notify(isAr ? 'تم الحذف' : 'Deleted')}
                            />
                          </td>
                          {selectedIds.length > 0 && (
                            <td
                              className="w-[36px] min-w-[36px] max-w-[36px] p-0 text-center border-e border-gray-200"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <input
                                type="checkbox"
                                checked={isSel}
                                onChange={() => toggleSelect(row.id)}
                                className="w-4 h-4 rounded cursor-pointer accent-[#FF6900]"
                              />
                            </td>
                          )}
                          {visible.code && (
                            <td className="h-[40px] px-3 py-0 align-middle border-e border-gray-200 text-center font-mono font-bold text-slate-700 text-xs">
                              {row.code}
                            </td>
                          )}
                          {visible.name && (
                            <td className="h-[40px] px-3 py-0 align-middle border-e border-gray-200 text-start font-bold text-slate-800 text-xs">
                              {nameOf(row)}
                            </td>
                          )}
                          {visible.previousBalance && (
                            <td className="h-[40px] px-3 py-0 align-middle border-e border-gray-200 text-center font-bold text-slate-700 text-xs">
                              {fmt(row.previousBalance)}
                            </td>
                          )}
                          {visible.installmentValue && (
                            <td className="h-[40px] px-3 py-0 align-middle border-e border-gray-200 text-center font-bold text-slate-700 text-xs">
                              {fmt(row.installmentValue)}
                            </td>
                          )}
                          {visible.currentBalance && (
                            <td className="h-[40px] px-3 py-0 align-middle border-e border-gray-200 text-center font-bold text-slate-700 text-xs">
                              {fmt(row.currentBalance)}
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-3 bg-slate-50/50 min-h-[300px]">
              {pageRows.length === 0 ? (
                <div className="bg-white border border-gray-200 rounded-lg p-10 text-center text-slate-400">
                  {isAr ? 'لا يوجد بيانات' : 'No data available'}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {pageRows.map((row) => {
                    const isSel = selectedIds.includes(row.id);
                    return (
                      <div
                        key={row.id}
                        onClick={() => toggleSelect(row.id)}
                        className={cn(
                          'bg-white border border-gray-200 rounded-lg p-3 shadow-2xs space-y-2 cursor-pointer',
                          isSel && 'ring-1 ring-orange-500 border-orange-400',
                        )}
                      >
                        <div className="flex items-start justify-between gap-2 pt-0.5">
                          <div className="flex items-center gap-2.5 overflow-hidden flex-1 min-w-0">
                            <div className="shrink-0 flex items-center pt-0.5">
                              {isSel ? (
                                <CheckSquare size={16} className="text-orange-600" />
                              ) : (
                                <Square size={16} className="text-slate-300" />
                              )}
                            </div>
                            <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center text-orange-600 font-black shrink-0 text-sm">
                              {nameOf(row).charAt(0)}
                            </div>
                            <div className="overflow-hidden flex-1 min-w-0">
                              <h3 className="text-xs sm:text-sm font-black text-slate-800 truncate">
                                {nameOf(row)}
                              </h3>
                              <span className="inline-block text-[10px] text-orange-700 font-mono font-bold bg-orange-50 px-1.5 py-0.2 rounded border border-orange-200 mt-0.5">
                                {row.code}
                              </span>
                            </div>
                          </div>
                          <div
                            className="relative shrink-0 customer-action-dropdown"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <RowActionsMenu
                              isAr={isAr}
                              onCollect={() => openCollect(row, false)}
                              onView={() => openCollect(row, false)}
                              onRestructure={() => openCollect(row, true)}
                              onStatement={() => openStatement(row)}
                              onEdit={() => openCollect(row, false)}
                              onDelete={() => notify(isAr ? 'تم الحذف' : 'Deleted')}
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-slate-100">
                          <div className="bg-slate-50 p-2 rounded-lg border border-slate-100 text-center">
                            <div className="text-[10px] text-slate-400 font-bold">
                              {isAr ? 'رصيد سابق' : 'Prev'}
                            </div>
                            <div className="font-black text-slate-800 mt-0.5">
                              {fmt(row.previousBalance)}
                            </div>
                          </div>
                          <div className="bg-slate-50 p-2 rounded-lg border border-slate-100 text-center">
                            <div className="text-[10px] text-slate-400 font-bold">
                              {isAr ? 'قيمة القسط' : 'Installment'}
                            </div>
                            <div className="font-black text-orange-600 mt-0.5">
                              {fmt(row.installmentValue)}
                            </div>
                          </div>
                          <div className="bg-slate-50 p-2 rounded-lg border border-slate-100 text-center">
                            <div className="text-[10px] text-slate-400 font-bold">
                              {isAr ? 'رصيد حالي' : 'Balance'}
                            </div>
                            <div className="font-black text-emerald-600 mt-0.5">
                              {fmt(row.currentBalance)}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <div className="p-2.5 border-t-2 border-dashed border-[#eaeff2] bg-white flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600 rounded-b-[12px]">
            <div className="flex items-center gap-2 font-bold text-[11px] bg-slate-50 px-2 py-1.5 rounded-lg border border-gray-200">
              <span>{isAr ? 'عرض' : 'Show'}</span>
              <span className="text-orange-600 text-[12px] font-black">{pageRows.length}</span>
              <span>{isAr ? 'من أصل' : 'from total'}</span>
              <span className="text-[#0a1945] text-[12px] font-black">{filtered.length}</span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safePage === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 border border-gray-300 disabled:opacity-40 disabled:pointer-events-none rounded-lg bg-white hover:border-orange-400 hover:text-orange-500 cursor-pointer h-7 w-7 flex items-center justify-center transition"
              >
                {isAr ? <ChevronRight size={13} /> : <ChevronLeft size={13} />}
              </button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPage(n)}
                  className={cn(
                    'w-7 h-7 rounded-lg font-extrabold cursor-pointer text-xs flex items-center justify-center border font-mono transition',
                    n === safePage
                      ? 'bg-[#0a1945] text-white border-[#0a1945]'
                      : 'bg-white border border-gray-300',
                  )}
                >
                  {n}
                </button>
              ))}
              <button
                type="button"
                disabled={safePage === totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 border border-gray-300 disabled:opacity-40 disabled:pointer-events-none rounded-lg bg-white hover:border-orange-400 hover:text-orange-500 cursor-pointer h-7 w-7 flex items-center justify-center transition"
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
              className="bg-white border border-gray-300 rounded-[8px] text-xs font-bold outline-none cursor-pointer h-[27px] w-[37px] pt-0 pb-0 pr-[7px] pl-0"
            >
              {[5, 10, 20, 50].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Mobile toolbar + cards */}
      <div className="mt-4 md:hidden space-y-3 -mx-[8px] sm:mx-0">
        <div className="flex items-center gap-2 w-full bg-white p-2 border border-gray-300 rounded-lg shadow-sm">
          <div className="relative flex-1 min-w-0">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 rtl:right-3 rtl:left-auto text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? 'البحث بالاسم أو الكود...' : 'Search by name or code...'}
              className="w-full h-[36px] text-xs pl-8 pr-8 rtl:pr-8 rtl:pl-8 bg-slate-50 border border-gray-300 rounded-lg outline-none focus:border-orange-400 focus:bg-white transition-all font-bold placeholder:text-slate-400"
            />
          </div>
          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className="w-[36px] h-[36px] shrink-0 flex items-center justify-center rounded-lg border border-gray-300 bg-white text-slate-700 hover:text-[#FF6900] hover:border-orange-400 shadow-sm active:scale-95 transition-all cursor-pointer"
          >
            <FileText size={16} />
          </button>
        </div>
        <div className="grid grid-cols-1 gap-3 p-1">
          {filtered.map((row) => (
            <div
              key={row.id}
              className="bg-white border border-gray-200 rounded-[12px] p-4 shadow-2xs space-y-3"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-black text-slate-900">{nameOf(row)}</h3>
                  <span className="text-[10px] font-mono text-orange-700">{row.code}</span>
                </div>
                <RowActionsMenu
                  isAr={isAr}
                  onCollect={() => openCollect(row, false)}
                  onView={() => openCollect(row, false)}
                  onRestructure={() => openCollect(row, true)}
                  onStatement={() => openStatement(row)}
                  onEdit={() => openCollect(row, false)}
                  onDelete={() => notify(isAr ? 'تم الحذف' : 'Deleted')}
                />
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="bg-slate-50 p-2 rounded-lg">
                  <div className="text-[9px] text-slate-400">{isAr ? 'سابق' : 'Prev'}</div>
                  <div className="font-black">{fmt(row.previousBalance)}</div>
                </div>
                <div className="bg-orange-50 p-2 rounded-lg">
                  <div className="text-[9px] text-orange-500">{isAr ? 'القسط' : 'Inst.'}</div>
                  <div className="font-black text-orange-600">{fmt(row.installmentValue)}</div>
                </div>
                <div className="bg-emerald-50 p-2 rounded-lg">
                  <div className="text-[9px] text-emerald-500">{isAr ? 'حالي' : 'Bal.'}</div>
                  <div className="font-black text-emerald-600">{fmt(row.currentBalance)}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      </>
      )}

      {/* Collect / Restructure modal — Studio exact */}
      {modalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 bg-slate-900/50 backdrop-blur-xs">
          <div
            className="bg-white rounded-[12px] shadow-2xl w-[99vw] max-w-[99vw] max-h-[96vh] flex flex-col overflow-hidden border border-gray-300 font-[Cairo]"
            dir={isAr ? 'rtl' : 'ltr'}
          >
            <div className="h-[48px] md:h-[56px] bg-[#FF6900] flex items-center justify-between px-4 text-white shrink-0 rounded-t-[12px]">
              <div className="flex items-center gap-2.5">
                <div className="p-1 bg-white/20 rounded-lg">
                  <Banknote className="w-5 h-5 text-white" />
                </div>
                <h3 className="font-black text-sm md:text-base text-white">
                  {isRestructuring
                    ? isAr
                      ? 'هيكلة أقساط عميل - فرد'
                      : 'Restructure Installments - Individual'
                    : isAr
                      ? 'تحصيل قسط - فرد'
                      : 'Collect Installment - Individual'}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="text-white/80 hover:text-white p-1.5 rounded-full hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {isRestructuring ? (
              <div className="flex-1 overflow-y-auto overflow-x-hidden bg-white flex flex-col">
                <div className="p-3 sm:p-4 flex flex-col gap-3 sm:gap-6" dir={isAr ? 'rtl' : 'ltr'}>
                  <div className="flex flex-col gap-[7px] bg-slate-50 p-3 border border-slate-200 rounded-lg">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <div className="flex-1 flex gap-2 items-start">
                        <span className="text-[10px] font-black text-black pt-[6px] whitespace-nowrap">
                          {isAr ? 'اسم العميل' : 'Name'}
                        </span>
                        <input
                          readOnly
                          value={selected ? (isAr ? selected.nameAr : selected.nameEn) : ''}
                          className="flex-1 h-[30px] px-2 border border-[#f06424] rounded-[4px] bg-white text-[14px] leading-[22px] font-bold outline-none text-justify"
                        />
                      </div>
                      <div className="flex gap-2 items-start">
                        <span className="text-[10px] font-black text-black pt-[6px] whitespace-nowrap">
                          {isAr ? 'الرصيد الحالى' : 'Balance'}
                        </span>
                        <input
                          readOnly
                          value={fmt(currentBal)}
                          className="w-[120px] h-[30px] px-2 border border-[#f06424] rounded-[4px] bg-white text-[22px] font-black outline-none text-center text-emerald-600"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <input
                        readOnly
                        value={selected?.code || ''}
                        placeholder={isAr ? 'كود العميل' : 'Code'}
                        className="flex-1 w-full h-[30px] px-2 border border-[#dedcd6] rounded-[4px] bg-white text-[11px] font-bold outline-none text-center"
                      />
                      <input
                        readOnly
                        value={selected?.idNumber || ''}
                        placeholder={isAr ? 'رقم الهويه' : 'ID'}
                        className="flex-1 w-full h-[30px] px-2 border border-[#dedcd6] rounded-[4px] bg-white text-[11px] font-bold outline-none text-center"
                      />
                      <input
                        readOnly
                        value={selected?.phone || ''}
                        placeholder={isAr ? 'الهاتف' : 'Phone'}
                        className="flex-1 w-full h-[30px] px-2 border border-[#dedcd6] rounded-[4px] bg-white text-[11px] font-bold outline-none text-center"
                      />
                      <input
                        readOnly
                        value={selected?.group || ''}
                        placeholder={isAr ? 'المجموعه' : 'Group'}
                        className="flex-1 w-full h-[30px] px-2 border border-[#f06424] rounded-[4px] bg-white text-[11px] font-bold outline-none text-center"
                      />
                    </div>
                  </div>
                </div>
                <div className="pt-0 pb-4 px-2 sm:px-[10px] bg-slate-50 border-t border-slate-200">
                  <table className="w-full border-collapse border border-slate-300 text-[11px] bg-white shadow-sm rounded-lg overflow-hidden table-fixed">
                    <thead>
                      <tr>
                        <th className="border border-slate-300 py-[6.4px] px-2 text-center font-bold text-[10px]">
                          {isAr ? 'تاريخ الاستحقاق' : 'Due Date'}
                        </th>
                        <th className="border border-slate-300 py-[6.4px] px-2 text-center font-bold text-[10px]">
                          {isAr ? 'قيمة القسط' : 'Installment'}
                        </th>
                        <th className="border border-slate-300 py-[6.4px] px-2 text-center font-bold text-[10px]">
                          {isAr ? 'الملاحظات' : 'Notes'}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {schedule.map((r, idx) => (
                        <tr key={r.id}>
                          <td className="border border-slate-300 py-[6.4px] px-2 text-center">
                            <input
                              value={r.dueDate}
                              onChange={(e) => {
                                const next = [...schedule];
                                next[idx] = { ...next[idx], dueDate: e.target.value };
                                setSchedule(next);
                              }}
                              className="w-full bg-transparent outline-none text-center font-bold text-[10px] border border-transparent focus:border-orange-500 rounded px-1"
                            />
                          </td>
                          <td className="border border-slate-300 py-[6.4px] px-2 text-center">
                            <input
                              type="number"
                              value={r.installmentValue}
                              onChange={(e) => {
                                const next = [...schedule];
                                next[idx] = {
                                  ...next[idx],
                                  installmentValue: Number(e.target.value) || 0,
                                };
                                setSchedule(next);
                              }}
                              className="w-[100px] bg-transparent outline-none text-center font-bold text-[12px] border border-transparent focus:border-orange-500 rounded px-1"
                            />
                          </td>
                          <td className="border border-slate-300 py-[6.4px] px-2 text-center">
                            <input
                              value={r.notes}
                              onChange={(e) => {
                                const next = [...schedule];
                                next[idx] = { ...next[idx], notes: e.target.value };
                                setSchedule(next);
                              }}
                              className="w-full bg-transparent outline-none text-center font-bold text-[10px] border border-transparent focus:border-orange-500 rounded px-1"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="bg-white px-[10px] border-t border-slate-300 shrink-0 flex items-center justify-between h-[54px]">
                  <div className="text-[11px] font-bold text-slate-600">
                    {isAr ? 'إجمالي الأقساط' : 'Total Installments'}:{' '}
                    <span className="text-orange-600 font-black">
                      {fmt(
                        schedule.reduce(
                          (s, r) =>
                            s + (Number(r.installmentValue) || 0) + (Number(r.lateFee) || 0),
                          0,
                        ),
                      )}
                    </span>
                    {' / '}
                    {isAr ? 'إجمالي قيمة القسط المتبقي' : 'Total Remaining Installment'}:{' '}
                    <span className="text-emerald-600 font-black">
                      {fmt(lockedScheduleTotal || currentBal)}
                    </span>
                    {scheduleLoading ? (
                      <span className="ms-2 text-slate-400">
                        {isAr ? '...تحميل' : 'Loading...'}
                      </span>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={onCollectSubmit}
                    disabled={scheduleLoading}
                    className="flex items-center gap-2 px-6 h-[34px] bg-[#f06424] text-white rounded-lg hover:bg-[#d9561c] transition-colors shadow-sm font-bold disabled:opacity-60"
                  >
                    {isAr ? 'حفظ الهيكلة' : 'Save Restructure'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto overflow-x-hidden bg-white flex flex-col">
                <div className="px-[4px] py-2 flex-1">
                  <div className="flex flex-col lg:flex-row items-start justify-center gap-[10px] w-full">
                    {/* Payment panel */}
                    <div className="w-full lg:w-[320px] xl:w-[340px] shrink-0 flex flex-col gap-2 order-2 lg:order-1">
                      <div className="flex items-center justify-between bg-gray-50 rounded-[5px] border border-gray-200 px-3 h-[34px] shrink-0">
                        <span className="font-bold text-[11px] text-gray-700">
                          {isAr ? 'رصيد سابق' : 'Prev Balance'}
                        </span>
                        <span className="font-black text-[13px] text-[#0a1945]">{fmt(currentBal)}</span>
                      </div>
                      <div className="flex justify-between items-center bg-[#FF6900] text-white h-[44px] px-3 py-1 rounded-[5px] shrink-0 shadow-xs">
                        <span className="font-bold text-white text-[13px]">
                          {isAr ? 'إجمالي المدفوع:' : 'Total Paid:'}
                        </span>
                        <span className="font-black text-[22px] text-white">
                          {paidTotal.toFixed(2)}
                        </span>
                      </div>
                      <div className="border border-[#FF6900]/30 rounded-[10px] p-2 bg-orange-50/20 flex flex-col gap-1.5 flex-1 min-h-[170px] max-h-[300px] overflow-visible">
                        <div className="flex justify-between items-center shrink-0">
                          <span className="font-bold text-[10.5px] text-gray-800">
                            {isAr ? 'وسائل الدفع' : 'Payment Methods'}
                          </span>
                          {payRows.length < 3 && (
                            <button
                              type="button"
                              onClick={addMethod}
                              className="text-[#FF6900] text-[10px] h-[25px] font-bold flex items-center gap-1 hover:bg-[#FF6900]/10 px-2 py-0.5 rounded transition-colors cursor-pointer"
                            >
                              <Plus size={12} />
                              {isAr ? 'اضف وسيله دفع' : 'Add Method'}
                            </button>
                          )}
                        </div>
                        <div className="flex flex-col gap-1.5 overflow-y-auto flex-1 pr-1 pb-1 custom-scrollbar max-h-[230px]">
                          {payRows.map((row) => (
                            <div
                              key={row.id}
                              className="bg-white border border-gray-200 rounded-[5px] p-1.5 relative flex flex-col gap-1.5 shadow-2xs"
                            >
                              {payRows.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPayRows((prev) => prev.filter((r) => r.id !== row.id))
                                  }
                                  className="absolute top-1.5 right-1.5 rtl:left-1.5 rtl:right-auto text-red-400 hover:text-red-600 p-0.5 z-10 cursor-pointer"
                                >
                                  <X size={12} />
                                </button>
                              )}
                              <div className="grid grid-cols-2 gap-1.5">
                                <div className="flex flex-col gap-0.5">
                                  <span className="text-[8.5px] font-bold text-gray-600">
                                    {isAr ? 'وسيلة الدفع' : 'Method'}
                                  </span>
                                  <select
                                    value={row.method}
                                    onChange={(e) =>
                                      setPayRows((prev) =>
                                        prev.map((r) =>
                                          r.id === row.id
                                            ? { ...r, method: e.target.value as PayMethod }
                                            : r,
                                        ),
                                      )
                                    }
                                    className="h-[28px] border border-gray-300 rounded-[4px] px-1.5 outline-none focus:border-[#FF6900] font-bold text-[10px] bg-gray-50"
                                  >
                                    {METHODS.map((m) => (
                                      <option key={m.id} value={m.id}>
                                        {isAr ? m.ar : m.en}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <div className="flex flex-col gap-0.5">
                                  <span className="text-[8.5px] font-bold text-gray-600">
                                    {isAr ? 'القيمة' : 'Amount'}
                                  </span>
                                  <input
                                    type="number"
                                    value={row.amount}
                                    onChange={(e) =>
                                      setPayRows((prev) =>
                                        prev.map((r) =>
                                          r.id === row.id ? { ...r, amount: e.target.value } : r,
                                        ),
                                      )
                                    }
                                    className="h-[28px] border border-gray-300 rounded-[4px] px-1.5 outline-none focus:border-[#FF6900] font-bold text-[15px] text-[#0a1945] text-center"
                                  />
                                </div>
                              </div>
                              {row.method !== 'cash' && (
                                <div className="flex flex-col gap-0.5 pt-0.5 border-t border-gray-100">
                                  <div className="grid grid-cols-2 gap-1.5">
                                    {row.method === 'visa' ? (
                                      <select
                                        value={row.machine}
                                        onChange={(e) =>
                                          setPayRows((prev) =>
                                            prev.map((r) =>
                                              r.id === row.id ? { ...r, machine: e.target.value } : r,
                                            ),
                                          )
                                        }
                                        className="h-[26px] border border-gray-300 rounded-[4px] px-1.5 outline-none focus:border-[#FF6900] font-bold text-[9.5px]"
                                      >
                                        <option value="">
                                          {isAr ? 'اختر الماكينه ..' : 'Select Machine..'}
                                        </option>
                                        <option value="CIB">CIB</option>
                                        <option value="QNB">QNB</option>
                                        <option value="NBE">NBE</option>
                                      </select>
                                    ) : (
                                      <select
                                        value={row.wallet}
                                        onChange={(e) =>
                                          setPayRows((prev) =>
                                            prev.map((r) =>
                                              r.id === row.id ? { ...r, wallet: e.target.value } : r,
                                            ),
                                          )
                                        }
                                        className="h-[26px] border border-gray-300 rounded-[4px] px-1.5 outline-none focus:border-[#FF6900] font-bold text-[9.5px]"
                                      >
                                        <option value="">
                                          {isAr ? 'اختر المحفظة' : 'Select Wallet'}
                                        </option>
                                        <option value="vodafone">
                                          {isAr ? 'فودافون كاش' : 'Vodafone Cash'}
                                        </option>
                                        <option value="instapay">InstaPay</option>
                                        <option value="etisalat">
                                          {isAr ? 'اتصالات كاش' : 'Etisalat Cash'}
                                        </option>
                                      </select>
                                    )}
                                    <input
                                      value={row.operationNo}
                                      onChange={(e) =>
                                        setPayRows((prev) =>
                                          prev.map((r) =>
                                            r.id === row.id
                                              ? { ...r, operationNo: e.target.value }
                                              : r,
                                          ),
                                        )
                                      }
                                      placeholder={isAr ? 'رقم العملية' : 'Operation No'}
                                      className="h-[26px] border border-gray-300 rounded-[4px] px-1.5 outline-none focus:border-[#FF6900] font-bold text-[9.5px]"
                                    />
                                  </div>
                                </div>
                              )}
                              <div className="flex flex-col gap-1 pt-0.5 border-t border-gray-100">
                                <input
                                  value={row.notes}
                                  onChange={(e) =>
                                    setPayRows((prev) =>
                                      prev.map((r) =>
                                        r.id === row.id ? { ...r, notes: e.target.value } : r,
                                      ),
                                    )
                                  }
                                  placeholder={isAr ? 'ملاحظات...' : 'Notes...'}
                                  className="h-[28px] border border-gray-300 rounded-[4px] px-1.5 outline-none focus:border-[#FF6900] font-bold text-[9.5px] text-gray-800"
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={onCollectSubmit}
                        className="w-full h-[38px] bg-[#FF6900] hover:bg-[#e65e00] text-white font-black rounded-[6px] text-[13px] flex items-center justify-center gap-2 shadow-md"
                      >
                        <Banknote size={16} />
                        {isAr ? 'تحصيل القسط' : 'Collect Installment'}
                      </button>
                      <div className="flex flex-col justify-center items-center bg-[#0a1945] text-white rounded-[6px] shrink-0 h-[68px] px-3 text-center shadow-xs">
                        <span className="font-bold text-white text-[12px] leading-tight mb-0.5">
                          {isAr ? 'الرصيد المتبقي' : 'Remaining Balance'}
                        </span>
                        <span className="font-black text-white text-[21px] leading-tight">
                          {fmt(remaining)}
                        </span>
                      </div>
                    </div>

                    {/* Customer + schedule panel */}
                    <div className="flex-1 min-w-0 w-full flex flex-col order-1 lg:order-2">
                      <div className="relative z-[100] flex items-center gap-2 mb-2 w-full">
                        <div className="flex-1 min-w-0 relative" ref={pickRef}>
                          <input
                            value={
                              selected
                                ? `${isAr ? selected.nameAr : selected.nameEn} (${selected.code})`
                                : pickQuery
                            }
                            onFocus={() => {
                              setPickOpen(true);
                              if (selected) setPickQuery('');
                            }}
                            onChange={(e) => {
                              setPickQuery(e.target.value);
                              setSelected(null);
                              setPickOpen(true);
                            }}
                            placeholder={
                              isAr
                                ? 'البحث بالاسم / الكود / رقم البطاقة'
                                : 'Search...'
                            }
                            className="w-full px-3 h-[32px] sm:h-[34px] border border-slate-300 rounded-lg focus:border-[#f06424] outline-none text-[11px] font-bold bg-white"
                          />
                          {pickOpen && (
                            <div className="absolute top-full left-0 right-0 bg-white border border-slate-200 shadow-lg rounded-b-lg max-h-60 overflow-y-auto overflow-x-auto z-[100]">
                              {pickResults.length === 0 ? (
                                <div className="p-4 text-slate-500 font-bold text-center text-xs">
                                  {isAr ? 'لا توجد نتائج' : 'No results found'}
                                </div>
                              ) : (
                                <table className="w-full text-[10px] sm:text-[11px] text-center border-collapse min-w-[320px]">
                                  <thead className="bg-slate-100 sticky top-0">
                                    <tr>
                                      <th className="p-2 border-b border-slate-200 font-bold">
                                        {isAr ? 'كود العميل' : 'Code'}
                                      </th>
                                      <th className="p-2 border-b border-slate-200 font-bold">
                                        {isAr ? 'اسم العميل' : 'Name'}
                                      </th>
                                      <th className="p-2 border-b border-slate-200 font-bold">
                                        {isAr ? 'رقم الهوية' : 'ID Number'}
                                      </th>
                                      <th className="p-2 border-b border-slate-200 font-bold">
                                        {isAr ? 'الرصيد الحالي' : 'Balance'}
                                      </th>
                                      <th className="p-2 border-b border-slate-200 font-bold">
                                        {isAr ? 'رقم الهاتف' : 'Phone'}
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {pickResults.map((c) => (
                                      <tr
                                        key={c.id}
                                        onClick={() => {
                                          setSelected(c);
                                          setSchedule([]);
                                          setPickQuery('');
                                          setPickOpen(false);
                                          setScheduleLoading(true);
                                          void loadRealSchedule(c.id, c).then(
                                            ({ rows: sched, contractId, lockedTotal }) => {
                                              setSchedule(sched);
                                              setActiveContractId(contractId);
                                              setLockedScheduleTotal(lockedTotal);
                                              setScheduleLoading(false);
                                            },
                                          );
                                        }}
                                        className="hover:bg-orange-50 cursor-pointer transition-colors"
                                      >
                                        <td className="p-2 border-b border-[#e1e6e8] font-bold">
                                          {c.code}
                                        </td>
                                        <td className="p-2 border-b border-[#e1e6e8] font-bold">
                                          {isAr ? c.nameAr : c.nameEn}
                                        </td>
                                        <td className="p-2 border-b border-[#e1e6e8] font-bold">
                                          {c.idNumber}
                                        </td>
                                        <td className="p-2 border-b border-[#e1e6e8] text-emerald-600 font-bold">
                                          {fmt(c.currentBalance)}
                                        </td>
                                        <td className="p-2 border-b border-[#e1e6e8] font-bold">
                                          {c.phone}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[10px] font-bold text-slate-700 whitespace-nowrap">
                            {isAr ? 'خصم' : 'Discount'}
                          </span>
                          <input
                            type="number"
                            value={discount}
                            onChange={(e) => setDiscount(e.target.value)}
                            className="w-[80px] h-[32px] border border-slate-300 rounded-lg px-2 text-[11px] font-bold outline-none focus:border-[#f06424]"
                          />
                        </div>
                      </div>

                      {selected && (
                        <div className="flex flex-col gap-[6px] bg-slate-50 p-2 sm:p-2.5 border border-slate-200 rounded-lg w-full max-w-full overflow-hidden mb-2">
                          <div className="flex flex-col sm:flex-row gap-1.5 sm:gap-2 w-full">
                            <div className="flex-1 flex gap-1.5 items-center min-w-0">
                              <span className="text-[10px] font-black text-black whitespace-nowrap shrink-0">
                                {isAr ? 'اسم العميل' : 'Name'}
                              </span>
                              <input
                                readOnly
                                value={isAr ? selected.nameAr : selected.nameEn}
                                className="flex-1 min-w-0 h-[28px] sm:h-[28px] px-2 border border-[#f06424] rounded-[4px] bg-white text-[12px] sm:text-[13px] font-bold outline-none"
                              />
                            </div>
                            <div className="flex gap-1.5 items-center justify-between sm:justify-start min-w-0 shrink-0">
                              <span className="text-[10px] font-black text-black whitespace-nowrap shrink-0">
                                {isAr ? 'الرصيد الحالي' : 'Balance'}
                              </span>
                              <input
                                readOnly
                                value={fmt(selected.currentBalance)}
                                className="w-[120px] sm:w-[110px] h-[28px] sm:h-[28px] px-2 border border-[#f06424] rounded-[4px] bg-white text-[15px] sm:text-[18px] font-black outline-none text-center text-emerald-600"
                              />
                            </div>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 w-full">
                            <input
                              readOnly
                              value={selected.code}
                              className="h-[28px] px-2 border border-[#dedcd6] rounded-[4px] bg-white text-[11px] font-bold text-center"
                            />
                            <input
                              readOnly
                              value={selected.idNumber}
                              className="h-[28px] px-2 border border-[#dedcd6] rounded-[4px] bg-white text-[11px] font-bold text-center"
                            />
                            <input
                              readOnly
                              value={selected.phone}
                              className="h-[28px] px-2 border border-[#dedcd6] rounded-[4px] bg-white text-[11px] font-bold text-center"
                            />
                            <input
                              readOnly
                              value={selected.notes || selected.group}
                              className="h-[28px] px-2 border border-[#f06424] rounded-[4px] bg-white text-[11px] font-bold text-center"
                            />
                          </div>
                        </div>
                      )}

                      <label className="flex items-center gap-2 mb-2 cursor-pointer select-none w-fit">
                        <input
                          type="checkbox"
                          checked={onlyRemaining}
                          onChange={(e) => setOnlyRemaining(e.target.checked)}
                          className="accent-[#f06424]"
                        />
                        <span className="text-[10px] sm:text-[11px] font-bold">
                          {isAr ? 'إظهار الأقساط المتبقية فقط' : 'Show remaining only'}
                        </span>
                      </label>

                      <div className="hidden md:block w-full overflow-hidden">
                        {selected ? (
                          <table className="w-full border-collapse border border-slate-300 text-[10px] lg:text-[11px] bg-white shadow-2xs rounded-md overflow-hidden table-fixed">
                            <colgroup>
                              <col style={{ width: '15%' }} />
                              <col style={{ width: '12%' }} />
                              <col style={{ width: '11%' }} />
                              <col style={{ width: '13%' }} />
                              <col style={{ width: '11%' }} />
                              <col style={{ width: '11%' }} />
                              <col style={{ width: '14%' }} />
                              <col style={{ width: '13%' }} />
                            </colgroup>
                            <thead>
                              <tr>
                                <th className="border border-slate-300 py-1.5 px-[3px] text-center font-bold text-[10px] lg:text-[11px] whitespace-nowrap overflow-hidden">
                                  {isAr ? 'تاريخ استحقاق القسط' : 'Due Date'}
                                </th>
                                <th className="border border-slate-300 py-1.5 px-[3px] text-center font-bold text-[10px] lg:text-[11px] whitespace-nowrap overflow-hidden">
                                  {isAr ? 'قيمة القسط' : 'Installment'}
                                </th>
                                <th className="border border-slate-300 py-1.5 px-[3px] text-center font-bold text-[10px] lg:text-[11px] whitespace-nowrap overflow-hidden">
                                  {isAr ? 'غرامة تأخير' : 'Late Fee'}
                                </th>
                                <th className="border border-slate-300 py-1.5 px-[3px] text-center font-bold text-[10px] lg:text-[11px] whitespace-nowrap overflow-hidden">
                                  {isAr ? 'إجمالي القسط' : 'Total'}
                                </th>
                                <th className="border border-slate-300 py-1.5 px-[3px] text-center font-bold text-[10px] lg:text-[11px] whitespace-nowrap overflow-hidden">
                                  {isAr ? 'المدفوع' : 'Paid'}
                                </th>
                                <th className="border border-slate-300 py-1.5 px-[3px] text-center font-bold text-[10px] lg:text-[11px] whitespace-nowrap overflow-hidden">
                                  {isAr ? 'المتبقي' : 'Remaining'}
                                </th>
                                <th className="border border-slate-300 py-1.5 px-[3px] text-center font-bold text-[10px] lg:text-[11px] whitespace-nowrap overflow-hidden">
                                  {isAr ? 'ملاحظات' : 'Notes'}
                                </th>
                                <th className="border border-slate-300 py-1.5 px-[3px] text-center font-bold text-[10px] lg:text-[11px] whitespace-nowrap overflow-hidden">
                                  {isAr ? 'تاريخ الدفع' : 'Payment Date'}
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {visibleSchedule.map((r) => (
                                <tr key={r.id}>
                                  <td className="border border-slate-300 py-1 px-1 text-center font-bold">
                                    {r.dueDate}
                                  </td>
                                  <td className="border border-slate-300 py-1 px-1 text-center font-bold">
                                    {fmt(r.installmentValue)}
                                  </td>
                                  <td className="border border-slate-300 py-1 px-1 text-center font-bold">
                                    {fmt(r.lateFee)}
                                  </td>
                                  <td className="border border-slate-300 py-1 px-1 text-center font-black text-orange-600">
                                    {fmt(r.totalInstallment)}
                                  </td>
                                  <td className="border border-slate-300 py-1 px-1 text-center font-bold text-emerald-600">
                                    {fmt(r.paid)}
                                  </td>
                                  <td className="border border-slate-300 py-1 px-1 text-center font-bold text-rose-600">
                                    {fmt(r.remaining)}
                                  </td>
                                  <td className="border border-slate-300 py-1 px-1 text-center font-bold">
                                    {r.notes || '—'}
                                  </td>
                                  <td className="border border-slate-300 py-1 px-1 text-center font-bold">
                                    {r.paymentDate || '—'}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                            <tfoot>
                              <tr className="bg-slate-50">
                                <td className="border border-slate-300 py-1.5 px-1 text-center font-black text-[10px]">
                                  {isAr ? 'إجماليات' : 'Totals'}
                                </td>
                                <td className="border border-slate-300 py-1.5 px-1 text-center font-black">
                                  {fmt(visibleSchedule.reduce((s, r) => s + r.installmentValue, 0))}
                                </td>
                                <td className="border border-slate-300 py-1.5 px-1 text-center font-black">
                                  {fmt(visibleSchedule.reduce((s, r) => s + r.lateFee, 0))}
                                </td>
                                <td className="border border-slate-300 py-1.5 px-1 text-center font-black text-orange-600">
                                  {fmt(visibleSchedule.reduce((s, r) => s + r.totalInstallment, 0))}
                                </td>
                                <td className="border border-slate-300 py-1.5 px-1 text-center font-black text-emerald-600">
                                  {fmt(visibleSchedule.reduce((s, r) => s + r.paid, 0))}
                                </td>
                                <td className="border border-slate-300 py-1.5 px-1 text-center font-black text-rose-600">
                                  {fmt(visibleSchedule.reduce((s, r) => s + r.remaining, 0))}
                                </td>
                                <td className="border border-slate-300" colSpan={2} />
                              </tr>
                            </tfoot>
                          </table>
                        ) : (
                          <div className="p-8 text-center text-slate-400 text-xs font-bold border border-dashed border-slate-300 rounded-lg">
                            {isAr
                              ? 'يرجى اختيار عميل لعرض الأقساط'
                              : 'Please select a customer to view installments'}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
                {/* Studio collect modal footer — export + print */}
                <div className="bg-white px-4 border-t border-slate-300 shrink-0 flex items-center justify-between h-[52px]">
                  <div className="text-xs font-bold text-slate-500 truncate max-w-[50%]">
                    {selected
                      ? isAr
                        ? `العميل: ${selected.nameAr}`
                        : `Selected: ${selected.nameEn}`
                      : ''}
                  </div>
                  <div className="flex gap-2 items-center">
                    <button
                      type="button"
                      onClick={() => setExportOpen(true)}
                      className="h-[34px] w-[34px] flex items-center justify-center bg-white text-[#f06424] hover:bg-slate-50 border border-slate-200 shadow-sm rounded-lg"
                      title={isAr ? 'تصدير' : 'Export'}
                    >
                      <FileText size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => notify(isAr ? 'جاري الطباعة...' : 'Printing...')}
                      className="flex items-center gap-1.5 px-4 h-[34px] bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors shadow-sm font-bold text-xs cursor-pointer"
                    >
                      <Printer size={15} />
                      <span>{isAr ? 'طباعة' : 'Print'}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Studio Customer Statement Report shell (Customer Data onOpenStatement) */}
      <AnimatePresence>
        {statementCustomer && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[150] flex flex-col bg-slate-50 overflow-hidden font-[Cairo]"
            dir={isAr ? 'rtl' : 'ltr'}
          >
            <div className="bg-[#FF6900] p-4 flex justify-between items-center shrink-0 h-[56px] shadow-sm z-10">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStatementCustomer(null)}
                  className="text-white/80 hover:text-white transition-colors cursor-pointer p-2 hover:bg-white/10 rounded-full"
                >
                  <X size={20} />
                </button>
                <div>
                  <h2 className="text-lg font-black text-white">
                    {isAr ? 'كشف حساب عميل' : 'Customer Statement Report'}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStatementCustomer(null)}
                className="flex items-center justify-center gap-1.5 px-3 h-[28px] border border-white/40 text-white bg-white/10 hover:bg-white/20 rounded-[5px] text-[11px] font-bold transition cursor-pointer"
              >
                <RotateCcw size={13} />
                <span>{isAr ? 'إلغاء ورجوع' : 'Cancel & Return'}</span>
              </button>
            </div>
            <div className="h-[26px] bg-[#FF6900] rounded-[6px] px-4 flex flex-wrap items-center gap-6 text-white text-[11px] font-bold mx-4 mt-2 shadow-sm overflow-hidden shrink-0">
              <span>
                {isAr
                  ? `العميل: ${statementCustomer.nameAr}`
                  : `Customer: ${statementCustomer.nameEn}`}
              </span>
              <span className="font-mono">{statementCustomer.code}</span>
              <span>
                {isAr ? 'رصيد حالى: ' : 'Balance: '}
                {statementCustomer.currentBalance.toLocaleString()}
              </span>
            </div>
            <div className="flex-1 overflow-auto bg-slate-50 relative p-4">
              <CustomerStatementReport
                lang={lang}
                customer={statementCustomer}
                onToast={notify}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <CustomizeColumnsModal
        isOpen={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        visible={visible}
        onApply={setVisible}
        lang={lang}
      />

      <ExportShareModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        title={
          selected
            ? isAr
              ? `أقساط العميل: ${selected.nameAr}`
              : `Installments: ${selected.nameEn}`
            : isAr
              ? 'أقساط العملاء'
              : 'Customer Installments'
        }
        lang={lang}
        data={filtered.map((r) => ({
          code: r.code,
          name: nameOf(r),
          previousBalance: r.previousBalance,
          installmentValue: r.installmentValue,
          currentBalance: r.currentBalance,
        }))}
        defaultCategory="customers"
      />
    </div>
  );
}

/** Preferred alias per task naming */
export { CustomerInstallmentsTab as VoucherInstallmentsTab };
export { CustomerInstallmentsTab as InstallmentsTab };
