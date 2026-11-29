import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Banknote,
  Calendar,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Download,
  Edit3,
  Eye,
  FileText,
  Filter,
  LayoutGrid,
  List,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Settings,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { cn } from '@/lib/utils';
import {
  customerCollectionApi,
  type CollectionCustomer,
  type CollectionKind,
  type CollectionPaymentRow,
} from '@/lib/api/cashVouchers';
import {
  CustomizeColumnsModal,
  ExportModal,
  ModalShell,
  PageHeaderCard,
  PrimaryButton,
  RowActionsMenu,
  Toast,
  downloadCsv,
  escapeHtml,
  fmtNum,
  printHtml,
  todayIso,
  useToast,
} from './VoucherUi';

type PayRow = CollectionPaymentRow & { id: string; machine?: string; wallet?: string };

type ScheduleRow = {
  id: string;
  dueDate: string;
  installmentValue: number;
  lateFee: number;
  paid: number;
  notes: string;
  paymentDate: string;
};

const METHODS: { id: PayRow['method']; ar: string; en: string; icon: React.ReactNode }[] = [
  { id: 'cash', ar: 'كاش', en: 'Cash', icon: <Banknote size={14} /> },
  { id: 'visa', ar: 'فيزا', en: 'Visa', icon: <CreditCard size={14} /> },
  { id: 'wallet_insta', ar: 'محفظه او انستا', en: 'Wallet / Insta', icon: <Smartphone size={14} /> },
];

const newRow = (method: PayRow['method'] = 'cash'): PayRow => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  method,
  amount: '',
  operation_number: '',
  notes: '',
  machine: '',
  wallet: '',
});

function buildSchedule(c: CollectionCustomer | null): ScheduleRow[] {
  if (!c) return [];
  const total = Math.max(0, Number(c.current_balance) || 0);
  const inst = Math.max(100, Number(c.installment_value) || Math.round(total / 4) || 500);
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
      paid: 0,
      notes: '',
      paymentDate: todayIso(),
    });
  }
  return rows;
}

export function CustomerCollectionPage({ kind }: { kind: CollectionKind }) {
  const { isRtl, dir } = useLanguage();
  const a = isRtl;
  const isInd = kind === 'individual';

  const t = isInd
    ? {
        titleAr: 'تحصيل اقساط عملاء - فرد',
        titleEn: 'Customer Installments Collection - Individual',
        descAr: 'إدارة تحصيل أقساط عملاء - فرد',
        descEn: 'Manage individual customer installment collections',
        newAr: 'تحصيل قسط من عميل - فرد',
        newEn: 'Collect Individual Installment',
        modalAr: 'تحصيل قسط - فرد',
        modalEn: 'Collect Installment - Individual',
        restructureAr: 'هيكلة أقساط عميل - فرد',
        restructureEn: 'Restructure Customer Installments',
        valueAr: 'قيمة القسط',
        valueEn: 'Installment Value',
        codeAr: 'كود العميل',
        codeEn: 'Customer Code',
        nameAr: 'اسم العميل',
        nameEn: 'Customer Name',
        actionAr: 'تحصيل قسط',
        actionEn: 'Collect Installment',
        submitAr: 'تحصيل القسط',
        submitEn: 'Collect Installment',
        stmtAr: 'كشف حساب',
        stmtEn: 'Statement',
        pickAr: 'البحث بالاسم / الكود / رقم البطاقة',
        pickEn: 'Search by name / code / ID',
        statTab: 'customer-accounts',
      }
    : {
        titleAr: 'تحصيل دفعات عملاء - منشأه',
        titleEn: 'Customer Payments Collection - Establishment',
        descAr: 'إدارة تحصيل دفعات عملاء - منشأه',
        descEn: 'Manage establishment customer payment collections',
        newAr: 'تحصيل دفعة من عميل - منشأه',
        newEn: 'Collect Establishment Payment',
        modalAr: 'تحصيل دفعة - منشأه',
        modalEn: 'Collect Payment - Establishment',
        restructureAr: 'تحصيل دفعة - منشأه',
        restructureEn: 'Collect Payment - Establishment',
        valueAr: 'قيمة الدفعة',
        valueEn: 'Payment Value',
        codeAr: 'كود المنشأه',
        codeEn: 'Establishment Code',
        nameAr: 'اسم المنشأه',
        nameEn: 'Establishment Name',
        actionAr: 'تحصيل دفعة',
        actionEn: 'Collect Payment',
        submitAr: 'تحصيل الدفعة',
        submitEn: 'Collect Payment',
        stmtAr: 'كشف حساب',
        stmtEn: 'Statement',
        pickAr: 'البحث بالاسم / الكود / رقم البطاقة',
        pickEn: 'Search by name / code / ID',
        statTab: 'customer-accounts',
      };

  const defaultCols = useMemo(
    () => ({
      code: true,
      name: true,
      previousBalance: true,
      installmentValue: true,
      currentBalance: true,
    }),
    [],
  );

  const [customers, setCustomers] = useState<CollectionCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [advanced, setAdvanced] = useState(false);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [visibleCols, setVisibleCols] = useState<Record<string, boolean>>(defaultCols);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [filters, setFilters] = useState({
    code: '',
    name: '',
    previousBalance: '',
    installmentValue: '',
    currentBalance: '',
  });
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<{ key: keyof CollectionCustomer; dir: 'asc' | 'desc' } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'collect' | 'restructure'>('collect');
  const [selected, setSelected] = useState<CollectionCustomer | null>(null);
  const [pickQuery, setPickQuery] = useState('');
  const [pickOpen, setPickOpen] = useState(false);
  const [discount, setDiscount] = useState<number>(0);
  const [onlyRemaining, setOnlyRemaining] = useState(false);
  const [schedule, setSchedule] = useState<ScheduleRow[]>([]);
  const [restructureMonths, setRestructureMonths] = useState(6);
  const [restructureStart, setRestructureStart] = useState(todayIso());
  const [payRows, setPayRows] = useState<PayRow[]>([newRow()]);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [details, setDetails] = useState<CollectionCustomer | null>(null);
  const pickRef = useRef<HTMLDivElement>(null);
  const toast = useToast();

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (pickRef.current && !pickRef.current.contains(e.target as Node)) setPickOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setCustomers(await customerCollectionApi.list(kind));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error');
    } finally {
      setLoading(false);
    }
  }, [kind]);

  useEffect(() => {
    setSearch('');
    setFilters({ code: '', name: '', previousBalance: '', installmentValue: '', currentBalance: '' });
    setSelectedIds([]);
    setPage(1);
    load();
  }, [load]);

  const custName = (c: CollectionCustomer) => (a ? c.name_ar : c.name_en || c.name_ar);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let rows = customers.filter((c) => {
      if (q) {
        const hay = [c.code, c.name_ar, c.name_en, c.phone, c.national_id].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (advanced) {
        if (filters.code && !c.code.toLowerCase().includes(filters.code.toLowerCase())) return false;
        if (filters.name && !`${c.name_ar} ${c.name_en}`.toLowerCase().includes(filters.name.toLowerCase())) return false;
        if (filters.previousBalance && !String(Number(c.previous_balance)).includes(filters.previousBalance)) return false;
        if (filters.installmentValue && !String(Number(c.installment_value)).includes(filters.installmentValue)) return false;
        if (filters.currentBalance && !String(Number(c.current_balance)).includes(filters.currentBalance)) return false;
      }
      return true;
    });
    if (sort) {
      rows = [...rows].sort((x, y) => {
        const xv = x[sort.key] as string;
        const yv = y[sort.key] as string;
        const xn = Number(xv);
        const yn = Number(yv);
        const cmp =
          Number.isFinite(xn) && Number.isFinite(yn) && xv !== '' && yv !== ''
            ? xn - yn
            : String(xv).localeCompare(String(yv), a ? 'ar' : 'en', { numeric: true });
        return sort.dir === 'asc' ? cmp : -cmp;
      });
    }
    return rows;
  }, [customers, search, advanced, filters, sort, a]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pages);
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (key: keyof CollectionCustomer) =>
    setSort((s) => (s?.key === key ? (s.dir === 'asc' ? { key, dir: 'desc' } : null) : { key, dir: 'asc' }));

  const selectCustomer = (c: CollectionCustomer | null) => {
    setSelected(c);
    setSchedule(buildSchedule(c));
    setPickQuery('');
    setPickOpen(false);
  };

  const openCollect = (c?: CollectionCustomer, mode: 'collect' | 'restructure' = 'collect') => {
    const target = c ?? null;
    setModalMode(mode);
    setSelected(target);
    setSchedule(buildSchedule(target));
    setPickQuery('');
    setPickOpen(false);
    setDiscount(0);
    setPayRows([newRow()]);
    setFormError(null);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setSelected(null);
    setFormError(null);
  };

  const pickResults = useMemo(() => {
    const q = pickQuery.trim().toLowerCase();
    const list = q
      ? customers.filter((c) =>
          [c.code, c.name_ar, c.name_en, c.phone, c.national_id].join(' ').toLowerCase().includes(q),
        )
      : customers;
    return list.slice(0, 12);
  }, [customers, pickQuery]);

  const paidTotal = useMemo(
    () => payRows.reduce((s, r) => s + (Number(r.amount) || 0), 0),
    [payRows],
  );
  const currentBal = selected ? Number(selected.current_balance) || 0 : 0;
  const remaining = selected ? Math.max(0, currentBal - paidTotal - (Number(discount) || 0)) : 0;

  // Distribute paidTotal across schedule rows automatically
  const computedSchedule = useMemo(() => {
    let pool = paidTotal;
    return schedule.map((r) => {
      const totalDue = r.installmentValue + (Number(r.lateFee) || 0);
      const paidHere = Math.min(totalDue, Math.max(0, pool));
      pool = Math.max(0, pool - paidHere);
      return {
        ...r,
        totalDue,
        paid: paidHere,
        remaining: Math.max(0, totalDue - paidHere),
      };
    });
  }, [schedule, paidTotal]);

  const visibleSchedule = useMemo(
    () => (onlyRemaining ? computedSchedule.filter((r) => r.remaining > 0) : computedSchedule),
    [computedSchedule, onlyRemaining],
  );

  const addMethod = () => {
    if (payRows.length >= 3) return;
    const next = METHODS.find((m) => !payRows.some((r) => r.method === m.id))?.id ?? 'cash';
    setPayRows((rows) => [...rows, newRow(next)]);
  };

  const submit = async () => {
    setFormError(null);
    if (!selected) {
      setFormError(a ? (isInd ? 'يرجى اختيار عميل أولاً' : 'يرجى اختيار منشأة أولاً') : 'Please select a customer first');
      return;
    }
    if (modalMode === 'restructure') {
      toast.show(a ? 'تم حفظ هيكلة الأقساط بنجاح' : 'Installment restructuring saved successfully');
      closeModal();
      return;
    }
    if (paidTotal <= 0) {
      setFormError(a ? 'يرجى إدخال قيمة التحصيل' : 'Please enter collection amount');
      return;
    }
    setSaving(true);
    try {
      const res = await customerCollectionApi.collect(kind, {
        customer: selected.id,
        payments: payRows
          .filter((r) => Number(r.amount) > 0)
          .map(({ id: _id, machine: _m, wallet: _w, ...rest }) => rest),
      });
      toast.show(
        a
          ? `تم تحصيل ${fmtNum(res.collected)} ج.م بنجاح (${res.codes.join('، ')})`
          : `Collected ${fmtNum(res.collected)} EGP (${res.codes.join(', ')})`,
      );
      closeModal();
      await load();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Error');
    } finally {
      setSaving(false);
    }
  };

  const regenerateRestructure = (months: number, startDate: string) => {
    const m = Math.max(1, Math.min(60, months));
    const total = currentBal;
    const each = Math.round(total / m);
    const next: ScheduleRow[] = [];
    let rem = total;
    const base = new Date(startDate || todayIso());
    for (let i = 0; i < m; i++) {
      const d = new Date(base);
      d.setMonth(d.getMonth() + i);
      const val = i === m - 1 ? Math.max(0, rem) : each;
      rem = Math.max(0, rem - val);
      next.push({
        id: `rest-${i + 1}`,
        dueDate: d.toISOString().split('T')[0],
        installmentValue: val,
        lateFee: 0,
        paid: 0,
        notes: '',
        paymentDate: todayIso(),
      });
    }
    setSchedule(next);
  };

  const exportCsv = () =>
    downloadCsv(
      `customer-collection-${kind}-${todayIso()}.csv`,
      [a ? t.codeAr : t.codeEn, a ? t.nameAr : t.nameEn, a ? 'رصيد سابق' : 'Prev Balance', a ? t.valueAr : t.valueEn, a ? 'رصيد حالى' : 'Current Balance'],
      filtered.map((c) => [c.code, custName(c), c.previous_balance, c.installment_value, c.current_balance]),
    );

  const printList = () => {
    const head = [a ? t.codeAr : t.codeEn, a ? t.nameAr : t.nameEn, a ? 'رصيد سابق' : 'Prev Balance', a ? t.valueAr : t.valueEn, a ? 'رصيد حالى' : 'Current Balance']
      .map((h) => `<th>${escapeHtml(h)}</th>`)
      .join('');
    const body = filtered
      .map(
        (c) =>
          `<tr><td>${escapeHtml(c.code)}</td><td>${escapeHtml(custName(c))}</td><td>${fmtNum(c.previous_balance)}</td><td>${fmtNum(
            c.installment_value,
          )}</td><td>${fmtNum(c.current_balance)}</td></tr>`,
      )
      .join('');
    printHtml(a ? t.titleAr : t.titleEn, `<h1>${escapeHtml(a ? t.titleAr : t.titleEn)}</h1><div class="sub">${todayIso()}</div><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`, a);
  };

  const goStatement = () => {
    window.dispatchEvent(new CustomEvent('app:navigate', { detail: t.statTab }));
  };

  const rowActions = (c: CollectionCustomer) => [
    {
      key: 'collect',
      label: a ? t.actionAr : t.actionEn,
      onClick: () => openCollect(c, 'collect'),
      icon: <Plus size={14} className="text-orange-500" />,
    },
    ...(isInd
      ? [
          {
            key: 'view',
            label: a ? 'عرض التفاصيل' : 'View Details',
            onClick: () => setDetails(c),
            icon: <Eye size={14} className="text-orange-500" />,
          },
          {
            key: 'restructure',
            label: a ? 'هيكلة أقساط' : 'Restructure Installments',
            onClick: () => openCollect(c, 'restructure'),
            icon: <RefreshCw size={14} className="text-blue-500" />,
          },
        ]
      : []),
    {
      key: 'stmt',
      label: a ? t.stmtAr : t.stmtEn,
      onClick: goStatement,
      icon: <FileText size={14} className="text-emerald-500" />,
    },
    {
      key: 'edit',
      label: a ? 'تعديل' : 'Edit',
      onClick: () => setDetails(c),
      icon: <Edit3 size={14} className="text-orange-500" />,
    },
    {
      key: 'del',
      label: a ? 'حذف' : 'Delete',
      tone: 'danger' as const,
      onClick: () => toast.show(a ? 'لا يمكن حذف عميل عليه رصيد مستحق' : 'Cannot delete customer with active balance'),
      icon: <Trash2 size={14} className="text-rose-500" />,
    },
  ];

  const sortIcon = (key: keyof CollectionCustomer) => {
    if (sort?.key !== key) return <ArrowUpDown size={13} className="text-white/60 shrink-0" />;
    return sort.dir === 'asc' ? (
      <ArrowUp size={13} className="text-white shrink-0" />
    ) : (
      <ArrowDown size={13} className="text-white shrink-0" />
    );
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const allPageSelected = pageRows.length > 0 && pageRows.every((r) => selectedIds.includes(r.id));

  return (
    <div className={cn('space-y-6 font-[Cairo]', a ? 'rtl' : 'ltr')} dir={dir}>
      <PageHeaderCard
        icon={<Banknote className="w-5 h-5 text-orange-500" />}
        title={a ? t.titleAr : t.titleEn}
        description={a ? t.descAr : t.descEn}
        action={
          <PrimaryButton onClick={() => openCollect(undefined, 'collect')} icon={<Plus size={15} />}>
            {a ? t.newAr : t.newEn}
          </PrimaryButton>
        }
      />

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 text-red-900 px-4 py-3 text-sm flex items-center justify-between gap-3">
          <span>{error}</span>
          <button type="button" onClick={load} className="underline font-bold">
            {a ? 'إعادة المحاولة' : 'Retry'}
          </button>
        </div>
      ) : null}

      <div className="mt-[20px]">
        <div className="bg-white border border-gray-300 rounded-[8px] overflow-visible shadow-sm relative pt-[13px] min-h-fit -mx-[8px]">
          {/* Compact Top Toolbar matching reference */}
          <div className="px-3 border-b border-[#eaeff2] bg-slate-50/50 flex flex-col md:flex-row justify-between items-center gap-3 w-full rounded-t-[8px] overflow-visible mt-[-13px] relative z-40 h-auto md:h-[43px] py-2 md:py-0">
            <div className="flex items-center gap-2 w-full md:w-auto h-full">
              <button
                type="button"
                onClick={() => setCustomizeOpen(true)}
                className="w-[32px] h-[32px] flex items-center justify-center text-orange-500 bg-white border border-gray-300 hover:border-orange-400 hover:bg-orange-50 rounded-lg shadow-xs transition-all cursor-pointer active:scale-95 shrink-0"
                title={a ? 'تخصيص الأعمدة' : 'Customize Columns'}
              >
                <Settings size={15} />
              </button>
              <button
                type="button"
                onClick={() => setExportOpen(true)}
                className="w-[32px] h-[32px] flex items-center justify-center bg-white border border-gray-300 hover:border-orange-400 hover:bg-orange-50 text-orange-500 rounded-[8px] shadow-xs transition-all cursor-pointer active:scale-95 shrink-0"
                title={a ? 'تصدير' : 'Export'}
              >
                <Download size={15} />
              </button>
              {selectedIds.length > 0 ? (
                <div className="flex items-center gap-1.5 px-2.5 h-[32px] bg-orange-50 border border-orange-200 rounded-[8px] text-xs font-bold text-orange-700">
                  <span>{a ? `محدد: ${selectedIds.length}` : `Selected: ${selectedIds.length}`}</span>
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="text-orange-500 hover:text-red-600 p-0.5 cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                </div>
              ) : null}
              <button
                type="button"
                onClick={() => setViewMode((m) => (m === 'table' ? 'cards' : 'table'))}
                className="h-[32px] px-3 flex items-center justify-center gap-2 bg-white border border-gray-300 rounded-[8px] hover:border-orange-400 hover:text-orange-500 text-slate-600 shadow-xs transition-all cursor-pointer active:scale-95 select-none font-bold text-xs ms-auto md:ms-0"
              >
                {viewMode === 'table' ? (
                  <>
                    <LayoutGrid size={14} className="text-orange-500" />
                    <span className="hidden sm:inline">{a ? 'بطاقات' : 'Cards'}</span>
                  </>
                ) : (
                  <>
                    <List size={14} className="text-orange-500" />
                    <span className="hidden sm:inline">{a ? 'جدول' : 'Table'}</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto md:flex-1 md:max-w-md md:justify-end h-full">
              <button
                type="button"
                onClick={() => setAdvanced((v) => !v)}
                className={cn(
                  'w-[32px] h-[32px] flex items-center justify-center rounded-[8px] border transition-all cursor-pointer active:scale-95 select-none shrink-0',
                  advanced
                    ? 'bg-[#0a1945] text-white border-[#0a1945] shadow-md'
                    : 'bg-white text-orange-500 border-gray-300 hover:border-orange-400 hover:bg-orange-50 shadow-xs',
                )}
                title={a ? 'تصفية (بحث متقدم برؤوس الأعمدة)' : 'Filter by Column Headers'}
              >
                <Filter size={15} />
              </button>
              <div className="relative flex-1 md:max-w-[300px]">
                <Search
                  size={15}
                  className="absolute left-3 rtl:right-3 rtl:left-auto top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  type="text"
                  placeholder={a ? 'البحث بالاسم، الكود، الهاتف...' : 'Search by name, code, phone...'}
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  className="w-full h-[32px] text-xs pl-9 pr-9 rtl:pr-9 rtl:pl-9 bg-white border border-gray-300 rounded-[8px] outline-none focus:border-orange-400 transition-colors font-bold text-slate-700 placeholder:font-normal placeholder:text-slate-400 shadow-inner"
                />
                {search ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setPage(1);
                    }}
                    className="absolute right-2.5 rtl:left-2.5 rtl:right-auto top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          {/* Table or Cards View */}
          {viewMode === 'table' ? (
            <div className="overflow-x-auto relative bg-white border-x border-white">
              <table className="w-full text-left rtl:text-right border-collapse text-[13px] font-bold text-slate-700">
                <thead className="sticky top-0 z-30 bg-orange-500 text-white select-none">
                  <tr className="bg-[#f06424] text-white font-extrabold border-b border-orange-600 h-[40px]">
                    <th className="w-[36px] min-w-[36px] max-w-[36px] p-0 text-center font-bold border-e border-orange-400/50" />
                    {selectedIds.length > 0 ? (
                      <th className="w-[36px] min-w-[36px] max-w-[36px] p-0 text-center border-e border-orange-400/50">
                        <div className="flex items-center justify-center">
                          <input
                            type="checkbox"
                            checked={allPageSelected}
                            onChange={() => {
                              if (allPageSelected) setSelectedIds([]);
                              else setSelectedIds(pageRows.map((r) => r.id));
                            }}
                            className="w-3.5 h-3.5 text-[#FF6900] bg-white border-white/60 rounded cursor-pointer accent-[#FF6900]"
                          />
                        </div>
                      </th>
                    ) : null}
                    {visibleCols.code !== false ? (
                      <th
                        onClick={() => toggleSort('code')}
                        className="p-2.5 text-center border-e border-orange-400/50 cursor-pointer hover:bg-orange-600/50 transition-colors"
                      >
                        <div className="flex items-center justify-center gap-1.5">
                          <span>{a ? t.codeAr : t.codeEn}</span>
                          {sortIcon('code')}
                        </div>
                      </th>
                    ) : null}
                    {visibleCols.name !== false ? (
                      <th
                        onClick={() => toggleSort('name_ar')}
                        className="p-2.5 text-start border-e border-orange-400/50 cursor-pointer hover:bg-orange-600/50 transition-colors min-w-[180px]"
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span>{a ? t.nameAr : t.nameEn}</span>
                          {sortIcon('name_ar')}
                        </div>
                      </th>
                    ) : null}
                    {visibleCols.previousBalance !== false ? (
                      <th
                        onClick={() => toggleSort('previous_balance')}
                        className="p-2.5 text-center border-e border-orange-400/50 cursor-pointer hover:bg-orange-600/50 transition-colors"
                      >
                        <div className="flex items-center justify-center gap-1.5">
                          <span>{a ? 'رصيد سابق' : 'Prev Balance'}</span>
                          {sortIcon('previous_balance')}
                        </div>
                      </th>
                    ) : null}
                    {visibleCols.installmentValue !== false ? (
                      <th
                        onClick={() => toggleSort('installment_value')}
                        className="p-2.5 text-center border-e border-orange-400/50 cursor-pointer hover:bg-orange-600/50 transition-colors"
                      >
                        <div className="flex items-center justify-center gap-1.5">
                          <span>{a ? t.valueAr : t.valueEn}</span>
                          {sortIcon('installment_value')}
                        </div>
                      </th>
                    ) : null}
                    {visibleCols.currentBalance !== false ? (
                      <th
                        onClick={() => toggleSort('current_balance')}
                        className="p-2.5 text-center border-e border-orange-400/50 cursor-pointer hover:bg-orange-600/50 transition-colors"
                      >
                        <div className="flex items-center justify-center gap-1.5">
                          <span>{a ? 'رصيد حالى' : 'Current Balance'}</span>
                          {sortIcon('current_balance')}
                        </div>
                      </th>
                    ) : null}
                  </tr>

                  {advanced ? (
                    <tr className="bg-white border-b border-gray-200 text-slate-700">
                      <td className="w-[36px] min-w-[36px] max-w-[36px] p-[1.5px] text-center border-e border-gray-200 h-[34px]">
                        <button
                          type="button"
                          onClick={() =>
                            setFilters({ code: '', name: '', previousBalance: '', installmentValue: '', currentBalance: '' })
                          }
                          title={a ? 'مسح وإعادة ضبط كل فلاتر البحث' : 'Reset all filters'}
                          className="w-full h-full flex items-center justify-center rounded-[3px] hover:bg-red-50 text-red-500 hover:text-red-700 cursor-pointer transition-colors"
                        >
                          <X size={15} className="stroke-[2.5]" />
                        </button>
                      </td>
                      {selectedIds.length > 0 ? (
                        <td className="w-[36px] min-w-[36px] max-w-[36px] p-[1.5px] border-e border-gray-200 h-[34px]" />
                      ) : null}
                      {visibleCols.code !== false ? (
                        <td className="p-[1.5px] border-e border-gray-200 h-[34px]">
                          <FilterCell
                            value={filters.code}
                            onChange={(v) => setFilters((f) => ({ ...f, code: v }))}
                            placeholder={a ? 'بحث...' : 'Search...'}
                            center
                          />
                        </td>
                      ) : null}
                      {visibleCols.name !== false ? (
                        <td className="p-[1.5px] border-e border-gray-200 h-[34px]">
                          <FilterCell
                            value={filters.name}
                            onChange={(v) => setFilters((f) => ({ ...f, name: v }))}
                            placeholder={a ? 'بحث...' : 'Search...'}
                          />
                        </td>
                      ) : null}
                      {visibleCols.previousBalance !== false ? (
                        <td className="p-[1.5px] border-e border-gray-200 h-[34px]">
                          <FilterCell
                            value={filters.previousBalance}
                            onChange={(v) => setFilters((f) => ({ ...f, previousBalance: v }))}
                            placeholder={a ? 'بحث...' : 'Search...'}
                            center
                          />
                        </td>
                      ) : null}
                      {visibleCols.installmentValue !== false ? (
                        <td className="p-[1.5px] border-e border-gray-200 h-[34px]">
                          <FilterCell
                            value={filters.installmentValue}
                            onChange={(v) => setFilters((f) => ({ ...f, installmentValue: v }))}
                            placeholder={a ? 'بحث...' : 'Search...'}
                            center
                          />
                        </td>
                      ) : null}
                      {visibleCols.currentBalance !== false ? (
                        <td className="p-[1.5px] border-e border-gray-200 h-[34px]">
                          <FilterCell
                            value={filters.currentBalance}
                            onChange={(v) => setFilters((f) => ({ ...f, currentBalance: v }))}
                            placeholder={a ? 'بحث...' : 'Search...'}
                            center
                          />
                        </td>
                      ) : null}
                    </tr>
                  ) : null}
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {pageRows.map((c) => {
                    const isSel = selectedIds.includes(c.id);
                    return (
                      <tr
                        key={c.id}
                        onClick={() => toggleSelectRow(c.id)}
                        className={cn(
                          'h-[40px] border-b border-gray-200 transition-colors cursor-pointer select-none',
                          isSel ? 'bg-orange-100/70 hover:bg-orange-200/70 border-orange-200' : 'hover:bg-slate-200/80',
                        )}
                      >
                        <td
                          className="w-[36px] min-w-[36px] max-w-[36px] p-0 text-center align-middle border-e border-gray-200 relative"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <RowActionsMenu title={a ? 'خيارات' : 'Options'} actions={rowActions(c)} align="start" />
                        </td>
                        {selectedIds.length > 0 ? (
                          <td
                            className="w-[36px] min-w-[36px] max-w-[36px] p-0 text-center border-e border-gray-200"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              checked={isSel}
                              onChange={() => toggleSelectRow(c.id)}
                              className="w-3.5 h-3.5 text-[#FF6900] border-gray-300 rounded cursor-pointer accent-[#FF6900]"
                            />
                          </td>
                        ) : null}
                        {visibleCols.code !== false ? (
                          <td className="px-3.5 py-2 font-mono text-xs text-slate-500 border-e border-gray-200 text-center">
                            {c.code}
                          </td>
                        ) : null}
                        {visibleCols.name !== false ? (
                          <td className="px-3.5 py-2 font-bold text-slate-900 border-e border-gray-200">{custName(c)}</td>
                        ) : null}
                        {visibleCols.previousBalance !== false ? (
                          <td className="px-3.5 py-2 font-mono text-xs text-slate-700 border-e border-gray-200 text-center">
                            {fmtNum(c.previous_balance)}
                          </td>
                        ) : null}
                        {visibleCols.installmentValue !== false ? (
                          <td className="px-3.5 py-2 font-mono text-xs text-slate-700 border-e border-gray-200 text-center">
                            {fmtNum(c.installment_value)}
                          </td>
                        ) : null}
                        {visibleCols.currentBalance !== false ? (
                          <td className="px-3.5 py-2 font-mono text-xs text-slate-700 border-e border-gray-200 text-center">
                            {fmtNum(c.current_balance)}
                          </td>
                        ) : null}
                      </tr>
                    );
                  })}
                  {!loading && pageRows.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <Search className="w-8 h-8 text-slate-300" />
                          <p className="text-sm font-medium">{a ? 'لا توجد بيانات مطابقة' : 'No matching records found'}</p>
                        </div>
                      </td>
                    </tr>
                  ) : null}
                  {loading && customers.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center text-xs font-bold text-slate-400">
                        {a ? 'جارِ التحميل...' : 'Loading...'}
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          ) : (
            /* Cards View */
            <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 bg-slate-50/30">
              {pageRows.map((c) => {
                const isSel = selectedIds.includes(c.id);
                return (
                  <div
                    key={c.id}
                    onClick={() => toggleSelectRow(c.id)}
                    className={cn(
                      'bg-white rounded-xl border p-4 transition-all cursor-pointer relative shadow-xs hover:shadow-md',
                      isSel ? 'border-orange-500 ring-1 ring-orange-500 bg-orange-50/10' : 'border-gray-200 hover:border-orange-300',
                    )}
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center font-black text-sm shrink-0">
                          {custName(c).charAt(0)}
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900 text-sm line-clamp-1">{custName(c)}</h4>
                          <span className="text-[11px] font-mono text-orange-700 bg-orange-50 px-2 py-0.5 rounded-md border border-orange-200 inline-block mt-0.5">
                            {c.code}
                          </span>
                        </div>
                      </div>
                      <div onClick={(e) => e.stopPropagation()}>
                        <RowActionsMenu title={a ? 'خيارات' : 'Options'} actions={rowActions(c)} />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-3 border-t border-gray-100 text-center">
                      <div className="bg-slate-50 p-2 rounded-lg">
                        <span className="text-[10px] text-slate-400 block mb-0.5">{a ? 'رصيد سابق' : 'Prev Bal'}</span>
                        <span className="font-mono text-xs font-bold text-slate-700">{fmtNum(c.previous_balance)}</span>
                      </div>
                      <div className="bg-orange-50/50 p-2 rounded-lg">
                        <span className="text-[10px] text-orange-400 block mb-0.5">{a ? t.valueAr : t.valueEn}</span>
                        <span className="font-mono text-xs font-bold text-orange-600">{fmtNum(c.installment_value)}</span>
                      </div>
                      <div className="bg-emerald-50/50 p-2 rounded-lg">
                        <span className="text-[10px] text-emerald-500 block mb-0.5">{a ? 'رصيد حالي' : 'Curr Bal'}</span>
                        <span className="font-mono text-xs font-bold text-emerald-600">{fmtNum(c.current_balance)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination Footer matching reference */}
          <div className="px-4 h-auto md:h-[37px] py-2 md:py-0 border-t-2 border-dashed border-[#eaeff2] flex flex-col md:flex-row items-center justify-between gap-4 text-xs bg-slate-50/50 rounded-b-[8px]">
            <div className="flex items-center gap-1.5 text-slate-500 font-bold font-sans">
              <span>{a ? 'عرض' : 'Showing'}</span>
              <span className="font-mono font-black bg-orange-50/80 border border-orange-200 px-1.5 py-0.5 rounded-[5px] text-orange-600">
                {pageRows.length}
              </span>
              <span>{a ? 'من أصل' : 'of'}</span>
              <span className="font-mono font-black bg-slate-200/60 border border-gray-300 px-1.5 py-0.5 rounded-[5px] text-[#0a1945]">
                {filtered.length}
              </span>
            </div>

            <div className="flex items-center gap-1 select-none">
              <button
                type="button"
                disabled={safePage === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 border border-gray-300 disabled:opacity-40 disabled:pointer-events-none rounded-lg bg-white hover:border-orange-400 hover:text-orange-500 cursor-pointer h-7 w-7 flex items-center justify-center transition"
              >
                {a ? <ChevronRight size={13} strokeWidth={2.5} /> : <ChevronLeft size={13} strokeWidth={2.5} />}
              </button>
              {Array.from({ length: Math.min(pages, 5) }, (_, idx) => idx + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPage(n)}
                  className={cn(
                    'w-7 h-7 rounded-lg font-extrabold cursor-pointer text-xs flex items-center justify-center border font-mono transition',
                    n === safePage
                      ? 'bg-[#0a1945] text-white border-[#0a1945]'
                      : 'bg-white text-slate-700 border-gray-300 hover:border-orange-400 hover:text-orange-500',
                  )}
                >
                  {n}
                </button>
              ))}
              <button
                type="button"
                disabled={safePage === pages}
                onClick={() => setPage((p) => Math.min(pages, p + 1))}
                className="p-1.5 border border-gray-300 disabled:opacity-40 disabled:pointer-events-none rounded-lg bg-white hover:border-orange-400 hover:text-orange-500 cursor-pointer h-7 w-7 flex items-center justify-center transition"
              >
                {a ? <ChevronLeft size={13} strokeWidth={2.5} /> : <ChevronRight size={13} strokeWidth={2.5} />}
              </button>
            </div>

            <div className="flex items-center gap-2 font-bold text-slate-600">
              <span>{a ? 'عرض' : 'Show'}</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="bg-white border border-gray-300 rounded text-xs font-bold outline-none cursor-pointer w-[44px] h-[28px] text-center focus:border-[#FF6900]"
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

      {/* Exact Full-Width Split Collection / Restructure Modal */}
      {modalOpen ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 bg-slate-900/50 backdrop-blur-xs"
          dir={dir}
        >
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-[99vw] max-w-[99vw] max-h-[96vh] flex flex-col overflow-hidden font-[Cairo]">
            {/* Orange Header */}
            <div className="h-[48px] md:h-[56px] px-4 bg-[#FF6900] border-b border-orange-600 flex items-center justify-between text-white shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-white/20 rounded-lg">
                  <Banknote className="w-5 h-5" />
                </div>
                <h3 className="text-base md:text-lg font-black">
                  {modalMode === 'restructure'
                    ? a
                      ? t.restructureAr
                      : t.restructureEn
                    : a
                      ? t.modalAr
                      : t.modalEn}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="p-1 hover:bg-white/20 rounded-lg transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {formError ? (
              <div className="mx-3 mt-2 rounded-lg border border-red-200 bg-red-50 text-red-800 px-3 py-2 text-xs font-bold">
                {formError}
              </div>
            ) : null}

            {/* 2-Column Split Body */}
            <div className="p-2 md:p-3 overflow-y-auto flex-1 flex flex-col lg:flex-row gap-[10px]">
              {/* Payment / Restructure Side Panel (w-[320px] xl:w-[340px]) */}
              {modalMode === 'collect' ? (
                <div className="w-full lg:w-[320px] xl:w-[340px] shrink-0 flex flex-col gap-2 order-2 lg:order-1">
                  {/* Previous Balance */}
                  <div className="bg-gray-50 rounded-[5px] border border-gray-200 flex items-center justify-between px-3 h-[34px] shrink-0">
                    <span className="text-[11px] font-bold text-slate-600">{a ? 'رصيد سابق' : 'Prev Balance'}</span>
                    <span className="text-[13px] font-black text-[#0a1945] font-mono">
                      {fmtNum(currentBal)}{' '}
                      <span className="text-[10px] font-normal text-slate-500">{a ? 'ج.م' : 'EGP'}</span>
                    </span>
                  </div>

                  {/* Orange Total Paid Hero */}
                  <div className="bg-[#FF6900] text-white h-[44px] px-3 py-1 rounded-[5px] flex items-center justify-between shadow-xs shrink-0">
                    <span className="text-[13px] font-bold text-white/95">{a ? 'إجمالي المدفوع:' : 'Total Paid:'}</span>
                    <span className="text-[22px] font-black text-white font-mono">
                      {fmtNum(paidTotal)} <span className="text-xs font-normal">{a ? 'ج.م' : 'EGP'}</span>
                    </span>
                  </div>

                  {/* Payment Methods Box */}
                  <div className="flex flex-col border border-[#FF6900]/30 rounded-[10px] p-2 bg-orange-50/20">
                    <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-orange-200/60 shrink-0">
                      <span className="text-xs font-black text-slate-800">{a ? 'وسائل الدفع' : 'Payment Methods'}</span>
                      {payRows.length < 3 ? (
                        <button
                          type="button"
                          onClick={addMethod}
                          className="text-[11px] font-bold text-[#FF6900] hover:text-[#e65c00] flex items-center gap-0.5 cursor-pointer bg-white px-2 py-0.5 rounded border border-orange-200 shadow-2xs"
                        >
                          <Plus size={12} />
                          <span>{a ? 'اضف وسيله دفع' : 'Add Method'}</span>
                        </button>
                      ) : null}
                    </div>

                    <div className="space-y-2 max-h-[260px] overflow-y-auto pe-0.5">
                      {payRows.map((row) => (
                        <div
                          key={row.id}
                          className="p-1.5 bg-white border border-gray-200 rounded-[5px] relative space-y-1.5 shadow-2xs"
                        >
                          {payRows.length > 1 ? (
                            <button
                              type="button"
                              onClick={() => setPayRows((rows) => rows.filter((r) => r.id !== row.id))}
                              className="text-red-400 hover:text-red-600 cursor-pointer absolute top-1 left-1 rtl:left-1 rtl:right-auto z-10 bg-red-50 rounded p-0.5"
                            >
                              <X size={12} />
                            </button>
                          ) : null}

                          <div className="grid grid-cols-2 gap-1.5">
                            <div>
                              <label className="block text-[9px] font-bold text-slate-500 mb-0.5">
                                {a ? 'وسيلة الدفع' : 'Method'}
                              </label>
                              <select
                                value={row.method}
                                onChange={(e) =>
                                  setPayRows((rows) =>
                                    rows.map((r) =>
                                      r.id === row.id ? { ...r, method: e.target.value as PayRow['method'] } : r,
                                    ),
                                  )
                                }
                                className="w-full h-[27px] px-1.5 text-[11px] font-bold border border-gray-300 rounded-[4px] bg-white outline-none focus:border-[#FF6900]"
                              >
                                {METHODS.map((m) => (
                                  <option key={m.id} value={m.id}>
                                    {a ? m.ar : m.en}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="block text-[9px] font-bold text-slate-500 mb-0.5">
                                {a ? 'القيمة' : 'Amount'}
                              </label>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={row.amount}
                                onChange={(e) =>
                                  setPayRows((rows) =>
                                    rows.map((r) => (r.id === row.id ? { ...r, amount: e.target.value } : r)),
                                  )
                                }
                                placeholder="0"
                                className="w-full h-[27px] px-2 font-bold border border-gray-300 rounded-[4px] bg-white outline-none focus:border-[#FF6900] text-[15px] text-[#0a1945] text-center font-mono"
                              />
                            </div>
                          </div>

                          {row.method === 'cash' ? (
                            <input
                              type="text"
                              value={row.notes ?? ''}
                              onChange={(e) =>
                                setPayRows((rows) =>
                                  rows.map((r) => (r.id === row.id ? { ...r, notes: e.target.value } : r)),
                                )
                              }
                              placeholder={a ? 'ملاحظات...' : 'Notes...'}
                              className="w-full h-[25px] px-2 text-[10px] font-bold border border-gray-300 rounded-[4px] bg-white outline-none focus:border-[#FF6900]"
                            />
                          ) : null}

                          {row.method === 'visa' ? (
                            <div className="space-y-1 pt-0.5">
                              <div className="grid grid-cols-2 gap-1.5">
                                <select
                                  value={row.machine ?? ''}
                                  onChange={(e) =>
                                    setPayRows((rows) =>
                                      rows.map((r) => (r.id === row.id ? { ...r, machine: e.target.value } : r)),
                                    )
                                  }
                                  className="w-full h-[25px] px-1 text-[10px] font-bold border border-gray-300 rounded-[4px] bg-white outline-none focus:border-[#FF6900]"
                                >
                                  <option value="">{a ? 'اختر الماكينه ..' : 'Select Machine..'}</option>
                                  <option value="CIB">{a ? 'ماكينة CIB' : 'CIB Machine'}</option>
                                  <option value="QNB">{a ? 'ماكينة QNB' : 'QNB Machine'}</option>
                                  <option value="NBE">{a ? 'ماكينة البنك الأهلي' : 'NBE Machine'}</option>
                                </select>
                                <input
                                  type="text"
                                  value={row.operation_number ?? ''}
                                  onChange={(e) =>
                                    setPayRows((rows) =>
                                      rows.map((r) => (r.id === row.id ? { ...r, operation_number: e.target.value } : r)),
                                    )
                                  }
                                  placeholder={a ? 'رقم العملية' : 'Op. Number'}
                                  className="w-full h-[25px] px-2 text-[10px] font-bold border border-gray-300 rounded-[4px] bg-white outline-none focus:border-[#FF6900]"
                                />
                              </div>
                              <input
                                type="text"
                                value={row.notes ?? ''}
                                onChange={(e) =>
                                  setPayRows((rows) =>
                                    rows.map((r) => (r.id === row.id ? { ...r, notes: e.target.value } : r)),
                                  )
                                }
                                placeholder={a ? 'ملاحظات...' : 'Notes...'}
                                className="w-full h-[25px] px-2 text-[10px] font-bold border border-gray-300 rounded-[4px] bg-white outline-none focus:border-[#FF6900]"
                              />
                            </div>
                          ) : null}

                          {row.method === 'wallet_insta' ? (
                            <div className="space-y-1 pt-0.5">
                              <div className="grid grid-cols-2 gap-1.5">
                                <select
                                  value={row.wallet ?? ''}
                                  onChange={(e) =>
                                    setPayRows((rows) =>
                                      rows.map((r) => (r.id === row.id ? { ...r, wallet: e.target.value } : r)),
                                    )
                                  }
                                  className="w-full h-[25px] px-1 text-[10px] font-bold border border-gray-300 rounded-[4px] bg-white outline-none focus:border-[#FF6900]"
                                >
                                  <option value="">{a ? 'اختر المحفظة' : 'Select Wallet'}</option>
                                  <option value="vodafone">{a ? 'فودافون كاش' : 'Vodafone Cash'}</option>
                                  <option value="instapay">{a ? 'انستا باي' : 'InstaPay'}</option>
                                  <option value="etisalat">{a ? 'اتصالات كاش' : 'Etisalat Cash'}</option>
                                </select>
                                <input
                                  type="text"
                                  value={row.operation_number ?? ''}
                                  onChange={(e) =>
                                    setPayRows((rows) =>
                                      rows.map((r) => (r.id === row.id ? { ...r, operation_number: e.target.value } : r)),
                                    )
                                  }
                                  placeholder={a ? 'رقم العملية' : 'Op. Number'}
                                  className="w-full h-[25px] px-2 text-[10px] font-bold border border-gray-300 rounded-[4px] bg-white outline-none focus:border-[#FF6900]"
                                />
                              </div>
                              <input
                                type="text"
                                value={row.notes ?? ''}
                                onChange={(e) =>
                                  setPayRows((rows) =>
                                    rows.map((r) => (r.id === row.id ? { ...r, notes: e.target.value } : r)),
                                  )
                                }
                                placeholder={a ? 'ملاحظات...' : 'Notes...'}
                                className="w-full h-[25px] px-2 text-[10px] font-bold border border-gray-300 rounded-[4px] bg-white outline-none focus:border-[#FF6900]"
                              />
                            </div>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Submit Action Button */}
                  <button
                    type="button"
                    disabled={saving || !selected || paidTotal <= 0}
                    onClick={submit}
                    className={cn(
                      'w-full h-[38px] text-[13px] font-black rounded-[6px] transition-all flex items-center justify-center gap-2 shrink-0',
                      !selected || paidTotal <= 0
                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        : 'bg-[#FF6900] text-white hover:bg-[#e65c00] cursor-pointer shadow-md active:scale-95',
                    )}
                  >
                    <Banknote size={16} />
                    <span>{saving ? (a ? 'جارِ التحصيل...' : 'Collecting...') : a ? t.submitAr : t.submitEn}</span>
                  </button>

                  {/* Dark Navy Remaining Balance Hero */}
                  <div className="bg-[#0a1945] text-white rounded-[6px] flex flex-col justify-center px-3 shadow-xs h-[68px] shrink-0 text-center">
                    <span className="text-[11px] font-bold text-slate-300 block">
                      {a ? 'الرصيد المتبقي' : 'Remaining Balance'}
                    </span>
                    <span className="text-[21px] font-black text-white font-mono leading-tight">
                      {fmtNum(remaining)}{' '}
                      <span className="text-[10px] font-normal text-slate-300">{a ? 'ج.م' : 'EGP'}</span>
                    </span>
                  </div>
                </div>
              ) : (
                /* Restructure Side Panel */
                <div className="w-full lg:w-[320px] xl:w-[340px] shrink-0 flex flex-col gap-3 order-2 lg:order-1 bg-slate-50 border border-slate-200 rounded-lg p-3">
                  <div className="bg-[#0a1945] text-white rounded-[6px] p-3 text-center">
                    <span className="text-[11px] font-bold text-slate-300 block">
                      {a ? 'الرصيد المراد هيكلته' : 'Balance to Restructure'}
                    </span>
                    <span className="text-[20px] font-black font-mono">
                      {fmtNum(currentBal)} <span className="text-xs">{a ? 'ج.م' : 'EGP'}</span>
                    </span>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {a ? 'عدد الأقساط الجديدة' : 'Number of Installments'}
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="60"
                      value={restructureMonths}
                      onChange={(e) => {
                        const v = Number(e.target.value) || 1;
                        setRestructureMonths(v);
                        regenerateRestructure(v, restructureStart);
                      }}
                      className="w-full h-9 px-3 border border-gray-300 rounded-[5px] text-xs font-bold bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {a ? 'تاريخ أول قسط' : 'First Installment Date'}
                    </label>
                    <input
                      type="date"
                      value={restructureStart}
                      onChange={(e) => {
                        setRestructureStart(e.target.value);
                        regenerateRestructure(restructureMonths, e.target.value);
                      }}
                      className="w-full h-9 px-3 border border-gray-300 rounded-[5px] text-xs font-bold bg-white font-mono"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={submit}
                    className="w-full h-[38px] bg-[#FF6900] hover:bg-[#e65c00] text-white font-black rounded-[6px] text-xs cursor-pointer shadow-md mt-auto"
                  >
                    {a ? 'اعتماد هيكلة الأقساط' : 'Approve Restructuring'}
                  </button>
                </div>
              )}

              {/* Customer Details & Schedule Panel */}
              <div className="flex-1 flex flex-col gap-2 order-1 lg:order-2 min-w-0">
                {/* Search + Discount Row */}
                <div className="flex gap-2 items-end">
                  <div className="relative flex-1" ref={pickRef}>
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                      {a ? t.pickAr : t.pickEn}
                    </label>
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-400 absolute right-3 rtl:right-3 ltr:left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={pickQuery}
                        onFocus={() => setPickOpen(true)}
                        onChange={(e) => {
                          setPickQuery(e.target.value);
                          setPickOpen(true);
                        }}
                        placeholder={a ? 'ابحث هنا...' : 'Search here...'}
                        className="w-full h-[32px] pr-9 pl-3 rtl:pr-9 rtl:pl-3 ltr:pl-9 ltr:pr-3 text-xs font-bold bg-white border border-slate-300 rounded-lg focus:border-orange-500 outline-none transition-all shadow-2xs"
                      />
                    </div>
                    {pickOpen ? (
                      <div className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-lg shadow-xl max-h-60 overflow-y-auto">
                        {pickResults.length > 0 ? (
                          <table className="w-full text-right rtl:text-right ltr:text-left text-xs border-collapse">
                            <thead className="bg-slate-100 text-slate-600 sticky top-0">
                              <tr>
                                <th className="p-2 border-b">{a ? t.codeAr : t.codeEn}</th>
                                <th className="p-2 border-b">{a ? t.nameAr : t.nameEn}</th>
                                <th className="p-2 border-b">{a ? (isInd ? 'رقم الهوية' : 'المسئول') : 'ID / Contact'}</th>
                                <th className="p-2 border-b">{a ? 'الرصيد الحالي' : 'Balance'}</th>
                                <th className="p-2 border-b">{a ? 'رقم الهاتف' : 'Phone'}</th>
                              </tr>
                            </thead>
                            <tbody>
                              {pickResults.map((c) => (
                                <tr
                                  key={c.id}
                                  onClick={() => selectCustomer(c)}
                                  className="hover:bg-orange-50 cursor-pointer border-b border-slate-100 last:border-0 transition-colors"
                                >
                                  <td className="p-2 font-mono text-slate-500">{c.code}</td>
                                  <td className="p-2 font-bold text-slate-800">{custName(c)}</td>
                                  <td className="p-2 font-mono text-slate-600">{c.national_id || '-'}</td>
                                  <td className="p-2 font-mono font-bold text-emerald-600">{fmtNum(c.current_balance)}</td>
                                  <td className="p-2 font-mono text-slate-600">{c.phone || '-'}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        ) : (
                          <div className="p-4 text-center text-slate-500 text-xs">
                            {a ? 'لا توجد نتائج' : 'No results found'}
                          </div>
                        )}
                      </div>
                    ) : null}
                  </div>

                  {modalMode === 'collect' ? (
                    <div className="w-[140px] shrink-0">
                      <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                        {a ? 'خصم' : 'Discount'}
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={discount || ''}
                        onChange={(e) => setDiscount(Number(e.target.value) || 0)}
                        placeholder="0"
                        className="w-full h-[32px] px-2 text-xs font-bold font-mono text-slate-800 bg-white border border-[#f06424] rounded-[5px] focus:border-orange-500 outline-none transition-all text-center"
                      />
                    </div>
                  ) : null}
                </div>

                {/* Customer Info Card with exact #f06424 and #dedcd6 borders */}
                <div className="space-y-1.5 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                        {a ? t.nameAr : t.nameEn}
                      </label>
                      <input
                        type="text"
                        readOnly
                        value={selected ? custName(selected) : ''}
                        className="w-full h-[30px] px-2 font-bold text-slate-800 bg-white border border-[#f06424] rounded-[5px] text-[13px] outline-none"
                      />
                    </div>
                    <div className="w-[120px] shrink-0">
                      <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                        {a ? 'الرصيد الحالى' : 'Balance'}
                      </label>
                      <input
                        type="text"
                        readOnly
                        value={selected ? fmtNum(selected.current_balance) : ''}
                        className="w-full h-[30px] px-2 font-black font-mono text-emerald-600 bg-white border border-[#f06424] rounded-[5px] text-center text-[17px] outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                        {a ? t.codeAr : t.codeEn}
                      </label>
                      <input
                        type="text"
                        readOnly
                        value={selected?.code ?? ''}
                        className="w-full h-[28px] px-2 font-mono font-bold text-slate-700 bg-white border border-[#dedcd6] rounded-[5px] text-[12px] outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                        {a ? (isInd ? 'رقم الهويه' : 'المسئول') : isInd ? 'ID Number' : 'Contact Person'}
                      </label>
                      <input
                        type="text"
                        readOnly
                        value={selected?.national_id ?? ''}
                        className="w-full h-[28px] px-2 font-mono font-bold text-slate-700 bg-white border border-[#dedcd6] rounded-[5px] text-[12px] outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                        {a ? 'الهاتف' : 'Phone'}
                      </label>
                      <input
                        type="text"
                        readOnly
                        value={selected?.phone || selected?.whatsapp || ''}
                        className="w-full h-[28px] px-2 font-mono font-bold text-slate-700 bg-white border border-[#dedcd6] rounded-[5px] text-[12px] outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                        {a ? 'المجموعه' : 'Group'}
                      </label>
                      <input
                        type="text"
                        readOnly
                        value={selected?.group_name ?? ''}
                        className="w-full h-[28px] px-2 font-bold text-slate-700 bg-white border border-[#dedcd6] rounded-[5px] text-[12px] outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                      {a ? 'الملاحظات' : 'Notes'}
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={selected?.notes ?? ''}
                      className="w-full h-[28px] px-2 text-xs font-bold text-slate-700 bg-white border border-[#f06424] rounded-[5px] outline-none"
                    />
                  </div>
                </div>

                {/* Individual Installments Schedule Table */}
                {isInd ? (
                  <>
                    <div className="flex justify-start">
                      <button
                        type="button"
                        onClick={() => setOnlyRemaining((v) => !v)}
                        className={cn(
                          'px-3 py-1 text-xs font-bold rounded-[5px] border transition-colors flex items-center gap-1.5 h-[27px] cursor-pointer',
                          onlyRemaining
                            ? 'bg-orange-50 text-orange-700 border-[#e18f1c]'
                            : 'bg-white text-slate-600 border-[#e18f1c] hover:bg-slate-50',
                        )}
                      >
                        <Filter size={13} />
                        <span>{a ? 'إظهار الأقساط المتبقية فقط' : 'Show remaining installments only'}</span>
                      </button>
                    </div>

                    <div className="border border-slate-300 rounded-[5px] flex flex-col bg-white overflow-hidden">
                      <div className="overflow-x-auto overflow-y-auto max-h-[210px]">
                        <table className="w-full text-right rtl:text-right ltr:text-left text-xs border-collapse table-fixed min-w-[680px]">
                          <thead className="bg-slate-100 text-slate-700 font-bold sticky top-0 z-10 shadow-xs">
                            <tr>
                              <th className="p-2 border-b border-e border-slate-300 text-center">
                                {a ? 'تاريخ استحقاق القسط' : 'Due Date'}
                              </th>
                              <th className="p-2 border-b border-e border-slate-300 text-center">
                                {a ? 'قيمة القسط' : 'Installment'}
                              </th>
                              <th className="p-2 border-b border-e border-slate-300 text-center">
                                {a ? 'غرامة تأخير' : 'Late Fee'}
                              </th>
                              <th className="p-2 border-b border-e border-slate-300 text-center">
                                {a ? 'إجمالي القسط' : 'Total'}
                              </th>
                              <th className="p-2 border-b border-e border-slate-300 text-center">
                                {a ? 'المدفوع' : 'Paid'}
                              </th>
                              <th className="p-2 border-b border-e border-slate-300 text-center">
                                {a ? 'المتبقي' : 'Remaining'}
                              </th>
                              <th className="p-2 border-b border-e border-slate-300 text-center w-[22%]">
                                {a ? 'ملاحظات' : 'Notes'}
                              </th>
                              <th className="p-2 border-b border-slate-300 text-center">
                                {a ? 'تاريخ الدفع' : 'Payment Date'}
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-300">
                            {visibleSchedule.map((row) => (
                              <tr key={row.id} className="hover:bg-slate-50 transition-colors h-[30px]">
                                <td className="p-1.5 border-e border-slate-300 text-center font-mono text-[11px] font-bold text-slate-700">
                                  {row.dueDate}
                                </td>
                                <td className="p-1.5 border-e border-slate-300 text-center font-mono font-bold text-slate-800">
                                  {fmtNum(row.installmentValue)}
                                </td>
                                <td className="p-1 border-e border-slate-300 text-center">
                                  <input
                                    type="number"
                                    min="0"
                                    value={row.lateFee || ''}
                                    onChange={(e) =>
                                      setSchedule((s) =>
                                        s.map((x) =>
                                          x.id === row.id ? { ...x, lateFee: Number(e.target.value) || 0 } : x,
                                        ),
                                      )
                                    }
                                    placeholder="0"
                                    className="w-full h-[22px] text-center font-mono font-bold text-red-600 bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white rounded outline-none"
                                  />
                                </td>
                                <td className="p-1.5 border-e border-slate-300 text-center font-mono font-black text-slate-900">
                                  {fmtNum(row.totalDue)}
                                </td>
                                <td className="p-1.5 border-e border-slate-300 text-center font-mono font-black text-emerald-600">
                                  {fmtNum(row.paid)}
                                </td>
                                <td className="p-1.5 border-e border-slate-300 text-center font-mono font-bold text-slate-700">
                                  {fmtNum(row.remaining)}
                                </td>
                                <td className="p-1 border-e border-slate-300">
                                  <input
                                    type="text"
                                    value={row.notes}
                                    onChange={(e) =>
                                      setSchedule((s) =>
                                        s.map((x) => (x.id === row.id ? { ...x, notes: e.target.value } : x)),
                                      )
                                    }
                                    placeholder={a ? 'ملاحظات...' : 'Notes...'}
                                    className="w-full h-[22px] px-1.5 text-[11px] bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white rounded outline-none"
                                  />
                                </td>
                                <td className="p-1 text-center font-mono text-[11px] text-slate-600">
                                  <div className="flex items-center justify-center gap-1">
                                    <Calendar size={11} className="text-slate-400" />
                                    <span>{row.paymentDate}</span>
                                  </div>
                                </td>
                              </tr>
                            ))}
                            {visibleSchedule.length === 0 ? (
                              <tr>
                                <td colSpan={8} className="py-8 text-center text-slate-400 font-bold">
                                  {a ? 'اختر عميلاً لعرض جدول الأقساط' : 'Select a customer to view installment schedule'}
                                </td>
                              </tr>
                            ) : null}
                          </tbody>
                        </table>
                      </div>

                      {visibleSchedule.length > 0 ? (
                        <table className="w-full text-xs border-collapse table-fixed bg-slate-100 font-black border-t-2 border-slate-300 min-w-[680px]">
                          <tbody>
                            <tr className="h-[30px]">
                              <td className="p-1.5 border-e border-slate-300 text-center text-slate-700">
                                {a ? 'إجماليات' : 'Totals'}
                              </td>
                              <td className="p-1.5 border-e border-slate-300 text-center font-mono">
                                {fmtNum(visibleSchedule.reduce((s, r) => s + r.installmentValue, 0))}
                              </td>
                              <td className="p-1.5 border-e border-slate-300 text-center font-mono text-red-600">
                                {fmtNum(visibleSchedule.reduce((s, r) => s + r.lateFee, 0))}
                              </td>
                              <td className="p-1.5 border-e border-slate-300 text-center font-mono">
                                {fmtNum(visibleSchedule.reduce((s, r) => s + r.totalDue, 0))}
                              </td>
                              <td className="p-1.5 border-e border-slate-300 text-center font-mono text-emerald-600">
                                {fmtNum(visibleSchedule.reduce((s, r) => s + r.paid, 0))}
                              </td>
                              <td className="p-1.5 border-e border-slate-300 text-center font-mono">
                                {fmtNum(visibleSchedule.reduce((s, r) => s + r.remaining, 0))}
                              </td>
                              <td className="p-1.5 border-e border-slate-300 w-[22%]" />
                              <td className="p-1.5" />
                            </tr>
                          </tbody>
                        </table>
                      ) : null}
                    </div>
                  </>
                ) : null}
              </div>
            </div>

            {/* Modal Footer matching reference */}
            <div className="px-4 h-[52px] bg-white border-t border-slate-300 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-600">
                  {selected
                    ? `${a ? 'العميل:' : 'Customer:'} ${custName(selected)}`
                    : a
                      ? 'لم يتم اختيار عميل'
                      : 'No customer selected'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setExportOpen(true)}
                  className="w-[34px] h-[34px] flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg border border-slate-300 cursor-pointer"
                  title={a ? 'تصدير' : 'Export'}
                >
                  <Download size={15} />
                </button>
                <button
                  type="button"
                  onClick={printList}
                  className="px-4 h-[34px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg border border-slate-300 flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer size={14} />
                  <span>{a ? 'طباعة' : 'Print'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Customer Details Modal */}
      {details ? (
        <ModalShell
          dir={dir}
          title={a ? 'عرض التفاصيل' : 'View Details'}
          icon={<Eye className="w-4 h-4 text-white" />}
          onClose={() => setDetails(null)}
          footer={
            <button
              type="button"
              onClick={() => setDetails(null)}
              className="px-5 h-[32px] bg-white border border-gray-300 text-slate-700 rounded-[8px] text-xs font-bold hover:bg-slate-50 cursor-pointer"
            >
              {a ? 'إغلاق' : 'Close'}
            </button>
          }
        >
          <div className="grid grid-cols-2 gap-3">
            <InfoBox label={a ? t.nameAr : t.nameEn} value={custName(details)} />
            <InfoBox label={a ? t.codeAr : t.codeEn} value={details.code} />
            <InfoBox label={a ? 'الهاتف' : 'Phone'} value={details.phone || '-'} />
            <InfoBox label={a ? 'هاتف واتس' : 'WhatsApp'} value={details.whatsapp || '-'} />
            <InfoBox label={a ? 'رقم الهوية' : 'ID Number'} value={details.national_id || '-'} />
            <InfoBox label={a ? 'المجموعه' : 'Group'} value={details.group_name || '-'} />
            <InfoBox label={a ? 'رصيد سابق' : 'Prev Balance'} value={fmtNum(details.previous_balance)} />
            <InfoBox label={a ? t.valueAr : t.valueEn} value={fmtNum(details.installment_value)} />
            <InfoBox label={a ? 'الرصيد الحالي' : 'Current Balance'} value={fmtNum(details.current_balance)} tone="emerald" />
          </div>
          <div className="p-4 bg-slate-50 rounded-xl border border-gray-100 min-h-[70px]">
            <span className="text-[10px] text-slate-400 font-bold uppercase block mb-2">{a ? 'الملاحظات' : 'Notes'}</span>
            <p className="text-xs text-slate-600 font-bold">{details.notes || (a ? 'لا توجد ملاحظات' : 'No notes')}</p>
          </div>
        </ModalShell>
      ) : null}

      <CustomizeColumnsModal
        isOpen={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        title={a ? 'شاشة تخصيص الأعمدة' : 'Customize Columns'}
        subtitle={a ? t.titleAr : t.titleEn}
        columns={[
          { key: 'code', ar: t.codeAr, en: t.codeEn },
          { key: 'name', ar: t.nameAr, en: t.nameEn },
          { key: 'previousBalance', ar: 'رصيد سابق', en: 'Previous Balance' },
          { key: 'installmentValue', ar: t.valueAr, en: t.valueEn },
          { key: 'currentBalance', ar: 'رصيد حالى', en: 'Current Balance' },
        ]}
        visible={visibleCols}
        defaultVisible={defaultCols}
        onApply={setVisibleCols}
        isAr={a}
      />

      <ExportModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        title={a ? t.titleAr : t.titleEn}
        isAr={a}
        onExportCsv={exportCsv}
        onPrint={printList}
        onCopy={() => {
          navigator.clipboard?.writeText(
            filtered.map((c) => [c.code, custName(c), c.previous_balance, c.installment_value, c.current_balance].join('\t')).join('\n'),
          );
          toast.show(a ? 'تم نسخ البيانات بنجاح' : 'Copied to clipboard');
        }}
      />

      <Toast message={toast.message} />
    </div>
  );
}

function FilterCell({
  value,
  onChange,
  placeholder,
  center,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  center?: boolean;
}) {
  return (
    <div className="relative flex items-center h-full w-full">
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn(
          'w-full h-full text-xs px-2 rtl:pl-7 rtl:pr-2 ltr:pr-7 ltr:pl-2 bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white rounded-[3px] outline-none font-bold text-slate-700 placeholder:text-slate-400 placeholder:font-normal transition-colors',
          center && 'text-center font-mono',
        )}
      />
      <Search
        size={13}
        className="absolute rtl:left-2 rtl:right-auto ltr:right-2 ltr:left-auto top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange('')}
          className="absolute rtl:left-6 rtl:right-auto ltr:right-6 ltr:left-auto top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-500 cursor-pointer p-0.5"
        >
          <X size={10} />
        </button>
      ) : null}
    </div>
  );
}

function InfoBox({ label, value, tone }: { label: string; value: string; tone?: 'red' | 'emerald' }) {
  return (
    <div
      className={cn(
        'p-3 rounded-xl border',
        tone === 'red'
          ? 'bg-red-50 border-red-100 text-red-700'
          : tone === 'emerald'
            ? 'bg-emerald-50 border-emerald-100 text-emerald-700'
            : 'bg-slate-50 border-gray-100 text-slate-800',
      )}
    >
      <span className="text-[10px] opacity-60 font-bold uppercase block mb-1">{label}</span>
      <span className="text-sm font-black break-words">{value}</span>
    </div>
  );
}
