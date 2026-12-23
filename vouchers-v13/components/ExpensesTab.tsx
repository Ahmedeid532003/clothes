import React, { useEffect, useMemo, useState } from 'react';
import { confirmDelete } from '@/components/ui/confirm-dialog';
import {
  Receipt,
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
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { ExportDataButton } from './ui/ExportDataButton';
import {
  loadExpenseVouchers,
  persistExpenseVoucher,
  removeCanvasExpenseVoucher,
} from '@/lib/canvas/accountingPersistence';
import { expenseTypesApi } from '@/lib/api/accounting';
import { eWalletsApi } from '@/lib/api/banking';
import { resolveDisplayUserName, useOptionalAuth } from '@/lib/auth/AuthContext';
import { whenCanvasAuthReady } from '@/lib/canvas/waitAuth';

type Lang = 'ar' | 'en';

type Expense = {
  id: string;
  documentNo: string;
  expenseType: string;
  branch: string;
  expenseDate: string;
  documentValue: number;
  user: string;
  notes?: string;
};

const INITIAL_EXPENSES: Expense[] = [];

type ColKey = 'documentNo' | 'expenseType' | 'expenseDate' | 'documentValue' | 'user';

export function ExpensesTab({ lang }: { lang: Lang }) {
  const isAr = lang === 'ar';
  const auth = useOptionalAuth();
  const activeBranch =
    auth?.branches?.find((b) => b.id === auth.activeBranchId) || auth?.branches?.[0];
  const branchLabel =
    (isAr ? activeBranch?.name_ar : activeBranch?.name_en) ||
    activeBranch?.name_ar ||
    activeBranch?.name_en ||
    (isAr ? 'الفرع الرئيسي' : 'Main Branch');
  const branchId = activeBranch?.id || auth?.activeBranchId || '';
  const sessionUserName = resolveDisplayUserName({
    isAr,
    fullName: auth?.user?.full_name,
    username: auth?.user?.username,
  });

  const [rows, setRows] = useState<Expense[]>(INITIAL_EXPENSES);
  const [expenseTypeOptions, setExpenseTypeOptions] = useState<string[]>([]);
  const [expenseTypeIds, setExpenseTypeIds] = useState<Record<string, string>>({});
  const [walletOptions, setWalletOptions] = useState<
    { id: string; labelAr: string; labelEn: string }[]
  >([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const [vouchers, types, wallets] = await Promise.all([
          loadExpenseVouchers(),
          expenseTypesApi.list().catch(() => []),
          eWalletsApi.list().catch(() => [] as any[]),
        ]);
        if (cancelled) return;
        setRows(
          vouchers.map((v: any) => ({
            id: v.id,
            documentNo: v.docNo,
            expenseType: v.type,
            branch: v.branchName || branchLabel,
            expenseDate: v.date,
            documentValue: v.amount,
            user: v.user || sessionUserName,
            notes: v.notes,
            expenseTypeId: v.expenseTypeId,
            treasuryId: v.treasuryId,
          })),
        );
        {
          const map: Record<string, string> = {};
          const names = (Array.isArray(types) ? types : [])
            .filter((t: any) => t?.is_active !== false)
            .map((t: any) => {
              const name = String(t.name_ar || t.name_en || '').trim();
              if (name) map[name] = String(t.id);
              return name;
            })
            .filter(Boolean);
          setExpenseTypeOptions(names);
          setExpenseTypeIds(map);
        }
        setWalletOptions(
          (Array.isArray(wallets) ? wallets : []).map((w: any) => ({
            id: String(w.id),
            labelAr: String(w.name_ar || w.wallet_number || w.code || w.id),
            labelEn: String(w.name_en || w.name_ar || w.wallet_number || w.code || w.id),
          })),
        );
      } catch (err) {
        console.error(err);
      }
    };
    const stopAccounts = whenCanvasAuthReady('mahaly-accounts-auth-ready', () => {
      void run();
    });
    const stopVouchers = whenCanvasAuthReady('mahaly-vouchers-auth-ready', () => {
      void run();
    });
    return () => {
      cancelled = true;
      stopAccounts();
      stopVouchers();
    };
  }, [branchLabel, sessionUserName]);
  const [viewing, setViewing] = useState<Expense | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [headerFilter, setHeaderFilter] = useState(false);
  const [fType, setFType] = useState('');
  const [fDoc, setFDoc] = useState('');
  const [fUser, setFUser] = useState('');
  const [expenseType, setExpenseType] = useState('');
  const [amount, setAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [walletTransfer, setWalletTransfer] = useState(false);
  const [walletId, setWalletId] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [visible, setVisible] = useState<Record<ColKey, boolean>>({
    documentNo: true,
    expenseType: true,
    expenseDate: true,
    documentValue: true,
    user: true,
  });

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const resetForm = () => {
    setEditingId(null);
    setExpenseType('');
    setAmount('');
    setExpenseDate(new Date().toISOString().split('T')[0]);
    setNotes('');
    setWalletTransfer(false);
    setWalletId('');
    setModalOpen(false);
  };

  const openAdd = () => {
    resetForm();
    setModalOpen(true);
  };

  const openEdit = (row: Expense) => {
    setEditingId(row.id);
    setExpenseType(row.expenseType);
    setAmount(String(row.documentValue));
    setExpenseDate(row.expenseDate || new Date().toISOString().split('T')[0]);
    setNotes(row.notes || '');
    setModalOpen(true);
  };

  const onSave = async () => {
    if (saving) return;
    if (!expenseType) {
      alert(isAr ? 'يرجى اختيار نوع المنصرف.' : 'Please select expense type.');
      return;
    }
    if (!amount || Number(amount) <= 0) {
      alert(isAr ? 'يرجى إدخال قيمة المنصرف بشكل صحيح.' : 'Please enter a valid expense value.');
      return;
    }
    if (walletTransfer && !walletId) {
      alert(isAr ? 'يرجى اختيار المحفظة' : 'Please select a wallet');
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        alert(isAr ? 'تعديل سند مصروف مرحّل غير متاح — أنشئ سنداً جديداً' : 'Editing posted expenses is not supported');
        return;
      }
      const saved: any = await persistExpenseVoucher({
        type: expenseType,
        expenseTypeId: expenseTypeIds[expenseType],
        amount: Number(amount),
        date: expenseDate,
        notes:
          notes ||
          (walletTransfer
            ? `${isAr ? 'تحويل محفظة' : 'Wallet transfer'}: ${walletId}`
            : ''),
        branchId: branchId || undefined,
      });
      const next: Expense = {
        id: saved.id,
        documentNo: saved.docNo,
        expenseType: saved.type || expenseType,
        branch: saved.branchName || branchLabel,
        expenseDate: saved.date || expenseDate,
        documentValue: Number(saved.amount) || Number(amount),
        user: saved.user || sessionUserName,
        notes: saved.notes || notes,
      };
      setRows((prev) => [next, ...prev.filter((r) => r.id !== next.id)]);
      notify(isAr ? 'تم حفظ المنصرف بنجاح' : 'Expense saved successfully');
      resetForm();
    } catch (err: any) {
      console.error(err);
      alert(err?.message || (isAr ? 'فشل حفظ المنصرف' : 'Failed to save expense'));
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (id: string) => {
    if (!await confirmDelete(isAr ? 'هل أنت متأكد من حذف هذا المنصرف؟' : 'Are you sure you want to delete this expense?')) {
      return;
    }
    try {
      await removeCanvasExpenseVoucher(id);
      setRows((prev) => prev.filter((r) => r.id !== id));
      notify(isAr ? 'تم حذف المنصرف بنجاح' : 'Expense deleted successfully');
    } catch (err: any) {
      console.error(err);
      alert(err?.message || (isAr ? 'فشل الحذف' : 'Delete failed'));
    }
  };

  const filtered = useMemo(
    () =>
      rows.filter((r) => {
        const q = search.toLowerCase().trim();
        if (
          q &&
          !(
            r.expenseType.toLowerCase().includes(q) ||
            r.documentNo.toLowerCase().includes(q) ||
            (r.notes && r.notes.toLowerCase().includes(q)) ||
            r.user.toLowerCase().includes(q)
          )
        ) {
          return false;
        }
        if (fType && !r.expenseType.toLowerCase().includes(fType.toLowerCase())) return false;
        if (fDoc && !r.documentNo.toLowerCase().includes(fDoc.toLowerCase())) return false;
        if (fUser && !r.user.toLowerCase().includes(fUser.toLowerCase())) return false;
        return true;
      }),
    [rows, search, fType, fDoc, fUser],
  );

  const pageCount = Math.ceil(filtered.length / pageSize) || 1;
  const safePage = Math.min(page, pageCount);
  const pageRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  const colLabels: Record<ColKey, { ar: string; en: string }> = {
    documentNo: { ar: 'رقم المستند', en: 'Document No.' },
    expenseType: { ar: 'نوع المصروف', en: 'Expense Type' },
    expenseDate: { ar: 'تاريخ الصرف', en: 'Disbursement Date' },
    documentValue: { ar: 'قيمه المستند', en: 'Document Value' },
    user: { ar: 'المستخدم', en: 'User' },
  };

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
              <Receipt className="w-5 h-5 text-orange-500 shrink-0" />
              <span className="truncate">{isAr ? 'المصروفات' : 'Expenses'}</span>
            </h2>
            <p className="text-[10px] sm:text-xs text-slate-500 truncate">
              {isAr
                ? 'تسجيل مصروفات الفروع بانواعها المختلفه'
                : 'Record branch expenses of various types'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openAdd}
              className="px-3 w-[120px] bg-orange-500 hover:bg-orange-600 text-white font-extrabold rounded-lg shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer text-xs uppercase tracking-wider h-[36px]"
            >
              <Plus size={15} />
              <span className="text-[11px] whitespace-nowrap font-black hidden sm:inline-block">
                {isAr ? 'اضافه منصرف جديد' : 'Add New Expense'}
              </span>
            </button>
          </div>
        </div>
      </div>

      <div className="mt-[20px] space-y-4">
        <div className="hidden md:block bg-white border border-gray-300 rounded-xl overflow-visible shadow-sm relative pt-[13px] -mx-[8px]">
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
              <ExportDataButton
                hideText
                lang={lang}
                onToast={notify}
                className="w-[32px] h-[32px] shrink-0"
                buttonClassName="rounded-lg shadow-sm bg-white text-orange-500 border border-gray-300 hover:border-orange-400 hover:bg-orange-50"
              />
              <button
                type="button"
                onClick={() => setViewMode(viewMode === 'table' ? 'cards' : 'table')}
                className="h-8 px-3 flex items-center justify-center gap-2 bg-white border border-gray-300 rounded-lg hover:border-orange-400 hover:text-orange-500 text-slate-600 transition-all cursor-pointer active:scale-95 font-black text-[11px] shadow-sm"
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
                    isAr ? 'البحث بنوع المصروف أو رقم المستند...' : 'Search by expense type or doc no...'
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
            <div className="overflow-x-auto relative bg-white">
              <table className="w-full text-left rtl:text-right border-collapse text-xs font-bold text-slate-700">
                <thead className="sticky top-0 z-30 bg-orange-500 text-white select-none">
                  <tr className="bg-[#f06424] text-white font-extrabold border-b border-orange-600">
                    {visible.documentNo && (
                      <th className="p-3.5 h-[35.5px] text-start min-w-[100px]">
                        {isAr ? 'رقم المستند' : 'Document No.'}
                      </th>
                    )}
                    {visible.expenseType && (
                      <th className="p-3.5 h-[35.5px] text-start min-w-[150px]">
                        {isAr ? 'نوع المصروف' : 'Expense Type'}
                      </th>
                    )}
                    {visible.expenseDate && (
                      <th className="p-3.5 h-[35.5px] text-center min-w-[110px]">
                        {isAr ? 'تاريخ الصرف' : 'Disbursement Date'}
                      </th>
                    )}
                    {visible.documentValue && (
                      <th className="p-3.5 h-[35.5px] text-center min-w-[110px]">
                        {isAr ? 'قيمه المستند' : 'Document Value'}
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
                      {visible.documentNo && (
                        <td className="py-2 px-3">
                          <input
                            type="text"
                            value={fDoc}
                            onChange={(e) => setFDoc(e.target.value)}
                            placeholder={isAr ? 'رقم المستند...' : 'Doc No...'}
                            className="w-full text-[10px] p-1.5 px-2 bg-white border border-gray-300 rounded-lg outline-none focus:border-orange-400 font-bold text-center"
                          />
                        </td>
                      )}
                      {visible.expenseType && (
                        <td className="py-2 px-3">
                          <input
                            type="text"
                            value={fType}
                            onChange={(e) => setFType(e.target.value)}
                            placeholder={isAr ? 'بحث بنوع المصروف...' : 'Filter type...'}
                            className="w-full text-[10px] p-1.5 px-2 bg-white border border-gray-300 rounded-lg outline-none focus:border-orange-400 font-bold"
                          />
                        </td>
                      )}
                      {visible.expenseDate && <td className="py-2 px-3" />}
                      {visible.documentValue && <td className="py-2 px-3" />}
                      {visible.user && (
                        <td className="py-2 px-3 text-center">
                          <input
                            type="text"
                            value={fUser}
                            onChange={(e) => setFUser(e.target.value)}
                            placeholder={isAr ? 'المستخدم...' : 'User...'}
                            className="w-full text-[10px] p-1.5 px-2 bg-white border border-gray-300 rounded-lg outline-none focus:border-orange-400 font-bold text-center"
                          />
                        </td>
                      )}
                      <td className="py-2 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setFDoc('');
                            setFType('');
                            setFUser('');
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
                      <td colSpan={6} className="p-10 text-center text-slate-400">
                        <p className="font-extrabold">
                          {isAr ? 'لا توجد مصروفات مطابقة لمعايير البحث' : 'No expenses matched filters.'}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    pageRows.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50 transition-colors border-b border-blue-200">
                        {visible.documentNo && (
                          <td className="py-2 px-3 text-start">
                            <span className="font-mono text-[12px] font-bold text-blue-600">
                              {row.documentNo || '—'}
                            </span>
                          </td>
                        )}
                        {visible.expenseType && (
                          <td className="py-2 px-3">
                            <div className="flex items-center gap-2">
                              <span className="p-1 bg-orange-50 text-orange-600 rounded-[6px] border border-orange-200 shrink-0">
                                <Receipt size={13} />
                              </span>
                              <span className="font-extrabold text-[#040466] text-[12.5px]">
                                {row.expenseType}
                              </span>
                            </div>
                          </td>
                        )}
                        {visible.expenseDate && (
                          <td className="py-2 px-3 text-center font-mono text-[11px] text-slate-600 font-bold">
                            {row.expenseDate || '—'}
                          </td>
                        )}
                        {visible.documentValue && (
                          <td className="py-2 px-3 text-center font-mono text-[12.5px] font-black text-[#0a1945]">
                            {Number(row.documentValue || 0).toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                          </td>
                        )}
                        {visible.user && (
                          <td className="py-2 px-3 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <User className="w-3 h-3 text-slate-400" />
                              <span className="text-[11px] font-bold text-slate-600">
                                {row.user || (isAr ? 'أحمد علي' : 'Ahmed Ali')}
                              </span>
                            </div>
                          </td>
                        )}
                        <td className="py-2 px-3 text-center">
                          <div className="flex items-center gap-1 justify-center w-fit mx-auto">
                            <button
                              type="button"
                              onClick={() => {
                                setViewing(row);
                                setDetailsOpen(true);
                              }}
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
                              onClick={() => onDelete(row.id)}
                              className="p-1.5 hover:bg-rose-100 hover:text-rose-600 text-rose-500 rounded-lg transition-colors cursor-pointer"
                              title={isAr ? 'حذف' : 'Delete'}
                            >
                              <Trash2 size={15} strokeWidth={2.5} />
                            </button>
                          </div>
                        </td>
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
                  className="bg-white border border-gray-300 rounded-xl p-5 shadow-xs flex flex-col justify-between hover:border-orange-300 transition-all"
                >
                  <div className="flex justify-between items-center mb-3.5">
                    <span className="font-mono text-blue-600 font-bold text-[11px] bg-blue-50 border border-blue-100 px-2 py-0.5 rounded">
                      {row.documentNo}
                    </span>
                    <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-orange-50 text-orange-600 border border-orange-200 flex items-center gap-1">
                      <MapPin size={11} />
                      {row.branch || branchLabel}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 mb-3">
                    <span className="p-2 bg-orange-100/60 text-orange-600 rounded-lg">
                      <Receipt size={16} />
                    </span>
                    <div className="overflow-hidden">
                      <h4 className="text-[13.5px] font-black text-slate-800 leading-snug truncate">
                        {row.expenseType}
                      </h4>
                      <p className="text-[10px] text-slate-400 font-bold font-mono">{row.expenseDate}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                    <span className="font-mono font-black text-[#0a1945] text-sm">
                      {Number(row.documentValue || 0).toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setViewing(row);
                          setDetailsOpen(true);
                        }}
                        className="p-1.5 text-emerald-500 hover:bg-emerald-50 rounded-lg"
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(row)}
                        className="p-1.5 text-blue-500 hover:bg-blue-50 rounded-lg"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(row.id)}
                        className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="px-3 py-2 border-t border-gray-200 bg-slate-50/80 flex items-center justify-between gap-2 text-[11px] font-bold text-slate-600">
            <div className="flex items-center gap-2">
              <span>
                {isAr ? 'عرض' : 'Show'}
              </span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="h-7 border border-gray-300 rounded-md px-1 bg-white"
              >
                {[5, 10, 20, 50].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
              <span>
                {isAr
                  ? `من ${filtered.length} منصرف`
                  : `of ${filtered.length} expenses`}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-2 h-7 border border-gray-300 rounded-md bg-white disabled:opacity-40"
              >
                {isAr ? 'السابق' : 'Prev'}
              </button>
              <span className="px-2">
                {safePage} / {pageCount}
              </span>
              <button
                type="button"
                disabled={safePage >= pageCount}
                onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
                className="px-2 h-7 border border-gray-300 rounded-md bg-white disabled:opacity-40"
              >
                {isAr ? 'التالي' : 'Next'}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile list */}
        <div className="md:hidden space-y-3 -mx-[8px]">
          <div className="flex items-center gap-2 px-1">
            <ExportDataButton hideText lang={lang} onToast={notify} />
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isAr ? 'بحث...' : 'Search...'}
                className="w-full h-9 text-xs pl-8 pr-3 border border-gray-300 rounded-lg font-bold"
              />
            </div>
          </div>
          {pageRows.map((row) => (
            <div key={row.id} className="bg-white border border-gray-300 rounded-xl p-4 mx-1 space-y-2">
              <div className="flex justify-between">
                <span className="font-mono text-blue-600 font-bold text-xs">{row.documentNo}</span>
                <span className="font-mono font-black text-sm">
                  {Number(row.documentValue).toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                </span>
              </div>
              <div className="font-black text-slate-800 text-sm">{row.expenseType}</div>
              <div className="text-[11px] text-slate-500 font-bold">{row.expenseDate}</div>
              <div className="flex gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => { setViewing(row); setDetailsOpen(true); }} className="text-emerald-600 text-xs font-bold">
                  {isAr ? 'عرض' : 'View'}
                </button>
                <button type="button" onClick={() => openEdit(row)} className="text-blue-600 text-xs font-bold">
                  {isAr ? 'تعديل' : 'Edit'}
                </button>
                <button type="button" onClick={() => onDelete(row.id)} className="text-rose-600 text-xs font-bold">
                  {isAr ? 'حذف' : 'Delete'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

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
              className="relative w-full max-w-4xl bg-white rounded-xl shadow-2xl overflow-hidden border border-gray-300"
              dir={isAr ? 'rtl' : 'ltr'}
            >
              <div className="h-[50px] border-b border-orange-600 flex items-center justify-between bg-[#FF6900] text-white rounded-t-[12px] px-6">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white/20 rounded-xl backdrop-blur-sm">
                    <Receipt className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="text-[16px] font-black tracking-tight">
                      {editingId
                        ? isAr
                          ? 'تعديل منصرف'
                          : 'Edit Expense'
                        : isAr
                          ? 'اضافه منصرف جديد'
                          : 'Add New Expense'}
                    </h3>
                    <p className="text-[10px] text-orange-50 font-bold uppercase tracking-widest opacity-90">
                      {isAr ? 'تسجيل مصروفات الفروع' : 'Record branch expenses'}
                    </p>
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

              <div className="p-4 md:p-6 max-h-[65vh] sm:max-h-[75vh] overflow-y-auto space-y-6 w-full">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                  <div className="space-y-1.5 w-full">
                    <label className="block text-[13px] font-extrabold text-[#0a0a0a] uppercase tracking-wider">
                      {isAr ? 'نوع المنصرف' : 'Expense Type'}
                    </label>
                    <select
                      value={expenseType}
                      onChange={(e) => setExpenseType(e.target.value)}
                      className="w-full h-[35px] border border-gray-300 rounded-lg py-1 px-3 text-xs focus:border-orange-500 outline-none bg-slate-50 focus:bg-white font-bold"
                    >
                      <option value="">{isAr ? 'اختر نوع المنصرف...' : 'Select Expense Type...'}</option>
                      {expenseTypeOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5 w-full">
                    <div className="flex items-center justify-between">
                      <label className="block text-[13px] font-extrabold text-[#0a0a0a] uppercase tracking-wider">
                        {isAr ? 'الفرع' : 'Branch'}
                      </label>
                      <span className="text-[10px] font-bold text-slate-400">
                        {isAr ? 'ثابت وفق الصلاحيات' : 'Locked by permissions'}
                      </span>
                    </div>
                    <div className="w-full h-[35px] border border-gray-300 rounded-lg py-1 px-3 text-xs bg-slate-100/90 text-slate-700 font-bold flex items-center justify-between cursor-not-allowed opacity-90">
                      <div className="flex items-center gap-2">
                        <MapPin size={14} className="text-orange-500" />
                        <span>{branchLabel}</span>
                      </div>
                      <span className="text-[10px] font-bold bg-orange-100 text-orange-700 px-2 py-0.5 rounded border border-orange-200">
                        {isAr ? 'الفرع الحالي' : 'Current Branch'}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5 w-full">
                    <div className="flex items-center justify-between">
                      <label className="block text-[13px] font-extrabold text-[#0a0a0a] uppercase tracking-wider">
                        {isAr ? 'قيمه المنصرف' : 'Expense Value'}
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
                        <span>{isAr ? 'تحويل من محفظه - انستا' : 'Transfer from Wallet - InstaPay'}</span>
                      </label>
                    </div>
                    <input
                      type="number"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full h-[35px] border border-gray-300 rounded-lg py-1 px-3 text-xs focus:border-orange-500 outline-none bg-slate-50 focus:bg-white transition-all shadow-sm font-bold placeholder:text-slate-400"
                      placeholder="0.00"
                      min="0"
                      step="any"
                    />
                    {walletTransfer && (
                      <div className="mt-2 space-y-1">
                        <label className="block text-xs font-black text-slate-800">
                          {isAr ? 'المحفظة الإلكترونية' : 'E-Wallet'}
                        </label>
                        <select
                          value={walletId}
                          onChange={(e) => setWalletId(e.target.value)}
                          className="w-full h-[35px] border border-gray-300 rounded-lg px-3 text-xs font-bold bg-white"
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

                  <div className="space-y-1.5 w-full">
                    <label className="block text-[13px] font-extrabold text-[#0a0a0a] uppercase tracking-wider">
                      {isAr ? 'تاريخ الصرف' : 'Disbursement Date'}
                    </label>
                    <input
                      type="date"
                      value={expenseDate}
                      onChange={(e) => setExpenseDate(e.target.value)}
                      className="w-full h-[35px] border border-gray-300 rounded-lg py-1 px-3 text-xs focus:border-orange-500 outline-none bg-slate-50 focus:bg-white transition-all shadow-sm font-bold cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1.5 w-full md:col-span-2">
                    <label className="block text-[13px] font-extrabold text-[#0a0a0a] uppercase tracking-wider">
                      {isAr ? 'ملاحظات' : 'Notes'}
                    </label>
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full h-[80px] border border-gray-300 rounded-lg py-2 px-3 text-xs focus:border-orange-500 outline-none bg-slate-50 focus:bg-white transition-all shadow-sm font-bold resize-none placeholder:text-slate-400"
                      placeholder={
                        isAr
                          ? 'اكتب أية ملاحظات توضيحية حول المنصرف هنا...'
                          : 'Write any explanatory notes regarding the expense here...'
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="px-6 bg-slate-50 border-t border-gray-200 flex justify-end items-center gap-3 py-3 w-full">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-6 py-1 rounded-lg text-red-600 bg-red-50 hover:bg-red-500 hover:text-white transition-all shadow-sm active:scale-95 text-[12px] h-[32px] font-bold flex items-center justify-center cursor-pointer"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void onSave()}
                  className={cn(
                    'px-8 py-1 rounded-lg text-white bg-orange-500 font-extrabold hover:bg-orange-600 transition-all shadow-lg shadow-orange-200 active:scale-95 flex items-center justify-center gap-2 text-[12px] h-[32px]',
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
              className="relative w-full max-w-xl bg-white rounded-xl shadow-2xl overflow-hidden border border-gray-300"
              dir={isAr ? 'rtl' : 'ltr'}
            >
              <div className="px-5 border-b border-orange-600 flex items-center justify-between bg-[#FF6900] text-white h-[55px]">
                <div className="flex items-center gap-3">
                  <Receipt className="w-5 h-5" />
                  <h3 className="text-base font-black">
                    {isAr ? 'عرض بيانات المنصرف' : 'Expense Details'}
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
              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-50 p-3 rounded-lg border border-gray-200">
                    <span className="text-[11px] font-bold text-slate-400 block mb-1">
                      {isAr ? 'رقم المستند' : 'Document No.'}
                    </span>
                    <span className="font-mono text-sm font-black text-blue-600">{viewing.documentNo}</span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg border border-gray-200">
                    <span className="text-[11px] font-bold text-slate-400 block mb-1">
                      {isAr ? 'قيمه المستند' : 'Expense Amount'}
                    </span>
                    <span className="font-mono text-base font-black text-[#0a1945]">
                      {Number(viewing.documentValue || 0).toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                    </span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg border border-gray-200 col-span-2">
                    <span className="text-[11px] font-bold text-slate-400 block mb-1">
                      {isAr ? 'نوع المصروف' : 'Expense Type'}
                    </span>
                    <span className="text-sm font-black text-slate-800">{viewing.expenseType}</span>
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
                      {isAr ? 'تاريخ الصرف' : 'Date'}
                    </span>
                    <span className="text-xs font-bold font-mono text-slate-700">{viewing.expenseDate}</span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg border border-gray-200 col-span-2">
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
                      <p className="text-xs font-semibold text-slate-700 leading-relaxed">{viewing.notes}</p>
                    </div>
                  )}
                </div>
              </div>
              <div className="px-6 bg-slate-50 border-t border-gray-200 flex justify-end items-center py-3">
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
          <div className="bg-white rounded-[12px] border border-gray-300 shadow-2xl w-full max-w-sm overflow-hidden" dir={isAr ? 'rtl' : 'ltr'}>
            <div className="h-12 px-4 bg-[#FF6900] text-white flex items-center justify-between">
              <span className="font-black text-sm">{isAr ? 'تخصيص الأعمدة' : 'Customize Columns'}</span>
              <button type="button" onClick={() => setColumnsOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="p-4 space-y-2">
              {(Object.keys(visible) as ColKey[]).map((key) => (
                <label key={key} className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={visible[key]}
                    onChange={() => setVisible((prev) => ({ ...prev, [key]: !prev[key] }))}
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
