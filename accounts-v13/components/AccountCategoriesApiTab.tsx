/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useCallback, useEffect, useState } from 'react';
import { banksApi, bankAccountsApi, cardNetworksApi, walletProvidersApi } from '@/lib/api/banking';
import { expenseTypesApi, currenciesApi } from '@/lib/api/accounting';

type CatKey = 'expense' | 'bank' | 'bankAccount' | 'network' | 'walletProvider' | 'currency';

/**
 * Account categories hub — real Turso CRUD for expense types, banks,
 * bank accounts, card networks, wallet providers, currencies.
 */
export function AccountCategoriesApiTab({ lang }: { lang: 'ar' | 'en' }) {
  const isAr = lang === 'ar';
  const [tab, setTab] = useState<CatKey>('expense');
  const [rows, setRows] = useState<any[]>([]);
  const [banks, setBanks] = useState<any[]>([]);
  const [nameAr, setNameAr] = useState('');
  const [bankId, setBankId] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const labels: Record<CatKey, { ar: string; en: string }> = {
    expense: { ar: 'أنواع المصروفات', en: 'Expense types' },
    bank: { ar: 'البنوك', en: 'Banks' },
    bankAccount: { ar: 'حسابات البنوك', en: 'Bank accounts' },
    network: { ar: 'شبكات البطاقات', en: 'Card networks' },
    walletProvider: { ar: 'مزودو المحافظ', en: 'Wallet providers' },
    currency: { ar: 'العملات', en: 'Currencies' },
  };

  const reload = useCallback(async () => {
    let data: any[] = [];
    if (tab === 'expense') data = await expenseTypesApi.list();
    else if (tab === 'bank') data = await banksApi.list();
    else if (tab === 'bankAccount') data = await bankAccountsApi.list();
    else if (tab === 'network') data = await cardNetworksApi.list();
    else if (tab === 'walletProvider') data = await walletProvidersApi.list();
    else if (tab === 'currency') data = await currenciesApi.list();
    setRows(Array.isArray(data) ? data : []);
  }, [tab]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      try {
        if (!localStorage.getItem('access_token')) {
          setLoading(false);
          return;
        }
        const bankList = await banksApi.list().catch(() => []);
        if (!cancelled) {
          setBanks(Array.isArray(bankList) ? bankList : []);
          if (bankList?.[0]?.id) setBankId(bankList[0].id);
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
    setTimeout(() => setToast(''), 2500);
  };

  const create = async () => {
    if (!nameAr.trim()) {
      setError(isAr ? 'أدخل الاسم' : 'Enter a name');
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (tab === 'expense') {
        await expenseTypesApi.create({ name_ar: nameAr.trim(), name_en: nameAr.trim() });
      } else if (tab === 'bank') {
        await banksApi.create({ name_ar: nameAr.trim(), name_en: nameAr.trim(), is_active: true });
      } else if (tab === 'bankAccount') {
        if (!bankId) throw new Error(isAr ? 'اختر بنكاً' : 'Select a bank');
        await bankAccountsApi.create({
          name_ar: nameAr.trim(),
          name_en: nameAr.trim(),
          bank: bankId,
          account_number: accountNumber || nameAr.trim(),
          opening_balance: '0',
          is_active: true,
        });
      } else if (tab === 'network') {
        await cardNetworksApi.create({
          name_ar: nameAr.trim(),
          name_en: nameAr.trim(),
          is_active: true,
        });
      } else if (tab === 'walletProvider') {
        await walletProvidersApi.create({
          name_ar: nameAr.trim(),
          name_en: nameAr.trim(),
          is_active: true,
        });
      } else if (tab === 'currency') {
        await currenciesApi.create({
          code: nameAr.trim().slice(0, 3).toUpperCase(),
          name_ar: nameAr.trim(),
          name_en: nameAr.trim(),
          rate_to_base: '1',
          is_active: true,
        });
      }
      setNameAr('');
      setAccountNumber('');
      notify(isAr ? 'تم الحفظ' : 'Saved');
      await reload();
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  const archive = async (id: string) => {
    setBusy(true);
    setError('');
    try {
      if (tab === 'expense') await expenseTypesApi.remove(id);
      else if (tab === 'bank') await banksApi.remove(id);
      else if (tab === 'bankAccount') await bankAccountsApi.remove(id);
      else if (tab === 'network') await cardNetworksApi.remove(id);
      else if (tab === 'walletProvider') await walletProvidersApi.remove(id);
      else if (tab === 'currency') {
        await currenciesApi.update(id, { is_active: false });
      }
      notify(isAr ? 'تمت الأرشفة / الحذف' : 'Archived / deleted');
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
          {isAr ? 'تصنيفات الحسابات' : 'Account categories'}
        </h2>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(labels) as CatKey[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`px-3 py-1.5 rounded-md text-xs font-bold border ${
                tab === k
                  ? 'bg-[#FF6900] text-white border-[#FF6900]'
                  : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              {isAr ? labels[k].ar : labels[k].en}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-2 items-end">
          <label className="text-xs font-bold space-y-1 md:col-span-2">
            <span>{isAr ? 'الاسم' : 'Name'}</span>
            <input
              className="w-full border rounded-md px-2 py-1.5 text-sm"
              value={nameAr}
              onChange={(e) => setNameAr(e.target.value)}
            />
          </label>
          {tab === 'bankAccount' && (
            <>
              <label className="text-xs font-bold space-y-1">
                <span>{isAr ? 'البنك' : 'Bank'}</span>
                <select
                  className="w-full border rounded-md px-2 py-1.5 text-sm"
                  value={bankId}
                  onChange={(e) => setBankId(e.target.value)}
                >
                  {banks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name_ar || b.code}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-bold space-y-1">
                <span>{isAr ? 'رقم الحساب' : 'Account #'}</span>
                <input
                  className="w-full border rounded-md px-2 py-1.5 text-sm"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                />
              </label>
            </>
          )}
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
            {isAr ? 'لا توجد بيانات' : 'No records'}
          </p>
        ) : (
          <table className="w-full text-xs">
            <thead className="bg-[#f06424] text-white">
              <tr>
                <th className="px-3 py-2 text-start">{isAr ? 'الكود' : 'Code'}</th>
                <th className="px-3 py-2 text-start">{isAr ? 'الاسم' : 'Name'}</th>
                <th className="px-3 py-2 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                <th className="px-3 py-2 text-start">{isAr ? 'إجراء' : 'Action'}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t">
                  <td className="px-3 py-2 font-mono">{r.code || '—'}</td>
                  <td className="px-3 py-2">{r.name_ar || r.name || r.path_label}</td>
                  <td className="px-3 py-2">
                    {r.is_active === false
                      ? isAr
                        ? 'غير نشط'
                        : 'Inactive'
                      : isAr
                        ? 'نشط'
                        : 'Active'}
                  </td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      disabled={busy}
                      className="text-rose-600 font-bold hover:underline disabled:opacity-40"
                      onClick={() => archive(r.id)}
                    >
                      {isAr ? 'أرشفة' : 'Archive'}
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
