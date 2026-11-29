import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Plus,
  Search,
  Printer,
  Trash2,
  RefreshCw,
  ChevronUp,
  ChevronDown,
  X,
  Check,
  CircleX,
  Banknote,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

type Lang = 'ar' | 'en';

type EntryType = 'manual' | 'sales' | 'purchases' | 'expenses' | 'salaries' | 'depreciation' | 'settlement';
type EntryStatus = 'posted' | 'draft';

type JournalLine = {
  id: string;
  accountCode: string;
  accountName: string;
  lineMemo: string;
  debit: number;
  credit: number;
};

type JournalEntry = {
  id: string;
  entryNumber: string;
  date: string;
  branch: string;
  entryType: EntryType | string;
  referenceNo: string;
  description: string;
  createdBy: string;
  status: EntryStatus;
  totalAmount: number;
  lines: JournalLine[];
};

type AccountOption = { code: string; name: string };

const BRANCHES: string[] = [
  "كل الفروع",
  "المسرح الرومانى",
  "فرع النزهة",
  "فرع المعادي",
  "فرع مصر الجديدة"
];

const ACCOUNT_OPTIONS: AccountOption[] = [
  {
    code: "1101",
    name: "الأصول الثابتة (سيارات / مباني)"
  },
  {
    code: "1201",
    name: "الصندوق والخزائن النقدية الرئيسية"
  },
  {
    code: "1202",
    name: "البنك الأهلي المصري - حساب جاري"
  },
  {
    code: "1203",
    name: "بنك CIB - حساب الشركات"
  },
  {
    code: "1204",
    name: "العملاء والمدينون"
  },
  {
    code: "1205",
    name: "مخزون بضاعة أول المدة"
  },
  {
    code: "1206",
    name: "مخزون البضاعة بالمستودعات والمعارض"
  },
  {
    code: "2101",
    name: "الموردون والدائنون"
  },
  {
    code: "2102",
    name: "أوراق الدفع والشيكات المصدرة"
  },
  {
    code: "2103",
    name: "مصلحة الضرائب والقيمة المضافة"
  },
  {
    code: "3101",
    name: "رأس المال المدفوع"
  },
  {
    code: "3102",
    name: "الأرباح والخسائر المرحلة"
  },
  {
    code: "4101",
    name: "إيرادات المبيعات النقدية"
  },
  {
    code: "4102",
    name: "إيرادات المبيعات الآجلة"
  },
  {
    code: "4103",
    name: "مردودات ومسموحات المبيعات"
  },
  {
    code: "5101",
    name: "تكلفة البضاعة المباعة (المشتريات)"
  },
  {
    code: "5201",
    name: "مصروفات الإيجار"
  },
  {
    code: "5202",
    name: "مصروفات الرواتب والأجور"
  },
  {
    code: "5203",
    name: "مصروفات الكهرباء والمياه والمرافق"
  },
  {
    code: "5204",
    name: "مصروفات النثريات والضيافة والنظافة"
  },
  {
    code: "5205",
    name: "مصروفات الدعاية والإعلان والتسويق"
  },
  {
    code: "5206",
    name: "مصروفات الصيانة والتجهيزات"
  }
];

const INITIAL_ENTRIES: JournalEntry[] = [
  {
    id: "JE-2026-001",
    entryNumber: "JV-2026-0089",
    date: "2026-09-03",
    branch: "المسرح الرومانى",
    entryType: "sales",
    referenceNo: "INV-2026-1045",
    description: "قيد مبيعات نقدية وفيزا لنقاط البيع وردية صباحية",
    createdBy: "أحمد علي",
    status: "posted",
    totalAmount: 24700,
    lines: [
      {
        id: "L-1",
        accountCode: "1201",
        accountName: "الصندوق والخزائن النقدية الرئيسية",
        lineMemo: "تحصيل كاش نقاط البيع",
        debit: 18500,
        credit: 0
      },
      {
        id: "L-2",
        accountCode: "1203",
        accountName: "بنك CIB - حساب الشركات",
        lineMemo: "مبيعات شبكة فيزا POS",
        debit: 6200,
        credit: 0
      },
      {
        id: "L-3",
        accountCode: "4101",
        accountName: "إيرادات المبيعات النقدية",
        lineMemo: "إجمالي المبيعات المحققة",
        debit: 0,
        credit: 24700
      }
    ]
  },
  {
    id: "JE-2026-002",
    entryNumber: "JV-2026-0090",
    date: "2026-09-03",
    branch: "فرع النزهة",
    entryType: "expenses",
    referenceNo: "EXP-502",
    description: "سداد فاتورة كهرباء الفرع نقداً من الخزينة",
    createdBy: "محمد هاني",
    status: "posted",
    totalAmount: 4200,
    lines: [
      {
        id: "L-4",
        accountCode: "5203",
        accountName: "مصروفات الكهرباء والمياه والمرافق",
        lineMemo: "فاتورة كهرباء فرع النزهة",
        debit: 4200,
        credit: 0
      },
      {
        id: "L-5",
        accountCode: "1201",
        accountName: "الصندوق والخزائن النقدية الرئيسية",
        lineMemo: "صرف نقدي من الخزينة",
        debit: 0,
        credit: 4200
      }
    ]
  },
  {
    id: "JE-2026-003",
    entryNumber: "JV-2026-0091",
    date: "2026-09-02",
    branch: "المسرح الرومانى",
    entryType: "purchases",
    referenceNo: "PO-2026-044",
    description: "فاتورة توريد بضاعة ملابس شتوية من مصنع النيل للغزل",
    createdBy: "سارة أحمد",
    status: "posted",
    totalAmount: 58000,
    lines: [
      {
        id: "L-6",
        accountCode: "1206",
        accountName: "مخزون البضاعة بالمستودعات والمعارض",
        lineMemo: "إضافة بضاعة ملابس للمخزن",
        debit: 58000,
        credit: 0
      },
      {
        id: "L-7",
        accountCode: "2101",
        accountName: "الموردون والدائنون",
        lineMemo: "استحقاق مصنع النيل للغزل",
        debit: 0,
        credit: 58000
      }
    ]
  },
  {
    id: "JE-2026-004",
    entryNumber: "JV-2026-0092",
    date: "2026-09-02",
    branch: "فرع مصر الجديدة",
    entryType: "salaries",
    referenceNo: "SAL-08-2026",
    description: "استحقاق رواتب موظفي فرع مصر الجديدة عن شهر أغسطس",
    createdBy: "محمود كمال",
    status: "posted",
    totalAmount: 32000,
    lines: [
      {
        id: "L-8",
        accountCode: "5202",
        accountName: "مصروفات الرواتب والأجور",
        lineMemo: "رواتب موظفي الفرع",
        debit: 32000,
        credit: 0
      },
      {
        id: "L-9",
        accountCode: "1202",
        accountName: "البنك الأهلي المصري - حساب جاري",
        lineMemo: "تحويلات رواتب لحسابات الموظفين",
        debit: 0,
        credit: 32000
      }
    ]
  },
  {
    id: "JE-2026-005",
    entryNumber: "JV-2026-0093",
    date: "2026-09-01",
    branch: "فرع المعادي",
    entryType: "manual",
    referenceNo: "MEMO-99",
    description: "قيد تسوية فروق جرد مخزني وتسوية نقدية مؤقتة",
    createdBy: "كريم حسن",
    status: "draft",
    totalAmount: 1850,
    lines: [
      {
        id: "L-10",
        accountCode: "5206",
        accountName: "مصروفات الصيانة والتجهيزات",
        lineMemo: "تسوية فواتير صيانة طارئة",
        debit: 1850,
        credit: 0
      },
      {
        id: "L-11",
        accountCode: "1201",
        accountName: "الصندوق والخزائن النقدية الرئيسية",
        lineMemo: "عهدة الكاشير المؤقتة",
        debit: 0,
        credit: 1850
      }
    ]
  }
];

const EMPTY_LINES: JournalLine[] = [
  {
    id: '1',
    accountCode: '1201',
    accountName: 'الصندوق والخزائن النقدية الرئيسية',
    lineMemo: '',
    debit: 0,
    credit: 0,
  },
  {
    id: '2',
    accountCode: '4101',
    accountName: 'إيرادات المبيعات النقدية',
    lineMemo: '',
    debit: 0,
    credit: 0,
  },
];

export function JournalEntriesTab({ lang }: { lang: Lang }) {
  const isAr = lang === 'ar';
  const [entries, setEntries] = useState<JournalEntry[]>(INITIAL_ENTRIES);
  const [search, setSearch] = useState('');
  const [branch, setBranch] = useState('كل الفروع');
  const [entryTypeFilter, setEntryTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFrom] = useState('');
  const [dateTo] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [formBranch, setFormBranch] = useState('المسرح الرومانى');
  const [formDate, setFormDate] = useState(new Date().toISOString().split('T')[0]);
  const [formType, setFormType] = useState<string>('manual');
  const [formRef, setFormRef] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formLines, setFormLines] = useState<JournalLine[]>(EMPTY_LINES);
  const [printEntry, setPrintEntry] = useState<JournalEntry | null>(null);

  const filtered = useMemo(
    () =>
      entries.filter((row) => {
        if (branch !== 'كل الفروع' && row.branch !== branch) return false;
        if (entryTypeFilter !== 'all' && row.entryType !== entryTypeFilter) return false;
        if (statusFilter !== 'all' && row.status !== statusFilter) return false;
        if (dateFrom && row.date < dateFrom) return false;
        if (dateTo && row.date > dateTo) return false;
        if (search) {
          const q = search.toLowerCase();
          const headerHit =
            row.entryNumber.toLowerCase().includes(q) ||
            row.description.toLowerCase().includes(q) ||
            row.referenceNo.toLowerCase().includes(q) ||
            row.createdBy.toLowerCase().includes(q) ||
            row.branch.toLowerCase().includes(q);
          const lineHit = row.lines.some(
            (ln) =>
              ln.accountCode.toLowerCase().includes(q) ||
              ln.accountName.toLowerCase().includes(q) ||
              ln.lineMemo.toLowerCase().includes(q),
          );
          if (!headerHit && !lineHit) return false;
        }
        return true;
      }),
    [entries, branch, entryTypeFilter, statusFilter, dateFrom, dateTo, search],
  );

  const stats = useMemo(() => {
    const totalCount = filtered.length;
    const totalDebit = filtered.reduce((sum, e) => sum + e.lines.reduce((s, l) => s + l.debit, 0), 0);
    const totalCredit = filtered.reduce((sum, e) => sum + e.lines.reduce((s, l) => s + l.credit, 0), 0);
    const postedCount = filtered.filter((e) => e.status === 'posted').length;
    const draftCount = filtered.filter((e) => e.status === 'draft').length;
    return { totalCount, totalDebit, totalCredit, postedCount, draftCount };
  }, [filtered]);

  const linesDebit = useMemo(
    () => formLines.reduce((sum, l) => sum + (Number(l.debit) || 0), 0),
    [formLines],
  );
  const linesCredit = useMemo(
    () => formLines.reduce((sum, l) => sum + (Number(l.credit) || 0), 0),
    [formLines],
  );
  const imbalance = linesDebit - linesCredit;
  const isBalanced = Math.abs(imbalance) < 0.001 && linesDebit > 0;

  const addLine = () => {
    setFormLines([
      ...formLines,
      {
        id: Date.now().toString(),
        accountCode: ACCOUNT_OPTIONS[0].code,
        accountName: ACCOUNT_OPTIONS[0].name,
        lineMemo: '',
        debit: 0,
        credit: 0,
      },
    ]);
  };

  const removeLine = (index: number) => {
    if (formLines.length <= 2) return;
    setFormLines(formLines.filter((_, i) => i !== index));
  };

  const updateLine = (index: number, field: keyof JournalLine, value: string | number) => {
    const next = [...formLines];
    if (field === 'accountCode') {
      const acc = ACCOUNT_OPTIONS.find((a) => a.code === value);
      next[index].accountCode = String(value);
      if (acc) next[index].accountName = acc.name;
    } else {
      (next[index] as Record<string, unknown>)[field] = value;
    }
    setFormLines(next);
  };

  const resetForm = () => {
    setFormDesc('');
    setFormRef('');
    setFormLines([
      {
        id: '1',
        accountCode: '1201',
        accountName: 'الصندوق والخزائن النقدية الرئيسية',
        lineMemo: '',
        debit: 0,
        credit: 0,
      },
      {
        id: '2',
        accountCode: '4101',
        accountName: 'إيرادات المبيعات النقدية',
        lineMemo: '',
        debit: 0,
        credit: 0,
      },
    ]);
  };

  const saveEntry = (status: EntryStatus) => {
    if (!formDesc.trim()) {
      alert(isAr ? 'يرجى إدخال بيان القيد العام' : 'Please enter general entry description');
      return;
    }
    if (status === 'posted' && !isBalanced) {
      alert(
        isAr
          ? 'لا يمكن ترحيل قيد غير متزن (المدين يجب أن يساوي الدائن)'
          : 'Cannot post unbalanced journal entry',
      );
      return;
    }
    const entry: JournalEntry = {
      id: `JE-${Date.now()}`,
      entryNumber: `JV-2026-00${entries.length + 90}`,
      date: formDate,
      branch: formBranch,
      entryType: formType,
      referenceNo: formRef || `REF-${Math.floor(1000 + Math.random() * 9000)}`,
      description: formDesc,
      createdBy: 'أحمد علي',
      status,
      totalAmount: Math.max(linesDebit, linesCredit),
      lines: formLines.map((l) => ({
        ...l,
        debit: Number(l.debit) || 0,
        credit: Number(l.credit) || 0,
      })),
    };
    setEntries([entry, ...entries]);
    setModalOpen(false);
    resetForm();
  };

  const deleteEntry = (id: string) => {
    if (
      confirm(isAr ? 'هل أنت متأكد من حذف هذا القيد؟' : 'Are you sure you want to delete this entry?')
    ) {
      setEntries(entries.filter((e) => e.id !== id));
    }
  };

  const togglePost = (id: string) => {
    setEntries(
      entries.map((e) => {
        if (e.id === id) {
          return { ...e, status: e.status === 'posted' ? 'draft' : 'posted' };
        }
        return e;
      }),
    );
  };

  const typeLabel = (t: string) =>
    (
      ({
        manual: isAr ? 'قيد يدوي عام' : 'Manual Entry',
        sales: isAr ? 'قيد مبيعات آلي' : 'Sales Auto',
        purchases: isAr ? 'قيد مشتريات وتوريد' : 'Purchases Auto',
        expenses: isAr ? 'قيد مصروفات وتشغيل' : 'Expenses Auto',
        salaries: isAr ? 'قيد رواتب واستحقاق' : 'Salaries Auto',
        depreciation: isAr ? 'قيد إهلاك أصول' : 'Depreciation',
        settlement: isAr ? 'قيد تسوية وتعديل' : 'Settlement',
      }) as Record<string, string>
    )[t] || t;

  return (
    <div
      className={cn('space-y-4 flex-1', isAr ? 'rtl font-[Cairo]' : 'ltr')}
      dir={isAr ? 'rtl' : 'ltr'}
    >
      <div className="bg-white shadow-xs border border-gray-300 rounded-[12px] h-[76px] pt-[9px] pb-[9px] px-[12px] my-0 -mx-[8px]">
        <div className="flex items-center justify-between h-full gap-4">
          <div className="space-y-0.5 overflow-hidden text-left rtl:text-right">
            <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate">
              <BookOpen className="w-5 h-5 text-[#FF6900] shrink-0" />
              <span className="truncate">{isAr ? 'القيود اليومية' : 'Journal Entries'}</span>
            </h2>
            <p className="text-[10px] sm:text-xs text-slate-500 truncate">
              {isAr
                ? 'إدخال وعرض وتدقيق القيود اليومية المحاسبية العامة والآلية'
                : 'Enter, review and manage general and automated journal entries'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="px-4 h-[36px] bg-[#FF6900] hover:bg-[#e05d00] text-white rounded-[8px] text-xs font-black flex items-center gap-1.5 transition cursor-pointer shadow-xs shrink-0"
          >
            <Plus size={16} strokeWidth={3} />
            <span className="whitespace-nowrap">
              {isAr ? 'إضافة قيد يومية جديد' : 'New Journal Entry'}
            </span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="bg-white p-3 rounded-[10px] border border-gray-200 shadow-2xs">
          <div className="flex items-center justify-between text-gray-500 mb-1">
            <span className="text-[10px] font-bold">{isAr ? 'إجمالي القيود' : 'Total Entries'}</span>
            <BookOpen size={14} className="text-[#FF6900]" />
          </div>
          <div className="text-base font-black text-slate-900 font-mono">
            {stats.totalCount}{' '}
            <span className="text-[9px] text-gray-400">{isAr ? 'قيد' : 'entries'}</span>
          </div>
        </div>
        <div className="bg-white p-3 rounded-[10px] border border-gray-200 shadow-2xs">
          <div className="flex items-center justify-between text-gray-500 mb-1">
            <span className="text-[10px] font-bold">{isAr ? 'إجمالي المدين' : 'Total Debits'}</span>
            <Banknote size={14} className="text-emerald-500" />
          </div>
          <div className="text-base font-black text-emerald-700 font-mono">
            {stats.totalDebit.toLocaleString()}{' '}
            <span className="text-[9px] text-gray-400">ج.م</span>
          </div>
        </div>
        <div className="bg-white p-3 rounded-[10px] border border-gray-200 shadow-2xs">
          <div className="flex items-center justify-between text-gray-500 mb-1">
            <span className="text-[10px] font-bold">{isAr ? 'إجمالي الدائن' : 'Total Credits'}</span>
            <Banknote size={14} className="text-blue-500" />
          </div>
          <div className="text-base font-black text-blue-700 font-mono">
            {stats.totalCredit.toLocaleString()}{' '}
            <span className="text-[9px] text-gray-400">ج.م</span>
          </div>
        </div>
        <div className="bg-white p-3 rounded-[10px] border border-gray-200 shadow-2xs">
          <div className="flex items-center justify-between text-gray-500 mb-1">
            <span className="text-[10px] font-bold">{isAr ? 'مرحل / مسودة' : 'Posted / Draft'}</span>
            <RefreshCw size={14} className="text-purple-500" />
          </div>
          <div className="text-xs font-black text-slate-800 font-mono flex items-center gap-2">
            <span className="text-emerald-700 font-bold">
              {stats.postedCount} {isAr ? 'مرحل' : 'posted'}
            </span>
            <span className="text-gray-300">|</span>
            <span className="text-amber-700 font-bold">
              {stats.draftCount} {isAr ? 'مسودة' : 'draft'}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-white p-3 rounded-[10px] border border-gray-200 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2.5">
          <div className="relative md:col-span-2">
            <Search
              size={14}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 rtl:right-3 rtl:left-auto ltr:left-3 ltr:right-auto"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isAr
                  ? 'بحث برقم القيد، البيان، المرجع، الحساب...'
                  : 'Search by JV #, memo, ref, account...'
              }
              className="w-full bg-slate-50 border border-gray-300 rounded-[8px] py-1.5 px-8 text-xs outline-none focus:border-[#FF6900] font-medium"
            />
          </div>
          <div>
            <select
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              className="w-full bg-slate-50 border border-gray-300 rounded-[8px] py-1.5 px-2.5 text-xs font-bold text-slate-700 outline-none focus:border-[#FF6900]"
            >
              {BRANCHES.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
          <div>
            <select
              value={entryTypeFilter}
              onChange={(e) => setEntryTypeFilter(e.target.value)}
              className="w-full bg-slate-50 border border-gray-300 rounded-[8px] py-1.5 px-2.5 text-xs font-bold text-slate-700 outline-none focus:border-[#FF6900]"
            >
              <option value="all">{isAr ? 'كل أنواع القيود' : 'All Entry Types'}</option>
              <option value="manual">{isAr ? 'قيود يدوية' : 'Manual'}</option>
              <option value="sales">{isAr ? 'مبيعات' : 'Sales'}</option>
              <option value="purchases">{isAr ? 'مشتريات' : 'Purchases'}</option>
              <option value="expenses">{isAr ? 'مصروفات' : 'Expenses'}</option>
              <option value="salaries">{isAr ? 'رواتب' : 'Salaries'}</option>
              <option value="settlement">{isAr ? 'تسويات' : 'Settlements'}</option>
            </select>
          </div>
          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full bg-slate-50 border border-gray-300 rounded-[8px] py-1.5 px-2.5 text-xs font-bold text-slate-700 outline-none focus:border-[#FF6900]"
            >
              <option value="all">{isAr ? 'كل الحالات' : 'All Statuses'}</option>
              <option value="posted">{isAr ? 'مرحل' : 'Posted'}</option>
              <option value="draft">{isAr ? 'مسودة' : 'Draft'}</option>
            </select>
          </div>
        </div>
      </div>

      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="bg-white p-8 rounded-[12px] border border-gray-200 text-center text-gray-400">
            {isAr
              ? 'لا توجد قيود يومية مطابقة لخيارات البحث المحددة'
              : 'No journal entries match your filters'}
          </div>
        ) : (
          filtered.map((row) => {
            const open = expandedId === row.id;
            const rowDebit = row.lines.reduce((s, l) => s + l.debit, 0);
            const rowCredit = row.lines.reduce((s, l) => s + l.credit, 0);
            return (
              <div
                key={row.id}
                className="bg-white border border-gray-200 hover:border-orange-300 rounded-[10px] shadow-2xs overflow-hidden transition-all"
              >
                <div
                  onClick={() => setExpandedId(open ? null : row.id)}
                  className="p-3 px-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 cursor-pointer bg-slate-50/50 hover:bg-slate-50 transition"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-orange-100 text-[#FF6900] flex items-center justify-center font-bold text-xs shrink-0 font-mono">
                      {row.entryNumber.slice(-3)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-black text-slate-900 text-xs">
                          {row.entryNumber}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-slate-200 text-slate-800 font-bold">
                          {typeLabel(row.entryType)}
                        </span>
                        <span className="text-[10px] font-mono text-gray-500">{row.date}</span>
                      </div>
                      <p className="text-xs font-bold text-slate-700 mt-0.5">{row.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end">
                    <div className="text-left rtl:text-right font-mono">
                      <span className="text-[10px] text-gray-400 block">
                        {isAr ? 'قيمة القيد:' : 'Total:'}
                      </span>
                      <span className="font-black text-slate-900 text-xs">
                        {row.totalAmount.toLocaleString()} ج.م
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          'px-2.5 py-0.5 rounded-full text-[10px] font-black',
                          row.status === 'posted'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-amber-100 text-amber-800 border border-amber-300',
                        )}
                      >
                        {row.status === 'posted'
                          ? isAr
                            ? 'مرحل'
                            : 'Posted'
                          : isAr
                            ? 'مسودة'
                            : 'Draft'}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPrintEntry(row);
                        }}
                        title={isAr ? 'طباعة سند القيد' : 'Print Voucher'}
                        className="p-1.5 hover:bg-slate-200 rounded text-slate-600 transition"
                      >
                        <Printer size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          togglePost(row.id);
                        }}
                        title={
                          row.status === 'posted'
                            ? isAr
                              ? 'إلغاء الترحيل إلى مسودة'
                              : 'Unpost to Draft'
                            : isAr
                              ? 'ترحيل القيد'
                              : 'Post Entry'
                        }
                        className="p-1.5 hover:bg-slate-200 rounded text-slate-600 transition"
                      >
                        <RefreshCw size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteEntry(row.id);
                        }}
                        title={isAr ? 'حذف القيد' : 'Delete'}
                        className="p-1.5 hover:bg-red-100 text-red-500 rounded transition"
                      >
                        <Trash2 size={14} />
                      </button>
                      <div className="p-1 text-slate-400">
                        {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </div>
                    </div>
                  </div>
                </div>
                <AnimatePresence>
                  {open && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="border-t border-gray-200 p-3 bg-white"
                    >
                      <div className="flex items-center justify-between text-[11px] text-gray-500 mb-2 font-bold">
                        <span>
                          {isAr
                            ? `الفرع: ${row.branch} | المرجع: ${row.referenceNo} | المدخل: ${row.createdBy}`
                            : `Branch: ${row.branch} | Ref: ${row.referenceNo}`}
                        </span>
                        <span>
                          {isAr
                            ? `أطراف القيد (${row.lines.length} أسطر)`
                            : `Lines (${row.lines.length})`}
                        </span>
                      </div>
                      <table className="w-full text-right rtl:text-right ltr:text-left text-xs border border-gray-200 rounded overflow-hidden">
                        <thead>
                          <tr className="bg-slate-100 text-slate-700 font-black text-[11px]">
                            <th className="p-2 px-3">{isAr ? 'رمز الحساب' : 'Code'}</th>
                            <th className="p-2 px-3">
                              {isAr ? 'اسم الحساب المحاسبي' : 'Account Name'}
                            </th>
                            <th className="p-2 px-3">
                              {isAr ? 'بيان السطر / الشرح' : 'Line Memo'}
                            </th>
                            <th className="p-2 px-3 text-center">
                              {isAr ? 'مدين (Debit)' : 'Debit'}
                            </th>
                            <th className="p-2 px-3 text-center">
                              {isAr ? 'دائن (Credit)' : 'Credit'}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {row.lines.map((ln) => (
                            <tr key={ln.id} className="hover:bg-slate-50/70">
                              <td className="p-2 px-3 font-mono font-bold text-slate-700 text-[11px]">
                                {ln.accountCode}
                              </td>
                              <td className="p-2 px-3 font-bold text-slate-900">{ln.accountName}</td>
                              <td className="p-2 px-3 text-slate-600 text-[11px]">
                                {ln.lineMemo || '-'}
                              </td>
                              <td className="p-2 px-3 text-center font-mono font-black text-emerald-700">
                                {ln.debit > 0 ? ln.debit.toLocaleString() : '-'}
                              </td>
                              <td className="p-2 px-3 text-center font-mono font-black text-blue-700">
                                {ln.credit > 0 ? ln.credit.toLocaleString() : '-'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr className="bg-slate-100/90 font-black border-t border-gray-200">
                            <td
                              colSpan={3}
                              className="p-2 px-3 text-right rtl:text-right ltr:text-left"
                            >
                              {isAr ? 'إجمالي توازن القيد:' : 'Total Balance:'}
                            </td>
                            <td className="p-2 px-3 text-center font-mono font-black text-emerald-800">
                              {rowDebit.toLocaleString()}
                            </td>
                            <td className="p-2 px-3 text-center font-mono font-black text-blue-800">
                              {rowCredit.toLocaleString()}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })
        )}
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs"
          dir={isAr ? 'rtl' : 'ltr'}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-[12px] shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[95vh] border border-gray-200"
          >
            <div className="px-5 py-3 bg-[#FF6900] text-white flex items-center justify-between border-b border-orange-600 rounded-t-[12px] h-[58px]">
              <div className="flex items-center gap-2.5">
                <BookOpen size={20} />
                <span className="font-bold text-sm sm:text-base">
                  {isAr ? 'إضافة قيد يومية محاسبي جديد' : 'New Journal Entry'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-white hover:bg-white/20 p-1.5 rounded cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-4 flex-1 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-[10px] border border-gray-200">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    {isAr ? 'تاريخ القيد:' : 'Entry Date:'}
                  </label>
                  <input
                    type="date"
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full bg-white border border-gray-300 rounded p-1.5 text-xs font-mono font-bold outline-none focus:border-[#FF6900]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    {isAr ? 'الفرع:' : 'Branch:'}
                  </label>
                  <select
                    value={formBranch}
                    onChange={(e) => setFormBranch(e.target.value)}
                    className="w-full bg-white border border-gray-300 rounded p-1.5 text-xs font-bold outline-none focus:border-[#FF6900]"
                  >
                    {BRANCHES.filter((b) => b !== 'كل الفروع').map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    {isAr ? 'نوع القيد:' : 'Entry Type:'}
                  </label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value)}
                    className="w-full bg-white border border-gray-300 rounded p-1.5 text-xs font-bold outline-none focus:border-[#FF6900]"
                  >
                    <option value="manual">{isAr ? 'قيد يدوي عام' : 'Manual'}</option>
                    <option value="sales">{isAr ? 'مبيعات' : 'Sales'}</option>
                    <option value="purchases">{isAr ? 'مشتريات' : 'Purchases'}</option>
                    <option value="expenses">{isAr ? 'مصروفات' : 'Expenses'}</option>
                    <option value="salaries">{isAr ? 'رواتب' : 'Salaries'}</option>
                    <option value="settlement">{isAr ? 'تسويات' : 'Settlement'}</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    {isAr ? 'رقم المرجع / المستند:' : 'Reference #:'}
                  </label>
                  <input
                    type="text"
                    value={formRef}
                    onChange={(e) => setFormRef(e.target.value)}
                    placeholder="مثال: INV-1045 / MEMO-01"
                    className="w-full bg-white border border-gray-300 rounded p-1.5 text-xs outline-none focus:border-[#FF6900]"
                  />
                </div>
                <div className="sm:col-span-2 md:col-span-4">
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    {isAr ? 'البيان العام للقيد:' : 'General Description / Memo:'}
                  </label>
                  <input
                    type="text"
                    required
                    value={formDesc}
                    onChange={(e) => setFormDesc(e.target.value)}
                    placeholder={
                      isAr
                        ? 'شرح وافٍ لسبب إنشاء القيد المحاسبي...'
                        : 'Detailed memo of the journal entry...'
                    }
                    className="w-full bg-white border border-gray-300 rounded p-2 text-xs font-medium outline-none focus:border-[#FF6900]"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 text-xs">
                    {isAr
                      ? 'أطراف وحسابات القيد (المدين والدائن):'
                      : 'Journal Lines (Debits & Credits):'}
                  </span>
                  <button
                    type="button"
                    onClick={addLine}
                    className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded flex items-center gap-1 text-[11px] cursor-pointer"
                  >
                    <Plus size={12} />
                    <span>{isAr ? 'إضافة سطر حساب' : 'Add Line'}</span>
                  </button>
                </div>
                <div className="border border-gray-200 rounded-[8px] overflow-hidden">
                  <table className="w-full text-right rtl:text-right ltr:text-left text-xs">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 font-bold text-[11px]">
                        <th className="p-2 px-3 w-2/5">{isAr ? 'الحساب المحاسبي' : 'Account'}</th>
                        <th className="p-2 px-3 w-1/4">{isAr ? 'بيان السطر' : 'Line Memo'}</th>
                        <th className="p-2 px-3 text-center w-1/6">{isAr ? 'مدين' : 'Debit'}</th>
                        <th className="p-2 px-3 text-center w-1/6">{isAr ? 'دائن' : 'Credit'}</th>
                        <th className="p-2 px-2 text-center w-10" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {formLines.map((ln, idx) => (
                        <tr key={ln.id}>
                          <td className="p-2 px-3">
                            <select
                              value={ln.accountCode}
                              onChange={(e) => updateLine(idx, 'accountCode', e.target.value)}
                              className="w-full bg-slate-50 border border-gray-300 rounded p-1.5 text-xs font-bold text-slate-800 outline-none focus:border-[#FF6900]"
                            >
                              {ACCOUNT_OPTIONS.map((a) => (
                                <option key={a.code} value={a.code}>
                                  {a.code} - {a.name}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="p-2 px-3">
                            <input
                              type="text"
                              value={ln.lineMemo}
                              onChange={(e) => updateLine(idx, 'lineMemo', e.target.value)}
                              placeholder={isAr ? 'بيان اختياري' : 'Optional memo'}
                              className="w-full bg-white border border-gray-300 rounded p-1.5 text-xs outline-none focus:border-[#FF6900]"
                            />
                          </td>
                          <td className="p-2 px-3">
                            <input
                              type="number"
                              min="0"
                              step="any"
                              value={ln.debit || ''}
                              onChange={(e) =>
                                updateLine(idx, 'debit', parseFloat(e.target.value) || 0)
                              }
                              placeholder="0.00"
                              className="w-full bg-white border border-gray-300 rounded p-1.5 text-xs font-mono font-black text-emerald-700 text-center outline-none focus:border-emerald-500"
                            />
                          </td>
                          <td className="p-2 px-3">
                            <input
                              type="number"
                              min="0"
                              step="any"
                              value={ln.credit || ''}
                              onChange={(e) =>
                                updateLine(idx, 'credit', parseFloat(e.target.value) || 0)
                              }
                              placeholder="0.00"
                              className="w-full bg-white border border-gray-300 rounded p-1.5 text-xs font-mono font-black text-blue-700 text-center outline-none focus:border-blue-500"
                            />
                          </td>
                          <td className="p-2 px-2 text-center">
                            <button
                              type="button"
                              onClick={() => removeLine(idx)}
                              disabled={formLines.length <= 2}
                              className="p-1 text-red-500 hover:bg-red-50 rounded disabled:opacity-30 cursor-pointer"
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-slate-50 font-black border-t border-gray-200">
                        <td colSpan={2} className="p-2.5 px-3 text-right rtl:text-right ltr:text-left">
                          <div className="flex items-center gap-2">
                            <span>
                              {isAr
                                ? 'الإجمالي والتحقق من التوازن:'
                                : 'Total Balance Verification:'}
                            </span>
                            {isBalanced ? (
                              <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">
                                <Check size={11} strokeWidth={3} />
                                {isAr ? 'القيد متزن تماماً' : 'Balanced'}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded bg-red-100 text-red-800 font-bold">
                                <CircleX size={11} />
                                {isAr
                                  ? `فارق: ${Math.abs(imbalance).toLocaleString()} ج.م`
                                  : `Diff: ${Math.abs(imbalance)}`}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-2.5 px-3 text-center font-mono font-black text-emerald-800 text-xs">
                          {linesDebit.toLocaleString()}
                        </td>
                        <td className="p-2.5 px-3 text-center font-mono font-black text-blue-800 text-xs">
                          {linesCredit.toLocaleString()}
                        </td>
                        <td />
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </div>
            <div className="p-3 bg-slate-50 border-t border-gray-200 flex items-center justify-between">
              <span className="text-[11px] text-gray-500">
                {isAr
                  ? '* ترحيل القيد يثبته فوراً في دفتر الأستاذ وميزان المراجعة'
                  : '* Posting entry updates general ledger immediately'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3.5 py-1.5 border border-gray-300 rounded-[8px] text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={() => saveEntry('draft')}
                  className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-[8px] text-xs font-bold cursor-pointer"
                >
                  {isAr ? 'حفظ كمسودة' : 'Save Draft'}
                </button>
                <button
                  type="button"
                  onClick={() => saveEntry('posted')}
                  disabled={!isBalanced}
                  className="px-4 py-1.5 bg-[#FF6900] hover:bg-[#e05d00] disabled:opacity-50 text-white rounded-[8px] text-xs font-black shadow-xs cursor-pointer"
                >
                  {isAr ? 'ترحيل القيد رسمياً' : 'Post Entry'}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {printEntry && (
        <div
          className="fixed inset-0 z-[130] flex items-center justify-center p-3 bg-slate-900/60 backdrop-blur-xs"
          dir={isAr ? 'rtl' : 'ltr'}
        >
          <div className="bg-white rounded-[12px] shadow-2xl w-full max-w-2xl overflow-hidden border border-gray-200 print:m-0 print:border-none">
            <div className="bg-[#FF6900] text-white p-3 px-4 flex items-center justify-between print:hidden">
              <span className="font-bold text-sm">
                {isAr
                  ? `سند قيد محاسبي #${printEntry.entryNumber}`
                  : `Journal Voucher #${printEntry.entryNumber}`}
              </span>
              <button
                type="button"
                onClick={() => setPrintEntry(null)}
                className="text-white hover:bg-white/20 p-1 rounded cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs">
              <div className="text-center border-b border-gray-200 pb-3">
                <h3 className="text-base font-black text-slate-900">
                  {isAr ? 'سند قيد يومية عامة' : 'General Journal Voucher'}
                </h3>
                <p className="text-slate-500 font-mono text-[11px] mt-0.5">
                  {printEntry.entryNumber}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded border border-gray-200">
                <div>
                  {isAr ? 'التاريخ:' : 'Date:'}{' '}
                  <span className="font-mono font-bold">{printEntry.date}</span>
                </div>
                <div>
                  {isAr ? 'الفرع:' : 'Branch:'}{' '}
                  <span className="font-bold">{printEntry.branch}</span>
                </div>
                <div>
                  {isAr ? 'المرجع:' : 'Ref #:'}{' '}
                  <span className="font-mono">{printEntry.referenceNo}</span>
                </div>
                <div>
                  {isAr ? 'المستخدم:' : 'User:'}{' '}
                  <span className="font-bold">{printEntry.createdBy}</span>
                </div>
              </div>
              <div className="p-2 bg-slate-50 rounded border border-gray-200">
                <span className="font-bold block text-slate-700">
                  {isAr ? 'البيان:' : 'Description:'}
                </span>
                <p className="text-slate-800 font-medium">{printEntry.description}</p>
              </div>
              <table className="w-full text-right rtl:text-right ltr:text-left text-xs border border-gray-200 rounded">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 font-black">
                    <th className="p-2">{isAr ? 'رمز الحساب' : 'Code'}</th>
                    <th className="p-2">{isAr ? 'اسم الحساب' : 'Account'}</th>
                    <th className="p-2">{isAr ? 'البيان' : 'Memo'}</th>
                    <th className="p-2 text-center">{isAr ? 'مدين' : 'Debit'}</th>
                    <th className="p-2 text-center">{isAr ? 'دائن' : 'Credit'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {printEntry.lines.map((ln) => (
                    <tr key={ln.id}>
                      <td className="p-2 font-mono">{ln.accountCode}</td>
                      <td className="p-2 font-bold">{ln.accountName}</td>
                      <td className="p-2 text-slate-600">{ln.lineMemo || '-'}</td>
                      <td className="p-2 text-center font-mono font-bold text-emerald-700">
                        {ln.debit > 0 ? ln.debit.toLocaleString() : '-'}
                      </td>
                      <td className="p-2 text-center font-mono font-bold text-blue-700">
                        {ln.credit > 0 ? ln.credit.toLocaleString() : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="grid grid-cols-3 gap-4 pt-6 text-center border-t border-gray-200 text-[11px] font-bold text-slate-700">
                <div>{isAr ? 'المحاسب المسؤول' : 'Accountant'}</div>
                <div>{isAr ? 'المراجعة والتدقيق' : 'Auditor'}</div>
                <div>{isAr ? 'المدير المالي' : 'Financial Manager'}</div>
              </div>
              <div className="pt-3 flex justify-end gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => setPrintEntry(null)}
                  className="px-3.5 py-1.5 border border-gray-300 rounded text-xs font-bold text-slate-700 cursor-pointer"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-1.5 bg-[#FF6900] text-white rounded text-xs font-black flex items-center gap-1 cursor-pointer"
                >
                  <Printer size={13} />
                  <span>{isAr ? 'طباعة السند' : 'Print Voucher'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
