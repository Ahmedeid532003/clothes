import React, { useEffect, useMemo, useState, Fragment } from 'react';
import { confirmDelete } from '@/components/ui/confirm-dialog';
import {
  FolderTree,
  Layers,
  Maximize2,
  Minimize2,
  FolderOpen,
  Folder,
  FileText,
  Plus,
  Check,
  Printer,
  Search,
  ChevronDown,
  ChevronRight,
  Pen,
  Trash2,
  TrendingUp,
  TrendingDown,
  ArrowRightLeft,
  CircleCheck,
  CircleX,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import {
  loadChartOfAccounts,
  persistChartAccount,
  removeChartAccount,
} from '@/lib/canvas/accountingPersistence';

type Lang = 'ar' | 'en';

type AccountType = 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';
type AccountNature = 'debit' | 'credit';
type AccountStatus = 'active' | 'inactive';

type CoaAccount = {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  parentId: string | null;
  type: AccountType;
  nature: AccountNature;
  level: number;
  isLeaf: boolean;
  balance: number;
  currency: string;
  costCenterAllowed: boolean;
  status: AccountStatus;
  description: string;
  debitTurnover: number;
  creditTurnover: number;
};

const INITIAL_ACCOUNTS: CoaAccount[] = [];

const TYPE_FILTERS: { id: 'all' | AccountType; labelAr: string; labelEn: string }[] = [
  { id: 'all', labelAr: 'الكل', labelEn: 'All' },
  { id: 'asset', labelAr: '1. الأصول', labelEn: '1. Assets' },
  { id: 'liability', labelAr: '2. الالتزامات', labelEn: '2. Liabilities' },
  { id: 'equity', labelAr: '3. حقوق الملكية', labelEn: '3. Equity' },
  { id: 'revenue', labelAr: '4. الإيرادات', labelEn: '4. Revenues' },
  { id: 'expense', labelAr: '5. المصروفات', labelEn: '5. Expenses' },
];

export function ChartOfAccountsTab({ lang }: { lang: Lang }) {
  const isAr = lang === 'ar';
  const [accounts, setAccounts] = useState<CoaAccount[]>(INITIAL_ACCOUNTS);
  const [selectedId, setSelectedId] = useState('ACC-1');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | AccountType>('all');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const rows = await loadChartOfAccounts();
        if (cancelled) return;
        setAccounts(rows as CoaAccount[]);
        if (rows[0]) setSelectedId(rows[0].id);
      } catch (err) {
        console.error(err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const [formParentId, setFormParentId] = useState('');
  const [formCode, setFormCode] = useState('');
  const [formNameAr, setFormNameAr] = useState('');
  const [formNameEn, setFormNameEn] = useState('');
  const [formType, setFormType] = useState<AccountType>('asset');
  const [formNature, setFormNature] = useState<AccountNature>('debit');
  const [formIsLeaf, setFormIsLeaf] = useState(true);
  const [formBalance, setFormBalance] = useState<number | string>(0);
  const [formCurrency, setFormCurrency] = useState('EGP');
  const [formCostCenter, setFormCostCenter] = useState(false);
  const [formStatus, setFormStatus] = useState<AccountStatus>('active');
  const [formDescription, setFormDescription] = useState('');

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const selected = useMemo(
    () => accounts.find((a) => a.id === selectedId) || accounts[0],
    [accounts, selectedId],
  );

  const childrenOfSelected = useMemo(
    () => (selected ? accounts.filter((a) => a.parentId === selected.id) : []),
    [accounts, selected],
  );

  const breadcrumbs = useMemo(() => {
    if (!selected) return [] as CoaAccount[];
    const path: CoaAccount[] = [];
    let cur: CoaAccount | undefined = selected;
    while (cur) {
      path.unshift(cur);
      if (!cur.parentId) break;
      cur = accounts.find((a) => a.id === cur!.parentId);
    }
    return path;
  }, [accounts, selected]);

  const toggleExpand = (id: string) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAll = () => {
    const next: Record<string, boolean> = {};
    accounts.forEach((a) => {
      next[a.id] = true;
    });
    setExpanded(next);
  };

  const collapseAll = () => {
    setExpanded({});
  };

  const applyTypeFilter = (id: 'all' | AccountType) => {
    setTypeFilter(id);
    if (id === 'asset') setSelectedId('ACC-1');
    else if (id === 'liability') setSelectedId('ACC-2');
    else if (id === 'equity') setSelectedId('ACC-3');
    else if (id === 'revenue') setSelectedId('ACC-4');
    else if (id === 'expense') setSelectedId('ACC-5');
  };

  // Studio keeps search state + input; tree filtering matches Studio U()
  useMemo(() => {
    return accounts.filter((pe) => {
      const typeOk = typeFilter === 'all' || pe.type === typeFilter;
      const q = search.toLowerCase().trim();
      const searchOk =
        !q ||
        pe.nameAr.toLowerCase().includes(q) ||
        pe.nameEn.toLowerCase().includes(q) ||
        pe.code.toLowerCase().includes(q) ||
        (pe.description && pe.description.toLowerCase().includes(q));
      return typeOk && searchOk;
    });
  }, [accounts, typeFilter, search]);

  const childrenOf = (parentId: string | null) =>
    accounts
      .filter((a) => a.parentId === parentId)
      .filter((a) => (typeFilter !== 'all' && a.level === 1 ? a.type === typeFilter : true));

  const resetFormFields = () => {
    setFormNameAr('');
    setFormNameEn('');
    setFormBalance(0);
    setFormCurrency('EGP');
    setFormCostCenter(false);
    setFormStatus('active');
    setFormDescription('');
  };

  const openAdd = (parent?: CoaAccount | null) => {
    setEditingId(null);
    if (parent) {
      setFormParentId(parent.id);
      setFormType(parent.type);
      setFormNature(parent.nature);
      const siblingCount = accounts.filter((a) => a.parentId === parent.id).length + 1;
      const code = `${parent.code}${siblingCount < 10 && parent.level > 1 ? '0' : ''}${siblingCount}`;
      setFormCode(code);
      setFormIsLeaf(true);
    } else {
      setFormParentId('');
      setFormType('asset');
      setFormNature('debit');
      setFormCode(`${accounts.filter((a) => a.parentId === null).length + 1}`);
      setFormIsLeaf(false);
    }
    resetFormFields();
    setModalOpen(true);
  };

  const openEdit = (pe: CoaAccount) => {
    setEditingId(pe.id);
    setFormParentId(pe.parentId || '');
    setFormCode(pe.code);
    setFormNameAr(pe.nameAr);
    setFormNameEn(pe.nameEn);
    setFormType(pe.type);
    setFormNature(pe.nature);
    setFormIsLeaf(pe.isLeaf);
    setFormBalance(pe.balance);
    setFormCurrency(pe.currency || 'EGP');
    setFormCostCenter(pe.costCenterAllowed);
    setFormStatus(pe.status);
    setFormDescription(pe.description || '');
    setModalOpen(true);
  };

  const deleteAccount = async (pe: CoaAccount) => {
    if (accounts.filter((a) => a.parentId === pe.id).length > 0) {
      alert(
        isAr
          ? 'لا يمكن حذف هذا الحساب لأنه يحتوي على حسابات فرعية تحته. يرجى حذف الحسابات الفرعية أولاً.'
          : 'Cannot delete this account because it has sub-accounts. Please delete child accounts first.',
      );
      return;
    }
    if (pe.level === 1) {
      alert(
        isAr
          ? 'لا يمكن حذف الحسابات الرئيسية الأساسية للنظام.'
          : 'Cannot delete main system root accounts.',
      );
      return;
    }
    if (
      !await confirmDelete(
        isAr
          ? `هل أنت متأكد من حذف الحساب "${pe.nameAr}" (${pe.code})؟`
          : `Are you sure you want to delete "${pe.nameEn}" (${pe.code})?`,
      )
    ) {
      return;
    }
    try {
      await removeChartAccount(pe.id);
      setAccounts(accounts.filter((a) => a.id !== pe.id));
      if (selectedId === pe.id) setSelectedId(pe.parentId || accounts[0]?.id || '');
      notify(isAr ? 'تم حذف الحساب بنجاح' : 'Account deleted successfully');
    } catch (err: any) {
      console.error(err);
      alert(err?.message || (isAr ? 'فشل حذف الحساب' : 'Failed to delete account'));
    }
  };

  const submitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formNameAr.trim() || !formCode.trim()) {
      alert(isAr ? 'يرجى ملء الحقول المطلوبة' : 'Please fill required fields');
      return;
    }
    const parent = accounts.find((a) => a.id === formParentId);
    const level = parent ? parent.level + 1 : 1;
    const bal = parseFloat(String(formBalance)) || 0;
    const draft: CoaAccount = {
      id: editingId || `ACC-${Date.now()}`,
      code: formCode,
      nameAr: formNameAr,
      nameEn: formNameEn || formNameAr,
      parentId: formParentId || null,
      type: formType,
      nature: formNature,
      level,
      isLeaf: formIsLeaf,
      balance: bal,
      currency: formCurrency,
      costCenterAllowed: formCostCenter,
      status: formStatus,
      description: formDescription,
      debitTurnover: bal > 0 && formNature === 'debit' ? bal : 0,
      creditTurnover: bal > 0 && formNature === 'credit' ? bal : 0,
    };
    try {
      const saved = (await persistChartAccount(draft, !editingId)) as CoaAccount;
      if (editingId) {
        setAccounts(accounts.map((a) => (a.id === editingId ? { ...a, ...saved } : a)));
        notify(isAr ? 'تم تحديث الحساب بنجاح' : 'Account updated successfully');
      } else {
        setAccounts([...accounts, saved]);
        setSelectedId(saved.id);
        if (formParentId) setExpanded((prev) => ({ ...prev, [formParentId]: true }));
        notify(isAr ? 'تم إضافة الحساب بنجاح' : 'Account created successfully');
      }
      setModalOpen(false);
    } catch (err: any) {
      console.error(err);
      alert(err?.message || (isAr ? 'فشل حفظ الحساب' : 'Failed to save account'));
    }
  };

  const printTree = () => {
    const pe = window.open('', '_blank');
    if (!pe) return;
    const rows = [...accounts]
      .sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }))
      .map((A) => {
        const pad = (A.level - 1) * 24;
        const typeLabel =
          A.type === 'asset'
            ? isAr
              ? 'أصول'
              : 'Asset'
            : A.type === 'liability'
              ? isAr
                ? 'التزامات'
                : 'Liability'
              : A.type === 'equity'
                ? isAr
                  ? 'حقوق ملكية'
                  : 'Equity'
                : A.type === 'revenue'
                  ? isAr
                    ? 'إيرادات'
                    : 'Revenue'
                  : isAr
                    ? 'مصروفات'
                    : 'Expense';
        const natureLabel = A.nature === 'debit' ? (isAr ? 'مدين' : 'Debit') : isAr ? 'دائن' : 'Credit';
        return `
          <tr style="border-bottom: 1px solid #e2e8f0; ${A.level === 1 ? 'background: #f1f5f9; font-weight: bold;' : ''}">
            <td style="padding: 8px 12px; font-family: monospace; font-weight: bold;">${A.code}</td>
            <td style="padding: 8px 12px; padding-${isAr ? 'right' : 'left'}: ${pad + 12}px;">
              ${A.level > 1 ? '↳ ' : '📁 '} ${isAr ? A.nameAr : A.nameEn}
            </td>
            <td style="padding: 8px 12px; text-align: center;">${typeLabel}</td>
            <td style="padding: 8px 12px; text-align: center;">${natureLabel}</td>
            <td style="padding: 8px 12px; text-align: ${isAr ? 'left' : 'right'}; font-family: monospace; font-weight: bold; color: ${A.balance >= 0 ? '#0f766e' : '#be123c'};">
              ${A.balance.toLocaleString()} ${A.currency}
            </td>
          </tr>
        `;
      })
      .join('');
    pe.document.write(`
      <!DOCTYPE html>
      <html lang="${isAr ? 'ar' : 'en'}" dir="${isAr ? 'rtl' : 'ltr'}">
      <head>
        <meta charset="utf-8">
        <title>${isAr ? 'دليل شجرة الحسابات العامة' : 'Chart of Accounts Ledger'}</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;700;900&display=swap');
          body { font-family: 'Cairo', sans-serif; padding: 30px; color: #1e293b; }
          .header { text-align: center; border-bottom: 2px solid #ea580c; padding-bottom: 15px; margin-bottom: 20px; }
          table { width: 100%; border-collapse: collapse; font-size: 13px; }
          th { background: #0a1945; color: white; padding: 10px; text-align: ${isAr ? 'right' : 'left'}; }
          @media print { button { display: none; } }
        </style>
      </head>
      <body>
        <div class="header">
          <h2 style="margin: 0; color: #ea580c;">${isAr ? 'دليل شجرة الحسابات المحاسبية' : 'General Ledger Chart of Accounts'}</h2>
          <p style="margin: 5px 0 0; color: #64748b; font-size: 12px;">${isAr ? 'تاريخ الطباعة:' : 'Print Date:'} ${new Date().toLocaleDateString('ar-EG')} - ${new Date().toLocaleTimeString()}</p>
        </div>
        <table>
          <thead>
            <tr>
              <th style="width: 120px;">${isAr ? 'كود الحساب' : 'Code'}</th>
              <th>${isAr ? 'اسم الحساب' : 'Account Name'}</th>
              <th style="width: 120px; text-align: center;">${isAr ? 'التبويب' : 'Type'}</th>
              <th style="width: 100px; text-align: center;">${isAr ? 'الطبيعة' : 'Nature'}</th>
              <th style="width: 150px; text-align: ${isAr ? 'left' : 'right'};">${isAr ? 'الرصيد الحالي' : 'Balance'}</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
        <script>
          window.onload = function() { window.print(); }
        <\/script>
      </body>
      </html>
    `);
    pe.document.close();
  };

  const renderTreeNode = (pe: CoaAccount): React.ReactNode => {
    const kids = childrenOf(pe.id);
    const hasKids = kids.length > 0;
    const isOpen = !!expanded[pe.id];
    const isSelected = selectedId === pe.id;
    return (
      <div key={pe.id} className="relative select-none">
        <div
          onClick={() => setSelectedId(pe.id)}
          className={cn(
            'group flex items-center justify-between py-2 px-2.5 rounded-[8px] transition-all cursor-pointer border',
            isSelected
              ? 'bg-orange-50/90 border-[#FF6900] text-slate-900 shadow-2xs'
              : 'hover:bg-slate-50 border-transparent text-slate-700',
          )}
          style={{
            marginRight: isAr ? `${(pe.level - 1) * 18}px` : 0,
            marginLeft: isAr ? 0 : `${(pe.level - 1) * 18}px`,
          }}
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {hasKids ? (
              <button
                type="button"
                onClick={(ev) => {
                  ev.stopPropagation();
                  toggleExpand(pe.id);
                }}
                className="w-5 h-5 flex items-center justify-center rounded-[6px] hover:bg-orange-200/50 text-slate-500 hover:text-[#FF6900] transition"
              >
                {isOpen ? (
                  <ChevronDown size={15} strokeWidth={2.5} />
                ) : isAr ? (
                  <ChevronRight size={15} strokeWidth={2.5} className="rotate-180" />
                ) : (
                  <ChevronRight size={15} strokeWidth={2.5} />
                )}
              </button>
            ) : (
              <span className="w-5 h-5 flex items-center justify-center text-slate-300">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
              </span>
            )}
            <div className="shrink-0">
              {hasKids ? (
                isOpen ? (
                  <FolderOpen size={16} className="text-[#FF6900]" />
                ) : (
                  <Folder size={16} className="text-amber-500" />
                )
              ) : (
                <FileText size={15} className="text-slate-400" />
              )}
            </div>
            <span
              className={cn(
                'font-mono text-[11px] font-black px-1.5 py-0.5 rounded-[5px] shrink-0 border transition-all',
                pe.level === 1
                  ? 'bg-white text-[#FF6900] border-[#FF6900]/40 shadow-2xs'
                  : 'bg-white text-slate-700 border-slate-300',
              )}
            >
              {pe.code}
            </span>
            <span
              className={cn(
                'text-xs truncate',
                pe.level === 1 ? 'font-black text-slate-900 text-[13px]' : 'font-bold text-slate-700',
              )}
            >
              {isAr ? pe.nameAr : pe.nameEn}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 opacity-90 group-hover:opacity-100">
            <span className="font-mono text-[11px] font-black text-slate-800 bg-white border border-slate-200 px-2 py-0.5 rounded-[6px] hidden sm:inline-block">
              {pe.balance.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
            </span>
            <span
              className={cn(
                'text-[10px] font-extrabold px-1.5 py-0.5 rounded-[5px] hidden md:inline-block',
                pe.nature === 'debit' ? 'bg-sky-50 text-sky-700' : 'bg-emerald-50 text-emerald-700',
              )}
            >
              {pe.nature === 'debit' ? (isAr ? 'مدين' : 'Dr') : isAr ? 'دائن' : 'Cr'}
            </span>
            <button
              type="button"
              onClick={(ev) => {
                ev.stopPropagation();
                openAdd(pe);
              }}
              title={isAr ? 'إضافة حساب فرعي هنا' : 'Add sub-account'}
              className="p-1 hover:bg-orange-500 hover:text-white text-slate-400 rounded-[6px] transition cursor-pointer"
            >
              <Plus size={13} strokeWidth={2.5} />
            </button>
          </div>
        </div>
        {hasKids && isOpen && (
          <div className="space-y-1 mt-1">{kids.map((child) => renderTreeNode(child))}</div>
        )}
      </div>
    );
  };

  const recentEntries: {
    docNo: string;
    date: string;
    descAr: string;
    descEn: string;
    debit: number;
    credit: number;
  }[] = [];

  return (
    <div className={cn('space-y-6', isAr ? 'rtl font-[Cairo]' : 'ltr')}>
      {toast && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 bg-[#0f172a] text-white py-3 px-6 rounded-xl shadow-xl flex items-center gap-3 animate-fade-in border border-slate-700">
          <Check className="text-emerald-500 w-5 h-5 flex-shrink-0" />
          <span className="text-sm font-semibold font-sans">{toast}</span>
        </div>
      )}

      <div className="bg-white shadow-sm border border-gray-300 rounded-[12px] h-[76px] pt-[9px] pb-[9px] px-[10px] my-0 -mx-[8px]">
        <div className="flex items-center justify-between h-full gap-4">
          <div className="space-y-0.5 overflow-hidden">
            <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate">
              <FolderTree className="w-5 h-5 text-orange-500 shrink-0" />
              <span className="truncate">
                {isAr
                  ? 'شجرة الحسابات (الدليل المحاسبي العام)'
                  : 'Chart of Accounts (General Ledger Tree)'}
              </span>
            </h2>
            <p className="text-[10px] sm:text-xs text-slate-500 truncate">
              {isAr
                ? 'الهيكل المالي المتكامل للأصول والخصوم وحقوق الملكية والإيرادات والمصروفات ومراكز التكلفة'
                : 'Complete financial hierarchy for assets, liabilities, equity, revenues, expenses, and cost centers'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={printTree}
              className="px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold rounded-[8px] border border-gray-300 transition-all flex items-center justify-center gap-1.5 cursor-pointer text-xs h-[36px]"
              title={isAr ? 'طباعة شجرة الحسابات' : 'Print Tree'}
            >
              <Printer size={15} />
              <span className="hidden sm:inline-block font-black">{isAr ? 'طباعة' : 'Print'}</span>
            </button>
            <button
              onClick={() => openAdd()}
              className="px-3 w-[190px] bg-[#FF6900] hover:bg-[#e65c00] text-white font-extrabold rounded-[8px] shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer text-xs uppercase tracking-wider h-[36px]"
            >
              <Plus size={15} strokeWidth={3} />
              <span className="text-[11px] whitespace-nowrap font-black">
                {isAr ? 'إضافة حساب جديد' : 'Add New Account'}
              </span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 -mx-[8px]">
        <div className="lg:col-span-5 bg-white border border-gray-300 rounded-[12px] p-[5px] pl-[5px] mt-[15px] shadow-xs flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-gray-200">
              <div className="flex items-center gap-2">
                <span className="p-1.5 bg-orange-50 text-[#FF6900] rounded-[8px]">
                  <Layers size={18} />
                </span>
                <h3 className="text-sm font-black text-slate-800">
                  {isAr ? 'المستكشف الشجري للحسابات' : 'Hierarchical Account Tree'}
                </h3>
                <span className="bg-orange-50 text-[#FF6900] text-[11px] font-black px-2 py-0.5 rounded-[6px] border border-orange-100">
                  {accounts.length}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={expandAll}
                  className="p-1.5 text-slate-500 hover:text-[#FF6900] hover:bg-slate-100 rounded-[6px] text-xs font-bold transition cursor-pointer flex items-center gap-1"
                  title={isAr ? 'توسيع الكل' : 'Expand All'}
                >
                  <Maximize2 size={13} />
                  <span className="text-[10px] hidden sm:inline">{isAr ? 'توسيع' : 'Expand'}</span>
                </button>
                <button
                  type="button"
                  onClick={collapseAll}
                  className="p-1.5 text-slate-500 hover:text-[#FF6900] hover:bg-slate-100 rounded-[6px] text-xs font-bold transition cursor-pointer flex items-center gap-1"
                  title={isAr ? 'طي الكل' : 'Collapse All'}
                >
                  <Minimize2 size={13} />
                  <span className="text-[10px] hidden sm:inline">{isAr ? 'طي' : 'Collapse'}</span>
                </button>
              </div>
            </div>

            <div className="pt-3">
              <div className="relative w-full">
                <Search
                  className="absolute top-2.5 left-2.5 rtl:left-auto rtl:right-2.5 text-slate-400 pointer-events-none"
                  size={14}
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={isAr ? 'بحث بالكود أو اسم الحساب...' : 'Search by code or account name...'}
                  className="w-full h-8 pl-8 pr-3 rtl:pr-8 rtl:pl-3 text-xs bg-slate-50 border border-gray-300 rounded-[8px] outline-none focus:bg-white focus:border-[#FF6900] transition-all font-bold"
                />
              </div>
            </div>

            <div className="flex items-center gap-1 overflow-x-auto pb-1 pt-2 scrollbar-none">
              {TYPE_FILTERS.map((pe) => (
                <button
                  key={pe.id}
                  onClick={() => applyTypeFilter(pe.id)}
                  className={cn(
                    'text-[10.5px] font-extrabold px-2.5 py-1 rounded-[6px] transition whitespace-nowrap cursor-pointer',
                    typeFilter === pe.id
                      ? 'bg-[#FF6900] text-white shadow-xs font-black'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 font-bold',
                  )}
                >
                  {isAr ? pe.labelAr : pe.labelEn}
                </button>
              ))}
            </div>

            <div className="mt-3 max-h-[290px] overflow-y-auto lg:max-h-none lg:overflow-visible space-y-1 p-2 bg-slate-50/50 border border-gray-200 rounded-[8px]">
              {childrenOf(null).length === 0 ? (
                <div className="text-center py-8 text-slate-400 text-xs font-bold">
                  {isAr ? 'لا توجد حسابات مطابقة للبحث' : 'No accounts found matching filter'}
                </div>
              ) : (
                childrenOf(null).map((pe) => renderTreeNode(pe))
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6">
          {selected ? (
            <>
              <div className="bg-white border border-gray-300 rounded-[12px] py-[5px] px-[10px] -mt-[15px] lg:mt-[15px] mb-[15px] shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-200 pb-4">
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 mb-1 flex-wrap">
                      {breadcrumbs.map((pe, idx) => (
                        <Fragment key={pe.id}>
                          <span
                            onClick={() => setSelectedId(pe.id)}
                            className={cn(
                              'cursor-pointer hover:text-[#FF6900] transition',
                              idx === breadcrumbs.length - 1 && 'text-slate-800 font-black',
                            )}
                          >
                            {isAr ? pe.nameAr : pe.nameEn}
                          </span>
                          {idx < breadcrumbs.length - 1 && (
                            <ChevronRight size={12} className="rtl:rotate-180" />
                          )}
                        </Fragment>
                      ))}
                    </div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-mono text-base font-black px-2.5 py-0.5 rounded-[6px] text-[#eb6911] border border-[#cf6409] bg-[#f5f6f9] shadow-xs">
                        {selected.code}
                      </span>
                      <h3 className="text-lg font-black text-slate-900">
                        {isAr ? selected.nameAr : selected.nameEn}
                      </h3>
                      {selected.nameEn && isAr && (
                        <span className="text-xs font-bold text-slate-400">({selected.nameEn})</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 self-start sm:self-center">
                    <button
                      onClick={() => openAdd(selected)}
                      className="w-[110.5px] justify-center text-xs font-black bg-[#FF6900] hover:bg-[#e65c00] text-white px-3 py-1.5 rounded-[8px] flex items-center gap-1 transition shadow-xs cursor-pointer"
                    >
                      <Plus size={14} strokeWidth={3} />
                      <span>{isAr ? 'حساب فرعي' : 'Sub-Account'}</span>
                    </button>
                    <button
                      onClick={() => openEdit(selected)}
                      className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-[8px] border border-gray-300 transition cursor-pointer"
                      title={isAr ? 'تعديل بيانات الحساب' : 'Edit Account'}
                    >
                      <Pen size={14} />
                    </button>
                    <button
                      onClick={() => deleteAccount(selected)}
                      className="p-1.5 bg-slate-100 hover:bg-rose-100 text-rose-600 rounded-[8px] border border-gray-300 hover:border-rose-300 transition cursor-pointer"
                      title={isAr ? 'حذف الحساب' : 'Delete Account'}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-1">
                  <div className="p-3.5 bg-slate-50 border border-gray-200 rounded-[8px] space-y-1">
                    <span className="text-[11px] font-extrabold text-slate-500 block">
                      {isAr ? 'الرصيد الحالي' : 'Current Balance'}
                    </span>
                    <div className="flex items-baseline gap-1">
                      <span className="text-base font-black font-mono text-slate-900">
                        {selected.balance.toLocaleString()}
                      </span>
                      <span className="text-[10px] font-bold text-slate-500">
                        {selected.currency || (isAr ? 'ج.م' : 'EGP')}
                      </span>
                    </div>
                  </div>
                  <div className="p-3.5 bg-sky-50/60 border border-sky-200 rounded-[8px] space-y-1">
                    <span className="text-[11px] font-extrabold text-sky-800 flex items-center gap-1">
                      <TrendingUp size={13} className="text-sky-600" />
                      <span>{isAr ? 'حركات مدين' : 'Debit Turnover'}</span>
                    </span>
                    <span className="text-base font-black font-mono text-sky-950 block">
                      {selected.debitTurnover.toLocaleString()}
                    </span>
                  </div>
                  <div className="p-3.5 bg-emerald-50/60 border border-emerald-200 rounded-[8px] space-y-1">
                    <span className="text-[11px] font-extrabold text-emerald-800 flex items-center gap-1">
                      <TrendingDown size={13} className="text-emerald-600" />
                      <span>{isAr ? 'حركات دائن' : 'Credit Turnover'}</span>
                    </span>
                    <span className="text-base font-black font-mono text-emerald-950 block">
                      {selected.creditTurnover.toLocaleString()}
                    </span>
                  </div>
                  <div className="p-3.5 bg-slate-50 border border-gray-200 rounded-[8px] space-y-1.5">
                    <span className="text-[11px] font-extrabold text-slate-500 block">
                      {isAr ? 'طبيعة وتصنيف الحساب' : 'Nature & Status'}
                    </span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={cn(
                          'text-[10px] font-black px-2 py-0.5 rounded-[5px]',
                          selected.nature === 'debit'
                            ? 'bg-sky-100 text-sky-800'
                            : 'bg-emerald-100 text-emerald-800',
                        )}
                      >
                        {selected.nature === 'debit'
                          ? isAr
                            ? 'طبيعة: مدين'
                            : 'Nature: Debit'
                          : isAr
                            ? 'طبيعة: دائن'
                            : 'Nature: Credit'}
                      </span>
                      <span
                        className={cn(
                          'text-[10px] font-black px-2 py-0.5 rounded-[5px]',
                          selected.status === 'active' ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white',
                        )}
                      >
                        {selected.status === 'active'
                          ? isAr
                            ? 'نشط'
                            : 'Active'
                          : isAr
                            ? 'غير نشط'
                            : 'Inactive'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50/70 border border-gray-200 rounded-[8px] p-3 text-xs space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-700">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-slate-500">
                        {isAr ? 'المستوى المحاسبي:' : 'Account Level:'}
                      </span>
                      <span className="font-bold text-slate-900">
                        {selected.level} (
                        {selected.level === 1 ? (isAr ? 'رئيسي' : 'Root') : isAr ? 'فرعي' : 'Sub'})
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-slate-500">
                        {isAr ? 'يقبل مراكز تكلفة:' : 'Cost Centers:'}
                      </span>
                      <span
                        className={cn(
                          'font-bold',
                          selected.costCenterAllowed ? 'text-emerald-700' : 'text-slate-500',
                        )}
                      >
                        {selected.costCenterAllowed
                          ? isAr
                            ? 'نعم (مسموح بالتوزيع)'
                            : 'Allowed'
                          : isAr
                            ? 'غير مسموح'
                            : 'Not Allowed'}
                      </span>
                    </div>
                  </div>
                  {selected.description && (
                    <div className="pt-1 border-t border-gray-200/80 text-[11.5px] text-slate-600 leading-relaxed">
                      <span className="font-extrabold text-slate-500">
                        {isAr ? 'الوصف والغرض:' : 'Description:'}{' '}
                      </span>
                      {selected.description}
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-white border border-gray-300 rounded-[12px] py-[5px] px-[10px] -mt-[5px] mb-[15px] shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-gray-200 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 bg-orange-50 text-[#FF6900] rounded-[8px]">
                      <FolderTree size={16} />
                    </span>
                    <h4 className="text-sm font-black text-slate-800">
                      {isAr
                        ? `الحسابات الفرعية التابعة لـ (${isAr ? selected.nameAr : selected.nameEn})`
                        : `Sub-Accounts of (${selected.nameEn})`}
                    </h4>
                    <span className="bg-slate-100 text-slate-700 text-[11px] font-black px-2 py-0.5 rounded-[6px]">
                      {childrenOfSelected.length}
                    </span>
                  </div>
                  <button
                    onClick={() => openAdd(selected)}
                    className="text-xs font-bold text-[#FF6900] hover:text-[#e65c00] flex items-center gap-1 cursor-pointer transition"
                  >
                    <Plus size={13} strokeWidth={3} />
                    <span>{isAr ? 'إضافة حساب فرعي' : 'Add Sub'}</span>
                  </button>
                </div>

                {childrenOfSelected.length === 0 ? (
                  <div className="text-center py-8 bg-slate-50/50 rounded-[8px] border border-dashed border-gray-200 text-slate-400 text-xs">
                    <p className="font-bold">
                      {isAr
                        ? 'لا توجد حسابات فرعية مباشرة مسجلة تحت هذا الحساب'
                        : 'No sub-accounts under this node'}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      {isAr
                        ? 'يمكنك إضافة حساب فرعي بالضغط على زر "إضافة حساب فرعي"'
                        : 'You can add one using the button above'}
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-right rtl:text-right ltr:text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-100/70 border-b border-gray-200 text-slate-600 font-black">
                          <th className="py-2.5 px-3">{isAr ? 'الكود' : 'Code'}</th>
                          <th className="py-2.5 px-3">{isAr ? 'اسم الحساب' : 'Account Name'}</th>
                          <th className="py-2.5 px-3 text-center">{isAr ? 'الطبيعة' : 'Nature'}</th>
                          <th className="py-2.5 px-3 text-center">{isAr ? 'الحالة' : 'Status'}</th>
                          <th className="py-2.5 px-3 text-left rtl:text-left ltr:text-right">
                            {isAr ? 'الرصيد' : 'Balance'}
                          </th>
                          <th className="py-2.5 px-3 text-center">{isAr ? 'إجراءات' : 'Actions'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {childrenOfSelected.map((pe) => (
                          <tr
                            key={pe.id}
                            onClick={() => setSelectedId(pe.id)}
                            className="hover:bg-orange-50/50 transition cursor-pointer"
                          >
                            <td className="py-2 px-3 font-mono font-black text-slate-800">{pe.code}</td>
                            <td className="py-2 px-3 font-bold text-slate-900">
                              <div className="flex items-center gap-1.5">
                                <Folder size={14} className="text-amber-500 shrink-0" />
                                <span>{isAr ? pe.nameAr : pe.nameEn}</span>
                              </div>
                            </td>
                            <td className="py-2 px-3 text-center">
                              <span
                                className={cn(
                                  'text-[10px] font-extrabold px-2 py-0.5 rounded-[5px]',
                                  pe.nature === 'debit'
                                    ? 'bg-sky-50 text-sky-700'
                                    : 'bg-emerald-50 text-emerald-700',
                                )}
                              >
                                {pe.nature === 'debit' ? (isAr ? 'مدين' : 'Dr') : isAr ? 'دائن' : 'Cr'}
                              </span>
                            </td>
                            <td className="py-2 px-3 text-center">
                              <span
                                className={cn(
                                  'text-[10px] font-extrabold px-2 py-0.5 rounded-[5px]',
                                  pe.status === 'active'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'bg-rose-50 text-rose-700 border border-rose-200',
                                )}
                              >
                                {pe.status === 'active'
                                  ? isAr
                                    ? 'نشط'
                                    : 'Active'
                                  : isAr
                                    ? 'معطل'
                                    : 'Inactive'}
                              </span>
                            </td>
                            <td className="py-2 px-3 text-left rtl:text-left ltr:text-right font-mono font-black text-slate-900">
                              {pe.balance.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                            </td>
                            <td className="py-2 px-3 text-center" onClick={(ev) => ev.stopPropagation()}>
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  onClick={() => openEdit(pe)}
                                  className="p-1 text-sky-600 hover:bg-sky-50 rounded-[6px] transition cursor-pointer"
                                  title={isAr ? 'تعديل' : 'Edit'}
                                >
                                  <Pen size={13} />
                                </button>
                                <button
                                  onClick={() => deleteAccount(pe)}
                                  className="p-1 text-rose-600 hover:bg-rose-50 rounded-[6px] transition cursor-pointer"
                                  title={isAr ? 'حذف' : 'Delete'}
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="bg-white border border-gray-300 rounded-[12px] p-[5px] mt-[15px] shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-gray-200 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 bg-blue-50 text-blue-600 rounded-[8px]">
                      <ArrowRightLeft size={16} />
                    </span>
                    <h4 className="text-sm font-black text-slate-800">
                      {isAr
                        ? 'أحدث القيود والحركات المحاسبية على الحساب'
                        : 'Recent Journal Entries'}
                    </h4>
                  </div>
                  <span className="text-[11px] font-bold text-slate-400">
                    {isAr ? 'آخر 3 حركات' : 'Last 3 entries'}
                  </span>
                </div>
                <div className="space-y-2">
                  {recentEntries.map((pe, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-slate-50 border border-gray-200 rounded-[8px] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-black text-slate-900 bg-white border border-slate-200 px-1.5 py-0.5 rounded-[4px]">
                            {pe.docNo}
                          </span>
                          <span className="text-slate-400 text-[11px] font-bold">{pe.date}</span>
                        </div>
                        <p className="font-bold text-slate-700">{isAr ? pe.descAr : pe.descEn}</p>
                      </div>
                      <div className="flex items-center gap-3 font-mono self-end sm:self-center">
                        {pe.debit > 0 && (
                          <div className="text-right rtl:text-right ltr:text-left">
                            <span className="text-[10px] text-sky-700 font-extrabold block">
                              {isAr ? 'مدين' : 'Dr'}
                            </span>
                            <span className="font-black text-sky-900">+{pe.debit.toLocaleString()}</span>
                          </div>
                        )}
                        {pe.credit > 0 && (
                          <div className="text-right rtl:text-right ltr:text-left">
                            <span className="text-[10px] text-emerald-700 font-extrabold block">
                              {isAr ? 'دائن' : 'Cr'}
                            </span>
                            <span className="font-black text-emerald-900">
                              +{pe.credit.toLocaleString()}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="bg-white border border-gray-300 rounded-[12px] p-12 text-center text-slate-400">
              {isAr
                ? 'يرجى اختيار حساب من الشجرة لعرض تفاصيله'
                : 'Please select an account from the tree'}
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-white rounded-[12px] shadow-2xl overflow-hidden border border-gray-300 z-10"
            >
              <div className="h-[76px] px-5 bg-[#FF6900] text-white flex items-center justify-between border-b border-orange-600 rounded-t-[12px]">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <FolderTree size={20} className="text-white" />
                    <h3 className="text-base font-black text-white">
                      {editingId
                        ? isAr
                          ? 'تعديل بيانات الحساب المحاسبي'
                          : 'Edit Accounting Account'
                        : isAr
                          ? 'إضافة حساب جديد في شجرة الحسابات'
                          : 'Add New Account to Chart'}
                    </h3>
                  </div>
                  <p className="text-[11px] text-orange-50 font-bold">
                    {isAr
                      ? 'حدد كود الحساب، الاسم بالعربية والإنجليزية، وطبيعة الحساب والتبويب'
                      : 'Specify account code, name, nature, type, and ledger settings'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-1.5 hover:bg-white/20 rounded-[8px] transition text-white cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              <form
                onSubmit={submitForm}
                className="p-5 space-y-4 max-h-[calc(85vh-76px)] overflow-y-auto"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="text-xs font-bold text-slate-700 block">
                      {isAr ? 'الحساب الأب (الحساب الرئيسي)' : 'Parent Account'}
                    </label>
                    <select
                      value={formParentId}
                      onChange={(ev) => {
                        const val = ev.target.value;
                        setFormParentId(val);
                        const parent = accounts.find((a) => a.id === val);
                        if (parent) {
                          setFormType(parent.type);
                          setFormNature(parent.nature);
                          const siblingCount =
                            accounts.filter((a) => a.parentId === parent.id).length + 1;
                          setFormCode(
                            `${parent.code}${siblingCount < 10 && parent.level > 1 ? '0' : ''}${siblingCount}`,
                          );
                        }
                      }}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-300 rounded-[8px] text-xs font-bold outline-none focus:bg-white focus:border-[#FF6900] transition-all"
                    >
                      <option value="">
                        {isAr ? '-- حساب رئيسي بالمستوى الأول --' : '-- Root Main Account --'}
                      </option>
                      {accounts.map((pe) => (
                        <option key={pe.id} value={pe.id}>
                          {pe.code} - {isAr ? pe.nameAr : pe.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">
                      {isAr ? 'كود الحساب *' : 'Account Code *'}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={isAr ? 'مثال: 1204' : 'e.g. 1204'}
                      value={formCode}
                      onChange={(e) => setFormCode(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-300 rounded-[8px] text-xs font-black font-mono outline-none focus:bg-white focus:border-[#FF6900] transition-all"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">
                      {isAr ? 'تبويب الحساب الرئيسي *' : 'Account Classification *'}
                    </label>
                    <select
                      value={formType}
                      onChange={(e) => {
                        const val = e.target.value as AccountType;
                        setFormType(val);
                        setFormNature(val === 'asset' || val === 'expense' ? 'debit' : 'credit');
                      }}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-300 rounded-[8px] text-xs font-bold outline-none focus:bg-white focus:border-[#FF6900] transition-all"
                    >
                      <option value="asset">{isAr ? '1. الأصول (Assets)' : '1. Assets'}</option>
                      <option value="liability">
                        {isAr ? '2. الالتزامات (Liabilities)' : '2. Liabilities'}
                      </option>
                      <option value="equity">{isAr ? '3. حقوق الملكية (Equity)' : '3. Equity'}</option>
                      <option value="revenue">{isAr ? '4. الإيرادات (Revenues)' : '4. Revenues'}</option>
                      <option value="expense">{isAr ? '5. المصروفات (Expenses)' : '5. Expenses'}</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">
                      {isAr ? 'اسم الحساب بالعربية *' : 'Account Name (Arabic) *'}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={isAr ? 'مثال: نقدية بالفيزا والمحافظ' : 'e.g. Cash in POS'}
                      value={formNameAr}
                      onChange={(e) => setFormNameAr(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-300 rounded-[8px] text-xs font-bold outline-none focus:bg-white focus:border-[#FF6900] transition-all"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">
                      {isAr ? 'اسم الحساب بالإنجليزية' : 'Account Name (English)'}
                    </label>
                    <input
                      type="text"
                      placeholder={isAr ? 'مثال: Cash in POS & Wallets' : 'e.g. Cash in POS'}
                      value={formNameEn}
                      onChange={(e) => setFormNameEn(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-300 rounded-[8px] text-xs font-bold outline-none focus:bg-white focus:border-[#FF6900] transition-all"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">
                      {isAr ? 'طبيعة الحساب المحاسبية *' : 'Account Nature *'}
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setFormNature('debit')}
                        className={cn(
                          'py-2 px-3 rounded-[8px] text-xs font-bold border flex items-center justify-center gap-1 transition cursor-pointer',
                          formNature === 'debit'
                            ? 'bg-sky-500 text-white border-sky-600 shadow-xs'
                            : 'bg-slate-50 text-slate-600 border-gray-300 hover:bg-slate-100',
                        )}
                      >
                        <TrendingUp size={13} />
                        <span>{isAr ? 'مدين (Debit)' : 'Debit'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormNature('credit')}
                        className={cn(
                          'py-2 px-3 rounded-[8px] text-xs font-bold border flex items-center justify-center gap-1 transition cursor-pointer',
                          formNature === 'credit'
                            ? 'bg-emerald-500 text-white border-emerald-600 shadow-xs'
                            : 'bg-slate-50 text-slate-600 border-gray-300 hover:bg-slate-100',
                        )}
                      >
                        <TrendingDown size={13} />
                        <span>{isAr ? 'دائن (Credit)' : 'Credit'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">
                      {isAr ? 'رصيد أول المدة' : 'Opening Balance'}
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        value={formBalance}
                        onChange={(e) => setFormBalance(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-300 rounded-[8px] text-xs font-black font-mono outline-none focus:bg-white focus:border-[#FF6900] transition-all"
                      />
                      <span className="absolute left-3 rtl:left-auto rtl:right-auto rtl:left-3 top-2.5 text-xs text-slate-400 font-bold">
                        {formCurrency}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="p-3 bg-slate-50 border border-gray-200 rounded-[8px] flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-800">
                        {isAr ? 'حساب تحليلي فرعي (يقبل قيود)' : 'Transactional Leaf Account'}
                      </p>
                      <p className="text-[10.5px] text-slate-400">
                        {isAr
                          ? 'يتم إجراء القيود اليومية مباشرة عليه'
                          : 'Can register journal transactions'}
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={formIsLeaf}
                      onChange={(e) => setFormIsLeaf(e.target.checked)}
                      className="w-4 h-4 text-[#FF6900] accent-[#FF6900] rounded cursor-pointer"
                    />
                  </div>
                  <div className="p-3 bg-slate-50 border border-gray-200 rounded-[8px] flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-800">
                        {isAr ? 'ربط بمراكز التكلفة' : 'Link with Cost Centers'}
                      </p>
                      <p className="text-[10.5px] text-slate-400">
                        {isAr
                          ? 'يتطلب تحديد مركز تكلفة عند التوجيه'
                          : 'Requires cost center upon voucher'}
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={formCostCenter}
                      onChange={(e) => setFormCostCenter(e.target.checked)}
                      className="w-4 h-4 text-[#FF6900] accent-[#FF6900] rounded cursor-pointer"
                    />
                  </div>
                </div>

                <div className="space-y-1.5 pt-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    {isAr ? 'حالة الحساب *' : 'Account Status *'}
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setFormStatus('active')}
                      className={cn(
                        'py-2 px-3 rounded-[8px] text-xs font-bold border flex items-center justify-center gap-1.5 transition cursor-pointer',
                        formStatus === 'active'
                          ? 'bg-emerald-500 text-white border-emerald-600 shadow-xs'
                          : 'bg-slate-50 text-slate-600 border-gray-300 hover:bg-slate-100',
                      )}
                    >
                      <CircleCheck size={14} />
                      <span>{isAr ? 'نشط' : 'Active'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormStatus('inactive')}
                      className={cn(
                        'py-2 px-3 rounded-[8px] text-xs font-bold border flex items-center justify-center gap-1.5 transition cursor-pointer',
                        formStatus === 'inactive'
                          ? 'bg-rose-500 text-white border-rose-600 shadow-xs'
                          : 'bg-slate-50 text-slate-600 border-gray-300 hover:bg-slate-100',
                      )}
                    >
                      <CircleX size={14} />
                      <span>{isAr ? 'غير نشط' : 'Inactive'}</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">
                    {isAr ? 'ملاحظات وتوضيح الحساب' : 'Account Notes & Description'}
                  </label>
                  <textarea
                    rows={2}
                    placeholder={
                      isAr ? 'أضف وصفاً أو إرشادات توجيه للحساب...' : 'Add description or guidance...'
                    }
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-300 rounded-[8px] text-xs font-bold outline-none focus:bg-white focus:border-[#FF6900] transition-all resize-none"
                  />
                </div>

                <div className="flex gap-3 pt-3 border-t border-gray-100">
                  <button
                    type="submit"
                    className="flex-1 py-2.5 px-4 bg-[#FF6900] hover:bg-[#e65c00] text-white text-xs font-black rounded-[8px] shadow-md transition cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Check size={16} />
                    <span>
                      {editingId
                        ? isAr
                          ? 'حفظ التعديلات'
                          : 'Save Changes'
                        : isAr
                          ? 'إضافة الحساب'
                          : 'Add Account'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="py-2.5 px-5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black rounded-[8px] border border-gray-300 transition cursor-pointer"
                  >
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
