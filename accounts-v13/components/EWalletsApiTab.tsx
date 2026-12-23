/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useCallback, useEffect, useState } from 'react';
import {
  eWalletsApi,
  walletProvidersApi,
  walletMovementsApi,
  type EWalletAccountDto,
  type EWalletMovementDto,
} from '@/lib/api/banking';
import { whenCanvasAuthReady } from '@/lib/canvas/waitAuth';

/** E-wallets accounts + posted movements — Turso banking APIs. */
export function EWalletsApiTab({ lang }: { lang: 'ar' | 'en' }) {
  const isAr = lang === 'ar';
  const [accounts, setAccounts] = useState<EWalletAccountDto[]>([]);
  const [providers, setProviders] = useState<any[]>([]);
  const [movements, setMovements] = useState<EWalletMovementDto[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [providerId, setProviderId] = useState('');
  const [walletNumber, setWalletNumber] = useState('');
  const [opening, setOpening] = useState('0');
  const [movType, setMovType] = useState<'deposit' | 'withdrawal'>('deposit');
  const [movAmount, setMovAmount] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const reload = useCallback(async () => {
    const [acc, prov] = await Promise.all([
      eWalletsApi.list(),
      walletProvidersApi.list().catch(() => []),
    ]);
    setAccounts(Array.isArray(acc) ? acc : []);
    setProviders(Array.isArray(prov) ? prov : []);
    if (prov?.[0]?.id && !providerId) setProviderId(prov[0].id);
    if (acc?.[0]?.id && !selectedId) setSelectedId(acc[0].id);
  }, [providerId, selectedId]);

  const reloadMovements = useCallback(async (accountId: string) => {
    if (!accountId) {
      setMovements([]);
      return;
    }
    const rows = await walletMovementsApi.list(accountId);
    setMovements(Array.isArray(rows) ? rows : []);
  }, []);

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

  useEffect(() => {
    if (selectedId) reloadMovements(selectedId).catch((e) => setError(e?.message || String(e)));
  }, [selectedId, reloadMovements]);

  const createAccount = async () => {
    if (busy) return;
    if (!nameAr.trim() || !providerId) {
      setError(isAr ? 'أكمل بيانات المحفظة' : 'Complete wallet fields');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const created = await eWalletsApi.create({
        name_ar: nameAr.trim(),
        name_en: nameAr.trim(),
        provider: providerId,
        wallet_number: walletNumber || nameAr.trim(),
        opening_balance: String(Number(opening) || 0),
        is_active: true,
      });
      setNameAr('');
      setWalletNumber('');
      setOpening('0');
      setToast(isAr ? `تم حفظ المحفظة ${created.code}` : `Wallet ${created.code} saved`);
      await reload();
      setSelectedId(created.id);
      setTimeout(() => setToast(''), 2500);
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  const postMovement = async () => {
    if (busy) return;
    if (!selectedId || !(Number(movAmount) > 0)) {
      setError(isAr ? 'اختر محفظة وأدخل مبلغاً' : 'Select wallet and amount');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const created = await walletMovementsApi.create({
        e_wallet_account: selectedId,
        movement_type: movType,
        amount: String(Number(movAmount)),
        movement_date: new Date().toISOString().slice(0, 10),
        post: true,
      });
      // Idempotent re-post must fail (already posted)
      try {
        await walletMovementsApi.post(created.id);
      } catch {
        /* expected if already posted */
      }
      setMovAmount('');
      setToast(isAr ? `تم ترحيل الحركة ${created.code}` : `Posted ${created.code}`);
      await reload();
      await reloadMovements(selectedId);
      setTimeout(() => setToast(''), 2500);
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  const archive = async (id: string) => {
    setBusy(true);
    try {
      await eWalletsApi.remove(id);
      await reload();
      if (selectedId === id) setSelectedId('');
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  const selected = accounts.find((a) => a.id === selectedId);

  return (
    <div className="space-y-4" dir={isAr ? 'rtl' : 'ltr'}>
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
        <h2 className="text-base font-bold text-slate-800">
          {isAr ? 'المحافظ الإلكترونية' : 'E-Wallets'}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-2 items-end">
          <label className="text-xs font-bold space-y-1">
            <span>{isAr ? 'المزود' : 'Provider'}</span>
            <select
              className="w-full border rounded-md px-2 py-1.5 text-sm"
              value={providerId}
              onChange={(e) => setProviderId(e.target.value)}
            >
              {providers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name_ar || p.code}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-bold space-y-1">
            <span>{isAr ? 'اسم المحفظة' : 'Wallet name'}</span>
            <input
              className="w-full border rounded-md px-2 py-1.5 text-sm"
              value={nameAr}
              onChange={(e) => setNameAr(e.target.value)}
            />
          </label>
          <label className="text-xs font-bold space-y-1">
            <span>{isAr ? 'رقم المحفظة' : 'Wallet #'}</span>
            <input
              className="w-full border rounded-md px-2 py-1.5 text-sm"
              value={walletNumber}
              onChange={(e) => setWalletNumber(e.target.value)}
            />
          </label>
          <label className="text-xs font-bold space-y-1">
            <span>{isAr ? 'رصيد افتتاحي' : 'Opening'}</span>
            <input
              className="w-full border rounded-md px-2 py-1.5 text-sm"
              value={opening}
              onChange={(e) => setOpening(e.target.value)}
            />
          </label>
          <button
            type="button"
            disabled={busy}
            onClick={createAccount}
            className="h-9 rounded-md bg-[#FF6900] text-white text-sm font-bold disabled:opacity-50"
          >
            {isAr ? 'إنشاء محفظة' : 'Create wallet'}
          </button>
        </div>
        {toast && <p className="text-emerald-600 text-sm font-semibold">{toast}</p>}
        {error && <p className="text-rose-600 text-sm">{error}</p>}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {loading ? (
            <p className="p-6 text-sm text-slate-500">{isAr ? 'جاري التحميل…' : 'Loading…'}</p>
          ) : accounts.length === 0 ? (
            <p className="p-8 text-center text-slate-400 text-sm font-bold">
              {isAr ? 'لا توجد محافظ' : 'No wallets'}
            </p>
          ) : (
            <table className="w-full text-xs">
              <thead className="bg-[#f06424] text-white">
                <tr>
                  <th className="px-2 py-2 text-start">{isAr ? 'الكود' : 'Code'}</th>
                  <th className="px-2 py-2 text-start">{isAr ? 'الاسم' : 'Name'}</th>
                  <th className="px-2 py-2 text-start">{isAr ? 'الرصيد' : 'Balance'}</th>
                  <th className="px-2 py-2 text-start">{isAr ? 'إجراء' : 'Action'}</th>
                </tr>
              </thead>
              <tbody>
                {accounts.map((a) => (
                  <tr
                    key={a.id}
                    className={`border-t cursor-pointer ${selectedId === a.id ? 'bg-orange-50' : ''}`}
                    onClick={() => setSelectedId(a.id)}
                  >
                    <td className="px-2 py-2 font-mono">{a.code}</td>
                    <td className="px-2 py-2">{a.name_ar}</td>
                    <td className="px-2 py-2 font-bold">{a.current_balance}</td>
                    <td className="px-2 py-2">
                      <button
                        type="button"
                        disabled={busy}
                        className="text-rose-600 font-bold"
                        onClick={(e) => {
                          e.stopPropagation();
                          archive(a.id);
                        }}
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

        <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-3">
          <h3 className="text-sm font-bold text-slate-800">
            {isAr ? 'حركة المحفظة' : 'Wallet movement'}
            {selected ? ` — ${selected.name_ar}` : ''}
          </h3>
          <div className="grid grid-cols-3 gap-2 items-end">
            <label className="text-xs font-bold space-y-1">
              <span>{isAr ? 'النوع' : 'Type'}</span>
              <select
                className="w-full border rounded-md px-2 py-1.5 text-sm"
                value={movType}
                onChange={(e) => setMovType(e.target.value as 'deposit' | 'withdrawal')}
              >
                <option value="deposit">{isAr ? 'إيداع / تحصيل' : 'Deposit'}</option>
                <option value="withdrawal">{isAr ? 'صرف' : 'Withdrawal'}</option>
              </select>
            </label>
            <label className="text-xs font-bold space-y-1">
              <span>{isAr ? 'المبلغ' : 'Amount'}</span>
              <input
                className="w-full border rounded-md px-2 py-1.5 text-sm"
                value={movAmount}
                onChange={(e) => setMovAmount(e.target.value)}
              />
            </label>
            <button
              type="button"
              disabled={busy || !selectedId}
              onClick={postMovement}
              className="h-9 rounded-md bg-slate-800 text-white text-sm font-bold disabled:opacity-50"
            >
              {isAr ? 'ترحيل' : 'Post'}
            </button>
          </div>
          <div className="max-h-56 overflow-auto border rounded-md">
            {movements.length === 0 ? (
              <p className="p-4 text-xs text-slate-400 text-center">
                {isAr ? 'لا حركات' : 'No movements'}
              </p>
            ) : (
              <table className="w-full text-[11px]">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-2 py-1 text-start">{isAr ? 'كود' : 'Code'}</th>
                    <th className="px-2 py-1 text-start">{isAr ? 'نوع' : 'Type'}</th>
                    <th className="px-2 py-1 text-start">{isAr ? 'مبلغ' : 'Amt'}</th>
                    <th className="px-2 py-1 text-start">{isAr ? 'حالة' : 'Status'}</th>
                  </tr>
                </thead>
                <tbody>
                  {movements.map((m) => (
                    <tr key={m.id} className="border-t">
                      <td className="px-2 py-1 font-mono">{m.code}</td>
                      <td className="px-2 py-1">{m.movement_type}</td>
                      <td className="px-2 py-1">{m.amount}</td>
                      <td className="px-2 py-1">{m.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
