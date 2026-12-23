import React, { useEffect, useMemo, useState } from 'react';
import {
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
  type LucideIcon,
} from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';
import { ExportDataButton } from './ui/ExportDataButton';
import { AccountMovementModal, type Movement } from './AccountMovementModal';
import { whenCanvasAuthReady } from '@/lib/canvas/waitAuth';

export type Lang = 'ar' | 'en';

export type FieldDef =
  | {
      key: string;
      labelAr: string;
      labelEn: string;
      kind: 'text' | 'number';
      required?: boolean;
      searchable?: boolean;
      filterable?: boolean;
      mono?: boolean;
      balance?: boolean;
      placeholderAr?: string;
      placeholderEn?: string;
      formOnly?: boolean;
      tableOnly?: boolean;
    }
  | {
      key: string;
      labelAr: string;
      labelEn: string;
      kind: 'select';
      required?: boolean;
      searchable?: boolean;
      filterable?: boolean;
      options: { value: string; labelAr: string; labelEn: string }[];
      formOnly?: boolean;
      tableOnly?: boolean;
    };

export type StudioLedgerConfig<T extends { id: string; balance?: number; [key: string]: unknown }> = {
  icon: LucideIcon;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  addLabelAr: string;
  addLabelEn: string;
  editTitleAr: string;
  editTitleEn: string;
  addTitleAr: string;
  addTitleEn: string;
  emptyAr: string;
  emptyEn: string;
  deleteConfirmAr: string;
  deleteConfirmEn: string;
  savedAddAr: string;
  savedAddEn: string;
  savedEditAr: string;
  savedEditEn: string;
  movementLabelAr: string;
  movementLabelEn: string;
  movementTitleAr: string;
  movementTitleEn: string;
  cardTitleKey: keyof T & string;
  fields: FieldDef[];
  initialRows: T[];
  idPrefix: string;
  buildMovements: (row: T, isAr: boolean) => Movement[];
  newRowDefaults?: Partial<T>;
  renderCellExtra?: (row: T, key: string, isAr: boolean) => React.ReactNode | null;
  /** Optional Turso/API hooks — when set, add/edit/delete wait for backend success. */
  loadRows?: () => Promise<T[]>;
  persistRow?: (row: T, isNew: boolean) => Promise<T>;
  deleteRow?: (id: string) => Promise<void>;
  /** عند الإضافة: املأ حقل code تلقائياً (قابل للتعديل). */
  suggestCode?: () => Promise<string>;
};

function money(n: number) {
  return `${n.toLocaleString('ar-EG', { minimumFractionDigits: 2 })} ج.م`;
}

export function StudioLedgerTab<T extends { id: string; balance?: number; [key: string]: unknown }>({
  lang,
  config,
}: {
  lang: Lang;
  config: StudioLedgerConfig<T>;
}) {
  const isAr = lang === 'ar';
  const {
    icon: Icon,
    fields,
    initialRows,
    cardTitleKey,
    idPrefix,
    buildMovements,
    newRowDefaults,
    loadRows,
    persistRow,
    deleteRow,
  } = config;

  const tableFields = fields.filter((f) => !f.formOnly);
  const formFields = fields.filter((f) => !f.tableOnly);

  const [toast, setToast] = useState<string | null>(null);
  const [rows, setRows] = useState<T[]>(initialRows);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [menuId, setMenuId] = useState<string | null>(null);
  const [movementFor, setMovementFor] = useState<T | null>(null);
  const [editing, setEditing] = useState<T | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [headerFilter, setHeaderFilter] = useState(false);
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [columns, setColumns] = useState(
    tableFields.map((f) => ({
      key: f.key,
      label: isAr ? f.labelAr : f.labelEn,
      visible: true,
    })),
  );

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    if (!loadRows) return;
    let cancelled = false;
    const run = async () => {
      try {
        const data = await loadRows();
        if (!cancelled) setRows(data);
      } catch (err) {
        console.error(err);
        if (!cancelled) {
          notify(
            isAr ? 'تعذر تحميل البيانات من الخادم' : 'Failed to load data from server',
          );
        }
      }
    };
    // انتظر JWT من الصفحة الأم قبل التحميل (iframe) — وإلا تبقى القائمة فارغة
    const stop = whenCanvasAuthReady('mahaly-accounts-auth-ready', () => {
      void run();
    });
    return () => {
      cancelled = true;
      stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadRows]);

  const ensureCanvasAuth = async (): Promise<boolean> => {
    try {
      if (localStorage.getItem('access_token')) return true;
    } catch {
      /* ignore */
    }
    try {
      window.parent?.postMessage({ type: 'accounts-v13-ready' }, window.location.origin);
    } catch {
      /* ignore */
    }
    await new Promise((r) => setTimeout(r, 500));
    try {
      return Boolean(localStorage.getItem('access_token'));
    } catch {
      return false;
    }
  };

  const resetHeaderFilters = () => {
    const next: Record<string, string> = {};
    tableFields.forEach((f) => {
      if (f.filterable !== false && !('balance' in f && f.balance)) next[f.key] = '';
    });
    setFilters(next);
  };

  const filtered = useMemo(() => {
    return rows.filter((row) => {
      if (search.trim()) {
        const q = search.toLowerCase().trim();
        const hit = tableFields.some((f) => {
          if (f.searchable === false) return false;
          const val = String(row[f.key] ?? '').toLowerCase();
          return val.includes(q);
        });
        if (!hit) return false;
      }
      for (const f of tableFields) {
        const fv = filters[f.key];
        if (fv && !String(row[f.key] ?? '').toLowerCase().includes(fv.toLowerCase())) return false;
      }
      return true;
    });
  }, [rows, search, filters, tableFields]);

  const visibleCols = useMemo(() => columns.filter((c) => c.visible), [columns]);

  const openAdd = () => {
    setEditing(null);
    const next: Record<string, string> = {};
    formFields.forEach((f) => {
      if (f.kind === 'select' && f.options[0]) next[f.key] = f.options[0].value;
      else next[f.key] = '';
    });
    if (newRowDefaults) {
      Object.entries(newRowDefaults).forEach(([k, v]) => {
        if (v != null) next[k] = String(v);
      });
    }
    setForm(next);
    setModalOpen(true);
    if (config.suggestCode && formFields.some((f) => f.key === 'code')) {
      void config
        .suggestCode()
        .then((code) => {
          if (!code) return;
          setForm((prev) => ({ ...prev, code: prev.code?.trim() ? prev.code : code }));
        })
        .catch(() => {
          /* keep empty — backend can still auto-assign */
        });
    }
  };

  const openEdit = (row: T) => {
    setEditing(row);
    const next: Record<string, string> = {};
    formFields.forEach((f) => {
      next[f.key] = String(row[f.key] ?? '');
    });
    setForm(next);
    setModalOpen(true);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    for (const f of formFields) {
      if (f.required && !String(form[f.key] ?? '').trim()) return;
    }
    if (saving) return;
    const isNew = !editing;
    const patch: Record<string, unknown> = editing
      ? { ...editing }
      : { id: `${idPrefix}${Date.now()}`, balance: 0 };
    formFields.forEach((f) => {
      patch[f.key] = f.kind === 'number' ? Number(form[f.key] || 0) : form[f.key];
    });
    const draft = patch as T;
    setSaving(true);
    try {
      if (persistRow && !(await ensureCanvasAuth())) {
        throw new Error(
          isAr
            ? 'انتهت الجلسة أو لم يُحفظ توكن الدخول. أعد تسجيل الدخول ثم حاول الحفظ.'
            : 'Session expired or auth token missing. Sign in again and retry.',
        );
      }
      const saved = persistRow ? await persistRow(draft, isNew) : draft;
      if (isNew) {
        setRows((prev) => [...prev.filter((r) => r.id !== saved.id), saved]);
        notify(isAr ? config.savedAddAr : config.savedAddEn);
      } else {
        setRows((prev) => prev.map((r) => (r.id === editing!.id || r.id === saved.id ? saved : r)));
        notify(isAr ? config.savedEditAr : config.savedEditEn);
      }
      setModalOpen(false);
    } catch (err) {
      console.error(err);
      notify(
        isAr
          ? `تعذر الحفظ: ${err instanceof Error ? err.message : String(err)}`
          : `Save failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (id: string) => {
    const { confirmDelete } = await import('@/components/ui/confirm-dialog');
    const ok = await confirmDelete(isAr ? config.deleteConfirmAr : config.deleteConfirmEn, { isAr });
    if (!ok) return;
    try {
      if (deleteRow) await deleteRow(id);
      setRows((prev) => prev.filter((r) => r.id !== id));
      notify(isAr ? 'تم الحذف بنجاح' : 'Deleted successfully');
    } catch (err) {
      console.error(err);
      notify(
        isAr
          ? `تعذر الحذف: ${err instanceof Error ? err.message : String(err)}`
          : `Delete failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  };

  const renderCell = (row: T, key: string) => {
    const extra = config.renderCellExtra?.(row, key, isAr);
    if (extra != null) return extra;
    const field = tableFields.find((f) => f.key === key);
    const raw = row[key];
    if (field && 'balance' in field && field.balance) {
      return <span className="font-mono text-emerald-600 font-bold text-sm">{money(Number(raw ?? 0))}</span>;
    }
    if (field?.kind === 'select') {
      const opt = field.options.find((o) => o.value === raw);
      return opt ? (isAr ? opt.labelAr : opt.labelEn) : String(raw ?? '');
    }
    if (field?.mono) return <span className="font-mono">{String(raw ?? '')}</span>;
    return String(raw ?? '');
  };

  const actionMenu = (row: T) =>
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
          <span>{isAr ? config.movementLabelAr : config.movementLabelEn}</span>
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
              <Icon className="w-5 h-5 text-[#FF6900] shrink-0" />
              <span className="truncate">{isAr ? config.titleAr : config.titleEn}</span>
            </h2>
            <p className="text-[10px] sm:text-xs text-slate-500 truncate">
              {isAr ? config.subtitleAr : config.subtitleEn}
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
                {isAr ? config.addLabelAr : config.addLabelEn}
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
                        className="text-red-500 hover:text-red-700 cursor-pointer inline-flex items-center justify-center"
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
                    {visibleCols.map((c) => {
                      const field = tableFields.find((f) => f.key === c.key);
                      const isBal = field && 'balance' in field && field.balance;
                      return (
                        <td key={c.key} className="p-[1.5px] border-e border-gray-200">
                          {isBal || field?.filterable === false ? (
                            <div className="h-[34px]" />
                          ) : (
                            <input
                              type="text"
                              value={filters[c.key] || ''}
                              onChange={(e) => setFilters((prev) => ({ ...prev, [c.key]: e.target.value }))}
                              placeholder={isAr ? 'بحث...' : 'Search...'}
                              className="w-full h-[34px] px-2 text-xs rounded-[3px] bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white focus:outline-none"
                            />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                )}
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white font-bold text-slate-700">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={visibleCols.length + 1} className="p-10 text-center text-slate-400">
                      {isAr ? config.emptyAr : config.emptyEn}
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
                          {renderCell(row, c.key)}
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
                    {String(row[cardTitleKey] ?? '')}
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
                        <span>{isAr ? config.movementLabelAr : config.movementLabelEn}</span>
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
                  {tableFields
                    .filter((f) => f.key !== cardTitleKey)
                    .map((f) => (
                      <div
                        key={f.key}
                        className={cn(
                          'flex justify-between gap-2',
                          'balance' in f && f.balance && 'pt-2 border-t border-slate-100',
                        )}
                      >
                        <span className="text-slate-400 shrink-0">
                          {isAr ? f.labelAr : f.labelEn}:
                        </span>
                        <span
                          className={cn(
                            'font-bold text-end',
                            'balance' in f && f.balance
                              ? 'font-mono font-black text-emerald-600 text-sm'
                              : 'text-slate-800',
                          )}
                        >
                          {'balance' in f && f.balance
                            ? money(Number(row[f.key] ?? 0))
                            : f.kind === 'select'
                              ? (() => {
                                  const opt = f.options.find((o) => o.value === row[f.key]);
                                  return opt ? (isAr ? opt.labelAr : opt.labelEn) : String(row[f.key] ?? '');
                                })()
                              : String(row[f.key] ?? '')}
                        </span>
                      </div>
                    ))}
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
                <Icon size={20} className="text-white" />
                <h3 className="font-black text-white text-[15px] sm:text-[16px]">
                  {editing
                    ? isAr
                      ? config.editTitleAr
                      : config.editTitleEn
                    : isAr
                      ? config.addTitleAr
                      : config.addTitleEn}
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
                {formFields.map((f) => (
                  <div key={f.key}>
                    <label className="block text-slate-700 mb-1.5">
                      {isAr ? f.labelAr : f.labelEn}:
                    </label>
                    {f.kind === 'select' ? (
                      <select
                        value={form[f.key] || ''}
                        onChange={(e) => setForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
                        className="w-full h-[38px] px-3 border border-gray-300 rounded-[8px] focus:outline-none focus:border-[#FF6900] bg-white"
                      >
                        {f.options.map((o) => (
                          <option key={o.value} value={o.value}>
                            {isAr ? o.labelAr : o.labelEn}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={f.kind === 'number' ? 'number' : 'text'}
                        required={!!f.required}
                        value={form[f.key] || ''}
                        onChange={(e) => setForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
                        placeholder={isAr ? f.placeholderAr : f.placeholderEn}
                        className={cn(
                          'w-full h-[38px] px-3 border border-gray-300 rounded-[8px] focus:outline-none focus:border-[#FF6900]',
                          f.mono && 'font-mono',
                        )}
                      />
                    )}
                  </div>
                ))}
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
        <AccountMovementModal
          lang={lang}
          icon={Icon}
          titleAr={config.movementTitleAr}
          titleEn={config.movementTitleEn}
          subtitle={`${String(movementFor[cardTitleKey] ?? '')} (${String((movementFor as Record<string, unknown>).employeeName ?? movementFor.id)})`}
          balance={Number(movementFor.balance ?? 0)}
          movements={buildMovements(movementFor, isAr)}
          onClose={() => setMovementFor(null)}
        />
      )}
    </div>
  );
}
