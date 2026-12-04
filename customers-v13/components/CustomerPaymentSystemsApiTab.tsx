/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useCallback, useEffect, useState } from 'react';
import { receivablesApi } from '@/lib/api/receivables';

/** Payment systems = installment plan templates from Turso. */
export function CustomerPaymentSystemsApiTab({ lang }: { lang: 'ar' | 'en' }) {
  const isAr = lang === 'ar';
  const [rows, setRows] = useState<any[]>([]);
  const [nameAr, setNameAr] = useState('');
  const [num, setNum] = useState('6');
  const [downPct, setDownPct] = useState('0');
  const [interest, setInterest] = useState('0');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const reload = useCallback(async () => {
    const plans = await receivablesApi.installmentPlans();
    setRows(Array.isArray(plans) ? plans : []);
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

  const create = async () => {
    if (!nameAr.trim()) {
      setError(isAr ? 'أدخل اسم النظام' : 'Enter system name');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await receivablesApi.createInstallmentPlan({
        name_ar: nameAr.trim(),
        name_en: nameAr.trim(),
        frequency: 'monthly',
        period_unit: 'months',
        interval_days: 30,
        default_num_installments: Number(num) || 6,
        down_payment_percent: String(Number(downPct) || 0),
        interest_rate_percent: String(Number(interest) || 0),
        interest_type: 'percent',
        interest_base: 'invoice_total',
        is_active: true,
      });
      setNameAr('');
      setToast(isAr ? 'تم حفظ نظام السداد' : 'Payment system saved');
      await reload();
      setTimeout(() => setToast(''), 2500);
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
          {isAr ? 'أنظمة سداد العملاء' : 'Customer payment systems'}
        </h2>
        <p className="text-xs text-slate-500">
          {isAr ? 'قوالب التقسيط المرتبطة بقاعدة البيانات' : 'Installment plan templates (Turso)'}
        </p>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-2 items-end">
          <label className="text-xs font-bold space-y-1 md:col-span-2">
            <span>{isAr ? 'اسم النظام' : 'System name'}</span>
            <input
              className="w-full border rounded-md px-2 py-1.5 text-sm"
              value={nameAr}
              onChange={(e) => setNameAr(e.target.value)}
            />
          </label>
          <label className="text-xs font-bold space-y-1">
            <span>{isAr ? 'عدد الأقساط' : 'Installments'}</span>
            <input
              className="w-full border rounded-md px-2 py-1.5 text-sm"
              value={num}
              onChange={(e) => setNum(e.target.value)}
            />
          </label>
          <label className="text-xs font-bold space-y-1">
            <span>{isAr ? 'مقدم %' : 'Down %'}</span>
            <input
              className="w-full border rounded-md px-2 py-1.5 text-sm"
              value={downPct}
              onChange={(e) => setDownPct(e.target.value)}
            />
          </label>
          <button
            type="button"
            disabled={busy}
            onClick={create}
            className="h-9 rounded-md bg-[#FF6900] text-white text-sm font-bold disabled:opacity-50"
          >
            {isAr ? 'إضافة' : 'Add'}
          </button>
        </div>
        <label className="text-xs font-bold inline-flex items-center gap-2">
          <span>{isAr ? 'فائدة %' : 'Interest %'}</span>
          <input
            className="w-24 border rounded-md px-2 py-1 text-sm"
            value={interest}
            onChange={(e) => setInterest(e.target.value)}
          />
        </label>
        {toast && <p className="text-emerald-600 text-sm font-semibold">{toast}</p>}
        {error && <p className="text-rose-600 text-sm">{error}</p>}
      </div>

      <div className="bg-white border border-gray-300 rounded-[12px] overflow-hidden">
        {loading ? (
          <p className="p-6 text-sm text-slate-500">{isAr ? 'جاري التحميل…' : 'Loading…'}</p>
        ) : rows.length === 0 ? (
          <p className="p-8 text-center text-slate-400 text-sm font-bold">
            {isAr ? 'لا توجد أنظمة سداد' : 'No payment systems'}
          </p>
        ) : (
          <table className="w-full text-xs">
            <thead className="bg-[#f06424] text-white">
              <tr>
                <th className="px-3 py-2 text-start">{isAr ? 'الكود' : 'Code'}</th>
                <th className="px-3 py-2 text-start">{isAr ? 'الاسم' : 'Name'}</th>
                <th className="px-3 py-2 text-start">{isAr ? 'أقساط' : 'Count'}</th>
                <th className="px-3 py-2 text-start">{isAr ? 'مقدم %' : 'Down %'}</th>
                <th className="px-3 py-2 text-start">{isAr ? 'فائدة %' : 'Interest %'}</th>
                <th className="px-3 py-2 text-start">{isAr ? 'نشط' : 'Active'}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t">
                  <td className="px-3 py-2 font-mono">{r.code}</td>
                  <td className="px-3 py-2">{r.name_ar}</td>
                  <td className="px-3 py-2">{r.default_num_installments}</td>
                  <td className="px-3 py-2">{r.down_payment_percent}</td>
                  <td className="px-3 py-2">{r.interest_rate_percent}</td>
                  <td className="px-3 py-2">{r.is_active ? (isAr ? 'نعم' : 'Yes') : (isAr ? 'لا' : 'No')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
