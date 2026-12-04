/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useCallback, useEffect, useState } from 'react';
import {
  applyStoreOfferNotice,
  fetchSeasons,
  fetchStoreOfferNotices,
  fetchSuppliers,
  previewStoreOfferNotice,
  type StoreOfferNoticeListItem,
} from '@/lib/api/inventory';

/** Store product offers — Turso store-offer-notice APIs. */
export function ProductOffersApiTab({ lang }: { lang: 'ar' | 'en'; products?: any[] }) {
  const isAr = lang === 'ar';
  const [rows, setRows] = useState<StoreOfferNoticeListItem[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [seasons, setSeasons] = useState<any[]>([]);
  const [supplierId, setSupplierId] = useState('');
  const [seasonId, setSeasonId] = useState('');
  const [bulkValue, setBulkValue] = useState('10');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const reload = useCallback(async () => {
    const data = await fetchStoreOfferNotices();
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
        const [notices, sups, seas] = await Promise.all([
          fetchStoreOfferNotices(),
          fetchSuppliers().catch(() => []),
          fetchSeasons().catch(() => []),
        ]);
        if (cancelled) return;
        setRows(Array.isArray(notices) ? notices : []);
        setSuppliers(Array.isArray(sups) ? sups : []);
        setSeasons(Array.isArray(seas) ? seas : []);
        if (sups?.[0]?.id) setSupplierId(sups[0].id);
        if (seas?.[0]?.id) setSeasonId(seas[0].id);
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

  const buildPayload = () => ({
    supplier: supplierId || null,
    season: seasonId || null,
    default_mode: 'percent',
    default_value: String(Number(bulkValue) || 0),
    default_enabled: true,
    view_mode: 'all',
    offer_starts_at: new Date().toISOString().slice(0, 10),
    offer_ends_at: null,
    lines: [],
  });

  const preview = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await previewStoreOfferNotice(buildPayload());
      setToast(
        isAr
          ? `معاينة: ${res.count} منتج — خصم ${res.total_discount_value}`
          : `Preview: ${res.count} — discount ${res.total_discount_value}`,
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
      const res = await applyStoreOfferNotice(buildPayload());
      setToast(
        isAr
          ? `تم حفظ العرض ${res.code} — ${res.products_affected} منتج`
          : `Offer ${res.code} saved — ${res.products_affected} products`,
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
          {isAr ? 'عروض على المنتجات' : 'Product offers'}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-2 items-end">
          <label className="text-xs font-bold space-y-1">
            <span>{isAr ? 'المورد' : 'Supplier'}</span>
            <select
              className="w-full border rounded-md px-2 py-1.5 text-sm"
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
            >
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name_ar || s.code}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-bold space-y-1">
            <span>{isAr ? 'الموسم' : 'Season'}</span>
            <select
              className="w-full border rounded-md px-2 py-1.5 text-sm"
              value={seasonId}
              onChange={(e) => setSeasonId(e.target.value)}
            >
              {seasons.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name_ar || s.code}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-bold space-y-1">
            <span>{isAr ? 'خصم %' : 'Discount %'}</span>
            <input
              className="w-full border rounded-md px-2 py-1.5 text-sm"
              value={bulkValue}
              onChange={(e) => setBulkValue(e.target.value)}
            />
          </label>
          <button
            type="button"
            disabled={busy}
            onClick={preview}
            className="h-9 rounded-md border border-slate-300 text-sm font-bold disabled:opacity-50"
          >
            {isAr ? 'معاينة' : 'Preview'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={apply}
            className="h-9 rounded-md bg-[#FF6900] text-white text-sm font-bold disabled:opacity-50"
          >
            {isAr ? 'تطبيق وحفظ' : 'Apply & save'}
          </button>
        </div>
        {toast && <p className="text-emerald-600 text-sm font-semibold">{toast}</p>}
        {error && <p className="text-rose-600 text-sm">{error}</p>}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <p className="p-6 text-sm text-slate-500">{isAr ? 'جاري التحميل…' : 'Loading…'}</p>
        ) : rows.length === 0 ? (
          <p className="p-8 text-center text-slate-400 text-sm font-bold">
            {isAr ? 'لا توجد عروض محفوظة' : 'No offers yet'}
          </p>
        ) : (
          <table className="w-full text-xs">
            <thead className="bg-[#f06424] text-white">
              <tr>
                <th className="px-3 py-2 text-start">{isAr ? 'الكود' : 'Code'}</th>
                <th className="px-3 py-2 text-start">{isAr ? 'المورد' : 'Supplier'}</th>
                <th className="px-3 py-2 text-start">{isAr ? 'الموسم' : 'Season'}</th>
                <th className="px-3 py-2 text-start">{isAr ? 'منتجات' : 'Products'}</th>
                <th className="px-3 py-2 text-start">{isAr ? 'القيمة' : 'Value'}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t">
                  <td className="px-3 py-2 font-mono">{r.code}</td>
                  <td className="px-3 py-2">{r.supplier_name}</td>
                  <td className="px-3 py-2">{r.season_name}</td>
                  <td className="px-3 py-2">{r.products_affected}</td>
                  <td className="px-3 py-2">{r.total_value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
