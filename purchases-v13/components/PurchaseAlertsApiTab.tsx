/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useCallback, useEffect, useState } from 'react';
import { fetchReorderAlerts, type ReorderAlertItem } from '@/lib/api/reorderAlerts';
import { createOrdersFromReorder } from '@/lib/api/purchaseOrders';

/** Reorder alerts from Turso + create POs from selected lines. */
export function PurchaseAlertsApiTab({ lang }: { lang: 'ar' | 'en' }) {
  const isAr = lang === 'ar';
  const [items, setItems] = useState<ReorderAlertItem[]>([]);
  const [seasonName, setSeasonName] = useState('');
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [warning, setWarning] = useState('');

  const reload = useCallback(async () => {
    const res = await fetchReorderAlerts();
    setItems(Array.isArray(res.items) ? res.items : []);
    setSeasonName(res.season_name || '');
    setWarning(res.warning || '');
    const init: Record<string, boolean> = {};
    for (const it of res.items || []) init[it.product_id] = true;
    setSelected(init);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (!localStorage.getItem('access_token')) {
          setLoading(false);
          return;
        }
        await reload();
      } catch (e: any) {
        if (!cancelled) setError(e?.message || String(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reload]);

  const createOrders = async () => {
    const lines = items
      .filter((it) => selected[it.product_id])
      .map((it) => ({
        product_id: it.product_id,
        quantity_ordered: it.suggested_order_qty || null,
      }));
    if (!lines.length) {
      setError(isAr ? 'اختر أصنافاً' : 'Select products');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const result = await createOrdersFromReorder(lines);
      setToast(
        isAr
          ? `تم إنشاء ${result.count} أمر شراء`
          : `Created ${result.count} purchase order(s)`,
      );
      await reload();
      setTimeout(() => setToast(''), 3000);
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4" dir={isAr ? 'rtl' : 'ltr'}>
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-800">
            {isAr ? 'تنبيهات إعادة الطلب' : 'Reorder alerts'}
          </h2>
          <p className="text-xs text-slate-500">
            {seasonName
              ? isAr
                ? `الموسم: ${seasonName}`
                : `Season: ${seasonName}`
              : isAr
                ? 'من قاعدة البيانات'
                : 'From Turso'}
          </p>
        </div>
        <button
          type="button"
          disabled={busy || items.length === 0}
          onClick={createOrders}
          className="h-9 px-4 rounded-md bg-[#FF6900] text-white text-sm font-bold disabled:opacity-50"
        >
          {isAr ? 'إنشاء أوامر شراء' : 'Create purchase orders'}
        </button>
      </div>
      {toast && <p className="text-emerald-600 text-sm font-semibold">{toast}</p>}
      {error && <p className="text-rose-600 text-sm">{error}</p>}
      {warning && <p className="text-amber-600 text-sm">{warning}</p>}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <p className="p-6 text-sm text-slate-500">{isAr ? 'جاري التحميل…' : 'Loading…'}</p>
        ) : items.length === 0 ? (
          <p className="p-8 text-center text-slate-400 text-sm font-bold">
            {isAr ? 'لا توجد تنبيهات حالياً' : 'No reorder alerts'}
          </p>
        ) : (
          <table className="w-full text-xs">
            <thead className="bg-[#f06424] text-white">
              <tr>
                <th className="px-2 py-2" />
                <th className="px-2 py-2 text-start">{isAr ? 'الصنف' : 'Product'}</th>
                <th className="px-2 py-2 text-start">{isAr ? 'المورد' : 'Supplier'}</th>
                <th className="px-2 py-2 text-start">{isAr ? 'متبقي' : 'Remain'}</th>
                <th className="px-2 py-2 text-start">{isAr ? 'عتبة' : 'Threshold'}</th>
                <th className="px-2 py-2 text-start">{isAr ? 'مقترح' : 'Suggested'}</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it) => (
                <tr key={it.product_id} className="border-t">
                  <td className="px-2 py-2">
                    <input
                      type="checkbox"
                      checked={!!selected[it.product_id]}
                      onChange={(e) =>
                        setSelected((prev) => ({ ...prev, [it.product_id]: e.target.checked }))
                      }
                    />
                  </td>
                  <td className="px-2 py-2">
                    <span className="font-mono">{it.product_code}</span> {it.product_name}
                  </td>
                  <td className="px-2 py-2">{it.supplier_name}</td>
                  <td className="px-2 py-2">{it.remaining_qty}</td>
                  <td className="px-2 py-2">{it.threshold_qty}</td>
                  <td className="px-2 py-2 font-bold">{it.suggested_order_qty}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
