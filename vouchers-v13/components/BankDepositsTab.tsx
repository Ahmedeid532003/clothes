/**
 * Studio `aj` — ايداع بنكى (Bank Deposit)
 * Exact port from ma7aly-erp.ai.studio vouchers submenu.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { confirmDelete } from '@/components/ui/confirm-dialog';
import {
  Landmark,
  Plus,
  Search,
  X,
  Download,
  Filter,
  MoreVertical,
  Eye,
  Edit2,
  Trash2,
  Save,
  ChevronLeft,
  ChevronRight,
  Smartphone,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { SearchableSelect } from './ui/SearchableSelect';
import { ExportShareModal } from './ExportShareModal';
import {
  loadCanvasCashVouchers,
  persistCanvasCashVoucher,
  removeCanvasCashVoucher,
  type CanvasCashVoucherRow,
} from '@/lib/canvas/cashVoucherPersistence';
import { whenCanvasAuthReady } from '@/lib/canvas/waitAuth';

type Lang = 'ar' | 'en';

type BankDeposit = {
  id: string;
  apiId?: string;
  documentNo: string;
  date: string;
  bankName: string;
  amount: number;
  isInsta: boolean;
  notes?: string;
};

function bankDepositFromCanvas(c: CanvasCashVoucherRow): BankDeposit {
  return {
    id: c.id,
    apiId: c.apiId,
    documentNo: c.documentNo,
    date: c.date,
    bankName: c.bankName || c.ownerName || '',
    amount: c.amount,
    isInsta: Boolean(c.isInstaTransfer),
    notes: c.notes,
  };
}

/** Studio `ib` — row actions (عرض / تعديل / حذف) */
function RowActionsMenu({
  item,
  isAr,
  onView,
  onEdit,
  onDelete,
}: {
  item: BankDeposit;
  isAr: boolean;
  onView: (row: BankDeposit) => void;
  onEdit: (row: BankDeposit) => void;
  onDelete: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-7 h-7 flex items-center justify-center rounded-[4px] hover:bg-slate-100 text-slate-500 transition-colors"
      >
        <MoreVertical size={16} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
          <div className="absolute left-0 rtl:right-0 top-full mt-1 w-32 bg-white border border-gray-200 rounded-[8px] shadow-lg z-30 overflow-hidden animate-in fade-in zoom-in-95 duration-100 origin-top">
            <button
              type="button"
              onClick={() => {
                onView(item);
                setOpen(false);
              }}
              className="w-full px-3 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-2 border-b border-gray-100"
            >
              <Eye size={12} className="text-blue-500" />
              <span>{isAr ? 'عرض' : 'View'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onEdit(item);
                setOpen(false);
              }}
              className="w-full px-3 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-2 border-b border-gray-100"
            >
              <Edit2 size={12} className="text-amber-500" />
              <span>{isAr ? 'تعديل' : 'Edit'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onDelete(item.id);
                setOpen(false);
              }}
              className="w-full px-3 py-2 text-[11px] font-bold text-rose-600 hover:bg-rose-50 flex items-center gap-2"
            >
              <Trash2 size={12} />
              <span>{isAr ? 'حذف' : 'Delete'}</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export function BankDepositsTab({ lang }: { lang: Lang }) {
  const isAr = lang === 'ar';

  const banks = useMemo(
    () => [
      { id: 'b1', name: isAr ? 'البنك الأهلي المصري' : 'National Bank of Egypt' },
      { id: 'b2', name: isAr ? 'بنك مصر' : 'Banque Misr' },
      { id: 'b3', name: isAr ? 'بنك CIB' : 'CIB Bank' },
    ],
    [isAr],
  );

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [viewing, setViewing] = useState<BankDeposit | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [advOpen, setAdvOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const [fDoc, setFDoc] = useState('');
  const [fDate, setFDate] = useState('');
  const [fBank, setFBank] = useState('');
  const [fAmount, setFAmount] = useState('');
  const [fType, setFType] = useState('');

  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [bankName, setBankName] = useState('');
  const [amount, setAmount] = useState('');
  const [isInsta, setIsInsta] = useState(false);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const [rows, setRows] = useState<BankDeposit[]>([]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const list = await loadCanvasCashVouchers('bank_deposit');
        if (cancelled) return;
        setRows(list.map(bankDepositFromCanvas));
      } catch (err) {
        console.error(err);
      }
    };
    const stop = whenCanvasAuthReady('mahaly-vouchers-auth-ready', () => {
      void run();
    });
    return () => {
      cancelled = true;
      stop();
    };
  }, []);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const resetAdv = () => {
    setFDoc('');
    setFDate('');
    setFBank('');
    setFAmount('');
    setFType('');
  };

  const resetForm = () => {
    setEditingId(null);
    setBankName('');
    setDate(new Date().toISOString().split('T')[0]);
    setAmount('');
    setIsInsta(false);
    setNotes('');
    setModalOpen(false);
  };

  const filtered = useMemo(
    () =>
      rows.filter((row) => {
        const quick =
          row.bankName.toLowerCase().includes(search.toLowerCase()) ||
          row.documentNo.toLowerCase().includes(search.toLowerCase());
        if (!advOpen) return quick;
        const docOk = row.documentNo.toLowerCase().includes(fDoc.toLowerCase());
        const dateOk = row.date.includes(fDate);
        const bankOk = row.bankName.toLowerCase().includes(fBank.toLowerCase());
        const amountOk = row.amount.toString().includes(fAmount);
        const typeLabel = row.isInsta
          ? isAr
            ? 'انستا'
            : 'Insta'
          : isAr
            ? 'نقدي'
            : 'Cash';
        const typeOk = typeLabel.toLowerCase().includes(fType.toLowerCase());
        return quick && docOk && dateOk && bankOk && amountOk && typeOk;
      }),
    [rows, search, advOpen, fDoc, fDate, fBank, fAmount, fType, isAr],
  );

  const openAdd = () => {
    resetForm();
    setModalOpen(true);
  };

  const openEdit = (row: BankDeposit) => {
    setEditingId(row.id);
    setBankName(row.bankName);
    setDate(row.date || new Date().toISOString().split('T')[0]);
    setAmount(String(row.amount));
    setIsInsta(!!row.isInsta);
    setNotes(row.notes || '');
    setModalOpen(true);
  };

  const openView = (row: BankDeposit) => {
    setViewing(row);
    setDetailsOpen(true);
  };

  const onDelete = async (id: string) => {
    if(!(await confirmDelete(isAr ? 'هل أنت متأكد؟' : 'Are you sure?')))return;
    const row = rows.find((r) => r.id === id);
    if (!row) return;
    try {
      const canvasRow: CanvasCashVoucherRow = {
        id: row.id,
        apiId: row.apiId,
        documentNo: row.documentNo,
        ownerName: row.bankName,
        date: row.date,
        amount: row.amount,
        depositType: 'bank',
        source: 'bank',
        bankName: row.bankName,
        isInstaTransfer: row.isInsta,
        notes: row.notes,
      };
      await removeCanvasCashVoucher('bank_deposit', canvasRow);
      setRows((prev) => prev.filter((r) => r.id !== id));
      notify(isAr ? 'تم الحذف' : 'Deleted');
    } catch (err: unknown) {
      console.error(err);
      const message = err instanceof Error ? err.message : '';
      alert(message || (isAr ? 'فشل الحذف' : 'Delete failed'));
    }
  };

  const onSave = async () => {
    if (saving) return;
    if (!bankName || !amount) {
      alert(isAr ? 'يرجى إكمال البيانات' : 'Please complete data');
      return;
    }
    const existing = editingId ? rows.find((r) => r.id === editingId) : undefined;
    const canvasRow: CanvasCashVoucherRow = {
      id: existing?.id || `tmp-${Date.now()}`,
      apiId: existing?.apiId,
      documentNo: existing?.documentNo || '',
      ownerName: bankName,
      date,
      amount: Number(amount),
      depositType: 'bank',
      source: 'bank',
      bankName,
      isInstaTransfer: isInsta,
      notes,
    };
    setSaving(true);
    try {
      const saved = await persistCanvasCashVoucher('bank_deposit', canvasRow, {
        isNew: !existing?.apiId,
      });
      const next = bankDepositFromCanvas(saved);
      if (existing) {
        setRows((prev) => prev.map((r) => (r.id === existing.id ? next : r)));
        notify(isAr ? 'تم تحديث إذن الإيداع' : 'Deposit updated');
      } else {
        setRows((prev) => [next, ...prev]);
        notify(isAr ? 'تم حفظ إذن الإيداع' : 'Deposit saved');
      }
      resetForm();
    } catch (err: unknown) {
      console.error(err);
      const message = err instanceof Error ? err.message : '';
      alert(message || (isAr ? 'فشل حفظ الإيداع' : 'Failed to save deposit'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={cn('space-y-6', isAr ? 'rtl font-[Cairo]' : 'ltr')}>
      {/* Header — Studio exact */}
      <div className="bg-white shadow-sm border border-gray-300 rounded-[12px] h-[76px] pt-[9px] pb-[9px] px-[10px] my-0 -mx-[8px]">
        <div className="flex items-center justify-between h-full gap-4">
          <div className="space-y-0.5 overflow-hidden">
            <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate">
              <Landmark className="w-5 h-5 text-orange-500 shrink-0" />
              <span className="truncate">{isAr ? 'ايداع بنكى' : 'Bank Deposit'}</span>
            </h2>
            <p className="text-[10px] sm:text-xs text-slate-500 truncate">
              {isAr
                ? 'إيداع أموال من خزينة المستخدم إلى الحسابات البنكية'
                : 'Deposit funds from user vault to bank accounts'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openAdd}
              className="px-3 w-[70px] sm:w-auto sm:min-w-[190px] bg-[#FF6900] hover:bg-[#e65c00] text-white font-extrabold rounded-[8px] shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer text-xs uppercase tracking-wider h-[36px]"
            >
              <Plus size={15} />
              <span className="text-[11px] whitespace-nowrap font-black hidden sm:inline-block">
                {isAr ? 'إضافة إذن إيداع بنكى' : 'Add Bank Deposit'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile toolbar — Studio exact */}
      <div className="flex sm:hidden items-center gap-2 px-1">
        <button
          type="button"
          onClick={() => setExportOpen(true)}
          className="w-9 h-9 flex items-center justify-center bg-white border border-gray-300 rounded-[8px] text-slate-600"
        >
          <Download size={18} />
        </button>
        <div className="relative flex-1 min-w-0">
          <Search
            className={cn(
              'absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400',
              isAr ? 'right-2.5' : 'left-2.5',
            )}
          />
          <input
            type="text"
            placeholder={isAr ? 'بحث...' : 'Search...'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={cn(
              'w-full h-9 bg-white border border-gray-300 rounded-[8px] text-xs outline-none focus:border-[#FF6900]',
              isAr ? 'pr-8 pl-3' : 'pl-8 pr-3',
            )}
          />
        </div>
        <button
          type="button"
          className="w-9 h-9 flex items-center justify-center bg-white border border-gray-300 rounded-[8px] text-slate-600"
        >
          <Filter size={18} />
        </button>
      </div>

      {/* Count + Advanced Search only (Studio: no desktop Print/Export) */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <div className="bg-orange-50 border border-orange-100 px-3 py-1.5 rounded-lg flex items-center gap-2">
            <span className="text-[10px] font-black text-orange-600 uppercase tracking-tight">
              {isAr ? 'عدد العمليات' : 'Total Count'}
            </span>
            <span className="text-xs font-black text-orange-700">{filtered.length}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAdvOpen(!advOpen)}
            className={cn(
              'h-9 px-3 flex items-center gap-2 rounded-[8px] text-[11px] font-black transition-all border',
              advOpen
                ? 'bg-orange-50 border-orange-200 text-[#FF6900]'
                : 'bg-white border-gray-300 text-slate-600 hover:bg-slate-50',
            )}
          >
            <Search size={14} />
            <span>{isAr ? 'بحث متقدم' : 'Advanced Search'}</span>
          </button>
        </div>
      </div>

      {/* Table + mobile cards */}
      <div className="bg-white border border-gray-200 rounded-[12px] overflow-hidden shadow-sm">
        <div className="hidden sm:block overflow-x-auto overflow-y-auto max-h-[calc(100vh-320px)]">
          <table className="w-full text-xs text-right rtl:text-right">
            <thead className="sticky top-0 bg-slate-50 text-slate-600 font-bold border-b border-gray-200 z-10">
              <tr className="h-10">
                <th className="px-4">{isAr ? 'رقم اذن' : 'Doc No'}</th>
                <th className="px-4">{isAr ? 'تاريخ الايداع' : 'Date'}</th>
                <th className="px-4">{isAr ? 'البنك' : 'Bank'}</th>
                <th className="px-4">{isAr ? 'قيمه الايداع' : 'Amount'}</th>
                <th className="px-4">{isAr ? 'نوع الايداع' : 'Type'}</th>
                <th className="px-4 w-[50px] text-center relative">
                  {advOpen && (
                    <button
                      type="button"
                      onClick={resetAdv}
                      className="absolute inset-0 flex items-center justify-center text-red-500 hover:text-red-700 transition-colors"
                      title={isAr ? 'إعادة ضبط البحث' : 'Reset search'}
                    >
                      <X size={16} strokeWidth={2.5} />
                    </button>
                  )}
                </th>
              </tr>
              <AnimatePresence>
                {advOpen && (
                  <motion.tr
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="h-[40px] bg-white border-b border-gray-100 overflow-hidden"
                  >
                    <td className="px-1 py-[1.5px]">
                      <div className="relative h-[34px]">
                        <Search
                          className={cn(
                            'absolute top-1/2 -translate-y-1/2 text-slate-400',
                            isAr ? 'right-2.5' : 'left-2.5',
                          )}
                          size={13}
                        />
                        <input
                          type="text"
                          value={fDoc}
                          onChange={(e) => setFDoc(e.target.value)}
                          placeholder={isAr ? 'بحث...' : 'Search...'}
                          className={cn(
                            'w-full h-full text-[11px] font-bold bg-transparent border border-transparent rounded-[3px] focus:bg-white focus:border-[#FF6900] outline-none transition-all',
                            isAr ? 'pr-8 pl-2' : 'pl-8 pr-2',
                          )}
                        />
                      </div>
                    </td>
                    <td className="px-1 py-[1.5px]">
                      <input
                        type="date"
                        value={fDate}
                        onChange={(e) => setFDate(e.target.value)}
                        className="w-full h-[34px] px-2 text-[11px] font-bold bg-transparent border border-transparent rounded-[3px] focus:bg-white focus:border-[#FF6900] outline-none transition-all"
                      />
                    </td>
                    <td className="px-1 py-[1.5px]">
                      <div className="relative h-[34px]">
                        <Search
                          className={cn(
                            'absolute top-1/2 -translate-y-1/2 text-slate-400',
                            isAr ? 'right-2.5' : 'left-2.5',
                          )}
                          size={13}
                        />
                        <input
                          type="text"
                          value={fBank}
                          onChange={(e) => setFBank(e.target.value)}
                          placeholder={isAr ? 'بحث...' : 'Search...'}
                          className={cn(
                            'w-full h-full text-[11px] font-bold bg-transparent border border-transparent rounded-[3px] focus:bg-white focus:border-[#FF6900] outline-none transition-all',
                            isAr ? 'pr-8 pl-2' : 'pl-8 pr-2',
                          )}
                        />
                      </div>
                    </td>
                    <td className="px-1 py-[1.5px]">
                      <div className="relative h-[34px]">
                        <Search
                          className={cn(
                            'absolute top-1/2 -translate-y-1/2 text-slate-400',
                            isAr ? 'right-2.5' : 'left-2.5',
                          )}
                          size={13}
                        />
                        <input
                          type="text"
                          value={fAmount}
                          onChange={(e) => setFAmount(e.target.value)}
                          placeholder={isAr ? 'بحث...' : 'Search...'}
                          className={cn(
                            'w-full h-full text-[11px] font-bold bg-transparent border border-transparent rounded-[3px] focus:bg-white focus:border-[#FF6900] outline-none transition-all',
                            isAr ? 'pr-8 pl-2' : 'pl-8 pr-2',
                          )}
                        />
                      </div>
                    </td>
                    <td className="px-1 py-[1.5px]">
                      <div className="relative h-[34px]">
                        <Search
                          className={cn(
                            'absolute top-1/2 -translate-y-1/2 text-slate-400',
                            isAr ? 'right-2.5' : 'left-2.5',
                          )}
                          size={13}
                        />
                        <input
                          type="text"
                          value={fType}
                          onChange={(e) => setFType(e.target.value)}
                          placeholder={isAr ? 'بحث...' : 'Search...'}
                          className={cn(
                            'w-full h-full text-[11px] font-bold bg-transparent border border-transparent rounded-[3px] focus:bg-white focus:border-[#FF6900] outline-none transition-all',
                            isAr ? 'pr-8 pl-2' : 'pl-8 pr-2',
                          )}
                        />
                      </div>
                    </td>
                    <td className="px-1 py-[1.5px]" />
                  </motion.tr>
                )}
              </AnimatePresence>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((row) => (
                <tr key={row.id} className="h-10 hover:bg-slate-50 transition-colors group">
                  <td className="px-4 font-bold">{row.documentNo}</td>
                  <td className="px-4">{row.date}</td>
                  <td className="px-4 font-black">{row.bankName}</td>
                  <td className="px-4 font-black text-emerald-600">{row.amount.toLocaleString()}</td>
                  <td className="px-4">
                    <span
                      className={cn(
                        'px-2 py-0.5 rounded text-[10px] font-bold',
                        row.isInsta
                          ? 'bg-blue-50 text-blue-600 border border-blue-100'
                          : 'bg-orange-50 text-orange-600 border border-orange-100',
                      )}
                    >
                      {row.isInsta ? (isAr ? 'انستا باي' : 'InstaPay') : isAr ? 'نقدي' : 'Cash'}
                    </span>
                  </td>
                  <td className="px-4">
                    <div className="flex items-center justify-center relative">
                      <RowActionsMenu
                        item={row}
                        isAr={isAr}
                        onView={openView}
                        onEdit={openEdit}
                        onDelete={onDelete}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="sm:hidden grid grid-cols-1 gap-3 p-3 bg-slate-50/50">
          {filtered.map((row) => (
            <div
              key={row.id}
              className="bg-white border border-gray-200 rounded-[12px] p-4 shadow-2xs space-y-3 relative"
            >
              <div className="flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-tight">
                    #{row.documentNo}
                  </span>
                  <h3 className="text-xs font-black text-slate-900">{row.bankName}</h3>
                </div>
                <RowActionsMenu
                  item={row}
                  isAr={isAr}
                  onView={openView}
                  onEdit={openEdit}
                  onDelete={onDelete}
                />
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="bg-slate-50 p-2 rounded-lg border border-slate-100 flex flex-col">
                  <span className="text-[9px] font-bold text-slate-400 uppercase">
                    {isAr ? 'التاريخ' : 'Date'}
                  </span>
                  <span className="text-[10px] font-black text-slate-700">{row.date}</span>
                </div>
                <div className="bg-emerald-50 p-2 rounded-lg border border-emerald-100 flex flex-col">
                  <span className="text-[9px] font-bold text-emerald-600 uppercase">
                    {isAr ? 'القيمة' : 'Amount'}
                  </span>
                  <span className="text-[10.5px] font-black text-emerald-700 font-mono">
                    {row.amount.toLocaleString()}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <div className="flex-1 bg-blue-50/50 p-2 rounded-lg border border-blue-100 flex items-center justify-between">
                  <span className="text-[9px] font-bold text-blue-600 uppercase px-2">
                    {isAr ? 'نوع الايداع' : 'Type'}
                  </span>
                  <span
                    className={cn(
                      'text-[10px] font-black px-2',
                      row.isInsta ? 'text-blue-700' : 'text-orange-700',
                    )}
                  >
                    {row.isInsta ? (isAr ? 'انستا باي' : 'InstaPay') : isAr ? 'نقدي' : 'Cash'}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add / Edit modal — Studio max-w-lg */}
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
              className="relative w-full max-w-lg bg-white rounded-[12px] shadow-2xl overflow-hidden border border-gray-300 flex flex-col font-[Cairo]"
              dir={isAr ? 'rtl' : 'ltr'}
            >
              <div className="bg-[#FF6900] h-[46px] px-5 flex items-center justify-between shrink-0 border-b border-orange-600 rounded-t-[12px]">
                <div className="flex items-center gap-2.5 text-white">
                  <div className="w-6 h-6 bg-white/20 rounded-lg flex items-center justify-center shrink-0">
                    <Plus className="w-3.5 h-3.5 text-white" />
                  </div>
                  <h3 className="text-xs sm:text-sm font-black text-white">
                    {editingId
                      ? isAr
                        ? 'تعديل إذن إيداع'
                        : 'Edit Deposit'
                      : isAr
                        ? 'إضافة إذن إيداع بنكى'
                        : 'New Bank Deposit'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={resetForm}
                  className="w-7 h-7 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-all cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="p-5 sm:p-6 overflow-y-auto max-h-[85vh] space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-black text-slate-700 block uppercase tracking-tight">
                    {isAr ? 'البنك *' : 'Bank *'}
                  </label>
                  <SearchableSelect
                    label=""
                    placeholder={isAr ? 'اختر البنك...' : 'Select bank...'}
                    options={banks.map((b) => b.name)}
                    value={bankName}
                    onChange={setBankName}
                    isAr={isAr}
                    triggerClassName="h-[38px] rounded-[8px]"
                    containerClassName="space-y-0"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-black text-slate-700 block uppercase tracking-tight">
                      {isAr ? 'تاريخ الايداع *' : 'Deposit Date *'}
                    </label>
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full h-10 px-4 bg-slate-50 border border-gray-200 rounded-[8px] text-xs font-bold focus:border-orange-500 outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-black text-slate-700 block uppercase tracking-tight">
                      {isAr ? 'قيمة الايداع *' : 'Deposit Amount *'}
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="0.00"
                        className="w-full h-10 px-4 bg-slate-50 border border-gray-200 rounded-[8px] text-xs font-bold focus:border-orange-500 outline-none pr-12"
                      />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-black text-slate-400 uppercase">
                        {isAr ? 'ج.م' : 'EGP'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100 flex items-center justify-between">
                  <label className="text-[11px] font-black text-blue-800 flex items-center gap-2">
                    <Smartphone size={14} />
                    {isAr ? 'إيداع عبر انستا باي' : 'InstaPay Deposit'}
                  </label>
                  <input
                    type="checkbox"
                    checked={isInsta}
                    onChange={(e) => setIsInsta(e.target.checked)}
                    className="w-4 h-4 text-[#FF6900] rounded focus:ring-[#FF6900] cursor-pointer accent-[#FF6900]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-black text-slate-700 block uppercase tracking-tight">
                    {isAr ? 'ملاحظات' : 'Notes'}
                  </label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full h-24 p-4 bg-slate-50 border border-gray-200 rounded-[8px] text-xs font-bold focus:border-orange-500 outline-none resize-none"
                    placeholder={
                      isAr ? 'أدخل أي ملاحظات إضافية هنا...' : 'Enter any additional notes here...'
                    }
                  />
                </div>
              </div>

              <div className="px-5 sm:px-6 bg-[#f3f4f6] border-t border-gray-200 flex justify-end items-center gap-2.5 h-[46px] shrink-0">
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex items-center gap-1.5 px-4 h-[32px] border border-gray-300 text-slate-700 bg-white hover:bg-slate-50 rounded-[8px] text-xs font-bold transition-all active:scale-95 shadow-xs cursor-pointer"
                >
                  {isAr ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
                  <span>{isAr ? 'إلغاء ورجوع' : 'Cancel & Return'}</span>
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void onSave()}
                  className={cn(
                    'px-6 h-[32px] rounded-[8px] text-white bg-[#FF6900] font-black hover:bg-orange-600 transition-all shadow-xs active:scale-95 flex items-center gap-2 text-xs',
                    saving ? 'opacity-60 cursor-not-allowed pointer-events-none' : 'cursor-pointer',
                  )}
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? (isAr ? 'جاري الحفظ…' : 'Saving…') : isAr ? 'حفظ' : 'Save'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Details modal — Studio dark slate header */}
      <AnimatePresence>
        {detailsOpen && viewing && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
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
              className="relative w-full max-w-lg bg-white rounded-[16px] shadow-2xl overflow-hidden border border-gray-300 flex flex-col"
              dir={isAr ? 'rtl' : 'ltr'}
            >
              <div className="bg-[#1e293b] p-6 text-white flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center">
                    <Landmark size={20} className="text-white" />
                  </div>
                  <div>
                    <h3 className="text-base font-black uppercase tracking-wide">
                      {isAr ? 'تفاصيل إذن الإيداع' : 'Deposit Details'}
                    </h3>
                    <p className="text-[10px] text-slate-400 font-bold">#{viewing.documentNo}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailsOpen(false)}
                  className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-all cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-6 space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  <div className="p-4 bg-slate-50 rounded-xl border border-gray-100">
                    <span className="text-[10px] text-slate-400 font-bold uppercase block mb-1">
                      {isAr ? 'البنك' : 'Bank'}
                    </span>
                    <span className="text-sm font-black text-slate-800">{viewing.bankName}</span>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-xl border border-gray-100">
                    <span className="text-[10px] text-slate-400 font-bold uppercase block mb-1">
                      {isAr ? 'تاريخ العملية' : 'Date'}
                    </span>
                    <span className="text-sm font-black text-slate-800 font-mono">{viewing.date}</span>
                  </div>
                  <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-100">
                    <span className="text-[10px] text-emerald-400 font-bold uppercase block mb-1">
                      {isAr ? 'قيمة الايداع' : 'Amount'}
                    </span>
                    <span className="text-lg font-black text-emerald-700 font-mono">
                      {viewing.amount.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                    </span>
                  </div>
                  <div className="p-4 bg-orange-50 rounded-xl border border-orange-100">
                    <span className="text-[10px] text-orange-400 font-bold uppercase block mb-1">
                      {isAr ? 'نوع العملية' : 'Type'}
                    </span>
                    <span className="text-sm font-black text-orange-700">
                      {viewing.isInsta
                        ? isAr
                          ? 'انستا باي'
                          : 'InstaPay'
                        : isAr
                          ? 'إيداع نقدي'
                          : 'Cash Deposit'}
                    </span>
                  </div>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl border border-gray-100 min-h-[100px]">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block mb-2">
                    {isAr ? 'ملاحظات' : 'Notes'}
                  </span>
                  <p className="text-xs text-slate-600 leading-relaxed font-bold">
                    {viewing.notes || (isAr ? 'لا توجد ملاحظات' : 'No notes')}
                  </p>
                </div>
              </div>

              <div className="px-6 bg-[#f3f4f6] border-t border-gray-200 flex justify-end items-center h-[56px]">
                <button
                  type="button"
                  onClick={() => setDetailsOpen(false)}
                  className="px-6 h-[36px] bg-white border border-gray-300 text-slate-700 rounded-[8px] text-xs font-bold hover:bg-slate-50 transition-all active:scale-95"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ExportShareModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        title={isAr ? 'تصدير ايداعات البنوك' : 'Export Bank Deposits'}
        lang={lang}
      />

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] bg-slate-800 text-white px-6 py-3 rounded-xl shadow-xl font-bold text-sm animate-in fade-in slide-in-from-bottom-4">
          {toast}
        </div>
      )}
    </div>
  );
}
