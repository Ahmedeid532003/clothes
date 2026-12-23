/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * أنظمة سداد عملاء - فرد — تصميم Kipu CRUD مربوط بـ InstallmentPlanTemplate.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Settings,
  Eye,
  Filter,
  LayoutGrid,
  Loader2,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  Table2,
  Trash2,
  X as XIcon,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '../lib/utils';
import { ApiRequestError } from '@/lib/api/errors';
import {
  receivablesApi,
  type InstallmentPenaltyRule,
  type InstallmentPlan,
} from '@/lib/api/receivables';
import { customerGroupsApi, type CustomerGroupDto } from '@/lib/api/customers';
import { fetchEmployees, type EmployeeDto } from '@/lib/api/employees';
import { confirmDelete } from '@/components/ui/confirm-dialog';
import {
  ColumnCustomizerModal,
  ExportDataButton,
  StudioLabeledSelect,
} from './customersStudioShared';

type Lang = 'ar' | 'en';

type PenaltyRuleForm = {
  id: string;
  delay_count: string;
  fine_type: 'percent' | 'fixed';
  fine_value: string;
  change_group: boolean;
  target_group_id: string;
  target_group_name: string;
};

type FormState = {
  name_ar: string;
  default_num_installments: string;
  frequency: 'monthly' | 'weekly';
  collect_on_last_day: boolean;
  collection_day_of_month: string;
  interest_rate_percent: string;
  interest_base: 'before_down_payment' | 'after_down_payment';
  down_payment_percent: string;
  allowed_user_ids: string[];
  allowed_user_labels: string[];
  rules: PenaltyRuleForm[];
  is_active: boolean;
};

type ListRow = {
  id: string;
  code: string;
  name: string;
  installmentInterest: number;
  installmentsCount: number;
  downPaymentPercentage: number;
  user: string;
  frequency: string;
  is_active: boolean;
  raw: InstallmentPlan;
};

const COL_LABELS = {
  id: { ar: 'كود النظام', en: 'System Code' },
  name: { ar: 'اسم نظام السداد', en: 'System Name' },
  installmentInterest: { ar: 'قيمة فوائد التقسيط', en: 'Installment Interest' },
  installmentsCount: { ar: 'عدد الأقساط', en: 'Installments Count' },
  downPaymentPercentage: { ar: 'نسبة المقدم', en: 'Down Payment %' },
  user: { ar: 'المستخدم', en: 'User' },
};

function newRule(n = 1): PenaltyRuleForm {
  return {
    id: Math.random().toString(36).slice(2, 11),
    delay_count: String(n),
    fine_type: 'percent',
    fine_value: '',
    change_group: false,
    target_group_id: '',
    target_group_name: '',
  };
}

function emptyForm(): FormState {
  return {
    name_ar: '',
    default_num_installments: '',
    frequency: 'monthly',
    collect_on_last_day: true,
    collection_day_of_month: '1',
    interest_rate_percent: '',
    interest_base: 'before_down_payment',
    down_payment_percent: '',
    allowed_user_ids: [],
    allowed_user_labels: [],
    rules: [newRule(1), newRule(2)],
    is_active: true,
  };
}

function planToForm(p: InstallmentPlan): FormState {
  const rulesSrc = p.penalty_rules?.rules?.length
    ? p.penalty_rules.rules
    : ([
        {
          delay_count: 1,
          fine_type: Number(p.penalty_fixed_amount) > 0 ? 'fixed' : 'percent',
          fine_value:
            Number(p.penalty_fixed_amount) > 0
              ? String(p.penalty_fixed_amount)
              : String(p.penalty_rate_percent || ''),
          change_group: false,
          target_group_id: '',
          target_group_name: '',
        },
      ] as InstallmentPenaltyRule[]);

  return {
    name_ar: p.name_ar || '',
    default_num_installments: String(p.default_num_installments || ''),
    frequency: p.frequency === 'weekly' ? 'weekly' : 'monthly',
    collect_on_last_day: p.collect_on_last_day ?? p.penalty_rules?.collect_on_last_day ?? true,
    collection_day_of_month: String(
      p.collection_day_of_month ?? p.penalty_rules?.collection_day_of_month ?? 1,
    ),
    interest_rate_percent: String(p.interest_rate_percent || ''),
    interest_base:
      p.interest_base === 'after_down_payment' ? 'after_down_payment' : 'before_down_payment',
    down_payment_percent: String(p.down_payment_percent || ''),
    allowed_user_ids: [...(p.allowed_user_ids || p.penalty_rules?.allowed_user_ids || [])],
    allowed_user_labels: [...(p.allowed_user_labels || p.penalty_rules?.allowed_user_labels || [])],
    rules: rulesSrc.map((r, i) => ({
      id: r.id || Math.random().toString(36).slice(2, 11),
      delay_count: String(r.delay_count || i + 1),
      fine_type: r.fine_type === 'fixed' ? 'fixed' : 'percent',
      fine_value: String(r.fine_value || ''),
      change_group: Boolean(r.change_group),
      target_group_id: r.target_group_id || '',
      target_group_name: r.target_group_name || '',
    })),
    is_active: Boolean(p.is_active),
  };
}

function formToPayload(form: FormState) {
  const period_unit = form.frequency === 'weekly' ? 'days' : 'months';
  const interval_days = form.frequency === 'weekly' ? 7 : 30;
  return {
    name_ar: form.name_ar.trim(),
    name_en: form.name_ar.trim(),
    frequency: form.frequency,
    period_unit,
    interval_days,
    default_num_installments: Number(form.default_num_installments) || 1,
    down_payment_percent: String(Number(form.down_payment_percent) || 0),
    interest_base: form.interest_base,
    interest_type: 'percent',
    interest_rate_percent: String(Number(form.interest_rate_percent) || 0),
    interest_fixed_amount: '0',
    auto_add_interest: true,
    collect_on_last_day: form.collect_on_last_day,
    collection_day_of_month: Number(form.collection_day_of_month) || 1,
    allowed_user_ids: form.allowed_user_ids,
    allowed_user_labels: form.allowed_user_labels,
    penalty_rules: {
      collect_on_last_day: form.collect_on_last_day,
      collection_day_of_month: Number(form.collection_day_of_month) || 1,
      allowed_user_ids: form.allowed_user_ids,
      allowed_user_labels: form.allowed_user_labels,
      rules: form.rules.map((r) => ({
        id: r.id,
        delay_count: Number(r.delay_count) || 1,
        fine_type: r.fine_type,
        fine_value: String(Number(r.fine_value) || 0),
        change_group: r.change_group,
        target_group_id: r.target_group_id,
        target_group_name: r.target_group_name,
      })),
    },
    show_interest_on_receipt: true,
    show_penalty_on_receipt: true,
    is_active: form.is_active,
  };
}

function toListRow(p: InstallmentPlan): ListRow {
  return {
    id: p.id,
    code: p.code,
    name: p.name_ar,
    installmentInterest: Number(p.interest_rate_percent) || 0,
    installmentsCount: p.default_num_installments || 0,
    downPaymentPercentage: Number(p.down_payment_percent) || 0,
    user: p.created_by_name || p.penalty_rules?.created_by_name || '—',
    frequency: p.frequency,
    is_active: Boolean(p.is_active),
    raw: p,
  };
}

export function CustomerPaymentSystemsApiTab({ lang = 'ar' }: { lang?: Lang }) {
  const isAr = lang === 'ar';
  const [rows, setRows] = useState<ListRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [view, setView] = useState<'table' | 'kanban'>('table');
  const [colsOpen, setColsOpen] = useState(false);
  const [visibleCols, setVisibleCols] = useState({
    id: true,
    name: true,
    installmentInterest: true,
    installmentsCount: true,
    downPaymentPercentage: true,
    user: true,
  });
  const [menuId, setMenuId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [advOpen, setAdvOpen] = useState(false);
  const [fCode, setFCode] = useState('');
  const [fName, setFName] = useState('');
  const [fInterest, setFInterest] = useState('');
  const [fCount, setFCount] = useState('');
  const [fDown, setFDown] = useState('');
  const [fUser, setFUser] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sort, setSort] = useState<{ key: keyof ListRow; direction: 'asc' | 'desc' } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [readOnly, setReadOnly] = useState(false);
  const [editing, setEditing] = useState<InstallmentPlan | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);

  const [employees, setEmployees] = useState<EmployeeDto[]>([]);
  const [groups, setGroups] = useState<CustomerGroupDto[]>([]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const reload = useCallback(async () => {
    const plans = await receivablesApi.installmentPlans();
    setRows((Array.isArray(plans) ? plans : []).map(toListRow));
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (!localStorage.getItem('access_token')) {
          setLoading(false);
          return;
        }
        const [emps, grps] = await Promise.all([
          fetchEmployees({ compact: true }).catch(() => [] as EmployeeDto[]),
          customerGroupsApi.list().catch(() => [] as CustomerGroupDto[]),
        ]);
        if (!cancelled) {
          setEmployees(Array.isArray(emps) ? emps : []);
          setGroups(Array.isArray(grps) ? grps : []);
        }
        await reload();
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof ApiRequestError ? e.message : e instanceof Error ? e.message : String(e));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reload]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!(e.target as HTMLElement)?.closest?.('.customer-action-dropdown')) setMenuId(null);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const filtered = useMemo(() => {
    let list = rows;
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.code.toLowerCase().includes(q) ||
          r.user.toLowerCase().includes(q),
      );
    }
    if (fCode) list = list.filter((r) => r.code.toLowerCase().includes(fCode.toLowerCase()));
    if (fName) list = list.filter((r) => r.name.toLowerCase().includes(fName.toLowerCase()));
    if (fInterest) list = list.filter((r) => String(r.installmentInterest).includes(fInterest));
    if (fCount) list = list.filter((r) => String(r.installmentsCount).includes(fCount));
    if (fDown) list = list.filter((r) => String(r.downPaymentPercentage).includes(fDown));
    if (fUser) list = list.filter((r) => r.user.toLowerCase().includes(fUser.toLowerCase()));
    return list;
  }, [rows, search, fCode, fName, fInterest, fCount, fDown, fUser]);

  const sorted = useMemo(() => {
    if (!sort) return filtered;
    return [...filtered].sort((a, b) => {
      const av = a[sort.key];
      const bv = b[sort.key];
      if (av === bv) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      const cmp =
        typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : String(av).localeCompare(String(bv), isAr ? 'ar' : 'en', { numeric: true });
      return sort.direction === 'asc' ? cmp : -cmp;
    });
  }, [filtered, sort, isAr]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize) || 1);
  const safePage = Math.min(page, pageCount);
  const pageRows = sorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  useEffect(() => {
    setPage(1);
  }, [search, pageSize, fCode, fName, fInterest, fCount, fDown, fUser]);

  const toggleSort = (key: keyof ListRow) => {
    setSort((prev) =>
      prev?.key === key
        ? prev.direction === 'asc'
          ? { key, direction: 'desc' }
          : null
        : { key, direction: 'asc' },
    );
  };

  const toggleSelect = (id: string, e?: React.MouseEvent | React.ChangeEvent) => {
    e?.stopPropagation?.();
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const openCreate = () => {
    setEditing(null);
    setReadOnly(false);
    setForm(emptyForm());
    setError('');
    setModalOpen(true);
  };

  const openEdit = (row: ListRow, viewOnly = false) => {
    setEditing(row.raw);
    setReadOnly(viewOnly);
    setForm(planToForm(row.raw));
    setError('');
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditing(null);
    setReadOnly(false);
    setForm(emptyForm());
    setError('');
  };

  const save = async () => {
    if (!form.name_ar.trim()) {
      setError(isAr ? 'يرجى تعبئة اسم النظام.' : 'Please fill system name.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const payload = formToPayload(form);
      if (editing) await receivablesApi.updateInstallmentPlan(editing.id, payload);
      else await receivablesApi.createInstallmentPlan(payload);
      closeModal();
      await reload();
      showToast(isAr ? 'تم حفظ نظام السداد بنجاح' : 'Payment system saved');
    } catch (e) {
      setError(e instanceof ApiRequestError ? e.message : e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (row: ListRow) => {
    const ok = await confirmDelete(
      isAr ? `هل أنت متأكد من حذف نظام السداد ${row.name}؟` : `Delete payment system ${row.name}?`,
    );
    if (!ok) return;
    setBusy(true);
    try {
      await receivablesApi.deleteInstallmentPlan(row.id);
      await reload();
      showToast(isAr ? 'تم الحذف بنجاح' : 'Deleted successfully');
    } catch (e) {
      setError(e instanceof ApiRequestError ? e.message : e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const employeeOptions = useMemo(
    () =>
      employees.map((e) => ({
        id: String(e.id),
        label: e.full_name || e.username || String(e.id),
      })),
    [employees],
  );

  const groupOptions = useMemo(
    () =>
      groups.map((g) => ({
        id: String(g.id),
        label: g.name_ar || g.name_en || String(g.id),
      })),
    [groups],
  );

  const unusedEmployeeLabels = employeeOptions
    .filter((e) => !form.allowed_user_ids.includes(e.id))
    .map((e) => e.label);

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const updateRule = (idx: number, patch: Partial<PenaltyRuleForm>) => {
    setForm((f) => {
      const rules = [...f.rules];
      rules[idx] = { ...rules[idx], ...patch };
      return { ...f, rules };
    });
  };

  const SortIcon = ({ col }: { col: keyof ListRow }) => {
    if (sort?.key !== col) return <ChevronDown size={13} className="opacity-40" />;
    return sort.direction === 'asc' ? <ChevronDown size={13} /> : <ChevronLeft size={13} className="rotate-90" />;
  };

  const exportData = sorted.map((r) => ({
    code: r.code,
    name: r.name,
    interest: r.installmentInterest,
    installments: r.installmentsCount,
    down_payment: r.downPaymentPercentage,
    user: r.user,
  }));

  return (
    <div
      data-payment-systems-root="1"
      className={cn('space-y-4', isAr ? 'rtl font-[Cairo]' : 'ltr')}
      dir={isAr ? 'rtl' : 'ltr'}
    >
      <div className="bg-white shadow-sm border border-gray-300 rounded-[12px] h-[76px] pt-[9px] pb-[9px] px-[10px] my-0 -mx-[8px]">
        <div className="flex items-center justify-between h-full gap-4">
          <div className="space-y-0.5 overflow-hidden">
            <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate">
              <ClipboardList className="w-5 h-5 text-orange-500 shrink-0" />
              <span className="truncate">
                {isAr ? 'أنظمة سداد عملاء - فرد' : 'Customer Payment Systems - Individual'}
              </span>
              {loading && <Loader2 className="w-4 h-4 animate-spin text-orange-500" />}
            </h2>
            <p className="text-[10px] sm:text-xs text-slate-500 truncate">
              {isAr
                ? 'إنشاء وإدارة أنظمة التقسيط والسداد المختلفة للعملاء - فرد'
                : 'Create and manage different individual customer payment systems'}
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="px-3 w-[70px] md:w-[190px] bg-orange-500 hover:bg-orange-600 text-white font-extrabold rounded-lg shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer text-xs uppercase tracking-wider h-[36px]"
          >
            <Plus size={15} />
            <span className="text-[11px] whitespace-nowrap font-black hidden md:inline-block">
              {isAr ? 'إنشاء نظام سداد جديد - فرد' : 'Create New Individual Payment System'}
            </span>
          </button>
        </div>
      </div>

      {error && !modalOpen && (
        <div className="rounded-[8px] border border-red-200 bg-red-50 text-red-700 text-sm font-bold p-3 -mx-[8px]">
          {error}
        </div>
      )}

      <ColumnCustomizerModal
        isOpen={colsOpen}
        onClose={() => setColsOpen(false)}
        customColumnLabels={COL_LABELS}
        visibleColumns={visibleCols}
        onApply={(next: typeof visibleCols) => setVisibleCols(next)}
        lang={lang}
        title={isAr ? 'شاشة تخصيص الأعمدة' : 'Customize Columns'}
        subtitle={isAr ? 'أنظمة السداد' : 'Payment Systems'}
      />

      <div className="bg-white border border-gray-300 rounded-lg overflow-visible shadow-sm relative pt-[13px] min-h-fit -mx-[8px]">
        <div className="p-[5px] mt-[-13px] h-[43px] border-b border-[#eaeff2] bg-slate-50/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3.5 w-full rounded-t-lg overflow-visible relative z-40">
          <div className="flex items-center gap-2 w-full md:w-auto h-full">
            <button
              type="button"
              onClick={() => setColsOpen(true)}
              className="w-[32px] h-[32px] flex items-center justify-center text-orange-500 bg-white border border-gray-300 hover:border-orange-400 hover:bg-orange-50 rounded-lg shadow-sm"
              title={isAr ? 'تخصيص الأعمدة' : 'Customize Columns'}
            >
              <Settings size={15} />
            </button>
            <ExportDataButton
              lang={lang}
              data={exportData}
              title={isAr ? 'أنظمة سداد العملاء' : 'Customer Payment Systems'}
              hideText
              className="w-[32px] h-[32px]"
            />
            <button
              type="button"
              onClick={() => setView(view === 'table' ? 'kanban' : 'table')}
              className="h-8 px-3 flex items-center justify-center gap-2 bg-white border border-gray-300 rounded-lg hover:border-orange-400 text-slate-600 font-black text-[11px] shadow-sm"
            >
              {view === 'table' ? (
                <>
                  <LayoutGrid size={14} className="text-[#f06424]" />
                  <span className="hidden sm:inline">{isAr ? 'بطاقات' : 'Cards'}</span>
                </>
              ) : (
                <>
                  <Table2 size={14} className="text-[#f06424]" />
                  <span className="hidden sm:inline">{isAr ? 'جدول' : 'Table'}</span>
                </>
              )}
            </button>
          </div>
          <div className="flex items-center gap-2 w-full md:w-auto md:flex-1 md:max-w-md md:justify-end h-full">
            <button
              type="button"
              onClick={() => setAdvOpen(!advOpen)}
              className={cn(
                'w-8 h-8 flex items-center justify-center rounded-lg border shadow-sm',
                advOpen
                  ? 'bg-[#0a1945] text-white border-[#0a1945]'
                  : 'bg-white text-orange-500 border-gray-300 hover:border-orange-400',
              )}
              title={isAr ? 'بحث متقدم' : 'Advanced Search'}
            >
              <Filter size={15} />
            </button>
            <div className="relative flex-1 md:max-w-[280px]">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 rtl:right-3 rtl:left-auto text-slate-400 pointer-events-none"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isAr ? 'البحث بالاسم...' : 'Search by name...'}
                className="w-full h-8 text-xs pl-9 pr-9 bg-white border border-gray-300 rounded-lg outline-none focus:border-orange-400 font-bold shadow-sm"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rtl:left-3 rtl:right-auto text-slate-300 hover:text-orange-500"
                >
                  <XIcon size={13} />
                </button>
              )}
            </div>
          </div>
        </div>

        {selected.length > 0 && (
          <div className="mx-2 my-2 flex items-center justify-between bg-orange-50 border border-orange-200 px-3 py-1.5 rounded-[8px] text-xs font-bold text-orange-800">
            <span>
              {isAr ? `تم تحديد ${selected.length} عنصر` : `${selected.length} items selected`}
            </span>
            <button type="button" onClick={() => setSelected([])} className="underline">
              {isAr ? 'إلغاء التحديد' : 'Clear selection'}
            </button>
          </div>
        )}

        {loading ? (
          <p className="p-10 text-center text-sm font-bold text-slate-500">
            {isAr ? 'جاري التحميل…' : 'Loading…'}
          </p>
        ) : view === 'table' ? (
          <div className="overflow-x-auto relative bg-white min-h-[350px] pb-8 w-full mt-4">
            <table className="w-full text-left rtl:text-right border-collapse text-xs font-bold text-slate-700">
              <thead className="sticky top-0 z-30 bg-orange-500 text-white select-none">
                <tr className="bg-[#f06424] text-white font-extrabold border-b border-orange-600">
                  <th className="w-[36px] p-0 text-center border-e border-orange-400/50" />
                  {selected.length > 0 && (
                    <th className="w-[36px] p-0 text-center border-e border-orange-400/50">
                      <input
                        type="checkbox"
                        checked={pageRows.length > 0 && selected.length === pageRows.length}
                        onChange={() =>
                          setSelected(
                            selected.length === pageRows.length ? [] : pageRows.map((r) => r.id),
                          )
                        }
                        className="w-4 h-4 rounded accent-[#FF6900]"
                      />
                    </th>
                  )}
                  {visibleCols.id && (
                    <th
                      onClick={() => toggleSort('code')}
                      className="p-3.5 h-[35.5px] text-center cursor-pointer hover:bg-orange-600 border-e border-orange-400/50"
                    >
                      <div className="flex items-center justify-center gap-1">
                        <span>{isAr ? 'كود النظام' : 'System Code'}</span>
                        <SortIcon col="code" />
                      </div>
                    </th>
                  )}
                  {visibleCols.name && (
                    <th
                      onClick={() => toggleSort('name')}
                      className="p-3.5 h-[35.5px] text-start min-w-[185px] cursor-pointer hover:bg-orange-600 border-e border-orange-400/50"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span>{isAr ? 'اسم نظام السداد' : 'System Name'}</span>
                        <SortIcon col="name" />
                      </div>
                    </th>
                  )}
                  {visibleCols.installmentInterest && (
                    <th
                      onClick={() => toggleSort('installmentInterest')}
                      className="p-3.5 text-center cursor-pointer hover:bg-orange-600 border-e border-orange-400/50"
                    >
                      <div className="flex items-center justify-center gap-1">
                        <span>{isAr ? 'قيمة فوائد التقسيط' : 'Installment Interest'}</span>
                        <SortIcon col="installmentInterest" />
                      </div>
                    </th>
                  )}
                  {visibleCols.installmentsCount && (
                    <th
                      onClick={() => toggleSort('installmentsCount')}
                      className="p-3.5 text-center cursor-pointer hover:bg-orange-600 border-e border-orange-400/50"
                    >
                      <div className="flex items-center justify-center gap-1">
                        <span>{isAr ? 'عدد الأقساط' : 'Installments Count'}</span>
                        <SortIcon col="installmentsCount" />
                      </div>
                    </th>
                  )}
                  {visibleCols.downPaymentPercentage && (
                    <th
                      onClick={() => toggleSort('downPaymentPercentage')}
                      className="p-3.5 text-center cursor-pointer hover:bg-orange-600 border-e border-orange-400/50"
                    >
                      <div className="flex items-center justify-center gap-1">
                        <span>{isAr ? 'نسبة المقدم' : 'Down Payment %'}</span>
                        <SortIcon col="downPaymentPercentage" />
                      </div>
                    </th>
                  )}
                  {visibleCols.user && (
                    <th
                      onClick={() => toggleSort('user')}
                      className="p-3.5 text-center cursor-pointer hover:bg-orange-600 border-e border-orange-400/50"
                    >
                      <div className="flex items-center justify-center gap-1">
                        <span>{isAr ? 'المستخدم' : 'User'}</span>
                        <SortIcon col="user" />
                      </div>
                    </th>
                  )}
                </tr>
                {advOpen && (
                  <tr className="bg-white border-b border-gray-200 text-slate-700">
                    <td className="p-[1.5px] text-center border-e border-gray-200 h-[34px]">
                      <button
                        type="button"
                        onClick={() => {
                          setFCode('');
                          setFName('');
                          setFInterest('');
                          setFCount('');
                          setFDown('');
                          setFUser('');
                        }}
                        className="w-full h-full flex items-center justify-center text-red-500"
                      >
                        <XIcon size={15} />
                      </button>
                    </td>
                    {selected.length > 0 && <td className="border-e border-gray-200" />}
                    {visibleCols.id && (
                      <td className="p-[1.5px] border-e border-gray-200">
                        <input
                          value={fCode}
                          onChange={(e) => setFCode(e.target.value)}
                          placeholder={isAr ? 'بحث...' : 'Search...'}
                          className="w-full h-full text-xs px-2 border border-transparent focus:border-[#FF6900] rounded-[3px] outline-none font-mono"
                        />
                      </td>
                    )}
                    {visibleCols.name && (
                      <td className="p-[1.5px] border-e border-gray-200">
                        <input
                          value={fName}
                          onChange={(e) => setFName(e.target.value)}
                          placeholder={isAr ? 'بحث...' : 'Search...'}
                          className="w-full h-full text-xs px-2 border border-transparent focus:border-[#FF6900] rounded-[3px] outline-none"
                        />
                      </td>
                    )}
                    {visibleCols.installmentInterest && (
                      <td className="p-[1.5px] border-e border-gray-200">
                        <input
                          value={fInterest}
                          onChange={(e) => setFInterest(e.target.value)}
                          className="w-full h-full text-xs px-2 border border-transparent focus:border-[#FF6900] rounded-[3px] outline-none"
                        />
                      </td>
                    )}
                    {visibleCols.installmentsCount && (
                      <td className="p-[1.5px] border-e border-gray-200">
                        <input
                          value={fCount}
                          onChange={(e) => setFCount(e.target.value)}
                          className="w-full h-full text-xs px-2 border border-transparent focus:border-[#FF6900] rounded-[3px] outline-none"
                        />
                      </td>
                    )}
                    {visibleCols.downPaymentPercentage && (
                      <td className="p-[1.5px] border-e border-gray-200">
                        <input
                          value={fDown}
                          onChange={(e) => setFDown(e.target.value)}
                          className="w-full h-full text-xs px-2 border border-transparent focus:border-[#FF6900] rounded-[3px] outline-none"
                        />
                      </td>
                    )}
                    {visibleCols.user && (
                      <td className="p-[1.5px] border-e border-gray-200">
                        <input
                          value={fUser}
                          onChange={(e) => setFUser(e.target.value)}
                          className="w-full h-full text-xs px-2 border border-transparent focus:border-[#FF6900] rounded-[3px] outline-none"
                        />
                      </td>
                    )}
                  </tr>
                )}
              </thead>
              <tbody className="divide-y divide-gray-300">
                {pageRows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-10 text-center text-slate-400">
                      <AlertTriangle className="mx-auto w-10 h-10 text-amber-500 mb-2" />
                      <p className="font-extrabold">
                        {isAr ? 'لا يوجد أية بيانات متاحة.' : 'No data available.'}
                      </p>
                    </td>
                  </tr>
                ) : (
                  pageRows.map((row) => {
                    const isSel = selected.includes(row.id);
                    return (
                      <tr
                        key={row.id}
                        onClick={(e) => toggleSelect(row.id, e)}
                        className={cn(
                          'h-[40px] cursor-pointer border-b border-gray-300',
                          isSel
                            ? 'bg-orange-100/70 hover:bg-orange-200/70'
                            : 'hover:bg-slate-200/80',
                        )}
                      >
                        <td className="w-[36px] p-0 text-center relative customer-action-dropdown border-e border-gray-200">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setMenuId(menuId === row.id ? null : row.id);
                            }}
                            className={cn(
                              'w-[28px] h-[28px] rounded-[4px] flex items-center justify-center mx-auto',
                              menuId === row.id
                                ? 'border border-[#FF6900] text-[#FF6900] bg-orange-50'
                                : 'hover:border-[#FF6900] text-slate-600 hover:text-[#FF6900]',
                            )}
                          >
                            <MoreVertical size={14} />
                          </button>
                          <AnimatePresence>
                            {menuId === row.id && (
                              <motion.div
                                initial={{ opacity: 0, y: -5, scale: 0.95 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: -5, scale: 0.95 }}
                                className="absolute top-full ltr:left-5 rtl:right-5 mt-1 min-w-[180px] bg-white rounded-lg shadow-xl border border-[#1e3a8a]/20 z-[100] py-1"
                              >
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setMenuId(null);
                                    openEdit(row, true);
                                  }}
                                  className="w-full text-start px-4 py-2.5 text-[12.5px] text-[#1e3a8a] hover:bg-orange-50 hover:text-[#f06424] flex items-center gap-2.5 border-b border-[#1e3a8a]/20"
                                >
                                  <Eye size={14} className="text-[#f06424]" />
                                  {isAr ? 'عرض نظام السداد' : 'View Payment System'}
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setMenuId(null);
                                    openEdit(row, false);
                                  }}
                                  className="w-full text-start px-4 py-2.5 text-[12.5px] text-[#1e3a8a] hover:bg-orange-50 hover:text-[#f06424] flex items-center gap-2.5 border-b border-[#1e3a8a]/20"
                                >
                                  <Pencil size={14} className="text-[#f06424]" />
                                  {isAr ? 'تعديل نظام السداد' : 'Edit Payment System'}
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setMenuId(null);
                                    void remove(row);
                                  }}
                                  className="w-full text-start px-4 py-2.5 text-[12.5px] text-rose-600 hover:bg-rose-50 flex items-center gap-2.5"
                                >
                                  <Trash2 size={14} className="text-rose-500" />
                                  {isAr ? 'حذف نظام السداد' : 'Delete Payment System'}
                                </button>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </td>
                        {selected.length > 0 && (
                          <td
                            onClick={(e) => e.stopPropagation()}
                            className="w-[36px] text-center border-e border-gray-200"
                          >
                            <input
                              type="checkbox"
                              checked={isSel}
                              onChange={(e) => toggleSelect(row.id, e)}
                              className="w-4 h-4 rounded accent-[#FF6900]"
                            />
                          </td>
                        )}
                        {visibleCols.id && (
                          <td className="px-3 border-e border-gray-200 text-center font-mono">
                            {row.code}
                          </td>
                        )}
                        {visibleCols.name && (
                          <td className="px-3 border-e border-gray-200 text-start text-slate-800">
                            {row.name}
                            {!row.is_active && (
                              <span className="ms-2 text-[10px] text-slate-400">
                                ({isAr ? 'موقوف' : 'off'})
                              </span>
                            )}
                          </td>
                        )}
                        {visibleCols.installmentInterest && (
                          <td className="px-3 border-e border-gray-200 text-center">
                            {row.installmentInterest}%
                          </td>
                        )}
                        {visibleCols.installmentsCount && (
                          <td className="px-3 border-e border-gray-200 text-center">
                            {row.installmentsCount}
                          </td>
                        )}
                        {visibleCols.downPaymentPercentage && (
                          <td className="px-3 border-e border-gray-200 text-center">
                            {row.downPaymentPercentage}%
                          </td>
                        )}
                        {visibleCols.user && (
                          <td className="px-3 border-e border-gray-200 text-center">{row.user}</td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-3 bg-slate-50/50 min-h-[350px] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mt-4">
            {pageRows.map((row) => (
              <div
                key={row.id}
                className="rounded-lg border border-gray-200 bg-white p-3.5 shadow-sm flex flex-col gap-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="text-sm font-black text-slate-800 truncate">{row.name}</h4>
                    <span className="text-[10px] text-orange-700 font-mono font-bold bg-orange-50 px-1.5 py-0.5 rounded border border-orange-200">
                      {row.code}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openEdit(row)}
                    className="w-7 h-7 rounded border border-gray-200 text-orange-500 flex items-center justify-center"
                  >
                    <Pencil size={13} />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-2 border-t text-center bg-slate-50/50 p-2 rounded-lg">
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold block">
                      {isAr ? 'فائدة' : 'Interest'}
                    </span>
                    <span className="text-xs font-black">{row.installmentInterest}%</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold block">
                      {isAr ? 'أقساط' : 'Count'}
                    </span>
                    <span className="text-xs font-black">{row.installmentsCount}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold block">
                      {isAr ? 'مقدم' : 'Down'}
                    </span>
                    <span className="text-xs font-black">{row.downPaymentPercentage}%</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="px-4 h-[41px] border-t border-black flex flex-col md:flex-row items-center justify-between gap-4 text-xs bg-slate-50/40 rounded-b-lg text-slate-600">
          <div className="flex items-center gap-1.5 font-bold">
            <span>{isAr ? 'عرض' : 'Showing'}</span>
            <span className="font-mono font-black bg-slate-200/50 border border-gray-300 px-2 py-0.5 rounded">
              {pageRows.length}
            </span>
            <span>{isAr ? 'من أصل' : 'of'}</span>
            <span className="font-mono font-black bg-orange-100/50 border border-orange-200 px-2 py-0.5 rounded text-orange-700">
              {sorted.length}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 border border-gray-300 disabled:opacity-40 rounded-lg bg-white h-7 w-7 flex items-center justify-center"
            >
              {isAr ? <ChevronRight size={13} /> : <ChevronLeft size={13} />}
            </button>
            <span className="px-2 font-mono font-black">
              {safePage}/{pageCount}
            </span>
            <button
              type="button"
              disabled={safePage >= pageCount}
              onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
              className="p-1.5 border border-gray-300 disabled:opacity-40 rounded-lg bg-white h-7 w-7 flex items-center justify-center"
            >
              {isAr ? <ChevronLeft size={13} /> : <ChevronRight size={13} />}
            </button>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-bold">{isAr ? 'عرض' : 'Show'}</span>
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="bg-white border border-gray-300 rounded text-xs font-bold w-[40px] h-[28px] text-center"
            >
              {[5, 10, 15, 20, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeModal}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative w-full max-w-4xl bg-white rounded-xl shadow-2xl overflow-hidden border border-gray-200 flex flex-col max-h-[85vh]"
              dir={isAr ? 'rtl' : 'ltr'}
            >
              <div className="bg-[#FF6900] px-4 flex justify-between items-center shrink-0 h-[48px] md:h-[56px] rounded-t-[12px]">
                <div className="flex items-center gap-3">
                  <div className="p-1 bg-white/20 rounded-lg">
                    <Plus className="w-5 h-5 text-white" />
                  </div>
                  <h2 className="text-base md:text-lg font-black text-white">
                    {readOnly
                      ? isAr
                        ? 'عرض نظام السداد'
                        : 'View Payment System'
                      : editing
                        ? isAr
                          ? 'تعديل نظام السداد'
                          : 'Edit Payment System'
                        : isAr
                          ? 'إنشاء نظام سداد جديد'
                          : 'Create New Payment System'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  className="text-white/80 hover:text-white p-1.5 hover:bg-white/10 rounded-full"
                >
                  <XIcon size={20} />
                </button>
              </div>

              <div className="p-4 md:p-6 overflow-y-auto overflow-x-hidden space-y-5 w-full flex-1">
                {error && (
                  <div className="rounded-lg border border-red-200 bg-red-50 text-red-700 text-xs font-bold p-2">
                    {error}
                  </div>
                )}

                <div className="w-full">
                  <label className="block text-[11px] font-extrabold text-[#0b0b0b] mb-1.5">
                    {isAr ? 'اسم نظام السداد' : 'Payment System Name'}{' '}
                    <span className="text-red-500">*</span>
                  </label>
                  <input
                    disabled={readOnly}
                    value={form.name_ar}
                    onChange={(e) => setField('name_ar', e.target.value)}
                    className="w-full h-[35px] border border-gray-300 rounded-lg py-1 px-3 text-xs focus:border-orange-500 outline-none bg-slate-50 focus:bg-white font-bold"
                    placeholder={isAr ? 'أدخل اسم النظام...' : 'Enter system name...'}
                  />
                </div>

                <div className="flex flex-col md:flex-row gap-4 items-end w-full">
                  <div className="w-full md:w-1/3">
                    <label className="block text-[11px] font-extrabold text-[#0b0b0b] mb-1.5">
                      {isAr ? 'عدد الأقساط' : 'Installments Count'}
                    </label>
                    <input
                      disabled={readOnly}
                      type="number"
                      min={1}
                      value={form.default_num_installments}
                      onChange={(e) => setField('default_num_installments', e.target.value)}
                      className="w-full h-[35px] border border-gray-300 rounded-lg py-1 px-3 text-xs focus:border-orange-500 outline-none bg-slate-50 focus:bg-white font-bold"
                      placeholder="0"
                    />
                  </div>
                  <div className="w-full md:w-1/3">
                    <StudioLabeledSelect
                      label={isAr ? 'يحصل القسط كل :' : 'Installment every:'}
                      options={isAr ? ['شهر', 'أسبوع'] : ['Month', 'Week']}
                      value={
                        form.frequency === 'weekly'
                          ? isAr
                            ? 'أسبوع'
                            : 'Week'
                          : isAr
                            ? 'شهر'
                            : 'Month'
                      }
                      onChange={(v: string) => {
                        if (readOnly) return;
                        setField(
                          'frequency',
                          v === 'أسبوع' || v === 'Week' ? 'weekly' : 'monthly',
                        );
                      }}
                      isAr={isAr}
                      placeholder=""
                    />
                  </div>
                  {form.frequency === 'monthly' && (
                    <div className="w-full md:w-1/3 flex items-center gap-2 h-[35px] mb-1">
                      <label className="flex items-center gap-2 cursor-pointer mr-2">
                        <span className="text-[12px] font-bold text-slate-700">
                          {isAr ? 'أخر يوم بالشهر' : 'Last day of month'}
                        </span>
                        <input
                          disabled={readOnly}
                          type="checkbox"
                          checked={form.collect_on_last_day}
                          onChange={(e) => setField('collect_on_last_day', e.target.checked)}
                          className="w-4 h-4 accent-orange-500 rounded"
                        />
                      </label>
                      {!form.collect_on_last_day && (
                        <div className="flex-1 flex items-center gap-2">
                          <span className="text-[12px] font-bold text-slate-700">
                            {isAr ? 'تحصيل يوم :' : 'Collection day:'}
                          </span>
                          <input
                            disabled={readOnly}
                            type="number"
                            min={1}
                            max={28}
                            value={form.collection_day_of_month}
                            onChange={(e) => setField('collection_day_of_month', e.target.value)}
                            className="w-14 h-[35px] border border-gray-300 rounded-lg py-1 px-2 text-xs focus:border-orange-500 outline-none bg-slate-50 font-bold text-center"
                          />
                          <span className="text-[12px] font-bold text-slate-700">
                            {isAr ? 'من كل شهر' : 'of every month'}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex flex-col md:flex-row gap-4 items-end w-full">
                  <div className="w-full md:w-1/3">
                    <label className="block text-[11px] font-extrabold text-[#0b0b0b] mb-1.5">
                      {isAr ? 'نسبة الفوائد المضافة (%)' : 'Added Interest %'}
                    </label>
                    <input
                      disabled={readOnly}
                      type="number"
                      min={0}
                      value={form.interest_rate_percent}
                      onChange={(e) => setField('interest_rate_percent', e.target.value)}
                      className="w-full h-[35px] border border-gray-300 rounded-lg py-1 px-3 text-xs focus:border-orange-500 outline-none bg-slate-50 focus:bg-white font-bold"
                      placeholder="0"
                    />
                  </div>
                  <div className="w-full md:w-2/3">
                    <StudioLabeledSelect
                      label={isAr ? 'نوع الفائدة' : 'Interest Type'}
                      options={
                        isAr
                          ? ['الفوائد على إجمالي الفاتورة', 'الفوائد على المتبقي بعد المقدم']
                          : ['Interest on total invoice', 'Interest on remaining after down payment']
                      }
                      value={
                        form.interest_base === 'after_down_payment'
                          ? isAr
                            ? 'الفوائد على المتبقي بعد المقدم'
                            : 'Interest on remaining after down payment'
                          : isAr
                            ? 'الفوائد على إجمالي الفاتورة'
                            : 'Interest on total invoice'
                      }
                      onChange={(v: string) => {
                        if (readOnly) return;
                        setField(
                          'interest_base',
                          v.includes('متبقي') || v.includes('remaining')
                            ? 'after_down_payment'
                            : 'before_down_payment',
                        );
                      }}
                      isAr={isAr}
                      placeholder=""
                    />
                  </div>
                </div>

                <div className="w-full">
                  <label className="block text-[11px] font-extrabold text-[#0b0b0b] mb-1.5">
                    {isAr
                      ? 'القيمة الافتراضية للمقدم كنسبة من إجمالي الفاتورة (%)'
                      : 'Default Down Payment % of Total'}
                  </label>
                  <input
                    disabled={readOnly}
                    type="number"
                    min={0}
                    max={100}
                    value={form.down_payment_percent}
                    onChange={(e) => setField('down_payment_percent', e.target.value)}
                    className="w-full md:w-1/3 h-[35px] border border-gray-300 rounded-lg py-1 px-3 text-xs focus:border-orange-500 outline-none bg-slate-50 focus:bg-white font-bold"
                    placeholder="0"
                  />
                </div>

                <div className="w-full space-y-4 border-t border-gray-100 pt-4">
                  <div className="flex items-center gap-2 mb-4">
                    <AlertTriangle className="w-4 h-4 text-orange-500" />
                    <h3 className="text-sm font-black text-slate-800">
                      {isAr ? 'فى حاله التاخير يضاف غرامه' : 'In case of delay, a fine is added'}
                    </h3>
                  </div>
                  <div className="bg-slate-50 border border-gray-200 rounded-xl overflow-visible shadow-sm min-h-[120px]">
                    <table className="w-full text-xs">
                      <thead className="bg-slate-100 border-b border-gray-200">
                        <tr>
                          <th className="p-3 text-start font-black text-slate-600">
                            <div className="flex items-center gap-3">
                              <span>{isAr ? 'القواعد' : 'Rules'}</span>
                              {!readOnly && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setForm((f) => ({
                                      ...f,
                                      rules: [...f.rules, newRule(f.rules.length + 1)],
                                    }))
                                  }
                                  className="flex items-center gap-1 px-2 py-0.5 bg-[#ff6900] text-[#f8f4f1] rounded-lg text-[10px] font-black border border-[#f8f3f0] shadow-xs"
                                >
                                  <Plus size={12} strokeWidth={3} />
                                  <span>{isAr ? 'إضافة سطر جديد' : 'Add new row'}</span>
                                </button>
                              )}
                            </div>
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {form.rules.map((rule, idx) => (
                          <tr key={rule.id} className="hover:bg-slate-100/50">
                            <td className="p-3">
                              <div className="flex flex-wrap items-center gap-3">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-slate-700 whitespace-nowrap">
                                    {isAr ? 'تاخير عدد' : 'Delay count'}
                                  </span>
                                  <input
                                    disabled={readOnly}
                                    type="number"
                                    min={1}
                                    value={rule.delay_count}
                                    onChange={(e) =>
                                      updateRule(idx, { delay_count: e.target.value })
                                    }
                                    className="w-12 h-8 border border-gray-300 rounded text-center font-bold outline-none focus:border-orange-500"
                                  />
                                  <span className="font-bold text-slate-700 whitespace-nowrap">
                                    {isAr ? 'قسط يضاف' : 'installment adds'}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <select
                                    disabled={readOnly}
                                    value={rule.fine_type}
                                    onChange={(e) =>
                                      updateRule(idx, {
                                        fine_type: e.target.value as 'percent' | 'fixed',
                                      })
                                    }
                                    className="h-8 px-2 border border-gray-300 rounded font-bold outline-none focus:border-orange-500 text-[11px]"
                                  >
                                    <option value="fixed">{isAr ? 'مبلغ' : 'Amount'}</option>
                                    <option value="percent">{isAr ? 'نسبة' : 'Percentage'}</option>
                                  </select>
                                  <input
                                    disabled={readOnly}
                                    type="number"
                                    min={0}
                                    value={rule.fine_value}
                                    onChange={(e) =>
                                      updateRule(idx, { fine_value: e.target.value })
                                    }
                                    className="w-20 h-8 border border-gray-300 rounded text-center font-bold outline-none focus:border-orange-500"
                                    placeholder="0"
                                  />
                                </div>
                                <div className="flex items-center gap-4 flex-1">
                                  <label className="flex items-center gap-2 cursor-pointer shrink-0">
                                    <input
                                      disabled={readOnly}
                                      type="checkbox"
                                      checked={rule.change_group}
                                      onChange={(e) =>
                                        updateRule(idx, { change_group: e.target.checked })
                                      }
                                      className="w-4 h-4 accent-orange-500 rounded"
                                    />
                                    <span className="font-bold text-slate-700 whitespace-nowrap">
                                      {isAr
                                        ? 'تغيير مجموعه العميل الى : '
                                        : 'Change customer group to: '}
                                    </span>
                                  </label>
                                  {rule.change_group && (
                                    <div className="min-w-[180px]">
                                      <StudioLabeledSelect
                                        label=""
                                        options={groupOptions.map((g) => g.label)}
                                        value={rule.target_group_name}
                                        onChange={(label: string) => {
                                          if (readOnly) return;
                                          const g = groupOptions.find((x) => x.label === label);
                                          updateRule(idx, {
                                            target_group_name: label,
                                            target_group_id: g?.id || '',
                                          });
                                        }}
                                        placeholder={isAr ? 'اختر المجموعة' : 'Select Group'}
                                        isAr={isAr}
                                        triggerClassName="h-8 py-0"
                                      />
                                    </div>
                                  )}
                                </div>
                                {!readOnly && form.rules.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setForm((f) => ({
                                        ...f,
                                        rules: f.rules.filter((r) => r.id !== rule.id),
                                      }))
                                    }
                                    className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="w-full">
                  <div className="w-full md:w-1/2 mb-2">
                    <StudioLabeledSelect
                      label={
                        isAr
                          ? 'اختيار المستخدمين لنظام السداد'
                          : 'Select users for payment system'
                      }
                      options={unusedEmployeeLabels}
                      value=""
                      onChange={(label: string) => {
                        if (readOnly || !label) return;
                        const emp = employeeOptions.find((e) => e.label === label);
                        if (!emp || form.allowed_user_ids.includes(emp.id)) return;
                        setForm((f) => ({
                          ...f,
                          allowed_user_ids: [...f.allowed_user_ids, emp.id],
                          allowed_user_labels: [...f.allowed_user_labels, emp.label],
                        }));
                      }}
                      placeholder={isAr ? 'اختر مستخدم...' : 'Select user...'}
                      isAr={isAr}
                    />
                  </div>
                  {form.allowed_user_labels.length > 0 && (
                    <div className="flex flex-wrap gap-2 p-3 bg-slate-50 border border-gray-200 rounded-lg min-h-[60px]">
                      {form.allowed_user_labels.map((label, i) => (
                        <div
                          key={`${label}-${i}`}
                          className="flex items-center gap-1.5 bg-white border border-orange-200 text-orange-700 px-3 py-1.5 rounded-full text-xs font-bold shadow-sm"
                        >
                          <span>{label}</span>
                          {!readOnly && (
                            <button
                              type="button"
                              onClick={() =>
                                setForm((f) => ({
                                  ...f,
                                  allowed_user_ids: f.allowed_user_ids.filter((_, idx) => idx !== i),
                                  allowed_user_labels: f.allowed_user_labels.filter(
                                    (_, idx) => idx !== i,
                                  ),
                                }))
                              }
                              className="text-orange-400 hover:text-red-500"
                            >
                              <XIcon size={14} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="px-4 py-3 bg-slate-50 border-t border-gray-200 flex justify-start items-center gap-3 w-full rounded-b-[12px] -mx-4 md:-mx-6 mt-2">
                  {!readOnly && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void save()}
                      className="px-8 py-2 rounded-lg text-white bg-[#FF6900] font-black hover:bg-orange-600 shadow-md text-sm h-[38px] min-w-[120px] disabled:opacity-50"
                    >
                      {busy ? (isAr ? 'جاري الحفظ…' : 'Saving…') : isAr ? 'حفظ' : 'Save'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={closeModal}
                    className="px-6 py-2 rounded-lg text-slate-600 bg-white hover:bg-slate-100 border border-gray-300 font-bold text-sm shadow-sm h-[38px] min-w-[100px]"
                  >
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] bg-slate-800 text-white px-6 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-slate-700"
          >
            <CheckCircle2 className="w-5 h-5 text-green-400" />
            <span className="text-sm font-bold">{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Alias used by canvas hosts. */
export { CustomerPaymentSystemsApiTab as CustomerPaymentSystemsTab };
