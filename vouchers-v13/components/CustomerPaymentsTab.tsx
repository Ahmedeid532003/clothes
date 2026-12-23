/**
 * Studio `Oh` — تحصيل دفعات عملاء - منشأه (Customer Payments Collection - Establishment)
 * Exact port from ma7aly-erp.ai.studio vouchers submenu.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  Plus,
  Search,
  X,
  Filter,
  Settings,
  LayoutGrid,
  List,
  MoreVertical,
  Edit2,
  Trash2,
  FileText,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  CheckCircle2,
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
import { cardAccountsApi, eWalletsApi } from '@/lib/api/banking';
import { whenCanvasAuthReady } from '@/lib/canvas/waitAuth';

type Lang = 'ar' | 'en';

type PaymentCustomer = {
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
  balance?: number;
  name?: string;
};

type PayMethod = 'cash' | 'visa' | 'wallet_insta';

type PayRow = {
  id: string;
  method: PayMethod;
  amount: string;
  notes: string;
  operationNumber: string;
  machineName: string;
  receiverNumber: string;
};

type WalletOption = { id: string; name: string; number: string; employee: string };
type MachineOption = { id: string; name: string; branch: string; accountNumber: string };

/** Studio `pe` — list starts empty; hydrated from Turso collection API */
const INITIAL_ROWS: PaymentCustomer[] = [];

function collectionToPaymentRow(c: CollectionCustomer): PaymentCustomer {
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

/** Fallback empty — hydrated from banking wallets / card accounts */
const WALLET_OPTIONS: WalletOption[] = [];
const MACHINE_OPTIONS: MachineOption[] = [];

const COL_LABELS: Record<string, { ar: string; en: string }> = {
  code: { ar: 'كود المنشأه', en: 'Establishment Code' },
  name: { ar: 'اسم المنشأه', en: 'Establishment Name' },
  previousBalance: { ar: 'رصيد سابق', en: 'Prev Balance' },
  installmentValue: { ar: 'قيمة الدفعة', en: 'Payment Value' },
  currentBalance: { ar: 'رصيد حالى', en: 'Current Balance' },
  actions: { ar: 'إجراءات', en: 'Actions' },
  select: { ar: 'تحديد', en: 'Select' },
};

const newPayRow = (method: PayMethod = 'cash'): PayRow => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  method,
  amount: '',
  notes: '',
  operationNumber: '',
  machineName: '',
  receiverNumber: '',
});

/** Studio `ij` — visa machine table dropdown */
function MachineSelect({
  value,
  onChange,
  isAr,
  options = MACHINE_OPTIONS,
}: {
  value: string;
  onChange: (name: string) => void;
  isAr: boolean;
  options?: MachineOption[];
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const selected = options.find((m) => m.name === value || m.id === value);
  const label = selected
    ? `${selected.name} (${selected.branch})`
    : value || (isAr ? 'اختر الماكينه ..' : 'Select Machine..');

  return (
    <div ref={rootRef} className="relative w-full">
      <div
        onClick={() => setOpen(!open)}
        className="h-[30px] border border-gray-300 rounded-[4px] px-2 bg-gray-50 flex items-center justify-between cursor-pointer hover:border-[#FF6900] transition-colors"
      >
        <span className={cn('text-[10px] font-bold truncate', !selected && !value && 'text-gray-400')}>
          {label}
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-gray-400 shrink-0" />
      </div>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            className="absolute z-[300] top-full right-0 left-0 mt-1 bg-white border border-gray-300 rounded-[6px] shadow-2xl overflow-y-auto max-h-[160px] custom-scrollbar min-w-[240px]"
          >
            <table className="w-full text-[10px] text-center font-bold border-collapse">
              <thead className="bg-[#FF6900] text-white sticky top-0 z-10">
                <tr>
                  <th className="p-1 border-b border-orange-600 font-bold">
                    {isAr ? 'اسم الماكينة' : 'Machine'}
                  </th>
                  <th className="p-1 border-b border-orange-600 font-bold">
                    {isAr ? 'الفرع' : 'Branch'}
                  </th>
                  <th className="p-1 border-b border-orange-600 font-bold">
                    {isAr ? 'رقم الحساب' : 'Account'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {options.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="p-2 text-slate-400">
                      {isAr ? 'لا توجد ماكينات' : 'No machines'}
                    </td>
                  </tr>
                ) : (
                  options.map((m) => (
                    <tr
                      key={m.id}
                      onClick={() => {
                        onChange(m.name);
                        setOpen(false);
                      }}
                      className={cn(
                        'border-b border-gray-100 hover:bg-orange-50 cursor-pointer transition-colors',
                        value === m.name ? 'bg-orange-100 text-[#FF6900]' : 'text-gray-700',
                      )}
                    >
                      <td className="p-1 border-l border-gray-100 font-bold">{m.name}</td>
                      <td className="p-1 border-l border-gray-100 font-bold text-gray-700">{m.branch}</td>
                      <td className="p-1 font-mono text-gray-800 text-[9px]">{m.accountNumber}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Studio `Li` — searchable wallet table dropdown (compact) */
function WalletSelect({
  value,
  onChange,
  isAr,
  className,
  options = WALLET_OPTIONS,
}: {
  value: string;
  onChange: (name: string) => void;
  isAr: boolean;
  className?: string;
  options?: WalletOption[];
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const selected = options.find(
    (w) => w.number === value || w.name === value || w.id === value,
  );
  const label = selected
    ? `${selected.name} (${selected.number})`
    : value || (isAr ? 'اختر المحفظة' : 'Select Wallet');

  return (
    <div ref={rootRef} className="relative w-full">
      <div
        onClick={() => setOpen(!open)}
        className={cn(
          'w-full h-[28px] border border-gray-300 rounded-[4px] px-1.5 bg-gray-50 flex items-center justify-between cursor-pointer hover:border-[#FF6900] transition-colors',
          open && 'border-[#FF6900] bg-white',
          className,
        )}
      >
        <span
          className={cn(
            'text-[9.5px] font-bold truncate',
            !selected && !value && 'text-slate-400 font-normal',
          )}
        >
          {label}
        </span>
        <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
      </div>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="absolute z-[300] top-full right-0 left-0 mt-1 bg-white border border-gray-300 rounded-[8px] shadow-2xl overflow-y-auto max-h-[220px] min-w-[280px]"
          >
            <table
              className="w-full text-xs text-center font-bold border-collapse"
              dir={isAr ? 'rtl' : 'ltr'}
            >
              <thead className="bg-[#FF6900] text-white sticky top-0 z-10">
                <tr>
                  <th className="p-2 border-b border-orange-600 font-black text-center">
                    {isAr ? 'اسم المحفظة' : 'Wallet Name'}
                  </th>
                  <th className="p-2 border-b border-orange-600 font-black text-center">
                    {isAr ? 'رقم المحفظة' : 'Wallet Number'}
                  </th>
                  <th className="p-2 border-b border-orange-600 font-black text-center">
                    {isAr ? 'الموظف' : 'Employee'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {options.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="p-3 text-slate-400">
                      {isAr ? 'لا توجد محافظ' : 'No wallets'}
                    </td>
                  </tr>
                ) : (
                  options.map((w) => {
                    const active = value === w.number || value === w.name || value === w.id;
                    return (
                      <tr
                        key={w.id}
                        onClick={() => {
                          onChange(w.name);
                          setOpen(false);
                        }}
                        className={cn(
                          'border-b border-gray-100 hover:bg-orange-50 cursor-pointer transition-colors text-xs',
                          active
                            ? 'bg-orange-100/70 text-[#FF6900] font-black'
                            : 'text-slate-700 font-bold',
                        )}
                      >
                        <td className="p-2 border-e border-gray-100">{w.name}</td>
                        <td className="p-2 border-e border-gray-100 font-mono text-slate-800" dir="ltr">
                          {w.number}
                        </td>
                        <td className="p-2 text-slate-600">{w.employee}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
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
  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4" dir={isAr ? 'rtl' : 'ltr'}>
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white rounded-[12px] shadow-2xl overflow-hidden border border-gray-300 font-[Cairo]">
        <div className="h-[50px] bg-[#FF6900] text-white px-5 flex items-center justify-between border-b border-orange-600">
          <div>
            <h3 className="text-xs sm:text-sm font-black leading-tight">
              {isAr ? 'شاشة تخصيص الأعمدة' : 'Customize Columns'}
            </h3>
            <p className="text-[10px] text-orange-100 font-bold">
              {isAr ? 'تحصيل دفعات عملاء - منشأه' : 'Customer Payments Collection - Establishment'}
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-1 hover:bg-white/20 rounded-lg">
            <X size={16} />
          </button>
        </div>
        <div className="p-4 space-y-2 max-h-[50vh] overflow-y-auto">
          {Object.keys(COL_LABELS).map((key) => (
            <label
              key={key}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg border border-gray-200 hover:bg-orange-50 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={!!draft[key]}
                onChange={() => setDraft((d) => ({ ...d, [key]: !d[key] }))}
                className="accent-[#FF6900] w-4 h-4"
              />
              <span className="text-xs font-bold text-slate-700">
                {isAr ? COL_LABELS[key].ar : COL_LABELS[key].en}
              </span>
            </label>
          ))}
        </div>
        <div className="px-4 py-3 border-t border-gray-200 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-[8px] border border-gray-300 text-xs font-bold"
          >
            {isAr ? 'إلغاء' : 'Cancel'}
          </button>
          <button
            type="button"
            onClick={() => {
              onApply(draft);
              onClose();
            }}
            className="h-9 px-4 rounded-[8px] bg-[#FF6900] text-white text-xs font-black"
          >
            {isAr ? 'تطبيق' : 'Apply'}
          </button>
        </div>
      </div>
    </div>
  );
}

function RowActionsMenu({
  isAr,
  menuId,
  openId,
  setOpenId,
  onCollect,
  onStatement,
  onEdit,
  onDelete,
  compact,
}: {
  isAr: boolean;
  menuId: string;
  openId: string | null;
  setOpenId: (id: string | null) => void;
  onCollect: () => void;
  onStatement: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  compact?: boolean;
}) {
  const open = openId === menuId;
  return (
    <div className="relative customer-action-dropdown">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpenId(open ? null : menuId);
        }}
        className={cn(
          'w-[28px] h-[28px] rounded-[4px] flex items-center justify-center transition-colors cursor-pointer',
          open
            ? 'border border-[#FF6900] text-[#FF6900] bg-orange-50'
            : 'border border-transparent hover:border-[#FF6900] text-slate-600 hover:text-[#FF6900] hover:bg-orange-50/50',
        )}
        title={isAr ? 'خيارات' : 'Options'}
      >
        <MoreVertical size={14} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -5, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -5, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className={cn(
              'absolute top-full mt-1 min-w-[180px] w-max bg-white rounded-lg shadow-xl border border-gray-200 z-[100] py-1 overflow-hidden h-auto text-start',
              compact ? 'ltr:right-0 rtl:left-0' : 'ltr:left-5 rtl:right-5',
            )}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => {
                onCollect();
                setOpenId(null);
              }}
              className="w-full text-start px-4 py-2.5 text-[12.5px] font-bold text-slate-700 hover:bg-orange-50 hover:text-[#f06424] flex items-center gap-2.5 transition-colors cursor-pointer border-b border-gray-100"
            >
              <Plus size={14} className="text-[#f06424]" />
              {isAr ? 'تحصيل دفعة' : 'Collect Payment'}
            </button>
            <button
              type="button"
              onClick={() => {
                onStatement();
                setOpenId(null);
              }}
              className="w-full text-start px-4 py-2.5 text-[12.5px] font-bold text-slate-700 hover:bg-orange-50 hover:text-[#f06424] flex items-center gap-2.5 transition-colors cursor-pointer border-b border-gray-100"
            >
              <FileText size={14} className="text-[#f06424]" />
              {isAr ? 'كشف حساب' : 'Statement'}
            </button>
            {onEdit && (
              <button
                type="button"
                onClick={() => {
                  onEdit();
                  setOpenId(null);
                }}
                className="w-full text-start px-4 py-2.5 text-[12.5px] font-bold text-slate-700 hover:bg-orange-50 hover:text-[#f06424] flex items-center gap-2.5 transition-colors cursor-pointer border-b border-gray-100"
              >
                <Edit2 size={14} className="text-[#f06424]" />
                {isAr ? 'تعديل' : 'Edit'}
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => {
                  onDelete();
                  setOpenId(null);
                }}
                className="w-full text-start px-4 py-2.5 text-[12.5px] font-bold text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <Trash2 size={14} className="text-rose-500" />
                {isAr ? 'حذف' : 'Delete'}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function CustomerPaymentsTab({
  lang,
  actionCustomer,
  setActionCustomer,
  modalOnly = false,
  onCloseModal,
}: {
  lang: Lang;
  customers?: unknown[];
  actionCustomer?: { id?: string; code?: string; nameAr?: string; nameEn?: string; balance?: number } | null;
  setActionCustomer?: (c: unknown) => void;
  modalOnly?: boolean;
  onCloseModal?: () => void;
}) {
  const isAr = lang === 'ar';

  const [rows, setRows] = useState<PaymentCustomer[]>(INITIAL_ROWS);
  const [pickerCustomers, setPickerCustomers] = useState<PickerCustomer[]>([]);
  const [walletOptions, setWalletOptions] = useState<WalletOption[]>(WALLET_OPTIONS);
  const [machineOptions, setMachineOptions] = useState<MachineOption[]>(MACHINE_OPTIONS);
  const [search, setSearch] = useState('');
  const [advOpen, setAdvOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [visible, setVisible] = useState({
    select: false,
    code: true,
    name: true,
    previousBalance: true,
    installmentValue: true,
    currentBalance: true,
    actions: true,
  });
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [sort, setSort] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);

  const [fCode, setFCode] = useState('');
  const [fName, setFName] = useState('');
  const [fPrev, setFPrev] = useState('');
  const [fPay, setFPay] = useState('');
  const [fCurr, setFCurr] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [selected, setSelected] = useState<PickerCustomer | null>(null);
  const [pickQuery, setPickQuery] = useState('');
  const [discount, setDiscount] = useState('');
  const [payRows, setPayRows] = useState<PayRow[]>([newPayRow('cash')]);
  const [statementCustomer, setStatementCustomer] = useState<PaymentCustomer | null>(null);
  const actionHandledRef = useRef<string | null>(null);

  const openStatement = (row: PaymentCustomer) => {
    // Studio `Oh` fires toast only; close gap with fullscreen statement report (sibling wm pattern).
    notify(isAr ? 'كشف حساب منشأة' : 'Statement');
    setStatementCustomer(row);
  };

  const sortIcon = (key: string) => {
    if (sort?.key !== key) return <ArrowUpDown size={13} className="text-white/60 hover:text-white" />;
    return sort.direction === 'asc' ? (
      <ArrowUp size={13} className="text-white" />
    ) : (
      <ArrowDown size={13} className="text-white" />
    );
  };

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    const close = () => setMenuOpenId(null);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const [list, wallets, cards] = await Promise.all([
          customerCollectionApi.list('establishment'),
          eWalletsApi.list().catch(() => []),
          cardAccountsApi.list().catch(() => []),
        ]);
        if (cancelled) return;
        const arr = Array.isArray(list) ? list : [];
        setRows(arr.map(collectionToPaymentRow));
        setPickerCustomers(arr.map(collectionToPicker));
        setWalletOptions(
          (Array.isArray(wallets) ? wallets : [])
            .filter((w) => w.is_active !== false)
            .map((w) => ({
              id: w.id,
              name: w.name_ar || w.name_en || w.code,
              number: w.wallet_number || '',
              employee: w.provider_name || '',
            })),
        );
        setMachineOptions(
          (Array.isArray(cards) ? cards : [])
            .filter((m) => m.is_active !== false)
            .map((m) => ({
              id: m.id,
              name: m.name_ar || m.name_en || m.code,
              branch: m.card_network_name || m.bank_name || '',
              accountNumber: m.bank_account_name || m.code || '',
            })),
        );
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
      } satisfies PaymentCustomer);
    actionHandledRef.current = actionCustomer.id;
    openCollect(hit);
    setActionCustomer?.(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actionCustomer, rows]);

  const resetAdv = () => {
    setFCode('');
    setFName('');
    setFPrev('');
    setFPay('');
    setFCurr('');
    setPage(1);
  };

  const filtered = useMemo(() => {
    let list = [...rows];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (r) =>
          (r.nameAr && r.nameAr.includes(q)) ||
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
      if (fPay) list = list.filter((r) => String(r.installmentValue).includes(fPay));
      if (fCurr) list = list.filter((r) => String(r.currentBalance).includes(fCurr));
    }
    if (sort) {
      list.sort((a, b) => {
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
            : String(av).localeCompare(String(bv), isAr ? 'ar' : 'en', { numeric: true });
        return sort.direction === 'asc' ? cmp : -cmp;
      });
    }
    return list;
  }, [rows, search, advOpen, fCode, fName, fPrev, fPay, fCurr, sort, isAr]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
  const allPageSelected = pageRows.length > 0 && pageRows.every((r) => selectedIds.includes(r.id));
  const somePageSelected = pageRows.some((r) => selectedIds.includes(r.id)) && !allPageSelected;

  const toggleSort = (key: string) =>
    setSort((prev) =>
      prev?.key === key ? (prev.direction === 'asc' ? { key, direction: 'desc' } : null) : { key, direction: 'asc' },
    );

  const toggleSelect = (id: string, e?: React.MouseEvent | React.ChangeEvent) => {
    e?.stopPropagation?.();
    setSelectedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      setVisible((v) => ({ ...v, select: next.length > 0 }));
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (allPageSelected) {
      setSelectedIds([]);
      setVisible((v) => ({ ...v, select: false }));
    } else {
      setSelectedIds(pageRows.map((r) => r.id));
      setVisible((v) => ({ ...v, select: true }));
    }
  };

  const paidTotal = useMemo(
    () => payRows.reduce((s, r) => s + (Number(r.amount) || 0), 0),
    [payRows],
  );

  const currentBal = Number(selected?.currentBalance ?? selected?.balance ?? 0);
  const remaining = Math.max(0, currentBal - paidTotal);

  const pickResults = useMemo(() => {
    if (!pickQuery) return [];
    const q = pickQuery.toLowerCase();
    return pickerCustomers.filter(
      (c) =>
        (c.nameAr && c.nameAr.includes(q)) ||
        (c.nameEn && c.nameEn.toLowerCase().includes(q)) ||
        (c.code && c.code.toLowerCase().includes(q)) ||
        (c.idNumber && c.idNumber.includes(q)) ||
        (c.phone && c.phone.includes(q)),
    );
  }, [pickQuery, pickerCustomers]);

  const openCollect = (row?: PaymentCustomer) => {
    if (row) {
      const fromPicker = pickerCustomers.find((c) => c.code === row.code || c.id === row.id);
      setSelected(
        fromPicker ??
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
          } as PickerCustomer),
      );
      setPickQuery('');
    } else {
      setSelected(null);
      setPickQuery('');
    }
    setDiscount('');
    setPayRows([newPayRow('cash')]);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setSelected(null);
    onCloseModal?.();
  };

  const addMethod = () => {
    if (payRows.length >= 3) return;
    const next =
      (['cash', 'visa', 'wallet_insta'] as PayMethod[]).find(
        (m) => !payRows.some((r) => r.method === m),
      ) || 'cash';
    setPayRows((prev) => [...prev, newPayRow(next)]);
  };

  const onCollectSubmit = async () => {
    if (!selected) {
      notify(isAr ? 'يرجى اختيار منشأة أولاً' : 'Please select an establishment first');
      return;
    }
    if (paidTotal <= 0) {
      notify(isAr ? 'يرجى إدخال قيمة التحصيل' : 'Please enter collection amount');
      return;
    }
    try {
      const payments = payRows
        .filter((r) => Number(r.amount) > 0)
        .map((r) => ({
          method: r.method,
          amount: String(Number(r.amount) || 0),
          operation_number: r.operationNumber || undefined,
          notes: r.notes || undefined,
        }));
      const result = await customerCollectionApi.collect('establishment', {
        customer: selected.id,
        payments,
      });
      const updated = result.customer
        ? collectionToPaymentRow(result.customer)
        : {
            ...collectionToPaymentRow({
              id: selected.id,
              code: selected.code,
              name_ar: selected.nameAr,
              name_en: selected.nameEn,
              phone: selected.phone,
              whatsapp: '',
              national_id: selected.idNumber,
              group_name: selected.group,
              type_name: '',
              notes: selected.notes,
              previous_balance: String(currentBal),
              installment_value: '0',
              current_balance: String(Math.max(0, currentBal - paidTotal)),
            }),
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
          ? `تم تحصيل دفعة بقيمة ${Number(result.collected || paidTotal).toFixed(2)} بنجاح`
          : `Payment of ${Number(result.collected || paidTotal).toFixed(2)} collected successfully`,
      );
      setPayRows([newPayRow('cash')]);
      closeModal();
    } catch (err: any) {
      console.error(err);
      alert(
        (err && (err.message || err.body?.detail)) ||
          (isAr ? 'فشل تحصيل الدفعة' : 'Failed to collect payment'),
      );
    }
  };

  const nameOf = (r: PaymentCustomer) => (isAr ? r.nameAr : r.nameEn);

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
          'w-full h-full text-xs px-2 rtl:pl-7 rtl:pr-2 ltr:pr-7 ltr:pl-2 bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white rounded-[3px] outline-none font-bold text-slate-700 font-mono placeholder:text-slate-400 placeholder:font-normal transition-colors text-right rtl:text-right',
          !center && 'font-[Cairo]',
        )}
      />
      <Search
        size={13}
        className="absolute rtl:left-2 rtl:right-auto ltr:right-2 ltr:left-auto top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
      />
      {value && (
        <button
          type="button"
          onClick={() => {
            onChange('');
            setPage(1);
          }}
          className="absolute rtl:left-5 rtl:right-auto ltr:right-5 ltr:left-auto top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-500 cursor-pointer p-0.5"
        >
          <X size={10} />
        </button>
      )}
    </div>
  );

  const cardBlock = (row: PaymentCustomer, menuPrefix: string, fullActions: boolean) => {
    const isSel = selectedIds.includes(row.id);
    return (
      <div
        key={`${menuPrefix}-${row.id}`}
        onClick={(e) => toggleSelect(row.id, e)}
        className={cn(
          'rounded-[12px] border p-3.5 shadow-xs transition-all relative flex flex-col justify-between cursor-pointer select-none',
          isSel
            ? 'border-orange-300 bg-orange-100/70 hover:bg-orange-200/70 ring-1 ring-[#FF6900]'
            : 'border-gray-200 bg-white hover:bg-slate-200/80',
        )}
      >
        <div className="flex items-start justify-between gap-2 pt-0.5">
          <div className="flex items-center gap-2.5 overflow-hidden flex-1 min-w-0">
            <div
              onClick={(e) => e.stopPropagation()}
              className="shrink-0 flex items-center pt-0.5"
            >
              <input
                type="checkbox"
                checked={isSel}
                onChange={(e) => toggleSelect(row.id, e)}
                className="w-4 h-4 rounded border-gray-300 text-orange-600 focus:ring-orange-500 cursor-pointer accent-[#FF6900]"
              />
            </div>
            <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center text-orange-600 font-black shrink-0 text-sm">
              {nameOf(row).charAt(0) || 'E'}
            </div>
            <div className="overflow-hidden flex-1 min-w-0">
              <h4 className="text-xs sm:text-sm font-black text-slate-800 truncate">{nameOf(row)}</h4>
              <span className="inline-block text-[10px] text-orange-700 font-mono font-bold bg-orange-50 px-1.5 py-0.2 rounded border border-orange-200 mt-0.5">
                {row.code}
              </span>
            </div>
          </div>
          <div className="relative shrink-0" onClick={(e) => e.stopPropagation()}>
            <RowActionsMenu
              isAr={isAr}
              menuId={`${menuPrefix}-${row.id}`}
              openId={menuOpenId}
              setOpenId={setMenuOpenId}
              compact
              onCollect={() => openCollect(row)}
              onStatement={() => openStatement(row)}
              onEdit={fullActions ? () => openCollect(row) : undefined}
              onDelete={
                fullActions
                  ? () => notify(isAr ? 'تم الحذف' : 'Deleted')
                  : undefined
              }
            />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-slate-100">
          {visible.previousBalance && (
            <div className="bg-slate-50 p-2 rounded-lg border border-slate-100 text-center">
              <p className="text-[10px] text-slate-400 font-bold">
                {isAr ? 'رصيد سابق' : 'Prev Balance'}
              </p>
              <p className="font-black text-slate-800 mt-0.5">{row.previousBalance.toLocaleString()}</p>
            </div>
          )}
          {visible.installmentValue && (
            <div className="bg-slate-50 p-2 rounded-lg border border-slate-100 text-center">
              <p className="text-[10px] text-slate-400 font-bold">
                {isAr ? 'قيمة الدفعة' : 'Payment'}
              </p>
              <p className="font-black text-orange-600 mt-0.5">
                {row.installmentValue.toLocaleString()}
              </p>
            </div>
          )}
          {visible.currentBalance && (
            <div className="bg-slate-50 p-2 rounded-lg border border-slate-100 text-center">
              <p className="text-[10px] text-slate-400 font-bold">
                {isAr ? 'رصيد حالي' : 'Balance'}
              </p>
              <p className="font-black text-emerald-600 mt-0.5">
                {row.currentBalance.toLocaleString()}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className={cn('space-y-6', isAr ? 'rtl font-[Cairo]' : 'ltr')} dir={isAr ? 'rtl' : 'ltr'}>
      {!modalOnly && (
      <>
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.3 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5, transition: { duration: 0.2 } }}
            className="fixed bottom-4 right-4 z-[100] flex items-center gap-2 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl"
          >
            <CheckCircle2 className="w-5 h-5 text-green-400" />
            <span className="font-bold text-sm">{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header — Studio Oh exact */}
      <div className="bg-white shadow-sm border border-gray-300 rounded-[12px] h-[76px] pt-[9px] pb-[9px] px-[10px] my-0 -mx-[8px] mb-6">
        <div className="flex items-center justify-between h-full gap-4">
          <div className="space-y-0.5 overflow-hidden">
            <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate">
              <Building2 className="w-5 h-5 text-orange-500 shrink-0" />
              <span className="truncate">
                {isAr
                  ? 'تحصيل دفعات عملاء - منشأه'
                  : 'Customer Payments Collection - Establishment'}
              </span>
            </h2>
            <p className="text-[10px] sm:text-xs text-slate-500 truncate">
              {isAr
                ? 'إدارة تحصيل دفعات عملاء - منشأه'
                : 'Manage establishment customer payment collections'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openCollect()}
              className="px-3 w-[70px] md:w-[190px] bg-[#FF6900] hover:bg-[#e65e00] text-white font-extrabold rounded-[8px] shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer text-xs uppercase tracking-wider h-[36px]"
            >
              <Plus size={15} />
              <span className="text-[11px] whitespace-nowrap font-black hidden md:inline-block">
                {isAr ? 'تحصيل دفعة من عميل - منشأه' : 'Collect Establishment Payment'}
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
                title={isAr ? 'تبديل العرض' : 'Toggle View'}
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
                  'w-[32px] h-[32px] flex items-center justify-center rounded-[8px] border transition cursor-pointer select-none',
                  advOpen
                    ? 'bg-[#0a1945] text-white border-[#0a1945]'
                    : 'bg-white text-orange-500 border-gray-300 hover:border-orange-400',
                )}
                title={isAr ? 'بحث متقدم' : 'Advanced Search'}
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
              </div>
            </div>
          </div>

          {selectedIds.length > 0 && (
            <div className="mx-2 my-2 flex items-center justify-between bg-orange-50 border border-orange-200 px-3 py-1.5 rounded-[8px] text-xs font-bold text-orange-800">
              <span>
                {isAr ? `تم تحديد ${selectedIds.length} عنصر` : `${selectedIds.length} items selected`}
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectedIds([]);
                  setVisible((v) => ({ ...v, select: false }));
                }}
                className="text-orange-700 hover:text-orange-900 underline text-xs cursor-pointer font-bold"
              >
                {isAr ? 'إلغاء التحديد' : 'Clear selection'}
              </button>
            </div>
          )}

          {advOpen && viewMode === 'cards' && (
            <div className="p-2.5 bg-slate-50 border-b border-gray-200 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-slate-600 flex items-center gap-1">
                <Filter size={13} className="text-orange-500" />
                {isAr ? 'تصفية متقدمة:' : 'Advanced Filters:'}
              </span>
              <input
                type="text"
                value={fCode}
                onChange={(e) => setFCode(e.target.value)}
                placeholder={isAr ? 'كود المنشأة...' : 'Code...'}
                className="h-[28px] px-2 text-xs bg-white border border-gray-300 rounded outline-none focus:border-orange-400 w-28"
              />
              <input
                type="text"
                value={fName}
                onChange={(e) => setFName(e.target.value)}
                placeholder={isAr ? 'اسم المنشأة...' : 'Name...'}
                className="h-[28px] px-2 text-xs bg-white border border-gray-300 rounded outline-none focus:border-orange-400 w-36"
              />
              <input
                type="text"
                value={fPay}
                onChange={(e) => setFPay(e.target.value)}
                placeholder={isAr ? 'قيمة الدفعة...' : 'Payment...'}
                className="h-[28px] px-2 text-xs bg-white border border-gray-300 rounded outline-none focus:border-orange-400 w-28"
              />
              {(fCode || fName || fPrev || fPay || fCurr) && (
                <button
                  type="button"
                  onClick={resetAdv}
                  className="text-xs text-rose-600 hover:text-rose-800 underline font-bold"
                >
                  {isAr ? 'إعادة تعيين' : 'Reset'}
                </button>
              )}
            </div>
          )}

          {viewMode === 'table' ? (
            <div className="overflow-x-auto relative min-h-[300px] bg-white">
              <table className="w-full text-left rtl:text-right border-collapse text-xs font-bold text-slate-700">
                <thead className="sticky top-0 z-10 bg-orange-500 text-white select-none">
                  <tr className="bg-[#f06424] text-white font-extrabold border-b border-orange-600">
                    <th className="w-[36px] min-w-[36px] max-w-[36px] p-0 text-center select-none border-e border-orange-400/50" />
                    {visible.select && (
                      <th className="w-[36px] min-w-[36px] max-w-[36px] p-0 text-center select-none border-e border-orange-400/50">
                        <div className="flex items-center justify-center">
                          <input
                            type="checkbox"
                            checked={allPageSelected}
                            ref={(el) => {
                              if (el) el.indeterminate = somePageSelected;
                            }}
                            onChange={toggleSelectAll}
                            className="w-3.5 h-3.5 text-[#FF6900] bg-white border-white/60 rounded focus:ring-orange-400 cursor-pointer accent-[#FF6900]"
                            title={
                              isAr
                                ? allPageSelected
                                  ? 'إلغاء تحديد الكل وإخفاء العمود'
                                  : 'تحديد الكل'
                                : allPageSelected
                                  ? 'Deselect all'
                                  : 'Select all'
                            }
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
                          <span>{isAr ? 'كود المنشأه' : 'Establishment Code'}</span>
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
                          <span>{isAr ? 'اسم المنشأه' : 'Establishment Name'}</span>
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
                          <span>{isAr ? 'رصيد سابق' : 'Prev Balance'}</span>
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
                          <span>{isAr ? 'قيمة الدفعة' : 'Payment Value'}</span>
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
                          <span>{isAr ? 'رصيد حالى' : 'Current Balance'}</span>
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
                          className="w-full h-full flex items-center justify-center rounded-[3px] hover:bg-red-50 text-red-500 hover:text-red-700 cursor-pointer transition-colors"
                          title={isAr ? 'مسح وإعادة ضبط كل فلاتر البحث' : 'Reset all filters'}
                        >
                          <X size={15} className="text-red-500 hover:text-red-700 stroke-[2.5]" />
                        </button>
                      </td>
                      {selectedIds.length > 0 && (
                        <td className="w-[36px] min-w-[36px] max-w-[36px] p-[1.5px] text-center border-e border-gray-200 h-[34px]" />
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
                          <FilterCell value={fPay} onChange={setFPay} center />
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
                      <td
                        colSpan={selectedIds.length > 0 ? 7 : 6}
                        className="p-8 text-center text-slate-400"
                      >
                        <Building2 className="w-12 h-12 mx-auto mb-3 opacity-20" />
                        <p className="font-extrabold">
                          {isAr ? 'لا يوجد بيانات' : 'No data available'}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    pageRows.map((row) => {
                      const isSel = selectedIds.includes(row.id);
                      return (
                        <tr
                          key={row.id}
                          onClick={(e) => toggleSelect(row.id, e)}
                          className={cn(
                            'h-[40px] transition-colors border-b border-gray-300 cursor-pointer select-none',
                            isSel
                              ? 'bg-orange-100/70 hover:bg-orange-200/70 border-orange-200'
                              : 'hover:bg-slate-200/80',
                          )}
                        >
                          <td
                            className="w-[36px] min-w-[36px] max-w-[36px] p-0 text-center relative customer-action-dropdown border-e border-gray-200"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <RowActionsMenu
                              isAr={isAr}
                              menuId={`table-${row.id}`}
                              openId={menuOpenId}
                              setOpenId={setMenuOpenId}
                              onCollect={() => openCollect(row)}
                              onStatement={() => openStatement(row)}
                              onEdit={() => openCollect(row)}
                              onDelete={() => notify(isAr ? 'تم الحذف' : 'Deleted')}
                            />
                          </td>
                          {visible.select && (
                            <td
                              onClick={(e) => e.stopPropagation()}
                              className="w-[36px] min-w-[36px] max-w-[36px] px-1 py-0 text-center align-middle border-e border-gray-200"
                            >
                              <div className="flex items-center justify-center">
                                <input
                                  type="checkbox"
                                  checked={isSel}
                                  onChange={(e) => toggleSelect(row.id, e)}
                                  className="w-3.5 h-3.5 text-[#FF6900] bg-white border-gray-300 rounded focus:ring-[#FF6900] cursor-pointer accent-[#FF6900]"
                                />
                              </div>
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
                              {row.previousBalance}
                            </td>
                          )}
                          {visible.installmentValue && (
                            <td className="h-[40px] px-3 py-0 align-middle border-e border-gray-200 text-center font-bold text-slate-700 text-xs">
                              {row.installmentValue}
                            </td>
                          )}
                          {visible.currentBalance && (
                            <td className="h-[40px] px-3 py-0 align-middle border-e border-gray-200 text-center font-bold text-slate-700 text-xs">
                              {row.currentBalance}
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
                  <p className="font-extrabold">
                    {isAr ? 'لا توجد نتائج مطابقة' : 'No records found.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {pageRows.map((row) => cardBlock(row, 'pay-grid', false))}
                </div>
              )}
            </div>
          )}

          <div className="p-2.5 border-t-2 border-dashed border-[#eaeff2] bg-white flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600 rounded-b-[12px]">
            <div className="flex items-center gap-2 font-bold text-[11px] bg-slate-50 px-2 py-1.5 rounded-lg border border-gray-200">
              {isAr ? 'عرض' : 'Show'}{' '}
              <span className="text-orange-600 text-[12px]">{filtered.length}</span>{' '}
              {isAr ? 'من أصل' : 'from total'}{' '}
              <span className="text-[#0a1945] text-[12px]">{filtered.length}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 border border-gray-300 disabled:opacity-40 disabled:pointer-events-none rounded-lg bg-white hover:border-orange-400 hover:text-orange-500 cursor-pointer h-7 w-7 flex items-center justify-center transition"
              >
                {isAr ? (
                  <ChevronRight size={13} strokeWidth={2.5} />
                ) : (
                  <ChevronLeft size={13} strokeWidth={2.5} />
                )}
              </button>
              <button
                type="button"
                className="w-7 h-7 rounded-lg font-extrabold cursor-pointer text-xs flex items-center justify-center border font-mono transition bg-[#0a1945] text-white border-[#0a1945]"
              >
                {safePage}
              </button>
              <button
                type="button"
                disabled={safePage === totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 border border-gray-300 disabled:opacity-40 disabled:pointer-events-none rounded-lg bg-white hover:border-orange-400 hover:text-orange-500 cursor-pointer h-7 w-7 flex items-center justify-center transition"
              >
                {isAr ? (
                  <ChevronLeft size={13} strokeWidth={2.5} />
                ) : (
                  <ChevronRight size={13} strokeWidth={2.5} />
                )}
              </button>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-bold">{isAr ? 'عرض' : 'Show'}</span>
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
      </div>

      {/* Mobile toolbar + cards */}
      <div className="mt-4 md:hidden space-y-3 -mx-[8px] sm:mx-0">
        <div className="flex items-center gap-2 w-full bg-white p-2 border border-gray-300 rounded-lg shadow-sm">
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setExportOpen(true)}
              className="w-[36px] h-[36px] min-h-[36px] rounded-lg border border-gray-300 text-slate-700 hover:text-[#FF6900] hover:border-orange-400 bg-white shadow-sm flex items-center justify-center"
              title={isAr ? 'تصدير' : 'Export'}
            >
              <FileText size={16} />
            </button>
          </div>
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
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 rtl:left-2 rtl:right-auto p-1 text-slate-400 hover:text-orange-500 transition-colors cursor-pointer"
              >
                <X size={13} />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setCustomizeOpen(true)}
            className="w-[36px] h-[36px] shrink-0 flex items-center justify-center rounded-lg border border-gray-300 bg-white text-slate-700 hover:text-[#FF6900] hover:border-orange-400 shadow-sm active:scale-95 transition-all cursor-pointer"
            title={isAr ? 'تخصيص الأعمدة' : 'Columns'}
          >
            <Settings size={16} />
          </button>
        </div>

        {selectedIds.length > 0 && (
          <div className="flex items-center justify-between bg-orange-50 border border-orange-200 px-3 py-1.5 rounded-[8px] text-xs font-bold text-orange-800 animate-fadeIn">
            <span>
              {isAr
                ? `تم تحديد: ${selectedIds.length} عنصر`
                : `${selectedIds.length} items selected`}
            </span>
            <button
              type="button"
              onClick={() => {
                setSelectedIds([]);
                setVisible((v) => ({ ...v, select: false }));
              }}
              className="text-orange-700 hover:text-orange-900 underline text-xs cursor-pointer font-bold"
            >
              {isAr ? 'إلغاء التحديد' : 'Clear selection'}
            </button>
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="bg-white border border-gray-300 rounded-lg p-10 text-center text-slate-400">
            <p className="font-extrabold">
              {isAr ? 'لا توجد نتائج مطابقة' : 'No records found.'}
            </p>
          </div>
        ) : (
          filtered.map((row) => (
            <div key={row.id} className="relative">
              <div className="absolute top-0 right-0 left-0 h-1 bg-orange-500/20 rounded-t-[12px] z-10 pointer-events-none" />
              {cardBlock(row, 'pay', true)}
            </div>
          ))
        )}
      </div>
      </>
      )}

      {/* Collect Payment modal — Studio Oh exact */}
      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 bg-slate-900/50 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-50 rounded-xl shadow-2xl w-[99vw] max-w-[99vw] max-h-[92vh] sm:max-h-[90vh] overflow-hidden flex flex-col border border-gray-200"
              dir={isAr ? 'rtl' : 'ltr'}
            >
              <div className="h-[48px] md:h-[56px] bg-[#FF6900] flex items-center justify-between px-4 text-white shrink-0 rounded-t-[12px]">
                <div className="flex items-center gap-2.5">
                  <div className="p-1 bg-white/20 rounded-lg">
                    <Plus className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="font-black text-sm md:text-base text-white">
                    {isAr ? 'تحصيل دفعة - منشأه' : 'Collect Payment - Establishment'}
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

              <div className="flex-1 overflow-y-auto overflow-x-hidden bg-white flex flex-col">
                <div className="px-[4px] py-2 flex-1">
                  <div className="flex flex-col lg:flex-row items-start justify-center gap-[10px] w-full">
                    {/* Payment panel */}
                    <div className="w-full lg:w-[320px] xl:w-[340px] shrink-0 flex flex-col gap-2 order-2 lg:order-1">
                      <div className="flex items-center justify-between bg-gray-50 rounded-[5px] border border-gray-200 px-3 h-[34px] shrink-0">
                        <span className="font-bold text-[11px] text-gray-700">
                          {isAr ? 'رصيد سابق' : 'Prev Balance'}
                        </span>
                        <span className="font-black text-[13px] text-[#0a1945]">
                          {selected ? currentBal.toFixed(2) : '0.00'}
                        </span>
                      </div>

                      <div className="flex justify-between items-center bg-[#FF6900] text-white h-[44px] px-3.5 py-1 rounded-[5px] shrink-0 shadow-xs">
                        <span className="font-bold text-white text-[13px]">
                          {isAr ? 'إجمالي المدفوع:' : 'Total Paid:'}
                        </span>
                        <span className="font-black text-[22px] text-white">
                          {paidTotal.toFixed(2)}
                        </span>
                      </div>

                      <div className="border border-[#FF6900]/30 rounded-[10px] p-2 bg-orange-50/20 flex flex-col gap-1.5 shrink-0">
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
                              <Plus size={13} />
                              {isAr ? 'اضف وسيله دفع' : 'Add Method'}
                            </button>
                          )}
                        </div>

                        <div className="flex flex-col gap-1.5 overflow-y-auto max-h-[230px] pr-1 pb-1 custom-scrollbar">
                          {payRows.map((row, idx) => (
                            <div
                              key={row.id}
                              className="bg-white border border-gray-200 rounded-[5px] p-1.5 relative flex flex-col gap-1.5 shadow-2xs"
                            >
                              {idx > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPayRows((prev) => prev.filter((r) => r.id !== row.id))
                                  }
                                  className="absolute top-1.5 right-1.5 rtl:left-1.5 rtl:right-auto text-red-400 hover:text-red-600 p-0.5 z-10 cursor-pointer"
                                  title={isAr ? 'حذف وسيلة الدفع' : 'Delete method'}
                                >
                                  <Trash2 size={12} />
                                </button>
                              )}
                              <div className="grid grid-cols-2 gap-1.5">
                                <div className="flex flex-col gap-0.5">
                                  <label className="text-[8.5px] font-bold text-gray-600">
                                    {isAr ? 'وسيلة الدفع' : 'Method'}
                                  </label>
                                  <select
                                    value={row.method}
                                    onChange={(e) => {
                                      const next = [...payRows];
                                      next[idx] = {
                                        ...next[idx],
                                        method: e.target.value as PayMethod,
                                      };
                                      setPayRows(next);
                                    }}
                                    className="h-[28px] border border-gray-300 rounded-[4px] px-1.5 outline-none focus:border-[#FF6900] font-bold text-[10px] bg-gray-50 cursor-pointer"
                                  >
                                    <option
                                      value="cash"
                                      disabled={payRows.some(
                                        (r) => r.id !== row.id && r.method === 'cash',
                                      )}
                                    >
                                      {isAr ? 'كاش' : 'Cash'}
                                    </option>
                                    <option
                                      value="visa"
                                      disabled={payRows.some(
                                        (r) => r.id !== row.id && r.method === 'visa',
                                      )}
                                    >
                                      {isAr ? 'فيزا' : 'Visa'}
                                    </option>
                                    <option
                                      value="wallet_insta"
                                      disabled={payRows.some(
                                        (r) => r.id !== row.id && r.method === 'wallet_insta',
                                      )}
                                    >
                                      {isAr ? 'محفظه او انستا' : 'Wallet / Insta'}
                                    </option>
                                  </select>
                                </div>
                                <div className="flex flex-col gap-0.5">
                                  <label className="text-[8.5px] font-bold text-gray-600">
                                    {isAr ? 'القيمة' : 'Amount'}
                                  </label>
                                  <input
                                    type="number"
                                    value={row.amount}
                                    onChange={(e) => {
                                      const next = [...payRows];
                                      next[idx] = { ...next[idx], amount: e.target.value };
                                      setPayRows(next);
                                    }}
                                    placeholder="0.00"
                                    className="h-[28px] border border-gray-300 rounded-[4px] px-1.5 outline-none focus:border-[#FF6900] font-bold text-[15px] text-[#0a1945] text-center"
                                  />
                                </div>
                              </div>

                              {row.method === 'cash' && (
                                <div className="flex flex-col gap-0.5 pt-0.5 border-t border-gray-100">
                                  <input
                                    type="text"
                                    value={row.notes || ''}
                                    onChange={(e) => {
                                      const next = [...payRows];
                                      next[idx] = { ...next[idx], notes: e.target.value };
                                      setPayRows(next);
                                    }}
                                    placeholder={isAr ? 'ملاحظات...' : 'Notes...'}
                                    className="h-[26px] border border-gray-300 rounded-[4px] px-1.5 outline-none focus:border-[#FF6900] font-bold text-[9.5px]"
                                  />
                                </div>
                              )}

                              {row.method === 'visa' && (
                                <div className="flex flex-col gap-1 pt-0.5 border-t border-gray-100">
                                  <div className="grid grid-cols-2 gap-1.5">
                                    <div className="flex flex-col gap-0.5">
                                      <MachineSelect
                                        value={row.machineName || ''}
                                        onChange={(v) => {
                                          const next = [...payRows];
                                          next[idx] = { ...next[idx], machineName: v };
                                          setPayRows(next);
                                        }}
                                        isAr={isAr}
                                      options={machineOptions}
                                    />
                                    </div>
                                    <div className="flex flex-col gap-0.5">
                                      <input
                                        type="text"
                                        value={row.operationNumber || ''}
                                        onChange={(e) => {
                                          const next = [...payRows];
                                          next[idx] = {
                                            ...next[idx],
                                            operationNumber: e.target.value,
                                          };
                                          setPayRows(next);
                                        }}
                                        placeholder={isAr ? 'رقم العملية' : 'Operation No'}
                                        className="h-[28px] border border-gray-300 rounded-[4px] px-1.5 outline-none focus:border-[#FF6900] font-bold text-[9.5px] text-gray-800"
                                      />
                                    </div>
                                  </div>
                                  <div className="flex flex-col gap-0.5">
                                    <input
                                      type="text"
                                      value={row.notes || ''}
                                      onChange={(e) => {
                                        const next = [...payRows];
                                        next[idx] = { ...next[idx], notes: e.target.value };
                                        setPayRows(next);
                                      }}
                                      placeholder={isAr ? 'ملاحظات...' : 'Notes...'}
                                      className="h-[26px] border border-gray-300 rounded-[4px] px-1.5 outline-none focus:border-[#FF6900] font-bold text-[9.5px]"
                                    />
                                  </div>
                                </div>
                              )}

                              {row.method === 'wallet_insta' && (
                                <div className="flex flex-col gap-1 pt-0.5 border-t border-gray-100">
                                  <div className="grid grid-cols-2 gap-1.5">
                                    <div className="flex flex-col gap-0.5">
                                      <WalletSelect
                                        value={row.receiverNumber || ''}
                                        onChange={(v) => {
                                          const next = [...payRows];
                                          next[idx] = { ...next[idx], receiverNumber: v };
                                          setPayRows(next);
                                        }}
                                        isAr={isAr}
                                        className="h-[28px] text-[9.5px]"
                                        options={walletOptions}
                                      />
                                    </div>
                                    <div className="flex flex-col gap-0.5">
                                      <input
                                        type="text"
                                        value={row.operationNumber || ''}
                                        onChange={(e) => {
                                          const next = [...payRows];
                                          next[idx] = {
                                            ...next[idx],
                                            operationNumber: e.target.value,
                                          };
                                          setPayRows(next);
                                        }}
                                        placeholder={isAr ? 'رقم العملية' : 'Operation No'}
                                        className="h-[28px] border border-gray-300 rounded-[4px] px-1.5 outline-none focus:border-[#FF6900] font-bold text-[9.5px] text-gray-800"
                                      />
                                    </div>
                                  </div>
                                  <div className="flex flex-col gap-0.5">
                                    <input
                                      type="text"
                                      value={row.notes || ''}
                                      onChange={(e) => {
                                        const next = [...payRows];
                                        next[idx] = { ...next[idx], notes: e.target.value };
                                        setPayRows(next);
                                      }}
                                      placeholder={isAr ? 'ملاحظات...' : 'Notes...'}
                                      className="h-[26px] border border-gray-300 rounded-[4px] px-1.5 outline-none focus:border-[#FF6900] font-bold text-[9.5px]"
                                    />
                                  </div>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={onCollectSubmit}
                        disabled={!selected || paidTotal <= 0}
                        className={cn(
                          'w-full flex items-center justify-center gap-2 h-[38px] rounded-[6px] transition-all shadow-sm font-black text-xs sm:text-sm cursor-pointer shrink-0 active:scale-[0.98]',
                          selected && paidTotal > 0
                            ? 'bg-[#FF6900] text-white hover:bg-[#e65c00] shadow-orange-500/20 shadow-md'
                            : 'bg-slate-200 text-slate-400 cursor-not-allowed',
                        )}
                      >
                        <CheckCircle2 size={16} />
                        <span>{isAr ? 'تحصيل الدفعة' : 'Collect Payment'}</span>
                      </button>

                      <div className="flex flex-col justify-center items-center bg-[#0a1945] text-white rounded-[6px] shrink-0 h-[68px] px-3 text-center shadow-xs">
                        <span className="font-bold text-white text-[12px] leading-tight mb-0.5">
                          {isAr ? 'الرصيد المتبقي' : 'Remaining Balance'}
                        </span>
                        <span className="font-black text-white text-[21px] leading-tight">
                          {selected ? remaining.toFixed(2) : '0.00'}
                        </span>
                      </div>
                    </div>

                    {/* Establishment info panel */}
                    <div className="flex-1 min-w-0 w-full flex flex-col order-1 lg:order-2">
                      <div className="relative z-[100] flex items-center gap-2 mb-2 w-full">
                        <div className="flex-1 min-w-0 relative">
                          <input
                            type="text"
                            value={
                              selected
                                ? `${isAr ? selected.nameAr : selected.nameEn} (${selected.code})`
                                : pickQuery
                            }
                            onChange={(e) => {
                              setPickQuery(e.target.value);
                              setSelected(null);
                            }}
                            onFocus={() => {
                              if (selected) setPickQuery('');
                            }}
                            placeholder={
                              isAr ? 'البحث بالاسم / الكود / رقم البطاقة' : 'Search...'
                            }
                            className="w-full px-3 h-[32px] sm:h-[34px] border border-slate-300 rounded-lg focus:border-[#f06424] outline-none text-[11px] font-bold bg-white"
                          />
                          {pickQuery && !selected && (
                            <div className="absolute top-full left-0 right-0 bg-white border border-slate-200 shadow-lg rounded-b-lg max-h-60 overflow-y-auto overflow-x-auto z-[100]">
                              <table className="w-full text-[10px] sm:text-[11px] text-center border-collapse min-w-[320px]">
                                <thead className="bg-slate-100 sticky top-0">
                                  <tr>
                                    <th className="p-2 border-b border-slate-200 font-bold">
                                      {isAr ? 'كود المنشأه' : 'Establishment Code'}
                                    </th>
                                    <th className="p-2 border-b border-slate-200 font-bold">
                                      {isAr ? 'اسم المنشأه' : 'Establishment Name'}
                                    </th>
                                    <th className="p-2 border-b border-slate-200 font-bold">
                                      {isAr ? 'المسئول' : 'Responsible'}
                                    </th>
                                    <th className="p-2 border-b border-slate-200 font-bold">
                                      {isAr ? 'هاتف واتس اب' : 'WhatsApp Phone'}
                                    </th>
                                    <th className="p-2 border-b border-slate-200 font-bold">
                                      {isAr ? 'الرصيد الحالي' : 'Current Balance'}
                                    </th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {pickResults.length > 0 ? (
                                    pickResults.map((c) => (
                                      <tr
                                        key={c.id}
                                        className="hover:bg-orange-50 cursor-pointer transition-colors"
                                        onClick={() => {
                                          setSelected(c);
                                          setPickQuery('');
                                        }}
                                      >
                                        <td className="p-2 border-b border-[#e1e6e8] font-bold">
                                          {c.code}
                                        </td>
                                        <td className="p-2 border-b border-[#e1e6e8] font-bold">
                                          {isAr ? c.nameAr : c.nameEn}
                                        </td>
                                        <td className="p-2 border-b border-[#e1e6e8] font-bold">
                                          {c.idNumber || '-'}
                                        </td>
                                        {/* Studio Oh body order: balance (emerald) then phone */}
                                        <td className="p-2 border-b border-[#e1e6e8] text-emerald-600 font-bold">
                                          {c.currentBalance || 0}
                                        </td>
                                        <td className="p-2 border-b border-[#e1e6e8] font-bold">
                                          {c.phone || '-'}
                                        </td>
                                      </tr>
                                    ))
                                  ) : (
                                    <tr>
                                      <td
                                        colSpan={5}
                                        className="p-4 text-slate-500 font-bold"
                                      >
                                        {isAr ? 'لا توجد نتائج' : 'No results found'}
                                      </td>
                                    </tr>
                                  )}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <label className="text-[10px] font-bold text-slate-700 whitespace-nowrap">
                            {isAr ? 'خصم' : 'Discount'}
                          </label>
                          <input
                            type="number"
                            value={discount}
                            onChange={(e) => setDiscount(e.target.value)}
                            disabled={!selected}
                            className={cn(
                              'w-[60px] sm:w-[75px] h-[32px] sm:h-[34px] px-2 border rounded-[6px] outline-none text-[11px] font-bold text-center transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none',
                              selected
                                ? 'border-[#f06424] focus:border-[#f06424] bg-white'
                                : 'border-slate-300 bg-slate-50 opacity-50 cursor-not-allowed',
                            )}
                          />
                        </div>
                      </div>

                      <div className="flex flex-col gap-[6px] bg-slate-50 p-2 sm:p-2.5 border border-slate-200 rounded-lg w-full max-w-full overflow-hidden">
                        <div className="flex flex-col sm:flex-row gap-1.5 sm:gap-2 w-full">
                          <div className="flex-1 flex gap-1.5 items-center min-w-0">
                            <span className="text-[10px] font-black text-black whitespace-nowrap shrink-0">
                              {isAr ? 'اسم المنشأه' : 'Establishment Name'}
                            </span>
                            <input
                              type="text"
                              readOnly
                              value={
                                isAr
                                  ? selected?.nameAr || selected?.name || ''
                                  : selected?.nameEn || selected?.name || ''
                              }
                              className="flex-1 min-w-0 h-[28px] sm:h-[28px] px-2 border border-[#f06424] rounded-[4px] bg-white text-[12px] sm:text-[13px] font-bold outline-none"
                              style={{ fontFamily: 'Cairo' }}
                              title={isAr ? 'اسم المنشأه' : 'Establishment Name'}
                            />
                          </div>
                          <div className="flex gap-1.5 items-center justify-between sm:justify-start min-w-0 shrink-0">
                            <span className="text-[10px] font-black text-black whitespace-nowrap shrink-0">
                              {isAr ? 'الرصيد الحالى' : 'Balance'}
                            </span>
                            <input
                              type="text"
                              readOnly
                              value={
                                selected?.currentBalance ?? selected?.balance ?? ''
                              }
                              className="w-[120px] sm:w-[110px] h-[28px] sm:h-[28px] px-2 border border-[#f06424] rounded-[4px] bg-white text-[15px] sm:text-[18px] font-black outline-none text-center text-emerald-600"
                              title={isAr ? 'الرصيد الحالي' : 'Balance'}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 w-full">
                          <div className="flex flex-col gap-0.5 min-w-0">
                            <span className="text-[9px] font-black text-black leading-none">
                              {isAr ? 'كود المنشأه' : 'Establishment Code'}
                            </span>
                            <input
                              type="text"
                              readOnly
                              value={selected?.code || ''}
                              className="w-full h-[26px] px-1 border border-[#dedcd6] rounded-[4px] bg-white text-[10px] font-bold outline-none text-center"
                            />
                          </div>
                          <div className="flex flex-col gap-0.5 min-w-0">
                            <span className="text-[9px] font-black text-black leading-none">
                              {isAr ? 'المسئول' : 'Responsible'}
                            </span>
                            <input
                              type="text"
                              readOnly
                              value={selected?.idNumber || ''}
                              className="w-full h-[26px] px-1 border border-[#dedcd6] rounded-[4px] bg-white text-[10px] font-bold outline-none text-center"
                            />
                          </div>
                          <div className="flex flex-col gap-0.5 min-w-0">
                            <span className="text-[9px] font-black text-black leading-none">
                              {isAr ? 'هاتف واتس' : 'WhatsApp'}
                            </span>
                            <input
                              type="text"
                              readOnly
                              value={selected?.phone || ''}
                              className="w-full h-[26px] px-1 border border-[#dedcd6] rounded-[4px] bg-white text-[10px] font-bold outline-none text-center"
                            />
                          </div>
                          <div className="flex flex-col gap-0.5 min-w-0">
                            <span className="text-[9px] font-black text-black leading-none">
                              {isAr ? 'المجموعه' : 'Group'}
                            </span>
                            <input
                              type="text"
                              readOnly
                              value={selected?.group || ''}
                              className="w-full h-[26px] px-1 border border-[#dedcd6] rounded-[4px] bg-white text-[10px] font-bold outline-none text-center"
                            />
                          </div>
                        </div>

                        <div className="flex gap-1.5 items-center w-full min-w-0">
                          <span className="text-[9px] font-black text-black whitespace-nowrap shrink-0">
                            {isAr ? 'الملاحظات' : 'Notes'}
                          </span>
                          <input
                            type="text"
                            readOnly
                            value={selected?.notes || ''}
                            className="flex-1 min-w-0 w-full h-[26px] px-2 border border-[#f06424] rounded-[4px] bg-white text-[10px] font-bold outline-none"
                            title={isAr ? 'ملاحظات' : 'Notes'}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-white px-4 border-t border-slate-300 shrink-0 flex items-center justify-between h-[52px]">
                  <div className="text-xs font-bold text-slate-500 truncate max-w-[50%]">
                    {selected
                      ? isAr
                        ? `المنشأة: ${selected.nameAr || selected.name}`
                        : `Establishment: ${selected.nameEn || selected.name}`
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
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Statement report shell — closes Studio toast-only gap */}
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
                    {isAr ? 'كشف حساب منشأة' : 'Establishment Statement Report'}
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
                  ? `المنشأة: ${statementCustomer.nameAr}`
                  : `Establishment: ${statementCustomer.nameEn}`}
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
              ? `تحصيل دفعة: ${selected.nameAr || selected.name || ''}`
              : `Payment Collection: ${selected.nameEn || selected.name || ''}`
            : isAr
              ? 'تحصيل دفعات العملاء'
              : 'Customer Payment Collection'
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

/** Preferred aliases */
export { CustomerPaymentsTab as CorporatePaymentsTab };
export { CustomerPaymentsTab as VoucherCustomerPaymentsTab };
