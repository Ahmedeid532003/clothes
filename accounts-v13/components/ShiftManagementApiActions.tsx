/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useState } from 'react';
import { cashShiftsApi, type CashShiftDto, type ShiftOpenOptions } from '@/lib/api/accounting';

/** Compact open/close panel mounted above Studio ShiftManagementTab. */
export function ShiftManagementApiActions({
  lang,
  onChanged,
}: {
  lang: 'ar' | 'en';
  onChanged?: () => void;
}) {
  const isAr = lang === 'ar';
  const [opts, setOpts] = useState<ShiftOpenOptions | null>(null);
  const [myOpen, setMyOpen] = useState<CashShiftDto | null>(null);
  const [branch, setBranch] = useState('');
  const [treasury, setTreasury] = useState('');
  const [opening, setOpening] = useState('0');
  const [actual, setActual] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const reload = async () => {
    const [o, mine] = await Promise.all([
      cashShiftsApi.openOptions().catch(() => null),
      cashShiftsApi.myOpen().catch(() => null),
    ]);
    setOpts(o);
    setMyOpen(mine);
    if (o?.branches?.[0] && !branch) setBranch(o.branches[0].id);
    if (o?.treasuries?.[0] && !treasury) setTreasury(o.treasuries[0].id);
  };

  useEffect(() => {
    reload().catch((e) => setErr(e?.message || String(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openShift = async () => {
    setBusy(true);
    setErr('');
    try {
      await cashShiftsApi.open({
        branch,
        treasury,
        opening_balance: opening || '0',
      });
      setMsg(isAr ? 'تم فتح الوردية' : 'Shift opened');
      await reload();
      onChanged?.();
      // Soft refresh Studio list
      window.dispatchEvent(new Event('mahaly-shifts-reload'));
    } catch (e: any) {
      setErr(e?.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  const closeShift = async () => {
    if (!myOpen?.id) return;
    setBusy(true);
    setErr('');
    try {
      await cashShiftsApi.close(myOpen.id, {
        actual_balance: actual || myOpen.expected_balance || '0',
      });
      setMsg(isAr ? 'تم إغلاق الوردية' : 'Shift closed');
      await reload();
      onChanged?.();
      window.dispatchEvent(new Event('mahaly-shifts-reload'));
    } catch (e: any) {
      setErr(e?.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mb-4 rounded-xl border border-slate-200 bg-white p-3 shadow-sm space-y-2" dir={isAr ? 'rtl' : 'ltr'}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-black text-slate-800">
          {isAr ? 'فتح / إغلاق الوردية (API)' : 'Open / Close shift (API)'}
        </h3>
        {myOpen && (
          <span className="text-[11px] font-bold text-emerald-700">
            {myOpen.code} · {myOpen.treasury_name} · {isAr ? 'متوقع' : 'Book'} {myOpen.expected_balance}
          </span>
        )}
      </div>
      {!myOpen ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-2 items-end">
          <label className="text-[11px] font-bold space-y-1">
            <span>{isAr ? 'الفرع' : 'Branch'}</span>
            <select className="w-full border rounded-md px-2 py-1.5 text-sm" value={branch} onChange={(e) => setBranch(e.target.value)}>
              {(opts?.branches || []).map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </label>
          <label className="text-[11px] font-bold space-y-1">
            <span>{isAr ? 'الخزينة' : 'Treasury'}</span>
            <select className="w-full border rounded-md px-2 py-1.5 text-sm" value={treasury} onChange={(e) => setTreasury(e.target.value)}>
              {(opts?.treasuries || []).map((t) => (
                <option key={t.id} value={t.id}>{t.label || t.name_ar}</option>
              ))}
            </select>
          </label>
          <label className="text-[11px] font-bold space-y-1">
            <span>{isAr ? 'رصيد افتتاحي' : 'Opening'}</span>
            <input className="w-full border rounded-md px-2 py-1.5 text-sm" value={opening} onChange={(e) => setOpening(e.target.value)} />
          </label>
          <button type="button" disabled={busy || !opts?.can_open} onClick={openShift} className="h-9 rounded-md bg-[#FF6900] text-white text-sm font-bold disabled:opacity-50">
            {isAr ? 'فتح وردية' : 'Open shift'}
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2 items-end">
          <label className="text-[11px] font-bold space-y-1">
            <span>{isAr ? 'الرصيد الفعلي عند الإغلاق' : 'Actual balance'}</span>
            <input className="border rounded-md px-2 py-1.5 text-sm w-40" value={actual} onChange={(e) => setActual(e.target.value)} placeholder={myOpen.expected_balance} />
          </label>
          <button type="button" disabled={busy} onClick={closeShift} className="h-9 px-4 rounded-md bg-[#0a1945] text-white text-sm font-bold disabled:opacity-50">
            {isAr ? 'إغلاق الوردية' : 'Close shift'}
          </button>
        </div>
      )}
      {opts?.block_reason && !myOpen && <p className="text-xs text-amber-700">{opts.block_reason}</p>}
      {msg && <p className="text-xs text-emerald-600 font-semibold">{msg}</p>}
      {err && <p className="text-xs text-rose-600">{err}</p>}
    </div>
  );
}
