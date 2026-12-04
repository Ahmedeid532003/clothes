/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useCallback, useEffect, useState } from 'react';
import {
  applyPriceAdjustment,
  fetchPriceAdjustments,
  previewPriceAdjustment,
  type PriceAdjustmentDto,
} from '@/lib/api/inventory';

/** Selling-price adjustments — Turso via /inventory/price-adjustments/ */
export function PriceModificationApiTab({ lang }: { lang: 'ar' | 'en'; products?: any[] }) {
  const isAr = lang === 'ar';
  const [rows, setRows] = useState<PriceAdjustmentDto[]>([]);
  const [mode, setMode] = useState<'percent' | 'fixed'>('percent');
  const [direction, setDirection] = useState<'increase' | 'decrease'>('decrease');
  const [value, setValue] = useState('10');
  const [previewCount, setPreviewCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const reload = useCallback(async () => {
    const data = await fetchPriceAdjustments();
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

  const payload = () => ({
    scope: 'card',
    mode,
    direction,
    value: String(Number(value) || 0),
  });

  const runPreview = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await previewPriceAdjustment(payload());
      setPreviewCount(res.count || 0);
      setToast(
        isAr
          ? `معاينة: ${res.count} منتج`
          : `Preview: ${res.count} products`,
      );
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  const apply = async () => {
    setBusy(true);
    setError('');
    try {
      const created = await applyPriceAdjustment(payload());
      setToast(
        isAr
          ? `تم تطبيق التعديل ${created.code} — ${created.products_affected} منتج`
          : `Applied ${created.code} — ${created.products_affected} products`,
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
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
        <h2 className="text-base font-bold text-slate-800">
          {isAr ? 'تعديل أسعار البيع' : 'Modify selling prices'}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-2 items-end">
          <label className="text-xs font-bold space-y-1">
            <span>{isAr ? 'النوع' : 'Mode'}</span>
            <select
              className="w-full border rounded-md px-2 py-1.5 text-sm"
              value={mode}
              onChange={(e) => setMode(e.target.value as 'percent' | 'fixed')}
            >
              <option value="percent">{isAr ? 'نسبة %' : 'Percent'}</option>
              <option value="fixed">{isAr ? 'مبلغ ثابت' : 'Fixed'}</option>
            </select>
          </label>
          <label className="text-xs font-bold space-y-1">
            <span>{isAr ? 'الاتجاه' : 'Direction'}</span>
            <select
              className="w-full border rounded-md px-2 py-1.5 text-sm"
              value={direction}
              onChange={(e) => setDirection(e.target.value as 'increase' | 'decrease')}
            >
              <option value="decrease">{isAr ? 'تخفيض' : 'Decrease'}</option>
              <option value="increase">{isAr ? 'زيادة' : 'Increase'}</option>
            </select>
          </label>
          <label className="text-xs font-bold space-y-1">
            <span>{isAr ? 'القيمة' : 'Value'}</span>
            <input
              className="w-full border rounded-md px-2 py-1.5 text-sm"
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </label>
          <button
            type="button"
            disabled={busy}
            onClick={runPreview}
            className="h-9 rounded-md border border-slate-300 text-sm font-bold disabled:opacity-50"
          >
            {isAr ? 'معاينة' : 'Preview'}
          </button>
          <button
            type="button"
            disabled={busy || !(Number(value) > 0)}
            onClick={apply}
            className="h-9 rounded-md bg-[#FF6900] text-white text-sm font-bold disabled:opacity-50"
          >
            {isAr ? 'تطبيق وحفظ' : 'Apply & save'}
          </button>
        </div>
        {previewCount > 0 && (
          <p className="text-xs text-slate-500">
            {isAr ? 'منتجات متأثرة (معاينة):' : 'Affected (preview):'} {previewCount}
          </p>
        )}
        {toast && <p className="text-emerald-600 text-sm font-semibold">{toast}</p>}
        {error && <p className="text-rose-600 text-sm">{error}</p>}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <p className="p-6 text-sm text-slate-500">{isAr ? 'جاري التحميل…' : 'Loading…'}</p>
        ) : rows.length === 0 ? (
          <p className="p-8 text-center text-slate-400 text-sm font-bold">
            {isAr ? 'لا توجد تعديلات أسعار محفوظة' : 'No price adjustments yet'}
          </p>
        ) : (
          <table className="w-full text-xs">
            <thead className="bg-[#f06424] text-white">
              <tr>
                <th className="px-3 py-2 text-start">{isAr ? 'الكود' : 'Code'}</th>
                <th className="px-3 py-2 text-start">{isAr ? 'النطاق' : 'Scope'}</th>
                <th className="px-3 py-2 text-start">{isAr ? 'القيمة' : 'Value'}</th>
                <th className="px-3 py-2 text-start">{isAr ? 'منتجات' : 'Products'}</th>
                <th className="px-3 py-2 text-start">{isAr ? 'التاريخ' : 'Date'}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t">
                  <td className="px-3 py-2 font-mono">{r.code}</td>
                  <td className="px-3 py-2">
                    {r.scope} / {r.direction} / {r.mode}
                  </td>
                  <td className="px-3 py-2">{r.value}</td>
                  <td className="px-3 py-2">{r.products_affected}</td>
                  <td className="px-3 py-2">{(r.created_at || '').slice(0, 10)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
