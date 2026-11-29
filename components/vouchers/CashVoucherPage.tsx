import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Download,
  Edit3,
  Eye,
  Filter,
  Landmark,
  PiggyBank,
  Plus,
  Printer,
  Save,
  Search,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { cn } from '@/lib/utils';
import {
  cashVouchersApi,
  type CashVoucherDto,
  type CashVoucherKind,
  type CashVoucherMeta,
  type CashVoucherPayload,
} from '@/lib/api/cashVouchers';
import {
  CheckLabel,
  ExportModal,
  Field,
  FooterCancel,
  FooterSave,
  ModalShell,
  PageHeaderCard,
  PrimaryButton,
  RowActionsMenu,
  SearchableSelect,
  Toast,
  ToolbarButton,
  downloadCsv,
  escapeHtml,
  fmtNum,
  inputCls,
  printHtml,
  todayIso,
  useToast,
} from './VoucherUi';

type Column = {
  key: string;
  ar: string;
  en: string;
  value: (v: CashVoucherDto) => string;
  render?: (v: CashVoucherDto, a: boolean) => React.ReactNode;
  filter?: 'text' | 'date' | 'none';
  cellClass?: string;
};

type KindConfig = {
  icon: React.ReactNode;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  totalAr: string;
  totalEn: string;
  newAr: string;
  newEn: string;
  editAr: string;
  editEn: string;
  detailsAr: string;
  detailsEn: string;
  exportAr: string;
  exportEn: string;
  amountDetailAr: string;
  amountDetailEn: string;
  placeAr: string;
  placeEn: string;
  columns: Column[];
};

const PLACE_COL = (ar: string, en: string): Column => ({
  key: 'place',
  ar,
  en,
  value: (v) => v.location_label,
  filter: 'text',
  cellClass: 'text-slate-600 truncate max-w-[150px]',
});

const CONFIG: Record<CashVoucherKind, KindConfig> = {
  owner_withdrawal: {
    icon: <Wallet className="w-5 h-5 text-orange-500" />,
    titleAr: 'مسحوبات مالك المنشأه',
    titleEn: 'Owner Withdrawals',
    descAr: 'إدارة مسحوبات المالك من الخزائن والحسابات البنكية',
    descEn: 'Manage owner withdrawals from vaults and bank accounts',
    totalAr: 'إجمالي المسحوبات',
    totalEn: 'Total Withdrawals',
    newAr: 'اذن سحب جديد',
    newEn: 'New Withdrawal',
    editAr: 'تعديل إذن سحب',
    editEn: 'Edit Withdrawal',
    detailsAr: 'عرض تفاصيل إذن السحب',
    detailsEn: 'Withdrawal Details',
    exportAr: 'تصدير مسحوبات المالك',
    exportEn: 'Export Owner Withdrawals',
    amountDetailAr: 'قيمة السحب',
    amountDetailEn: 'Amount',
    placeAr: 'تم السحب من',
    placeEn: 'Source',
    columns: [
      { key: 'code', ar: 'رقم اذن', en: 'Doc No', value: (v) => v.code, filter: 'text', cellClass: 'font-bold text-slate-700' },
      { key: 'owner', ar: 'اسم حساب المالك', en: 'Owner Name', value: (v) => v.party_name, filter: 'text', cellClass: 'font-black text-slate-900' },
      { key: 'date', ar: 'تاريخ السحب', en: 'Date', value: (v) => v.voucher_date, filter: 'date', cellClass: 'text-slate-600' },
      { key: 'amount', ar: 'قيمه السحب', en: 'Value', value: (v) => String(Number(v.amount)), filter: 'text', cellClass: 'font-black text-emerald-600' },
      PLACE_COL('تم السحب من', 'Source'),
      { key: 'total', ar: 'اجمالى المسحوبات', en: 'Total', value: (v) => String(Number(v.amount)), filter: 'none', cellClass: 'font-black text-emerald-700' },
    ],
  },
  owner_deposit: {
    icon: <PiggyBank className="w-5 h-5 text-orange-500" />,
    titleAr: 'ايداعات من مالك المنشأه',
    titleEn: 'Owner Deposits',
    descAr: 'إدارة ايداعات المالك في الخزائن والحسابات البنكية',
    descEn: 'Manage owner deposits to vaults and bank accounts',
    totalAr: 'إجمالي الايداعات',
    totalEn: 'Total Deposits',
    newAr: 'اذن ايداع جديد',
    newEn: 'New Deposit',
    editAr: 'تعديل إذن إيداع',
    editEn: 'Edit Deposit',
    detailsAr: 'عرض تفاصيل إذن الإيداع',
    detailsEn: 'Deposit Details',
    exportAr: 'تصدير ايداعات المالك',
    exportEn: 'Export Owner Deposits',
    amountDetailAr: 'قيمة الايداع',
    amountDetailEn: 'Amount',
    placeAr: 'تم الايداع في',
    placeEn: 'Destination',
    columns: [
      { key: 'code', ar: 'رقم اذن', en: 'Doc No', value: (v) => v.code, filter: 'text', cellClass: 'font-bold text-slate-700' },
      { key: 'owner', ar: 'اسم حساب المالك', en: 'Owner Name', value: (v) => v.party_name, filter: 'text', cellClass: 'font-black text-slate-900' },
      { key: 'date', ar: 'تاريخ الايداع', en: 'Date', value: (v) => v.voucher_date, filter: 'date', cellClass: 'text-slate-600' },
      { key: 'amount', ar: 'قيمه الايداع', en: 'Value', value: (v) => String(Number(v.amount)), filter: 'text', cellClass: 'font-black text-emerald-600' },
      PLACE_COL('تم الايداع في', 'Destination'),
      { key: 'total', ar: 'اجمالى الايداعات', en: 'Total', value: (v) => String(Number(v.amount)), filter: 'none', cellClass: 'font-black text-emerald-700' },
    ],
  },
  bank_deposit: {
    icon: <Landmark className="w-5 h-5 text-orange-500" />,
    titleAr: 'ايداع بنكى',
    titleEn: 'Bank Deposit',
    descAr: 'إيداع أموال من خزينة المستخدم إلى الحسابات البنكية',
    descEn: 'Deposit funds from user vault to bank accounts',
    totalAr: 'إجمالي الايداعات',
    totalEn: 'Total Deposits',
    newAr: 'إضافة إذن إيداع بنكى',
    newEn: 'Add Bank Deposit',
    editAr: 'تعديل إذن إيداع',
    editEn: 'Edit Deposit',
    detailsAr: 'تفاصيل إذن الإيداع',
    detailsEn: 'Deposit Details',
    exportAr: 'تصدير ايداعات البنوك',
    exportEn: 'Export Bank Deposits',
    amountDetailAr: 'قيمة الايداع',
    amountDetailEn: 'Amount',
    placeAr: 'البنك',
    placeEn: 'Bank',
    columns: [
      { key: 'code', ar: 'رقم اذن', en: 'Doc No', value: (v) => v.code, filter: 'text', cellClass: 'font-bold text-slate-700' },
      { key: 'date', ar: 'تاريخ الايداع', en: 'Date', value: (v) => v.voucher_date, filter: 'date', cellClass: 'text-slate-600 font-mono' },
      { key: 'bank', ar: 'البنك', en: 'Bank', value: (v) => v.location_label, filter: 'text', cellClass: 'font-black text-slate-900' },
      { key: 'amount', ar: 'قيمه الايداع', en: 'Amount', value: (v) => String(Number(v.amount)), filter: 'text', cellClass: 'font-black text-emerald-600 font-mono' },
      {
        key: 'type',
        ar: 'نوع الايداع',
        en: 'Type',
        value: (v) => (v.is_insta ? 'انستا باي InstaPay' : 'نقدي Cash'),
        filter: 'text',
        cellClass: 'text-slate-600',
        render: (v, a) => (
          <span
            className={cn(
              'px-2 py-0.5 rounded-full text-[10px] font-black border',
              v.is_insta
                ? 'bg-blue-50 text-blue-600 border-blue-100'
                : 'bg-orange-50 text-orange-600 border-orange-100',
            )}
          >
            {v.is_insta ? (a ? 'انستا باي' : 'InstaPay') : a ? 'نقدي' : 'Cash'}
          </span>
        ),
      },
    ],
  },
};

type FormState = {
  party_name: string;
  voucher_date: string;
  channel: 'vault' | 'bank';
  treasury: string;
  bank_account: string;
  amount: string;
  is_wallet_transfer: boolean;
  wallet_name: string;
  is_insta: boolean;
  insta_account: string;
  notes: string;
};

const emptyForm = (): FormState => ({
  party_name: '',
  voucher_date: todayIso(),
  channel: 'vault',
  treasury: '',
  bank_account: '',
  amount: '',
  is_wallet_transfer: false,
  wallet_name: '',
  is_insta: false,
  insta_account: '',
  notes: '',
});

export function CashVoucherPage({ kind }: { kind: CashVoucherKind }) {
  const { isRtl, dir } = useLanguage();
  const a = isRtl;
  const cfg = CONFIG[kind];
  const isOwner = kind !== 'bank_deposit';
  const isDeposit = kind !== 'owner_withdrawal';

  const [rows, setRows] = useState<CashVoucherDto[]>([]);
  const [meta, setMeta] = useState<CashVoucherMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [advanced, setAdvanced] = useState(false);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CashVoucherDto | null>(null);
  const [viewing, setViewing] = useState<CashVoucherDto | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const toast = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [list, m] = await Promise.all([cashVouchersApi.list(kind), cashVouchersApi.meta()]);
      setRows(list);
      setMeta(m);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error');
    } finally {
      setLoading(false);
    }
  }, [kind]);

  useEffect(() => {
    setSearch('');
    setFilters({});
    setAdvanced(false);
    load();
  }, [load]);

  const cashTreasuries = useMemo(
    () => (meta?.treasuries ?? []).filter((t) => t.kind !== 'bank'),
    [meta],
  );
  const walletTreasuries = useMemo(
    () => (meta?.treasuries ?? []).filter((t) => t.kind === 'e_wallet'),
    [meta],
  );

  const bankLabel = (b: { name_ar: string; bank_name: string }) =>
    b.bank_name ? `${b.bank_name} — ${b.name_ar}` : b.name_ar;

  const ownerOptions = useMemo(() => {
    const base = meta?.owners?.length
      ? meta.owners
      : ['أحمد عبد الرحمن المنشاوي', 'محمد إبراهيم الشافعي', 'سارة محمود الكيلاني', 'خالد وليد المنصوري'];
    return base.map((o) => ({ value: o, label: o }));
  }, [meta]);

  const bankOptions = useMemo(
    () => (meta?.bank_accounts ?? []).map((b) => ({ value: b.id, label: bankLabel(b) })),
    [meta],
  );

  const walletOptions = useMemo(() => {
    const list = walletTreasuries.length
      ? walletTreasuries.map((w) => ({ value: w.name_ar, label: w.name_ar }))
      : [
          { value: 'فودافون كاش - 01012344321', label: 'فودافون كاش - 01012344321' },
          { value: 'انستا باي - 01223344556', label: 'انستا باي - 01223344556' },
        ];
    return list;
  }, [walletTreasuries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((v) => {
      if (q) {
        const hay = [v.code, v.party_name, v.location_label, v.notes].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (!advanced) return true;
      return cfg.columns.every((c) => {
        const f = (filters[c.key] ?? '').trim().toLowerCase();
        if (!f) return true;
        return c.value(v).toLowerCase().includes(f);
      });
    });
  }, [rows, search, advanced, filters, cfg.columns]);

  const total = useMemo(
    () => rows.filter((v) => v.status === 'posted').reduce((s, v) => s + Number(v.amount), 0),
    [rows],
  );

  const openNew = () => {
    setEditing(null);
    setForm({
      ...emptyForm(),
      treasury: cashTreasuries[0]?.id ?? '',
      bank_account: meta?.bank_accounts?.[0]?.id ?? '',
    });
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (v: CashVoucherDto) => {
    setEditing(v);
    setForm({
      party_name: v.party_name,
      voucher_date: v.voucher_date,
      channel: v.channel,
      treasury: v.treasury ?? '',
      bank_account: v.bank_account ?? '',
      amount: String(Number(v.amount)),
      is_wallet_transfer: v.is_wallet_transfer,
      wallet_name: v.wallet_name,
      is_insta: v.is_insta,
      insta_account: v.insta_account,
      notes: v.notes,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditing(null);
    setFormError(null);
  };

  const save = async () => {
    setFormError(null);
    if (isOwner && !form.party_name.trim()) {
      setFormError(a ? 'اختر المالك' : 'Select the owner');
      return;
    }
    if (!editing) {
      if (!form.amount || Number(form.amount) <= 0) {
        setFormError(a ? 'أدخل قيمة صحيحة' : 'Enter a valid amount');
        return;
      }
      if ((kind === 'bank_deposit' || form.channel === 'bank') && !form.bank_account) {
        setFormError(a ? 'اختر الحساب البنكي' : 'Select the bank account');
        return;
      }
    }
    setSaving(true);
    try {
      if (editing) {
        await cashVouchersApi.update(kind, editing.id, {
          party_name: isOwner ? form.party_name.trim() : undefined,
          voucher_date: form.voucher_date,
          notes: form.notes,
        });
        toast.show(a ? 'تم تحديث الإذن بنجاح' : 'Updated successfully');
      } else {
        const payload: CashVoucherPayload = {
          voucher_date: form.voucher_date,
          amount: form.amount,
          notes: form.notes,
          treasury: form.treasury || undefined,
        };
        if (isOwner) {
          payload.party_name = form.party_name.trim();
          payload.channel = form.channel;
          if (form.channel === 'bank') {
            payload.bank_account = form.bank_account;
            payload.is_insta = form.is_insta;
            payload.insta_account = form.insta_account;
          } else {
            payload.is_wallet_transfer = form.is_wallet_transfer;
            payload.wallet_name = form.wallet_name;
          }
        } else {
          payload.channel = 'bank';
          payload.bank_account = form.bank_account;
          payload.is_insta = form.is_insta;
        }
        await cashVouchersApi.create(kind, payload);
        toast.show(a ? 'تم حفظ الإذن بنجاح' : 'Saved successfully');
      }
      closeModal();
      await load();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (v: CashVoucherDto) => {
    if (!window.confirm(a ? `هل أنت متأكد من حذف الإذن ${v.code}؟` : `Are you sure you want to delete ${v.code}?`)) {
      return;
    }
    try {
      await cashVouchersApi.remove(kind, v.id);
      toast.show(a ? 'تم الحذف بنجاح' : 'Deleted successfully');
      await load();
    } catch (e) {
      toast.show(e instanceof Error ? e.message : 'Error');
    }
  };

  const exportCsv = () => {
    downloadCsv(
      `${kind}-${todayIso()}.csv`,
      [...cfg.columns.map((c) => (a ? c.ar : c.en)), a ? 'ملاحظات' : 'Notes'],
      filtered.map((v) => [...cfg.columns.map((c) => c.value(v)), v.notes]),
    );
  };

  const printList = () => {
    const head = cfg.columns.map((c) => `<th>${escapeHtml(a ? c.ar : c.en)}</th>`).join('');
    const body = filtered
      .map(
        (v) =>
          `<tr>${cfg.columns
            .map((c) => `<td>${escapeHtml(c.key === 'amount' || c.key === 'total' ? fmtNum(c.value(v)) : c.value(v))}</td>`)
            .join('')}</tr>`,
      )
      .join('');
    printHtml(
      a ? cfg.titleAr : cfg.titleEn,
      `<h1>${escapeHtml(a ? cfg.titleAr : cfg.titleEn)}</h1><div class="sub">${escapeHtml(todayIso())} — ${escapeHtml(
        `${a ? cfg.totalAr : cfg.totalEn}: ${fmtNum(total)}`,
      )}</div><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`,
      a,
    );
  };

  const printOne = (v: CashVoucherDto) => {
    const line = (label: string, value: string) =>
      `<div class="row"><span class="label">${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`;
    printHtml(
      v.code,
      `<h1>${escapeHtml(a ? cfg.titleAr : cfg.titleEn)}</h1><div class="sub">#${escapeHtml(v.code)}</div>
      <div class="card">${line(a ? 'التاريخ' : 'Date', v.voucher_date)}
      ${isOwner ? line(a ? 'المالك' : 'Owner', v.party_name) : ''}
      ${line(a ? cfg.placeAr : cfg.placeEn, v.location_label)}
      ${line(a ? 'ملاحظات' : 'Notes', v.notes || '-')}</div>
      <div class="amount">${escapeHtml(fmtNum(v.amount))} ${a ? 'ج.م' : 'EGP'}</div>`,
      a,
    );
  };

  const rowActions = (v: CashVoucherDto) => [
    { key: 'view', label: a ? 'عرض' : 'View', onClick: () => setViewing(v), icon: <Eye size={13} className="text-blue-500" /> },
    ...(v.status === 'posted'
      ? [
          { key: 'edit', label: a ? 'تعديل' : 'Edit', onClick: () => openEdit(v), icon: <Edit3 size={13} className="text-amber-500" /> },
          {
            key: 'del',
            label: a ? 'حذف' : 'Delete',
            tone: 'danger' as const,
            onClick: () => remove(v),
            icon: <Trash2 size={13} className="text-rose-500" />,
          },
        ]
      : []),
  ];

  const statusBadge = (v: CashVoucherDto) =>
    v.status === 'cancelled' ? (
      <span className="ms-2 px-2 py-0.5 rounded-full text-[10px] font-black bg-red-50 text-red-600 border border-red-100">
        {a ? 'ملغى' : 'Cancelled'}
      </span>
    ) : null;

  return (
    <div className={cn('space-y-6 font-[Cairo]', a ? 'rtl' : 'ltr')} dir={dir}>
      <PageHeaderCard
        icon={cfg.icon}
        title={a ? cfg.titleAr : cfg.titleEn}
        description={a ? cfg.descAr : cfg.descEn}
        stat={
          isOwner
            ? { label: a ? cfg.totalAr : cfg.totalEn, value: `${fmtNum(total)} ${a ? 'ج.م' : 'EGP'}` }
            : undefined
        }
        action={
          <PrimaryButton onClick={openNew} icon={<Plus size={15} />}>
            {a ? cfg.newAr : cfg.newEn}
          </PrimaryButton>
        }
      />

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 text-red-900 px-4 py-3 text-sm flex items-center justify-between gap-3">
          <span>{error}</span>
          <button type="button" onClick={load} className="underline font-bold">
            {a ? 'إعادة المحاولة' : 'Retry'}
          </button>
        </div>
      ) : null}

      <div className="space-y-3">
        {kind === 'owner_withdrawal' ? (
          <>
            <div className="hidden sm:flex bg-white border border-gray-200 rounded-[12px] p-3 items-center justify-between gap-3 shadow-2xs">
              <div className="flex items-center gap-3 flex-1 min-w-[240px]">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder={a ? 'البحث السريع عن مالك أو رقم إذن...' : 'Quick search by owner or doc no...'}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full h-10 pr-10 pl-3 border border-gray-200 rounded-[10px] text-xs font-bold focus:border-[#FF6900] outline-none bg-slate-50 focus:bg-white transition-all"
                  />
                </div>
                <ToolbarButton active={advanced} onClick={() => setAdvanced((v) => !v)} icon={<Filter size={14} />}>
                  {a ? 'بحث متقدم' : 'Advanced Search'}
                </ToolbarButton>
              </div>
              <div className="flex items-center gap-2">
                <ToolbarButton onClick={() => setExportOpen(true)} icon={<Download size={14} />}>
                  {a ? 'تصدير' : 'Export'}
                </ToolbarButton>
                <ToolbarButton onClick={printList} icon={<Printer size={14} />}>
                  {a ? 'طباعة' : 'Print'}
                </ToolbarButton>
              </div>
            </div>
            <div className="flex sm:hidden items-center gap-2 px-1">
              <div className="relative flex-1">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder={a ? 'بحث سريع...' : 'Quick search...'}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full h-10 pr-9 pl-3 bg-white border border-gray-200 rounded-[10px] text-xs font-bold focus:border-[#FF6900] outline-none shadow-2xs"
                />
              </div>
              <button
                type="button"
                onClick={() => setExportOpen(true)}
                className="w-10 h-10 flex items-center justify-center bg-white border border-gray-200 rounded-[10px] text-slate-600 shadow-2xs"
              >
                <Download size={16} />
              </button>
              <button
                type="button"
                onClick={printList}
                className="w-10 h-10 flex items-center justify-center bg-white border border-gray-200 rounded-[10px] text-slate-600 shadow-2xs"
              >
                <Printer size={16} />
              </button>
            </div>
          </>
        ) : (
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <div className="bg-orange-50 border border-orange-100 px-3 py-1.5 rounded-lg flex items-center gap-2">
                <span className="text-[10px] font-black text-orange-600 uppercase tracking-tight">
                  {a ? 'عدد العمليات' : 'Total Count'}
                </span>
                <span className="text-xs font-black text-orange-700">{filtered.length}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAdvanced((v) => !v)}
                className={cn(
                  'hidden sm:flex items-center gap-2 px-3 h-9 rounded-[8px] text-[11px] font-black transition-all cursor-pointer border',
                  advanced
                    ? 'bg-orange-50 text-[#FF6900] border-orange-200 shadow-xs'
                    : 'bg-white border-gray-300 text-slate-600 hover:bg-slate-50',
                )}
              >
                <Filter size={13} />
                <span>{a ? 'بحث متقدم' : 'Advanced Search'}</span>
              </button>
              <button
                type="button"
                onClick={printList}
                className="flex items-center gap-2 px-3 h-9 bg-white border border-gray-300 text-slate-600 rounded-[8px] text-[11px] font-black hover:bg-slate-50 transition-all cursor-pointer shadow-2xs"
              >
                <Printer size={13} />
                <span>{a ? 'طباعة' : 'Print'}</span>
              </button>
              <button
                type="button"
                onClick={() => setExportOpen(true)}
                className="flex items-center gap-2 px-3 h-9 bg-white border border-gray-300 text-slate-600 rounded-[8px] text-[11px] font-black hover:bg-slate-50 transition-all cursor-pointer shadow-2xs"
              >
                <Download size={13} />
                <span>{a ? 'تصدير' : 'Export'}</span>
              </button>
            </div>
          </div>
        )}

        <div className="bg-white border border-gray-200 rounded-[12px] overflow-hidden shadow-sm">
          <div className="hidden sm:block overflow-x-auto overflow-y-auto max-h-[calc(100vh-320px)]">
            <table className="w-full text-xs text-right border-collapse">
              <thead className="sticky top-0 bg-slate-50 text-slate-600 font-bold border-b border-gray-200 z-10">
                <tr className="h-10">
                  {cfg.columns.map((c) => (
                    <th key={c.key} className="px-4 text-right whitespace-nowrap">
                      {a ? c.ar : c.en}
                    </th>
                  ))}
                  <th className="px-4 w-[60px] text-center relative">
                    {advanced ? (
                      <button
                        type="button"
                        onClick={() => setFilters({})}
                        title={a ? 'إعادة ضبط البحث' : 'Reset search'}
                        className="absolute inset-0 flex items-center justify-center text-red-500 hover:text-red-700 transition-colors cursor-pointer"
                      >
                        <X size={16} strokeWidth={2.5} />
                      </button>
                    ) : null}
                  </th>
                </tr>
                {advanced ? (
                  <tr className="h-[40px] bg-white border-b border-gray-100">
                    {cfg.columns.map((c) => (
                      <td key={c.key} className="px-1 py-[1.5px]">
                        {c.filter === 'none' ? (
                          <div className="h-[34px] bg-slate-50/30 rounded-[3px]" />
                        ) : c.filter === 'date' ? (
                          <input
                            type="date"
                            value={filters[c.key] ?? ''}
                            onChange={(e) => setFilters((f) => ({ ...f, [c.key]: e.target.value }))}
                            className="w-full h-[34px] p-[1.5px] text-[11px] font-bold bg-transparent border border-transparent rounded-[3px] focus:bg-white focus:border-[#FF6900] outline-none transition-all cursor-pointer"
                          />
                        ) : (
                          <div className="relative h-[34px]">
                            <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400" size={13} />
                            <input
                              type="text"
                              value={filters[c.key] ?? ''}
                              onChange={(e) => setFilters((f) => ({ ...f, [c.key]: e.target.value }))}
                              placeholder={a ? 'بحث...' : 'Search...'}
                              className="w-full h-full pr-8 pl-2 p-[1.5px] text-[11px] font-bold bg-transparent border border-transparent rounded-[3px] focus:bg-white focus:border-[#FF6900] outline-none transition-all"
                            />
                          </div>
                        )}
                      </td>
                    ))}
                    <td className="px-1 py-[1.5px]" />
                  </tr>
                ) : null}
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((v) => (
                  <tr
                    key={v.id}
                    className={cn(
                      'h-10 hover:bg-slate-50/80 transition-colors group cursor-pointer',
                      v.status === 'cancelled' && 'opacity-50 line-through',
                    )}
                    onClick={() => setViewing(v)}
                  >
                    {cfg.columns.map((c, idx) => (
                      <td key={c.key} className={cn('px-4', c.cellClass)}>
                        {c.render ? c.render(v, a) : c.key === 'amount' || c.key === 'total' ? fmtNum(c.value(v)) : c.value(v)}
                        {idx === 0 ? statusBadge(v) : null}
                      </td>
                    ))}
                    <td className="px-4" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-center">
                        <RowActionsMenu title={a ? 'خيارات' : 'Options'} actions={rowActions(v)} />
                      </div>
                    </td>
                  </tr>
                ))}
                {!loading && filtered.length === 0 ? (
                  <tr>
                    <td colSpan={cfg.columns.length + 1} className="py-12 text-center">
                      <div className="flex flex-col items-center justify-center text-slate-400 space-y-2">
                        <Search size={32} strokeWidth={1.5} />
                        <p className="text-xs font-bold">{a ? 'لا توجد نتائج مطابقة للبحث' : 'No matching results found'}</p>
                      </div>
                    </td>
                  </tr>
                ) : null}
                {loading && rows.length === 0 ? (
                  <tr>
                    <td colSpan={cfg.columns.length + 1} className="py-12 text-center text-xs font-bold text-slate-400">
                      {a ? 'جارِ التحميل...' : 'Loading...'}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>

          <div className="sm:hidden grid grid-cols-1 gap-3 p-3 bg-slate-50/50">
            {filtered.map((v) => (
              <div key={v.id} className="bg-white border border-gray-200 rounded-[12px] p-4 shadow-2xs space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">#{v.code}</span>
                    <h3 className="text-xs font-black text-slate-900">{isOwner ? v.party_name : v.location_label}</h3>
                  </div>
                  <RowActionsMenu title={a ? 'خيارات' : 'Options'} actions={rowActions(v)} />
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-100 flex flex-col">
                    <span className="text-[9px] font-bold text-slate-400 uppercase">
                      {a ? (isDeposit ? 'تاريخ الايداع' : 'تاريخ السحب') : 'Date'}
                    </span>
                    <span className="text-[10px] font-black text-slate-700">{v.voucher_date}</span>
                  </div>
                  <div className="bg-emerald-50 p-2 rounded-lg border border-emerald-100 flex flex-col">
                    <span className="text-[9px] font-bold text-emerald-600 uppercase">
                      {a ? (isDeposit ? 'قيمة الايداع' : 'قيمة السحب') : 'Value'}
                    </span>
                    <span className="text-[10.5px] font-black text-emerald-700 font-mono">{fmtNum(v.amount)}</span>
                  </div>
                </div>
                <div className="bg-blue-50/50 p-2 rounded-lg border border-blue-100 flex items-center justify-between">
                  <span className="text-[9px] font-bold text-blue-600 uppercase">
                    {isOwner ? (a ? cfg.placeAr : cfg.placeEn) : a ? 'نوع الايداع' : 'Deposit Type'}
                  </span>
                  <span className="text-[10px] font-black text-blue-800 truncate max-w-[180px]">
                    {isOwner
                      ? v.location_label
                      : v.is_insta
                        ? a
                          ? 'انستا باي'
                          : 'InstaPay'
                        : a
                          ? 'نقدي'
                          : 'Cash'}
                  </span>
                </div>
              </div>
            ))}
            {filtered.length === 0 ? (
              <div className="py-10 text-center text-xs font-bold text-slate-400">
                {a ? 'لا توجد نتائج مطابقة' : 'No matching results'}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {modalOpen ? (
        <ModalShell
          dir={dir}
          maxWidth={isOwner ? 'max-w-2xl' : 'max-w-lg'}
          title={editing ? (a ? cfg.editAr : cfg.editEn) : a ? cfg.newAr : cfg.newEn}
          icon={isOwner ? <Plus className="w-3.5 h-3.5 text-white" /> : <Landmark className="w-3.5 h-3.5 text-white" />}
          onClose={closeModal}
          footer={
            <>
              <FooterCancel onClick={closeModal}>
                {a ? <ArrowRight size={14} /> : <ArrowLeft size={14} />}
                <span>{a ? 'إلغاء ورجوع' : 'Cancel & Return'}</span>
              </FooterCancel>
              <FooterSave onClick={save} disabled={saving} icon={<Save className="w-3.5 h-3.5" />}>
                {saving ? (a ? 'جارِ الحفظ...' : 'Saving...') : a ? 'حفظ' : 'Save'}
              </FooterSave>
            </>
          }
        >
          {formError ? (
            <div className="rounded-lg border border-red-200 bg-red-50 text-red-800 px-3 py-2 text-xs font-bold">
              {formError}
            </div>
          ) : null}

          {isOwner ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-4">
              <SearchableSelect
                label={a ? 'المالك' : 'Owner'}
                placeholder={a ? 'اختر المالك...' : 'Select Owner...'}
                options={ownerOptions}
                value={form.party_name}
                onChange={(val) => setForm((f) => ({ ...f, party_name: val }))}
                isAr={a}
              />

              <Field label={a ? 'التاريخ' : 'Date'}>
                <input
                  type="date"
                  value={form.voucher_date}
                  onChange={(e) => setForm((f) => ({ ...f, voucher_date: e.target.value }))}
                  className={cn(inputCls, 'cursor-pointer')}
                />
              </Field>

              <Field
                label={
                  kind === 'owner_withdrawal'
                    ? a
                      ? 'السحب من :'
                      : 'Withdraw From:'
                    : a
                      ? 'إيداع إلى :'
                      : 'Deposit To:'
                }
              >
                <select
                  value={form.channel}
                  disabled={!!editing}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      channel: e.target.value as 'vault' | 'bank',
                      is_insta: false,
                      insta_account: '',
                      is_wallet_transfer: false,
                      wallet_name: '',
                    }))
                  }
                  className={cn(inputCls, 'cursor-pointer')}
                >
                  <option value="vault">{a ? 'خزينة' : 'Vault'}</option>
                  <option value="bank">{a ? 'حساب البنك' : 'Bank Account'}</option>
                </select>
              </Field>

              <Field label={a ? 'الخزينة' : 'Vault'}>
                <select
                  value={form.treasury}
                  disabled={!!editing || form.channel !== 'vault'}
                  onChange={(e) => setForm((f) => ({ ...f, treasury: e.target.value }))}
                  className={cn(inputCls, 'cursor-pointer')}
                >
                  {cashTreasuries.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name_ar}
                    </option>
                  ))}
                </select>
              </Field>

              <SearchableSelect
                label={a ? 'اختر حساب بنكى' : 'Select Bank Account'}
                placeholder={a ? 'اختر الحساب...' : 'Select Account...'}
                options={bankOptions}
                value={form.bank_account}
                onChange={(val) => setForm((f) => ({ ...f, bank_account: val }))}
                disabled={!!editing || form.channel !== 'bank'}
                isAr={a}
              />

              <Field
                label={
                  a
                    ? kind === 'owner_withdrawal'
                      ? 'قيمه السحب'
                      : 'قيمه الايداع'
                    : kind === 'owner_withdrawal'
                      ? 'Withdrawal Value'
                      : 'Deposit Value'
                }
                right={
                  !editing && form.channel === 'vault' ? (
                    <CheckLabel
                      checked={form.is_wallet_transfer}
                      onChange={(v) => setForm((f) => ({ ...f, is_wallet_transfer: v, wallet_name: v ? f.wallet_name : '' }))}
                    >
                      {a ? 'تحويل من محفظه - انستا' : 'Transfer from Wallet/Insta'}
                    </CheckLabel>
                  ) : !editing && form.channel === 'bank' ? (
                    <CheckLabel
                      checked={form.is_insta}
                      onChange={(v) => setForm((f) => ({ ...f, is_insta: v, insta_account: v ? f.insta_account : '' }))}
                    >
                      {a ? 'تحويل انستا' : 'InstaPay Transfer'}
                    </CheckLabel>
                  ) : null
                }
              >
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.amount}
                  disabled={!!editing}
                  onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                  className={inputCls}
                  placeholder="0.00"
                />
              </Field>

              {form.channel === 'bank' && form.is_insta ? (
                <Field label={a ? 'حساب انستا' : 'Insta Account'}>
                  <input
                    value={form.insta_account}
                    disabled={!!editing}
                    onChange={(e) => setForm((f) => ({ ...f, insta_account: e.target.value }))}
                    placeholder="name@instapay"
                    className={inputCls}
                  />
                </Field>
              ) : null}

              {form.channel === 'vault' && form.is_wallet_transfer ? (
                <div className="sm:col-span-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
                    <SearchableSelect
                      label={a ? 'المحفظة أو الانستا' : 'Wallet or Insta'}
                      placeholder={a ? 'اختر المحفظة' : 'Select Wallet'}
                      options={walletOptions}
                      value={form.wallet_name}
                      onChange={(val) => setForm((f) => ({ ...f, wallet_name: val }))}
                      disabled={!!editing}
                      isAr={a}
                    />
                  </div>
                </div>
              ) : null}

              <Field label={a ? 'ملاحظات' : 'Notes'} className="sm:col-span-2">
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder={a ? 'أدخل أي ملاحظات إضافية هنا...' : 'Enter any additional notes here...'}
                  className="w-full h-20 border border-gray-300 rounded-[5px] p-3 text-xs font-bold focus:border-orange-500 outline-none bg-slate-50 focus:bg-white transition-all shadow-2xs resize-none"
                />
              </Field>
            </div>
          ) : (
            /* Bank Deposit exact layout */
            <div className="space-y-4">
              <SearchableSelect
                label={a ? 'البنك *' : 'Bank *'}
                placeholder={a ? 'اختر البنك...' : 'Select bank...'}
                options={bankOptions}
                value={form.bank_account}
                onChange={(val) => setForm((f) => ({ ...f, bank_account: val }))}
                disabled={!!editing}
                isAr={a}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label={a ? 'تاريخ الايداع *' : 'Deposit Date *'}>
                  <input
                    type="date"
                    value={form.voucher_date}
                    onChange={(e) => setForm((f) => ({ ...f, voucher_date: e.target.value }))}
                    className={cn(inputCls, 'cursor-pointer font-mono')}
                  />
                </Field>
                <Field label={a ? 'قيمة الايداع *' : 'Deposit Amount *'}>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.amount}
                      disabled={!!editing}
                      onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                      className={cn(inputCls, 'font-mono text-sm')}
                      placeholder="0.00"
                    />
                    <span className={cn('absolute top-1/2 -translate-y-1/2 text-[10px] font-black text-slate-400', a ? 'left-3' : 'right-3')}>
                      {a ? 'ج.م' : 'EGP'}
                    </span>
                  </div>
                </Field>
              </div>

              <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100 flex items-center justify-between">
                <label
                  htmlFor="instaCheck"
                  className="text-[11px] font-black text-blue-800 cursor-pointer select-none flex items-center gap-2"
                >
                  <Banknote size={14} />
                  {a ? 'إيداع عبر انستا باي' : 'InstaPay Deposit'}
                </label>
                <input
                  type="checkbox"
                  id="instaCheck"
                  disabled={!!editing}
                  checked={form.is_insta}
                  onChange={(e) => setForm((f) => ({ ...f, is_insta: e.target.checked }))}
                  className="w-4 h-4 accent-[#FF6900] rounded cursor-pointer"
                />
              </div>

              <Field label={a ? 'ملاحظات' : 'Notes'}>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder={a ? 'أدخل أي ملاحظات إضافية هنا...' : 'Enter any additional notes here...'}
                  className="w-full h-24 border border-gray-300 rounded-[5px] p-3 text-xs font-bold focus:border-orange-500 outline-none bg-slate-50 focus:bg-white transition-all shadow-2xs resize-none"
                />
              </Field>
            </div>
          )}
        </ModalShell>
      ) : null}

      {/* View Modal */}
      {viewing ? (
        isOwner ? (
          <ModalShell
            dir={dir}
            maxWidth="max-w-lg"
            title={a ? cfg.detailsAr : cfg.detailsEn}
            icon={<Eye className="w-3.5 h-3.5 text-white" />}
            onClose={() => setViewing(null)}
            headerActions={
              <>
                <button
                  type="button"
                  onClick={() => printOne(viewing)}
                  className="p-1.5 hover:bg-white/20 rounded-lg text-white transition-all cursor-pointer"
                >
                  <Printer size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => setExportOpen(true)}
                  className="p-1.5 hover:bg-white/20 rounded-lg text-white transition-all cursor-pointer"
                >
                  <Download size={16} />
                </button>
              </>
            }
            footer={
              <button
                type="button"
                onClick={() => setViewing(null)}
                className="px-6 h-[32px] bg-white border border-gray-300 text-slate-700 rounded-[8px] text-xs font-bold hover:bg-slate-50 transition-all active:scale-95 shadow-xs cursor-pointer"
              >
                {a ? 'إغلاق' : 'Close'}
              </button>
            }
          >
            <div className="grid grid-cols-2 gap-4">
              <DetailBox tone="slate" label={a ? 'اسم المالك' : 'Owner'} value={viewing.party_name} />
              <DetailBox tone="slate" label={a ? 'تاريخ العملية' : 'Date'} value={viewing.voucher_date} mono />
              <DetailBox
                tone="emerald"
                label={a ? cfg.amountDetailAr : cfg.amountDetailEn}
                value={`${fmtNum(viewing.amount)} ${a ? 'ج.م' : 'EGP'}`}
                mono
                large
              />
              <DetailBox tone="orange" label={a ? cfg.placeAr : cfg.placeEn} value={viewing.location_label || '-'} />
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border border-gray-100 min-h-[100px]">
              <span className="text-[10px] text-slate-400 font-bold uppercase block mb-2">{a ? 'ملاحظات' : 'Notes'}</span>
              <p className="text-xs text-slate-600 leading-relaxed font-bold">
                {viewing.notes || (a ? 'لا توجد ملاحظات' : 'No notes')}
              </p>
            </div>
          </ModalShell>
        ) : (
          /* Bank Deposit dark slate header View Modal */
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" dir={dir}>
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setViewing(null)} />
            <div className="relative w-full max-w-lg bg-white rounded-[16px] shadow-2xl overflow-hidden border border-gray-200 font-[Cairo]">
              <div className="bg-[#1e293b] p-6 text-white flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center text-white shadow-lg">
                    <Landmark size={20} />
                  </div>
                  <div>
                    <h3 className="text-sm font-black">{a ? 'تفاصيل إذن الإيداع' : 'Deposit Details'}</h3>
                    <span className="text-[10px] text-slate-400 font-mono">#{viewing.code}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => printOne(viewing)}
                    className="p-2 hover:bg-white/10 rounded-lg text-slate-300 transition-all cursor-pointer"
                  >
                    <Printer size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setExportOpen(true)}
                    className="p-2 hover:bg-white/10 rounded-lg text-slate-300 transition-all cursor-pointer"
                  >
                    <Download size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewing(null)}
                    className="p-2 hover:bg-white/10 rounded-lg text-slate-300 transition-all cursor-pointer"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>
              <div className="p-6 space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <DetailBox tone="slate" label={a ? 'البنك' : 'Bank'} value={viewing.location_label || '-'} />
                  <DetailBox tone="slate" label={a ? 'تاريخ العملية' : 'Date'} value={viewing.voucher_date} mono />
                  <DetailBox
                    tone="emerald"
                    label={a ? 'قيمة الايداع' : 'Amount'}
                    value={`${fmtNum(viewing.amount)} ${a ? 'ج.م' : 'EGP'}`}
                    mono
                    large
                  />
                  <DetailBox
                    tone="orange"
                    label={a ? 'نوع العملية' : 'Type'}
                    value={viewing.is_insta ? (a ? 'انستا باي' : 'InstaPay') : a ? 'إيداع نقدي' : 'Cash Deposit'}
                  />
                </div>
                <div className="p-4 bg-slate-50 rounded-xl border border-gray-100 min-h-[100px]">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block mb-2">
                    {a ? 'ملاحظات' : 'Notes'}
                  </span>
                  <p className="text-xs text-slate-600 leading-relaxed font-bold">
                    {viewing.notes || (a ? 'لا توجد ملاحظات' : 'No notes')}
                  </p>
                </div>
              </div>
              <div className="px-6 py-4 bg-slate-50 border-t border-gray-100 flex justify-end">
                <button
                  type="button"
                  onClick={() => setViewing(null)}
                  className="px-6 py-2 bg-slate-900 text-white rounded-lg text-xs font-black hover:bg-slate-800 transition-all cursor-pointer"
                >
                  {a ? 'إغلاق' : 'Close'}
                </button>
              </div>
            </div>
          </div>
        )
      ) : null}

      <ExportModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        title={a ? cfg.exportAr : cfg.exportEn}
        isAr={a}
        onExportCsv={exportCsv}
        onPrint={printList}
        onCopy={() => {
          navigator.clipboard?.writeText(
            filtered.map((v) => cfg.columns.map((c) => c.value(v)).join('\t')).join('\n'),
          );
          toast.show(a ? 'تم نسخ البيانات بنجاح' : 'Copied to clipboard');
        }}
      />

      <Toast message={toast.message} />
    </div>
  );
}

function DetailBox({
  tone,
  label,
  value,
  mono,
  large,
}: {
  tone: 'slate' | 'emerald' | 'orange';
  label: string;
  value: string;
  mono?: boolean;
  large?: boolean;
}) {
  const styles = {
    slate: 'bg-slate-50 border-gray-100 text-slate-800',
    emerald: 'bg-emerald-50 border-emerald-100 text-emerald-700',
    orange: 'bg-orange-50 border-orange-100 text-orange-700',
  }[tone];
  return (
    <div className={cn('p-4 rounded-xl border', styles)}>
      <span className="text-[10px] opacity-60 font-bold uppercase block mb-1">{label}</span>
      <span className={cn('font-black', large ? 'text-lg' : 'text-sm', mono && 'font-mono')}>{value}</span>
    </div>
  );
}
