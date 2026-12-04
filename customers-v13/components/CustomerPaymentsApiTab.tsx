/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useCallback, useEffect, useState } from 'react';
import {
  customerCollectionApi,
  type CollectionCustomer,
} from '@/lib/api/cashVouchers';

/** Establishment customer payment collection — Turso accounting/customer-collection. */
export function CustomerPaymentsApiTab({
  lang,
  customers: _customers,
  actionCustomer,
}: {
  lang: 'ar' | 'en';
  customers?: any[];
  actionCustomer?: any;
  setActionCustomer?: (c: any) => void;
}) {
  const isAr = lang === 'ar';
  const [rows, setRows] = useState<CollectionCustomer[]>([]);
  const [customerId, setCustomerId] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<'cash' | 'visa' | 'wallet_insta'>('cash');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [q, setQ] = useState('');

  const reload = useCallback(async () => {
    const data = await customerCollectionApi.list('establishment', q || undefined);
    setRows(Array.isArray(data) ? data : []);
  }, [q]);

  useEffect(() => {
    if (actionCustomer?.id) setCustomerId(String(actionCustomer.id));
  }, [actionCustomer]);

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

  const collect = async () => {
    if (!customerId || !(Number(amount) > 0)) {
      setError(isAr ? 'اختر عميلاً وأدخل مبلغاً' : 'Select customer and amount');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await customerCollectionApi.collect('establishment', {
        customer: customerId,
        payments: [{ method, amount: String(Number(amount)) }],
      });
      setToast(
        isAr
          ? `تم التحصيل ${res.collected} — ${res.codes?.join(', ') || ''}`
          : `Collected ${res.collected}`,
      );
      setAmount('');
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
      <div className="bg-white border border-gray-300 rounded-[12px] p-4 space-y-3">
        <h2 className="text-base font-bold text-slate-800">
          {isAr ? 'تحصيل دفعات عملاء — منشأة' : 'Establishment payment collection'}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-2 items-end">
          <label className="text-xs font-bold space-y-1 md:col-span-2">
            <span>{isAr ? 'العميل' : 'Customer'}</span>
            <select
              className="w-full border rounded-md px-2 py-1.5 text-sm"
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
            >
              <option value="">{isAr ? 'اختر…' : 'Select…'}</option>
              {rows.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.name_ar} ({c.current_balance})
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-bold space-y-1">
            <span>{isAr ? 'المبلغ' : 'Amount'}</span>
            <input
              className="w-full border rounded-md px-2 py-1.5 text-sm"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </label>
          <label className="text-xs font-bold space-y-1">
            <span>{isAr ? 'الطريقة' : 'Method'}</span>
            <select
              className="w-full border rounded-md px-2 py-1.5 text-sm"
              value={method}
              onChange={(e) => setMethod(e.target.value as typeof method)}
            >
              <option value="cash">{isAr ? 'نقدي' : 'Cash'}</option>
              <option value="visa">{isAr ? 'فيزا' : 'Visa'}</option>
              <option value="wallet_insta">{isAr ? 'محفظة' : 'Wallet'}</option>
            </select>
          </label>
          <button
            type="button"
            disabled={busy}
            onClick={collect}
            className="h-9 rounded-md bg-[#FF6900] text-white text-sm font-bold disabled:opacity-50"
          >
            {isAr ? 'تحصيل' : 'Collect'}
          </button>
        </div>
        <div className="flex gap-2 items-center">
          <input
            className="border rounded-md px-2 py-1 text-sm"
            placeholder={isAr ? 'بحث…' : 'Search…'}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <button
            type="button"
            className="text-xs font-bold text-sky-600"
            onClick={() => reload().catch((e) => setError(e?.message || String(e)))}
          >
            {isAr ? 'تحديث' : 'Refresh'}
          </button>
        </div>
        {toast && <p className="text-emerald-600 text-sm font-semibold">{toast}</p>}
        {error && <p className="text-rose-600 text-sm">{error}</p>}
      </div>

      <div className="bg-white border border-gray-300 rounded-[12px] overflow-hidden">
        {loading ? (
          <p className="p-6 text-sm text-slate-500">{isAr ? 'جاري التحميل…' : 'Loading…'}</p>
        ) : rows.length === 0 ? (
          <p className="p-8 text-center text-slate-400 text-sm font-bold">
            {isAr ? 'لا عملاء بمنشآت' : 'No establishment customers'}
          </p>
        ) : (
          <table className="w-full text-xs">
            <thead className="bg-[#f06424] text-white">
              <tr>
                <th className="p-2 text-start">{isAr ? 'الكود' : 'Code'}</th>
                <th className="p-2 text-start">{isAr ? 'الاسم' : 'Name'}</th>
                <th className="p-2 text-start">{isAr ? 'سابق' : 'Previous'}</th>
                <th className="p-2 text-start">{isAr ? 'حالي' : 'Current'}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.id}
                  className="border-t hover:bg-orange-50/40 cursor-pointer"
                  onClick={() => setCustomerId(r.id)}
                >
                  <td className="p-2 font-mono">{r.code}</td>
                  <td className="p-2 font-bold">{r.name_ar}</td>
                  <td className="p-2">{r.previous_balance}</td>
                  <td className="p-2 text-rose-600 font-mono">{r.current_balance}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
