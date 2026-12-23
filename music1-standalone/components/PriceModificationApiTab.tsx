/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  DollarSign,
  Filter,
  Grid,
  List,
  MoreVertical,
  Plus,
  Search,
  Settings,
  Tag,
  X,
} from 'lucide-react';
import {
  applyPriceAdjustment,
  brandsApi,
  classificationsApi,
  fetchPriceAdjustments,
  fetchSeasons,
  fetchSuppliers,
  previewPriceAdjustment,
  productSectionsApi,
  type PriceAdjustmentDto,
  type PriceAdjustmentPreviewRow,
} from '@/lib/api/inventory';
import { whenCanvasAuthReady } from '@/lib/canvas/waitAuth';
import { cn } from '../lib/utils';

type CatalogOpt = { id: string; name_ar: string };
type LineRow = {
  product_id: string;
  code: string;
  name_ar: string;
  current_price: number;
  new_price: number;
};

function formatValue(row: PriceAdjustmentDto, isAr: boolean) {
  const n = Number(row.value) || 0;
  const sign = row.direction === 'decrease' ? '-' : '+';
  if (row.mode === 'percent') return `${sign}${n}%`;
  return `${sign}${n.toLocaleString()} ${isAr ? 'ج.م' : 'EGP'}`;
}

/** Selling-price adjustments — Studio parity + Turso /inventory/price-adjustments/ */
export function PriceModificationApiTab({
  lang,
  products = [],
}: {
  lang: 'ar' | 'en';
  products?: any[];
  setActiveSubTab?: (tab: string) => void;
}) {
  const isAr = lang === 'ar';
  const [rows, setRows] = useState<PriceAdjustmentDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [menuId, setMenuId] = useState<string | null>(null);

  const [individualOpen, setIndividualOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);

  // Individual form
  const [indDirection, setIndDirection] = useState<'increase' | 'decrease'>('increase');
  const [indMode, setIndMode] = useState<'amount' | 'percent'>('amount');
  const [indValue, setIndValue] = useState('0');
  const [indLockValue, setIndLockValue] = useState(true);
  const [indQuery, setIndQuery] = useState('');
  const [indLines, setIndLines] = useState<LineRow[]>([]);
  const [indNotes, setIndNotes] = useState('');

  // Bulk form
  const [bulkDirection, setBulkDirection] = useState<'increase' | 'decrease'>('increase');
  const [bulkMode, setBulkMode] = useState<'amount' | 'percent'>('amount');
  const [bulkValue, setBulkValue] = useState('0');
  const [bulkNotes, setBulkNotes] = useState('');
  const [bulkSupplier, setBulkSupplier] = useState('');
  const [bulkSeason, setBulkSeason] = useState('');
  const [bulkBrand, setBulkBrand] = useState('');
  const [bulkSection, setBulkSection] = useState('');
  const [bulkClassification, setBulkClassification] = useState('');
  const [bulkPreview, setBulkPreview] = useState<PriceAdjustmentPreviewRow[]>([]);
  const [bulkStep, setBulkStep] = useState<'form' | 'preview'>('form');

  const [suppliers, setSuppliers] = useState<CatalogOpt[]>([]);
  const [seasons, setSeasons] = useState<CatalogOpt[]>([]);
  const [brands, setBrands] = useState<CatalogOpt[]>([]);
  const [sections, setSections] = useState<CatalogOpt[]>([]);
  const [classifications, setClassifications] = useState<CatalogOpt[]>([]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  const reload = useCallback(async () => {
    const data = await fetchPriceAdjustments();
    setRows(Array.isArray(data) ? data : []);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const hydrate = async () => {
      try {
        await reload();
        const [sup, sea, br, sec, cls] = await Promise.all([
          fetchSuppliers().catch(() => []),
          fetchSeasons().catch(() => []),
          brandsApi.list().catch(() => []),
          productSectionsApi.list().catch(() => []),
          classificationsApi.list().catch(() => []),
        ]);
        if (cancelled) return;
        setSuppliers(
          (sup || []).map((s: any) => ({
            id: s.id,
            name_ar: s.name_ar || s.name_en || s.code || s.id,
          })),
        );
        setSeasons(
          (sea || []).map((s: any) => ({
            id: s.id,
            name_ar: s.name_ar || s.name_en || s.code || s.id,
          })),
        );
        setBrands(
          (br || []).map((s: any) => ({
            id: s.id,
            name_ar: s.name_ar || s.name_en || s.code || s.id,
          })),
        );
        setSections(
          (sec || []).map((s: any) => ({
            id: s.id,
            name_ar: s.name_ar || s.name_en || s.code || s.id,
          })),
        );
        setClassifications(
          (cls || []).map((s: any) => ({
            id: s.id,
            name_ar: s.name_ar || s.name_en || s.code || s.id,
          })),
        );
      } catch (e: any) {
        if (!cancelled) setError(e?.message || String(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    const stop = whenCanvasAuthReady('mahaly-product-auth-ready', () => {
      void hydrate();
    });
    return () => {
      cancelled = true;
      stop();
    };
  }, [reload]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => {
      const hay = [
        r.code,
        r.created_by_name,
        r.notes,
        r.mode,
        r.direction,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [rows, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const activePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((activePage - 1) * pageSize, activePage * pageSize);

  const productOptions = useMemo(() => {
    const q = indQuery.trim().toLowerCase();
    if (!q) return [];
    return (products || [])
      .filter((p: any) => {
        const blob = [
          p.nameAr,
          p.nameEn,
          p.name_ar,
          p.name_en,
          p.code,
          p.barcode,
          p.sku,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return blob.includes(q);
      })
      .slice(0, 8);
  }, [products, indQuery]);

  const calcNewPrice = (current: number, mode: 'amount' | 'percent', direction: string, value: number) => {
    const delta = mode === 'percent' ? (current * value) / 100 : value;
    const next = direction === 'decrease' ? current - delta : current + delta;
    return Math.max(0, Math.round(next * 100) / 100);
  };

  const addProductLine = (p: any) => {
    const id = String(p.id);
    if (indLines.some((l) => l.product_id === id)) {
      showToast(isAr ? 'الصنف مضاف مسبقاً' : 'Item already added');
      return;
    }
    const current = Number(p.sellPrice ?? p.sale_price ?? p.salePrice ?? 0) || 0;
    const value = Number(indValue) || 0;
    setIndLines((prev) => [
      ...prev,
      {
        product_id: id,
        code: p.code || '',
        name_ar: p.nameAr || p.name_ar || p.nameEn || '',
        current_price: current,
        new_price: calcNewPrice(current, indMode, indDirection, value),
      },
    ]);
    setIndQuery('');
  };

  useEffect(() => {
    if (!indLockValue) return;
    const value = Number(indValue) || 0;
    setIndLines((prev) =>
      prev.map((l) => ({
        ...l,
        new_price: calcNewPrice(l.current_price, indMode, indDirection, value),
      })),
    );
  }, [indValue, indMode, indDirection, indLockValue]);

  const indTotalDelta = indLines.reduce((s, l) => s + (l.new_price - l.current_price), 0);

  const openIndividual = () => {
    setIndDirection('increase');
    setIndMode('amount');
    setIndValue('0');
    setIndLockValue(true);
    setIndQuery('');
    setIndLines([]);
    setIndNotes('');
    setError('');
    setIndividualOpen(true);
  };

  const openBulk = () => {
    setBulkDirection('increase');
    setBulkMode('amount');
    setBulkValue('0');
    setBulkNotes('');
    setBulkSupplier('');
    setBulkSeason('');
    setBulkBrand('');
    setBulkSection('');
    setBulkClassification('');
    setBulkPreview([]);
    setBulkStep('form');
    setError('');
    setBulkOpen(true);
  };

  const saveIndividual = async () => {
    if (!indLines.length) {
      showToast(isAr ? 'أضف صنفاً واحداً على الأقل' : 'Add at least one item');
      return;
    }
    const value = Number(indValue);
    if (!(value > 0)) {
      showToast(isAr ? 'أدخل قيمة تعديل صحيحة' : 'Enter a valid adjustment value');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const created = await applyPriceAdjustment({
        scope: 'card',
        mode: indMode,
        direction: indDirection,
        value: String(value),
        product_ids: indLines.map((l) => l.product_id),
        is_bulk: false,
        notes:
          indNotes.trim() ||
          (isAr ? 'تعديل سعر صنف منفرد' : 'Individual item price change'),
      });
      showToast(
        isAr
          ? `تم حفظ التعديل ${created.code}`
          : `Saved adjustment ${created.code}`,
      );
      setIndividualOpen(false);
      await reload();
    } catch (e: any) {
      setError(e?.body?.detail || e?.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  const runBulkPreview = async () => {
    const value = Number(bulkValue);
    if (!(value > 0)) {
      showToast(isAr ? 'أدخل قيمة تعديل صحيحة' : 'Enter a valid adjustment value');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await previewPriceAdjustment({
        scope: 'card',
        mode: bulkMode,
        direction: bulkDirection,
        value: String(value),
        supplier: bulkSupplier || null,
        season: bulkSeason || null,
        brand: bulkBrand || null,
        section: bulkSection || null,
        classification: bulkClassification || null,
        is_bulk: true,
      });
      setBulkPreview(res.rows || []);
      setBulkStep('preview');
      showToast(
        isAr ? `معاينة: ${res.count} صنف` : `Preview: ${res.count} items`,
      );
    } catch (e: any) {
      setError(e?.body?.detail || e?.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  const saveBulk = async () => {
    const value = Number(bulkValue);
    if (!(value > 0)) return;
    setBusy(true);
    setError('');
    try {
      const created = await applyPriceAdjustment({
        scope: 'card',
        mode: bulkMode,
        direction: bulkDirection,
        value: String(value),
        supplier: bulkSupplier || null,
        season: bulkSeason || null,
        brand: bulkBrand || null,
        section: bulkSection || null,
        classification: bulkClassification || null,
        is_bulk: true,
        notes:
          bulkNotes.trim() ||
          (isAr ? 'تعديل أسعار جماعي حسب الفلاتر المحددة' : 'Bulk price adjustment by filters'),
      });
      showToast(
        isAr
          ? `تم تطبيق ${created.code} على ${created.products_affected} صنف`
          : `Applied ${created.code} to ${created.products_affected} items`,
      );
      setBulkOpen(false);
      await reload();
    } catch (e: any) {
      setError(e?.body?.detail || e?.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  const kindLabel = (r: PriceAdjustmentDto) => {
    const bulk = r.is_bulk ?? r.products_affected > 1;
    return bulk
      ? isAr
        ? 'تعديل مجمع'
        : 'Bulk'
      : isAr
        ? 'تعديل فردي'
        : 'Individual';
  };

  return (
    <div
      className={cn('space-y-5 font-sans', isAr && 'rtl font-[Cairo] text-right')}
      dir={isAr ? 'rtl' : 'ltr'}
    >
      {toast && (
        <div className="fixed bottom-5 left-5 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-xl z-[200] flex items-center gap-2 text-xs font-bold">
          <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
          {toast}
        </div>
      )}

      {/* Header — Studio */}
      <div className="bg-white shadow-sm border border-gray-300 rounded-[8px] h-[76px] pt-[9px] pb-[9px] px-[10px] -mx-[8px]">
        <div className="flex items-center justify-between h-full gap-4">
          <div className="space-y-0.5 overflow-hidden">
            <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate">
              <DollarSign className="w-5 h-5 text-[#FF6900] shrink-0" />
              <span className="truncate">
                {isAr ? 'تعديل اسعار الاصناف' : 'Modify Item Prices'}
              </span>
            </h2>
            <p className="text-[10px] sm:text-xs text-slate-500 truncate">
              {isAr
                ? 'اداره وتعديل اسعار بيع المنتجات والاصناف بشكل فردي او مجمع'
                : 'Manage and modify selling prices individually or in bulk'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openIndividual}
              className="px-3 sm:min-w-[190px] bg-[#FF6900] hover:bg-[#e65c00] text-white font-extrabold rounded-[5px] shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer text-xs h-[32px]"
            >
              <Plus size={16} />
              <span className="hidden sm:inline">
                {isAr ? 'إنشاء تعديل أسعار جديد' : 'Create price edit'}
              </span>
            </button>
            <button
              type="button"
              onClick={openBulk}
              className="px-3 sm:min-w-[190px] bg-[#0a1945] hover:bg-[#14275f] text-white font-extrabold rounded-[5px] shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer text-xs h-[32px]"
            >
              <Plus size={16} />
              <span className="hidden sm:inline">
                {isAr ? 'إنشاء تعديل أسعار مجمع' : 'Create bulk price edit'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="text-sm text-rose-600 font-bold bg-rose-50 border border-rose-100 rounded-xl px-4 py-2">
          {typeof error === 'string' ? error : JSON.stringify(error)}
        </div>
      )}

      {/* Table card */}
      <div className="bg-white border border-slate-200 rounded-[12px] overflow-visible shadow-sm">
        <div className="p-3.5 border-b border-[#eaeff2] bg-slate-50/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="w-[36px] h-[36px] flex items-center justify-center text-[#f06424] bg-white border border-slate-200 rounded-lg cursor-pointer"
              title={isAr ? 'تخصيص الأعمدة' : 'Columns'}
            >
              <Settings size={15} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'table' ? 'cards' : 'table')}
              className="h-[36px] px-3 flex items-center justify-center gap-1.5 bg-white border border-slate-200 rounded-lg font-black text-[11px] text-slate-700 cursor-pointer"
            >
              {viewMode === 'table' ? <Grid size={14} className="text-[#f06424]" /> : <List size={14} className="text-[#f06424]" />}
              <span>{viewMode === 'table' ? (isAr ? 'بطاقات' : 'Cards') : isAr ? 'جدول' : 'Table'}</span>
            </button>
          </div>
          <div className="flex items-center gap-2.5 w-full sm:w-auto flex-1 max-w-md justify-end">
            <button
              type="button"
              className="w-[36px] h-[36px] flex items-center justify-center rounded-lg border bg-white text-orange-500 border-slate-200 cursor-pointer"
              title={isAr ? 'بحث متقدم' : 'Advanced search'}
            >
              <Filter size={15} />
            </button>
            <div className="relative flex-1 flex items-center max-w-[300px]">
              <Search size={14} className="absolute left-3 rtl:right-3 rtl:left-auto text-slate-400 pointer-events-none" />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder={isAr ? 'بحث برقم المستند أو المستخدم...' : 'Search by document no or user...'}
                className="w-full text-xs p-2 pl-8 pr-8 rtl:pr-8 rtl:pl-8 bg-white border border-slate-200 rounded-xl outline-none focus:border-orange-400 h-[36px]"
              />
            </div>
          </div>
        </div>

        {viewMode === 'table' ? (
          <div className="overflow-x-auto max-h-[520px] overflow-y-auto">
            <table className="w-full border-collapse text-right text-xs font-bold text-slate-700">
              <thead className="sticky top-0 z-20">
                <tr className="bg-[#f06424] text-white font-extrabold">
                  <th className="p-3.5 text-center">{isAr ? 'رقم المستند' : 'Document No.'}</th>
                  <th className="p-3.5">{isAr ? 'تاريخ' : 'Date'}</th>
                  <th className="p-3.5">{isAr ? 'المستخدم' : 'User'}</th>
                  <th className="p-3.5 text-center">{isAr ? 'نوع التعديل' : 'Type'}</th>
                  <th className="p-3.5 text-center">{isAr ? 'قيمة التعديل' : 'Value'}</th>
                  <th className="p-3.5 text-center">{isAr ? 'الأصناف' : 'Items'}</th>
                  <th className="p-3.5">{isAr ? 'ملاحظات / البيان' : 'Notes'}</th>
                  <th className="p-3.5 w-[56px]" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      {isAr ? 'جاري التحميل…' : 'Loading…'}
                    </td>
                  </tr>
                ) : pageRows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      {isAr ? 'لا توجد تعديلات أسعار محفوظة' : 'No price adjustments yet'}
                    </td>
                  </tr>
                ) : (
                  pageRows.map((r) => {
                    const bulk = r.is_bulk ?? r.products_affected > 1;
                    const val = formatValue(r, isAr);
                    const positive = r.direction !== 'decrease';
                    return (
                      <tr key={r.id} className="hover:bg-slate-50/50">
                        <td className="p-3.5 text-center font-mono font-black text-orange-600">
                          {r.code}
                        </td>
                        <td className="p-3.5">{(r.created_at || '').slice(0, 10)}</td>
                        <td className="p-3.5 text-slate-600">{r.created_by_name || '—'}</td>
                        <td className="p-3.5 text-center">
                          <span
                            className={cn(
                              'px-2.5 py-1 rounded-[8px] text-[10px] font-black border',
                              bulk
                                ? 'bg-violet-50 text-violet-700 border-violet-200'
                                : 'bg-sky-50 text-sky-700 border-sky-200',
                            )}
                          >
                            {kindLabel(r)}
                          </span>
                        </td>
                        <td
                          className={cn(
                            'p-3.5 text-center font-mono font-black',
                            positive ? 'text-emerald-600' : 'text-rose-600',
                          )}
                        >
                          {val}
                        </td>
                        <td className="p-3.5 text-center">
                          {r.products_affected} {isAr ? 'صنف' : 'items'}
                        </td>
                        <td className="p-3.5 text-slate-500 max-w-[220px] truncate" title={r.notes || ''}>
                          {r.notes || '—'}
                        </td>
                        <td className="p-3.5 text-center relative">
                          <button
                            type="button"
                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-orange-400 cursor-pointer"
                            title={isAr ? 'خيارات المستند' : 'Document options'}
                            onClick={(e) => {
                              e.stopPropagation();
                              setMenuId(menuId === r.id ? null : r.id);
                            }}
                          >
                            <MoreVertical size={15} />
                          </button>
                          {menuId === r.id && (
                            <div className="absolute z-40 top-10 left-1/2 -translate-x-1/2 w-40 bg-white border border-slate-200 rounded-xl shadow-xl p-1.5 text-right">
                              <button
                                type="button"
                                className="w-full px-3 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-50 rounded-lg cursor-pointer"
                                onClick={() => {
                                  setMenuId(null);
                                  showToast(
                                    isAr
                                      ? `المستند ${r.code} — ${r.products_affected} صنف`
                                      : `Document ${r.code} — ${r.products_affected} items`,
                                  );
                                }}
                              >
                                {isAr ? 'عرض' : 'View'}
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {pageRows.map((r) => (
              <div key={r.id} className="border border-slate-200 rounded-2xl p-4 space-y-2">
                <div className="font-mono font-black text-orange-600">{r.code}</div>
                <div className="text-xs text-slate-500">{(r.created_at || '').slice(0, 10)}</div>
                <div className="text-xs font-bold">{kindLabel(r)}</div>
                <div className="text-sm font-black">{formatValue(r, isAr)}</div>
                <div className="text-xs text-slate-500 truncate">{r.notes || '—'}</div>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-slate-100 text-[11px] font-bold text-slate-600">
          <div className="flex items-center gap-2">
            <span>{isAr ? 'عرض' : 'Show'}</span>
            <span className="tabular-nums">
              {pageRows.length} {isAr ? 'من أصل' : 'of'} {filtered.length}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={activePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-2 py-1 border rounded-lg disabled:opacity-40"
              >
                ‹
              </button>
              <span className="px-2">{activePage}</span>
              <button
                type="button"
                disabled={activePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-2 py-1 border rounded-lg disabled:opacity-40"
              >
                ›
              </button>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span>{isAr ? 'عرض:' : 'Per page:'}</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="border border-slate-200 rounded-lg px-2 py-1 bg-white"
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

      {/* Individual modal — Studio */}
      {individualOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-5xl border border-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div
              className="px-5 h-[56px] border-b border-orange-600 bg-orange-500 text-white flex items-center gap-2"
              style={{ direction: isAr ? 'rtl' : 'ltr' }}
            >
              <div className="flex flex-1 items-center gap-2">
                <Tag size={18} />
                <h3 className="text-md font-black">
                  {isAr ? 'تعديل سعر اصناف معينه' : 'Modify specific item prices'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIndividualOpen(false)}
                className="p-1.5 bg-orange-600/50 hover:bg-orange-600/80 rounded-lg cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <div className="overflow-y-auto flex-1 p-5 space-y-4 text-xs font-bold text-slate-700">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end bg-slate-50 border border-slate-200 rounded-2xl p-3">
                <label className="md:col-span-3 space-y-1">
                  <span>{isAr ? 'نوع التعديل' : 'Adjustment type'}</span>
                  <select
                    value={indDirection}
                    onChange={(e) => setIndDirection(e.target.value as any)}
                    className="w-full border border-slate-200 rounded-lg px-2.5 py-2 bg-white"
                  >
                    <option value="increase">{isAr ? 'زياده قيمه الاسعار' : 'Increase prices'}</option>
                    <option value="decrease">{isAr ? 'خفض قيمه الاسعار' : 'Decrease prices'}</option>
                  </select>
                </label>
                <label className="md:col-span-3 space-y-1">
                  <span>{isAr ? 'طريقه احتساب التعديل' : 'Calculation method'}</span>
                  <select
                    value={indMode}
                    onChange={(e) => setIndMode(e.target.value as any)}
                    className="w-full border border-slate-200 rounded-lg px-2.5 py-2 bg-white"
                  >
                    <option value="amount">{isAr ? 'قيمة نقدية ثابتة' : 'Fixed amount'}</option>
                    <option value="percent">{isAr ? 'نسبة مئوية (%)' : 'Percentage (%)'}</option>
                  </select>
                </label>
                <label className="md:col-span-4 space-y-1">
                  <span>{isAr ? 'بحث بالاسم أو الباركود' : 'Search name or barcode'}</span>
                  <div className="relative">
                    <Search size={13} className="absolute left-2.5 rtl:right-2.5 rtl:left-auto top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      value={indQuery}
                      onChange={(e) => setIndQuery(e.target.value)}
                      placeholder={isAr ? 'اكتب اسم الصنف أو الباركود...' : 'Type item name or barcode...'}
                      className="w-full border border-slate-200 rounded-lg pl-8 pr-2 rtl:pr-8 rtl:pl-2 py-2 bg-white"
                    />
                    {productOptions.length > 0 && (
                      <div className="absolute z-30 top-full mt-1 inset-x-0 bg-white border border-slate-200 rounded-xl shadow-xl max-h-48 overflow-y-auto">
                        {productOptions.map((p: any) => (
                          <button
                            key={p.id}
                            type="button"
                            className="w-full text-right px-3 py-2 hover:bg-orange-50 text-[11px] cursor-pointer"
                            onClick={() => addProductLine(p)}
                          >
                            <span className="font-black text-orange-600">{p.code}</span>
                            {' — '}
                            {p.nameAr || p.name_ar || p.nameEn}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </label>
                <label className="md:col-span-2 space-y-1">
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={indLockValue}
                      onChange={(e) => setIndLockValue(e.target.checked)}
                      className="accent-orange-500"
                    />
                    {isAr ? 'تثبيت قيمه التعديل' : 'Lock value'}
                  </span>
                  <input
                    type="number"
                    value={indValue}
                    onChange={(e) => setIndValue(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-2.5 py-2 bg-white text-center"
                  />
                </label>
              </div>

              <div className="border border-dashed border-slate-200 rounded-2xl min-h-[220px] overflow-hidden">
                {indLines.length === 0 ? (
                  <div className="h-[220px] flex flex-col items-center justify-center text-slate-400 gap-2">
                    <Tag size={28} className="opacity-40" />
                    <p className="font-black text-sm">
                      {isAr ? 'لم يتم إضافة أصناف إلى التعديل بعد' : 'No items added yet'}
                    </p>
                    <p className="text-[11px]">
                      {isAr
                        ? 'حدد نوع وطريقة التعديل وابحث عن الصنف لإضافته مباشرة للجدول'
                        : 'Set adjustment type then search and add items'}
                    </p>
                  </div>
                ) : (
                  <table className="w-full text-[11px]">
                    <thead className="bg-slate-100">
                      <tr>
                        <th className="p-2">{isAr ? 'الكود' : 'Code'}</th>
                        <th className="p-2">{isAr ? 'الصنف' : 'Item'}</th>
                        <th className="p-2">{isAr ? 'السعر الحالي' : 'Current'}</th>
                        <th className="p-2">{isAr ? 'السعر الجديد' : 'New'}</th>
                        <th className="p-2" />
                      </tr>
                    </thead>
                    <tbody>
                      {indLines.map((l) => (
                        <tr key={l.product_id} className="border-t">
                          <td className="p-2 font-mono text-orange-600">{l.code}</td>
                          <td className="p-2">{l.name_ar}</td>
                          <td className="p-2">{l.current_price.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}</td>
                          <td className="p-2 font-black text-emerald-600">
                            {l.new_price.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                          </td>
                          <td className="p-2 text-center">
                            <button
                              type="button"
                              className="text-rose-500 cursor-pointer"
                              onClick={() =>
                                setIndLines((prev) => prev.filter((x) => x.product_id !== l.product_id))
                              }
                            >
                              <X size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              <label className="block space-y-1">
                <span>{isAr ? 'ملاحظات / البيان' : 'Notes'}</span>
                <textarea
                  value={indNotes}
                  onChange={(e) => setIndNotes(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 min-h-[64px] bg-white"
                  placeholder={isAr ? 'ملاحظات...' : 'Notes...'}
                />
              </label>
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="text-[11px] font-black text-slate-600">
                <span className="text-[#FF6900]">
                  {isAr ? 'اجمالى قيمه التعديلات :' : 'Total delta:'}{' '}
                  {indTotalDelta.toLocaleString(undefined, { maximumFractionDigits: 2 })}{' '}
                  {isAr ? 'ج.م' : 'EGP'}
                </span>
                <span className="ms-2 text-slate-400">
                  ({isAr ? 'عدد الأصناف:' : 'Items:'} {indLines.length})
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIndividualOpen(false)}
                  className="h-[32px] px-4 border border-slate-200 bg-white rounded-[5px] text-[12px] font-bold cursor-pointer"
                >
                  {isAr ? 'إلغاء ورجوع' : 'Cancel'}
                </button>
                <button
                  type="button"
                  disabled={busy || !indLines.length || !(Number(indValue) > 0)}
                  onClick={() => void saveIndividual()}
                  className="h-[32px] px-5 bg-[#FF6900] hover:bg-[#e05d00] text-white rounded-[5px] text-[12px] font-black disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                >
                  <Check size={14} />
                  {isAr ? 'حفظ' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bulk modal — Studio */}
      {bulkOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-3xl border border-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div
              className="px-5 h-[56px] border-b border-orange-600 bg-orange-500 text-white flex items-center gap-2"
              style={{ direction: isAr ? 'rtl' : 'ltr' }}
            >
              <div className="flex flex-1 items-center gap-2">
                <DollarSign size={18} />
                <h3 className="text-md font-black">
                  {isAr ? 'إنشاء تعديل أسعار مجمع' : 'Create bulk price adjustment'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setBulkOpen(false)}
                className="p-1.5 bg-orange-600/50 hover:bg-orange-600/80 rounded-lg cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <div className="overflow-y-auto flex-1 p-5 space-y-4 text-xs font-bold text-slate-700">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <label className="space-y-1">
                  <span>{isAr ? 'نوع التعديل' : 'Adjustment type'}</span>
                  <select
                    value={bulkDirection}
                    onChange={(e) => setBulkDirection(e.target.value as any)}
                    className="w-full border border-slate-200 rounded-lg px-2.5 py-2 bg-white"
                  >
                    <option value="increase">{isAr ? 'زياده قيمه الاسعار' : 'Increase prices'}</option>
                    <option value="decrease">{isAr ? 'خفض قيمه الاسعار' : 'Decrease prices'}</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span>{isAr ? 'طريقه احتساب التعديل' : 'Calculation method'}</span>
                  <select
                    value={bulkMode}
                    onChange={(e) => setBulkMode(e.target.value as any)}
                    className="w-full border border-slate-200 rounded-lg px-2.5 py-2 bg-white"
                  >
                    <option value="amount">{isAr ? 'قيمة نقدية ثابتة' : 'Fixed amount'}</option>
                    <option value="percent">{isAr ? 'نسبة مئوية (%)' : 'Percentage (%)'}</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span>{isAr ? 'قيمه التعديل' : 'Adjustment value'}</span>
                  <input
                    type="number"
                    value={bulkValue}
                    onChange={(e) => setBulkValue(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-2.5 py-2 bg-white text-center"
                  />
                </label>
              </div>

              <div className="border-t border-slate-100 pt-3 space-y-2">
                <p className="text-[11px] text-slate-500 font-black">
                  {isAr ? 'معاملات الاختيار والفلترة' : 'Selection filters'}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <select value={bulkSupplier} onChange={(e) => setBulkSupplier(e.target.value)} className="border border-slate-200 rounded-lg px-2.5 py-2 bg-white">
                    <option value="">{isAr ? 'اختر المورد' : 'Select supplier'}</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>{s.name_ar}</option>
                    ))}
                  </select>
                  <select value={bulkSection} onChange={(e) => setBulkSection(e.target.value)} className="border border-slate-200 rounded-lg px-2.5 py-2 bg-white">
                    <option value="">{isAr ? 'اختر القسم' : 'Select section'}</option>
                    {sections.map((s) => (
                      <option key={s.id} value={s.id}>{s.name_ar}</option>
                    ))}
                  </select>
                  <select value={bulkSeason} onChange={(e) => setBulkSeason(e.target.value)} className="border border-slate-200 rounded-lg px-2.5 py-2 bg-white">
                    <option value="">{isAr ? 'اختر الموسم' : 'Select season'}</option>
                    {seasons.map((s) => (
                      <option key={s.id} value={s.id}>{s.name_ar}</option>
                    ))}
                  </select>
                  <select value={bulkBrand} onChange={(e) => setBulkBrand(e.target.value)} className="border border-slate-200 rounded-lg px-2.5 py-2 bg-white">
                    <option value="">{isAr ? 'اختر البراند' : 'Select brand'}</option>
                    {brands.map((s) => (
                      <option key={s.id} value={s.id}>{s.name_ar}</option>
                    ))}
                  </select>
                  <select value={bulkClassification} onChange={(e) => setBulkClassification(e.target.value)} className="border border-slate-200 rounded-lg px-2.5 py-2 bg-white md:col-span-2">
                    <option value="">{isAr ? 'اختر مجموعة الصنف' : 'Select classification'}</option>
                    {classifications.map((s) => (
                      <option key={s.id} value={s.id}>{s.name_ar}</option>
                    ))}
                  </select>
                </div>
                <p className="text-[10px] text-slate-400 font-bold leading-relaxed">
                  {isAr
                    ? 'سيتم جلب جميع الأصناف التي تتطابق مع الفلاتر المحددة، إذا لم تقم بتحديد خيارات في فلتر معين، سيتم تجاهله.'
                    : 'All matching items will be loaded. Empty filters are ignored.'}
                </p>
              </div>

              {bulkStep === 'preview' && (
                <div className="border border-slate-200 rounded-2xl overflow-hidden max-h-56 overflow-y-auto">
                  <table className="w-full text-[11px]">
                    <thead className="bg-slate-100 sticky top-0">
                      <tr>
                        <th className="p-2">{isAr ? 'الكود' : 'Code'}</th>
                        <th className="p-2">{isAr ? 'الصنف' : 'Item'}</th>
                        <th className="p-2">{isAr ? 'الحالي' : 'Current'}</th>
                        <th className="p-2">{isAr ? 'الجديد' : 'New'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bulkPreview.map((r) => (
                        <tr key={r.product_id} className="border-t">
                          <td className="p-2 font-mono text-orange-600">{r.code}</td>
                          <td className="p-2">{r.name_ar}</td>
                          <td className="p-2">{r.current_price}</td>
                          <td className="p-2 font-black text-emerald-600">{r.new_price}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <label className="block space-y-1">
                <span>{isAr ? 'ملاحظات / البيان' : 'Notes'}</span>
                <textarea
                  value={bulkNotes}
                  onChange={(e) => setBulkNotes(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 min-h-[56px] bg-white"
                />
              </label>
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBulkOpen(false)}
                className="h-[32px] px-4 border border-slate-200 bg-white rounded-[5px] text-[12px] font-bold cursor-pointer"
              >
                {isAr ? 'إلغاء ورجوع' : 'Cancel'}
              </button>
              {bulkStep === 'preview' ? (
                <button
                  type="button"
                  disabled={busy || !bulkPreview.length}
                  onClick={() => void saveBulk()}
                  className="h-[32px] px-5 bg-[#FF6900] hover:bg-[#e05d00] text-white rounded-[5px] text-[12px] font-black disabled:opacity-50 cursor-pointer"
                >
                  {isAr ? 'تطبيق وحفظ' : 'Apply & save'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busy || !(Number(bulkValue) > 0)}
                  onClick={() => void runBulkPreview()}
                  className="h-[32px] px-5 bg-[#FF6900] hover:bg-[#e05d00] text-white rounded-[5px] text-[12px] font-black disabled:opacity-50 cursor-pointer"
                >
                  {isAr ? 'استعراض' : 'Preview'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
