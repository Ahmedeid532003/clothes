import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Settings,
  List,
  Grid,
  X,
  ChevronLeft,
  ChevronRight,
  GripVertical,
  Eye,
  Edit2,
  Trash2,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';
import { ExportDataButton } from './ui/ExportDataButton';

export type AccountColumn = {
  key: string;
  labelAr: string;
  labelEn: string;
  align?: 'start' | 'center' | 'end';
  render: (row: any) => React.ReactNode;
};

type Props = {
  lang: 'ar' | 'en';
  rows: any[];
  columns: AccountColumn[];
  searchKeys: string[];
  searchPlaceholderAr: string;
  searchPlaceholderEn: string;
  onToast: (msg: string) => void;
  onView?: (row: any) => void;
  onEdit?: (row: any) => void;
  onDelete?: (row: any) => void;
  rowIdKey?: string;
  /** Optional extra action rendered inside the GripVertical menu (e.g. Collect) */
  extraActions?: (row: any) => React.ReactNode;
};

export function AccountDataTable({
  lang,
  rows,
  columns,
  searchKeys,
  searchPlaceholderAr,
  searchPlaceholderEn,
  onToast,
  onView,
  onEdit,
  onDelete,
  rowIdKey = 'id',
  extraActions,
}: Props) {
  const isAr = lang === 'ar';
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [columnSettingsOpen, setColumnSettingsOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

  const defaultVisible = useMemo(
    () => Object.fromEntries(columns.map((c) => [c.key, true])) as Record<string, boolean>,
    [columns],
  );
  const [visibleColumns, setVisibleColumns] = useState(defaultVisible);
  const [tempVisibleColumns, setTempVisibleColumns] = useState(defaultVisible);

  useEffect(() => {
    setVisibleColumns(defaultVisible);
    setTempVisibleColumns(defaultVisible);
  }, [defaultVisible]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('.account-action-dropdown')) {
        setActiveDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      searchKeys.some((key) => String(row[key] ?? '').toLowerCase().includes(q)),
    );
  }, [rows, search, searchKeys]);

  useEffect(() => {
    setPage(1);
  }, [search, filtered.length, pageSize]);

  const totalPages = Math.ceil(filtered.length / pageSize) || 1;
  const activePage = Math.min(page, totalPages);
  const start = (activePage - 1) * pageSize;
  const end = Math.min(start + pageSize, filtered.length);
  const paginated = filtered.slice(start, start + pageSize);
  const activeColumns = columns.filter((c) => visibleColumns[c.key]);

  return (
    <div className="bg-white border border-gray-300 rounded-lg overflow-visible shadow-sm relative -mx-[8px]">
      <div className="p-[5px] h-[43px] border-b border-[#eaeff2] bg-slate-50/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3.5 w-full rounded-t-lg overflow-visible relative z-40">
        <div className="flex items-center gap-2 w-full md:w-auto h-full" dir="ltr">
          <button
            type="button"
            onClick={() => setViewMode(viewMode === 'table' ? 'cards' : 'table')}
            className="h-8 px-3 flex items-center justify-center gap-2 bg-white border border-gray-300 rounded-lg hover:border-orange-400 hover:text-orange-500 text-slate-600 transition-all cursor-pointer active:scale-95 font-black text-[11px] shadow-sm shrink-0"
          >
            {viewMode === 'table' ? (
              <>
                <Grid size={14} className="text-[#f06424]" />
                <span className="hidden sm:inline">{isAr ? 'بطاقات' : 'Cards'}</span>
              </>
            ) : (
              <>
                <List size={14} className="text-[#f06424]" />
                <span className="hidden sm:inline">{isAr ? 'جدول' : 'Table'}</span>
              </>
            )}
          </button>

          <div className="flex items-center h-8 shrink-0">
            <ExportDataButton lang={lang} hideText onToast={onToast} data={rows} />
          </div>

          <div className="relative flex items-center h-8 shrink-0">
            <button
              type="button"
              onClick={() => {
                setTempVisibleColumns({ ...visibleColumns });
                setColumnSettingsOpen(!columnSettingsOpen);
              }}
              className="w-8 h-8 flex items-center justify-center text-orange-500 bg-white border border-gray-300 hover:border-orange-400 hover:bg-orange-50 rounded-lg shadow-sm transition-all cursor-pointer active:scale-95"
              title={isAr ? 'تخصيص الأعمدة' : 'Columns'}
            >
              <Settings size={15} />
            </button>
            {columnSettingsOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setColumnSettingsOpen(false)} />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: -10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  className="absolute mt-2 top-full left-0 w-48 bg-white rounded-lg border border-gray-300 shadow-2xl z-50 overflow-visible"
                >
                  <div className="px-3 py-2 border-b border-gray-200 flex justify-between items-center bg-white rounded-t-lg rtl:flex-row-reverse">
                    <button type="button" onClick={() => setColumnSettingsOpen(false)} className="text-slate-400 hover:text-slate-600">
                      <X size={12} />
                    </button>
                    <h4 className="font-bold text-[#1e293b] text-[11px]">{isAr ? 'اختر الأعمدة' : 'Choose Columns'}</h4>
                  </div>
                  <div className="p-1.5 space-y-0 max-h-72 overflow-y-auto text-start rtl:text-right bg-white">
                    {columns.map((col) => (
                      <label key={col.key} className="flex items-center gap-3 hover:bg-slate-50 p-1.5 rounded-md cursor-pointer select-none">
                        <GripVertical size={12} className="text-gray-400 shrink-0" />
                        <input
                          type="checkbox"
                          checked={tempVisibleColumns[col.key] ?? false}
                          onChange={(e) =>
                            setTempVisibleColumns({ ...tempVisibleColumns, [col.key]: e.target.checked })
                          }
                          className="h-[14px] w-[14px] rounded-[4px] border-2 border-gray-300"
                        />
                        <span className="text-[#334155] font-bold text-[10px] flex-1">
                          {isAr ? col.labelAr : col.labelEn}
                        </span>
                      </label>
                    ))}
                  </div>
                  <div className="p-2 border-t border-gray-200 flex items-center justify-end gap-2 bg-white rounded-b-lg">
                    <button
                      type="button"
                      onClick={() => setColumnSettingsOpen(false)}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[10px] font-bold"
                    >
                      {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setVisibleColumns({ ...tempVisibleColumns });
                        setColumnSettingsOpen(false);
                      }}
                      className="px-2.5 py-1 bg-[#2563eb] hover:bg-blue-700 text-white rounded-lg text-[10px] font-bold"
                    >
                      {isAr ? 'تطبيق' : 'Apply'}
                    </button>
                  </div>
                </motion.div>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto flex-1 max-w-md justify-end">
          <div className="relative flex-1 flex items-center max-w-[300px]">
            <Search size={14} className="absolute left-3 rtl:right-3 rtl:left-auto text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? searchPlaceholderAr : searchPlaceholderEn}
              className="w-full text-xs p-2 pl-8 pr-8 rtl:pr-8 rtl:pl-8 bg-white border border-gray-300 rounded-[8px] outline-none focus:border-orange-400 transition h-[32px] font-bold"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3 rtl:left-3 rtl:right-auto top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-orange-500"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>
      </div>

      {viewMode === 'table' ? (
        <div className="overflow-x-auto relative bg-white min-h-[280px]">
          <table className="w-full text-left rtl:text-right border-collapse text-xs font-bold text-slate-700">
            <thead className="sticky top-0 z-20">
              <tr className="bg-[#f06424] text-white font-extrabold border-b border-orange-600">
                {activeColumns.map((col) => (
                  <th
                    key={col.key}
                    className={cn(
                      'p-3.5 h-[35.5px]',
                      col.align === 'center' && 'text-center',
                      col.align === 'end' && 'text-end',
                      (!col.align || col.align === 'start') && 'text-start',
                    )}
                  >
                    {isAr ? col.labelAr : col.labelEn}
                  </th>
                ))}
                <th className="p-3.5 h-[35.5px] text-center min-w-[100px]">{isAr ? 'خيارات' : 'Options'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-300">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={activeColumns.length + 1} className="p-10 text-center text-slate-400">
                    {isAr ? 'لا توجد بيانات' : 'No data'}
                  </td>
                </tr>
              ) : (
                paginated.map((row) => {
                  const id = String(row[rowIdKey]);
                  return (
                    <tr key={id} className="hover:bg-slate-50 border-b border-gray-300">
                      {activeColumns.map((col) => (
                        <td
                          key={col.key}
                          className={cn(
                            'p-3',
                            col.align === 'center' && 'text-center',
                            col.align === 'end' && 'text-end',
                          )}
                        >
                          {col.render(row)}
                        </td>
                      ))}
                      <td className="p-3 text-center">
                        <div className="relative inline-flex account-action-dropdown">
                          <button
                            type="button"
                            onClick={() => setActiveDropdown(activeDropdown === id ? null : id)}
                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-gray-300 bg-white hover:border-orange-400 hover:text-orange-500 text-slate-500"
                          >
                            <GripVertical size={14} />
                          </button>
                          {activeDropdown === id && (
                            <div className="absolute top-full mt-1 end-0 z-40 w-36 bg-white border border-gray-300 rounded-lg shadow-xl overflow-hidden">
                              {extraActions?.(row)}
                              {onView && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onView(row);
                                    setActiveDropdown(null);
                                  }}
                                  className="w-full px-3 py-2 text-[11px] font-bold flex items-center gap-2 hover:bg-orange-50 text-slate-700"
                                >
                                  <Eye size={12} /> {isAr ? 'عرض' : 'View'}
                                </button>
                              )}
                              {onEdit && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onEdit(row);
                                    setActiveDropdown(null);
                                  }}
                                  className="w-full px-3 py-2 text-[11px] font-bold flex items-center gap-2 hover:bg-orange-50 text-slate-700"
                                >
                                  <Edit2 size={12} /> {isAr ? 'تعديل' : 'Edit'}
                                </button>
                              )}
                              {onDelete && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDelete(row);
                                    setActiveDropdown(null);
                                  }}
                                  className="w-full px-3 py-2 text-[11px] font-bold flex items-center gap-2 hover:bg-red-50 text-red-600"
                                >
                                  <Trash2 size={12} /> {isAr ? 'حذف' : 'Delete'}
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 min-h-[280px]">
          {paginated.map((row) => (
            <div key={String(row[rowIdKey])} className="border border-gray-300 rounded-xl p-4 bg-white shadow-sm hover:border-orange-300 transition">
              {activeColumns.slice(0, 4).map((col) => (
                <div key={col.key} className="flex justify-between gap-2 py-1 border-b border-slate-100 last:border-0">
                  <span className="text-[10px] text-slate-400 font-bold">{isAr ? col.labelAr : col.labelEn}</span>
                  <span className="text-[11px] font-black text-slate-700 text-end">{col.render(row)}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      <div className="px-4 h-[41px] border-t border-black flex items-center justify-between text-xs bg-slate-50/40 font-bold text-slate-600">
        <div className="flex items-center gap-3">
          <span>
            {isAr
              ? `عرض ${filtered.length === 0 ? 0 : start + 1} - ${end} من أصل ${filtered.length}`
              : `Showing ${filtered.length === 0 ? 0 : start + 1} - ${end} of ${filtered.length}`}
          </span>
          <select
            value={pageSize}
            onChange={(e) => setPageSize(Number(e.target.value))}
            className="h-7 border border-gray-300 rounded-lg bg-white px-1 text-[10px] font-bold outline-none"
          >
            {[5, 10, 15, 20, 50].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={activePage === 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="h-7 w-7 border border-gray-300 rounded-lg bg-white disabled:opacity-40 flex items-center justify-center"
          >
            {isAr ? <ChevronRight size={13} /> : <ChevronLeft size={13} />}
          </button>
          <span className="px-2">
            {activePage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={activePage === totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="h-7 w-7 border border-gray-300 rounded-lg bg-white disabled:opacity-40 flex items-center justify-center"
          >
            {isAr ? <ChevronLeft size={13} /> : <ChevronRight size={13} />}
          </button>
        </div>
      </div>
    </div>
  );
}
