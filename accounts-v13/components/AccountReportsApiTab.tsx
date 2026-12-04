/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useState } from 'react';
import { financialReportsApi } from '@/lib/api/accounting';

/** Live TB + Income Statement from accounting reports APIs. */
export function AccountReportsApiTab({ lang }: { lang: 'ar' | 'en' }) {
  const isAr = lang === 'ar';
  const today = new Date().toISOString().slice(0, 10);
  const yearStart = `${today.slice(0, 4)}-01-01`;
  const [fromDate, setFromDate] = useState(yearStart);
  const [toDate, setToDate] = useState(today);
  const [tb, setTb] = useState<any>(null);
  const [is, setIs] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [trial, income] = await Promise.all([
        financialReportsApi.trialBalance({ as_of: toDate, from_date: fromDate, to_date: toDate }),
        financialReportsApi.incomeStatement({ from_date: fromDate, to_date: toDate }),
      ]);
      setTb(trial);
      setIs(income);
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!localStorage.getItem('access_token')) {
      setLoading(false);
      return;
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tbRows = Array.isArray(tb?.rows) ? tb.rows : Array.isArray(tb) ? tb : [];
  const incomeRows = Array.isArray(is?.rows) ? is.rows : Array.isArray(is?.lines) ? is.lines : [];

  return (
    <div className="space-y-4" dir={isAr ? 'rtl' : 'ltr'}>
      <div className="bg-white border rounded-xl p-4 flex flex-wrap gap-2 items-end">
        <label className="text-xs font-bold space-y-1">
          <span>{isAr ? 'من' : 'From'}</span>
          <input
            type="date"
            className="border rounded-md px-2 py-1.5 text-sm block"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />
        </label>
        <label className="text-xs font-bold space-y-1">
          <span>{isAr ? 'إلى' : 'To'}</span>
          <input
            type="date"
            className="border rounded-md px-2 py-1.5 text-sm block"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />
        </label>
        <button
          type="button"
          onClick={load}
          className="h-9 px-4 rounded-md bg-[#FF6900] text-white text-sm font-bold"
        >
          {isAr ? 'تحديث التقارير' : 'Refresh reports'}
        </button>
      </div>
      {error && <p className="text-rose-600 text-sm">{error}</p>}
      {loading && <p className="text-sm text-slate-500">{isAr ? 'جاري التحميل…' : 'Loading…'}</p>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border rounded-xl overflow-hidden">
          <h3 className="px-3 py-2 font-bold text-sm bg-slate-50 border-b">
            {isAr ? 'ميزان المراجعة' : 'Trial balance'}
          </h3>
          <div className="max-h-80 overflow-auto">
            {tbRows.length === 0 ? (
              <p className="p-6 text-xs text-slate-400 text-center">{isAr ? 'لا بيانات' : 'No data'}</p>
            ) : (
              <table className="w-full text-xs">
                <thead className="bg-[#f06424] text-white sticky top-0">
                  <tr>
                    <th className="p-2 text-start">{isAr ? 'حساب' : 'Account'}</th>
                    <th className="p-2 text-start">{isAr ? 'مدين' : 'Debit'}</th>
                    <th className="p-2 text-start">{isAr ? 'دائن' : 'Credit'}</th>
                  </tr>
                </thead>
                <tbody>
                  {tbRows.slice(0, 80).map((r: any, i: number) => (
                    <tr key={r.account_id || r.code || i} className="border-t">
                      <td className="p-2">
                        {r.code || r.account_code} {r.name_ar || r.account_name}
                      </td>
                      <td className="p-2 font-mono">{r.debit || r.total_debit || '0'}</td>
                      <td className="p-2 font-mono">{r.credit || r.total_credit || '0'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
        <div className="bg-white border rounded-xl overflow-hidden">
          <h3 className="px-3 py-2 font-bold text-sm bg-slate-50 border-b">
            {isAr ? 'قائمة الدخل' : 'Income statement'}
          </h3>
          <div className="max-h-80 overflow-auto p-3 text-xs space-y-1">
            {incomeRows.length === 0 && !is ? (
              <p className="text-slate-400 text-center py-6">{isAr ? 'لا بيانات' : 'No data'}</p>
            ) : incomeRows.length > 0 ? (
              incomeRows.slice(0, 80).map((r: any, i: number) => (
                <div key={i} className="flex justify-between border-b py-1">
                  <span>{r.name_ar || r.label || r.code}</span>
                  <span className="font-mono">{r.amount || r.value || r.balance || '0'}</span>
                </div>
              ))
            ) : (
              <pre className="text-[10px] whitespace-pre-wrap overflow-auto">
                {JSON.stringify(is, null, 2).slice(0, 2000)}
              </pre>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
