import React, { useEffect, useMemo, useRef, useState } from 'react';
import { confirmDelete } from '@/components/ui/confirm-dialog';
import {
  FileCheck2,
  Plus,
  Search,
  X,
  Settings,
  List,
  Grid,
  Filter,
  Eye,
  Edit2,
  Trash2,
  Save,
  MapPin,
  User,
  CheckCircle2,
  Lock,
  Wallet,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Inbox,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { ExportDataButton } from './ui/ExportDataButton';
import { chequesApi, eWalletsApi, type ChequeDto } from '@/lib/api/banking';
import { resolveDisplayUserName, useOptionalAuth } from '@/lib/auth/AuthContext';

type Lang = 'ar' | 'en';

type ChequeDisbursement = {
  id: string;
  chequeNo: string;
  account: string;
  bank: string;
  supplierName: string;
  branch: string;
  disbursementDate: string;
  chequeValue: number;
  dueDate: string;
  user: string;
  notes?: string;
};

type AvailableCheque = {
  id: string;
  chequeNo: string;
  account: string;
  bank: string;
  chequeValue: number;
  supplierName: string;
  dueDate: string;
};

type ColKey =
  | 'disbursementDate'
  | 'chequeNo'
  | 'account'
  | 'supplierName'
  | 'branch'
  | 'user';

const INITIAL_DISBURSEMENTS: ChequeDisbursement[] = [];

const AVAILABLE_CHEQUES: AvailableCheque[] = [];

function treasuryLabel(isAr: boolean) {
  return isAr ? 'خزينة رئيسية' : 'Main Treasury';
}

function chequeDtoToRow(c: ChequeDto, opts?: { branchName?: string; isAr?: boolean }): ChequeDisbursement {
  const isAr = opts?.isAr !== false;
  const fromTreasury = (c.pay_source || '').toLowerCase() === 'cash';
  return {
    id: c.id,
    chequeNo: c.cheque_number || c.code,
    account: fromTreasury
      ? treasuryLabel(isAr)
      : c.pay_bank_account_name || c.bank_account_name || c.bank_account || '',
    bank: c.bank_name || '',
    supplierName: c.party_name || c.supplier_name || '',
    branch: opts?.branchName || '—',
    disbursementDate: (c.pay_date || c.created_at || '').slice(0, 10),
    chequeValue: Number(c.pay_amount || c.amount || 0),
    dueDate: c.due_date || '',
    user: c.created_by_name || '',
    notes: c.pay_notes || c.notes || c.status,
  };
}

function chequeDtoToAvailable(c: ChequeDto): AvailableCheque {
  return {
    id: c.id,
    chequeNo: c.cheque_number || c.code,
    account: c.bank_account_name || '',
    bank: c.bank_name || '',
    chequeValue: Number(c.amount || 0),
    supplierName: c.party_name || '',
    dueDate: c.due_date || '',
  };
}

export function ChequeDisbursementsTab({ lang }: { lang: Lang }) {
  const isAr = lang === 'ar';
  const auth = useOptionalAuth();
  const activeBranch =
    auth?.branches?.find((b) => b.id === auth.activeBranchId) || auth?.branches?.[0];
  const branchLabel =
    (isAr ? activeBranch?.name_ar : activeBranch?.name_en) ||
    activeBranch?.name_ar ||
    activeBranch?.name_en ||
    (isAr ? 'الفرع الرئيسي' : 'Main Branch');
  const sessionUserName = resolveDisplayUserName({
    isAr,
    fullName: auth?.user?.full_name,
    username: auth?.user?.username,
  });

  const [rows, setRows] = useState<ChequeDisbursement[]>(INITIAL_DISBURSEMENTS);
  const [availableCheques, setAvailableCheques] = useState<AvailableCheque[]>(AVAILABLE_CHEQUES);
  const [walletOptions, setWalletOptions] = useState<
    { id: string; labelAr: string; labelEn: string }[]
  >([]);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewing, setViewing] = useState<ChequeDisbursement | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        if (!localStorage.getItem('access_token')) return;
        const [paid, pending, wallets] = await Promise.all([
          chequesApi.list({ status: 'paid', direction: 'payable' }),
          chequesApi.list({ direction: 'payable' }),
          eWalletsApi.list().catch(() => [] as any[]),
        ]);
        if (cancelled) return;
        const paidCash = (Array.isArray(paid) ? paid : []).filter(
          (c) => (c.pay_source || '').toLowerCase() === 'cash',
        );
        setRows(
          paidCash.map((c) => chequeDtoToRow(c, { branchName: branchLabel, isAr })),
        );
        const open = (Array.isArray(pending) ? pending : []).filter(
          (c) => c.status === 'pending' || c.status === 'delivered',
        );
        setAvailableCheques(open.map(chequeDtoToAvailable));
        setWalletOptions(
          (Array.isArray(wallets) ? wallets : []).map((w: any) => ({
            id: String(w.id),
            labelAr: String(w.name_ar || w.code || w.id),
            labelEn: String(w.name_en || w.name_ar || w.code || w.id),
          })),
        );
      } catch (e: any) {
        if (!cancelled) setLoadError(e?.message || String(e));
      }
    };
    load();
    const onReload = () => {
      load().catch(() => undefined);
    };
    window.addEventListener('mahaly-cheques-reload', onReload);
    return () => {
      cancelled = true;
      window.removeEventListener('mahaly-cheques-reload', onReload);
    };
  }, [branchLabel, isAr]);
  const [search, setSearch] = useState('');
  const [headerFilter, setHeaderFilter] = useState(false);
  const [advChequeNo, setAdvChequeNo] = useState('');
  const [advAccount, setAdvAccount] = useState('');
  const [advSupplier, setAdvSupplier] = useState('');
  const [advUser, setAdvUser] = useState('');
  const [value, setValue] = useState('');
  const [disbursementDate, setDisbursementDate] = useState(
    new Date().toISOString().split('T')[0],
  );
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [walletTransfer, setWalletTransfer] = useState(false);
  const [walletId, setWalletId] = useState('');
  const [selectedCheque, setSelectedCheque] = useState<AvailableCheque | null>(null);
  const [chequeSearch, setChequeSearch] = useState('');
  const [chequeDropdownOpen, setChequeDropdownOpen] = useState(false);
  const chequeDropdownRef = useRef<HTMLDivElement>(null);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [visible, setVisible] = useState<Record<ColKey, boolean>>({
    disbursementDate: true,
    chequeNo: true,
    account: true,
    supplierName: true,
    branch: true,
    user: true,
  });

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (
        chequeDropdownRef.current &&
        !chequeDropdownRef.current.contains(e.target as Node)
      ) {
        setChequeDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  useEffect(() => {
    setPage(1);
  }, [search, rows.length]);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const resetForm = () => {
    setEditingId(null);
    setSelectedCheque(null);
    setChequeSearch('');
    setValue('');
    setDisbursementDate(new Date().toISOString().split('T')[0]);
    setDueDate('');
    setNotes('');
    setWalletTransfer(false);
    setWalletId('');
    setModalOpen(false);
  };

  const openAdd = () => {
    resetForm();
    setModalOpen(true);
  };

  const openEdit = (row: ChequeDisbursement) => {
    setEditingId(row.id);
    setSelectedCheque({
      id: row.id,
      chequeNo: row.chequeNo,
      account: row.account,
      bank: row.bank,
      chequeValue: row.chequeValue,
      supplierName: row.supplierName,
      dueDate: row.dueDate,
    });
    setChequeSearch('');
    setValue(row.chequeValue.toString());
    setDisbursementDate(row.disbursementDate || new Date().toISOString().split('T')[0]);
    setDueDate(row.dueDate || '');
    setNotes(row.notes || '');
    setModalOpen(true);
  };

  const openView = (row: ChequeDisbursement) => {
    setViewing(row);
    setDetailsOpen(true);
  };

  const onDelete = async (id: string) => {
    setSaving(true);
    try {
      // صرف مكتمل من الخزينة لا يُحذف مباشرة — الإلغاء فقط للشيكات غير المصروفة
      const inPaidList = rows.some((r) => r.id === id);
      if (inPaidList) {
        alert(
          isAr
            ? 'لا يمكن حذف شيك تم صرفه من الخزينة. راجع القيود المحاسبية إن لزم.'
            : 'Cannot delete a cheque already paid from treasury.',
        );
        return;
      }
      await chequesApi.cancel(id);
      setAvailableCheques((prev) => prev.filter((c) => c.id !== id));
      notify(isAr ? 'تم إلغاء الشيك' : 'Cheque cancelled');
    } catch (e: any) {
      alert(e?.message || String(e));
    } finally {
      setSaving(false);
    }
  };

  const onSave = async () => {
    if (saving) return;
    if (!selectedCheque) {
      alert(isAr ? 'يرجى اختيار الشيك.' : 'Please select a cheque.');
      return;
    }
    if (!value || Number(value) <= 0) {
      alert(
        isAr
          ? 'يرجى إدخال قيمة المنصرف بشكل صحيح.'
          : 'Please enter a valid expense value.',
      );
      return;
    }
    if (walletTransfer && !walletId) {
      alert(isAr ? 'يرجى اختيار المحفظة' : 'Please select a wallet');
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await chequesApi.update(editingId, {
          notes: notes || undefined,
          due_date: dueDate || undefined,
        });
        notify(isAr ? 'تم تحديث السجل بنجاح' : 'Record updated successfully');
      } else {
        // Studio: صرف من خزينة المنشأة (cash) بدل البنك
        const paid = await chequesApi.pay(selectedCheque.id, {
          pay_source: 'cash',
          amount: String(Number(value)),
          pay_date: disbursementDate || new Date().toISOString().slice(0, 10),
          pay_notes:
            notes ||
            (walletTransfer
              ? `${isAr ? 'تحويل محفظة' : 'Wallet transfer'}: ${walletId}`
              : undefined),
        });
        setRows((prev) => [
          chequeDtoToRow(paid, { branchName: branchLabel, isAr }),
          ...prev.filter((r) => r.id !== paid.id),
        ]);
        setAvailableCheques((prev) => prev.filter((c) => c.id !== selectedCheque.id));
        notify(isAr ? 'تم صرف الشيك من الخزينة وحفظه' : 'Cheque paid from treasury');
      }
      const [paidList, pending] = await Promise.all([
        chequesApi.list({ status: 'paid', direction: 'payable' }),
        chequesApi.list({ direction: 'payable' }),
      ]);
      const paidCash = (Array.isArray(paidList) ? paidList : []).filter(
        (c) => (c.pay_source || '').toLowerCase() === 'cash',
      );
      setRows(
        paidCash.map((c) => chequeDtoToRow(c, { branchName: branchLabel, isAr })),
      );
      setAvailableCheques(
        (Array.isArray(pending) ? pending : [])
          .filter((c) => c.status === 'pending' || c.status === 'delivered')
          .map(chequeDtoToAvailable),
      );
      resetForm();
    } catch (e: any) {
      alert(e?.message || String(e));
    } finally {
      setSaving(false);
    }
  };

  const filtered = useMemo(
    () =>
      rows.filter((r) => {
        const q = search.toLowerCase().trim();
        if (
          q &&
          !(
            r.chequeNo.toLowerCase().includes(q) ||
            r.account.toLowerCase().includes(q) ||
            r.supplierName.toLowerCase().includes(q) ||
            (r.notes && r.notes.toLowerCase().includes(q)) ||
            r.user.toLowerCase().includes(q)
          )
        ) {
          return false;
        }
        if (advChequeNo && !r.chequeNo.toLowerCase().includes(advChequeNo.toLowerCase())) {
          return false;
        }
        if (advAccount && !r.account.toLowerCase().includes(advAccount.toLowerCase())) {
          return false;
        }
        if (advSupplier && !r.supplierName.toLowerCase().includes(advSupplier.toLowerCase())) {
          return false;
        }
        if (advUser && !r.user.toLowerCase().includes(advUser.toLowerCase())) {
          return false;
        }
        return true;
      }),
    [rows, search, advChequeNo, advAccount, advSupplier, advUser],
  );

  const filteredCheques = useMemo(() => {
    const q = chequeSearch.toLowerCase().trim();
    if (!q) return availableCheques;
    return availableCheques.filter(
      (c) =>
        c.chequeNo.includes(q) ||
        c.supplierName.toLowerCase().includes(q) ||
        c.bank.toLowerCase().includes(q) ||
        c.account.toLowerCase().includes(q),
    );
  }, [chequeSearch, availableCheques]);

  const pickCheque = (c: AvailableCheque) => {
    setSelectedCheque(c);
    setValue(c.chequeValue.toString());
    setDueDate(c.dueDate);
    setChequeSearch('');
    setChequeDropdownOpen(false);
  };

  const pageCount = Math.ceil(filtered.length / pageSize) || 1;
  const safePage = Math.min(page, pageCount);
  const pageRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  const colLabels: Record<ColKey, { ar: string; en: string }> = {
    disbursementDate: { ar: 'تاريخ الصرف', en: 'Disbursement Date' },
    chequeNo: { ar: 'رقم الشيك', en: 'Cheque No.' },
    account: { ar: 'الحساب', en: 'Account' },
    supplierName: { ar: 'اسم المورد', en: 'Supplier Name' },
    branch: { ar: 'الفرع', en: 'Branch' },
    user: { ar: 'المستخدم', en: 'User' },
  };

  const actionButtons = (row: ChequeDisbursement, withConfirm = true) => (
    <div className="flex items-center gap-1 justify-center w-fit mx-auto">
      <button
        type="button"
        onClick={() => openView(row)}
        className="p-1.5 hover:bg-emerald-100 hover:text-emerald-600 text-emerald-500 rounded-lg transition-colors cursor-pointer"
        title={isAr ? 'عرض' : 'View'}
      >
        <Eye size={15} strokeWidth={2.5} />
      </button>
      <button
        type="button"
        onClick={() => openEdit(row)}
        className="p-1.5 hover:bg-blue-100 hover:text-blue-600 text-blue-500 rounded-lg transition-colors cursor-pointer"
        title={isAr ? 'تعديل' : 'Edit'}
      >
        <Edit2 size={15} strokeWidth={2.5} />
      </button>
      <button
        type="button"
        onClick={async () => {
          if (withConfirm) {
            if (
              await confirmDelete(
                isAr
                  ? 'هل أنت متأكد من حذف هذا السجل؟'
                  : 'Are you sure you want to delete this record?',
              )
            ) {
              onDelete(row.id);
            }
          } else {
            onDelete(row.id);
          }
        }}
        className="p-1.5 hover:bg-rose-100 hover:text-rose-600 text-rose-500 rounded-lg transition-colors cursor-pointer"
        title={isAr ? 'حذف' : 'Delete'}
      >
        <Trash2 size={15} strokeWidth={2.5} />
      </button>
    </div>
  );

  return (
    <div className={cn('space-y-6', isAr ? 'rtl font-[Cairo]' : 'ltr')}>
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-5 left-1/2 -translate-x-1/2 z-[200] bg-emerald-600 text-white px-5 py-2.5 rounded-xl shadow-2xl flex items-center gap-2 font-bold text-xs"
          >
            <CheckCircle2 size={16} />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="bg-white shadow-sm border border-gray-300 rounded-[12px] h-[76px] pt-[9px] pb-[9px] px-[10px] my-0 -mx-[8px]">
        <div className="flex items-center justify-between h-full gap-4">
          <div className="space-y-0.5 overflow-hidden">
            <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate">
              <FileCheck2 className="w-5 h-5 text-orange-500 shrink-0" />
              <span className="truncate">
                {isAr ? 'صرف شيكات من خزينه المنشأه' : 'Disburse Cheques from Safe'}
              </span>
            </h2>
            <p className="text-[10px] sm:text-xs text-slate-500 truncate">
              {isAr
                ? 'صرف الشيكات التى تم تحريرها وصرفها للموردين من خزينه المنشأه بدلا من البنك'
                : 'Disbursing cheques issued and paid to suppliers from the company safe instead of the bank'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openAdd}
              className="px-3 w-[120px] bg-orange-500 hover:bg-orange-600 text-white font-extrabold rounded-lg shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer text-xs uppercase tracking-wider h-[34px] rounded-md"
            >
              <Plus size={15} />
              <span className="text-[11px] whitespace-nowrap font-black hidden sm:inline-block">
                {isAr ? 'صرف شيك' : 'Disburse Cheque'}
              </span>
            </button>
          </div>
        </div>
      </div>

      <div className="mt-[20px] space-y-4">
        <div className="hidden md:block bg-white border border-gray-300 rounded-xl overflow-visible shadow-sm relative pt-[13px] mt-[0px] mb-[0px] min-h-fit -mx-[8px]">
          <div className="h-[41px] px-3 border-b border-[#eaeff2] bg-slate-50/50 flex flex-col md:flex-row justify-between items-center gap-3 w-full rounded-t-xl overflow-visible mt-[-13px] relative z-40">
            <div className="flex items-center gap-2 w-full md:w-auto h-full">
              <button
                type="button"
                onClick={() => setColumnsOpen(true)}
                className="w-[32px] h-[32px] flex items-center justify-center text-orange-500 bg-white border border-gray-300 hover:border-orange-400 hover:bg-orange-50 rounded-lg shadow-sm transition-all cursor-pointer active:scale-95 shrink-0"
                title={isAr ? 'تخصيص الأعمدة' : 'Customize Columns'}
              >
                <Settings size={15} />
              </button>
              <div className="flex items-center h-8">
                <ExportDataButton hideText lang={lang} onToast={notify} />
              </div>
              <button
                type="button"
                onClick={() => setViewMode(viewMode === 'table' ? 'cards' : 'table')}
                className="h-8 px-3 flex items-center justify-center gap-2 bg-white border border-gray-300 rounded-lg hover:border-orange-400 hover:text-orange-500 text-slate-600 transition-all cursor-pointer active:scale-95 font-black text-[11px] shadow-sm ml-auto md:ml-0"
              >
                {viewMode === 'table' ? (
                  <>
                    <Grid size={14} className="text-orange-500" />
                    <span className="hidden sm:inline">{isAr ? 'بطاقات' : 'Cards'}</span>
                  </>
                ) : (
                  <>
                    <List size={14} className="text-orange-500" />
                    <span className="hidden sm:inline">{isAr ? 'جدول' : 'Table'}</span>
                  </>
                )}
              </button>
            </div>
            <div className="flex items-center gap-2 w-full md:w-auto md:flex-1 md:max-w-md md:justify-end h-full">
              <button
                type="button"
                onClick={() => setHeaderFilter(!headerFilter)}
                className={cn(
                  'w-8 h-8 flex items-center justify-center rounded-lg border transition-all cursor-pointer active:scale-95 shadow-sm',
                  headerFilter
                    ? 'bg-[#0a1945] text-white border-[#0a1945]'
                    : 'bg-white text-orange-500 border-gray-300 hover:border-orange-400',
                )}
                title={isAr ? 'بحث متقدم' : 'Advanced Search'}
              >
                <Filter size={15} />
              </button>
              <div className="relative flex-1 md:max-w-[280px]">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 rtl:right-3 rtl:left-auto text-slate-400 pointer-events-none"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder={
                    isAr
                      ? 'البحث برقم الشيك، المورد، الحساب...'
                      : 'Search cheque no, supplier, account...'
                  }
                  className="w-full h-8 text-xs pl-9 pr-9 rtl:pr-9 rtl:pl-9 bg-white border border-gray-300 rounded-lg outline-none focus:border-orange-400 transition-all font-bold placeholder:text-slate-400"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setPage(1);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rtl:left-3 rtl:right-auto p-1 text-slate-300 hover:text-orange-500 transition-colors"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            </div>
          </div>

          {viewMode === 'table' ? (
            <div className="overflow-x-auto relative bg-white border-x border-white">
              <table className="w-full text-left rtl:text-right border-collapse text-xs font-bold text-slate-700">
                <thead className="sticky top-0 z-30 bg-orange-500 text-white select-none">
                  <tr className="bg-[#f06424] text-white font-extrabold border-b border-orange-600">
                    {visible.disbursementDate && (
                      <th className="p-3.5 h-[35.5px] text-center min-w-[110px]">
                        {isAr ? 'تاريخ الصرف' : 'Disbursement Date'}
                      </th>
                    )}
                    {visible.chequeNo && (
                      <th className="p-3.5 h-[35.5px] text-start min-w-[100px]">
                        {isAr ? 'رقم الشيك' : 'Cheque No.'}
                      </th>
                    )}
                    {visible.account && (
                      <th className="p-3.5 h-[35.5px] text-start min-w-[150px]">
                        {isAr ? 'الحساب' : 'Account'}
                      </th>
                    )}
                    {visible.supplierName && (
                      <th className="p-3.5 h-[35.5px] text-start min-w-[150px]">
                        {isAr ? 'اسم المورد' : 'Supplier Name'}
                      </th>
                    )}
                    {visible.branch && (
                      <th className="p-3.5 h-[35.5px] text-start min-w-[120px]">
                        {isAr ? 'الفرع' : 'Branch'}
                      </th>
                    )}
                    {visible.user && (
                      <th className="p-3.5 h-[35.5px] text-center min-w-[120px]">
                        {isAr ? 'المستخدم' : 'User'}
                      </th>
                    )}
                    <th className="p-3.5 h-[35.5px] text-center min-w-[120px]">
                      {isAr ? 'الإجراءات' : 'Actions'}
                    </th>
                  </tr>
                  {headerFilter && (
                    <tr className="bg-slate-100 border-b border-gray-300 text-slate-700">
                      {visible.disbursementDate && <td className="py-2 px-3" />}
                      {visible.chequeNo && (
                        <td className="py-2 px-3">
                          <input
                            type="text"
                            value={advChequeNo}
                            onChange={(e) => setAdvChequeNo(e.target.value)}
                            placeholder={isAr ? 'رقم الشيك...' : 'Cheque No...'}
                            className="w-full text-[10px] p-1.5 px-2 bg-white border border-gray-300 rounded-lg outline-none focus:border-orange-400 font-sans text-center font-bold"
                          />
                        </td>
                      )}
                      {visible.account && (
                        <td className="py-2 px-3">
                          <input
                            type="text"
                            value={advAccount}
                            onChange={(e) => setAdvAccount(e.target.value)}
                            placeholder={isAr ? 'الحساب...' : 'Account...'}
                            className="w-full text-[10px] p-1.5 px-2 bg-white border border-gray-300 rounded-lg outline-none focus:border-orange-400 font-sans text-start rtl:text-right font-bold"
                          />
                        </td>
                      )}
                      {visible.supplierName && (
                        <td className="py-2 px-3">
                          <input
                            type="text"
                            value={advSupplier}
                            onChange={(e) => setAdvSupplier(e.target.value)}
                            placeholder={isAr ? 'المورد...' : 'Supplier...'}
                            className="w-full text-[10px] p-1.5 px-2 bg-white border border-gray-300 rounded-lg outline-none focus:border-orange-400 font-sans text-start rtl:text-right font-bold"
                          />
                        </td>
                      )}
                      {visible.branch && <td className="py-2 px-3" />}
                      {visible.user && (
                        <td className="py-2 px-3 text-center">
                          <input
                            type="text"
                            value={advUser}
                            onChange={(e) => setAdvUser(e.target.value)}
                            placeholder={isAr ? 'المستخدم...' : 'User...'}
                            className="w-full text-[10px] p-1.5 px-2 bg-white border border-gray-300 rounded-lg outline-none focus:border-orange-400 font-sans text-center font-bold"
                          />
                        </td>
                      )}
                      <td className="py-2 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setAdvChequeNo('');
                            setAdvAccount('');
                            setAdvSupplier('');
                            setAdvUser('');
                          }}
                          className="p-1 px-2 bg-white border border-red-200 hover:border-red-400 text-red-500 rounded-lg hover:bg-red-50 transition text-[10px] font-black cursor-pointer"
                        >
                          {isAr ? 'إعادة ضبط' : 'Reset'}
                        </button>
                      </td>
                    </tr>
                  )}
                </thead>
                <tbody className="divide-y divide-gray-300">
                  {pageRows.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-10 text-center text-slate-400">
                        <Inbox className="mx-auto w-10 h-10 text-amber-500 mb-2" />
                        <p className="font-extrabold">
                          {isAr
                            ? 'لا توجد حركات مطابقة لمعايير البحث'
                            : 'No records matched filters.'}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    pageRows.map((row) => (
                      <tr
                        key={row.id}
                        className="hover:bg-slate-50 transition-colors border-b border-blue-200"
                      >
                        {visible.disbursementDate && (
                          <td className="py-2 px-3 text-center font-mono text-[11px] text-slate-600 font-bold">
                            {row.disbursementDate || '—'}
                          </td>
                        )}
                        {visible.chequeNo && (
                          <td className="py-2 px-3 text-start">
                            <span className="font-mono text-[12px] font-bold text-blue-600">
                              {row.chequeNo || '—'}
                            </span>
                          </td>
                        )}
                        {visible.account && (
                          <td className="py-2 px-3">
                            <div className="flex items-center gap-2">
                              <span className="p-1 bg-orange-50 text-orange-600 rounded-[6px] border border-orange-200 shrink-0">
                                <Wallet size={13} />
                              </span>
                              <span className="font-extrabold text-[#040466] text-[12.5px]">
                                {row.account}
                              </span>
                            </div>
                          </td>
                        )}
                        {visible.supplierName && (
                          <td className="py-2 px-3 font-extrabold text-[#040466] text-[12.5px]">
                            {row.supplierName}
                          </td>
                        )}
                        {visible.branch && (
                          <td className="py-2 px-3 text-start">
                            <span className="font-bold text-slate-700">{row.branch}</span>
                          </td>
                        )}
                        {visible.user && (
                          <td className="py-2 px-3 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <User className="w-3 h-3 text-slate-400" />
                              <span className="text-[11px] font-bold text-slate-600">
                                {row.user}
                              </span>
                            </div>
                          </td>
                        )}
                        <td className="py-2 px-3 text-center">{actionButtons(row)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {pageRows.map((row) => (
                <div
                  key={row.id}
                  className="bg-white border border-gray-300 rounded-xl p-5 shadow-xs flex flex-col justify-between hover:border-orange-300 transition-all text-right"
                >
                  <div className="flex justify-between items-center mb-3.5 rtl:flex-row-reverse">
                    <span className="font-mono text-blue-600 font-bold text-[11px] bg-blue-50 border border-blue-100 px-2 py-0.5 rounded">
                      {row.chequeNo}
                    </span>
                    <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-orange-50 text-orange-600 border border-orange-200 flex items-center gap-1">
                      <MapPin size={11} />
                      {row.branch}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 mb-3">
                    <span className="p-2 bg-orange-100/60 text-orange-600 rounded-lg">
                      <FileCheck2 size={16} />
                    </span>
                    <div className="overflow-hidden">
                      <h4 className="text-[13.5px] font-black text-slate-800 leading-snug truncate">
                        {row.supplierName}
                      </h4>
                      <p className="text-[10px] text-slate-400 font-bold truncate">{row.account}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-xl border border-gray-300 mb-3 text-[10px] font-bold">
                    <div>
                      <span className="text-slate-400 block text-[8px] uppercase tracking-wider">
                        {isAr ? 'قيمه الشيك' : 'Value'}
                      </span>
                      <span className="font-mono text-[#0a1945] font-black text-sm">
                        {Number(row.chequeValue || 0).toLocaleString()}{' '}
                        <span className="text-[10px] font-sans text-slate-400">
                          {isAr ? 'ج.م' : 'EGP'}
                        </span>
                      </span>
                    </div>
                    <div className="border-r border-gray-300 pr-2 rtl:border-r-0 rtl:border-l rtl:pl-2">
                      <span className="text-emerald-500 block text-[8px] uppercase tracking-wider">
                        {isAr ? 'المستخدم' : 'User'}
                      </span>
                      <span className="font-bold text-emerald-600 flex items-center gap-1">
                        <User size={10} /> {row.user}
                      </span>
                    </div>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t border-gray-200 rtl:flex-row-reverse">
                    <span className="text-[10.5px] text-slate-500 font-mono font-bold flex items-center gap-1">
                      <Calendar size={12} className="text-slate-400" />
                      {row.disbursementDate || '—'}
                    </span>
                    <div className="flex gap-1">{actionButtons(row, false)}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="px-4 h-[41px] border-t border-[#f1e7e1] border-x border-[#f1e7e1] border-b border-[#f1e7e1] flex flex-col md:flex-row items-center justify-between gap-4 text-xs bg-slate-50/40 rounded-b-xl text-slate-600">
            <div className="flex items-center gap-1.5 text-slate-500 font-bold font-sans">
              {isAr ? (
                <>
                  <span>عرض</span>
                  <span className="font-mono font-black bg-slate-200/50 border border-gray-300 px-2 py-0.5 rounded text-[#0a1945]">
                    {pageRows.length}
                  </span>
                  <span>من أصل</span>
                  <span className="font-mono font-black bg-orange-100/50 border border-orange-200 px-2 py-0.5 rounded text-orange-650">
                    {filtered.length}
                  </span>
                </>
              ) : (
                <>
                  <span>Showing</span>
                  <span className="font-mono font-black bg-slate-200/50 border border-gray-300 px-2 py-0.5 rounded text-[#0a1945]">
                    {pageRows.length}
                  </span>
                  <span>of</span>
                  <span className="font-mono font-black bg-orange-100/50 border border-orange-200 px-2 py-0.5 rounded text-orange-650">
                    {filtered.length}
                  </span>
                </>
              )}
            </div>
            <div className="flex items-center gap-1 select-none">
              <button
                type="button"
                disabled={safePage === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 border border-gray-300 disabled:opacity-40 disabled:pointer-events-none rounded-lg bg-white hover:border-orange-400 hover:text-orange-500 cursor-pointer h-7 w-7 flex items-center justify-center transition"
              >
                {isAr ? (
                  <ChevronRight size={13} strokeWidth={2.5} />
                ) : (
                  <ChevronLeft size={13} strokeWidth={2.5} />
                )}
              </button>
              {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPage(n)}
                  className={cn(
                    'w-7 h-7 rounded-lg font-extrabold cursor-pointer text-xs flex items-center justify-center border font-mono transition',
                    n === safePage
                      ? 'bg-[#0a1945] text-white border-[#0a1945]'
                      : 'bg-white text-slate-700 border-gray-300 hover:border-orange-400 hover:text-orange-500',
                  )}
                >
                  {n}
                </button>
              ))}
              <button
                type="button"
                disabled={safePage === pageCount}
                onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
                className="p-1.5 border border-gray-300 disabled:opacity-40 disabled:pointer-events-none rounded-lg bg-white hover:border-orange-400 hover:text-orange-500 cursor-pointer h-7 w-7 flex items-center justify-center transition"
              >
                {isAr ? (
                  <ChevronLeft size={13} strokeWidth={2.5} />
                ) : (
                  <ChevronRight size={13} strokeWidth={2.5} />
                )}
              </button>
            </div>
            <div className="flex items-center gap-2 font-bold">
              <span>{isAr ? 'عرض' : 'Show'}</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="bg-white border border-gray-300 rounded text-xs font-bold outline-none cursor-pointer w-[40px] h-[28px] text-center px-0 appearance-none focus:border-[#FF6900]"
                style={{
                  width: '40px',
                  height: '28px',
                  WebkitAppearance: 'none',
                  MozAppearance: 'none',
                  appearance: 'none',
                  textAlign: 'center',
                }}
              >
                {[5, 10, 15, 20, 50, 100].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Mobile cards */}
        <div className="md:hidden space-y-4">
          {pageRows.length === 0 ? (
            <div className="bg-white border border-gray-300 rounded-xl p-10 text-center text-slate-400">
              <Inbox className="mx-auto w-10 h-10 text-amber-500 mb-2" />
              <p className="font-extrabold">
                {isAr ? 'لا توجد حركات مطابقة' : 'No records matched.'}
              </p>
            </div>
          ) : (
            pageRows.map((row) => (
              <div
                key={row.id}
                className="bg-white border border-gray-300 rounded-xl p-4 shadow-sm flex flex-col gap-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 overflow-hidden">
                    <span className="p-1.5 bg-orange-50 text-orange-600 rounded-lg">
                      <Wallet size={15} />
                    </span>
                    <h4 className="text-sm font-black text-[#040466] truncate">{row.supplierName}</h4>
                  </div>
                  <span className="text-blue-600 text-[11px] font-bold font-mono bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                    {row.chequeNo || '—'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] font-bold">
                  <div className="bg-slate-50 p-2 rounded-lg border border-gray-300">
                    <span className="text-slate-400 text-[8px] block mb-0.5">
                      {isAr ? 'قيمه الشيك' : 'Value'}
                    </span>
                    <span className="font-mono text-[#0a1945] font-black">
                      {Number(row.chequeValue || 0).toLocaleString()}{' '}
                      <span className="text-[9px] font-sans text-slate-400">
                        {isAr ? 'ج.م' : 'EGP'}
                      </span>
                    </span>
                  </div>
                  <div className="bg-orange-50/40 p-2 rounded-lg border border-orange-100">
                    <span className="text-orange-500 text-[8px] block mb-0.5">
                      {isAr ? 'الفرع' : 'Branch'}
                    </span>
                    <span className="font-bold text-slate-700 truncate block">{row.branch}</span>
                  </div>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-gray-200">
                  <div className="flex items-center gap-1.5 text-slate-500 font-bold text-[10px] truncate max-w-[180px]">
                    <span className="font-mono font-bold">{row.disbursementDate || '—'}</span>
                    <span>•</span>
                    <span className="truncate">{row.user}</span>
                  </div>
                  <div className="flex gap-1">{actionButtons(row, false)}</div>
                </div>
              </div>
            ))
          )}
          <div className="flex items-center justify-center gap-2 py-2">
            <button
              type="button"
              disabled={safePage === 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-2 bg-white border border-gray-300 rounded-lg disabled:opacity-30"
            >
              {isAr ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            </button>
            <span className="text-xs font-black text-slate-600 bg-white border border-gray-300 px-4 py-2 rounded-lg shadow-sm">
              {safePage} / {pageCount}
            </span>
            <button
              type="button"
              disabled={safePage === pageCount}
              onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
              className="p-2 bg-white border border-gray-300 rounded-lg disabled:opacity-30"
            >
              {isAr ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit modal */}
      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={resetForm}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-4xl bg-white rounded-xl shadow-2xl overflow-visible border border-gray-300 flex flex-col"
              style={{ maxHeight: 'calc(100vh - 40px)' }}
              dir={isAr ? 'rtl' : 'ltr'}
            >
              <div className="h-[34px] rounded-md shrink-0 border-b border-orange-600 flex items-center justify-between bg-[#FF6900] text-white rounded-none px-6">
                <div className="flex items-center gap-3">
                  <div className="p-[5px] pt-[4px] bg-white/20 rounded-md w-[32px] h-[29px] backdrop-blur-sm">
                    <FileCheck2 className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="text-[16px] font-black tracking-tight">
                      {editingId
                        ? isAr
                          ? 'تعديل صرف شيك'
                          : 'Edit Cheque Disbursement'
                        : isAr
                          ? 'صرف شيك جديد'
                          : 'Disburse New Cheque'}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={resetForm}
                  className="p-2 hover:bg-white/20 rounded-lg transition-all text-white active:scale-95 cursor-pointer"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="p-4 md:p-6 overflow-y-auto space-y-6 w-full flex-1 h-[299px]">
                <div className="space-y-1.5 w-full relative" ref={chequeDropdownRef}>
                  <label className="block text-[13px] font-extrabold text-[#0a0a0a] uppercase tracking-wider">
                    {isAr ? 'اختر الشيك' : 'Select Cheque'}
                  </label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 rtl:right-3 rtl:left-auto text-slate-400 w-4 h-4" />
                    <input
                      type="text"
                      value={chequeSearch}
                      onChange={(e) => {
                        setChequeSearch(e.target.value);
                        setChequeDropdownOpen(true);
                      }}
                      onFocus={() => setChequeDropdownOpen(true)}
                      disabled={!!selectedCheque}
                      className="w-full h-[34px] rounded-md text-[11px] border border-gray-300 rounded-lg py-1 pl-10 pr-4 rtl:pl-4 rtl:pr-10 text-sm focus:border-orange-500 outline-none bg-slate-50 focus:bg-white transition-all shadow-sm font-bold placeholder:text-slate-400 disabled:opacity-50 disabled:bg-slate-100"
                      placeholder={
                        isAr
                          ? 'ابحث برقم الشيك، المورد، البنك...'
                          : 'Search by cheque no, supplier, bank...'
                      }
                    />
                    {selectedCheque && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCheque(null);
                          setValue('');
                          setDueDate('');
                        }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 rtl:left-3 rtl:right-auto text-rose-500 hover:text-rose-700 bg-rose-50 rounded-lg p-1 transition cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <AnimatePresence>
                    {chequeDropdownOpen && !selectedCheque && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-300 rounded-xl shadow-2xl z-50 overflow-hidden"
                      >
                        <div className="max-h-[250px] overflow-y-auto">
                          <table className="w-full text-left rtl:text-right text-[11px] font-bold">
                            <thead className="bg-slate-100 sticky top-0 border-b border-gray-200 shadow-sm text-slate-600">
                              <tr>
                                <th className="p-2.5">{isAr ? 'رقم الشيك' : 'Cheque No'}</th>
                                <th className="p-2.5">{isAr ? 'الحساب' : 'Account'}</th>
                                <th className="p-2.5">{isAr ? 'البنك' : 'Bank'}</th>
                                <th className="p-2.5 text-center">
                                  {isAr ? 'قيمة الشيك' : 'Value'}
                                </th>
                                <th className="p-2.5">{isAr ? 'المورد' : 'Supplier'}</th>
                                <th className="p-2.5 text-center">
                                  {isAr ? 'تاريخ الاستحقاق' : 'Due Date'}
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                              {filteredCheques.length === 0 ? (
                                <tr>
                                  <td colSpan={6} className="p-4 text-center text-slate-400">
                                    {isAr ? 'لا يوجد شيكات مطابقة' : 'No cheques found'}
                                  </td>
                                </tr>
                              ) : (
                                filteredCheques.map((c) => (
                                  <tr
                                    key={c.id}
                                    onClick={() => pickCheque(c)}
                                    className="hover:bg-orange-50 cursor-pointer transition"
                                  >
                                    <td className="p-2.5 font-mono text-blue-600">{c.chequeNo}</td>
                                    <td className="p-2.5 text-slate-700">{c.account}</td>
                                    <td className="p-2.5 text-slate-700">{c.bank}</td>
                                    <td className="p-2.5 text-center text-[#0a1945] font-black">
                                      {c.chequeValue.toLocaleString()}{' '}
                                      <span className="text-[9px] font-sans text-slate-400">
                                        {isAr ? 'ج.م' : 'EGP'}
                                      </span>
                                    </td>
                                    <td className="p-2.5 text-emerald-700">{c.supplierName}</td>
                                    <td className="p-2.5 text-center text-slate-500 font-mono">
                                      {c.dueDate}
                                    </td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {selectedCheque && (
                  <div className="bg-blue-50/50 border border-blue-200 rounded-xl p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between text-xs font-bold text-slate-700 shadow-sm">
                    <div className="flex items-center gap-3">
                      <FileCheck2 className="w-10 h-10 text-blue-500 bg-blue-100 p-2 rounded-xl shrink-0" />
                      <div>
                        <p className="text-[14px] font-black text-[#040466] leading-tight mb-2">
                          {selectedCheque.supplierName}
                        </p>
                        <div className="flex items-center gap-2 text-slate-500 mt-1.5 text-[11px]">
                          <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-gray-200 text-blue-600">
                            {selectedCheque.chequeNo}
                          </span>
                          <span>•</span>
                          <span>
                            {selectedCheque.bank} ({selectedCheque.account})
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 -mt-[12px] mb-[11px] items-start">
                  <div className="space-y-1.5 w-full ">
                    <div className="flex items-center justify-between">
                      <label className="block text-[13px] font-extrabold text-[#0a0a0a] uppercase tracking-wider">
                        {isAr ? 'قيمه المنصرف' : 'Disbursement Value'}
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold text-orange-600 hover:text-orange-700 select-none">
                        <input
                          type="checkbox"
                          checked={walletTransfer}
                          onChange={(e) => {
                            setWalletTransfer(e.target.checked);
                            if (!e.target.checked) setWalletId('');
                          }}
                          className="accent-[#FF6900] w-3.5 h-3.5 rounded-[3px] cursor-pointer"
                        />
                        <span>
                          {isAr
                            ? 'تحويل من محفظه - انستا'
                            : 'Transfer from Wallet - InstaPay'}
                        </span>
                      </label>
                    </div>
                    <div className="relative">
                      <input
                        type="number"
                        value={value}
                        disabled
                        className="w-full h-[34px] rounded-md border border-gray-300 rounded-lg py-1 px-3 text-sm focus:border-orange-500 outline-none bg-gray-100 text-gray-500 cursor-not-allowed transition-all shadow-sm font-black placeholder:text-slate-400"
                        placeholder="0.00"
                        min="0"
                        step="any"
                      />
                    </div>
                    {walletTransfer && (
                      <div className="mt-2 space-y-1">
                        <label className="block text-xs font-black text-slate-800">
                          {isAr ? 'المحفظة الإلكترونية' : 'E-Wallet'}
                        </label>
                        <select
                          value={walletId}
                          onChange={(e) => setWalletId(e.target.value)}
                          className="w-full h-10 border border-gray-300 rounded-[5px] px-3 bg-white text-xs font-bold"
                        >
                          <option value="">{isAr ? 'اختر المحفظة' : 'Select Wallet'}</option>
                          {walletOptions.map((w) => (
                            <option key={w.id} value={w.id}>
                              {isAr ? w.labelAr : w.labelEn}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5 w-full ">
                    <div className="flex items-center justify-between">
                      <label className="block text-[13px] font-extrabold text-[#0a0a0a] uppercase tracking-wider">
                        {isAr ? 'الفرع' : 'Branch'}
                      </label>
                      <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                        <Lock size={10} className="text-orange-500" />
                        {isAr ? 'ثابت' : 'Locked'}
                      </span>
                    </div>
                    <div className="relative">
                      <div className="w-full h-[34px] rounded-md border border-gray-300 rounded-lg py-1 px-3 text-sm bg-slate-100/90 text-slate-700 font-bold flex items-center justify-between cursor-not-allowed opacity-90 shadow-inner">
                        <div className="flex items-center gap-2">
                          <MapPin size={15} className="text-orange-500" />
                          <span>{branchLabel}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5 w-full ">
                    <label className="block text-[13px] font-extrabold text-[#0a0a0a] uppercase tracking-wider">
                      {isAr ? 'تاريخ استحقاق الشيك' : 'Due Date'}
                    </label>
                    <input
                      type="date"
                      value={dueDate}
                      disabled
                      className="w-full h-[34px] rounded-md border border-gray-300 rounded-lg py-1 px-3 text-sm outline-none bg-gray-100 text-gray-500 cursor-not-allowed transition-all shadow-sm font-bold"
                    />
                  </div>

                  <div className="space-y-1.5 w-full ">
                    <label className="block text-[13px] font-extrabold text-[#0a0a0a] uppercase tracking-wider">
                      {isAr ? 'تاريخ الصرف' : 'Disbursement Date'}
                    </label>
                    <input
                      type="date"
                      value={disbursementDate}
                      onChange={(e) => setDisbursementDate(e.target.value)}
                      className="w-full h-[34px] rounded-md border border-gray-300 rounded-lg py-1 px-3 text-sm focus:border-orange-500 outline-none bg-slate-50 focus:bg-white transition-all shadow-sm font-bold cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1.5 w-full md:col-span-2 ">
                    <label className="block text-[13px] font-extrabold text-[#0a0a0a] uppercase tracking-wider">
                      {isAr ? 'ملاحظات' : 'Notes'}
                    </label>
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full h-[59px] rounded-md text-[11px] mb-[-17px] border border-gray-300 rounded-lg py-2 px-3 text-sm focus:border-orange-500 outline-none bg-slate-50 focus:bg-white transition-all shadow-sm font-bold resize-none placeholder:text-slate-400"
                      placeholder={
                        isAr
                          ? 'اكتب أية ملاحظات توضيحية هنا...'
                          : 'Write any explanatory notes here...'
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="shrink-0 px-6 bg-slate-50 border-t border-gray-200 flex justify-end items-center gap-3 py-3 w-full rounded-b-[12px] h-[46px]">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-6 py-1 rounded-lg text-red-600 bg-red-50 hover:bg-red-500 hover:text-white transition-all shadow-sm active:scale-95 text-[12px] h-[34px] rounded-md font-bold flex items-center justify-center cursor-pointer"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void onSave()}
                  className={cn(
                    'px-8 py-1 rounded-lg text-white bg-orange-500 font-extrabold hover:bg-orange-600 transition-all shadow-lg shadow-orange-200 active:scale-95 flex items-center justify-center gap-2 text-[12px] h-[34px] rounded-md',
                    saving ? 'opacity-60 cursor-not-allowed pointer-events-none' : 'cursor-pointer',
                  )}
                >
                  <Save className="w-4 h-4" />
                  {saving ? (isAr ? 'جاري الحفظ…' : 'Saving…') : isAr ? 'حفظ' : 'Save'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* View details modal */}
      <AnimatePresence>
        {detailsOpen && viewing && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDetailsOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-xl bg-white rounded-xl shadow-2xl overflow-hidden border border-gray-300 flex flex-col"
              dir={isAr ? 'rtl' : 'ltr'}
            >
              <div className="px-5 border-b border-orange-600 flex items-center justify-between bg-[#FF6900] text-white h-[55px] shrink-0">
                <div className="flex items-center gap-3">
                  <FileCheck2 className="w-5 h-5" />
                  <h3 className="text-base font-black">
                    {isAr ? 'عرض بيانات الصرف' : 'Disbursement Details'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailsOpen(false)}
                  className="p-2 hover:bg-white/20 rounded-lg transition-all cursor-pointer"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
              <div className="p-6 space-y-4 overflow-y-auto">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-50 p-3 rounded-lg border border-gray-200">
                    <span className="text-[11px] font-bold text-slate-400 block mb-1">
                      {isAr ? 'رقم الشيك' : 'Cheque No.'}
                    </span>
                    <span className="font-mono text-sm font-black text-blue-600">
                      {viewing.chequeNo}
                    </span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg border border-gray-200">
                    <span className="text-[11px] font-bold text-slate-400 block mb-1">
                      {isAr ? 'قيمه الشيك' : 'Cheque Amount'}
                    </span>
                    <span className="font-mono text-base font-black text-[#0a1945]">
                      {Number(viewing.chequeValue || 0).toLocaleString()}{' '}
                      <span className="text-[10px] font-sans text-slate-400">
                        {isAr ? 'ج.م' : 'EGP'}
                      </span>
                    </span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg border border-gray-200 col-span-2">
                    <span className="text-[11px] font-bold text-slate-400 block mb-1">
                      {isAr ? 'المورد' : 'Supplier Name'}
                    </span>
                    <span className="text-sm font-black text-slate-800">
                      {viewing.supplierName}
                    </span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg border border-gray-200">
                    <span className="text-[11px] font-bold text-slate-400 block mb-1">
                      {isAr ? 'الحساب' : 'Account'}
                    </span>
                    <span className="text-xs font-bold text-slate-700">{viewing.account}</span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg border border-gray-200">
                    <span className="text-[11px] font-bold text-slate-400 block mb-1">
                      {isAr ? 'البنك' : 'Bank'}
                    </span>
                    <span className="text-xs font-bold text-slate-700">
                      {viewing.bank || '—'}
                    </span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg border border-gray-200">
                    <span className="text-[11px] font-bold text-slate-400 block mb-1">
                      {isAr ? 'تاريخ الاستحقاق' : 'Due Date'}
                    </span>
                    <span className="text-xs font-bold font-mono text-slate-700">
                      {viewing.dueDate || '—'}
                    </span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg border border-gray-200">
                    <span className="text-[11px] font-bold text-slate-400 block mb-1">
                      {isAr ? 'تاريخ الصرف' : 'Disbursement Date'}
                    </span>
                    <span className="text-xs font-bold font-mono text-slate-700">
                      {viewing.disbursementDate}
                    </span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg border border-gray-200">
                    <span className="text-[11px] font-bold text-slate-400 block mb-1">
                      {isAr ? 'الفرع' : 'Branch'}
                    </span>
                    <span className="text-xs font-bold text-slate-700 flex items-center gap-1">
                      <MapPin size={13} className="text-orange-500" />
                      {viewing.branch}
                    </span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg border border-gray-200">
                    <span className="text-[11px] font-bold text-slate-400 block mb-1">
                      {isAr ? 'المستخدم' : 'Created By'}
                    </span>
                    <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <User size={14} className="text-slate-400" />
                      {viewing.user}
                    </span>
                  </div>
                  {viewing.notes && (
                    <div className="bg-slate-50 p-3 rounded-lg border border-gray-200 col-span-2">
                      <span className="text-[11px] font-bold text-slate-400 block mb-1">
                        {isAr ? 'ملاحظات' : 'Notes'}
                      </span>
                      <p className="text-xs font-semibold text-slate-700 leading-relaxed">
                        {viewing.notes}
                      </p>
                    </div>
                  )}
                </div>
              </div>
              <div className="shrink-0 px-6 bg-slate-50 border-t border-gray-200 flex justify-end items-center py-3">
                <button
                  type="button"
                  onClick={() => setDetailsOpen(false)}
                  className="px-6 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg text-xs font-bold transition-all cursor-pointer"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {columnsOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/50 font-[Cairo]">
          <div
            className="bg-white rounded-[12px] border border-gray-300 shadow-2xl w-full max-w-sm overflow-hidden"
            dir={isAr ? 'rtl' : 'ltr'}
          >
            <div className="h-12 px-4 bg-[#FF6900] text-white flex items-center justify-between">
              <div>
                <span className="font-black text-sm block">
                  {isAr ? 'شاشة تخصيص الأعمدة' : 'Customize Columns'}
                </span>
                <span className="text-[10px] opacity-90">
                  {isAr ? 'صرف شيكات' : 'Cheque Disbursements'}
                </span>
              </div>
              <button type="button" onClick={() => setColumnsOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="p-4 space-y-2">
              {(Object.keys(visible) as ColKey[]).map((key) => (
                <label
                  key={key}
                  className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={visible[key]}
                    onChange={() =>
                      setVisible((prev) => ({ ...prev, [key]: !prev[key] }))
                    }
                    className="rounded border-gray-300 text-[#FF6900] focus:ring-[#FF6900]"
                  />
                  {isAr ? colLabels[key].ar : colLabels[key].en}
                </label>
              ))}
            </div>
            <div className="px-4 py-3 bg-slate-50 border-t flex justify-end">
              <button
                type="button"
                onClick={() => setColumnsOpen(false)}
                className="px-4 py-2 bg-[#FF6900] text-white text-xs font-bold rounded-lg"
              >
                {isAr ? 'تم' : 'Done'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AccountChequesTab({ lang }: { lang: Lang }) {
  return <ChequeDisbursementsTab lang={lang} />;
}
