/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useState } from 'react';
import { receivablesApi } from '@/lib/api/receivables';

/** Customer reports from Turso receivables / arrears APIs. */
export function CustomerReportsApiTab({
  lang,
}: {
  lang: 'ar' | 'en';
  customers?: any[];
}) {
  const isAr = lang === 'ar';
  const [due, setDue] = useState<any[]>([]);
  const [overdue, setOverdue] = useState<any[]>([]);
  const [expected, setExpected] = useState('');
  const [arrearsCount, setArrearsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (!localStorage.getItem('access_token')) {
          setLoading(false);
          return;
        }
        const [reports, arrears] = await Promise.all([
          receivablesApi.installmentReports(),
          receivablesApi.arrears().catch(() => null),
        ]);
        if (cancelled) return;
        setDue(reports?.due_installments || []);
        setOverdue(reports?.overdue_installments || []);
        setExpected(String(reports?.expected_collection || '0'));
        setArrearsCount(
          Array.isArray((arrears as any)?.customers)
            ? (arrears as any).customers.length
            : Number((arrears as any)?.dashboard?.risky_customers_count || 0),
        );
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

  return (
    <div className="space-y-4" dir={isAr ? 'rtl' : 'ltr'}>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="bg-white border rounded-xl p-4">
          <p className="text-xs text-slate-500">{isAr ? 'متوقع التحصيل' : 'Expected collection'}</p>
          <p className="text-lg font-black text-slate-800">{expected || '—'}</p>
        </div>
        <div className="bg-white border rounded-xl p-4">
          <p className="text-xs text-slate-500">{isAr ? 'أقساط مستحقة' : 'Due installments'}</p>
          <p className="text-lg font-black text-slate-800">{due.length}</p>
        </div>
        <div className="bg-white border rounded-xl p-4">
          <p className="text-xs text-slate-500">{isAr ? 'متأخر / مخاطر' : 'Overdue / risk'}</p>
          <p className="text-lg font-black text-rose-600">
            {overdue.length}
            {arrearsCount ? ` · ${arrearsCount}` : ''}
          </p>
        </div>
      </div>
      {error && <p className="text-rose-600 text-sm">{error}</p>}
      <div className="bg-white border border-gray-300 rounded-[12px] overflow-hidden">
        <h3 className="px-3 py-2 text-sm font-bold bg-slate-50 border-b">
          {isAr ? 'أقساط متأخرة' : 'Overdue installments'}
        </h3>
        {loading ? (
          <p className="p-6 text-sm text-slate-500">{isAr ? 'جاري التحميل…' : 'Loading…'}</p>
        ) : overdue.length === 0 ? (
          <p className="p-8 text-center text-slate-400 text-sm font-bold">
            {isAr ? 'لا توجد أقساط متأخرة' : 'No overdue installments'}
          </p>
        ) : (
          <table className="w-full text-xs">
            <thead className="bg-[#f06424] text-white">
              <tr>
                <th className="p-2 text-start">{isAr ? 'العميل' : 'Customer'}</th>
                <th className="p-2 text-start">{isAr ? 'الاستحقاق' : 'Due'}</th>
                <th className="p-2 text-start">{isAr ? 'المبلغ' : 'Amount'}</th>
                <th className="p-2 text-start">{isAr ? 'الحالة' : 'Status'}</th>
              </tr>
            </thead>
            <tbody>
              {overdue.slice(0, 100).map((r: any) => (
                <tr key={r.id || `${r.customer}-${r.due_date}-${r.sequence}`} className="border-t">
                  <td className="p-2">{r.customer_name || r.customer || '—'}</td>
                  <td className="p-2">{r.due_date}</td>
                  <td className="p-2 font-mono">{r.balance || r.amount_due}</td>
                  <td className="p-2">{r.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
