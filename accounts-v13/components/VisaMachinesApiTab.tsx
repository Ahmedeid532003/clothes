/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useCallback, useEffect, useState } from 'react';
import { bankAccountsApi, cardAccountsApi, cardNetworksApi } from '@/lib/api/banking';
import { whenCanvasAuthReady } from '@/lib/canvas/waitAuth';

/** Visa / card merchant accounts — Turso CRUD via banking card APIs. */
export function VisaMachinesApiTab({ lang }: { lang: 'ar' | 'en' }) {
  const isAr = lang === 'ar';
  const [rows, setRows] = useState<any[]>([]);
  const [networks, setNetworks] = useState<any[]>([]);
  const [banks, setBanks] = useState<any[]>([]);
  const [nameAr, setNameAr] = useState('');
  const [networkId, setNetworkId] = useState('');
  const [bankAccountId, setBankAccountId] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const reload = useCallback(async () => {
    const [accounts, nets, bankAcc] = await Promise.all([
      cardAccountsApi.list(),
      cardNetworksApi.list().catch(() => []),
      bankAccountsApi.list().catch(() => []),
    ]);
    setRows(Array.isArray(accounts) ? accounts : []);
    setNetworks(Array.isArray(nets) ? nets : []);
    setBanks(Array.isArray(bankAcc) ? bankAcc : []);
    if (nets?.[0]?.id && !networkId) setNetworkId(nets[0].id);
    if (bankAcc?.[0]?.id && !bankAccountId) setBankAccountId(bankAcc[0].id);
  }, [networkId, bankAccountId]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        await reload();
      } catch (e: any) {
        if (!cancelled) setError(e?.message || String(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    const stop = whenCanvasAuthReady('mahaly-accounts-auth-ready', () => {
      void run();
    });
    return () => {
      cancelled = true;
      stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const create = async () => {
    if (busy) return;
    if (!nameAr.trim() || !networkId || !bankAccountId) {
      setError(isAr ? 'أكمل البيانات' : 'Complete fields');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await cardAccountsApi.create({
        name_ar: nameAr.trim(),
        name_en: nameAr.trim(),
        card_network: networkId,
        bank_account: bankAccountId,
        opening_balance: '0',
        is_active: true,
      });
      setNameAr('');
      setToast(isAr ? 'تم حفظ الماكينة' : 'Machine saved');
      await reload();
      setTimeout(() => setToast(''), 2500);
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    setBusy(true);
    try {
      await cardAccountsApi.remove(id);
      await reload();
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
          {isAr ? 'ماكينات الفيزا' : 'Visa Machines'}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-2 items-end">
          <label className="text-xs font-bold space-y-1">
            <span>{isAr ? 'اسم الماكينة' : 'Machine name'}</span>
            <input
              className="w-full border rounded-md px-2 py-1.5 text-sm"
              value={nameAr}
              onChange={(e) => setNameAr(e.target.value)}
            />
          </label>
          <label className="text-xs font-bold space-y-1">
            <span>{isAr ? 'شبكة البطاقة' : 'Card network'}</span>
            <select
              className="w-full border rounded-md px-2 py-1.5 text-sm"
              value={networkId}
              onChange={(e) => setNetworkId(e.target.value)}
            >
              {networks.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name_ar || n.code}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-bold space-y-1">
            <span>{isAr ? 'الحساب البنكي' : 'Bank account'}</span>
            <select
              className="w-full border rounded-md px-2 py-1.5 text-sm"
              value={bankAccountId}
              onChange={(e) => setBankAccountId(e.target.value)}
            >
              {banks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name_ar || b.code}
                </option>
              ))}
            </select>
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
        {toast && <p className="text-emerald-600 text-sm font-semibold">{toast}</p>}
        {error && <p className="text-rose-600 text-sm">{error}</p>}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <p className="p-6 text-sm text-slate-500">{isAr ? 'جاري التحميل…' : 'Loading…'}</p>
        ) : rows.length === 0 ? (
          <p className="p-8 text-center text-slate-400 text-sm font-bold">
            {isAr ? 'لا توجد ماكينات فيزا مسجلة' : 'No Visa machines found'}
          </p>
        ) : (
          <table className="w-full text-xs">
            <thead className="bg-[#f06424] text-white">
              <tr>
                <th className="px-3 py-2 text-start">{isAr ? 'الكود' : 'Code'}</th>
                <th className="px-3 py-2 text-start">{isAr ? 'الاسم' : 'Name'}</th>
                <th className="px-3 py-2 text-start">{isAr ? 'البنك' : 'Bank'}</th>
                <th className="px-3 py-2 text-start">{isAr ? 'الرصيد' : 'Balance'}</th>
                <th className="px-3 py-2 text-start">{isAr ? 'إجراء' : 'Action'}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t">
                  <td className="px-3 py-2 font-mono">{r.code}</td>
                  <td className="px-3 py-2">{r.name_ar}</td>
                  <td className="px-3 py-2">{r.bank_account_name || r.bank_name}</td>
                  <td className="px-3 py-2">{r.current_balance}</td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      disabled={busy}
                      className="text-rose-600 font-bold hover:underline disabled:opacity-40"
                      onClick={() => remove(r.id)}
                    >
                      {isAr ? 'حذف' : 'Delete'}
                    </button>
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
