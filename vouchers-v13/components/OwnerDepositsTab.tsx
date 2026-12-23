/**
 * Studio `rj` — ايداعات من مالك المنشأه (Owner Deposits)
 * Exact port from ma7aly-erp.ai.studio vouchers submenu.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { confirmDelete } from '@/components/ui/confirm-dialog';
import {
  PiggyBank,
  Plus,
  Search,
  X,
  Download,
  Printer,
  MoreVertical,
  Eye,
  Edit2,
  Trash2,
  Save,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { SearchableSelect } from './ui/SearchableSelect';
import { ExportShareModal } from './ExportShareModal';
import {
  loadCanvasCashVouchers,
  loadCashVoucherMeta,
  persistCanvasCashVoucher,
  removeCanvasCashVoucher,
  type CanvasCashVoucherRow,
} from '@/lib/canvas/cashVoucherPersistence';
import { whenCanvasAuthReady } from '@/lib/canvas/waitAuth';
import { eWalletsApi } from '@/lib/api/banking';

type Lang = 'ar' | 'en';

type DepositType = 'vault' | 'bank';

type OwnerDeposit = {
  id: string;
  apiId?: string;
  documentNo: string;
  ownerName: string;
  date: string;
  amount: number;
  depositedTo: string;
  depositType: DepositType;
  bankName?: string;
  treasuryId?: string;
  bankAccountId?: string;
  isWalletTransfer?: boolean;
  selectedWallet?: string;
  isInstaTransfer?: boolean;
  selectedInsta?: string;
  notes?: string;
  source: DepositType;
};

type WalletOption = {
  id: string;
  name: string;
  number: string;
  employee: string;
};

function ownerDepositFromCanvas(c: CanvasCashVoucherRow): OwnerDeposit {
  const depositType = (c.depositType || c.source || 'vault') as DepositType;
  return {
    id: c.id,
    apiId: c.apiId,
    documentNo: c.documentNo,
    ownerName: c.ownerName,
    date: c.date,
    amount: c.amount,
    depositedTo: c.depositedTo || '',
    depositType,
    bankName: c.bankName,
    treasuryId: c.treasuryId,
    bankAccountId: c.bankAccountId,
    isWalletTransfer: c.isWalletTransfer,
    selectedWallet: c.selectedWallet,
    isInstaTransfer: c.isInstaTransfer,
    selectedInsta: c.selectedInsta,
    notes: c.notes,
    source: depositType,
  };
}

/** Studio Li — searchable wallet table dropdown */
function WalletSelect({
  value,
  onChange,
  isAr,
  placeholder,
  options,
}: {
  value: string;
  onChange: (name: string) => void;
  isAr: boolean;
  placeholder?: string;
  options: WalletOption[];
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  useEffect(() => {
    if (open && listRef.current) {
      setTimeout(() => listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50);
    }
  }, [open]);

  const selected = options.find(
    (w) => w.number === value || w.name === value || w.id === value,
  );
  const label = selected
    ? `${selected.name} (${selected.number})`
    : value || placeholder || (isAr ? 'اختر المحفظة' : 'Select Wallet');

  return (
    <div ref={rootRef} className="relative w-full">
      <div
        onClick={() => setOpen(!open)}
        className={cn(
          'w-full h-10 border border-gray-300 rounded-[5px] px-3 bg-slate-50 flex items-center justify-between cursor-pointer hover:border-[#FF6900] focus:border-[#FF6900] transition-colors shadow-2xs',
          open && 'border-[#FF6900] ring-1 ring-[#FF6900]/20 bg-white',
        )}
      >
        <span
          className={cn(
            'text-xs font-bold truncate',
            !selected && !value && 'text-slate-400 font-normal',
          )}
        >
          {label}
        </span>
        <ChevronDown
          className={cn(
            'w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200',
            open && 'rotate-180 text-[#FF6900]',
          )}
        />
      </div>
      <AnimatePresence>
        {open && (
          <motion.div
            ref={listRef}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="absolute z-[300] top-full right-0 left-0 mt-1 bg-white border border-gray-300 rounded-[8px] shadow-2xl overflow-y-auto max-h-[220px] min-w-[280px] sm:min-w-[340px]"
          >
            <table
              className="w-full text-xs text-center font-bold border-collapse"
              dir={isAr ? 'rtl' : 'ltr'}
            >
              <thead className="bg-[#FF6900] text-white sticky top-0 z-10">
                <tr>
                  <th className="p-2 border-b border-orange-600 font-black text-center">
                    {isAr ? 'اسم المحفظة' : 'Wallet Name'}
                  </th>
                  <th className="p-2 border-b border-orange-600 font-black text-center">
                    {isAr ? 'رقم المحفظة' : 'Wallet Number'}
                  </th>
                  <th className="p-2 border-b border-orange-600 font-black text-center">
                    {isAr ? 'الموظف' : 'Employee'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {options.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="p-3 text-slate-400 font-bold">
                      {isAr ? 'لا توجد محافظ في النظام' : 'No wallets in system'}
                    </td>
                  </tr>
                ) : null}
                {options.map((w) => {
                  const active = value === w.number || value === w.name || value === w.id;
                  return (
                    <tr
                      key={w.id}
                      onClick={() => {
                        onChange(w.name);
                        setOpen(false);
                      }}
                      className={cn(
                        'border-b border-gray-100 hover:bg-orange-50 cursor-pointer transition-colors text-xs',
                        active
                          ? 'bg-orange-100/70 text-[#FF6900] font-black'
                          : 'text-slate-700 font-bold',
                      )}
                    >
                      <td className="p-2 border-e border-gray-100">{w.name}</td>
                      <td className="p-2 border-e border-gray-100 font-mono text-slate-800" dir="ltr">
                        {w.number}
                      </td>
                      <td className="p-2 text-slate-600">{w.employee}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function RowActionsMenu({
  item,
  isAr,
  onView,
  onEdit,
  onDelete,
}: {
  item: OwnerDeposit;
  isAr: boolean;
  onView: (row: OwnerDeposit) => void;
  onEdit: (row: OwnerDeposit) => void;
  onDelete: (row: OwnerDeposit) => void;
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
                onDelete(item);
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

export function OwnerDepositsTab({ lang }: { lang: Lang }) {
  const isAr = lang === 'ar';

  const [owners, setOwners] = useState<{ id: string; name: string }[]>([]);
  const [banks, setBanks] = useState<{ id: string; name: string }[]>([]);
  const [treasuries, setTreasuries] = useState<{ id: string; name: string }[]>([]);
  const [walletOptions, setWalletOptions] = useState<WalletOption[]>([]);
  const [saving, setSaving] = useState(false);
  const [treasuryId, setTreasuryId] = useState('');
  const [bankAccountId, setBankAccountId] = useState('');

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [viewing, setViewing] = useState<OwnerDeposit | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [advOpen, setAdvOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const [fDoc, setFDoc] = useState('');
  const [fOwner, setFOwner] = useState('');
  const [fDate, setFDate] = useState('');
  const [fAmount, setFAmount] = useState('');
  const [fDest, setFDest] = useState('');

  const [ownerName, setOwnerName] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [depositType, setDepositType] = useState<DepositType>('vault');
  const [amount, setAmount] = useState('');
  const [isWalletTransfer, setIsWalletTransfer] = useState(false);
  const [selectedWallet, setSelectedWallet] = useState('');
  const [bankName, setBankName] = useState('');
  const [isInstaTransfer, setIsInstaTransfer] = useState(false);
  const [selectedInsta, setSelectedInsta] = useState('');
  const [notes, setNotes] = useState('');

  const [rows, setRows] = useState<OwnerDeposit[]>([]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const [list, meta, wallets] = await Promise.all([
          loadCanvasCashVouchers('owner_deposit'),
          loadCashVoucherMeta().catch(() => null),
          eWalletsApi.list().catch(() => [] as any[]),
        ]);
        if (cancelled) return;
        setRows(list.map(ownerDepositFromCanvas));
        if (meta) {
          setOwners((meta.owners || []).map((name, i) => ({ id: 'o-' + i, name })));
          const treas = (meta.treasuries || []).map((t) => ({
            id: t.id,
            name: t.name_ar || t.code,
          }));
          setTreasuries(treas);
          if (treas[0]?.id) setTreasuryId((prev) => prev || treas[0].id);
          setBanks(
            (meta.bank_accounts || []).map((b) => ({
              id: b.id,
              name: b.bank_name ? b.bank_name + ' — ' + b.name_ar : b.name_ar,
            })),
          );
        }
        setWalletOptions(
          (Array.isArray(wallets) ? wallets : []).map((w: any) => ({
            id: String(w.id),
            name: String(w.name_ar || w.code || w.id),
            number: String(w.wallet_number || ''),
            employee: String(w.provider_name || ''),
          })),
        );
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
    setFOwner('');
    setFDate('');
    setFAmount('');
    setFDest('');
  };

  const resetForm = () => {
    setEditingId(null);
    setOwnerName('');
    setDate(new Date().toISOString().split('T')[0]);
    setDepositType('vault');
    setTreasuryId(treasuries[0]?.id || '');
    setBankAccountId('');
    setBankName('');
    setAmount('');
    setIsWalletTransfer(false);
    setSelectedWallet('');
    setIsInstaTransfer(false);
    setSelectedInsta('');
    setNotes('');
    setModalOpen(false);
  };

  const filtered = useMemo(
    () =>
      rows.filter((row) => {
        const quick =
          row.ownerName.toLowerCase().includes(search.toLowerCase()) ||
          row.documentNo.toLowerCase().includes(search.toLowerCase());
        if (!advOpen) return quick;
        const docOk = row.documentNo.toLowerCase().includes(fDoc.toLowerCase());
        const ownerOk = !fOwner || row.ownerName === fOwner;
        const dateOk = row.date.includes(fDate);
        const amountOk = row.amount.toString().includes(fAmount);
        const destOk = !fDest || row.depositedTo === fDest;
        return quick && docOk && ownerOk && dateOk && amountOk && destOk;
      }),
    [rows, search, advOpen, fDoc, fOwner, fDate, fAmount, fDest],
  );

  const totalDeposits = useMemo(
    () => rows.reduce((sum, row) => sum + (row.amount || 0), 0),
    [rows],
  );

  const openAdd = () => {
    resetForm();
    if (owners[0]?.name) setOwnerName(owners[0].name);
    if (treasuries[0]?.id) setTreasuryId(treasuries[0].id);
    setModalOpen(true);
  };

  const openEdit = (row: OwnerDeposit) => {
    setEditingId(row.id);
    setOwnerName(row.ownerName);
    setDate(row.date || new Date().toISOString().split('T')[0]);
    setDepositType(row.depositType || row.source || 'vault');
    setTreasuryId(
      row.treasuryId ||
        treasuries.find((t) => t.name === row.depositedTo)?.id ||
        treasuries[0]?.id ||
        '',
    );
    setBankAccountId(
      row.bankAccountId || banks.find((b) => b.name === row.bankName || b.name === row.depositedTo)?.id || '',
    );
    setBankName(row.bankName || '');
    setAmount(String(row.amount));
    setIsWalletTransfer(!!row.isWalletTransfer);
    setSelectedWallet(row.selectedWallet || '');
    setIsInstaTransfer(!!row.isInstaTransfer);
    setSelectedInsta(row.selectedInsta || '');
    setNotes(row.notes || '');
    setModalOpen(true);
  };

  const openView = (row: OwnerDeposit) => {
    setViewing(row);
    setDetailsOpen(true);
  };

  const onDelete = async (row: OwnerDeposit) => {
    if (
      !await confirmDelete(isAr ? 'هل أنت متأكد من الحذف؟' : 'Are you sure you want to delete?')
    ) {
      return;
    }
    try {
      const canvasRow: CanvasCashVoucherRow = {
        id: row.id,
        apiId: row.apiId,
        documentNo: row.documentNo,
        ownerName: row.ownerName,
        date: row.date,
        amount: row.amount,
        depositedTo: row.depositedTo,
        depositType: row.depositType,
        bankName: row.bankName,
        isWalletTransfer: row.isWalletTransfer,
        selectedWallet: row.selectedWallet,
        isInstaTransfer: row.isInstaTransfer,
        selectedInsta: row.selectedInsta,
        notes: row.notes,
        source: row.source,
      };
      await removeCanvasCashVoucher('owner_deposit', canvasRow);
      setRows((prev) => prev.filter((r) => r.id !== row.id));
      notify(isAr ? 'تم الحذف بنجاح' : 'Deleted successfully');
    } catch (err: unknown) {
      console.error(err);
      const message = err instanceof Error ? err.message : '';
      alert(message || (isAr ? 'فشل الحذف' : 'Delete failed'));
    }
  };

  const onSave = async () => {
    if (saving) return;
    if (!ownerName || !amount) {
      alert(isAr ? 'يرجى إكمال البيانات الأساسية' : 'Please complete basic info');
      return;
    }
    if (depositType === 'vault' && !treasuryId) {
      alert(isAr ? 'اختر خزنة من النظام' : 'Select a system treasury');
      return;
    }
    if (depositType === 'bank' && !bankAccountId) {
      alert(isAr ? 'اختر حساب بنكي من النظام' : 'Select a system bank account');
      return;
    }
    const existing = editingId ? rows.find((r) => r.id === editingId) : undefined;
    const selectedTreasury = treasuries.find((t) => t.id === treasuryId);
    const selectedBank = banks.find((b) => b.id === bankAccountId);
    const resolvedDest =
      depositType === 'vault'
        ? selectedTreasury?.name || ''
        : selectedBank?.name || bankName || '';
    const canvasRow: CanvasCashVoucherRow = {
      id: existing?.id || `tmp-${Date.now()}`,
      apiId: existing?.apiId,
      documentNo: existing?.documentNo || '',
      ownerName,
      date,
      amount: Number(amount),
      depositedTo: resolvedDest,
      depositType,
      bankName: depositType === 'bank' ? selectedBank?.name || bankName : undefined,
      treasuryId: depositType === 'vault' ? treasuryId || undefined : undefined,
      bankAccountId: depositType === 'bank' ? bankAccountId || undefined : undefined,
      isWalletTransfer,
      selectedWallet,
      isInstaTransfer,
      selectedInsta,
      notes,
      source: depositType,
    };
    setSaving(true);
    try {
      const saved = await persistCanvasCashVoucher('owner_deposit', canvasRow, {
        isNew: !existing?.apiId,
      });
      const next = ownerDepositFromCanvas(saved);
      if (existing) {
        setRows((prev) => prev.map((r) => (r.id === existing.id ? next : r)));
        notify(isAr ? 'تم تحديث إذن الإيداع بنجاح' : 'Deposit updated successfully');
      } else {
        setRows((prev) => [next, ...prev.filter((r) => r.id !== next.id && r.apiId !== next.apiId)]);
        notify(isAr ? 'تم حفظ إذن الإيداع بنجاح' : 'Deposit saved successfully');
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

  const exportRows = filtered.map((r) => ({
    documentNo: r.documentNo,
    ownerName: r.ownerName,
    date: r.date,
    amount: r.amount,
    depositedTo: r.depositedTo,
    notes: r.notes || '',
  }));

  return (
    <div className={cn('space-y-6', isAr ? 'rtl font-[Cairo]' : 'ltr')}>
      {/* Header — Studio exact */}
      <div className="bg-white shadow-sm border border-gray-300 rounded-[12px] h-[76px] pt-[9px] pb-[9px] px-[10px] my-0 -mx-[8px]">
        <div className="flex items-center justify-between h-full gap-4">
          <div className="space-y-0.5 overflow-hidden">
            <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate">
              <PiggyBank className="w-5 h-5 text-orange-500 shrink-0" />
              <span className="truncate">{isAr ? 'ايداعات من مالك المنشأه' : 'Owner Deposits'}</span>
            </h2>
            <p className="text-[10px] sm:text-xs text-slate-500 truncate">
              {isAr
                ? 'إدارة ايداعات المالك في الخزائن والحسابات البنكية'
                : 'Manage owner deposits to vaults and bank accounts'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden md:flex flex-col items-end px-4 border-r border-gray-200">
              <span className="text-[10px] text-slate-400 font-bold uppercase">
                {isAr ? 'إجمالي الايداعات' : 'Total Deposits'}
              </span>
              <span className="text-sm font-black text-emerald-600 font-mono">
                {totalDeposits.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
              </span>
            </div>
            <button
              type="button"
              onClick={openAdd}
              className="px-3 w-[70px] sm:w-auto sm:min-w-[190px] bg-[#FF6900] hover:bg-[#e65c00] text-white font-extrabold rounded-[8px] shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer text-xs uppercase tracking-wider h-[36px]"
            >
              <Plus size={15} />
              <span className="text-[11px] whitespace-nowrap font-black hidden sm:inline-block">
                {isAr ? 'اذن ايداع جديد' : 'New Deposit'}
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
          <Search size={18} />
        </button>
      </div>

      {/* Count + Advanced / Print / Export — Studio exact (no desktop quick-search bar) */}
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
          <div className="hidden sm:flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="h-9 px-3 bg-white border border-gray-300 text-slate-600 rounded-[8px] text-[11px] font-black hover:bg-slate-50 transition-all flex items-center gap-2"
            >
              <Printer size={14} />
              <span>{isAr ? 'طباعة' : 'Print'}</span>
            </button>
            <button
              type="button"
              onClick={() => setExportOpen(true)}
              className="h-9 px-3 bg-white border border-gray-300 text-slate-600 rounded-[8px] text-[11px] font-black hover:bg-slate-50 transition-all flex items-center gap-2"
            >
              <Download size={14} />
              <span>{isAr ? 'تصدير' : 'Export'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Table + mobile cards */}
      <div className="bg-white border border-gray-200 rounded-[12px] overflow-hidden shadow-sm">
        <div className="hidden sm:block overflow-x-auto overflow-y-auto max-h-[calc(100vh-320px)]">
          <table className="w-full text-xs text-right rtl:text-right">
            <thead className="sticky top-0 bg-slate-50 text-slate-600 font-bold border-b border-gray-200 z-10">
              <tr className="h-10">
                <th className="px-4 text-right">{isAr ? 'رقم اذن' : 'Doc No'}</th>
                <th className="px-4 text-right">{isAr ? 'اسم حساب المالك' : 'Owner Name'}</th>
                <th className="px-4 text-right">{isAr ? 'تاريخ الايداع' : 'Date'}</th>
                <th className="px-4 text-right">{isAr ? 'قيمه الايداع' : 'Value'}</th>
                <th className="px-4 text-right">{isAr ? 'تم الايداع في' : 'Destination'}</th>
                <th className="px-4 text-right">{isAr ? 'اجمالى الايداعات' : 'Total'}</th>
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
                      <select
                        value={fOwner}
                        onChange={(e) => setFOwner(e.target.value)}
                        className="w-full h-[34px] text-[11px] font-bold bg-transparent border border-transparent rounded-[3px] focus:bg-white focus:border-[#FF6900] outline-none transition-all cursor-pointer"
                      >
                        <option value="">{isAr ? 'كل الملاك' : 'All owners'}</option>
                        {owners.map((o) => (
                          <option key={o.id} value={o.name}>
                            {o.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-1 py-[1.5px]">
                      <input
                        type="date"
                        value={fDate}
                        onChange={(e) => setFDate(e.target.value)}
                        className="w-full h-[34px] p-[1.5px] text-[11px] font-bold bg-transparent border border-transparent rounded-[3px] focus:bg-white focus:border-[#FF6900] outline-none transition-all"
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
                      <select
                        value={fDest}
                        onChange={(e) => setFDest(e.target.value)}
                        className="w-full h-[34px] text-[11px] font-bold bg-transparent border border-transparent rounded-[3px] focus:bg-white focus:border-[#FF6900] outline-none transition-all cursor-pointer"
                      >
                        <option value="">{isAr ? 'كل الوجهات' : 'All destinations'}</option>
                        {treasuries.map((t) => (
                          <option key={`t-${t.id}`} value={t.name}>
                            {t.name}
                          </option>
                        ))}
                        {banks.map((b) => (
                          <option key={`b-${b.id}`} value={b.name}>
                            {b.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-1 py-[1.5px]" />
                    <td className="px-1 py-[1.5px]" />
                  </motion.tr>
                )}
              </AnimatePresence>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((row) => (
                <tr key={row.id} className="h-10 hover:bg-slate-50/80 transition-colors group">
                  <td className="px-4 font-bold text-slate-700">{row.documentNo}</td>
                  <td className="px-4 font-black text-slate-900">{row.ownerName}</td>
                  <td className="px-4 text-slate-600">{row.date}</td>
                  <td className="px-4 font-black text-emerald-600">{row.amount.toLocaleString()}</td>
                  <td className="px-4 text-slate-600 truncate max-w-[150px]">{row.depositedTo}</td>
                  <td className="px-4 font-black text-emerald-700">{row.amount.toLocaleString()}</td>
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
                  <h3 className="text-xs font-black text-slate-900">{row.ownerName}</h3>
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
                <div className="flex-1 bg-blue-50/50 p-2 rounded-lg border border-blue-100 flex flex-col">
                  <span className="text-[9px] font-bold text-blue-600 uppercase">
                    {isAr ? 'تم الايداع في' : 'Destination'}
                  </span>
                  <span className="text-[10px] font-black text-blue-800 truncate">
                    {row.depositedTo}
                  </span>
                </div>
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="py-12 text-center space-y-2">
              <Search className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs font-bold text-slate-400">
                {isAr ? 'لا توجد نتائج مطابقة للبحث' : 'No matching results'}
              </p>
            </div>
          )}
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
              className="relative w-full max-w-2xl bg-white rounded-[12px] shadow-2xl overflow-hidden border border-gray-300 flex flex-col font-[Cairo]"
              dir={isAr ? 'rtl' : 'ltr'}
            >
              <div className="h-[46px] border-b border-orange-600 flex items-center justify-between bg-[#FF6900] text-white rounded-t-[12px] px-5 shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-6 h-6 bg-white/20 rounded-lg flex items-center justify-center shrink-0">
                    <Plus className="w-3.5 h-3.5 text-white" />
                  </div>
                  <h3 className="text-xs sm:text-sm font-black text-white">
                    {editingId
                      ? isAr
                        ? 'تعديل إذن إيداع'
                        : 'Edit Deposit'
                      : isAr
                        ? 'إذن إيداع جديد'
                        : 'New Deposit'}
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

              <div className="p-5 sm:p-6 overflow-y-auto overflow-x-hidden space-y-4 max-h-[72vh]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-4">
                  <div className="space-y-1">
                    <SearchableSelect
                      label={isAr ? 'المالك' : 'Owner'}
                      placeholder={isAr ? 'اختر المالك...' : 'Select Owner...'}
                      options={owners.map((o) => o.name)}
                      value={ownerName}
                      onChange={setOwnerName}
                      isAr={isAr}
                      triggerClassName="rounded-[5px] h-10 shadow-2xs"
                      containerClassName="space-y-1"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-black text-slate-800 px-0.5">
                      {isAr ? 'التاريخ' : 'Date'}
                    </label>
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full h-10 border border-gray-300 rounded-[5px] px-3 text-xs font-bold focus:border-orange-500 outline-none bg-slate-50 focus:bg-white transition-all shadow-2xs cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-black text-slate-800 px-0.5">
                      {isAr ? 'إيداع إلى :' : 'Deposit To:'}
                    </label>
                    <select
                      value={
                        depositType === 'vault'
                          ? `vault:${treasuryId || ''}`
                          : `bank:${bankAccountId || ''}`
                      }
                      onChange={(e) => {
                        const raw = e.target.value;
                        if (raw.startsWith('vault:')) {
                          setDepositType('vault');
                          setTreasuryId(raw.slice(6));
                          setBankAccountId('');
                          setBankName('');
                          setIsInstaTransfer(false);
                          setSelectedInsta('');
                        } else if (raw.startsWith('bank:')) {
                          const id = raw.slice(5);
                          setDepositType('bank');
                          setBankAccountId(id);
                          setBankName(banks.find((b) => b.id === id)?.name || '');
                          setIsWalletTransfer(false);
                          setSelectedWallet('');
                        }
                      }}
                      className="w-full h-10 border border-gray-300 rounded-[5px] px-3 text-xs font-bold focus:border-orange-500 outline-none bg-slate-50 focus:bg-white transition-all shadow-2xs cursor-pointer"
                    >
                      <optgroup label={isAr ? 'خزائن النظام' : 'System treasuries'}>
                        {treasuries.length === 0 ? (
                          <option value="vault:" disabled>
                            {isAr ? 'لا توجد خزائن' : 'No treasuries'}
                          </option>
                        ) : (
                          treasuries.map((t) => (
                            <option key={t.id} value={`vault:${t.id}`}>
                              {t.name}
                            </option>
                          ))
                        )}
                      </optgroup>
                      <optgroup label={isAr ? 'حسابات بنكية' : 'Bank accounts'}>
                        {banks.length === 0 ? (
                          <option value="bank:" disabled>
                            {isAr ? 'لا توجد حسابات' : 'No bank accounts'}
                          </option>
                        ) : (
                          banks.map((b) => (
                            <option key={b.id} value={`bank:${b.id}`}>
                              {b.name}
                            </option>
                          ))
                        )}
                      </optgroup>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-black text-slate-800 px-0.5">
                        {isAr ? 'قيمه الايداع' : 'Deposit Value'}
                      </label>
                      {depositType === 'vault' && (
                        <label className="flex items-center gap-1.5 cursor-pointer text-[10px] font-bold text-slate-600 hover:text-orange-500 select-none">
                          <input
                            type="checkbox"
                            checked={isWalletTransfer}
                            onChange={(e) => setIsWalletTransfer(e.target.checked)}
                            className="accent-[#FF6900] w-3.5 h-3.5 rounded-[3px] cursor-pointer"
                          />
                          <span>
                            {isAr ? 'تحويل من محفظه - انستا' : 'Transfer from Wallet/Insta'}
                          </span>
                        </label>
                      )}
                      {depositType === 'bank' && (
                        <label className="flex items-center gap-1.5 cursor-pointer text-[10px] font-bold text-slate-600 hover:text-orange-500 select-none">
                          <input
                            type="checkbox"
                            checked={isInstaTransfer}
                            onChange={(e) => setIsInstaTransfer(e.target.checked)}
                            className="accent-[#FF6900] w-3.5 h-3.5 rounded-[3px] cursor-pointer"
                          />
                          <span>{isAr ? 'تحويل انستا' : 'InstaPay Transfer'}</span>
                        </label>
                      )}
                    </div>
                    <input
                      type="number"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full h-10 border border-gray-300 rounded-[5px] px-3 text-xs font-bold focus:border-orange-500 outline-none bg-slate-50 focus:bg-white transition-all shadow-2xs"
                      placeholder="0.00"
                    />
                  </div>

                  {depositType === 'bank' && isInstaTransfer && (
                    <div className="space-y-1">
                      <label className="block text-xs font-black text-slate-800 px-0.5">
                        {isAr ? 'حساب انستا' : 'Insta Account'}
                      </label>
                      <select
                        value={selectedInsta}
                        onChange={(e) => setSelectedInsta(e.target.value)}
                        className="w-full h-10 border border-gray-300 rounded-[5px] px-3 text-xs font-bold focus:border-orange-500 outline-none bg-slate-50 focus:bg-white transition-all shadow-2xs cursor-pointer"
                      >
                        <option value="">
                          {isAr ? 'اختر حساب انستا...' : 'Select Insta Account...'}
                        </option>
                        {walletOptions.map((a) => (
                          <option key={a.id} value={a.name}>
                            {a.name}
                            {a.number ? (' (' + a.number + ')') : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {depositType === 'vault' && isWalletTransfer && (
                    <div className="space-y-1 sm:col-span-2">
                      <label className="block text-xs font-black text-slate-800 px-0.5">
                        {isAr ? 'المحفظة أو الانستا' : 'Wallet or Insta'}
                      </label>
                      <WalletSelect
                        value={selectedWallet}
                        onChange={setSelectedWallet}
                        isAr={isAr}
                        options={walletOptions}
                        placeholder={isAr ? 'اختر المحفظة' : 'Select Wallet'}
                      />
                    </div>
                  )}

                  <div className="space-y-1 sm:col-span-2">
                    <label className="block text-xs font-black text-slate-800 px-0.5">
                      {isAr ? 'ملاحظات' : 'Notes'}
                    </label>
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full h-20 border border-gray-300 rounded-[5px] p-3 text-xs font-bold focus:border-orange-500 outline-none bg-slate-50 focus:bg-white transition-all shadow-2xs resize-none"
                    />
                  </div>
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

      {/* Details modal */}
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
              className="relative w-full max-w-2xl bg-white rounded-[12px] shadow-2xl overflow-hidden border border-gray-300 flex flex-col font-[Cairo]"
              dir={isAr ? 'rtl' : 'ltr'}
            >
              <div className="h-[46px] border-b border-orange-600 flex items-center justify-between bg-[#FF6900] text-white rounded-t-[12px] px-5 shrink-0">
                <div className="flex items-center gap-2.5">
                  <Eye className="w-4 h-4" />
                  <h3 className="text-xs sm:text-sm font-black text-white">
                    {isAr ? 'عرض تفاصيل إذن الإيداع' : 'Deposit Details'}
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="p-1.5 hover:bg-white/20 rounded-lg text-white transition-all"
                  >
                    <Printer size={15} />
                  </button>
                  <button
                    type="button"
                    className="p-1.5 hover:bg-white/20 rounded-lg text-white transition-all"
                  >
                    <Download size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetailsOpen(false)}
                    className="w-7 h-7 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-all cursor-pointer"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-6 overflow-y-auto max-h-[72vh]">
                <div className="grid grid-cols-2 gap-6">
                  <div className="p-4 bg-slate-50 rounded-xl border border-gray-100">
                    <span className="text-[10px] text-slate-400 font-bold uppercase block mb-1">
                      {isAr ? 'اسم المالك' : 'Owner'}
                    </span>
                    <span className="text-sm font-black text-slate-800">{viewing.ownerName}</span>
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
                      {isAr ? 'تم الايداع في' : 'Destination'}
                    </span>
                    <span className="text-sm font-black text-orange-700">{viewing.depositedTo}</span>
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

              <div className="px-5 sm:px-6 bg-[#f3f4f6] border-t border-gray-200 flex justify-end items-center h-[46px] shrink-0">
                <button
                  type="button"
                  onClick={() => setDetailsOpen(false)}
                  className="px-5 h-[32px] bg-white border border-gray-300 text-slate-700 rounded-[8px] text-xs font-bold hover:bg-slate-50 transition-all active:scale-95 shadow-xs cursor-pointer"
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
        title={isAr ? 'تصدير ايداعات المالك' : 'Export Owner Deposits'}
        data={exportRows}
        lang={lang}
        defaultCategory="owner"
      />

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] bg-slate-800 text-white px-6 py-3 rounded-xl shadow-xl font-bold text-sm animate-in fade-in slide-in-from-bottom-4">
          {toast}
        </div>
      )}
    </div>
  );
}
