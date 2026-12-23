/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Inventory check — Studio parity + Turso /inventory/stock-count/
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Filter,
  Grid,
  List,
  MoreVertical,
  Plus,
  Search,
  Settings,
  X,
} from 'lucide-react';
import {
  approveStockCount,
  createStockCount,
  fetchStockBalances,
  fetchStockCount,
  fetchStockCounts,
  fetchWarehouses,
  loadOrderIntoStockCount,
  type StockCountDto,
} from '@/lib/api/inventory';
import { scanOrdersApi } from '@/lib/api/scanOrders';
import { whenCanvasAuthReady } from '@/lib/canvas/waitAuth';
import { cn } from '../lib/utils';

type DraftLine = {
  variant: string;
  product_code: string;
  product_name: string;
  system_qty: number;
  counted_qty: number;
};

function statusLabel(status: string, isAr: boolean) {
  if (status === 'approved') return isAr ? 'تمت التسوية' : 'Settled';
  if (status === 'cancelled') return isAr ? 'ملغى' : 'Cancelled';
  return isAr ? 'معلق كمسودة' : 'Draft pending';
}

function formatVariance(v: number) {
  if (v > 0) return `+${v}`;
  return String(v);
}

export function InventoryCheckApiTab({
  lang,
  products = [],
}: {
  lang: 'ar' | 'en';
  products?: any[];
}) {
  const isAr = lang === 'ar';
  const [rows, setRows] = useState<StockCountDto[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [balances, setBalances] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [menuId, setMenuId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [warehouseId, setWarehouseId] = useState('');
  const [itemQuery, setItemQuery] = useState('');
  const [itemQty, setItemQty] = useState('1');
  const [draftLines, setDraftLines] = useState<DraftLine[]>([]);
  const [orderCode, setOrderCode] = useState('');
  const [created, setCreated] = useState<StockCountDto | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  const reload = useCallback(async () => {
    const data = await fetchStockCounts();
    setRows(Array.isArray(data) ? data : []);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const hydrate = async () => {
      try {
        const [counts, wh] = await Promise.all([
          fetchStockCounts(),
          fetchWarehouses().catch(() => []),
        ]);
        if (cancelled) return;
        setRows(Array.isArray(counts) ? counts : []);
        setWarehouses(Array.isArray(wh) ? wh : []);
        if (wh?.[0]?.id) setWarehouseId(wh[0].id);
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
  }, []);

  useEffect(() => {
    if (!warehouseId) {
      setBalances([]);
      return;
    }
    fetchStockBalances(warehouseId)
      .then((b) => setBalances(Array.isArray(b) ? b : []))
      .catch(() => setBalances([]));
  }, [warehouseId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      [r.code, r.created_by_name, r.warehouse_name, r.notes, r.status]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [rows, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const activePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((activePage - 1) * pageSize, activePage * pageSize);

  const balanceByVariant = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of balances) {
      const vid = String(b.variant || b.variant_id || '');
      if (vid) map.set(vid, Number(b.quantity) || 0);
    }
    return map;
  }, [balances]);

  const productHits = useMemo(() => {
    const q = itemQuery.trim().toLowerCase();
    if (!q) return [];
    const hits: Array<{ variant: string; code: string; name: string; system_qty: number }> = [];
    for (const p of products || []) {
      const blob = [p.nameAr, p.name_ar, p.nameEn, p.code, p.barcode, p.sku]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!blob.includes(q)) continue;
      const variants = Array.isArray(p.variants) && p.variants.length ? p.variants : [{ id: null }];
      for (const v of variants) {
        const vid = String(v.id || v.variant_id || '');
        if (!vid) continue;
        hits.push({
          variant: vid,
          code: p.code || '',
          name: p.nameAr || p.name_ar || p.nameEn || '',
          system_qty: balanceByVariant.get(vid) ?? Number(v.quantity ?? v.stock_qty ?? 0) ?? 0,
        });
      }
    }
    return hits.slice(0, 8);
  }, [products, itemQuery, balanceByVariant]);

  const openCreate = () => {
    setStep(1);
    setItemQuery('');
    setItemQty('1');
    setDraftLines([]);
    setOrderCode('');
    setCreated(null);
    setError('');
    if (!warehouseId && warehouses[0]?.id) setWarehouseId(warehouses[0].id);
    setModalOpen(true);
  };

  const addLine = (hit: { variant: string; code: string; name: string; system_qty: number }) => {
    const qty = Number(itemQty) || 0;
    setDraftLines((prev) => {
      const existing = prev.find((l) => l.variant === hit.variant);
      if (existing) {
        return prev.map((l) =>
          l.variant === hit.variant ? { ...l, counted_qty: l.counted_qty + qty } : l,
        );
      }
      return [
        ...prev,
        {
          variant: hit.variant,
          product_code: hit.code,
          product_name: hit.name,
          system_qty: hit.system_qty,
          counted_qty: qty,
        },
      ];
    });
    setItemQuery('');
    setItemQty('1');
  };

  const totalPieces = draftLines.reduce((s, l) => s + l.counted_qty, 0);

  const goNextFromStep1 = async () => {
    if (!warehouseId) {
      showToast(isAr ? 'اختر المخزن أولاً' : 'Select warehouse first');
      return;
    }
    if (!draftLines.length) {
      showToast(isAr ? 'أضف صنفاً واحداً على الأقل' : 'Add at least one item');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const createdRow = await createStockCount({
        warehouse: warehouseId,
        count_mode: 'filter',
        notes: isAr ? 'جرد من شاشة المنتجات' : 'Count from products screen',
        lines: draftLines.map((l) => ({
          variant: l.variant,
          system_qty: String(l.system_qty),
          counted_qty: String(l.counted_qty),
        })),
      });
      const full = await fetchStockCount(createdRow.id).catch(() => createdRow);
      setCreated(full);
      setStep(2);
      await reload();
    } catch (e: any) {
      setError(e?.body?.detail || e?.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  const loadFromOrder = async () => {
    const code = orderCode.trim();
    if (!code) {
      showToast(isAr ? 'أدخل كود الأوردر' : 'Enter order code');
      return;
    }
    if (!warehouseId) {
      showToast(isAr ? 'اختر المخزن أولاً' : 'Select warehouse first');
      return;
    }
    setBusy(true);
    setError('');
    try {
      let draft = created;
      if (!draft) {
        // Create shell with empty lines not allowed — seed from order via create mode after lookup
        const order = await scanOrdersApi.lookup(code);
        const lines = (order.lines || []).map((ln: any) => ({
          variant: String(ln.variant_id || ln.variant),
          product_code: ln.product_code || '',
          product_name: ln.product_name || '',
          system_qty: balanceByVariant.get(String(ln.variant_id || ln.variant)) ?? 0,
          counted_qty: Number(ln.quantity) || 0,
        })).filter((l: DraftLine) => l.variant);
        if (!lines.length) throw new Error(isAr ? 'الأوردر بدون أصناف' : 'Order has no lines');
        setDraftLines(lines);
        showToast(isAr ? `تم تحميل ${lines.length} صنف من الأوردر` : `Loaded ${lines.length} items`);
      } else {
        const updated = await loadOrderIntoStockCount(draft.id, code);
        setCreated(updated);
        showToast(isAr ? 'تم تحميل الأوردر على الجرد' : 'Order loaded into count');
      }
    } catch (e: any) {
      setError(e?.body?.detail || e?.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  const settle = async () => {
    if (!created) return;
    setBusy(true);
    setError('');
    try {
      await approveStockCount(created.id);
      showToast(isAr ? 'تمت تسوية الجرد بنجاح' : 'Count settled successfully');
      setModalOpen(false);
      await reload();
    } catch (e: any) {
      setError(e?.body?.detail || e?.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  const openExisting = async (row: StockCountDto) => {
    setBusy(true);
    setError('');
    try {
      const full = await fetchStockCount(row.id);
      setCreated(full);
      setWarehouseId(full.warehouse || warehouseId);
      setDraftLines(
        (full.lines || []).map((ln) => ({
          variant: String(ln.variant),
          product_code: ln.product_code || '',
          product_name: ln.product_name || '',
          system_qty: Number(ln.system_qty) || 0,
          counted_qty: Number(ln.counted_qty) || 0,
        })),
      );
      setStep(full.status === 'draft' ? 2 : 3);
      setModalOpen(true);
    } catch (e: any) {
      setError(e?.body?.detail || e?.message || String(e));
    } finally {
      setBusy(false);
      setMenuId(null);
    }
  };

  const compareLines = created?.lines?.length
    ? created.lines.map((ln) => ({
        id: ln.id,
        code: ln.product_code || '',
        name: ln.product_name || '',
        system: Number(ln.system_qty) || 0,
        counted: Number(ln.counted_qty) || 0,
        delta: (Number(ln.counted_qty) || 0) - (Number(ln.system_qty) || 0),
      }))
    : draftLines.map((l) => ({
        id: l.variant,
        code: l.product_code,
        name: l.product_name,
        system: l.system_qty,
        counted: l.counted_qty,
        delta: l.counted_qty - l.system_qty,
      }));

  const varianceTotal = Number(created?.total_variance_value || 0);

  return (
    <div className={cn('space-y-5 font-sans', isAr && 'rtl font-[Cairo] text-right')} dir={isAr ? 'rtl' : 'ltr'}>
      {toast && (
        <div className="fixed bottom-5 left-5 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-xl z-[200] flex items-center gap-2 text-xs font-bold">
          <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
          {toast}
        </div>
      )}

      <div className="bg-white shadow-sm border border-gray-300 rounded-[8px] h-[76px] pt-[9px] pb-[9px] px-[10px] -mx-[8px]">
        <div className="flex items-center justify-between h-full gap-4">
          <div className="space-y-0.5 overflow-hidden">
            <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate">
              <ClipboardList className="w-5 h-5 text-[#FF6900] shrink-0" />
              <span className="truncate">{isAr ? 'جرد الأصناف' : 'Inventory Check'}</span>
            </h2>
            <p className="text-[10px] sm:text-xs text-slate-500 truncate">
              {isAr ? 'اداره عمليات جرد الاصناف وتسويه الفروقات' : 'Manage stock counts and settle variances'}
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="px-3 sm:min-w-[170px] bg-[#FF6900] hover:bg-[#e65c00] text-white font-extrabold rounded-[5px] shadow-md flex items-center justify-center gap-1.5 cursor-pointer text-xs h-[32px]"
          >
            <Plus size={16} />
            <span className="hidden sm:inline">{isAr ? 'إضافة جرد جديد' : 'Add new count'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="text-sm text-rose-600 font-bold bg-rose-50 border border-rose-100 rounded-xl px-4 py-2">
          {typeof error === 'string' ? error : JSON.stringify(error)}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-[12px] overflow-visible shadow-sm">
        <div className="p-3.5 border-b border-[#eaeff2] bg-slate-50/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3.5">
          <div className="flex items-center gap-2">
            <button type="button" className="w-[36px] h-[36px] flex items-center justify-center text-[#f06424] bg-white border border-slate-200 rounded-lg cursor-pointer">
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
            <button type="button" className="w-[36px] h-[36px] flex items-center justify-center rounded-lg border bg-white text-orange-500 border-slate-200 cursor-pointer">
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
                placeholder={isAr ? 'بحث برقم الجرد، أو المستخدم...' : 'Search by count no or user...'}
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
                  <th className="p-3.5">{isAr ? 'التاريخ' : 'Date'}</th>
                  <th className="p-3.5 text-center">{isAr ? 'رقم الجرد' : 'Count No.'}</th>
                  <th className="p-3.5">{isAr ? 'اسم المستخدم' : 'User'}</th>
                  <th className="p-3.5 text-center">{isAr ? 'قيمة الفروقات' : 'Variance'}</th>
                  <th className="p-3.5 text-center">{isAr ? 'حالة الجرد' : 'Status'}</th>
                  <th className="p-3.5 w-[56px]" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      {isAr ? 'جاري التحميل…' : 'Loading…'}
                    </td>
                  </tr>
                ) : pageRows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      {isAr ? 'لا توجد جلسات جرد' : 'No stock counts yet'}
                    </td>
                  </tr>
                ) : (
                  pageRows.map((r) => {
                    const v = Number(r.total_variance_value || 0);
                    return (
                      <tr key={r.id} className="hover:bg-slate-50/50">
                        <td className="p-3.5">{(r.created_at || '').slice(0, 10)}</td>
                        <td className="p-3.5 text-center font-mono font-black text-orange-600">{r.code}</td>
                        <td className="p-3.5 text-slate-600">{r.created_by_name || '—'}</td>
                        <td
                          className={cn(
                            'p-3.5 text-center font-mono font-black',
                            v > 0 ? 'text-emerald-600' : v < 0 ? 'text-rose-600' : 'text-slate-700',
                          )}
                        >
                          {formatVariance(v)}
                        </td>
                        <td className="p-3.5 text-center">
                          <span
                            className={cn(
                              'px-2.5 py-1 rounded-[8px] text-[10px] font-black border',
                              r.status === 'approved'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : r.status === 'cancelled'
                                  ? 'bg-slate-50 text-slate-600 border-slate-200'
                                  : 'bg-amber-50 text-amber-700 border-amber-200',
                            )}
                          >
                            {statusLabel(r.status, isAr)}
                          </span>
                        </td>
                        <td className="p-3.5 text-center relative">
                          <button
                            type="button"
                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-orange-400 cursor-pointer"
                            title={isAr ? 'خيارات الإذن' : 'Options'}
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
                                onClick={() => void openExisting(r)}
                              >
                                {isAr ? 'عرض / متابعة' : 'Open'}
                              </button>
                              {r.status === 'draft' && (
                                <button
                                  type="button"
                                  className="w-full px-3 py-2 text-[11px] font-bold text-emerald-700 hover:bg-emerald-50 rounded-lg cursor-pointer"
                                  onClick={() => {
                                    setMenuId(null);
                                    void approveStockCount(r.id)
                                      .then(() => {
                                        showToast(isAr ? 'تمت التسوية' : 'Settled');
                                        return reload();
                                      })
                                      .catch((e: any) => setError(e?.message || String(e)));
                                  }}
                                >
                                  {isAr ? 'اعتماد وتسوية' : 'Approve'}
                                </button>
                              )}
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
              <button
                key={r.id}
                type="button"
                onClick={() => void openExisting(r)}
                className="border border-slate-200 rounded-2xl p-4 space-y-2 text-right cursor-pointer hover:border-orange-300"
              >
                <div className="font-mono font-black text-orange-600">{r.code}</div>
                <div className="text-xs text-slate-500">{(r.created_at || '').slice(0, 10)}</div>
                <div className="text-xs font-bold">{statusLabel(r.status, isAr)}</div>
                <div className="text-sm font-black">{formatVariance(Number(r.total_variance_value || 0))}</div>
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-slate-100 text-[11px] font-bold text-slate-600">
          <div>
            {isAr ? 'عرض' : 'Show'} {pageRows.length} {isAr ? 'من أصل' : 'of'} {filtered.length}
          </div>
          <div className="flex items-center gap-2">
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="border border-slate-200 rounded-lg px-2 py-1 bg-white"
            >
              {[5, 10, 20, 50].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
            <span>{isAr ? 'لكل صفحة' : 'per page'}</span>
            <button type="button" disabled={activePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="px-2 py-1 border rounded-lg disabled:opacity-40">
              ‹
            </button>
            <span>{activePage}</span>
            <button type="button" disabled={activePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="px-2 py-1 border rounded-lg disabled:opacity-40">
              ›
            </button>
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-5xl border border-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            <div
              className="px-5 h-[56px] border-b border-orange-600 bg-orange-500 text-white flex items-center gap-2"
              style={{ direction: isAr ? 'rtl' : 'ltr' }}
            >
              <div className="flex flex-1 items-center gap-2">
                <ClipboardList size={18} />
                <h3 className="text-md font-black">{isAr ? 'انشاء جرد اصناف جديد' : 'Create new inventory count'}</h3>
              </div>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5 bg-orange-600/50 hover:bg-orange-600/80 rounded-lg cursor-pointer">
                <X size={15} />
              </button>
            </div>

            {/* Steps */}
            <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap gap-2 text-[11px] font-black">
              {[
                { n: 1, ar: 'ادخل الجرد الفعلى للاصناف', en: 'Enter physical counts' },
                { n: 2, ar: 'مقارنه الارصده الفعليه بالدفترى', en: 'Compare to book balance' },
                { n: 3, ar: 'تسويه الفروقات والحفظ', en: 'Settle & save' },
              ].map((s) => (
                <div
                  key={s.n}
                  className={cn(
                    'flex items-center gap-2 px-3 py-2 rounded-xl border',
                    step === s.n
                      ? 'bg-[#FF6900] text-white border-orange-600'
                      : 'bg-slate-50 text-slate-600 border-slate-200',
                  )}
                >
                  <span className={cn('w-5 h-5 rounded-full flex items-center justify-center text-[10px]', step === s.n ? 'bg-white text-[#FF6900]' : 'bg-white border')}>
                    {s.n}
                  </span>
                  <span>{isAr ? s.ar : s.en}</span>
                </div>
              ))}
            </div>

            <div className="overflow-y-auto flex-1 p-5 space-y-4 text-xs font-bold text-slate-700">
              {step === 1 && (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                    <label className="md:col-span-3 space-y-1">
                      <span>{isAr ? 'المخزن' : 'Warehouse'}</span>
                      <select
                        value={warehouseId}
                        onChange={(e) => setWarehouseId(e.target.value)}
                        className="w-full border border-slate-200 rounded-lg px-2.5 py-2 bg-white"
                      >
                        {warehouses.map((w) => (
                          <option key={w.id} value={w.id}>
                            {w.name_ar || w.name_en || w.code}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="md:col-span-5 space-y-1">
                      <span>{isAr ? 'بحث بالباركود أو اسم الصنف' : 'Search barcode / name'}</span>
                      <div className="relative">
                        <Search size={13} className="absolute left-2.5 rtl:right-2.5 rtl:left-auto top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          value={itemQuery}
                          onChange={(e) => setItemQuery(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && productHits[0]) {
                              e.preventDefault();
                              addLine(productHits[0]);
                            }
                          }}
                          placeholder={isAr ? 'اكتب اسم الصنف أو الباركود ثم اضغط Enter...' : 'Type name/barcode then Enter...'}
                          className="w-full border border-slate-200 rounded-lg pl-8 pr-2 rtl:pr-8 rtl:pl-2 py-2 bg-white"
                        />
                        {productHits.length > 0 && (
                          <div className="absolute z-30 top-full mt-1 inset-x-0 bg-white border border-slate-200 rounded-xl shadow-xl max-h-48 overflow-y-auto">
                            {productHits.map((h) => (
                              <button
                                key={h.variant}
                                type="button"
                                className="w-full text-right px-3 py-2 hover:bg-orange-50 text-[11px] cursor-pointer"
                                onClick={() => addLine(h)}
                              >
                                <span className="font-black text-orange-600">{h.code}</span>
                                {' — '}
                                {h.name}
                                <span className="text-slate-400 ms-2">({h.system_qty})</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </label>
                    <label className="md:col-span-2 space-y-1">
                      <span>{isAr ? 'الكمية' : 'Qty'}</span>
                      <input
                        type="number"
                        value={itemQty}
                        onChange={(e) => setItemQty(e.target.value)}
                        className="w-full border border-slate-200 rounded-lg px-2.5 py-2 bg-white text-center"
                      />
                    </label>
                    <div className="md:col-span-2 flex flex-col gap-1">
                      <span className="opacity-0">.</span>
                      <div className="flex gap-1">
                        <input
                          value={orderCode}
                          onChange={(e) => setOrderCode(e.target.value)}
                          placeholder={isAr ? 'كود أوردر' : 'Order code'}
                          className="flex-1 border border-slate-200 rounded-lg px-2 py-2 bg-white text-[11px]"
                        />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void loadFromOrder()}
                          className="h-[34px] px-2 rounded-lg bg-[#FF6900] text-white text-[10px] font-black disabled:opacity-50 cursor-pointer whitespace-nowrap"
                          title={isAr ? 'تحميل الاصناف من اوردر' : 'Load from order'}
                        >
                          {isAr ? 'من أوردر' : 'Order'}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="border border-dashed border-slate-200 rounded-2xl min-h-[240px] overflow-hidden">
                    {draftLines.length === 0 ? (
                      <div className="h-[240px] flex flex-col items-center justify-center text-slate-400 gap-2 px-4 text-center">
                        <ClipboardList size={28} className="opacity-40" />
                        <p className="font-black text-sm">{isAr ? 'لم يتم إدخال أصناف جرد بعد' : 'No count lines yet'}</p>
                        <p className="text-[11px]">
                          {isAr
                            ? 'ابحث عن الصنف بالباركود أو الاسم، أو اضغط زر «ادخال الاصناف من اوردر»'
                            : 'Search by barcode/name or load from a scan order'}
                        </p>
                      </div>
                    ) : (
                      <table className="w-full text-[11px]">
                        <thead className="bg-slate-100">
                          <tr>
                            <th className="p-2">{isAr ? 'الكود' : 'Code'}</th>
                            <th className="p-2">{isAr ? 'الصنف' : 'Item'}</th>
                            <th className="p-2">{isAr ? 'دفتري' : 'Book'}</th>
                            <th className="p-2">{isAr ? 'فعلي' : 'Counted'}</th>
                            <th className="p-2" />
                          </tr>
                        </thead>
                        <tbody>
                          {draftLines.map((l) => (
                            <tr key={l.variant} className="border-t">
                              <td className="p-2 font-mono text-orange-600">{l.product_code}</td>
                              <td className="p-2">{l.product_name}</td>
                              <td className="p-2">{l.system_qty}</td>
                              <td className="p-2">
                                <input
                                  type="number"
                                  value={l.counted_qty}
                                  onChange={(e) =>
                                    setDraftLines((prev) =>
                                      prev.map((x) =>
                                        x.variant === l.variant
                                          ? { ...x, counted_qty: Number(e.target.value) || 0 }
                                          : x,
                                      ),
                                    )
                                  }
                                  className="w-20 border rounded px-1 text-center"
                                />
                              </td>
                              <td className="p-2 text-center">
                                <button
                                  type="button"
                                  className="text-rose-500 cursor-pointer"
                                  onClick={() => setDraftLines((prev) => prev.filter((x) => x.variant !== l.variant))}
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
                </>
              )}

              {step === 2 && (
                <div className="space-y-3">
                  <p className="text-[11px] text-slate-500">
                    {created?.code ? `${isAr ? 'رقم الجرد' : 'Count'}: ${created.code}` : ''}
                  </p>
                  <div className="border border-slate-200 rounded-2xl overflow-hidden max-h-[360px] overflow-y-auto">
                    <table className="w-full text-[11px]">
                      <thead className="bg-[#f06424] text-white sticky top-0">
                        <tr>
                          <th className="p-2">{isAr ? 'الكود' : 'Code'}</th>
                          <th className="p-2">{isAr ? 'الصنف' : 'Item'}</th>
                          <th className="p-2">{isAr ? 'دفتري' : 'Book'}</th>
                          <th className="p-2">{isAr ? 'فعلي' : 'Counted'}</th>
                          <th className="p-2">{isAr ? 'الفرق' : 'Δ'}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {compareLines.map((l) => (
                          <tr key={l.id} className="border-t">
                            <td className="p-2 font-mono text-orange-600">{l.code}</td>
                            <td className="p-2">{l.name}</td>
                            <td className="p-2">{l.system}</td>
                            <td className="p-2 font-black">{l.counted}</td>
                            <td
                              className={cn(
                                'p-2 font-black',
                                l.delta > 0 ? 'text-emerald-600' : l.delta < 0 ? 'text-rose-600' : '',
                              )}
                            >
                              {formatVariance(l.delta)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4 text-center py-8">
                  <Check className="w-12 h-12 text-emerald-500 mx-auto" />
                  <h4 className="text-base font-black text-slate-800">
                    {isAr ? 'جاهز لتسوية الفروقات والحفظ' : 'Ready to settle variances'}
                  </h4>
                  <p className="text-sm text-slate-500">
                    {created?.code} — {isAr ? 'قيمة الفروقات' : 'Variance'}:{' '}
                    <span
                      className={cn(
                        'font-black',
                        varianceTotal > 0 ? 'text-emerald-600' : varianceTotal < 0 ? 'text-rose-600' : '',
                      )}
                    >
                      {formatVariance(varianceTotal)} {isAr ? 'ج.م' : 'EGP'}
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-400 max-w-md mx-auto">
                    {isAr
                      ? 'سيتم اعتماد الجرد وإنشاء أذون الإضافة/الصرف اللازمة لتسوية الأرصدة.'
                      : 'Approving will settle balances via addition/disbursement vouchers as needed.'}
                  </p>
                </div>
              )}
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="text-[11px] font-black text-slate-600">
                {step === 1 ? (
                  <>
                    {isAr ? 'إجمالي عدد القطع :' : 'Total pcs:'} {totalPieces}{' '}
                    <span className="text-slate-400">
                      ({isAr ? 'الأصناف:' : 'Items:'} {draftLines.length})
                    </span>
                  </>
                ) : (
                  <span>
                    {isAr ? 'قيمة الفروقات:' : 'Variance:'} {formatVariance(varianceTotal)}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (step === 1) setModalOpen(false);
                    else setStep((s) => Math.max(1, s - 1));
                  }}
                  className="h-[32px] px-4 border border-orange-200 text-[#FF6900] bg-white rounded-[5px] text-[12px] font-bold cursor-pointer flex items-center gap-1"
                >
                  {isAr ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
                  {isAr ? 'إلغاء ورجوع' : step === 1 ? 'Cancel' : 'Back'}
                </button>
                {step < 3 ? (
                  <button
                    type="button"
                    disabled={busy || (step === 1 && !draftLines.length)}
                    onClick={() => {
                      if (step === 1) void goNextFromStep1();
                      else setStep(3);
                    }}
                    className="h-[32px] px-5 bg-[#FF6900] hover:bg-[#e05d00] text-white rounded-[5px] text-[12px] font-black disabled:opacity-50 cursor-pointer flex items-center gap-1"
                  >
                    {isAr ? 'التالي' : 'Next'}
                    {isAr ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busy || !created || created.status !== 'draft'}
                    onClick={() => void settle()}
                    className="h-[32px] px-5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-[5px] text-[12px] font-black disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                  >
                    <Check size={14} />
                    {isAr ? 'تسوية وحفظ' : 'Settle & save'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default InventoryCheckApiTab;
