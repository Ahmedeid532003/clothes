/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useCallback, useEffect, useState } from 'react';
import { receivablesApi } from '@/lib/api/receivables';
import { customersApi } from '@/lib/api/customers';

/**
 * Installment contracts + collection wired to Turso receivables APIs.
 * Studio visual chrome preserved (orange header / table); data is real.
 */
export function CustomerInstallmentsApiTab({
  lang,
  actionCustomer,
}: {
  lang: 'ar' | 'en';
  customers?: any[];
  actionCustomer?: any;
  setActionCustomer?: (c: any) => void;
}) {
  const isAr = lang === 'ar';
  const [rows, setRows] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [customerId, setCustomerId] = useState('');
  const [planId, setPlanId] = useState('');
  const [principal, setPrincipal] = useState('');
  const [numInstallments, setNumInstallments] = useState('6');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('cash');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [overview, setOverview] = useState<any>(null);

  const reload = useCallback(async () => {
    const [contracts, custs, coll, planRows] = await Promise.all([
      receivablesApi.installmentContracts(),
      customersApi.list().catch(() => []),
      receivablesApi.installmentCollection().catch(() => null),
      receivablesApi.installmentPlans(true).catch(() => []),
    ]);
    setRows(Array.isArray(contracts) ? contracts : []);
    setCustomers(Array.isArray(custs) ? custs : []);
    setOverview(coll);
    setPlans(Array.isArray(planRows) ? planRows : []);
    if (planRows?.[0]?.id && !planId) setPlanId(planRows[0].id);
  }, [planId]);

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

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const createContract = async () => {
    if (!customerId) {
      setError(isAr ? 'اختر عميلاً' : 'Select a customer');
      return;
    }
    if (!(Number(principal) > 0)) {
      setError(isAr ? 'أدخل أصل المبلغ' : 'Enter principal');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const created = await receivablesApi.createContract({
        customer: customerId,
        plan: planId || undefined,
        principal_amount: String(Number(principal)),
        num_installments: Number(numInstallments) || 6,
      });
      // Activate immediately (draft → pending → approve if needed)
      let active = created;
      try {
        active = await receivablesApi.contractAction(created.id, {
          action: 'submit_approval',
        });
      } catch {
        /* optional */
      }
      try {
        active = await receivablesApi.contractAction(created.id, { action: 'approve' });
      } catch {
        /* may already be active depending on backend */
      }
      notify(isAr ? `تم إنشاء العقد ${active.code || created.code}` : `Contract ${active.code || created.code}`);
      setPrincipal('');
      await reload();
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  const collect = async () => {
    if (!customerId) {
      setError(isAr ? 'اختر عميلاً' : 'Select a customer');
      return;
    }
    if (!amount || Number(amount) <= 0) {
      setError(isAr ? 'أدخل مبلغاً صالحاً' : 'Enter a valid amount');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const result = await receivablesApi.collectInstallmentPayment({
        customer: customerId,
        amount: String(Number(amount)),
        method,
      });
      notify(
        isAr
          ? `تم التحصيل ${result.code || ''} — ${result.amount}`
          : `Collected ${result.code || ''} — ${result.amount}`,
      );
      setAmount('');
      await reload();
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4" dir={isAr ? 'rtl' : 'ltr'}>
      <div className="bg-white shadow-sm border border-gray-300 rounded-[12px] p-4">
        <h2 className="text-base font-bold text-slate-800 mb-1">
          {isAr ? 'عقد تقسيط جديد' : 'New installment contract'}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-2 items-end mb-4">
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
                  {c.code} — {c.name_ar || c.name_en}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-bold space-y-1">
            <span>{isAr ? 'نظام السداد' : 'Plan'}</span>
            <select
              className="w-full border rounded-md px-2 py-1.5 text-sm"
              value={planId}
              onChange={(e) => setPlanId(e.target.value)}
            >
              <option value="">{isAr ? 'بدون قالب' : 'No template'}</option>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name_ar}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-bold space-y-1">
            <span>{isAr ? 'أصل المبلغ' : 'Principal'}</span>
            <input
              className="w-full border rounded-md px-2 py-1.5 text-sm"
              value={principal}
              onChange={(e) => setPrincipal(e.target.value)}
            />
          </label>
          <label className="text-xs font-bold space-y-1">
            <span>{isAr ? 'عدد الأقساط' : 'Count'}</span>
            <input
              className="w-full border rounded-md px-2 py-1.5 text-sm"
              value={numInstallments}
              onChange={(e) => setNumInstallments(e.target.value)}
            />
          </label>
          <button
            type="button"
            disabled={busy}
            onClick={createContract}
            className="h-9 rounded-md bg-slate-800 text-white text-sm font-bold disabled:opacity-50"
          >
            {isAr ? 'إنشاء واعتماد' : 'Create & activate'}
          </button>
        </div>

        <h2 className="text-base font-bold text-slate-800 mb-1">
          {isAr ? 'تحصيل أقساط عملاء' : 'Customer installment collection'}
        </h2>
        <p className="text-xs text-slate-500 mb-3">
          {isAr ? 'مرتبط بعقود التقسيط في Turso' : 'Bound to Turso installment contracts'}
        </p>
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
                  {c.code} — {c.name_ar || c.name_en}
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
            <span>{isAr ? 'طريقة الدفع' : 'Method'}</span>
            <select
              className="w-full border rounded-md px-2 py-1.5 text-sm"
              value={method}
              onChange={(e) => setMethod(e.target.value)}
            >
              <option value="cash">{isAr ? 'نقدي' : 'Cash'}</option>
              <option value="card">{isAr ? 'بطاقة' : 'Card'}</option>
              <option value="wallet">{isAr ? 'محفظة' : 'Wallet'}</option>
            </select>
          </label>
          <button
            type="button"
            disabled={busy}
            onClick={collect}
            className="h-9 rounded-md bg-[#FF6900] text-white text-sm font-bold disabled:opacity-50"
          >
            {isAr ? 'تحصيل القسط' : 'Collect'}
          </button>
        </div>
        {toast && <p className="text-emerald-600 text-sm font-semibold mt-2">{toast}</p>}
        {error && <p className="text-rose-600 text-sm mt-2">{error}</p>}
        {overview?.expected_collection != null && (
          <p className="text-xs text-slate-500 mt-2">
            {isAr ? 'متوقع التحصيل:' : 'Expected collection:'} {String(overview.expected_collection)}
          </p>
        )}
      </div>

      <div className="bg-white border border-gray-300 rounded-[12px] overflow-hidden">
        {loading ? (
          <p className="p-6 text-sm text-slate-500">{isAr ? 'جاري التحميل…' : 'Loading…'}</p>
        ) : rows.length === 0 ? (
          <p className="p-8 text-center text-slate-400 text-sm font-bold">
            {isAr ? 'لا توجد عقود تقسيط' : 'No installment contracts'}
          </p>
        ) : (
          <table className="w-full text-xs">
            <thead className="bg-[#f06424] text-white">
              <tr>
                <th className="p-2 text-start">{isAr ? 'الكود' : 'Code'}</th>
                <th className="p-2 text-start">{isAr ? 'العميل' : 'Customer'}</th>
                <th className="p-2 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                <th className="p-2 text-start">{isAr ? 'الإجمالي' : 'Total'}</th>
                <th className="p-2 text-start">{isAr ? 'المتبقي' : 'Remaining'}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.id}
                  className="border-t border-gray-200 hover:bg-orange-50/40 cursor-pointer"
                  onClick={() => setCustomerId(r.customer || r.customer_id || '')}
                >
                  <td className="p-2 font-mono">{r.code}</td>
                  <td className="p-2 font-bold">{r.customer_name || '—'}</td>
                  <td className="p-2">{r.status}</td>
                  <td className="p-2 font-mono">
                    {r.total_contract_amount || r.principal_amount || '0'}
                  </td>
                  <td className="p-2 font-mono text-rose-600">
                    {r.remaining_installments_total || r.balance_due || '0'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
