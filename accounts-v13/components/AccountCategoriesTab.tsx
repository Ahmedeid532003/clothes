/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useCallback, useEffect, useState } from 'react';
import { confirmDelete } from '@/components/ui/confirm-dialog';
import {
  banksApi,
  bankAccountsApi,
  cardAccountsApi,
  cardNetworksApi,
  eWalletsApi,
  walletProvidersApi,
} from '@/lib/api/banking';
import {
  expenseTypesApi,
  currenciesApi,
  establishmentOwnersApi,
} from '@/lib/api/accounting';
import { fetchBranches } from '@/lib/api/branches';
import { fetchEmployees } from '@/lib/api/employees';
import { whenCanvasAuthReady } from '@/lib/canvas/waitAuth';
import {
  Plus,
  Edit2,
  Trash2,
  Search,
  X,
  Maximize2,
  Minimize2,
  Landmark,
  Building2,
  CreditCard,
  Receipt,
  Smartphone,
  Coins,
  User,
  MapPin,
  StickyNote,
  Calendar,
  CheckCircle2,
  XCircle,
  Phone,
} from 'lucide-react';
const WalletIcon = Smartphone;
import { cn } from '../lib/utils';

type BoxKey = 'bank' | 'bankAccount' | 'expense' | 'visa' | 'wallet' | 'currency' | 'owner';
type Status = 'active' | 'inactive';

const INITIAL_EXPENSES = [];

function toStatus(isActive?: boolean): Status {
  return isActive === false ? 'inactive' : 'active';
}

function toActive(status: Status): boolean {
  return status === 'active';
}

function readNoteTag(notes: string, key: string): string {
  if (!notes) return '';
  for (const line of notes.split('\n')) {
    const trimmed = line.trim();
    if (trimmed.startsWith(`${key}:`)) {
      return trimmed.slice(key.length + 1).trim();
    }
  }
  return '';
}

function mergeNoteTags(notes: string, tags: Record<string, string | undefined>): string {
  const stripKeys = new Set(Object.keys(tags));
  const rest = (notes || '')
    .split('\n')
    .filter((line) => {
      const tag = line.trim().split(':')[0];
      return !stripKeys.has(tag);
    })
    .join('\n')
    .trim();
  const tagLines = Object.entries(tags)
    .filter(([, value]) => value && value.trim())
    .map(([key, value]) => `${key}:${value!.trim()}`);
  return [...tagLines, rest].filter(Boolean).join('\n');
}

function bankAccountLabel(bankName: string, accountNumber: string): string {
  return `${bankName} - ${accountNumber}`;
}

const INITIAL_BANKS = [];

const INITIAL_BANK_ACCOUNTS = [];

const INITIAL_VISA = [];

const INITIAL_WALLETS = [];

const INITIAL_CURRENCIES = [];

const INITIAL_OWNERS = [];

function StatusBadge({ status, isAr }: { status: Status; isAr: boolean }) {
  return (
    <span
      className={cn(
        'text-[10px] font-extrabold px-2 py-0.5 rounded-[6px] border flex items-center gap-1',
        status === 'active'
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
          : 'bg-rose-50 text-rose-700 border-rose-200',
      )}
    >
      {status === 'active' ? (isAr ? 'نشط' : 'Active') : isAr ? 'غير نشط' : 'Inactive'}
    </span>
  );
}

function StatusToggle({
  value,
  onChange,
  isAr,
}: {
  value: Status;
  onChange: (v: Status) => void;
  isAr: boolean;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 pt-1">
      <button
        type="button"
        onClick={() => onChange('active')}
        className={cn(
          'py-2 px-3 rounded-[8px] text-xs font-bold border flex items-center justify-center gap-1.5 transition cursor-pointer',
          value === 'active'
            ? 'bg-emerald-500 text-white border-emerald-600 shadow-xs'
            : 'bg-slate-50 text-slate-600 border-gray-300 hover:bg-slate-100',
        )}
      >
        <CheckCircle2 size={14} />
        <span>{isAr ? 'نشط' : 'Active'}</span>
      </button>
      <button
        type="button"
        onClick={() => onChange('inactive')}
        className={cn(
          'py-2 px-3 rounded-[8px] text-xs font-bold border flex items-center justify-center gap-1.5 transition cursor-pointer',
          value === 'inactive'
            ? 'bg-rose-500 text-white border-rose-600 shadow-xs'
            : 'bg-slate-50 text-slate-600 border-gray-300 hover:bg-slate-100',
        )}
      >
        <XCircle size={14} />
        <span>{isAr ? 'غير نشط' : 'Inactive'}</span>
      </button>
    </div>
  );
}

export function AccountCategoriesTab({ lang }: { lang: 'ar' | 'en' }) {
  const isAr = lang === 'ar';
  const [toast, setToast] = useState<string | null>(null);
  const [maximized, setMaximized] = useState<BoxKey | null>(null);
  const [saving, setSaving] = useState(false);
  const [branchOptions, setBranchOptions] = useState<string[]>([]);
  const [employeeOptions, setEmployeeOptions] = useState<string[]>([]);

  const [expenses, setExpenses] = useState(INITIAL_EXPENSES);
  const [banks, setBanks] = useState(INITIAL_BANKS);
  const [bankAccounts, setBankAccounts] = useState(INITIAL_BANK_ACCOUNTS);
  const [visas, setVisas] = useState(INITIAL_VISA);
  const [wallets, setWallets] = useState(INITIAL_WALLETS);
  const [currencies, setCurrencies] = useState(INITIAL_CURRENCIES);
  const [owners, setOwners] = useState(INITIAL_OWNERS);

  const [searchExpense, setSearchExpense] = useState('');
  const [searchVisa, setSearchVisa] = useState('');
  const [searchWallet, setSearchWallet] = useState('');
  const [searchBank, setSearchBank] = useState('');
  const [searchBankAccount, setSearchBankAccount] = useState('');
  const [searchCurrency, setSearchCurrency] = useState('');
  const [searchOwner, setSearchOwner] = useState('');

  const [modal, setModal] = useState<BoxKey | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [itemCode, setItemCode] = useState('');
  const [status, setStatus] = useState<Status>('active');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [bankName, setBankName] = useState('');
  const [creationDate, setCreationDate] = useState('');
  const [accountStatus, setAccountStatus] = useState<Status>('active');
  const [visaBankAccount, setVisaBankAccount] = useState('');
  const [branch, setBranch] = useState('');
  const [phone, setPhone] = useState('');
  const [employee, setEmployee] = useState('');
  const [linkedToBank, setLinkedToBank] = useState(false);
  const [linkedBankAccount, setLinkedBankAccount] = useState('');
  const [symbol, setSymbol] = useState('');
  const [exchangeRate, setExchangeRate] = useState<number | string>(1);
  const [isBaseCurrency, setIsBaseCurrency] = useState(false);

  const triggerToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const reloadAll = useCallback(async () => {
    const [
      expenseRows,
      bankRows,
      bankAccRows,
      visaRows,
      walletRows,
      currencyRows,
      ownerRows,
      branchList,
      employeeList,
    ] = await Promise.all([
      expenseTypesApi.list().catch(() => []),
      banksApi.list().catch(() => []),
      bankAccountsApi.list().catch(() => []),
      cardAccountsApi.list().catch(() => []),
      eWalletsApi.list().catch(() => []),
      currenciesApi.list().catch(() => []),
      establishmentOwnersApi.list().catch(() => []),
      fetchBranches().catch(() => []),
      fetchEmployees({ compact: true }).catch(() => []),
    ]);

    const accounts = (Array.isArray(bankAccRows) ? bankAccRows : []).map((a) => ({
      id: a.id,
      bankId: a.bank,
      bankName: a.bank_name,
      accountNumber: a.account_number,
      creationDate: (a.created_at || '').slice(0, 10) || new Date().toISOString().slice(0, 10),
      status: toStatus(a.is_active),
    }));

    const bankById = new Map(accounts.map((a) => [a.id, a]));

    setBranchOptions(
      (Array.isArray(branchList) ? branchList : [])
        .filter((b) => b.is_active !== false)
        .map((b) => b.name_ar),
    );
    setEmployeeOptions(
      Array.from(
        new Set(
          (Array.isArray(employeeList) ? employeeList : [])
            .filter((e) => e.is_active !== false)
            .map((e) => String(e.full_name || e.username || e.employee_code || '').trim())
            .filter(Boolean),
        ),
      ),
    );
    setExpenses(
      (Array.isArray(expenseRows) ? expenseRows : []).map((r) => ({
        id: r.id,
        code: r.code || r.id,
        nameAr: r.name_ar,
        nameEn: r.name_en || r.name_ar,
        status: toStatus(r.is_active),
      })),
    );
    setBanks(
      (Array.isArray(bankRows) ? bankRows : []).map((r) => ({
        id: r.id,
        nameAr: r.name_ar,
        nameEn: r.name_en || r.name_ar,
        address: r.address || '',
        notes: r.notes || '',
        status: toStatus(r.is_active),
      })),
    );
    setBankAccounts(accounts);
    setVisas(
      (Array.isArray(visaRows) ? visaRows : [])
        .filter((r) => r?.is_active !== false)
        .map((r) => {
        const linked = bankById.get(r.bank_account);
        const bankAccountDisplay =
          r.bank_account_label ||
          (linked
            ? bankAccountLabel(linked.bankName, linked.accountNumber)
            : `${r.bank_name || ''} - ${r.bank_account_number || r.bank_account_name || ''}`.trim());
        return {
          id: r.id,
          nameAr: r.name_ar,
          nameEn: r.name_en || r.name_ar,
          bankAccount: bankAccountDisplay,
          bankAccountId: r.bank_account,
          branch: r.branch_name || readNoteTag(r.notes, 'branch'),
          responsibleEmployee: r.employee_name || readNoteTag(r.notes, 'employee'),
          status: toStatus(r.is_active),
        };
      }),
    );
    setWallets(
      (Array.isArray(walletRows) ? walletRows : [])
        .filter((r) => r?.is_active !== false)
        .map((r) => {
        const linked = r.bank_account ? bankById.get(r.bank_account) : undefined;
        return {
          id: r.id,
          providerId: r.provider,
          nameAr: r.name_ar,
          nameEn: r.name_en || r.name_ar,
          phoneNumber: r.wallet_number,
          responsibleEmployee: r.responsible_name || readNoteTag(r.notes, 'employee'),
          isLinkedToBank: !!r.bank_account,
          linkedBankAccount: linked
            ? bankAccountLabel(linked.bankName, linked.accountNumber)
            : r.bank_account_name || '',
          linkedBankAccountId: r.bank_account || undefined,
          status: toStatus(r.is_active),
        };
      }),
    );
    setCurrencies(
      (Array.isArray(currencyRows) ? currencyRows : []).map((r) => ({
        id: r.id,
        code: r.code,
        nameAr: r.name_ar,
        nameEn: r.name_en || r.name_ar,
        symbol: r.symbol,
        exchangeRate: parseFloat(r.rate_to_base) || 1,
        isBaseCurrency: r.is_base,
        status: toStatus(r.is_active),
      })),
    );
    setOwners(
      (Array.isArray(ownerRows) ? ownerRows : []).map((r) => ({
        id: r.id,
        nameAr: r.name_ar,
        nameEn: r.name_en || r.name_ar,
        phone: r.phone || '',
        notes: r.notes || '',
        status: toStatus(r.is_active),
      })),
    );
  }, []);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        await reloadAll();
      } catch (err) {
        if (!cancelled) console.error(err);
      }
    };
    const stop = whenCanvasAuthReady('mahaly-accounts-auth-ready', () => {
      void run();
    });
    return () => {
      cancelled = true;
      stop();
    };
  }, [reloadAll]);

  const resolveBankAccountId = (label: string): string | undefined => {
    const hit = bankAccounts.find(
      (a) => bankAccountLabel(a.bankName, a.accountNumber) === label,
    );
    return hit?.id;
  };

  const resolveBankIdByName = (bankNameAr: string): string | undefined => {
    return banks.find((b) => b.nameAr === bankNameAr)?.id;
  };

  const ensureCardNetworkId = async (): Promise<string> => {
    const nets = await cardNetworksApi.list().catch(() => []);
    if (Array.isArray(nets) && nets[0]?.id) return nets[0].id;
    const created = await cardNetworksApi.create({
      name_ar: isAr ? 'شبكة بطاقات' : 'Card network',
      name_en: 'Card network',
      is_active: true,
    });
    return created.id;
  };

  const ensureWalletProviderId = async (providerName: string): Promise<string> => {
    const providers = await walletProvidersApi.list().catch(() => []);
    const list = Array.isArray(providers) ? providers : [];
    const exact = list.find((p) => p.name_ar === providerName);
    if (exact?.id) return exact.id;
    if (list[0]?.id) return list[0].id;
    const created = await walletProvidersApi.create({
      name_ar: providerName || (isAr ? 'محفظة' : 'Wallet'),
      name_en: providerName || 'Wallet',
      is_active: true,
    });
    return created.id;
  };

  const filteredExpenses = expenses.filter((ce) => {
    const q = searchExpense.toLowerCase().trim();
    if (!q) return true;
    return ce.nameAr.includes(q) || ce.nameEn.toLowerCase().includes(q) || ce.id.toLowerCase().includes(q);
  });
  const filteredVisas = visas.filter((ce) => {
    const q = searchVisa.toLowerCase().trim();
    if (!q) return true;
    return (
      ce.nameAr.includes(q) ||
      ce.nameEn.toLowerCase().includes(q) ||
      ce.bankAccount.includes(q) ||
      ce.id.toLowerCase().includes(q)
    );
  });
  const filteredWallets = wallets.filter((ce) => {
    const q = searchWallet.toLowerCase().trim();
    if (!q) return true;
    return (
      ce.nameAr.includes(q) ||
      ce.nameEn.toLowerCase().includes(q) ||
      ce.phoneNumber.includes(q) ||
      ce.responsibleEmployee.includes(q) ||
      ce.id.toLowerCase().includes(q)
    );
  });
  const filteredBanks = banks.filter((ce) => {
    const q = searchBank.toLowerCase().trim();
    if (!q) return true;
    return (
      ce.nameAr.includes(q) ||
      ce.nameEn.toLowerCase().includes(q) ||
      ce.address.includes(q) ||
      ce.notes.includes(q) ||
      ce.id.toLowerCase().includes(q)
    );
  });
  const filteredBankAccounts = bankAccounts.filter((ce) => {
    const q = searchBankAccount.toLowerCase().trim();
    if (!q) return true;
    return (
      ce.accountNumber.includes(q) ||
      ce.bankName.includes(q) ||
      ce.creationDate.includes(q) ||
      ce.id.toLowerCase().includes(q)
    );
  });
  const filteredCurrencies = currencies.filter((ce) => {
    const q = searchCurrency.toLowerCase().trim();
    if (!q) return true;
    return (
      ce.nameAr.includes(q) ||
      ce.nameEn.toLowerCase().includes(q) ||
      ce.symbol.toLowerCase().includes(q) ||
      ce.id.toLowerCase().includes(q)
    );
  });
  const filteredOwners = owners.filter((ce) => {
    const q = searchOwner.toLowerCase().trim();
    if (!q) return true;
    return ce.nameAr.includes(q) || ce.nameEn.toLowerCase().includes(q) || ce.id.toLowerCase().includes(q);
  });

  const openAdd = (box: BoxKey) => {
    setModal(box);
    setEditingId(null);
    setNameAr('');
    setNameEn('');
    setItemCode('');
    setStatus('active');
    setAddress('');
    setNotes('');
    setPhone('');
    setSymbol('');
    setExchangeRate(1);
    setIsBaseCurrency(false);
    if (box === 'expense') {
      void expenseTypesApi
        .nextCode({})
        .then((r) => setItemCode(r?.code || ''))
        .catch(() => setItemCode(''));
    }
    if (box === 'visa') {
      setVisaBankAccount(
        bankAccounts.length > 0 ? `${bankAccounts[0].bankName} - ${bankAccounts[0].accountNumber}` : '',
      );
      setBranch(branchOptions[0] || '');
    } else if (box === 'wallet') {
      setPhone('');
      setEmployee(employeeOptions[0] || '');
      setLinkedToBank(false);
      setLinkedBankAccount(
        bankAccounts.length > 0 ? `${bankAccounts[0].bankName} - ${bankAccounts[0].accountNumber}` : '',
      );
    } else if (box === 'bankAccount') {
      setAccountNumber('');
      setBankName(banks.length > 0 ? banks[0].nameAr : '');
      setCreationDate(new Date().toISOString().split('T')[0]);
      setAccountStatus('active');
    }
  };

  const openEdit = (box: BoxKey, item: any) => {
    setModal(box);
    setEditingId(item.id);
    if (box === 'expense' || box === 'visa' || box === 'wallet' || box === 'bank' || box === 'currency' || box === 'owner') {
      setNameAr(item.nameAr || '');
      setNameEn(item.nameEn || item.nameAr || '');
      setStatus(item.status || 'active');
    }
    if (box === 'expense') {
      setItemCode(item.code || '');
    }
    if (box === 'bank') {
      setAddress(item.address || '');
      setNotes(item.notes || '');
    }
    if (box === 'bankAccount') {
      setAccountNumber(item.accountNumber || '');
      setBankName(item.bankName || (banks[0]?.nameAr ?? ''));
      setCreationDate(item.creationDate || new Date().toISOString().split('T')[0]);
      setAccountStatus(item.status || 'active');
    }
    if (box === 'visa') {
      setVisaBankAccount(item.bankAccount || '');
      setBranch(item.branch || branchOptions[0] || '');
    }
    if (box === 'wallet') {
      setPhone(item.phoneNumber || '');
      setEmployee(item.responsibleEmployee || employeeOptions[0] || '');
      setLinkedToBank(!!item.isLinkedToBank);
      setLinkedBankAccount(
        item.linkedBankAccount ||
          (bankAccounts.length > 0 ? `${bankAccounts[0].bankName} - ${bankAccounts[0].accountNumber}` : ''),
      );
    }
    if (box === 'currency') {
      setSymbol(item.symbol || '');
      setExchangeRate(item.exchangeRate ?? 1);
      setIsBaseCurrency(!!item.isBaseCurrency);
    }
    if (box === 'owner') {
      setPhone(item.phone || '');
      setNotes(item.notes || '');
    }
  };

  const handleDelete = async (box: BoxKey, id: string) => {
    if (box === 'currency') {
      const cur = currencies.find((c) => c.id === id);
      if (cur?.isBaseCurrency) {
        alert(isAr ? 'لا يمكن حذف العملة الأساسية للنظام' : 'Cannot delete the system base currency');
        return;
      }
    }
    if (!(await confirmDelete(isAr ? 'هل أنت متأكد من الحذف؟' : 'Are you sure you want to delete?'))) return;
    setSaving(true);
    try {
      if (box === 'expense') await expenseTypesApi.remove(id);
      else if (box === 'visa') await cardAccountsApi.remove(id);
      else if (box === 'wallet') await eWalletsApi.remove(id);
      else if (box === 'bank') await banksApi.remove(id);
      else if (box === 'bankAccount') await bankAccountsApi.remove(id);
      else if (box === 'currency') await currenciesApi.update(id, { is_active: false });
      else if (box === 'owner') await establishmentOwnersApi.remove(id);
      await reloadAll();
      triggerToast(isAr ? 'تم الحذف بنجاح' : 'Deleted successfully');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      alert(message || (isAr ? 'فشل الحذف' : 'Delete failed'));
    } finally {
      setSaving(false);
    }
  };

  const ensureCanvasAuth = async (): Promise<boolean> => {
    try {
      if (localStorage.getItem('access_token')) return true;
    } catch {
      /* ignore */
    }
    // اطلب من الصفحة الأم إعادة إرسال التوكن للـ iframe
    try {
      window.parent?.postMessage({ type: 'accounts-v13-ready' }, window.location.origin);
    } catch {
      /* ignore */
    }
    await new Promise((r) => setTimeout(r, 500));
    try {
      return Boolean(localStorage.getItem('access_token'));
    } catch {
      return false;
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || !modal) return;
    setSaving(true);
    try {
      if (!(await ensureCanvasAuth())) {
        throw new Error(
          isAr
            ? 'انتهت الجلسة أو لم يُحفظ توكن الدخول داخل الشاشة. أعد تسجيل الدخول ثم حاول الحفظ مرة أخرى.'
            : 'Session expired or auth token missing in canvas. Please sign in again and retry.',
        );
      }
      if (modal === 'expense') {
        if (!nameAr.trim()) return;
        const body = {
          name_ar: nameAr.trim(),
          name_en: (nameEn || nameAr).trim(),
          code: itemCode.trim() || undefined,
          is_active: toActive(status),
        };
        if (editingId) {
          await expenseTypesApi.update(editingId, body);
          triggerToast(isAr ? 'تم تعديل نوع المصروف بنجاح' : 'Expense type updated');
        } else {
          await expenseTypesApi.create(body);
          triggerToast(isAr ? 'تم إضافة نوع المصروف بنجاح' : 'Expense type added');
        }
      } else if (modal === 'visa') {
        if (!nameAr.trim()) return;
        const bankAccountId = resolveBankAccountId(visaBankAccount);
        if (!bankAccountId) {
          throw new Error(isAr ? 'اختر حساباً بنكياً صالحاً' : 'Select a valid bank account');
        }
        const networkId = await ensureCardNetworkId();
        const body = {
          name_ar: nameAr.trim(),
          name_en: (nameEn || nameAr).trim(),
          card_network: networkId,
          bank_account: bankAccountId,
          branch_name: branch,
          employee_name: employee,
          notes: mergeNoteTags('', { branch, employee }),
          is_active: toActive(status),
        };
        if (editingId) {
          await cardAccountsApi.update(editingId, body);
          triggerToast(isAr ? 'تم تعديل ماكينة الفيزا بنجاح' : 'Visa machine updated');
        } else {
          await cardAccountsApi.create({
            ...body,
            opening_balance: '0',
          });
          triggerToast(isAr ? 'تم إضافة ماكينة الفيزا بنجاح' : 'Visa machine added');
        }
      } else if (modal === 'wallet') {
        if (!nameAr.trim()) return;
        const providerId = await ensureWalletProviderId(nameAr.trim());
        const linkedId = linkedToBank ? resolveBankAccountId(linkedBankAccount) : undefined;
        const body: Record<string, unknown> = {
          name_ar: nameAr.trim(),
          name_en: (nameEn || nameAr).trim(),
          provider: providerId,
          wallet_number: phone.trim(),
          responsible_name: linkedToBank ? '' : employee,
          notes: linkedToBank ? '' : mergeNoteTags('', { employee }),
          bank_account: linkedToBank ? linkedId || null : null,
          is_active: toActive(status),
        };
        if (editingId) {
          await eWalletsApi.update(editingId, body);
          triggerToast(isAr ? 'تم تعديل المحفظة بنجاح' : 'E-Wallet updated');
        } else {
          await eWalletsApi.create({
            ...body,
            opening_balance: '0',
          });
          triggerToast(isAr ? 'تم إضافة المحفظة بنجاح' : 'E-Wallet added');
        }
      } else if (modal === 'bank') {
        if (!nameAr.trim()) return;
        const body = {
          name_ar: nameAr.trim(),
          name_en: (nameEn || nameAr).trim(),
          address: address.trim(),
          notes: notes.trim(),
          is_active: toActive(status),
        };
        if (editingId) {
          await banksApi.update(editingId, body);
          triggerToast(isAr ? 'تم تعديل البنك بنجاح' : 'Bank updated');
        } else {
          await banksApi.create(body);
          triggerToast(isAr ? 'تم إضافة البنك بنجاح' : 'Bank added');
        }
      } else if (modal === 'bankAccount') {
        if (!accountNumber.trim()) return;
        const bankId = resolveBankIdByName(bankName);
        if (!bankId) {
          throw new Error(isAr ? 'اختر بنكاً صالحاً' : 'Select a valid bank');
        }
        const body = {
          name_ar: accountNumber.trim(),
          name_en: accountNumber.trim(),
          bank: bankId,
          account_number: accountNumber.trim(),
          is_active: toActive(accountStatus),
        };
        if (editingId) {
          await bankAccountsApi.update(editingId, body);
          triggerToast(isAr ? 'تم تعديل الحساب البنكي بنجاح' : 'Bank account updated');
        } else {
          await bankAccountsApi.create({
            ...body,
            opening_balance: '0',
          });
          triggerToast(isAr ? 'تم إضافة الحساب البنكي بنجاح' : 'Bank account added');
        }
      } else if (modal === 'currency') {
        if (!nameAr.trim()) return;
        const rate = parseFloat(String(exchangeRate)) || 1;
        const code = (symbol || nameAr).trim().slice(0, 3).toUpperCase() || 'CUR';
        const body = {
          code,
          name_ar: nameAr.trim(),
          name_en: (nameEn || nameAr).trim(),
          symbol: symbol || code,
          rate_to_base: String(isBaseCurrency ? 1 : rate),
          is_base: isBaseCurrency,
          is_active: toActive(status),
        };
        if (editingId) {
          await currenciesApi.update(editingId, body);
          triggerToast(isAr ? 'تم تعديل بيانات العملة بنجاح' : 'Currency updated');
        } else {
          await currenciesApi.create(body);
          triggerToast(isAr ? 'تم إضافة العملة بنجاح' : 'Currency added');
        }
      } else if (modal === 'owner') {
        if (!nameAr.trim()) return;
        const body = {
          name_ar: nameAr.trim(),
          name_en: (nameEn || nameAr).trim(),
          phone: phone.trim(),
          notes: notes.trim(),
          is_active: toActive(status),
        };
        if (editingId) {
          await establishmentOwnersApi.update(editingId, body);
          triggerToast(isAr ? 'تم تعديل بيانات المالك بنجاح' : 'Owner updated');
        } else {
          await establishmentOwnersApi.create(body);
          triggerToast(isAr ? 'تم إضافة المالك بنجاح' : 'Owner added');
        }
      }
      await reloadAll();
      setModal(null);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      alert(message || (isAr ? 'فشل الحفظ' : 'Save failed'));
    } finally {
      setSaving(false);
    }
  };

  const maxBtn = (key: BoxKey) => (
    <button
      type="button"
      onClick={() => setMaximized(maximized === key ? null : key)}
      className="p-1 border border-gray-300 hover:border-[#FF6900] hover:bg-slate-50 text-slate-500 rounded-[8px] transition cursor-pointer"
      title={isAr ? 'تكبير / تصغير' : 'Maximize / Minimize'}
    >
      {maximized === key ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
    </button>
  );

  const addBtn = (key: BoxKey) => (
    <button
      type="button"
      onClick={() => openAdd(key)}
      className="text-[11.5px] font-black bg-[#FF6900] hover:bg-[#e65c00] text-white px-3 py-1.5 rounded-[8px] flex items-center gap-1 transition shadow-xs cursor-pointer"
    >
      <Plus size={13} strokeWidth={3} />
      <span>{isAr ? 'إضافة' : 'Add'}</span>
    </button>
  );

  const searchInput = (value: string, onChange: (v: string) => void) => (
    <div className="relative w-full">
      <Search
        className="absolute top-2.5 left-2.5 rtl:left-auto rtl:right-2.5 text-slate-400 pointer-events-none"
        size={13}
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={isAr ? 'البحث والتصفية...' : 'Search and filter...'}
        className="w-full h-8 pl-8 pr-3 rtl:pr-8 rtl:pl-3 text-[11.5px] bg-slate-50 border border-gray-300 rounded-[8px] outline-none focus:bg-white focus:border-[#FF6900] transition-all"
      />
    </div>
  );

  const empty = (
    <div className="text-center py-6 text-slate-400 text-xs">
      {isAr ? 'لا توجد نتائج مطابقة' : 'No matching items found'}
    </div>
  );

  const modalTitle = (() => {
    if (!modal) return '';
    if (editingId) {
      if (modal === 'expense') return isAr ? 'تعديل نوع المصروف' : 'Edit Expense Type';
      if (modal === 'visa') return isAr ? 'تعديل ماكينة الفيزا' : 'Edit Visa Machine';
      if (modal === 'wallet') return isAr ? 'تعديل المحفظة الإلكترونية' : 'Edit E-Wallet';
      if (modal === 'bank') return isAr ? 'تعديل بيانات البنك' : 'Edit Bank Information';
      if (modal === 'currency') return isAr ? 'تعديل بيانات العملة' : 'Edit Currency';
      if (modal === 'owner') return isAr ? 'تعديل بيانات المالك' : 'Edit Owner Information';
      return isAr ? 'تعديل الحساب البنكي' : 'Edit Bank Account';
    }
    if (modal === 'expense') return isAr ? 'إضافة نوع مصروف جديد' : 'Add New Expense Type';
    if (modal === 'visa') return isAr ? 'إضافة ماكينة فيزا جديدة' : 'Add New Visa Machine';
    if (modal === 'wallet') return isAr ? 'إضافة محفظة إلكترونية جديدة' : 'Add New E-Wallet';
    if (modal === 'bank') return isAr ? 'إضافة بنك جديد' : 'Add New Bank';
    if (modal === 'currency') return isAr ? 'إضافة عملة جديدة' : 'Add New Currency';
    if (modal === 'owner') return isAr ? 'إضافة مالك منشأة جديد' : 'Add New Establishment Owner';
    return isAr ? 'إضافة حساب بنكي جديد' : 'Add New Bank Account';
  })();

  const ModalIcon =
    modal === 'expense'
      ? Receipt
      : modal === 'visa'
        ? CreditCard
        : modal === 'wallet'
          ? WalletIcon
          : modal === 'bank'
            ? Building2
            : modal === 'bankAccount'
              ? Landmark
              : modal === 'currency'
                ? Coins
                : User;

  return (
    <div className={cn('space-y-6 font-sans', isAr && 'rtl font-[Cairo] text-right')}>
      {toast && (
        <div className="fixed bottom-5 left-5 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-xl z-50 animate-bounce flex items-center gap-2 text-xs font-bold">
          <span className="w-2 h-2 rounded-full bg-[#FF6900] animate-pulse" />
          <span>{toast}</span>
        </div>
      )}

      <div className="bg-white shadow-xs border border-gray-300 rounded-[12px] h-[76px] pt-[9px] pb-[9px] px-[12px] my-0 -mx-[8px]">
        <div className="flex items-center justify-between h-full gap-4">
          <div className="space-y-0.5 overflow-hidden">
            <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate">
              <Landmark className="w-5 h-5 text-[#FF6900] shrink-0" />
              <span className="truncate">{isAr ? 'تصنيفات الحسابات' : 'Account Categories'}</span>
            </h2>
            <p className="text-[10px] sm:text-xs text-slate-500 truncate">
              {isAr
                ? 'إدارة المصروفات، البنوك، حسابات البنوك، ماكينات الفيزا، المحافظ الإلكترونية، والعملات'
                : 'Manage expense types, banks, bank accounts, POS machines, e-wallets, and currencies'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="bg-orange-50 text-[#FF6900] text-xs font-black px-3 h-[38px] flex items-center justify-center rounded-[8px] border border-orange-100 whitespace-nowrap">
              {isAr ? 'إجمالي التصنيفات: 7' : 'Total Classifications: 7'}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mt-6 -mx-[8px]">
        {/* 1. Banks */}
        {(!maximized || maximized === 'bank') && (
          <div
            className={cn(
              'bg-white border border-gray-300 rounded-[12px] p-5 shadow-xs space-y-4 flex flex-col justify-between hover:border-gray-400 transition-all',
              maximized === 'bank' && 'xl:col-span-2',
            )}
          >
            <div>
              <div className="flex items-center justify-between border-b border-gray-200 pb-3">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 bg-indigo-50 text-indigo-600 rounded-[8px]">
                    <Building2 size={18} />
                  </span>
                  <div>
                    <h4 className="text-[14px] font-black text-slate-800">{isAr ? '1. البنوك' : '1. Banks'}</h4>
                  </div>
                  <span className="bg-indigo-50 text-indigo-700 text-[11px] font-extrabold px-2 py-0.5 rounded-[6px] border border-indigo-100">
                    {banks.length}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {maxBtn('bank')}
                  {addBtn('bank')}
                </div>
              </div>
              <div className="pt-3">{searchInput(searchBank, setSearchBank)}</div>
              <div className="max-h-[350px] overflow-y-auto space-y-2 pt-3">
                {filteredBanks.length === 0
                  ? empty
                  : filteredBanks.map((ce) => (
                      <div
                        key={ce.id}
                        className="p-3 border border-gray-200 bg-slate-50/60 hover:bg-white rounded-[8px] text-[12.5px] space-y-2 transition-colors shadow-2xs"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <p className="font-bold text-slate-800">{isAr ? ce.nameAr : ce.nameEn}</p>
                            <StatusBadge status={ce.status} isAr={isAr} />
                          </div>
                          <div className="flex items-center gap-1 bg-white border border-gray-300 rounded-[8px] p-0.5">
                            <button
                              type="button"
                              onClick={() => openEdit('bank', ce)}
                              className="p-1 hover:bg-slate-100 text-sky-600 rounded-[6px] transition cursor-pointer"
                              title={isAr ? 'تعديل' : 'Edit'}
                            >
                              <Edit2 size={12} strokeWidth={2.5} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete('bank', ce.id)}
                              className="p-1 hover:bg-slate-100 text-rose-600 rounded-[6px] transition cursor-pointer"
                              title={isAr ? 'حذف' : 'Delete'}
                            >
                              <Trash2 size={12} strokeWidth={2.5} />
                            </button>
                          </div>
                        </div>
                        <div className="space-y-1 text-[11px]">
                          {ce.address && (
                            <div className="flex items-center gap-1.5 text-slate-600 bg-indigo-50/50 border border-indigo-100 px-2 py-0.5 rounded-[6px]">
                              <MapPin size={12} className="text-indigo-600 shrink-0" />
                              <span className="truncate">{ce.address}</span>
                            </div>
                          )}
                          {ce.notes && (
                            <div className="flex items-center gap-1.5 text-slate-500 bg-slate-100/70 border border-gray-200 px-2 py-0.5 rounded-[6px]">
                              <StickyNote size={12} className="text-slate-400 shrink-0" />
                              <span className="truncate">{ce.notes}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
              </div>
            </div>
          </div>
        )}

        {/* 2. Bank Accounts */}
        {(!maximized || maximized === 'bankAccount') && (
          <div
            className={cn(
              'bg-white border border-gray-300 rounded-[12px] p-5 shadow-xs space-y-4 flex flex-col justify-between hover:border-gray-400 transition-all',
              maximized === 'bankAccount' && 'xl:col-span-2',
            )}
          >
            <div>
              <div className="flex items-center justify-between border-b border-gray-200 pb-3">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 bg-violet-50 text-violet-600 rounded-[8px]">
                    <Landmark size={18} />
                  </span>
                  <div>
                    <h4 className="text-[14px] font-black text-slate-800">
                      {isAr ? '2. حسابات البنوك' : '2. Bank Accounts'}
                    </h4>
                  </div>
                  <span className="bg-violet-50 text-violet-700 text-[11px] font-extrabold px-2 py-0.5 rounded-[6px] border border-violet-100">
                    {bankAccounts.length}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {maxBtn('bankAccount')}
                  {addBtn('bankAccount')}
                </div>
              </div>
              <div className="pt-3">{searchInput(searchBankAccount, setSearchBankAccount)}</div>
              <div className="max-h-[350px] overflow-y-auto space-y-2 pt-3">
                {filteredBankAccounts.length === 0
                  ? empty
                  : filteredBankAccounts.map((ce) => (
                      <div
                        key={ce.id}
                        className="p-3 border border-gray-200 bg-slate-50/60 hover:bg-white rounded-[8px] text-[12.5px] space-y-2 transition-colors shadow-2xs"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-mono font-bold text-slate-800 tracking-wide">{ce.accountNumber}</p>
                            <p className="text-[11px] text-slate-500 font-bold">{ce.bankName}</p>
                          </div>
                          <div className="flex items-center gap-1 bg-white border border-gray-300 rounded-[8px] p-0.5">
                            <button
                              type="button"
                              onClick={() => openEdit('bankAccount', ce)}
                              className="p-1 hover:bg-slate-100 text-sky-600 rounded-[6px] transition cursor-pointer"
                            >
                              <Edit2 size={12} strokeWidth={2.5} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete('bankAccount', ce.id)}
                              className="p-1 hover:bg-slate-100 text-rose-600 rounded-[6px] transition cursor-pointer"
                            >
                              <Trash2 size={12} strokeWidth={2.5} />
                            </button>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                          <div className="flex items-center gap-1.5 text-slate-600 bg-slate-100/70 border border-gray-200 px-2 py-0.5 rounded-[6px]">
                            <Calendar size={12} className="text-slate-500 shrink-0" />
                            <span className="font-mono truncate">{ce.creationDate}</span>
                          </div>
                          <div
                            className={cn(
                              'flex items-center gap-1.5 px-2 py-0.5 rounded-[6px] border font-bold',
                              ce.status === 'active'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200',
                            )}
                          >
                            {ce.status === 'active' ? (
                              <CheckCircle2 size={12} className="text-emerald-600 shrink-0" />
                            ) : (
                              <XCircle size={12} className="text-rose-600 shrink-0" />
                            )}
                            <span>{ce.status === 'active' ? (isAr ? 'نشط' : 'Active') : isAr ? 'غير نشط' : 'Inactive'}</span>
                          </div>
                        </div>
                      </div>
                    ))}
              </div>
            </div>
          </div>
        )}

        {/* 3. Expense Types */}
        {(!maximized || maximized === 'expense') && (
          <div
            className={cn(
              'bg-white border border-gray-300 rounded-[12px] p-5 shadow-xs space-y-4 flex flex-col justify-between hover:border-gray-400 transition-all',
              maximized === 'expense' && 'xl:col-span-2',
            )}
          >
            <div>
              <div className="flex items-center justify-between border-b border-gray-200 pb-3">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 bg-orange-50 text-[#FF6900] rounded-[8px]">
                    <Receipt size={18} />
                  </span>
                  <div>
                    <h4 className="text-[14px] font-black text-slate-800">
                      {isAr ? '3. أنواع المصروفات' : '3. Expense Types'}
                    </h4>
                  </div>
                  <span className="bg-orange-50 text-[#FF6900] text-[11px] font-extrabold px-2 py-0.5 rounded-[6px] border border-orange-100">
                    {expenses.length}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {maxBtn('expense')}
                  {addBtn('expense')}
                </div>
              </div>
              <div className="pt-3">{searchInput(searchExpense, setSearchExpense)}</div>
              <div className="max-h-[350px] overflow-y-auto space-y-2 pt-3">
                {filteredExpenses.length === 0
                  ? empty
                  : filteredExpenses.map((ce) => (
                      <div
                        key={ce.id}
                        className="p-2.5 border border-gray-200 bg-slate-50/60 hover:bg-white rounded-[8px] text-[12.5px] flex items-center justify-between transition-colors shadow-2xs"
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <p className="font-bold text-slate-800">{isAr ? ce.nameAr : ce.nameEn}</p>
                            <StatusBadge status={ce.status} isAr={isAr} />
                          </div>
                          <p className="text-[10px] text-slate-400 font-mono">
                            {isAr ? 'كود: ' : 'Code: '}
                            {ce.code || ce.id}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 bg-white border border-gray-300 rounded-[8px] p-0.5">
                          <button
                            type="button"
                            onClick={() => openEdit('expense', ce)}
                            className="p-1 hover:bg-slate-100 text-sky-600 rounded-[6px] transition cursor-pointer"
                          >
                            <Edit2 size={12} strokeWidth={2.5} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete('expense', ce.id)}
                            className="p-1 hover:bg-slate-100 text-rose-600 rounded-[6px] transition cursor-pointer"
                          >
                            <Trash2 size={12} strokeWidth={2.5} />
                          </button>
                        </div>
                      </div>
                    ))}
              </div>
            </div>
          </div>
        )}

        {/* 4. Visa */}
        {(!maximized || maximized === 'visa') && (
          <div
            className={cn(
              'bg-white border border-gray-300 rounded-[12px] p-5 shadow-xs space-y-4 flex flex-col justify-between hover:border-gray-400 transition-all',
              maximized === 'visa' && 'xl:col-span-2',
            )}
          >
            <div>
              <div className="flex items-center justify-between border-b border-gray-200 pb-3">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 bg-blue-50 text-blue-600 rounded-[8px]">
                    <CreditCard size={18} />
                  </span>
                  <div>
                    <h4 className="text-[14px] font-black text-slate-800">
                      {isAr ? '4. ماكينات الفيزا' : '4. Visa Machines'}
                    </h4>
                  </div>
                  <span className="bg-blue-50 text-blue-700 text-[11px] font-extrabold px-2 py-0.5 rounded-[6px] border border-blue-100">
                    {visas.length}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {maxBtn('visa')}
                  {addBtn('visa')}
                </div>
              </div>
              <div className="pt-3">{searchInput(searchVisa, setSearchVisa)}</div>
              <div className="max-h-[350px] overflow-y-auto space-y-2 pt-3">
                {filteredVisas.length === 0
                  ? empty
                  : filteredVisas.map((ce) => (
                      <div
                        key={ce.id}
                        className="p-3 border border-gray-200 bg-slate-50/60 hover:bg-white rounded-[8px] text-[12.5px] space-y-2 transition-colors shadow-2xs"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <p className="font-bold text-slate-800">{isAr ? ce.nameAr : ce.nameEn}</p>
                            <StatusBadge status={ce.status} isAr={isAr} />
                          </div>
                          <div className="flex items-center gap-1 bg-white border border-gray-300 rounded-[8px] p-0.5">
                            <button
                              type="button"
                              onClick={() => openEdit('visa', ce)}
                              className="p-1 hover:bg-slate-100 text-sky-600 rounded-[6px] transition cursor-pointer"
                            >
                              <Edit2 size={12} strokeWidth={2.5} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete('visa', ce.id)}
                              className="p-1 hover:bg-slate-100 text-rose-600 rounded-[6px] transition cursor-pointer"
                            >
                              <Trash2 size={12} strokeWidth={2.5} />
                            </button>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                          <div className="flex items-center gap-1.5 text-slate-600 bg-blue-50/60 border border-blue-100 px-2.5 py-1 rounded-[6px]">
                            <Landmark size={12} className="text-blue-600 shrink-0" />
                            <span className="font-medium truncate">{ce.bankAccount}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-slate-600 bg-amber-50/60 border border-amber-100 px-2.5 py-1 rounded-[6px]">
                            <MapPin size={12} className="text-amber-600 shrink-0" />
                            <span className="font-medium truncate">
                              {ce.branch || (isAr ? 'الفرع الرئيسي' : 'Main Branch')}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
              </div>
            </div>
          </div>
        )}

        {/* 5. E-Wallets */}
        {(!maximized || maximized === 'wallet') && (
          <div
            className={cn(
              'bg-white border border-gray-300 rounded-[12px] p-5 shadow-xs space-y-4 flex flex-col justify-between hover:border-gray-400 transition-all',
              maximized === 'wallet' && 'xl:col-span-2',
            )}
          >
            <div>
              <div className="flex items-center justify-between border-b border-gray-200 pb-3">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 bg-emerald-50 text-emerald-600 rounded-[8px]">
                    <WalletIcon size={18} />
                  </span>
                  <div>
                    <h4 className="text-[14px] font-black text-slate-800">
                      {isAr ? '5. المحافظ الإلكترونية' : '5. E-Wallets'}
                    </h4>
                  </div>
                  <span className="bg-emerald-50 text-emerald-700 text-[11px] font-extrabold px-2 py-0.5 rounded-[6px] border border-emerald-100">
                    {wallets.length}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {maxBtn('wallet')}
                  {addBtn('wallet')}
                </div>
              </div>
              <div className="pt-3">{searchInput(searchWallet, setSearchWallet)}</div>
              <div className="max-h-[350px] overflow-y-auto space-y-2 pt-3">
                {filteredWallets.length === 0
                  ? empty
                  : filteredWallets.map((ce) => (
                      <div
                        key={ce.id}
                        className="p-3 border border-gray-200 bg-slate-50/60 hover:bg-white rounded-[8px] text-[12.5px] space-y-2 transition-colors shadow-2xs"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <p className="font-bold text-slate-800">{isAr ? ce.nameAr : ce.nameEn}</p>
                            <StatusBadge status={ce.status} isAr={isAr} />
                          </div>
                          <div className="flex items-center gap-1 bg-white border border-gray-300 rounded-[8px] p-0.5">
                            <button
                              type="button"
                              onClick={() => openEdit('wallet', ce)}
                              className="p-1 hover:bg-slate-100 text-sky-600 rounded-[6px] transition cursor-pointer"
                            >
                              <Edit2 size={12} strokeWidth={2.5} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete('wallet', ce.id)}
                              className="p-1 hover:bg-slate-100 text-rose-600 rounded-[6px] transition cursor-pointer"
                            >
                              <Trash2 size={12} strokeWidth={2.5} />
                            </button>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 gap-1.5 text-[11px]">
                          {ce.isLinkedToBank ? (
                            <div className="flex items-center gap-1.5 text-blue-600 bg-blue-50/50 border border-blue-100 px-2 py-0.5 rounded-[6px]">
                              <Landmark size={12} className="shrink-0" />
                              <span className="truncate font-bold">
                                {isAr ? 'مرتبط بحساب: ' : 'Linked to: '} {ce.linkedBankAccount}
                              </span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5 text-slate-600 bg-slate-100/70 border border-gray-200 px-2 py-0.5 rounded-[6px]">
                              <User size={12} className="text-slate-400 shrink-0" />
                              <span className="truncate font-bold">
                                {isAr ? 'الموظف المسؤول: ' : 'Responsible: '} {ce.responsibleEmployee}
                              </span>
                            </div>
                          )}
                          <div className="flex items-center gap-1.5 text-slate-500 bg-slate-50/80 border border-gray-100 px-2 py-0.5 rounded-[6px]">
                            <WalletIcon size={12} className="text-slate-400 shrink-0" />
                            <span className="font-mono truncate">{ce.phoneNumber}</span>
                          </div>
                        </div>
                      </div>
                    ))}
              </div>
            </div>
          </div>
        )}

        {/* 6. Currencies */}
        {(!maximized || maximized === 'currency') && (
          <div
            className={cn(
              'bg-white border border-gray-300 rounded-[12px] p-5 shadow-xs space-y-4 flex flex-col justify-between hover:border-gray-400 transition-all',
              maximized === 'currency' && 'xl:col-span-2',
            )}
          >
            <div>
              <div className="flex items-center justify-between border-b border-gray-200 pb-3">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 bg-amber-50 text-amber-600 rounded-[8px]">
                    <Coins size={18} />
                  </span>
                  <div>
                    <h4 className="text-[14px] font-black text-slate-800">
                      {isAr ? '6. العملات وسعر الصرف' : '6. Currencies & Exchange Rates'}
                    </h4>
                  </div>
                  <span className="bg-amber-50 text-amber-700 text-[11px] font-extrabold px-2 py-0.5 rounded-[6px] border border-amber-100">
                    {currencies.length}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {maxBtn('currency')}
                  {addBtn('currency')}
                </div>
              </div>
              <div className="pt-3">{searchInput(searchCurrency, setSearchCurrency)}</div>
              <div className="max-h-[350px] overflow-y-auto space-y-2 pt-3">
                {filteredCurrencies.length === 0
                  ? empty
                  : filteredCurrencies.map((ce) => (
                      <div
                        key={ce.id}
                        className="p-3 border border-gray-200 bg-slate-50/60 hover:bg-white rounded-[8px] text-[12.5px] space-y-2 transition-colors shadow-2xs"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-bold text-slate-800">{isAr ? ce.nameAr : ce.nameEn}</p>
                            {ce.isBaseCurrency ? (
                              <span className="text-[10px] font-black px-2 py-0.5 rounded-[6px] bg-amber-500 text-white shadow-xs">
                                {isAr ? 'العملة الأساسية' : 'Base Currency'}
                              </span>
                            ) : (
                              <StatusBadge status={ce.status} isAr={isAr} />
                            )}
                          </div>
                          <div className="flex items-center gap-1 bg-white border border-gray-300 rounded-[8px] p-0.5">
                            <button
                              type="button"
                              onClick={() => openEdit('currency', ce)}
                              className="p-1 hover:bg-slate-100 text-sky-600 rounded-[6px] transition cursor-pointer"
                            >
                              <Edit2 size={12} strokeWidth={2.5} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete('currency', ce.id)}
                              disabled={ce.isBaseCurrency}
                              className={cn(
                                'p-1 rounded-[6px] transition cursor-pointer',
                                ce.isBaseCurrency
                                  ? 'text-slate-300 cursor-not-allowed'
                                  : 'hover:bg-slate-100 text-rose-600',
                              )}
                            >
                              <Trash2 size={12} strokeWidth={2.5} />
                            </button>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                          <div className="flex items-center gap-1.5 text-slate-700 bg-amber-50/70 border border-amber-200 px-2 py-1 rounded-[6px]">
                            <span className="font-extrabold text-amber-700">{isAr ? 'الرمز:' : 'Symbol:'}</span>
                            <span className="font-mono font-black text-amber-900 truncate">{ce.symbol || '-'}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-slate-700 bg-blue-50/70 border border-blue-200 px-2 py-1 rounded-[6px]">
                            <span className="font-extrabold text-blue-700">{isAr ? 'سعر الصرف:' : 'Rate:'}</span>
                            <span className="font-mono font-black text-blue-900 truncate">
                              {ce.exchangeRate} {isAr ? 'ج.م' : 'EGP'}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
              </div>
            </div>
          </div>
        )}

        {/* 7. Owners */}
        {(!maximized || maximized === 'owner') && (
          <div
            className={cn(
              'bg-white border border-gray-300 rounded-[12px] p-5 shadow-xs space-y-4 flex flex-col justify-between hover:border-gray-400 transition-all',
              maximized === 'owner' && 'xl:col-span-2',
            )}
          >
            <div>
              <div className="flex items-center justify-between border-b border-gray-200 pb-3">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 bg-orange-50 text-[#FF6900] rounded-[8px]">
                    <User size={18} />
                  </span>
                  <div>
                    <h4 className="text-[14px] font-black text-slate-800">
                      {isAr ? '7. ملاك المنشأة' : '7. Establishment Owners'}
                    </h4>
                  </div>
                  <span className="bg-orange-50 text-[#FF6900] text-[11px] font-extrabold px-2 py-0.5 rounded-[6px] border border-orange-100">
                    {owners.length}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {maxBtn('owner')}
                  {addBtn('owner')}
                </div>
              </div>
              <div className="pt-3">{searchInput(searchOwner, setSearchOwner)}</div>
              <div className="max-h-[350px] overflow-y-auto space-y-2 pt-3">
                {filteredOwners.length === 0
                  ? empty
                  : filteredOwners.map((ce) => (
                      <div
                        key={ce.id}
                        className="p-3 border border-gray-200 bg-slate-50/60 hover:bg-white rounded-[8px] text-[12.5px] space-y-2 transition-colors shadow-2xs"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <p className="font-bold text-slate-800">{isAr ? ce.nameAr : ce.nameEn}</p>
                            <StatusBadge status={ce.status} isAr={isAr} />
                          </div>
                          <div className="flex items-center gap-1 bg-white border border-gray-300 rounded-[8px] p-0.5">
                            <button
                              type="button"
                              onClick={() => openEdit('owner', ce)}
                              className="p-1 hover:bg-slate-100 text-sky-600 rounded-[6px] transition cursor-pointer"
                            >
                              <Edit2 size={12} strokeWidth={2.5} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete('owner', ce.id)}
                              className="p-1 hover:bg-slate-100 text-rose-600 rounded-[6px] transition cursor-pointer"
                            >
                              <Trash2 size={12} strokeWidth={2.5} />
                            </button>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                          <div className="flex items-center gap-1.5 text-slate-700 bg-emerald-50/60 border border-emerald-100 px-2 py-1 rounded-[6px]">
                            <Phone size={12} className="text-emerald-600 shrink-0" />
                            <span className="font-mono font-bold truncate">{ce.phone || '-'}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-slate-500 bg-slate-100/70 border border-gray-200 px-2 py-1 rounded-[6px]">
                            <StickyNote size={12} className="text-slate-400 shrink-0" />
                            <span className="font-bold truncate">{ce.notes || '-'}</span>
                          </div>
                        </div>
                      </div>
                    ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {modal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-[8px] w-full max-w-md border border-gray-300 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="h-[56px] px-4 bg-[#FF6900] text-white flex justify-between items-center rounded-t-[8px] shrink-0">
              <h3 className="font-bold text-sm sm:text-base flex items-center gap-2">
                <ModalIcon size={18} />
                <span>{modalTitle}</span>
              </h3>
              <button type="button" onClick={() => setModal(null)} className="text-white/80 hover:text-white transition cursor-pointer">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSave} className="flex flex-col flex-1 overflow-hidden">
              <div className="p-5 space-y-4 overflow-y-auto flex-1">
                {modal === 'expense' && (
                  <>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">
                        {isAr ? 'كود المصروف' : 'Expense Code'}
                      </label>
                      <input
                        type="text"
                        value={itemCode}
                        onChange={(e) => setItemCode(e.target.value.toUpperCase())}
                        placeholder={isAr ? 'يتولد تلقائياً ويمكن تعديله' : 'Auto-generated, editable'}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-300 rounded-[8px] text-xs font-bold font-mono outline-none focus:bg-white focus:border-[#FF6900] focus:ring-2 focus:ring-orange-500/20 transition-all"
                      />
                      <p className="text-[10px] text-slate-500 font-bold">
                        {isAr
                          ? 'يُقترح تلقائياً عند الإضافة — يمكنك تعديله قبل الحفظ.'
                          : 'Suggested automatically on add — you can edit before saving.'}
                      </p>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">
                        {isAr ? 'اسم نوع المصروف *' : 'Expense Type Name *'}
                      </label>
                      <input
                        type="text"
                        required
                        placeholder={isAr ? 'مثال: مصاريف صيانة أو إيجار' : 'e.g. Maintenance or Rent'}
                        value={nameAr}
                        onChange={(e) => {
                          setNameAr(e.target.value);
                          setNameEn(e.target.value);
                        }}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-300 rounded-[8px] text-xs font-bold outline-none focus:bg-white focus:border-[#FF6900] focus:ring-2 focus:ring-orange-500/20 transition-all"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">{isAr ? 'الحالة *' : 'Status *'}</label>
                      <StatusToggle value={status} onChange={setStatus} isAr={isAr} />
                    </div>
                  </>
                )}

                {modal === 'bank' && (
                  <>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">{isAr ? 'اسم البنك *' : 'Bank Name *'}</label>
                      <input
                        type="text"
                        required
                        placeholder={isAr ? 'مثال: البنك الأهلي المصري' : 'e.g. National Bank of Egypt'}
                        value={nameAr}
                        onChange={(e) => {
                          setNameAr(e.target.value);
                          setNameEn(e.target.value);
                        }}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-300 rounded-[8px] text-xs font-bold outline-none focus:bg-white focus:border-[#FF6900] focus:ring-2 focus:ring-orange-500/20 transition-all"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">{isAr ? 'عنوان البنك' : 'Bank Address'}</label>
                      <input
                        type="text"
                        placeholder={isAr ? 'مثال: القاهرة - وسط البلد - الفرع الرئيسي' : 'e.g. Downtown Cairo Branch'}
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-300 rounded-[8px] text-xs font-bold outline-none focus:bg-white focus:border-[#FF6900] focus:ring-2 focus:ring-orange-500/20 transition-all"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">{isAr ? 'ملاحظات' : 'Notes'}</label>
                      <textarea
                        rows={2}
                        placeholder={isAr ? 'أضف أي ملاحظات خاصة بالبنك...' : 'Enter bank notes...'}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-300 rounded-[8px] text-xs font-bold outline-none focus:bg-white focus:border-[#FF6900] focus:ring-2 focus:ring-orange-500/20 transition-all resize-none"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">{isAr ? 'الحالة *' : 'Status *'}</label>
                      <StatusToggle value={status} onChange={setStatus} isAr={isAr} />
                    </div>
                  </>
                )}

                {modal === 'bankAccount' && (
                  <>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">
                        {isAr ? 'رقم الحساب *' : 'Account Number *'}
                      </label>
                      <input
                        type="text"
                        required
                        placeholder={isAr ? 'مثال: 1029384756101' : 'e.g. 1029384756101'}
                        value={accountNumber}
                        onChange={(e) => setAccountNumber(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-300 rounded-[8px] text-xs font-bold outline-none focus:bg-white focus:border-[#FF6900] focus:ring-2 focus:ring-orange-500/20 transition-all font-mono"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">
                        {isAr ? 'البنك التابع له *' : 'Belongs to Bank *'}
                      </label>
                      <select
                        required
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-300 rounded-[8px] text-xs font-bold outline-none focus:bg-white focus:border-[#FF6900] transition-all cursor-pointer"
                      >
                        {banks.length === 0 ? (
                          <option value="">{isAr ? 'لا توجد بنوك معرفة' : 'No banks available'}</option>
                        ) : (
                          banks.map((b) => (
                            <option key={b.id} value={b.nameAr}>
                              {isAr ? b.nameAr : b.nameEn}
                            </option>
                          ))
                        )}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">
                        {isAr ? 'تاريخ إنشاء الحساب *' : 'Account Creation Date *'}
                      </label>
                      <input
                        type="date"
                        required
                        value={creationDate}
                        onChange={(e) => setCreationDate(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-300 rounded-[8px] text-xs font-bold outline-none focus:bg-white focus:border-[#FF6900] focus:ring-2 focus:ring-orange-500/20 transition-all"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">
                        {isAr ? 'حالة الحساب *' : 'Account Status *'}
                      </label>
                      <StatusToggle value={accountStatus} onChange={setAccountStatus} isAr={isAr} />
                    </div>
                  </>
                )}

                {modal === 'visa' && (
                  <>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">
                        {isAr ? 'مسمى ماكينة الفيزا *' : 'Visa Machine Name *'}
                      </label>
                      <input
                        type="text"
                        required
                        placeholder={isAr ? 'مثال: ماكينة البنك الأهلي - كاشير الرئيسي' : 'e.g. NBE Visa Machine'}
                        value={nameAr}
                        onChange={(e) => {
                          setNameAr(e.target.value);
                          setNameEn(e.target.value);
                        }}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-300 rounded-[8px] text-xs font-bold outline-none focus:bg-white focus:border-[#FF6900] focus:ring-2 focus:ring-orange-500/20 transition-all"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">
                        {isAr ? 'اختر الحساب البنكي لاستقبال المدفوعات *' : 'Select Receiving Bank Account *'}
                      </label>
                      <select
                        required
                        value={visaBankAccount}
                        onChange={(e) => setVisaBankAccount(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-300 rounded-[8px] text-xs font-bold outline-none focus:bg-white focus:border-[#FF6900] transition-all cursor-pointer"
                      >
                        {bankAccounts.length === 0 ? (
                          <option value="">{isAr ? 'لا توجد حسابات بنكية معرفة' : 'No bank accounts'}</option>
                        ) : (
                          bankAccounts.map((a) => (
                            <option key={a.id} value={`${a.bankName} - ${a.accountNumber}`}>
                              {a.bankName} - {a.accountNumber}
                            </option>
                          ))
                        )}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">{isAr ? 'اختر الفرع *' : 'Select Branch *'}</label>
                      <select
                        required
                        value={branch}
                        onChange={(e) => setBranch(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-300 rounded-[8px] text-xs font-bold outline-none focus:bg-white focus:border-[#FF6900] transition-all cursor-pointer"
                      >
                        {branchOptions.length === 0 ? (
                          <option value="">{isAr ? 'لا توجد فروع' : 'No branches'}</option>
                        ) : (
                          branchOptions.map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))
                        )}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">
                        {isAr ? 'حالة ماكينة الفيزا *' : 'Visa Machine Status *'}
                      </label>
                      <StatusToggle value={status} onChange={setStatus} isAr={isAr} />
                    </div>
                  </>
                )}

                {modal === 'wallet' && (
                  <div className="space-y-2">
                    <div className="space-y-1">
                      <label className="text-[11px] font-black text-slate-700 block">
                        {isAr ? 'اسم المحفظة / انستا باي *' : 'Wallet / InstaPay Name *'}
                      </label>
                      <input
                        type="text"
                        required
                        placeholder={isAr ? 'مثال: فودافون كاش أو انستا باي' : 'e.g. Vodafone Cash or InstaPay'}
                        value={nameAr}
                        onChange={(e) => {
                          setNameAr(e.target.value);
                          setNameEn(e.target.value);
                          if (e.target.value.toLowerCase().includes('insta') || e.target.value.includes('انستا')) {
                            setLinkedToBank(true);
                          }
                        }}
                        className="w-full h-9 px-3 bg-slate-50 border border-gray-300 rounded-[8px] text-xs font-bold outline-none focus:bg-white focus:border-[#FF6900] transition-all"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-black text-slate-700 block">
                        {isAr ? 'رقم الهاتف / حساب الاستقبال *' : 'Phone Number / Account ID *'}
                      </label>
                      <input
                        type="text"
                        required
                        placeholder={isAr ? 'مثال: 01001234567' : 'e.g. 01001234567'}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full h-9 px-3 bg-slate-50 border border-gray-300 rounded-[8px] text-xs font-bold outline-none focus:bg-white focus:border-[#FF6900] transition-all font-mono"
                      />
                    </div>
                    <div className="p-2 border border-blue-100 bg-blue-50/30 rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-black text-blue-800 flex items-center gap-2">
                          <Landmark size={14} />
                          {isAr ? 'مرتبط بحساب بنكي' : 'Linked to Bank Account'}
                        </label>
                        <input
                          type="checkbox"
                          checked={linkedToBank}
                          onChange={(e) => setLinkedToBank(e.target.checked)}
                          className="w-4 h-4 text-[#FF6900] rounded focus:ring-[#FF6900] cursor-pointer"
                        />
                      </div>
                      <select
                        disabled={!linkedToBank}
                        value={linkedBankAccount}
                        onChange={(e) => setLinkedBankAccount(e.target.value)}
                        className={cn(
                          'w-full h-9 px-3 border rounded-[8px] text-xs font-bold outline-none transition-all',
                          linkedToBank
                            ? 'bg-white border-blue-200 text-blue-900 focus:border-[#FF6900] cursor-pointer'
                            : 'bg-slate-100 border-gray-200 text-slate-400 cursor-not-allowed',
                        )}
                      >
                        {bankAccounts.map((a) => (
                          <option key={a.id} value={`${a.bankName} - ${a.accountNumber}`}>
                            {a.bankName} - {a.accountNumber}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className={cn('text-[11px] font-black block', linkedToBank ? 'text-slate-400' : 'text-slate-700')}>
                        {isAr ? 'الموظف المسؤول *' : 'Responsible Employee *'}
                      </label>
                      <select
                        disabled={linkedToBank}
                        required
                        value={employee}
                        onChange={(e) => setEmployee(e.target.value)}
                        className={cn(
                          'w-full h-9 px-3 border rounded-[8px] text-xs font-bold outline-none transition-all',
                          linkedToBank
                            ? 'bg-slate-100 border-gray-200 text-slate-400 cursor-not-allowed'
                            : 'bg-slate-50 border-gray-300 focus:bg-white focus:border-[#FF6900] cursor-pointer',
                        )}
                      >
                        {employeeOptions.length === 0 ? (
                          <option value="">{isAr ? 'لا يوجد موظفون' : 'No employees'}</option>
                        ) : (
                          employeeOptions.map((emp) => (
                            <option key={emp} value={emp}>
                              {emp}
                            </option>
                          ))
                        )}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-black text-slate-700 block">
                        {isAr ? 'حالة المحفظة *' : 'Wallet Status *'}
                      </label>
                      <StatusToggle value={status} onChange={setStatus} isAr={isAr} />
                    </div>
                  </div>
                )}

                {modal === 'currency' && (
                  <>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">
                        {isAr ? 'اسم العملة بالعربية *' : 'Currency Name (Arabic) *'}
                      </label>
                      <input
                        type="text"
                        required
                        placeholder={isAr ? 'مثال: جنيه مصري، دولار أمريكي، يورو' : 'e.g. US Dollar'}
                        value={nameAr}
                        onChange={(e) => setNameAr(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-300 rounded-[8px] text-xs font-bold outline-none focus:bg-white focus:border-[#FF6900] focus:ring-2 focus:ring-orange-500/20 transition-all"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">
                        {isAr ? 'اسم العملة بالإنجليزية' : 'Currency Name (English)'}
                      </label>
                      <input
                        type="text"
                        placeholder={isAr ? 'مثال: US Dollar, Euro, Saudi Riyal' : 'e.g. US Dollar'}
                        value={nameEn}
                        onChange={(e) => setNameEn(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-300 rounded-[8px] text-xs font-bold outline-none focus:bg-white focus:border-[#FF6900] focus:ring-2 focus:ring-orange-500/20 transition-all"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">
                        {isAr ? 'اختصار العملة / الرمز بالإنجليزية *' : 'Currency Symbol / Abbreviation *'}
                      </label>
                      <input
                        type="text"
                        required
                        placeholder={isAr ? 'مثال: LE, EGP, $, USD, €, EUR, SAR' : 'e.g. $, USD, EUR, LE'}
                        value={symbol}
                        onChange={(e) => setSymbol(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-300 rounded-[8px] text-xs font-bold outline-none focus:bg-white focus:border-[#FF6900] focus:ring-2 focus:ring-orange-500/20 transition-all font-mono"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">
                        {isAr ? 'سعر الصرف مقابل الجنيه المصري *' : 'Exchange Rate to EGP *'}
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          step="0.0001"
                          min="0"
                          required
                          placeholder={isAr ? 'مثال: 48.65' : 'e.g. 48.65'}
                          value={exchangeRate}
                          onChange={(e) => setExchangeRate(e.target.value)}
                          className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-300 rounded-[8px] text-xs font-bold outline-none focus:bg-white focus:border-[#FF6900] focus:ring-2 focus:ring-orange-500/20 transition-all font-mono"
                        />
                        <span className="absolute left-3 top-2.5 text-xs text-slate-500 font-bold">
                          {isAr ? 'ج.م' : 'EGP'}
                        </span>
                      </div>
                    </div>
                    <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-[8px] flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-amber-950">
                          {isAr ? 'العملة الأساسية للنظام' : 'System Base Currency'}
                        </p>
                        <p className="text-[11px] text-amber-700">
                          {isAr ? 'تستخدم كأساس لجميع الحسابات والتقارير' : 'Used as base for all calculations'}
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={isBaseCurrency}
                        onChange={(e) => {
                          setIsBaseCurrency(e.target.checked);
                          if (e.target.checked) setExchangeRate(1);
                        }}
                        className="w-4 h-4 text-[#FF6900] accent-[#FF6900] rounded cursor-pointer"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">
                        {isAr ? 'حالة العملة *' : 'Currency Status *'}
                      </label>
                      <StatusToggle value={status} onChange={setStatus} isAr={isAr} />
                    </div>
                  </>
                )}

                {modal === 'owner' && (
                  <>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">{isAr ? 'اسم المالك *' : 'Owner Name *'}</label>
                      <input
                        type="text"
                        required
                        placeholder={isAr ? 'مثال: أ. عبد الرحمن مؤسس المنشأة' : 'e.g. Mr. Abdulrahman'}
                        value={nameAr}
                        onChange={(e) => {
                          setNameAr(e.target.value);
                          setNameEn(e.target.value);
                        }}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-300 rounded-[8px] text-xs font-bold outline-none focus:bg-white focus:border-[#FF6900] focus:ring-2 focus:ring-orange-500/20 transition-all"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">{isAr ? 'رقم الهاتف' : 'Phone Number'}</label>
                      <input
                        type="text"
                        placeholder={isAr ? 'مثال: 01001234567' : 'e.g. 01001234567'}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-300 rounded-[8px] text-xs font-bold outline-none focus:bg-white focus:border-[#FF6900] focus:ring-2 focus:ring-orange-500/20 transition-all font-mono"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">
                        {isAr ? 'ملاحظات / مسمى وظيفي' : 'Notes / Title'}
                      </label>
                      <input
                        type="text"
                        placeholder={isAr ? 'مثال: مؤسس المنشأة أو مالك فرعي' : 'e.g. Founder or Sub-Owner'}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-300 rounded-[8px] text-xs font-bold outline-none focus:bg-white focus:border-[#FF6900] focus:ring-2 focus:ring-orange-500/20 transition-all"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">{isAr ? 'الحالة *' : 'Status *'}</label>
                      <StatusToggle value={status} onChange={setStatus} isAr={isAr} />
                    </div>
                  </>
                )}
              </div>
              <div className="px-4 bg-slate-50 border-t border-slate-200 flex justify-end items-center gap-2.5 h-[46px] rounded-b-[8px] shrink-0">
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  className="px-5 h-[32px] bg-white border border-gray-300 hover:bg-slate-100 text-slate-600 font-bold rounded-[8px] text-xs transition cursor-pointer flex items-center justify-center shadow-2xs"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 h-[32px] bg-[#FF6900] hover:bg-[#e65c00] text-white font-bold rounded-[8px] text-xs shadow-xs transition cursor-pointer flex items-center justify-center active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {saving ? (isAr ? 'جاري الحفظ…' : 'Saving…') : isAr ? 'حفظ' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
