/* eslint-disable @typescript-eslint/no-explicit-any */
// @ts-nocheck
/**
 * Inventory check (stock count) — real Turso CRUD via /inventory/stock-count/
 * Keeps Kipu orange chrome; replaces Studio-only local state tab.
 */
import React, { useCallback, useEffect, useState } from 'react';
import {
  approveStockCount,
  createStockCount,
  fetchStockCounts,
  updateStockCount,
  type StockCountDto,
} from '@/lib/api/inventory';
import { fetchWarehouses } from '@/lib/api/inventory';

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
  const [warehouseId, setWarehouseId] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [selected, setSelected] = useState<StockCountDto | null>(null);

  const reload = useCallback(async () => {
    const data = await fetchStockCounts();
    setRows(Array.isArray(data) ? data : []);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (!localStorage.getItem('access_token')) {
          setLoading(false);
          return;
        }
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
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  };

  const buildLinesFromProducts = () => {
    const lines: Array<{ variant: string; system_qty: string; counted_qty: string }> = [];
    for (const p of products || []) {
      for (const v of p.variants || []) {
        const vid = v.id || v.variant_id;
        if (!vid) continue;
        const qty = String(v.quantity ?? v.stock_qty ?? 0);
        lines.push({ variant: String(vid), system_qty: qty, counted_qty: qty });
      }
    }
    return lines.slice(0, 200);
  };

  const handleCreate = async () => {
    if (!warehouseId) {
      setError(isAr ? 'اختر مخزناً' : 'Select a warehouse');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const lines = buildLinesFromProducts();
      const payload: Record<string, unknown> = {
        warehouse: warehouseId,
        count_mode: lines.length ? 'filter' : 'filter',
        notes: isAr ? 'جرد من شاشة المنتجات' : 'Count from products screen',
      };
      if (lines.length) payload.lines = lines;
      const created = await createStockCount(payload);
      await reload();
      setSelected(created);
      notify(isAr ? `تم إنشاء الجرد ${created.code}` : `Count ${created.code} created`);
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  const handleApprove = async (id: string) => {
    setBusy(true);
    setError('');
    try {
      await approveStockCount(id);
      await reload();
      notify(isAr ? 'تم اعتماد وتسوية الجرد' : 'Count approved & settled');
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  const saveLineQty = async (countId: string, lineId: string, counted: string) => {
    if (!selected || selected.id !== countId) return;
    setBusy(true);
    setError('');
    try {
      const lines = (selected.lines || []).map((ln) => ({
        id: ln.id,
        counted_qty: ln.id === lineId ? counted : ln.counted_qty,
      }));
      const updated = await updateStockCount(countId, { lines });
      setSelected(updated);
      await reload();
      notify(isAr ? 'تم حفظ الكمية' : 'Quantity saved');
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-4" dir={isAr ? 'rtl' : 'ltr'}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-800">{isAr ? 'جرد الأصناف' : 'Inventory Check'}</h2>
          <p className="text-xs text-slate-500">
            {isAr ? 'مرتبط بقاعدة البيانات — إنشاء واعتماد وتسوية' : 'Turso-backed create / approve / settle'}
          </p>
        </div>
        <span className="text-xs text-slate-500">
          {rows.length} {isAr ? 'جلسة' : 'sessions'}
        </span>
      </div>

      <div className="flex flex-wrap gap-2 items-end border border-slate-100 rounded-lg p-3 bg-slate-50/70">
        <label className="text-xs font-bold text-slate-600 space-y-1 min-w-[200px]">
          <span>{isAr ? 'المخزن' : 'Warehouse'}</span>
          <select
            className="w-full border border-slate-200 rounded-md px-2 py-1.5 text-sm bg-white"
            value={warehouseId}
            onChange={(e) => setWarehouseId(e.target.value)}
          >
            {warehouses.length === 0 && <option value="">{isAr ? 'لا مخازن' : 'No warehouses'}</option>}
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name_ar || w.name_en || w.code}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          disabled={busy || !warehouseId}
          onClick={handleCreate}
          className="h-9 px-4 rounded-md bg-[#FF6900] text-white text-sm font-bold disabled:opacity-50"
        >
          {isAr ? 'إنشاء جرد جديد' : 'Create stock count'}
        </button>
      </div>

      {toast && <p className="text-emerald-600 text-sm font-semibold">{toast}</p>}
      {loading && <p className="text-slate-500 text-sm">{isAr ? 'جاري التحميل…' : 'Loading…'}</p>}
      {error && <p className="text-rose-600 text-sm">{error}</p>}

      {!loading && rows.length === 0 && (
        <p className="text-slate-500 text-sm py-8 text-center">{isAr ? 'لا توجد جلسات جرد' : 'No stock counts yet'}</p>
      )}

      {rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-3 py-2 text-start">{isAr ? 'الكود' : 'Code'}</th>
                <th className="px-3 py-2 text-start">{isAr ? 'المخزن' : 'Warehouse'}</th>
                <th className="px-3 py-2 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                <th className="px-3 py-2 text-start">{isAr ? 'بنود' : 'Lines'}</th>
                <th className="px-3 py-2 text-start">{isAr ? 'إجراءات' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-slate-100">
                  <td className="px-3 py-2 font-mono">{r.code}</td>
                  <td className="px-3 py-2">{r.warehouse_name}</td>
                  <td className="px-3 py-2">{r.status}</td>
                  <td className="px-3 py-2">{r.line_count ?? r.lines?.length ?? 0}</td>
                  <td className="px-3 py-2 space-x-2 rtl:space-x-reverse">
                    <button
                      type="button"
                      className="text-xs font-bold text-sky-600 hover:underline"
                      onClick={() => setSelected(r)}
                    >
                      {isAr ? 'عرض' : 'Open'}
                    </button>
                    {r.status === 'draft' && (
                      <button
                        type="button"
                        disabled={busy}
                        className="text-xs font-bold text-orange-600 hover:underline disabled:opacity-40"
                        onClick={() => handleApprove(r.id)}
                      >
                        {isAr ? 'اعتماد وتسوية' : 'Approve'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <div className="border border-orange-200 rounded-xl p-3 bg-orange-50/30 space-y-2">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-slate-800">
              {selected.code} — {selected.status}
            </h3>
            <button type="button" className="text-xs text-slate-500" onClick={() => setSelected(null)}>
              {isAr ? 'إغلاق' : 'Close'}
            </button>
          </div>
          <div className="max-h-64 overflow-auto">
            <table className="min-w-full text-xs">
              <thead>
                <tr className="text-slate-500">
                  <th className="text-start p-1">{isAr ? 'الصنف' : 'SKU'}</th>
                  <th className="text-start p-1">{isAr ? 'دفتري' : 'Book'}</th>
                  <th className="text-start p-1">{isAr ? 'فعلي' : 'Counted'}</th>
                  <th className="text-start p-1">{isAr ? 'فرق' : 'Δ'}</th>
                </tr>
              </thead>
              <tbody>
                {(selected.lines || []).map((ln) => {
                  const delta = Number(ln.counted_qty) - Number(ln.system_qty);
                  return (
                    <tr key={ln.id} className="border-t border-orange-100">
                      <td className="p-1 font-mono">
                        {ln.product_code || ln.variant}
                      </td>
                      <td className="p-1">{ln.system_qty}</td>
                      <td className="p-1">
                        {selected.status === 'draft' ? (
                          <input
                            className="w-20 border rounded px-1"
                            defaultValue={ln.counted_qty}
                            onBlur={(e) => {
                              if (e.target.value !== String(ln.counted_qty)) {
                                saveLineQty(selected.id, ln.id, e.target.value);
                              }
                            }}
                          />
                        ) : (
                          ln.counted_qty
                        )}
                      </td>
                      <td className={`p-1 font-bold ${delta < 0 ? 'text-rose-600' : delta > 0 ? 'text-emerald-600' : ''}`}>
                        {delta}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default InventoryCheckApiTab;
