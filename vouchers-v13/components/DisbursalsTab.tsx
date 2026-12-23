import React, { useEffect, useMemo, useState } from 'react';
import { confirmDelete } from '@/components/ui/confirm-dialog';
import {
  Wallet,
  Plus,
  Search,
  X,
  Settings,
  LayoutGrid,
  List,
  Filter,
  Eye,
  Edit2,
  Trash2,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Lock,
  Landmark,
  Calendar,
  Save,
  RotateCcw,
  Printer,
  Download,
  CheckCircle2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { ExportDataButton } from './ui/ExportDataButton';
import { ExportShareModal } from '@/lib/studioExportShare';
import { advancesApi, paymentTypesApi, payrollPaymentsApi } from '@/lib/api/hr-payroll';
import { fetchEmployees } from '@/lib/api/employees';
import { resolveDisplayUserName, useOptionalAuth } from '@/lib/auth/AuthContext';

type Lang = 'ar' | 'en';
type DisbursalType = 'salary' | 'advance' | 'advance_carried';

type StaffMember = {
  id: string;
  code: string;
  name: string;
  nameAr: string;
  role: string;
  roleAr: string;
  baseSalary: number;
};

type InstallmentRow = { month: string; amount: number };

type Disbursal = {
  id: string;
  code: string;
  empId: string;
  empCode: string;
  type: DisbursalType;
  safeName: string;
  amount: number;
  date: string;
  notes?: string;
  salaryMonth?: string;
  walletId?: string;
  installments?: InstallmentRow[];
};

type ColKey = 'selection' | 'id' | 'name' | 'empId' | 'type' | 'safeName' | 'amount' | 'date';

const STAFF: StaffMember[] = [];

const SAFES = [
  { id: 'الخزينة الرئيسية', labelAr: 'الخزينة الرئيسية', labelEn: 'Main Safe' },
  { id: 'خزينة فرع التجمع', labelAr: 'خزينة فرع التجمع', labelEn: 'Tagamoa Safe' },
  { id: 'خزينة فرع المعادي', labelAr: 'خزينة فرع المعادي', labelEn: 'Maadi Safe' },
  { id: 'خزينة فرع زغلول', labelAr: 'خزينة فرع زغلول', labelEn: 'Zaghloul Safe' },
  { id: 'خزينة فرع ممر المشاة', labelAr: 'خزينة فرع ممر المشاة', labelEn: 'Mamar Safe' },
];

const WALLETS = [
  { id: 'w1', labelAr: 'فودافون كاش - 01012344321', labelEn: 'Vodafone Cash - 01012344321' },
  { id: 'w2', labelAr: 'انستا باي - 01122223333', labelEn: 'InstaPay - 01122223333' },
  { id: 'w3', labelAr: 'أورنج كاش - 01233334444', labelEn: 'Orange Cash - 01233334444' },
];

const MONTH_FILTERS = [
  { id: 'all', labelAr: 'كل الأشهر', labelEn: 'All Months' },
  { id: '2026-09', labelAr: 'سبتمبر - 2026', labelEn: 'September - 2026' },
  { id: '2026-08', labelAr: 'أغسطس - 2026', labelEn: 'August - 2026' },
  { id: '2026-07', labelAr: 'يوليو - 2026', labelEn: 'July - 2026' },
  { id: '2026-06', labelAr: 'يونيو - 2026', labelEn: 'June - 2026' },
  { id: '2026-05', labelAr: 'مايو - 2026', labelEn: 'May - 2026' },
  { id: '2026-04', labelAr: 'أبريل - 2026', labelEn: 'April - 2026' },
];

const MONTH_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const MONTH_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const INITIAL_DISBURSALS: Disbursal[] = [];

const DEFAULT_COLS: Record<ColKey, boolean> = {
  selection: true,
  id: true,
  name: true,
  empId: true,
  type: true,
  safeName: true,
  amount: true,
  date: true,
};

function monthKeyFromDate(dateStr: string) {
  return dateStr.slice(0, 7);
}

function formatMonthLabel(key: string, isAr: boolean) {
  const [y, m] = key.split('-').map(Number);
  if (!y || !m) return key;
  return isAr ? `${MONTH_AR[m - 1]} - ${y}` : `${MONTH_EN[m - 1]} - ${y}`;
}

function buildMonthOptions(count = 12) {
  const now = new Date();
  const out: { id: string; labelAr: string; labelEn: string }[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const id = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    out.push({ id, labelAr: formatMonthLabel(id, true), labelEn: formatMonthLabel(id, false) });
  }
  return out;
}

function buildInstallments(amount: number, months: number, startMonth: string): InstallmentRow[] {
  if (months < 1) return [];
  const base = Math.floor(amount / months);
  const rem = amount - base * months;
  const [y0, m0] = startMonth.split('-').map(Number);
  const rows: InstallmentRow[] = [];
  for (let i = 0; i < months; i++) {
    const d = new Date(y0, m0 - 1 + i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    rows.push({ month: key, amount: base + (i === months - 1 ? rem : 0) });
  }
  return rows;
}

function typeLabel(type: DisbursalType, isAr: boolean) {
  if (type === 'salary') return isAr ? 'صرف راتب شهري' : 'Monthly Salary';
  if (type === 'advance') return isAr ? 'سلفة ( من الشهر الحالى )' : 'Advance (Current Month)';
  return isAr ? 'سلفة مرحلة مجدولة' : 'Carried Over Advance';
}

function typeLabelLong(type: DisbursalType, isAr: boolean) {
  if (type === 'salary') return isAr ? 'صرف راتب شهري' : 'Monthly Salary Disbursal';
  if (type === 'advance') return isAr ? 'سلفة مؤقتة (من الشهر الحالي)' : 'Advance (Current Month)';
  return isAr ? 'سلفة مرحلة مجدولة على أقساط' : 'Carried Over Advance (Installments)';
}

function StudioSelect({
  options,
  value,
  onChange,
  placeholder,
  isAr,
  triggerClassName,
}: {
  options: { id: string; label: string }[];
  value: string;
  onChange: (id: string) => void;
  placeholder: string;
  isAr: boolean;
  triggerClassName?: string;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        'w-full h-[36px] px-2.5 bg-slate-50 border border-gray-300 rounded-[5px] text-xs font-bold text-slate-800 outline-none focus:border-[#FF6900] focus:bg-white cursor-pointer',
        triggerClassName,
      )}
      dir={isAr ? 'rtl' : 'ltr'}
    >
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.id} value={o.id}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

function ColumnsModal({
  open,
  onClose,
  visible,
  onApply,
  lang,
}: {
  open: boolean;
  onClose: () => void;
  visible: Record<ColKey, boolean>;
  onApply: (v: Record<ColKey, boolean>) => void;
  lang: Lang;
}) {
  const isAr = lang === 'ar';
  const [draft, setDraft] = useState(visible);
  useEffect(() => {
    if (open) setDraft(visible);
  }, [open, visible]);
  if (!open) return null;

  const labels: { key: ColKey; ar: string; en: string }[] = [
    { key: 'selection', ar: 'مربع التحديد', en: 'Checkbox Select' },
    { key: 'id', ar: 'رقم الإذن', en: 'Order No.' },
    { key: 'name', ar: 'الموظف والكود', en: 'Employee & Code' },
    { key: 'empId', ar: 'كود الموظف', en: 'Employee ID' },
    { key: 'type', ar: 'نوع الصرف', en: 'Disbursal Type' },
    { key: 'safeName', ar: 'اسم الخزينة', en: 'Safe Name' },
    { key: 'amount', ar: 'المبلغ', en: 'Amount' },
    { key: 'date', ar: 'التاريخ', en: 'Date' },
  ];

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
      onClick={onClose}
      dir={isAr ? 'rtl' : 'ltr'}
    >
      <div
        className="bg-white rounded-[8px] w-full max-w-md border border-gray-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#FF6900] h-[45px] px-4 flex items-center justify-between text-white">
          <div>
            <h3 className="font-black text-sm">{isAr ? 'شاشة تخصيص الأعمدة' : 'Customize Columns'}</h3>
            <p className="text-[10px] text-white/80 font-bold">
              {isAr ? 'سجل أذونات صرف الرواتب والسلف' : 'Salary & Advances Disbursals Record'}
            </p>
          </div>
          <button type="button" onClick={onClose} className="w-6 h-6 rounded-[5px] bg-white/20 hover:bg-white/30 flex items-center justify-center">
            <X size={14} />
          </button>
        </div>
        <div className="p-4 space-y-2 max-h-[50vh] overflow-y-auto">
          {labels.map((c) => (
            <label key={c.key} className="flex items-center gap-2 py-1.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={!!draft[c.key]}
                onChange={() => setDraft((p) => ({ ...p, [c.key]: !p[c.key] }))}
                className="w-4 h-4 accent-[#FF6900] cursor-pointer"
              />
              <span className="text-xs font-bold text-slate-700">{isAr ? c.ar : c.en}</span>
            </label>
          ))}
        </div>
        <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between gap-2 bg-[#f3f4f6]">
          <button
            type="button"
            onClick={() => setDraft({ ...DEFAULT_COLS })}
            className="h-[32px] px-3 rounded-[5px] text-xs font-bold border border-gray-300 bg-white text-slate-700 hover:bg-gray-100"
          >
            {isAr ? 'إعادة' : 'Reset'}
          </button>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="h-[32px] px-3 rounded-[5px] text-xs font-bold border border-gray-300 bg-white text-slate-700">
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="button"
              onClick={() => {
                onApply(draft);
                onClose();
              }}
              className="h-[32px] px-3 rounded-[5px] text-xs font-black text-white bg-[#FF6900] hover:bg-[#e65c00]"
            >
              {isAr ? 'تطبيق' : 'Apply'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function mapPaymentTypeIds(types: any[]): { salary?: string; advance?: string } {
  const typeMap: { salary?: string; advance?: string } = {};
  for (const t of types) {
    const code = String(t.code || '').toUpperCase();
    const name = String(t.name || t.name_ar || '').toLowerCase();
    if (
      !typeMap.salary &&
      (code === 'PT-01' ||
        code.includes('SAL') ||
        name.includes('راتب') ||
        name.includes('مرتب') ||
        name.includes('salary'))
    ) {
      typeMap.salary = String(t.id);
    }
    if (
      !typeMap.advance &&
      (code === 'PT-02' ||
        code.includes('ADV') ||
        name.includes('سلف') ||
        name.includes('advance'))
    ) {
      typeMap.advance = String(t.id);
    }
  }
  if (!typeMap.salary) {
    const first = types.find((t) => String(t.code || '').toUpperCase() === 'PT-01') || types[0];
    if (first) typeMap.salary = String(first.id);
  }
  if (!typeMap.advance) {
    const second = types.find((t) => String(t.code || '').toUpperCase() === 'PT-02') || types[1] || types[0];
    if (second) typeMap.advance = String(second.id);
  }
  return typeMap;
}

export function DisbursalsTab({ lang }: { lang: Lang }) {
  const isAr = lang === 'ar';
  const auth = useOptionalAuth();
  const currentUserName = resolveDisplayUserName({
    isAr,
    fullName: auth?.user?.full_name,
    username: auth?.user?.username,
  });
  const curMonthKey = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
  const salaryMonthOptions = useMemo(() => buildMonthOptions(12), []);
  const deductStartOptions = useMemo(() => buildMonthOptions(18), []);

  const [rows, setRows] = useState<Disbursal[]>(INITIAL_DISBURSALS);
  const [staff, setStaff] = useState<StaffMember[]>(STAFF);
  const [paymentTypeIds, setPaymentTypeIds] = useState<{ salary?: string; advance?: string }>({});
  const [toast, setToast] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [monthFilter, setMonthFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [advOpen, setAdvOpen] = useState(false);
  const [colsOpen, setColsOpen] = useState(false);
  const [visible, setVisible] = useState<Record<ColKey, boolean>>(DEFAULT_COLS);
  const [selected, setSelected] = useState<string[]>([]);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<ColKey | 'name'>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [advId, setAdvId] = useState('');
  const [advName, setAdvName] = useState('');
  const [advEmpId, setAdvEmpId] = useState('');
  const [advType, setAdvType] = useState('all');
  const [advSafe, setAdvSafe] = useState('all');
  const [advAmount, setAdvAmount] = useState('');
  const [advDate, setAdvDate] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewing, setViewing] = useState<Disbursal | null>(null);
  const [viewExportOpen, setViewExportOpen] = useState(false);

  const [empId, setEmpId] = useState('');
  const [dtype, setDtype] = useState<DisbursalType>('salary');
  const [safeName, setSafeName] = useState('الخزينة الرئيسية');
  const [amount, setAmount] = useState<number | ''>('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [salaryMonth, setSalaryMonth] = useState(curMonthKey);
  const [walletTransfer, setWalletTransfer] = useState(false);
  const [walletId, setWalletId] = useState('');
  const [instMonths, setInstMonths] = useState(3);
  const [instStart, setInstStart] = useState(curMonthKey);
  const [installments, setInstallments] = useState<InstallmentRow[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (typeof localStorage === 'undefined' || !localStorage.getItem('access_token')) return;
      try {
        const [emps, payments, types] = await Promise.all([
          fetchEmployees({ compact: true }).catch(() => []),
          payrollPaymentsApi.list().catch(() => []),
          paymentTypesApi.list().catch(() => []),
        ]);
        if (cancelled) return;
        const mappedStaff: StaffMember[] = (emps as any[]).map((e) => ({
          id: String(e.id),
          code: String(e.employee_code || e.code || '').trim(),
          name: String(e.full_name || e.username || e.id),
          nameAr: String(e.full_name || e.username || e.id),
          role: String(e.job_title_name || e.role || ''),
          roleAr: String(e.job_title_name || e.role || ''),
          baseSalary: Number(e.basic_salary || e.salary || 0),
        }));
        if (mappedStaff.length) setStaff(mappedStaff);
        setPaymentTypeIds(mapPaymentTypeIds(types as any[]));
        setRows(
          (payments as any[]).map((p) => {
            const empUuid = String(p.employee_id || p.employee || '');
            const empCode = String(p.employee_code || '').trim();
            return {
              id: String(p.id),
              code: String(p.code || '').trim() || `DSB-${String(p.id).slice(0, 4).toUpperCase()}`,
              empId: empUuid,
              empCode: empCode || empUuid.slice(0, 8).toUpperCase(),
              type: String(p.payment_type_code || '').toLowerCase().includes('adv')
                ? 'advance'
                : 'salary',
              safeName: p.branch_name || 'الخزينة الرئيسية',
              amount: Number(p.amount) || 0,
              date: String(p.payment_date || '').slice(0, 10),
              notes: p.notes || '',
              salaryMonth:
                p.period_year && p.period_month
                  ? `${p.period_year}-${String(p.period_month).padStart(2, '0')}`
                  : undefined,
            };
          }),
        );
      } catch (err) {
        console.error(err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const selectedEmp = staff.find((s) => s.id === empId);

  const rebuildInstallments = (amt: number, months: number, start: string) => {
    setInstallments(buildInstallments(amt, months, start));
  };

  useEffect(() => {
    setPage(1);
  }, [search, monthFilter, rows.length, advId, advName, advEmpId, advType, advSafe, advAmount, advDate]);

  const filtered = useMemo(() => {
    let list = [...rows];
    if (monthFilter !== 'all') {
      list = list.filter((r) => monthKeyFromDate(r.date) === monthFilter);
    }
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter((r) => {
        const emp = staff.find((s) => s.id === r.empId);
        const name = emp ? (isAr ? emp.nameAr : emp.name) : r.empId;
        return (
          r.id.toLowerCase().includes(q) ||
          (r.code || '').toLowerCase().includes(q) ||
          r.empId.toLowerCase().includes(q) ||
          (r.empCode || '').toLowerCase().includes(q) ||
          (emp?.code || '').toLowerCase().includes(q) ||
          name.toLowerCase().includes(q) ||
          r.safeName.toLowerCase().includes(q) ||
          (r.notes || '').toLowerCase().includes(q) ||
          typeLabel(r.type, isAr).toLowerCase().includes(q)
        );
      });
    }
    if (advId) {
      list = list.filter(
        (r) =>
          r.id.toLowerCase().includes(advId.toLowerCase()) ||
          (r.code || '').toLowerCase().includes(advId.toLowerCase()),
      );
    }
    if (advEmpId) {
      list = list.filter(
        (r) =>
          r.empId.toLowerCase().includes(advEmpId.toLowerCase()) ||
          (r.empCode || '').toLowerCase().includes(advEmpId.toLowerCase()) ||
          (staff.find((s) => s.id === r.empId)?.code || '').toLowerCase().includes(advEmpId.toLowerCase()),
      );
    }
    if (advName) {
      list = list.filter((r) => {
        const emp = staff.find((s) => s.id === r.empId);
        const name = emp ? (isAr ? emp.nameAr : emp.name) : '';
        return name.toLowerCase().includes(advName.toLowerCase());
      });
    }
    if (advType !== 'all') list = list.filter((r) => r.type === advType);
    if (advSafe !== 'all') list = list.filter((r) => r.safeName === advSafe);
    if (advAmount) list = list.filter((r) => String(r.amount).includes(advAmount));
    if (advDate) list = list.filter((r) => r.date.includes(advDate));

    list.sort((a, b) => {
      let av: string | number = '';
      let bv: string | number = '';
      if (sortKey === 'name') {
        const ae = staff.find((s) => s.id === a.empId);
        const be = staff.find((s) => s.id === b.empId);
        av = ae ? (isAr ? ae.nameAr : ae.name) : a.empId;
        bv = be ? (isAr ? be.nameAr : be.name) : b.empId;
      } else if (sortKey === 'amount') {
        av = a.amount;
        bv = b.amount;
      } else if (sortKey === 'type') {
        av = a.type;
        bv = b.type;
      } else if (sortKey === 'safeName') {
        av = a.safeName;
        bv = b.safeName;
      } else if (sortKey === 'id') {
        av = a.code || a.id;
        bv = b.code || b.id;
      } else if (sortKey === 'empId') {
        av = a.empCode || staff.find((s) => s.id === a.empId)?.code || a.empId;
        bv = b.empCode || staff.find((s) => s.id === b.empId)?.code || b.empId;
      } else if (sortKey === 'date') {
        av = a.date;
        bv = b.date;
      } else {
        av = a.id;
        bv = b.id;
      }
      if (av < bv) return sortDir === 'asc' ? -1 : 1;
      if (av > bv) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
    return list;
  }, [
    rows,
    monthFilter,
    search,
    isAr,
    advId,
    advName,
    advEmpId,
    advType,
    advSafe,
    advAmount,
    advDate,
    sortKey,
    sortDir,
  ]);

  const totalAmount = filtered.reduce((s, r) => s + r.amount, 0);
  const pageCount = pageSize >= 99999 ? 1 : Math.ceil(filtered.length / pageSize) || 1;
  const safePage = Math.min(page, pageCount);
  const startIdx = pageSize >= 99999 ? 0 : (safePage - 1) * pageSize;
  const pageRows = pageSize >= 99999 ? filtered : filtered.slice(startIdx, startIdx + pageSize);

  const toggleSort = (key: ColKey | 'name') => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const sortIcon = (key: ColKey | 'name') => {
    if (sortKey !== key) return <ChevronDown size={12} className="opacity-40" />;
    return sortDir === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />;
  };

  const toggleSelect = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const resetFilters = () => {
    setAdvId('');
    setAdvName('');
    setAdvEmpId('');
    setAdvType('all');
    setAdvSafe('all');
    setAdvAmount('');
    setAdvDate('');
  };

  const openAdd = () => {
    setEditingId(null);
    setEmpId('');
    setAmount('');
    setDtype('salary');
    setSafeName('الخزينة الرئيسية');
    setSalaryMonth(curMonthKey);
    setInstStart(curMonthKey);
    setInstMonths(3);
    rebuildInstallments(0, 3, curMonthKey);
    setNotes('');
    setWalletTransfer(false);
    setWalletId('');
    setDate(new Date().toISOString().split('T')[0]);
    setModalOpen(true);
  };

  const openEdit = (row: Disbursal) => {
    setEditingId(row.id);
    setEmpId(row.empId);
    setAmount(row.amount);
    setDtype(row.type);
    setSafeName(row.safeName);
    setDate(row.date);
    setNotes(row.notes || '');
    setSalaryMonth(row.salaryMonth || curMonthKey);
    setWalletTransfer(!!row.walletId);
    setWalletId(row.walletId || '');
    const months = row.installments?.length || 3;
    setInstMonths(months);
    setInstStart(row.installments?.[0]?.month || curMonthKey);
    setInstallments(row.installments || buildInstallments(row.amount, months, row.installments?.[0]?.month || curMonthKey));
    setModalOpen(true);
    setMenuId(null);
  };

  const openView = (row: Disbursal) => {
    setViewing(row);
    setMenuId(null);
  };

  const onDelete = async (id: string) => {
    if (!(await confirmDelete(isAr ? 'هل أنت متأكد من حذف هذا الإذن؟' : 'Delete this disbursal?'))) {
      return;
    }
    const row = rows.find((r) => r.id === id);
    try {
      if (row?.type === 'advance_carried') {
        await advancesApi.remove(id);
      } else if (id && !id.startsWith('tmp-')) {
        await payrollPaymentsApi.remove(id);
      }
      setRows((prev) => prev.filter((r) => r.id !== id));
      setSelected((prev) => prev.filter((x) => x !== id));
      setMenuId(null);
      notify(isAr ? 'تم حذف إذن الصرف' : 'Disbursal deleted');
    } catch (err: any) {
      console.error(err);
      notify(isAr ? `فشل الحذف: ${err?.message || err}` : `Delete failed: ${err?.message || err}`);
    }
  };

  const onSave = async () => {
    if (saving) return;
    if (!empId) {
      alert(isAr ? 'يرجى اختيار الموظف' : 'Please select an employee');
      return;
    }
    if (!amount || Number(amount) <= 0) {
      alert(isAr ? 'يرجى إدخال المبلغ' : 'Please enter amount');
      return;
    }
    if (dtype === 'salary' && !salaryMonth) {
      alert(isAr ? 'يرجى اختيار شهر الراتب' : 'Please select salary month');
      return;
    }
    if (dtype === 'advance_carried') {
      const sum = installments.reduce((s, r) => s + (Number(r.amount) || 0), 0);
      if (sum !== Number(amount)) {
        alert(isAr ? 'مجموع الأقساط يجب أن يساوي المبلغ' : 'Installments must equal amount');
        return;
      }
    }
    if (walletTransfer && (dtype === 'salary' || dtype === 'advance') && !walletId) {
      alert(isAr ? 'يرجى اختيار المحفظة' : 'Please select wallet');
      return;
    }

    const emp = staff.find((s) => s.id === empId);
    const empCode = emp?.code || '';
    const payload: Disbursal = {
      id: editingId || `tmp-${Date.now()}`,
      code: editingId
        ? rows.find((r) => r.id === editingId)?.code || editingId
        : '…',
      empId,
      empCode,
      type: dtype,
      safeName,
      amount: Number(amount),
      date,
      notes,
      salaryMonth: dtype === 'salary' ? salaryMonth : undefined,
      walletId: walletTransfer ? walletId : undefined,
      installments: dtype === 'advance_carried' ? installments : undefined,
    };

    setSaving(true);
    try {
      if (editingId) {
        // Payroll payment rows are append-only in API — keep local edit for display only
        setRows((prev) => prev.map((r) => (r.id === editingId ? { ...payload, code: r.code, empCode: r.empCode || empCode } : r)));
        notify(isAr ? 'تم حفظ تعديلات إذن الصرف' : 'Disbursal updated');
      } else if (dtype === 'advance_carried') {
        const created = await advancesApi.create({
          employee_id: empId,
          amount: String(Number(amount)),
          advance_date: date,
          notes: notes || '',
          is_scheduled: true,
          installment_months: instMonths,
          start_year: Number((instStart || curMonthKey).split('-')[0]),
          start_month: Number((instStart || curMonthKey).split('-')[1]),
        });
        payload.id = String(created.id);
        payload.code = String(created.code || '').trim() || `ADV-${String(created.id).slice(0, 4).toUpperCase()}`;
        payload.empCode = String(created.employee_code || empCode).trim() || empCode;
        setRows((prev) => [payload, ...prev]);
        notify(isAr ? 'تم اعتماد وصرف الإذن بنجاح' : 'Disbursal approved & issued');
      } else {
        let typeIds = paymentTypeIds;
        let pt =
          dtype === 'advance' ? typeIds.advance || typeIds.salary : typeIds.salary;
        if (!pt) {
          const refreshed = await paymentTypesApi.list().catch(() => [] as any[]);
          typeIds = mapPaymentTypeIds(refreshed as any[]);
          setPaymentTypeIds(typeIds);
          pt = dtype === 'advance' ? typeIds.advance || typeIds.salary : typeIds.salary;
        }
        const [yy, mm] = String(salaryMonth || curMonthKey).split('-');
        const created = await payrollPaymentsApi.create({
          employee_id: empId,
          ...(pt ? { payment_type_id: pt } : {}),
          payment_type_code: dtype === 'advance' ? 'PT-02' : 'PT-01',
          kind: dtype === 'advance' ? 'advance' : 'salary',
          amount: String(Number(amount)),
          payment_date: date,
          period_year: dtype === 'salary' ? Number(yy) : undefined,
          period_month: dtype === 'salary' ? Number(mm) : undefined,
          notes: notes || '',
        });
        payload.id = String(created.id);
        payload.code = String(created.code || '').trim() || `DSB-${String(created.id).slice(0, 4).toUpperCase()}`;
        payload.empCode = String(created.employee_code || empCode).trim() || empCode;
        setRows((prev) => [payload, ...prev]);
        notify(isAr ? 'تم اعتماد وصرف الإذن بنجاح' : 'Disbursal approved & issued');
      }
      setModalOpen(false);
    } catch (err: any) {
      console.error(err);
      notify(isAr ? `تعذر الحفظ: ${err?.message || err}` : `Save failed: ${err?.message || err}`);
    } finally {
      setSaving(false);
    }
  };

  const exportViewCsv = (row: Disbursal) => {
    const emp = staff.find((s) => s.id === row.empId);
    const name = emp ? (isAr ? emp.nameAr : emp.name) : row.empId;
    const role = emp ? (isAr ? emp.roleAr : emp.role) : '';
    const lines = [
      [isAr ? 'نوع السجل' : 'Record Type', isAr ? 'إذن صرف رواتب وسلف' : 'Disbursal Voucher'],
      [isAr ? 'رقم الإذن' : 'Disbursal ID', row.code || row.id],
      [isAr ? 'كود الموظف' : 'Employee ID', row.empCode || row.empId],
      [isAr ? 'اسم الموظف' : 'Employee Name', name],
      [isAr ? 'الوظيفة' : 'Job Title', role],
      [isAr ? 'نوع الصرف' : 'Disbursal Type', typeLabelLong(row.type, isAr)],
      [isAr ? 'المبلغ المنصرف (ج.م)' : 'Amount (EGP)', String(row.amount)],
      [isAr ? 'الخزينة المنصرف منها' : 'Safe Name', row.safeName],
      [isAr ? 'تاريخ إذن الصرف' : 'Disbursal Date', row.date],
      [isAr ? 'البيان والملاحظات' : 'Notes', row.notes || ''],
    ]
      .map((r) => `"${r[0]}","${String(r[1]).replace(/"/g, '""')}"`)
      .join('\n');
    const blob = new Blob(['\uFEFF' + lines], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `disbursal_${row.id}_${(name || 'voucher').replace(/\s+/g, '_')}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const monthFilterLabel =
    MONTH_FILTERS.find((m) => m.id === monthFilter)?.[isAr ? 'labelAr' : 'labelEn'] ||
    (isAr ? 'كل الأشهر' : 'All Months');

  const actionsMenu = (row: Disbursal) => (
    <div className="relative inline-block text-center">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setMenuId(menuId === row.id ? null : row.id);
        }}
        className={cn(
          'w-[28px] h-[28px] rounded-[4px] flex items-center justify-center transition-all duration-150 cursor-pointer mx-auto',
          menuId === row.id
            ? 'border border-[#FF6900] text-[#FF6900] bg-orange-50/40 shadow-2xs'
            : 'border border-transparent hover:border-[#FF6900] text-slate-500 hover:text-[#FF6900] hover:bg-orange-50/20',
        )}
        title={isAr ? 'خيارات الإجراءات' : 'Actions'}
      >
        <MoreVertical size={15} />
      </button>
      {menuId === row.id && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={(e) => {
              e.stopPropagation();
              setMenuId(null);
            }}
          />
          <div className="absolute top-8 left-1 rtl:right-1 rtl:left-auto bg-white rounded-[8px] shadow-xl border border-gray-200 py-1 z-50 min-w-[130px] text-xs font-bold animate-in fade-in zoom-in-95 duration-100">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openView(row);
              }}
              className="w-full px-3 py-2 flex items-center gap-2 hover:bg-orange-50 text-slate-700 hover:text-[#FF6900] text-left rtl:text-right cursor-pointer"
            >
              <Eye size={13} className="text-[#FF6900]" />
              <span>{isAr ? 'عرض إذن الصرف' : 'View Disbursal'}</span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openEdit(row);
              }}
              className="w-full px-3 py-2 flex items-center gap-2 hover:bg-orange-50 text-slate-700 hover:text-[#FF6900] text-left rtl:text-right cursor-pointer"
            >
              <Edit2 size={13} className="text-[#FF6900]" />
              <span>{isAr ? 'تعديل الإذن' : 'Edit Disbursal'}</span>
            </button>
            <div className="h-px bg-gray-100 my-1" />
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(row.id);
              }}
              className="w-full px-3 py-2 flex items-center gap-2 hover:bg-red-50 text-red-600 text-left rtl:text-right cursor-pointer"
            >
              <Trash2 size={13} className="text-red-500" />
              <span>{isAr ? 'حذف الإذن' : 'Delete Disbursal'}</span>
            </button>
          </div>
        </>
      )}
    </div>
  );

  return (
    <div className={cn('space-y-4 animate-fadeIn font-sans', isAr ? 'rtl font-[Cairo]' : 'ltr')} dir={isAr ? 'rtl' : 'ltr'}>
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className="fixed top-5 left-1/2 -translate-x-1/2 z-[200] bg-emerald-600 text-white px-5 py-2.5 rounded-xl shadow-2xl flex items-center gap-2 font-bold text-xs"
          >
            <CheckCircle2 size={16} />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header — Studio exact */}
      <div className="bg-white shadow-sm border border-gray-300 rounded-[8px] h-[76px] pt-[9px] pb-[9px] px-[10px] my-0 -mx-[8px] mb-5 flex items-center justify-between">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="w-10 h-10 rounded-[10px] bg-orange-50 border border-orange-200 text-[#FF6900] flex items-center justify-center font-bold shrink-0">
            <Wallet size={22} className="text-[#FF6900]" />
          </div>
          <div className="overflow-hidden">
            <h3 className="text-sm sm:text-base font-black text-slate-800 flex items-center gap-1.5 truncate">
              {isAr ? 'أذونات صرف الرواتب والسلف' : 'Salary & Advances Disbursals'}
            </h3>
            <p className="text-[11px] font-medium text-slate-500 hidden sm:block truncate">
              {isAr
                ? 'إصدار ومتابعة أذونات صرف الرواتب، الدفعات المقدمة والسلف مع ربط الخزائن'
                : 'Issue and track salary disbursements, advances, and loans linked with safes'}
            </p>
          </div>
        </div>
        <div className="flex flex-col justify-center gap-1 shrink-0">
          <div
            className="w-[125px] sm:w-[145px] h-[26px] sm:h-[28px] px-2 text-[10px] sm:text-[11px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-[5px] flex items-center justify-between shadow-none"
            title={isAr ? 'إجمالي أذونات الصرف المسجلة' : 'Total Issued Disbursals'}
          >
            <span className="text-[10px] font-bold text-emerald-600">{isAr ? 'الإجمالي:' : 'Total:'}</span>
            <span className="font-mono font-black text-xs">
              {totalAmount.toLocaleString()}{' '}
              <span className="text-[9px] font-sans font-bold">{isAr ? 'ج.م' : 'EGP'}</span>
            </span>
          </div>
          <button
            type="button"
            onClick={openAdd}
            className="w-[70px] sm:w-[145px] h-[26px] sm:h-[28px] px-2 text-[10px] sm:text-[11px] font-black text-white bg-emerald-600 hover:bg-emerald-700 rounded-[5px] shadow-xs cursor-pointer flex items-center justify-center gap-1.5 transition-all outline-none active:scale-95"
            title={isAr ? 'إضافة إذن صرف جديد' : 'Add New Disbursal'}
          >
            <Plus size={13} className="shrink-0 stroke-[3]" />
            <span className="hidden sm:inline whitespace-nowrap">{isAr ? 'إضافة إذن صرف' : 'Add Disbursal'}</span>
          </button>
        </div>
      </div>

      {/* Table card */}
      <div className="bg-white rounded-[8px] shadow-sm border border-gray-300 overflow-hidden -mx-[8px] flex flex-col justify-between">
        {/* Desktop toolbar */}
        <div className="hidden sm:flex h-[50px] px-3 border-b border-gray-200 items-center justify-between gap-3 bg-white shrink-0">
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setColsOpen(true)}
              className="w-[32px] h-[32px] flex items-center justify-center text-orange-500 bg-slate-50 border border-gray-300 hover:border-orange-400 hover:bg-white rounded-[5px] shadow-none transition-all cursor-pointer shrink-0"
              title={isAr ? 'تخصيص الأعمدة' : 'Customize Columns'}
            >
              <Settings size={15} className="text-slate-700 hover:text-orange-500" />
            </button>
            <ExportDataButton
              hideText
              lang={lang}
              onToast={notify}
              onCopy={() => notify(isAr ? 'تم نسخ سجل أذونات الصرف' : 'Disbursals records copied!')}
              onPrint={() => notify(isAr ? 'تم فتح خيارات الطباعة لسجل أذونات الصرف' : 'Print options opened for disbursals!')}
              className="h-[32px] w-[32px] p-0 rounded-[5px] border-gray-300 hover:border-[#FF6900] bg-slate-50 hover:bg-white text-slate-700 flex items-center justify-center"
              buttonClassName="w-[32px] h-[32px] flex items-center justify-center border-0 p-0 shadow-none"
            />
            {selected.length > 0 && (
              <div className="flex items-center gap-1.5 px-2.5 h-[32px] bg-orange-50 border border-orange-200 rounded-[5px] text-xs font-bold text-orange-700 animate-in fade-in duration-200">
                <span>{isAr ? `محدد: ${selected.length}` : `Selected: ${selected.length}`}</span>
                <button
                  type="button"
                  onClick={() => {
                    setSelected([]);
                    setVisible((v) => ({ ...v, selection: false }));
                  }}
                  className="text-orange-500 hover:text-red-600 p-0.5 cursor-pointer"
                  title={isAr ? 'إلغاء التحديد' : 'Deselect'}
                >
                  <X size={13} className="stroke-[2.5]" />
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'table' ? 'cards' : 'table')}
              className="h-[32px] px-2.5 bg-slate-50 hover:bg-white border border-gray-300 hover:border-[#FF6900] text-slate-700 hover:text-[#FF6900] rounded-[5px] text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shrink-0 shadow-none"
              title={viewMode === 'table' ? (isAr ? 'التحويل لعرض البطاقات' : 'Switch to Cards') : isAr ? 'التحويل لعرض الجدول' : 'Switch to Table'}
            >
              {viewMode === 'table' ? (
                <>
                  <LayoutGrid size={14} className="text-[#FF6900]" />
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

          <div className="flex items-center gap-2">
            <div className="relative w-[190px]">
              <Search size={14} className="absolute left-2.5 rtl:right-2.5 rtl:left-auto top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="text"
                placeholder={isAr ? 'بحث في أذونات الصرف...' : 'Search disbursals...'}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-[32px] text-xs pl-8 pr-8 rtl:pr-8 rtl:pl-8 bg-white border border-gray-300 rounded-[5px] outline-none focus:border-[#FF6900] transition-colors font-bold text-slate-700"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2 rtl:left-2 rtl:right-auto top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                >
                  <X size={12} />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setAdvOpen(!advOpen)}
              className={cn(
                'w-[32px] h-[32px] flex items-center justify-center rounded-[5px] border transition-all cursor-pointer shrink-0 shadow-none',
                advOpen
                  ? 'bg-[#0a1945] text-white border-[#0a1945]'
                  : 'bg-slate-50 text-slate-700 border-gray-300 hover:border-[#FF6900] hover:text-[#FF6900] hover:bg-white',
              )}
              title={isAr ? 'بحث متقدم بالأعمدة' : 'Advanced Column Search'}
            >
              <Filter size={14} />
            </button>
            <select
              value={monthFilter}
              onChange={(e) => {
                setMonthFilter(e.target.value);
                setPage(1);
              }}
              className="w-[165px] shrink-0 h-[32px] rounded-[5px] text-xs font-bold bg-slate-50 hover:bg-white border border-gray-300 hover:border-[#FF6900] focus:border-[#FF6900] py-0 px-2.5 text-slate-700 shadow-none outline-none cursor-pointer"
              title={monthFilterLabel}
            >
              {MONTH_FILTERS.map((m) => (
                <option key={m.id} value={m.id}>
                  {isAr ? m.labelAr : m.labelEn}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Mobile toolbar */}
        <div className="sm:hidden flex flex-col gap-2 p-2.5 bg-white border-b border-gray-200">
          <div className="flex items-center gap-2 w-full">
            <ExportDataButton
              hideText
              lang={lang}
              onToast={notify}
              onCopy={() => notify(isAr ? 'تم نسخ سجل أذونات الصرف' : 'Disbursals records copied!')}
              onPrint={() => notify(isAr ? 'تم فتح خيارات الطباعة لسجل أذونات الصرف' : 'Print options opened for disbursals!')}
            />
            <div className="relative flex-1 min-w-0">
              <Search size={14} className="absolute left-2.5 rtl:right-2.5 rtl:left-auto top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="text"
                placeholder={isAr ? 'بحث في أذونات الصرف...' : 'Search disbursals...'}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-[32px] text-xs pl-8 pr-8 rtl:pr-8 rtl:pl-8 bg-white border border-gray-300 rounded-[5px] outline-none focus:border-[#FF6900] font-bold text-slate-700"
              />
            </div>
            <button
              type="button"
              onClick={() => setColsOpen(true)}
              className="w-[32px] h-[32px] flex items-center justify-center text-slate-700 bg-slate-50 border border-gray-300 hover:border-[#FF6900] rounded-[5px] shrink-0"
            >
              <Settings size={16} />
            </button>
          </div>
          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="w-full h-[32px] rounded-[5px] text-xs font-bold bg-slate-50 border border-gray-300 px-2.5 text-slate-700 outline-none"
          >
            {MONTH_FILTERS.map((m) => (
              <option key={m.id} value={m.id}>
                {isAr ? m.labelAr : m.labelEn}
              </option>
            ))}
          </select>
        </div>

        <ColumnsModal
          open={colsOpen}
          onClose={() => setColsOpen(false)}
          visible={visible}
          onApply={(v) => {
            setVisible(v);
            notify(isAr ? 'تم تطبيق تفضيلات أعمدة أذونات الصرف' : 'Disbursals table layout applied!');
          }}
          lang={lang}
        />

        {/* Table */}
        {viewMode === 'table' ? (
          <div className="hidden sm:block overflow-x-auto min-h-[350px]">
            <table className="w-full text-left rtl:text-right text-xs table-auto border-collapse">
              <thead className="bg-[#FF6900] text-white select-none">
                <tr className="h-[40px]">
                  <th className="w-[36px] min-w-[36px] max-w-[36px] text-center p-0 font-bold border-e border-orange-400/50" />
                  {visible.selection && (
                    <th className="w-[36px] min-w-[36px] max-w-[36px] text-center p-0 font-bold border-e border-orange-400/50">
                      <input
                        type="checkbox"
                        checked={pageRows.length > 0 && pageRows.every((r) => selected.includes(r.id))}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelected(Array.from(new Set([...selected, ...pageRows.map((r) => r.id)])));
                          } else {
                            setSelected(selected.filter((id) => !pageRows.some((r) => r.id === id)));
                          }
                        }}
                        className="w-3.5 h-3.5 rounded border-gray-300 accent-[#FF6900] cursor-pointer"
                      />
                    </th>
                  )}
                  {visible.id && (
                    <th
                      onClick={() => toggleSort('id')}
                      className="py-2.5 px-3 font-black border-e border-orange-400/50 whitespace-nowrap text-white text-center cursor-pointer hover:bg-orange-600"
                    >
                      <div className="flex items-center justify-center gap-1.5">
                        <span>{isAr ? 'رقم الإذن' : 'Order No.'}</span>
                        {sortIcon('id')}
                      </div>
                    </th>
                  )}
                  {visible.name && (
                    <th
                      onClick={() => toggleSort('name')}
                      className="py-2.5 px-3 font-black border-e border-orange-400/50 whitespace-nowrap text-white text-center cursor-pointer hover:bg-orange-600"
                    >
                      <div className="flex items-center justify-center gap-1.5">
                        <span>{isAr ? 'الموظف' : 'Employee'}</span>
                        {sortIcon('name')}
                      </div>
                    </th>
                  )}
                  {visible.empId && (
                    <th
                      onClick={() => toggleSort('empId')}
                      className="py-2.5 px-3 font-black border-e border-orange-400/50 whitespace-nowrap text-white text-center cursor-pointer hover:bg-orange-600"
                    >
                      <div className="flex items-center justify-center gap-1.5">
                        <span>{isAr ? 'كود الموظف' : 'Employee ID'}</span>
                        {sortIcon('empId')}
                      </div>
                    </th>
                  )}
                  {visible.type && (
                    <th
                      onClick={() => toggleSort('type')}
                      className="py-2.5 px-3 font-black border-e border-orange-400/50 whitespace-nowrap text-white text-center cursor-pointer hover:bg-orange-600"
                    >
                      <div className="flex items-center justify-center gap-1.5">
                        <span>{isAr ? 'نوع الصرف' : 'Disbursal Type'}</span>
                        {sortIcon('type')}
                      </div>
                    </th>
                  )}
                  {visible.safeName && (
                    <th
                      onClick={() => toggleSort('safeName')}
                      className="py-2.5 px-3 font-black border-e border-orange-400/50 whitespace-nowrap text-white text-center cursor-pointer hover:bg-orange-600"
                    >
                      <div className="flex items-center justify-center gap-1.5">
                        <span>{isAr ? 'اسم الخزينة' : 'Safe Name'}</span>
                        {sortIcon('safeName')}
                      </div>
                    </th>
                  )}
                  {visible.amount && (
                    <th
                      onClick={() => toggleSort('amount')}
                      className="py-2.5 px-3 font-black border-e border-orange-400/50 whitespace-nowrap text-white text-center cursor-pointer hover:bg-orange-600"
                    >
                      <div className="flex items-center justify-center gap-1.5">
                        <span>{isAr ? 'المبلغ (ج.م)' : 'Amount (EGP)'}</span>
                        {sortIcon('amount')}
                      </div>
                    </th>
                  )}
                  {visible.date && (
                    <th
                      onClick={() => toggleSort('date')}
                      className="py-2.5 px-3 font-black border-e border-orange-400/50 whitespace-nowrap text-white text-center cursor-pointer hover:bg-orange-600"
                    >
                      <div className="flex items-center justify-center gap-1.5">
                        <span>{isAr ? 'التاريخ' : 'Date'}</span>
                        {sortIcon('date')}
                      </div>
                    </th>
                  )}
                </tr>
                {advOpen && (
                  <tr className="bg-orange-50/95 border-b border-orange-200 text-slate-800">
                    <td className="w-[36px] p-0 text-center border-e border-gray-200">
                      <button type="button" onClick={resetFilters} className="w-full h-full flex items-center justify-center text-red-500 p-1 cursor-pointer" title={isAr ? 'إعادة ضبط ومسح فلاتر البحث' : 'Reset filters'}>
                        <X size={15} className="stroke-[2.5]" />
                      </button>
                    </td>
                    {visible.selection && <td className="border-e border-gray-200" />}
                    {visible.id && (
                      <td className="p-[1.5px] border-e border-gray-200">
                        <input value={advId} onChange={(e) => setAdvId(e.target.value)} placeholder={isAr ? 'بحث...' : 'Search...'} className="w-full h-[34px] px-2 text-xs font-bold rounded-[3px] bg-transparent outline-none focus:border-[#FF6900] focus:bg-white text-center border border-transparent" />
                      </td>
                    )}
                    {visible.name && (
                      <td className="p-[1.5px] border-e border-gray-200">
                        <input value={advName} onChange={(e) => setAdvName(e.target.value)} placeholder={isAr ? 'بحث...' : 'Search...'} className="w-full h-[34px] px-2 text-xs font-bold rounded-[3px] bg-transparent outline-none focus:border-[#FF6900] focus:bg-white text-center border border-transparent" />
                      </td>
                    )}
                    {visible.empId && (
                      <td className="p-[1.5px] border-e border-gray-200">
                        <input value={advEmpId} onChange={(e) => setAdvEmpId(e.target.value)} placeholder={isAr ? 'بحث...' : 'Search...'} className="w-full h-[34px] px-2 text-xs font-bold rounded-[3px] bg-transparent outline-none focus:border-[#FF6900] focus:bg-white text-center border border-transparent" />
                      </td>
                    )}
                    {visible.type && (
                      <td className="p-[1.5px] border-e border-gray-200">
                        <select value={advType} onChange={(e) => setAdvType(e.target.value)} className="w-full h-[34px] px-2 text-xs font-bold rounded-[3px] bg-transparent outline-none focus:bg-white cursor-pointer text-center border border-transparent">
                          <option value="all">{isAr ? 'الكل' : 'All'}</option>
                          <option value="salary">{isAr ? 'صرف راتب شهري' : 'Monthly Salary'}</option>
                          <option value="advance">{isAr ? 'سلفة ( من الشهر الحالى )' : 'Advance (Current Month)'}</option>
                          <option value="advance_carried">{isAr ? 'سلفة مرحلة مجدولة' : 'Carried Over Advance'}</option>
                        </select>
                      </td>
                    )}
                    {visible.safeName && (
                      <td className="p-[1.5px] border-e border-gray-200">
                        <select value={advSafe} onChange={(e) => setAdvSafe(e.target.value)} className="w-full h-[34px] px-2 text-xs font-bold rounded-[3px] bg-transparent outline-none focus:bg-white cursor-pointer text-center border border-transparent">
                          <option value="all">{isAr ? 'الكل' : 'All'}</option>
                          {SAFES.map((s) => (
                            <option key={s.id} value={s.id}>
                              {isAr ? s.labelAr : s.labelEn}
                            </option>
                          ))}
                        </select>
                      </td>
                    )}
                    {visible.amount && (
                      <td className="p-[1.5px] border-e border-gray-200">
                        <input value={advAmount} onChange={(e) => setAdvAmount(e.target.value)} placeholder={isAr ? 'بحث...' : 'Search...'} className="w-full h-[34px] px-2 text-xs font-bold rounded-[3px] bg-transparent outline-none focus:bg-white text-center border border-transparent" />
                      </td>
                    )}
                    {visible.date && (
                      <td className="p-[1.5px] border-e border-gray-200">
                        <input value={advDate} onChange={(e) => setAdvDate(e.target.value)} placeholder={isAr ? 'بحث...' : 'Search...'} className="w-full h-[34px] px-2 text-xs font-bold rounded-[3px] bg-transparent outline-none focus:bg-white text-center border border-transparent" />
                      </td>
                    )}
                  </tr>
                )}
              </thead>
              <tbody className="divide-y divide-gray-200 text-slate-700 font-sans">
                {pageRows.map((d) => {
                  const emp = staff.find((s) => s.id === d.empId);
                  const name = emp ? (isAr ? emp.nameAr : emp.name) : d.empId;
                  const isSel = selected.includes(d.id);
                  return (
                    <tr
                      key={d.id}
                      onClick={() => toggleSelect(d.id)}
                      className={cn(
                        'h-[40px] border-b transition-colors cursor-pointer select-none',
                        isSel ? 'bg-orange-100/70 hover:bg-orange-200/70 border-orange-200 font-medium' : 'bg-white hover:bg-slate-200/80 border-gray-200',
                      )}
                    >
                      <td className="w-[36px] text-center p-0.5 border-e border-gray-200 relative" onClick={(e) => e.stopPropagation()}>
                        {actionsMenu(d)}
                      </td>
                      {visible.selection && (
                        <td className="w-[36px] text-center p-0 border-e border-gray-200" onClick={(e) => e.stopPropagation()}>
                          <input type="checkbox" checked={isSel} onChange={() => toggleSelect(d.id)} className="w-3.5 h-3.5 accent-[#FF6900] cursor-pointer" />
                        </td>
                      )}
                      {visible.id && <td className="py-2 px-3 text-center font-mono font-bold text-slate-600 bg-slate-50/40 border-e border-gray-200 whitespace-nowrap">{d.code || d.id}</td>}
                      {visible.name && <td className="py-2 px-3 text-center font-bold text-slate-800 border-e border-gray-200">{name}</td>}
                      {visible.empId && <td className="py-2 px-3 text-center font-mono font-bold text-slate-600 border-e border-gray-200 whitespace-nowrap">{d.empCode || staff.find((s) => s.id === d.empId)?.code || d.empId}</td>}
                      {visible.type && <td className="py-2 px-3 text-center font-bold text-slate-700 border-e border-gray-200">{typeLabel(d.type, isAr)}</td>}
                      {visible.safeName && <td className="py-2 px-3 text-center font-bold text-slate-700 border-e border-gray-200">{d.safeName}</td>}
                      {visible.amount && (
                        <td className="py-2 px-3 text-center font-mono font-black text-rose-600 border-e border-gray-200">
                          {d.amount.toLocaleString()}{' '}
                          <span className="text-[10px] font-sans font-bold text-slate-400">{isAr ? 'ج.م' : 'EGP'}</span>
                        </td>
                      )}
                      {visible.date && <td className="py-2 px-3 text-center font-mono text-slate-600 border-e border-gray-200">{d.date}</td>}
                    </tr>
                  );
                })}
                {pageRows.length === 0 && (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-slate-400 font-bold bg-white">
                      {isAr ? 'لا توجد أذونات صرف مسجلة لهذا الشهر أو البحث' : 'No disbursals found for this month or query'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : null}

        {/* Cards (always on mobile; cards mode on desktop) */}
        <div className={cn('p-3 space-y-2.5', viewMode === 'cards' ? 'block' : 'sm:hidden block')}>
          {pageRows.map((d) => {
            const emp = staff.find((s) => s.id === d.empId);
            const name = emp ? (isAr ? emp.nameAr : emp.name) : d.empId;
            const isSel = selected.includes(d.id);
            return (
              <div
                key={d.id}
                className={cn(
                  'bg-white rounded-[8px] p-3 border border-gray-200 shadow-xs hover:border-[#FF6900] transition-colors relative',
                  isSel && 'border-[#FF6900] bg-orange-50/20',
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <input type="checkbox" checked={isSel} onChange={() => toggleSelect(d.id)} className="w-4 h-4 rounded-[4px] accent-[#FF6900] cursor-pointer shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-black text-slate-800 leading-tight">{name}</h4>
                      <span className="text-[10px] font-mono text-slate-500 font-bold">
                        {d.code || d.id} • {d.empCode || emp?.code || d.empId}
                      </span>
                    </div>
                  </div>
                  <div className="relative">{actionsMenu(d)}</div>
                </div>
                <div className="mt-2.5 pt-2 border-t border-gray-100 flex items-center justify-between text-xs">
                  <div className="flex flex-col">
                    <span className="text-slate-700 font-bold">{typeLabel(d.type, isAr)}</span>
                    <span className="text-[10px] text-slate-400 font-medium">
                      {d.safeName} • {d.date}
                    </span>
                  </div>
                  <span className="font-mono font-black text-xs text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-[4px]">
                    {d.amount.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                  </span>
                </div>
                {d.notes && <div className="mt-1.5 text-[10px] text-slate-500 bg-slate-50 p-1.5 rounded-[4px]">{d.notes}</div>}
              </div>
            );
          })}
          {pageRows.length === 0 && (
            <div className="py-8 text-center text-slate-400 font-bold bg-white rounded-[8px] border border-gray-200">
              {isAr ? 'لا توجد أذونات صرف مسجلة' : 'No disbursals registered'}
            </div>
          )}
        </div>

        {/* Pagination */}
        <div className="p-3 border-t border-gray-200 bg-white flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600 font-bold">
          <div className="flex items-center gap-1.5">
            <span>{isAr ? 'عرض' : 'Showing'}</span>
            {filtered.length === 0 ? (
              <span className="font-mono font-extrabold text-slate-800">0</span>
            ) : (
              <>
                <span className="font-mono font-extrabold text-slate-800">{startIdx + 1}</span>
                <span>-</span>
                <span className="font-mono font-extrabold text-slate-800">{Math.min(startIdx + pageSize, filtered.length)}</span>
                <span>{isAr ? 'من أصل' : 'of'}</span>
                <span className="font-mono font-extrabold text-orange-600">{filtered.length}</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safePage === 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="w-7 h-7 flex items-center justify-center rounded-[5px] border border-gray-300 hover:border-[#FF6900] disabled:opacity-40 disabled:pointer-events-none bg-white text-slate-700 hover:bg-orange-50 cursor-pointer"
            >
              {isAr ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
            </button>
            {Array.from({ length: Math.min(pageCount, 5) }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPage(p)}
                className={cn(
                  'w-7 h-7 rounded-[5px] font-mono font-bold text-xs flex items-center justify-center border transition-colors cursor-pointer',
                  p === safePage ? 'bg-[#0a1945] text-white border-[#0a1945]' : 'bg-white text-slate-700 border-gray-300 hover:border-[#FF6900]',
                )}
              >
                {p}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage === pageCount}
              onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
              className="w-7 h-7 flex items-center justify-center rounded-[5px] border border-gray-300 hover:border-[#FF6900] disabled:opacity-40 disabled:pointer-events-none bg-white text-slate-700 hover:bg-orange-50 cursor-pointer"
            >
              {isAr ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
            </button>
          </div>
          <div className="flex items-center gap-2">
            <span>{isAr ? 'عرض' : 'Show'}</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="h-[28px] px-2 bg-white border border-gray-300 rounded-[5px] text-xs font-bold text-slate-700 outline-none focus:border-[#FF6900] cursor-pointer"
            >
              {[5, 10, 15, 20, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
              <option value={99999}>{isAr ? 'الكل' : 'All'}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-[8px] shadow-2xl border border-gray-200 w-full max-w-[680px] h-[580px] max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-[#FF6900] h-[45px] px-4 rounded-t-[8px] flex items-center justify-between shrink-0 text-white select-none">
              <div className="flex items-center gap-2">
                <Wallet size={17} className="text-white shrink-0" />
                <h3 className="font-black text-sm text-white">
                  {editingId
                    ? isAr
                      ? 'تعديل إذن صرف'
                      : 'Edit Disbursal Order'
                    : isAr
                      ? 'إضافة إذن صرف جديد'
                      : 'Add New Disbursal Order'}
                </h3>
              </div>
              <button type="button" onClick={() => setModalOpen(false)} className="w-6 h-6 rounded-[5px] bg-white/20 hover:bg-white/30 text-white flex items-center justify-center cursor-pointer" title={isAr ? 'إغلاق' : 'Close'}>
                <X size={14} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSave();
              }}
              className="flex flex-col flex-1 overflow-hidden"
            >
              <div className="p-4 overflow-y-auto overflow-x-hidden flex-1 text-left rtl:text-right">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* Employee */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">{isAr ? 'اسم الموظف *' : 'Employee Name *'}</label>
                    <StudioSelect
                      isAr={isAr}
                      placeholder={isAr ? 'اختر اسم الموظف ...' : 'Select employee name...'}
                      value={empId}
                      onChange={(id) => {
                        setEmpId(id);
                        if (!editingId) {
                          setAmount('');
                          if (dtype === 'advance_carried') rebuildInstallments(0, instMonths, instStart);
                        }
                      }}
                      options={staff.map((s) => ({
                        id: s.id,
                        label: s.code
                          ? `${s.code} — ${isAr ? s.nameAr : s.name}`
                          : isAr
                            ? s.nameAr
                            : s.name,
                      }))}
                    />
                    {selectedEmp && (
                      <div className="mt-1.5 px-2.5 py-1 bg-orange-50/70 border border-orange-200/80 rounded-[5px] text-[11px] text-slate-700 flex items-center justify-between gap-2">
                        <span className="font-mono font-black text-slate-700 shrink-0">{selectedEmp.code || '—'}</span>
                        <span className="font-bold text-slate-800 truncate">{isAr ? selectedEmp.roleAr : selectedEmp.role}</span>
                        <span className="font-black text-[#FF6900] font-mono shrink-0">
                          {isAr ? 'الراتب: ' : 'Salary: '}
                          {selectedEmp.baseSalary.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Type + wallet */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-bold text-slate-700">{isAr ? 'نوع إذن الصرف *' : 'Disbursal Type *'}</label>
                      {(dtype === 'salary' || dtype === 'advance') && (
                        <label className="flex items-center gap-1.5 cursor-pointer text-[11px] font-bold text-orange-600 hover:text-orange-700 select-none">
                          <input
                            type="checkbox"
                            checked={walletTransfer}
                            onChange={(e) => {
                              setWalletTransfer(e.target.checked);
                              if (!e.target.checked) setWalletId('');
                            }}
                            className="accent-[#FF6900] w-3.5 h-3.5 rounded-[3px] cursor-pointer"
                          />
                          <span>{isAr ? 'تحويل من محفظه - انستا' : 'Transfer from Wallet - InstaPay'}</span>
                        </label>
                      )}
                    </div>
                    <StudioSelect
                      isAr={isAr}
                      placeholder={isAr ? 'اختر نوع الصرف' : 'Select Disbursal Type'}
                      value={dtype}
                      onChange={(id) => {
                        const t = id as DisbursalType;
                        setDtype(t);
                        if (t === 'advance_carried') {
                          setWalletTransfer(false);
                          setWalletId('');
                          if (installments.length === 0) rebuildInstallments(Number(amount) || 0, instMonths, instStart);
                        }
                      }}
                      options={[
                        { id: 'salary', label: isAr ? 'صرف راتب شهري' : 'Monthly Salary' },
                        { id: 'advance', label: isAr ? 'سلفة ( من الشهر الحالى )' : 'Advance (Current Month)' },
                        { id: 'advance_carried', label: isAr ? 'سلفة مرحلة مجدولة' : 'Carried Over Advance' },
                      ]}
                    />
                    {walletTransfer && (dtype === 'salary' || dtype === 'advance') && (
                      <div className="mt-2 space-y-1">
                        <label className="block text-xs font-black text-slate-800">{isAr ? 'المحفظة الإلكترونية' : 'E-Wallet'}</label>
                        <StudioSelect
                          isAr={isAr}
                          placeholder={isAr ? 'اختر المحفظة' : 'Select Wallet'}
                          value={walletId}
                          onChange={setWalletId}
                          options={WALLETS.map((w) => ({ id: w.id, label: isAr ? w.labelAr : w.labelEn }))}
                        />
                      </div>
                    )}
                  </div>

                  {/* Safe */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-bold text-slate-700">{isAr ? 'الخزينة المنصرف منها' : 'Paying Safe'}</label>
                      <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                        <Lock size={10} className="text-slate-400" />
                        {isAr ? 'خزينة المستخدم الحالي' : 'Current User Safe'}
                      </span>
                    </div>
                    <div className="w-full h-[36px] px-3 bg-slate-100 border border-gray-300 rounded-[5px] text-xs font-bold text-slate-700 flex items-center justify-between select-none cursor-not-allowed">
                      <div className="flex items-center gap-2">
                        <Landmark size={14} className="text-slate-500 shrink-0" />
                        <span className="font-bold text-slate-800">{isAr ? safeName || 'الخزينة الرئيسية' : 'Main Cash Safe'}</span>
                      </div>
                      <span className="text-[10px] font-bold text-slate-500 bg-white px-2 py-0.5 rounded border border-gray-200">
                        {currentUserName}
                      </span>
                    </div>
                  </div>

                  {/* Amount */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">{isAr ? 'المبلغ المنصرف (ج.م) *' : 'Disbursal Amount (EGP) *'}</label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={amount === '' || amount === null || amount === undefined ? '' : amount}
                      onChange={(e) => {
                        const v = e.target.value;
                        const n = v === '' ? '' : Number(v);
                        setAmount(n);
                        if (dtype === 'advance_carried') rebuildInstallments(Number(n) || 0, instMonths, instStart);
                      }}
                      className="w-full h-[36px] px-3 bg-slate-50 border border-gray-300 rounded-[5px] text-sm font-black font-mono text-emerald-600 outline-none focus:border-[#FF6900] focus:bg-white transition-colors"
                      placeholder={isAr ? 'أدخل المبلغ...' : 'Enter amount...'}
                    />
                  </div>

                  {/* Date */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">{isAr ? 'تاريخ إذن الصرف' : 'Disbursal Date'}</label>
                    <input
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full h-[36px] px-3 bg-slate-50 border border-gray-300 rounded-[5px] text-xs font-bold text-slate-800 outline-none focus:border-[#FF6900] focus:bg-white transition-colors font-mono"
                    />
                  </div>

                  {/* Advance: deduct month locked */}
                  {dtype === 'advance' && (
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-bold text-slate-700">{isAr ? 'تخصم من شهر' : 'Deduct from Month'}</label>
                        <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                          <Lock size={10} />
                          {isAr ? 'غير قابل للتغيير' : 'Non-editable'}
                        </span>
                      </div>
                      <div className="w-full h-[36px] px-3 bg-slate-100 border border-gray-300 rounded-[5px] text-xs font-bold text-slate-800 flex items-center justify-between select-none cursor-not-allowed">
                        <div className="flex items-center gap-2">
                          <Calendar size={13} className="text-[#FF6900] shrink-0" />
                          <span className="font-bold text-slate-800 font-mono">{formatMonthLabel(curMonthKey, isAr)}</span>
                        </div>
                        <span className="text-[10px] font-bold text-slate-500 bg-white px-2 py-0.5 rounded border border-gray-200">
                          {isAr ? 'الشهر الحالي' : 'Current Month'}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Salary month */}
                  {dtype === 'salary' && (
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">{isAr ? 'عن راتب شهر *' : 'For Salary Month *'}</label>
                      <StudioSelect
                        isAr={isAr}
                        placeholder={isAr ? 'اختر شهر الراتب' : 'Select Salary Month'}
                        value={salaryMonth}
                        onChange={setSalaryMonth}
                        options={salaryMonthOptions.map((m) => ({ id: m.id, label: isAr ? m.labelAr : m.labelEn }))}
                      />
                    </div>
                  )}

                  {/* Carried advance fields */}
                  {dtype === 'advance_carried' && (
                    <>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">{isAr ? 'عدد الأقساط ( شهور ) *' : 'Installment Months *'}</label>
                        <input
                          type="number"
                          min={1}
                          max={60}
                          required
                          value={instMonths || ''}
                          onChange={(e) => {
                            const n = parseInt(e.target.value, 10);
                            const months = Number.isNaN(n) ? 1 : Math.max(1, Math.min(60, n));
                            setInstMonths(months);
                            rebuildInstallments(Number(amount) || 0, months, instStart);
                          }}
                          className="w-full h-[36px] px-3 bg-slate-50 border border-gray-300 rounded-[5px] text-xs font-bold font-mono text-slate-800 outline-none focus:border-[#FF6900] focus:bg-white"
                          placeholder="3"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">{isAr ? 'شهر بداية الخصم *' : 'First Deduction Month *'}</label>
                        <StudioSelect
                          isAr={isAr}
                          placeholder={isAr ? 'اختر شهر بداية الخصم' : 'Select Deduction Start Month'}
                          value={instStart}
                          onChange={(id) => {
                            setInstStart(id);
                            rebuildInstallments(Number(amount) || 0, instMonths, id);
                          }}
                          options={deductStartOptions.map((m) => ({ id: m.id, label: isAr ? m.labelAr : m.labelEn }))}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">{isAr ? 'متوسط القسط الشهري' : 'Avg Monthly Deduction'}</label>
                        <div className="w-full h-[36px] px-3 bg-orange-50/60 border border-orange-200 rounded-[5px] text-xs font-black font-mono text-orange-700 flex items-center justify-between">
                          <span>{Math.round((Number(amount) || 0) / (instMonths || 1)).toLocaleString()}</span>
                          <span className="text-[10px] font-sans font-bold">{isAr ? 'ج.م / شهر' : 'EGP/mo'}</span>
                        </div>
                      </div>
                    </>
                  )}

                  {/* Notes */}
                  <div className="col-span-1 sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">{isAr ? 'البيان / ملاحظات الصرف' : 'Disbursal Statement / Notes'}</label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={isAr ? 'البيان والسبب...' : 'Statement / Notes...'}
                      className="w-full h-[36px] px-3 bg-slate-50 border border-gray-300 rounded-[5px] text-xs font-bold text-slate-800 outline-none focus:border-[#FF6900] focus:bg-white"
                    />
                  </div>

                  {/* Installment schedule */}
                  {dtype === 'advance_carried' && (
                    <div className="col-span-1 sm:col-span-2 space-y-2.5 pt-2.5 mt-1 border-t border-dashed border-orange-200">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                          <Calendar size={14} className="text-[#FF6900]" />
                          {isAr ? 'جدول توزيع أقساط السلفة المجدولة:' : 'Installments Distribution Schedule:'}
                        </span>
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              'text-[10.5px] font-bold px-2 py-0.5 rounded-[4px] border',
                              installments.reduce((s, r) => s + (Number(r.amount) || 0), 0) === Number(amount || 0)
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200',
                            )}
                          >
                            {isAr
                              ? `الموزع: ${installments.reduce((s, r) => s + (Number(r.amount) || 0), 0).toLocaleString()} من ${(Number(amount) || 0).toLocaleString()} ج.م`
                              : `Allocated: ${installments.reduce((s, r) => s + (Number(r.amount) || 0), 0)} of ${Number(amount) || 0} EGP`}
                          </span>
                          <button
                            type="button"
                            onClick={() => rebuildInstallments(Number(amount) || 0, instMonths, instStart)}
                            className="text-[10px] font-bold text-[#FF6900] hover:underline cursor-pointer flex items-center gap-1"
                            title={isAr ? 'إعادة توزيع متساوٍ على الشهور' : 'Equal split'}
                          >
                            <RotateCcw size={11} />
                            <span>{isAr ? 'توزيع متساوٍ' : 'Equal split'}</span>
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[220px] overflow-y-auto p-1 bg-slate-50/50 rounded-[5px] border border-gray-200">
                        {installments.map((row, idx) => (
                          <div key={row.month} className="p-2.5 bg-white border border-gray-200 hover:border-orange-300 rounded-[5px] space-y-1.5 shadow-2xs">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-extrabold text-slate-800 flex items-center gap-1">
                                <span className="w-4 h-4 rounded-full bg-orange-100 text-[#FF6900] text-[9px] font-black flex items-center justify-center">{idx + 1}</span>
                                <span>{isAr ? `القسط (${idx + 1})` : `Inst. ${idx + 1}`}</span>
                              </span>
                              <span className="text-[9.5px] font-bold text-orange-600 bg-orange-50 px-1.5 py-0.5 rounded">{formatMonthLabel(row.month, isAr)}</span>
                            </div>
                            <div className="grid grid-cols-2 gap-1.5">
                              <div>
                                <label className="block text-[9px] font-bold text-slate-400 mb-0.5 flex items-center gap-0.5">
                                  <Lock size={8} />
                                  <span>{isAr ? 'شهر الخصم (ثابت)' : 'Month (Locked)'}</span>
                                </label>
                                <div className="w-full h-[28px] px-1.5 bg-slate-100 border border-gray-200 rounded-[4px] text-[10px] font-bold text-slate-700 flex items-center select-none cursor-not-allowed">
                                  <span className="truncate">{formatMonthLabel(row.month, isAr)}</span>
                                </div>
                              </div>
                              <div>
                                <label className="block text-[9px] font-bold text-slate-400 mb-0.5">{isAr ? 'المبلغ (ج.م)' : 'Amount'}</label>
                                <input
                                  type="number"
                                  min={0}
                                  value={row.amount}
                                  onChange={(e) => {
                                    const next = [...installments];
                                    next[idx] = { ...next[idx], amount: Number(e.target.value) || 0 };
                                    setInstallments(next);
                                  }}
                                  className="w-full h-[28px] px-1.5 bg-slate-50 border border-gray-300 focus:bg-white rounded-[4px] text-[10.5px] font-black font-mono text-emerald-700 outline-none focus:border-[#FF6900]"
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-[#f3f4f6] h-[45px] px-4 border-t border-gray-200 flex items-center justify-between gap-3 shrink-0 rounded-b-[8px]">
                <button
                  type="submit"
                  disabled={saving}
                  className={cn(
                    'h-[34px] px-4 rounded-[5px] font-black text-xs text-white bg-[#FF6900] hover:bg-[#e65c00] flex items-center gap-1.5 shadow-sm transition-colors',
                    saving ? 'opacity-60 cursor-not-allowed pointer-events-none' : 'cursor-pointer',
                  )}
                >
                  <Save size={14} className="stroke-[3]" />
                  <span>
                    {saving
                      ? isAr
                        ? 'جاري الحفظ…'
                        : 'Saving…'
                      : editingId
                        ? isAr
                          ? 'حفظ التعديلات'
                          : 'Save Changes'
                        : isAr
                          ? 'اعتماد وصرف الإذن'
                          : 'Approve & Issue Disbursal'}
                  </span>
                </button>
                <button type="button" onClick={() => setModalOpen(false)} className="h-[34px] px-3.5 rounded-[5px] font-bold text-xs bg-white text-slate-700 border border-gray-300 hover:bg-gray-100 flex items-center gap-1.5 cursor-pointer">
                  {isAr ? <ChevronRight size={13} /> : <ChevronLeft size={13} />}
                  <span>{isAr ? 'إلغاء ورجوع' : 'Cancel & Back'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Modal */}
      {viewing && (() => {
        const emp = staff.find((s) => s.id === viewing.empId);
        const name = emp ? (isAr ? emp.nameAr : emp.name) : viewing.empId;
        const role = emp ? (isAr ? emp.roleAr : emp.role) : '';
        const salary = emp?.baseSalary || 0;
        return (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-[100] p-4">
            <div className="bg-white rounded-[8px] shadow-2xl border border-gray-200 w-full max-w-[680px] max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="bg-[#FF6900] h-[45px] px-4 rounded-t-[8px] flex items-center justify-between shrink-0 text-white select-none">
                <div className="flex items-center gap-2">
                  <Wallet size={17} className="text-white shrink-0" />
                  <h3 className="font-black text-sm text-white">{isAr ? 'عرض تفاصيل إذن الصرف' : 'View Disbursal Order Details'}</h3>
                </div>
                <div className="flex items-center shrink-0">
                  <div className="flex items-center gap-1.5">
                    <button type="button" onClick={() => window.print()} className="w-7 h-7 rounded-[5px] bg-white/35 hover:bg-white/50 text-white flex items-center justify-center cursor-pointer shadow-xs" title={isAr ? 'طباعة' : 'Print'}>
                      <Printer size={15} />
                    </button>
                    <button type="button" onClick={() => setViewExportOpen(true)} className="w-7 h-7 rounded-[5px] bg-white/35 hover:bg-white/50 text-white flex items-center justify-center cursor-pointer shadow-xs" title={isAr ? 'تصدير البيانات' : 'Export Data'}>
                      <Download size={15} />
                    </button>
                  </div>
                  <div className="w-[35px]" />
                  <button type="button" onClick={() => setViewing(null)} className="w-6 h-6 rounded-[5px] bg-white/20 hover:bg-white/30 text-white flex items-center justify-center cursor-pointer" title={isAr ? 'إغلاق' : 'Close'}>
                    <X size={14} />
                  </button>
                </div>
              </div>
              <div className="flex flex-col flex-1 overflow-hidden">
                <div className="p-4 overflow-y-auto overflow-x-hidden flex-1 text-left rtl:text-right">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">{isAr ? 'اسم الموظف' : 'Employee Name'}</label>
                      <div className="w-full min-h-[36px] px-3 py-1.5 bg-slate-50 border border-gray-300 rounded-[5px] text-xs font-bold text-slate-800 flex items-center select-none cursor-not-allowed">
                        <span>
                          {emp
                            ? `${emp.code || viewing.empCode || '—'} — ${name}`
                            : viewing.empCode || viewing.empId}
                        </span>
                      </div>
                      {emp && (
                        <div className="mt-1.5 px-2.5 py-1 bg-orange-50/70 border border-orange-200/80 rounded-[5px] text-[11px] text-slate-700 flex items-center justify-between">
                          <span className="font-bold text-slate-800 truncate">{role}</span>
                          <span className="font-black text-[#FF6900] font-mono shrink-0">
                            {isAr ? 'الراتب: ' : 'Salary: '}
                            {salary.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                          </span>
                        </div>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">{isAr ? 'نوع إذن الصرف' : 'Disbursal Type'}</label>
                      <div className="w-full h-[36px] px-3 bg-slate-50 border border-gray-300 rounded-[5px] text-xs font-bold text-slate-800 flex items-center select-none cursor-not-allowed">
                        <span>{typeLabelLong(viewing.type, isAr)}</span>
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-bold text-slate-700">{isAr ? 'الخزينة المنصرف منها' : 'Paying Safe'}</label>
                        <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                          <Lock size={10} />
                          {isAr ? 'خزينة الفرع' : 'Branch Safe'}
                        </span>
                      </div>
                      <div className="w-full h-[36px] px-3 bg-slate-100 border border-gray-300 rounded-[5px] text-xs font-bold text-slate-700 flex items-center justify-between select-none cursor-not-allowed">
                        <div className="flex items-center gap-2">
                          <Landmark size={14} className="text-slate-500 shrink-0" />
                          <span className="font-bold text-slate-800">{viewing.safeName || (isAr ? 'الخزينة الرئيسية' : 'Main Cash Safe')}</span>
                        </div>
                        <span className="text-[10px] font-bold text-slate-500 bg-white px-2 py-0.5 rounded border border-gray-200">{isAr ? 'معتمد' : 'Authorized'}</span>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">{isAr ? 'المبلغ المنصرف (ج.م)' : 'Disbursal Amount (EGP)'}</label>
                      <div className="w-full h-[36px] px-3 bg-slate-50 border border-gray-300 rounded-[5px] text-sm font-black font-mono text-emerald-600 flex items-center select-none cursor-not-allowed">
                        <span>
                          {viewing.amount.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                        </span>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">{isAr ? 'تاريخ إذن الصرف' : 'Disbursal Date'}</label>
                      <input type="date" disabled value={viewing.date} className="w-full h-[36px] px-3 bg-slate-50 border border-gray-300 rounded-[5px] text-xs font-bold font-mono text-slate-800 cursor-not-allowed select-none" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">{isAr ? 'رقم / كود إذن الصرف' : 'Disbursal Ref'}</label>
                      <input type="text" disabled value={viewing.code || viewing.id} className="w-full h-[36px] px-3 bg-slate-50 border border-gray-300 rounded-[5px] text-xs font-bold font-mono text-slate-600 cursor-not-allowed select-none" />
                    </div>
                    <div className="col-span-1 sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">{isAr ? 'البيان / ملاحظات الصرف' : 'Disbursal Statement / Notes'}</label>
                      <input
                        type="text"
                        disabled
                        value={viewing.notes || (isAr ? 'لا توجد ملاحظات مدونة' : 'No notes')}
                        className="w-full h-[36px] px-3 bg-slate-50 border border-gray-300 rounded-[5px] text-xs font-bold text-slate-800 cursor-not-allowed select-none"
                      />
                    </div>
                  </div>
                </div>
                <div className="bg-[#f3f4f6] h-[45px] px-4 border-t border-gray-200 flex items-center justify-end shrink-0 rounded-b-[8px]">
                  <button type="button" onClick={() => setViewing(null)} className="h-[34px] px-3.5 rounded-[5px] font-bold text-xs bg-white text-slate-700 border border-gray-300 hover:bg-gray-100 flex items-center gap-1.5 cursor-pointer">
                    {isAr ? <ChevronRight size={13} /> : <ChevronLeft size={13} />}
                    <span>{isAr ? 'إلغاء ورجوع' : 'Cancel & Back'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      <ExportShareModal
        isOpen={viewExportOpen && !!viewing}
        onClose={() => setViewExportOpen(false)}
        title={isAr ? 'إذن صرف' : 'Disbursal'}
        lang={isAr ? 'ar' : 'en'}
        recordCount={viewing ? 1 : 0}
        onExportCsv={() => { if (viewing) exportViewCsv(viewing); }}
        onExportExcel={() => { if (viewing) exportViewCsv(viewing); }}
      />
    </div>
  );
}
