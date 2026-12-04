/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useCallback, useEffect, useState } from 'react';
import {
  consignmentApi,
  type ConsignmentCountLine,
  type ConsignmentMovement,
} from '@/lib/api/consignment';
import { fetchWarehouses } from '@/lib/api/inventory';

/** Corporate customer consignment: count sheet + movements ledger — Turso. */
export function CustomerInventoryApiTab({
  lang,
  customers = [],
}: {
  lang: 'ar' | 'en';
  customers?: any[];
  products?: any[];
}) {
  const isAr = lang === 'ar';
  const [customerId, setCustomerId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [lines, setLines] = useState<ConsignmentCountLine[]>([]);
  const [counts, setCounts] = useState<Record<string, string>>({});
  const [totals, setTotals] = useState<any>(null);
  const [movements, setMovements] = useState<ConsignmentMovement[]>([]);
  const [view, setView] = useState<'count' | 'ledger'>('count');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (customers?.[0]?.id && !customerId) setCustomerId(String(customers[0].id));
  }, [customers, customerId]);

  useEffect(() => {
    fetchWarehouses()
      .then((wh) => {
        setWarehouses(Array.isArray(wh) ? wh : []);
        if (wh?.[0]?.id) setWarehouseId(wh[0].id);
      })
      .catch(() => undefined);
  }, []);

  const loadLedger = useCallback(async () => {
    if (!customerId) return;
    const rows = await consignmentApi.movements({ customer: customerId });
    setMovements(Array.isArray(rows) ? rows : []);
  }, [customerId]);

  const loadSheet = async () => {
    if (!customerId) {
      setError(isAr ? 'اختر عميلاً' : 'Select a customer');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const sheet = await consignmentApi.countSheet(customerId, warehouseId || undefined);
      setLines(sheet.lines || []);
      setTotals(sheet.totals || null);
      const init: Record<string, string> = {};
      for (const ln of sheet.lines || []) init[ln.variant_id] = ln.counted_qty || ln.qty_on_hand || '0';
      setCounts(init);
      await loadLedger();
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  const preview = async () => {
    if (!customerId) return;
    setBusy(true);
    setError('');
    try {
      const payload = Object.entries(counts).map(([variant_id, counted_qty]) => ({
        variant_id,
        counted_qty,
      }));
      const result = await consignmentApi.previewCountResult(customerId, payload);
      setLines(result.lines as ConsignmentCountLine[]);
      setTotals(result.totals);
      setToast(isAr ? 'تمت معاينة فروقات الجرد' : 'Count variance previewed');
      setTimeout(() => setToast(''), 2500);
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  const settle = async () => {
    if (!customerId || !warehouseId) {
      setError(isAr ? 'اختر العميل والمخزن' : 'Select customer and warehouse');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const movementLines = Object.entries(counts)
        .filter(([, qty]) => Number(qty) !== 0)
        .map(([variant, quantity]) => ({ variant, quantity: String(quantity) }));
      const movement = await consignmentApi.createMovement({
        movement_type: 'count',
        customer: customerId,
        warehouse: warehouseId,
        lines: movementLines,
      });
      await consignmentApi.approve(movement.id);
      setToast(isAr ? `تم اعتماد الجرد ${movement.code}` : `Count ${movement.code} approved`);
      await loadSheet();
      setTimeout(() => setToast(''), 3000);
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  const returnSurplus = async () => {
    if (!customerId || !warehouseId) return;
    const movementLines = Object.entries(counts)
      .map(([variant, quantity]) => ({ variant, quantity: String(quantity) }))
      .filter((ln) => Number(ln.quantity) > 0)
      .slice(0, 20);
    if (!movementLines.length) {
      setError(isAr ? 'لا كميات للإرجاع' : 'No quantities to return');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const movement = await consignmentApi.createMovement({
        movement_type: 'return',
        customer: customerId,
        warehouse: warehouseId,
        lines: movementLines,
      });
      await consignmentApi.approve(movement.id);
      setToast(isAr ? `تم إرجاع ${movement.code}` : `Return ${movement.code} approved`);
      await loadSheet();
      setTimeout(() => setToast(''), 3000);
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4" dir={isAr ? 'rtl' : 'ltr'}>
      <div className="bg-white border border-gray-300 rounded-[12px] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-800">
            {isAr ? 'جرد منتجات عملاء (منشأة)' : 'Customer product inventory'}
          </h2>
          <div className="flex gap-2">
            <button
              type="button"
              className={`text-xs font-bold px-2 py-1 rounded border ${view === 'count' ? 'bg-orange-50 border-orange-300' : ''}`}
              onClick={() => setView('count')}
            >
              {isAr ? 'ورقة الجرد' : 'Count sheet'}
            </button>
            <button
              type="button"
              className={`text-xs font-bold px-2 py-1 rounded border ${view === 'ledger' ? 'bg-orange-50 border-orange-300' : ''}`}
              onClick={() => {
                setView('ledger');
                loadLedger().catch((e) => setError(e?.message || String(e)));
              }}
            >
              {isAr ? 'كشف الحركات' : 'Movements'}
            </button>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-2 items-end">
          <label className="text-xs font-bold space-y-1">
            <span>{isAr ? 'العميل' : 'Customer'}</span>
            <select
              className="w-full border rounded-md px-2 py-1.5 text-sm"
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
            >
              <option value="">{isAr ? 'اختر…' : 'Select…'}</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.name_ar || c.name || c.name_en}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-bold space-y-1">
            <span>{isAr ? 'المخزن' : 'Warehouse'}</span>
            <select
              className="w-full border rounded-md px-2 py-1.5 text-sm"
              value={warehouseId}
              onChange={(e) => setWarehouseId(e.target.value)}
            >
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name_ar || w.code}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            disabled={busy}
            onClick={loadSheet}
            className="h-9 rounded-md border border-slate-300 text-sm font-bold disabled:opacity-50"
          >
            {isAr ? 'تحميل ورقة الجرد' : 'Load count sheet'}
          </button>
          <button
            type="button"
            disabled={busy || lines.length === 0}
            onClick={settle}
            className="h-9 rounded-md bg-[#FF6900] text-white text-sm font-bold disabled:opacity-50"
          >
            {isAr ? 'اعتماد التسوية' : 'Approve settlement'}
          </button>
        </div>
        {lines.length > 0 && (
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={preview}
              className="text-xs font-bold text-sky-600 hover:underline"
            >
              {isAr ? 'معاينة الفروقات' : 'Preview variances'}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={returnSurplus}
              className="text-xs font-bold text-amber-700 hover:underline"
            >
              {isAr ? 'إرجاع كميات' : 'Return quantities'}
            </button>
          </div>
        )}
        {totals && (
          <p className="text-xs text-slate-500">
            {isAr ? 'رصيد دفتري:' : 'On hand:'} {totals.qty_on_hand} ·{' '}
            {isAr ? 'مباع:' : 'Sold:'} {totals.qty_sold}
          </p>
        )}
        {toast && <p className="text-emerald-600 text-sm font-semibold">{toast}</p>}
        {error && <p className="text-rose-600 text-sm">{error}</p>}
      </div>

      {view === 'ledger' ? (
        <div className="bg-white border border-gray-300 rounded-[12px] overflow-hidden max-h-[480px] overflow-y-auto">
          {movements.length === 0 ? (
            <p className="p-8 text-center text-slate-400 text-sm font-bold">
              {isAr ? 'لا حركات لهذا العميل' : 'No movements for this customer'}
            </p>
          ) : (
            <table className="w-full text-xs">
              <thead className="bg-[#f06424] text-white sticky top-0">
                <tr>
                  <th className="px-2 py-2 text-start">{isAr ? 'الكود' : 'Code'}</th>
                  <th className="px-2 py-2 text-start">{isAr ? 'النوع' : 'Type'}</th>
                  <th className="px-2 py-2 text-start">{isAr ? 'التاريخ' : 'Date'}</th>
                  <th className="px-2 py-2 text-start">{isAr ? 'كمية' : 'Qty'}</th>
                  <th className="px-2 py-2 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                </tr>
              </thead>
              <tbody>
                {movements.map((m) => (
                  <tr key={m.id} className="border-t">
                    <td className="px-2 py-2 font-mono">{m.code}</td>
                    <td className="px-2 py-2">{m.movement_type}</td>
                    <td className="px-2 py-2">{m.movement_date}</td>
                    <td className="px-2 py-2">{m.total_qty}</td>
                    <td className="px-2 py-2">{m.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        <div className="bg-white border border-gray-300 rounded-[12px] overflow-hidden max-h-[480px] overflow-y-auto">
          {lines.length === 0 ? (
            <p className="p-8 text-center text-slate-400 text-sm font-bold">
              {isAr ? 'حمّل ورقة الجرد للبدء' : 'Load a count sheet to begin'}
            </p>
          ) : (
            <table className="w-full text-xs">
              <thead className="bg-[#f06424] text-white sticky top-0">
                <tr>
                  <th className="px-2 py-2 text-start">{isAr ? 'الصنف' : 'SKU'}</th>
                  <th className="px-2 py-2 text-start">{isAr ? 'دفتري' : 'Book'}</th>
                  <th className="px-2 py-2 text-start">{isAr ? 'فعلي' : 'Counted'}</th>
                </tr>
              </thead>
              <tbody>
                {lines.map((ln) => (
                  <tr key={ln.variant_id} className="border-t">
                    <td className="px-2 py-2">
                      <span className="font-mono">{ln.product_code}</span> {ln.product_name}{' '}
                      {ln.size}/{ln.color}
                    </td>
                    <td className="px-2 py-2">{ln.qty_on_hand}</td>
                    <td className="px-2 py-2">
                      <input
                        className="w-20 border rounded px-1"
                        value={counts[ln.variant_id] ?? ''}
                        onChange={(e) =>
                          setCounts((prev) => ({ ...prev, [ln.variant_id]: e.target.value }))
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
