/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useState } from 'react';
import { bankAccountsApi, chequesApi } from '@/lib/api/banking';

/** Compact create panel for payable/receivable cheques (Turso). */
export function ChequeCreateApiPanel({
  lang,
  onCreated,
}: {
  lang: 'ar' | 'en';
  onCreated?: () => void;
}) {
  const isAr = lang === 'ar';
  const [accounts, setAccounts] = useState<any[]>([]);
  const [bankAccount, setBankAccount] = useState('');
  const [direction, setDirection] = useState<'payable' | 'receivable'>('payable');
  const [chequeNumber, setChequeNumber] = useState('');
  const [partyName, setPartyName] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    bankAccountsApi
      .list()
      .then((rows) => {
        setAccounts(Array.isArray(rows) ? rows : []);
        if (rows?.[0]?.id) setBankAccount(rows[0].id);
      })
      .catch((e) => setErr(e?.message || String(e)));
  }, []);

  const submit = async () => {
    if (!bankAccount || !chequeNumber.trim() || !partyName.trim() || !(Number(amount) > 0)) {
      setErr(isAr ? 'أكمل بيانات الشيك' : 'Complete cheque fields');
      return;
    }
    setBusy(true);
    setErr('');
    try {
      const created = await chequesApi.create({
        direction,
        paper_type: 'cheque',
        bank_account: bankAccount,
        cheque_number: chequeNumber.trim(),
        party_name: partyName.trim(),
        amount: String(Number(amount)),
        due_date: dueDate,
      });
      setMsg(isAr ? `تم تسجيل الشيك ${created.code}` : `Cheque ${created.code} saved`);
      setChequeNumber('');
      setPartyName('');
      setAmount('');
      onCreated?.();
      window.dispatchEvent(new Event('mahaly-cheques-reload'));
      setTimeout(() => setMsg(''), 2500);
    } catch (e: any) {
      setErr(e?.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="mb-4 rounded-xl border border-slate-200 bg-white p-3 shadow-sm space-y-2"
      dir={isAr ? 'rtl' : 'ltr'}
    >
      <h3 className="text-sm font-black text-slate-800">
        {isAr ? 'تسجيل شيك جديد (API)' : 'Register cheque (API)'}
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-6 gap-2 items-end">
        <label className="text-[11px] font-bold space-y-1">
          <span>{isAr ? 'الاتجاه' : 'Direction'}</span>
          <select
            className="w-full border rounded-md px-2 py-1.5 text-sm"
            value={direction}
            onChange={(e) => setDirection(e.target.value as 'payable' | 'receivable')}
          >
            <option value="payable">{isAr ? 'صادر' : 'Payable'}</option>
            <option value="receivable">{isAr ? 'وارد' : 'Receivable'}</option>
          </select>
        </label>
        <label className="text-[11px] font-bold space-y-1">
          <span>{isAr ? 'الحساب البنكي' : 'Bank account'}</span>
          <select
            className="w-full border rounded-md px-2 py-1.5 text-sm"
            value={bankAccount}
            onChange={(e) => setBankAccount(e.target.value)}
          >
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name_ar || a.code}
              </option>
            ))}
          </select>
        </label>
        <label className="text-[11px] font-bold space-y-1">
          <span>{isAr ? 'رقم الشيك' : 'Cheque #'}</span>
          <input
            className="w-full border rounded-md px-2 py-1.5 text-sm"
            value={chequeNumber}
            onChange={(e) => setChequeNumber(e.target.value)}
          />
        </label>
        <label className="text-[11px] font-bold space-y-1">
          <span>{isAr ? 'الجهة' : 'Party'}</span>
          <input
            className="w-full border rounded-md px-2 py-1.5 text-sm"
            value={partyName}
            onChange={(e) => setPartyName(e.target.value)}
          />
        </label>
        <label className="text-[11px] font-bold space-y-1">
          <span>{isAr ? 'المبلغ' : 'Amount'}</span>
          <input
            className="w-full border rounded-md px-2 py-1.5 text-sm"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </label>
        <button
          type="button"
          disabled={busy}
          onClick={submit}
          className="h-9 rounded-md bg-[#FF6900] text-white text-sm font-bold disabled:opacity-50"
        >
          {isAr ? 'حفظ الشيك' : 'Save cheque'}
        </button>
      </div>
      <label className="text-[11px] font-bold inline-flex items-center gap-2">
        <span>{isAr ? 'تاريخ الاستحقاق' : 'Due date'}</span>
        <input
          type="date"
          className="border rounded-md px-2 py-1 text-sm"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
        />
      </label>
      {msg && <p className="text-emerald-600 text-xs font-semibold">{msg}</p>}
      {err && <p className="text-rose-600 text-xs">{err}</p>}
    </div>
  );
}
