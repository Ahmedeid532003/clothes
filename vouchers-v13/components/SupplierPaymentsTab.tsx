import React, { useEffect, useMemo, useState } from 'react';
import {
  Users, Plus, Search, X, Settings, LayoutGrid, List, Filter, Eye, Edit2, Trash2,
  MoreVertical, ChevronLeft, ChevronRight, ChevronUp, ChevronDown, Save, RotateCcw,
  Printer, Download, CheckCircle2, FileText, User,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { ExportDataButton } from './ui/ExportDataButton';
import { SearchableSelect } from './ui/SearchableSelect';
import { SupplierDetailsModal } from './SupplierDetailsModal';
import { SupplierStatementParamsPopup, type StatementParams } from './SupplierStatementParamsPopup';
import { SupplierStatementReport } from './SupplierStatementReport';
import { ExportShareModal } from './ExportShareModal';

type Lang = 'ar' | 'en';
type CheckRow = { id: string; checkNo: string; dueDate: string; accountNo: string; checkAmount: string };
type DocType = 'نقدى' | 'شيك' | 'حافظه شيكات';
type ColKey = 'documentNo' | 'supplierName' | 'documentDate' | 'documentValue' | 'documentType' | 'user' | 'balance' | 'group' | 'phone' | 'contactPerson';

type PaymentNote = {
  id: string; name: string; type: string; groupId: string; phone: string; whatsapp: string;
  inventoryDay: string; autoSendInventory: boolean; address: string; contactPerson: string;
  checkName: string; departments: string[]; documentNo: string; supplierName: string;
  documentValue: number; documentDate: string; documentType: DocType; isWalletTransfer: boolean;
  selectedWallet: string; checks: CheckRow[]; notes: string; user: string; balance: number;
  group: string; status: string;
  shortName?: string;
  printShortName?: boolean;
  showInSalesAsCustomer?: boolean;
  profitMargin?: number;
};

const SUPPLIER_NAMES = [
  'مؤسسة النساجون الراقية','شركة الدلتا للأقمشة والمفروشات','مصنع الأهرام للغزل والنسيج',
  'مكتب السلام للملابس الجاهزة','مصنع تبارك فاشون للملابس','مؤسسة الأمل للتوريدات التجارية',
  'شركة النور العالمية للمنسوجات','مصنع الصفا كيدز للأطفال','مكتب الرضا للتوكيلات التجارية',
  'مؤسسة التوفيق للملابس الرجالية','مصنع الفجر تكستايل للقطنيات','شركة الأندلس للأزياء العصرية',
  'مكتب الشروق للمستلزمات','مصنع الوفاء كلاسيك','مؤسسة الياسمين للتجارة والتوزيع',
  'شركة الحمد للمستوردات','مصنع بركة تكس للملابس','مكتب الإيمان للمصنوعات الجلدية',
  'شركة طيبة للأقمشة الفاخرة','مؤسسة القدس للتوريدات العامة',
];
const DAYS = ['السبت','الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة'];
const GROUPS = [
  { id: 'grp-1', nameAr: 'امانات', nameEn: 'Consignments' },
  { id: 'grp-2', nameAr: 'اجل ومرتجعات بمواعيد', nameEn: 'Credit & Returns with dates' },
  { id: 'grp-3', nameAr: 'نقدى', nameEn: 'Cash' },
  { id: 'grp-4', nameAr: 'اجل بدون مرتجعات', nameEn: 'Credit without returns' },
];
const WALLETS = [
  { id: 'vf', ar: 'فودافون كاش - 01012344321', en: 'Vodafone Cash - 01012344321' },
  { id: 'ip', ar: 'انستا باي - 01122223333', en: 'InstaPay - 01122223333' },
  { id: 'or', ar: 'أورنج كاش - 01233334444', en: 'Orange Cash - 01233334444' },
];
const COL_LABELS: Record<ColKey, { en: string; ar: string }> = {
  documentNo: { en: 'Permit No', ar: 'رقم الإذن' },
  supplierName: { en: 'Supplier Name', ar: 'اسم المورد' },
  documentDate: { en: 'Date', ar: 'تاريخ الإذن' },
  documentValue: { en: 'Amount', ar: 'قيمة الإذن' },
  documentType: { en: 'Payment Method', ar: 'طريقة الدفع' },
  user: { en: 'User', ar: 'المستخدم' },
  balance: { en: 'Current Balance', ar: 'الرصيد الحالي' },
  group: { en: 'Group', ar: 'المجموعة' },
  phone: { en: 'Phone', ar: 'الهاتف' },
  contactPerson: { en: 'Contact Person', ar: 'المسؤول' },
};
const DEFAULT_COLS: Record<ColKey, boolean> = {
  documentNo: true, supplierName: true, documentType: true, documentValue: true, documentDate: true,
  group: false, phone: false, contactPerson: false, user: false, balance: true,
};

function emptyCheck(): CheckRow {
  return { id: String(Date.now()), checkNo: '', dueDate: '', accountNo: '', checkAmount: '' };
}
function typeLabel(t: string, isAr: boolean) {
  if (t === 'نقدى') return isAr ? 'نقدى' : 'Cash';
  if (t === 'شيك') return isAr ? 'شيك' : 'Check';
  return isAr ? 'حافظه شيكات' : 'Check Portfolio';
}
function buildInitialNotes(isAr: boolean): PaymentNote[] {
  const types = ['مكتب', 'مصنع', 'مكتب + مصنع'];
  const discounts = ['5000', '25850', '15000', '12000'];
  const statuses = ['نشط', 'نشط', 'نشط', 'نشط', 'غير نشط', 'عليه مديونيه'];
  return SUPPLIER_NAMES.map((name, a) => {
    const status = statuses[a % statuses.length];
    const documentType = (a % 3 === 0 ? 'نقدى' : a % 3 === 1 ? 'شيك' : 'حافظه شيكات') as DocType;
    const documentValue = 1500 + ((a * 1373) % 5000);
    const isWalletTransfer = documentType === 'نقدى' && a % 2 === 0;
    let checks: CheckRow[] = [];
    if (documentType === 'شيك') {
      checks = [{ id: `chk-${a}-1`, checkNo: `CHK-${7700 + a}`, dueDate: '2026-06-30', accountNo: '222550 حساب بنك مصر', checkAmount: String(documentValue) }];
    } else if (documentType === 'حافظه شيكات') {
      const c1 = Math.round(documentValue * 0.45);
      checks = [
        { id: `chk-${a}-1`, checkNo: `CHK-${7700 + a * 2}`, dueDate: '2026-06-30', accountNo: '222550 حساب بنك مصر', checkAmount: String(c1) },
        { id: `chk-${a}-2`, checkNo: `CHK-${7701 + a * 2}`, dueDate: '2026-07-30', accountNo: 'حساب البنك الاهلى 1', checkAmount: String(documentValue - c1) },
      ];
    }
    const groupId = ['grp-1', 'grp-2', 'grp-3', 'grp-4'][a % 4];
    const groupObj = GROUPS.find((g) => g.id === groupId);
    const phone = `01${String(100000000 + ((a * 47321) % 900000000)).slice(0, 9)}`;
    return {
      id: `supp-${a + 1}`, name, type: types[a % types.length], groupId, phone, whatsapp: phone,
      inventoryDay: DAYS[a % DAYS.length], autoSendInventory: status === 'نشط',
      address: `المنطقة الصناعية، بلوك ${a + 1}، القاهرة`, contactPerson: `أ / محمد السعيد (مندوب ${a + 1})`,
      checkName: discounts[a % discounts.length], departments: a % 3 === 0 ? ['حريمى', 'رجالى'] : ['اطفال'],
      documentNo: String(123456 + a), supplierName: name, documentValue, documentDate: '2026-03-01',
      documentType, isWalletTransfer,
      selectedWallet: isWalletTransfer ? (isAr ? WALLETS[0].ar : WALLETS[0].en) : '',
      checks, notes: a % 2 === 0 ? 'دفعة نقدية تحت حساب توريدات الموسم' : 'سداد مستحقات فواتير موردين',
      user: 'أحمد علي', balance: 15000 + ((a * 4200) % 85000),
      group: groupObj ? (isAr ? groupObj.nameAr : groupObj.nameEn) : isAr ? 'غير محدد' : 'Unassigned',
      status,
      shortName: name.split(' ')[0] || name,
      printShortName: true,
      showInSalesAsCustomer: true,
      profitMargin: [35, 40, 45, 50, 30][a % 5],
    };
  });
}


function ColumnsModal({ open, onClose, visible, onApply, lang }: {
  open: boolean; onClose: () => void; visible: Record<ColKey, boolean>;
  onApply: (v: Record<ColKey, boolean>) => void; lang: Lang;
}) {
  const isAr = lang === 'ar';
  const [draft, setDraft] = useState(visible);
  useEffect(() => { if (open) setDraft(visible); }, [open, visible]);
  if (!open) return null;
  const keys = Object.keys(COL_LABELS) as ColKey[];
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs" onClick={onClose} dir={isAr ? 'rtl' : 'ltr'}>
      <div className="bg-white rounded-[8px] w-full max-w-md border border-gray-200 shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="bg-[#FF6900] h-[45px] px-4 flex items-center justify-between text-white">
          <div>
            <h3 className="font-black text-sm">{isAr ? 'شاشة تخصيص الأعمدة' : 'Customize Columns'}</h3>
            <p className="text-[10px] text-white/80 font-bold">{isAr ? 'أذون دفع موردين' : 'Supplier Payment Notes'}</p>
          </div>
          <button type="button" onClick={onClose} className="w-6 h-6 rounded-[5px] bg-white/20 hover:bg-white/30 flex items-center justify-center"><X size={14} /></button>
        </div>
        <div className="p-4 space-y-2 max-h-[50vh] overflow-y-auto">
          {keys.map((key) => (
            <label key={key} className="flex items-center gap-2 py-1.5 cursor-pointer select-none">
              <input type="checkbox" checked={!!draft[key]} onChange={() => setDraft((p) => ({ ...p, [key]: !p[key] }))} className="w-4 h-4 accent-[#FF6900] cursor-pointer" />
              <span className="text-xs font-bold text-slate-700">{isAr ? COL_LABELS[key].ar : COL_LABELS[key].en}</span>
            </label>
          ))}
        </div>
        <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between gap-2 bg-[#f3f4f6]">
          <button type="button" onClick={() => setDraft({ ...DEFAULT_COLS })} className="h-[32px] px-3 rounded-[5px] text-xs font-bold border border-gray-300 bg-white text-slate-700">{isAr ? 'إعادة' : 'Reset'}</button>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="h-[32px] px-3 rounded-[5px] text-xs font-bold border border-gray-300 bg-white text-slate-700">{isAr ? 'إلغاء' : 'Cancel'}</button>
            <button type="button" onClick={() => { onApply(draft); onClose(); }} className="h-[32px] px-3 rounded-[5px] text-xs font-black text-white bg-[#FF6900] hover:bg-[#e65c00]">{isAr ? 'تطبيق' : 'Apply'}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SupplierPaymentsTab({ lang }: { lang: Lang }) {
  const isAr = lang === 'ar';
  const [rows, setRows] = useState<PaymentNote[]>(() => buildInitialNotes(true));
  const [toast, setToast] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>(() => (typeof window !== 'undefined' && window.innerWidth < 768 ? 'cards' : 'table'));
  const [advOpen, setAdvOpen] = useState(false);
  const [colsOpen, setColsOpen] = useState(false);
  const [visible, setVisible] = useState<Record<ColKey, boolean>>(DEFAULT_COLS);
  const [selected, setSelected] = useState<string[]>([]);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<ColKey>('documentDate');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [advName, setAdvName] = useState('');
  const [advPhone, setAdvPhone] = useState('');
  const [advType, setAdvType] = useState('');
  const [advGroup, setAdvGroup] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewing, setViewing] = useState<PaymentNote | null>(null);
  const [viewOpen, setViewOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsRow, setDetailsRow] = useState<PaymentNote | null>(null);
  const [statementParamsOpen, setStatementParamsOpen] = useState(false);
  const [statementParamsSupplier, setStatementParamsSupplier] = useState<PaymentNote | null>(null);
  const [statementReportOpen, setStatementReportOpen] = useState(false);
  const [statementParams, setStatementParams] = useState<StatementParams | null>(null);
  const [showSeasonSales, setShowSeasonSales] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [supplierName, setSupplierName] = useState('');
  const [documentValue, setDocumentValue] = useState('');
  const [documentType, setDocumentType] = useState<DocType>('نقدى');
  const [isWalletTransfer, setIsWalletTransfer] = useState(false);
  const [selectedWallet, setSelectedWallet] = useState('');
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [checks, setChecks] = useState<CheckRow[]>([emptyCheck()]);

  const notify = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const checksTotal = checks.reduce((s, c) => s + (Number(c.checkAmount) || 0), 0);

  const enriched = useMemo(() => rows.map((nt) => {
    const groupObj = GROUPS.find((g) => g.id === nt.groupId);
    return { ...nt, group: groupObj ? (isAr ? groupObj.nameAr : groupObj.nameEn) : isAr ? 'غير محدد' : 'Unassigned', supplierName: nt.supplierName || nt.name };
  }), [rows, isAr]);

  const filtered = useMemo(() => {
    let list = enriched.filter((nt) => {
      const q = search.toLowerCase().trim();
      if (q) {
        const hit = nt.name.toLowerCase().includes(q) || (nt.documentNo && nt.documentNo.toLowerCase().includes(q)) || nt.phone.toLowerCase().includes(q) || nt.whatsapp.toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (advName && !nt.name.toLowerCase().includes(advName.toLowerCase())) return false;
      if (advPhone && !nt.phone.toLowerCase().includes(advPhone.toLowerCase())) return false;
      if (advType && nt.documentType !== advType) return false;
      if (advGroup && nt.groupId !== advGroup) return false;
      return true;
    });
    list = [...list].sort((a, b) => {
      const av = (a[sortKey] ?? '') as any;
      const bv = (b[sortKey] ?? '') as any;
      if (av < bv) return sortDir === 'asc' ? -1 : 1;
      if (av > bv) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
    return list;
  }, [enriched, search, advName, advPhone, advType, advGroup, sortKey, sortDir]);

  useEffect(() => { setPage(1); }, [search, advName, advPhone, advType, advGroup, rows.length]);
  useEffect(() => {
    if (!menuId) return;
    const close = () => setMenuId(null);
    const t = setTimeout(() => window.addEventListener('click', close), 0);
    return () => { clearTimeout(t); window.removeEventListener('click', close); };
  }, [menuId]);

  const pageCount = Math.ceil(filtered.length / pageSize) || 1;
  const safePage = Math.min(page, pageCount);
  const startIdx = (safePage - 1) * pageSize;
  const pageRows = filtered.slice(startIdx, startIdx + pageSize);
  const toggleSort = (key: ColKey) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortKey(key); setSortDir('asc'); }
  };
  const sortIcon = (key: ColKey) => (sortKey !== key ? <ChevronDown size={12} className="opacity-40" /> : sortDir === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />);

  const resetForm = () => {
    setEditingId(null); setSupplierName(''); setDocumentValue(''); setDocumentType('نقدى');
    setIsWalletTransfer(false); setSelectedWallet(''); setChecks([emptyCheck()]); setNotes('');
    setDate(new Date().toISOString().split('T')[0]); setModalOpen(false);
  };
  const openAdd = () => { resetForm(); setModalOpen(true); };
  const openEdit = (nt: PaymentNote) => {
    setEditingId(nt.id); setSupplierName(nt.supplierName || nt.name);
    setDocumentValue(nt.documentValue ? String(nt.documentValue) : '');
    setDocumentType(nt.documentType || 'نقدى'); setIsWalletTransfer(!!nt.isWalletTransfer);
    setSelectedWallet(nt.selectedWallet || '');
    setChecks(nt.checks && nt.checks.length > 0 ? nt.checks : [emptyCheck()]);
    setNotes(nt.notes || ''); setDate(nt.documentDate || new Date().toISOString().split('T')[0]);
    setModalOpen(true); setMenuId(null);
  };
  const openView = (nt: PaymentNote) => { setViewing(nt); setViewOpen(true); setMenuId(null); };
  const onDelete = (id: string) => {
    if (!confirm(isAr ? 'هل أنت متأكد من حذف إذن الدفع هذا؟' : 'Are you sure you want to delete this payment note?')) return;
    setRows((prev) => prev.filter((r) => r.id !== id)); setMenuId(null);
    notify(isAr ? 'تم حذف إذن الدفع بنجاح' : 'Payment note deleted successfully');
  };
  const onSave = () => {
    if (!supplierName) { alert(isAr ? 'يرجى اختيار المورد.' : 'Please select a supplier.'); return; }
    const value = Number(documentValue) || (checksTotal > 0 ? checksTotal : 1500);
    if (editingId) {
      setRows((prev) => prev.map((nt) => nt.id === editingId ? { ...nt, name: supplierName, supplierName, documentValue: value, documentType, isWalletTransfer, selectedWallet, checks, notes, documentDate: date } : nt));
      notify(isAr ? 'تم تحديث إذن الدفع بنجاح' : 'Payment note updated successfully');
    } else {
      const nt: PaymentNote = {
        id: `PAY-${Date.now()}`, name: supplierName, type: 'مكتب', groupId: '', phone: '01012344321', whatsapp: '01012344321',
        inventoryDay: 'السبت', autoSendInventory: true, address: 'القاهرة', contactPerson: 'مسؤول المبيعات', checkName: supplierName,
        departments: ['حريمى'], documentNo: String(123456 + rows.length), supplierName, documentValue: value, documentDate: date,
        documentType, isWalletTransfer, selectedWallet, checks, notes, user: 'أحمد علي', balance: 0,
        group: isAr ? 'غير محدد' : 'Unassigned', status: 'نشط',
      };
      setRows((prev) => [nt, ...prev]);
      notify(isAr ? 'تم حفظ إذن الدفع بنجاح' : 'Payment note saved successfully');
    }
    resetForm();
  };
  const addCheck = () => setChecks((prev) => [...prev, { ...emptyCheck(), id: String(Date.now()) }]);
  const removeCheck = (id: string) => { if (checks.length > 1) setChecks((prev) => prev.filter((c) => c.id !== id)); };
  const updateCheck = (id: string, field: keyof CheckRow, value: string) => setChecks((prev) => prev.map((c) => (c.id === id ? { ...c, [field]: value } : c)));
  const toggleSelect = (id: string) => setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const visibleColCount = (Object.keys(visible) as ColKey[]).filter((k) => visible[k]).length + 1;


  const actionsMenu = (row: PaymentNote) => (
    <div className="relative inline-block" onClick={(e) => e.stopPropagation()}>
      <button type="button" onClick={() => setMenuId(menuId === row.id ? null : row.id)} className="w-7 h-7 rounded-[6px] border border-gray-300 bg-white hover:border-orange-400 text-slate-600 flex items-center justify-center">
        <MoreVertical size={14} />
      </button>
      {menuId === row.id && (
        <div className={cn('absolute z-50 mt-1 w-52 bg-white border border-gray-200 rounded-[8px] shadow-xl overflow-hidden', isAr ? 'left-0' : 'right-0')}>
          <button type="button" onClick={() => openView(row)} className="w-full px-3 py-2 text-start hover:bg-orange-50 flex items-center gap-2 text-xs font-bold text-slate-700"><Eye size={13} className="text-orange-500" />{isAr ? 'عرض إذن الدفع' : 'View Payment Note'}</button>
          <button type="button" onClick={() => openEdit(row)} className="w-full px-3 py-2 text-start hover:bg-orange-50 flex items-center gap-2 text-xs font-bold text-slate-700"><Edit2 size={13} className="text-orange-500" />{isAr ? 'تعديل إذن الدفع' : 'Edit Payment Note'}</button>
          <button type="button" onClick={() => { setDetailsRow(row); setDetailsOpen(true); setMenuId(null); }} className="w-full px-3 py-2 text-start hover:bg-orange-50 flex items-center gap-2 text-xs font-bold text-slate-700"><User size={13} className="text-orange-500" />{isAr ? 'عرض بيانات المورد' : 'View supplier data'}</button>
          <button type="button" onClick={() => { setStatementParamsSupplier(row); setStatementParamsOpen(true); setShowSeasonSales(false); setMenuId(null); }} className="w-full px-3 py-2 text-start hover:bg-orange-50 flex items-center gap-2 text-xs font-bold text-slate-700"><FileText size={13} className="text-orange-500" />{isAr ? 'عرض كشف حساب المورد' : 'View Supplier Statement'}</button>
          <button type="button" onClick={() => onDelete(row.id)} className="w-full px-3 py-2 text-start hover:bg-red-50 flex items-center gap-2 text-xs font-bold text-red-600"><Trash2 size={13} />{isAr ? 'حذف إذن الدفع' : 'Delete Payment Note'}</button>
        </div>
      )}
    </div>
  );

  const renderFields = (readOnly: boolean, data?: PaymentNote | null) => {
    const dtype = readOnly ? data?.documentType || 'نقدى' : documentType;
    const walletOn = readOnly ? !!data?.isWalletTransfer : isWalletTransfer;
    const val = readOnly ? data?.documentValue || 0 : documentValue;
    const checkList = readOnly
      ? (data?.checks && data.checks.length > 0 ? data.checks : [{ id: '1', checkNo: 'CHK-7701', dueDate: '2026-06-30', accountNo: '222550 حساب بنك مصر', checkAmount: String(data?.documentValue || 3500) }])
      : checks.slice(0, dtype === 'شيك' ? 1 : undefined);
    const portfolioTotal = readOnly ? data?.documentValue || 0 : checksTotal;
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-[15px] items-start">
        <div className="space-y-1 w-full">
          {readOnly ? (
            <><label className="block text-xs font-black text-slate-800 px-0.5">{isAr ? 'المورد' : 'Supplier'}</label>
            <div className="w-full h-10 border border-gray-300 rounded-[5px] py-1 px-3 text-xs font-bold bg-slate-100/90 text-slate-800 shadow-2xs flex items-center">{data?.supplierName || data?.name}</div></>
          ) : (
            <SearchableSelect label={isAr ? 'المورد' : 'Supplier'} placeholder={isAr ? 'اختر المورد...' : 'Select Supplier...'} options={SUPPLIER_NAMES} value={supplierName} onChange={setSupplierName} isAr={isAr} triggerClassName="rounded-[5px] h-10 shadow-2xs" containerClassName="space-y-1" />
          )}
        </div>
        <div className="space-y-1 w-full">
          <label className="block text-xs font-black text-slate-800 px-0.5">{isAr ? 'التاريخ' : 'Date'}</label>
          {readOnly ? (
            <input type="date" readOnly disabled value={data?.documentDate || ''} className="w-full h-10 border border-gray-300 rounded-[5px] py-1 px-3 text-xs font-bold bg-slate-100/90 text-slate-800 shadow-2xs cursor-not-allowed" />
          ) : (
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full h-10 border border-gray-300 rounded-[5px] py-1 px-3 text-xs font-bold focus:border-orange-500 outline-none bg-slate-50 focus:bg-white transition-all shadow-2xs cursor-pointer" />
          )}
        </div>
        <div className="space-y-1 w-full">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-black text-slate-800 px-0.5">{isAr ? 'نوع الدفع' : 'Payment Type'}</label>
            {dtype === 'نقدى' && (readOnly ? (
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-600 select-none opacity-90 cursor-default">
                <input type="checkbox" disabled checked={walletOn} className="accent-[#FF6900] w-3.5 h-3.5 rounded-[3px] cursor-not-allowed" />
                <span>{isAr ? 'تحويل من محفظه - انستا' : 'Transfer from Wallet - InstaPay'}</span>
              </label>
            ) : (
              <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold text-slate-700 select-none hover:text-[#FF6900] transition-colors">
                <input type="checkbox" checked={isWalletTransfer} onChange={(e) => { setIsWalletTransfer(e.target.checked); if (!e.target.checked) setSelectedWallet(''); }} className="accent-[#FF6900] w-3.5 h-3.5 rounded-[3px] cursor-pointer" />
                <span>{isAr ? 'تحويل من محفظه - انستا' : 'Transfer from Wallet - InstaPay'}</span>
              </label>
            ))}
          </div>
          {readOnly ? (
            <div className="w-full h-10 border border-gray-300 rounded-[5px] py-1 px-3 text-xs font-bold bg-slate-100/90 text-slate-800 shadow-2xs flex items-center">{typeLabel(dtype, isAr)}</div>
          ) : (
            <select value={documentType} onChange={(e) => {
              const Ye = e.target.value as DocType; setDocumentType(Ye);
              if (Ye !== 'نقدى') { setIsWalletTransfer(false); setSelectedWallet(''); }
              if (Ye === 'حافظه شيكات' && checks.length < 2) setChecks((prev) => [...prev, { id: Date.now().toString() + '1', checkNo: '', dueDate: '', accountNo: '', checkAmount: '' }]);
            }} className="w-full h-10 border border-gray-300 rounded-[5px] py-1 px-3 text-xs font-bold focus:border-orange-500 outline-none bg-slate-50 focus:bg-white transition-all shadow-2xs cursor-pointer">
              <option value="نقدى">{isAr ? 'نقدى' : 'Cash'}</option>
              <option value="شيك">{isAr ? 'شيك' : 'Check'}</option>
              <option value="حافظه شيكات">{isAr ? 'حافظه شيكات' : 'Check Portfolio'}</option>
            </select>
          )}
        </div>
        {dtype === 'نقدى' && (
          <div className="space-y-1 w-full">
            <label className="block text-xs font-black text-slate-800 px-0.5">{isAr ? 'قيمه الدفع' : 'Payment Value'}</label>
            {readOnly ? (
              <div className="w-full h-10 border border-gray-300 rounded-[5px] py-1 px-3 text-xs font-black text-emerald-700 bg-slate-100/90 shadow-2xs flex items-center">{Number(val).toLocaleString()} {isAr ? 'ج.م' : 'EGP'}</div>
            ) : (
              <input type="number" value={documentValue} onChange={(e) => setDocumentValue(e.target.value)} className="w-full h-10 border border-gray-300 rounded-[5px] py-1 px-3 text-xs font-bold focus:border-orange-500 outline-none bg-slate-50 focus:bg-white transition-all shadow-2xs" placeholder="0" />
            )}
          </div>
        )}
        {dtype === 'نقدى' && walletOn && (
          <div className="space-y-1 w-full md:col-span-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
              <div className="space-y-1 w-full">
                <label className="block text-xs font-black text-slate-800 px-0.5">{isAr ? 'المحفظة الإلكترونية' : 'E-Wallet'}</label>
                {readOnly ? (
                  <div className="w-full h-10 border border-gray-300 rounded-[5px] py-1 px-3 text-xs font-bold bg-slate-100/90 text-slate-800 shadow-2xs flex items-center">{data?.selectedWallet || (isAr ? WALLETS[0].ar : WALLETS[0].en)}</div>
                ) : (
                  <select value={selectedWallet} onChange={(e) => setSelectedWallet(e.target.value)} className="w-full h-10 border border-gray-300 rounded-[5px] py-1 px-3 text-xs font-bold focus:border-orange-500 outline-none bg-slate-50 focus:bg-white transition-all shadow-2xs cursor-pointer">
                    <option value="">{isAr ? 'اختر المحفظة' : 'Select Wallet'}</option>
                    {WALLETS.map((w) => <option key={w.id} value={isAr ? w.ar : w.en}>{isAr ? w.ar : w.en}</option>)}
                  </select>
                )}
              </div>
            </div>
          </div>
        )}
        {(dtype === 'شيك' || dtype === 'حافظه شيكات') && (
          <div className="col-span-1 md:col-span-2 space-y-3 mt-1 border-t border-gray-200 pt-3">
            {checkList.map((nt, Ye) => (
              <div key={nt.id || Ye} className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-slate-50/80 p-3 rounded-[5px] border border-orange-200">
                <div className="space-y-1 w-full">
                  <label className="block text-[11px] font-bold text-slate-700">{isAr ? 'رقم الشيك' : 'Check No.'}</label>
                  {readOnly ? <div className="w-full h-[34px] border border-gray-300 rounded-[5px] py-1 px-2.5 text-xs font-bold bg-slate-100 text-slate-800 shadow-2xs flex items-center">{nt.checkNo || `CHK-${7700 + Ye}`}</div>
                    : <input type="text" value={nt.checkNo || ''} onChange={(e) => updateCheck(nt.id, 'checkNo', e.target.value)} className="w-full h-[34px] border border-gray-300 rounded-[5px] py-1 px-2.5 text-xs font-bold focus:border-orange-500 outline-none bg-white transition-all shadow-2xs" />}
                </div>
                <div className="space-y-1 w-full">
                  <label className="block text-[11px] font-bold text-slate-700">{isAr ? 'تاريخ الاستحقاق' : 'Due Date'}</label>
                  {readOnly ? <div className="w-full h-[34px] border border-gray-300 rounded-[5px] py-1 px-2.5 text-xs font-bold bg-slate-100 text-slate-800 shadow-2xs flex items-center">{nt.dueDate || '2026-06-30'}</div>
                    : <input type="date" value={nt.dueDate || ''} onChange={(e) => updateCheck(nt.id, 'dueDate', e.target.value)} className="w-full h-[34px] border border-gray-300 rounded-[5px] py-1 px-2.5 text-xs font-bold focus:border-orange-500 outline-none bg-white transition-all shadow-2xs cursor-pointer" />}
                </div>
                <div className="space-y-1 w-full">
                  <label className="block text-[11px] font-bold text-slate-700">{isAr ? 'رقم الحساب' : 'Account No.'}</label>
                  {readOnly ? <div className="w-full h-[34px] border border-gray-300 rounded-[5px] py-1 px-2.5 text-xs font-bold bg-slate-100 text-slate-800 shadow-2xs flex items-center">{nt.accountNo || '222550 حساب بنك مصر'}</div>
                    : <select value={nt.accountNo || ''} onChange={(e) => updateCheck(nt.id, 'accountNo', e.target.value)} className="w-full h-[34px] border border-gray-300 rounded-[5px] py-1 px-2.5 text-xs font-bold focus:border-orange-500 outline-none bg-white transition-all shadow-2xs cursor-pointer">
                        <option value="">{isAr ? 'اختر الحساب...' : 'Select Account...'}</option>
                        <option value="222550 حساب بنك مصر">222550 حساب بنك مصر</option>
                        <option value="حساب البنك الاهلى 1">حساب البنك الاهلى 1</option>
                      </select>}
                </div>
                <div className="space-y-1 w-full">
                  <div className="flex justify-between items-center">
                    <label className="block text-[11px] font-bold text-slate-700">{isAr ? 'مبلغ الشيك' : 'Check Amount'}</label>
                    {!readOnly && dtype === 'حافظه شيكات' && checks.length > 1 && (
                      <button type="button" onClick={() => removeCheck(nt.id)} className="text-red-500 hover:text-red-700 hover:bg-red-50 p-0.5 rounded transition-colors cursor-pointer" title={isAr ? 'حذف' : 'Delete'}><Trash2 size={13} strokeWidth={2.5} /></button>
                    )}
                  </div>
                  {readOnly ? <div className="w-full h-[34px] border border-gray-300 rounded-[5px] py-1 px-2.5 text-xs font-bold text-emerald-700 font-mono bg-slate-100 shadow-2xs flex items-center">{Number(nt.checkAmount || data?.documentValue || 0).toLocaleString()} {isAr ? 'ج.م' : 'EGP'}</div>
                    : <input type="number" value={nt.checkAmount || ''} onChange={(e) => updateCheck(nt.id, 'checkAmount', e.target.value)} className="w-full h-[34px] border border-gray-300 rounded-[5px] py-1 px-2.5 text-xs font-bold focus:border-orange-500 outline-none bg-white transition-all shadow-2xs" />}
                </div>
              </div>
            ))}
            {dtype === 'حافظه شيكات' && (
              <div className="flex justify-between items-center mt-2 bg-white p-2.5 rounded-[5px] border border-gray-200">
                {readOnly ? <div className="text-xs font-bold text-slate-500">{isAr ? `عدد الشيكات: ${(data?.checks || []).length || 2}` : `Checks count: ${(data?.checks || []).length || 2}`}</div>
                  : <button type="button" onClick={addCheck} className="flex items-center gap-1.5 text-xs text-white font-bold bg-[#FF6900] hover:bg-orange-600 px-3 py-1.5 rounded-[5px] transition-colors shadow-2xs cursor-pointer active:scale-95"><Plus size={14} /> {isAr ? 'إضافة شيك آخر' : 'Add Another Check'}</button>}
                <div className="font-bold text-slate-700 flex items-center gap-2 text-xs">
                  <span>{isAr ? 'إجمالي الحافظة:' : 'Portfolio Total:'}</span>
                  <span className="text-[#FF6900] font-mono text-sm bg-orange-50 px-2 py-0.5 rounded-[5px] border border-orange-200 font-black">{portfolioTotal.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}</span>
                </div>
              </div>
            )}
          </div>
        )}
        <div className="space-y-1 w-full md:col-span-2">
          <label className="block text-xs font-black text-slate-800 px-0.5">{isAr ? 'ملاحظات' : 'Notes'}</label>
          {readOnly ? (
            <div className="w-full min-h-[70px] border border-gray-300 rounded-[5px] py-2 px-3 text-xs font-bold bg-slate-100/90 text-slate-700 shadow-2xs">{data?.notes || (isAr ? 'لا توجد ملاحظات مسجلة على إذن الدفع.' : 'No notes recorded.')}</div>
          ) : (
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full h-[70px] border border-gray-300 rounded-[5px] py-2 px-3 text-xs font-bold focus:border-orange-500 outline-none bg-slate-50 focus:bg-white transition-all shadow-2xs resize-none" placeholder={isAr ? 'اكتب ملاحظاتك هنا...' : 'Write your notes here...'} />
          )}
        </div>
      </div>
    );
  };


  return (
    <div className={cn('space-y-6', isAr ? 'rtl font-[Cairo]' : 'ltr')} dir={isAr ? 'rtl' : 'ltr'}>
      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 50 }} className="fixed bottom-6 left-6 z-[200] bg-slate-800 text-white px-6 py-3 rounded-xl shadow-2xl border border-slate-700 flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-green-400" /><span className="font-bold text-sm">{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="bg-white shadow-sm border border-gray-300 rounded-[12px] h-[76px] pt-[9px] pb-[9px] px-[10px] my-0 -mx-[8px]">
        <div className="flex items-center justify-between h-full gap-4">
          <div className="space-y-0.5 overflow-hidden">
            <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate">
              <Users className="w-5 h-5 text-orange-500 shrink-0" />
              <span className="truncate">{isAr ? 'اذون دفع موردين' : 'Supplier Payment Permits'}</span>
            </h2>
            <p className="text-[10px] sm:text-xs text-slate-500 truncate">{isAr ? 'انشاء اذون دفع للموردين سواء نقداً او شيكات' : 'Create payment notes for suppliers (cash or checks)'}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button type="button" onClick={openAdd} className="px-3 w-[70px] sm:w-auto sm:min-w-[190px] bg-[#FF6900] hover:bg-[#e65c00] text-white font-extrabold rounded-[8px] shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer text-xs uppercase tracking-wider h-[36px]">
              <Plus size={15} /><span className="text-[11px] whitespace-nowrap font-black hidden sm:inline-block">{isAr ? 'إضافة إذن دفع جديد' : 'Add New'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="mt-[20px]">
        <div className="bg-white border border-gray-300 rounded-[12px] overflow-visible shadow-sm relative pt-[13px] -mx-[8px]">
          <div className="h-[41px] px-3 border-b border-[#eaeff2] bg-slate-50/50 flex flex-col md:flex-row justify-between items-center gap-3 w-full rounded-t-[12px] mt-[-13px] relative z-40">
            <div className="flex items-center gap-2 w-full md:w-auto h-full" dir="ltr">
              <button type="button" onClick={() => setColsOpen(true)} className="w-8 h-8 flex items-center justify-center text-orange-500 bg-white border border-gray-300 hover:border-orange-400 hover:bg-orange-50 rounded-lg shadow-sm transition-all cursor-pointer active:scale-95" title={isAr ? 'تخصيص الأعمدة' : 'Customize Columns'}><Settings size={15} /></button>
              <ExportDataButton hideText lang={lang} onToast={notify} className="w-[32px] h-[32px]" />
              <button type="button" onClick={() => setViewMode(viewMode === 'table' ? 'cards' : 'table')} className="h-8 px-3 flex items-center justify-center gap-2 bg-white border border-gray-300 rounded-lg hover:border-orange-400 hover:text-orange-500 text-slate-600 transition-all cursor-pointer active:scale-95 font-black text-[11px] shadow-sm ml-auto md:ml-0">
                {viewMode === 'table' ? (<><LayoutGrid size={14} className="text-orange-500" /><span className="hidden sm:inline">{isAr ? 'بطاقات' : 'Cards'}</span></>) : (<><List size={14} className="text-orange-500" /><span className="hidden sm:inline">{isAr ? 'جدول' : 'Table'}</span></>)}
              </button>
            </div>
            <div className="flex items-center gap-2 w-full md:w-auto md:flex-1 md:max-w-md md:justify-end h-full">
              <button type="button" onClick={() => setAdvOpen(!advOpen)} className={cn('w-8 h-8 flex items-center justify-center rounded-lg border transition-all cursor-pointer active:scale-95 shadow-sm', advOpen ? 'bg-[#0a1945] text-white border-[#0a1945]' : 'bg-white text-orange-500 border-gray-300 hover:border-orange-400')} title={isAr ? 'بحث متقدم' : 'Advanced Search'}><Filter size={15} /></button>
              <div className="relative flex-1 md:max-w-[280px]">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 rtl:right-3 rtl:left-auto text-slate-400 pointer-events-none" />
                <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={isAr ? 'البحث بالاسم أو رقم الإذن...' : 'Search by name or permit...'} className="w-full h-8 text-xs pl-9 pr-9 rtl:pr-9 rtl:pl-9 bg-white border border-gray-300 rounded-lg outline-none focus:border-orange-400 transition-all font-bold placeholder:text-slate-400" />
                {search && <button type="button" onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 rtl:left-3 rtl:right-auto p-1 text-slate-300 hover:text-orange-500 transition-colors"><X size={13} /></button>}
              </div>
            </div>
          </div>

          {viewMode === 'table' ? (
            <div className="overflow-x-auto relative bg-white">
              <table className="w-full text-left rtl:text-right border-collapse text-xs font-bold text-slate-700">
                <thead className="sticky top-0 z-30 bg-orange-500 text-white select-none">
                  <tr className="bg-[#f06424] text-white font-extrabold border-b border-orange-600">
                    <th className="w-[28px] px-1 py-2 text-center">
                      <input type="checkbox" checked={pageRows.length > 0 && pageRows.every((r) => selected.includes(r.id))} onChange={() => { const ids = pageRows.map((r) => r.id); const all = ids.every((id) => selected.includes(id)); setSelected((prev) => (all ? prev.filter((id) => !ids.includes(id)) : Array.from(new Set([...prev, ...ids])))); }} className="w-4 h-4 rounded border-slate-200 accent-orange-500" />
                    </th>
                    {(Object.keys(COL_LABELS) as ColKey[]).map((key) => visible[key] && (
                      <th key={key} onClick={() => toggleSort(key)} className="px-3.5 py-3 font-bold border-e border-orange-400/50 cursor-pointer hover:bg-orange-600/50 transition-colors select-none">
                        <div className="flex items-center justify-center gap-1">{isAr ? COL_LABELS[key].ar : COL_LABELS[key].en}{sortIcon(key)}</div>
                      </th>
                    ))}
                    <th className="px-3.5 py-3 text-center min-w-[100px]">{isAr ? 'الإجراءات' : 'Actions'}</th>
                  </tr>
                  {advOpen && (
                    <tr className="bg-slate-100 border-b border-gray-300 text-slate-700">
                      <td className="py-2 px-1" />
                      {visible.documentNo && <td className="py-2 px-3" />}
                      {visible.supplierName && <td className="py-2 px-3"><input type="text" value={advName} onChange={(e) => setAdvName(e.target.value)} placeholder={isAr ? 'بحث بالاسم...' : 'Filter...'} className="w-full text-[10px] p-1.5 px-2 bg-white border border-gray-300 rounded-lg outline-none focus:border-orange-400 font-bold text-center" /></td>}
                      {visible.documentDate && <td className="py-2 px-3" />}
                      {visible.documentValue && <td className="py-2 px-3" />}
                      {visible.documentType && <td className="py-2 px-3 text-center"><select value={advType} onChange={(e) => setAdvType(e.target.value)} className="w-full text-[10px] p-1 bg-white border border-gray-300 rounded-lg outline-none focus:border-orange-400 font-bold"><option value="">{isAr ? 'الكل' : 'All'}</option><option value="نقدى">{isAr ? 'نقدى' : 'Cash'}</option><option value="شيك">{isAr ? 'شيك' : 'Check'}</option><option value="حافظه شيكات">{isAr ? 'حافظه شيكات' : 'Check Portfolio'}</option></select></td>}
                      {visible.user && <td className="py-2 px-3" />}
                      {visible.balance && <td className="py-2 px-3" />}
                      {visible.group && <td className="py-2 px-3"><select value={advGroup} onChange={(e) => setAdvGroup(e.target.value)} className="w-full text-[10px] p-1 bg-white border border-gray-300 rounded-lg outline-none focus:border-orange-400 font-bold"><option value="">{isAr ? 'الكل' : 'All'}</option>{GROUPS.map((g) => <option key={g.id} value={g.id}>{isAr ? g.nameAr : g.nameEn}</option>)}</select></td>}
                      {visible.phone && <td className="py-2 px-3"><input type="text" value={advPhone} onChange={(e) => setAdvPhone(e.target.value)} placeholder={isAr ? 'هاتف...' : 'Phone...'} className="w-full text-[10px] p-1.5 px-2 bg-white border border-gray-300 rounded-lg outline-none focus:border-orange-400 font-bold text-center" /></td>}
                      {visible.contactPerson && <td className="py-2 px-3" />}
                      <td className="py-2 px-3 text-center"><button type="button" onClick={() => { setAdvName(''); setAdvPhone(''); setAdvType(''); setAdvGroup(''); }} className="p-1 px-2 bg-white border border-red-200 hover:border-red-400 text-red-500 rounded-lg hover:bg-red-50 transition text-[10px] font-black cursor-pointer">{isAr ? 'إعادة ضبط' : 'Reset'}</button></td>
                    </tr>
                  )}
                </thead>
                <tbody>
                  {pageRows.length === 0 ? (
                    <tr><td colSpan={visibleColCount + 1} className="p-10 text-center text-slate-400 font-extrabold">{isAr ? 'لا توجد أذون دفع مطابقة' : 'No payment notes matched filters.'}</td></tr>
                  ) : pageRows.map((row) => (
                    <tr key={row.id} className="border-b border-slate-200 hover:bg-orange-50/50 transition-colors bg-white group">
                      <td className="p-1 text-center"><input type="checkbox" checked={selected.includes(row.id)} onChange={() => toggleSelect(row.id)} className="w-4 h-4 rounded border-slate-200 accent-orange-500" /></td>
                      {visible.documentNo && <td className="px-3.5 py-2.5 text-center"><span className="font-mono text-[12px] font-bold text-blue-600">{row.documentNo}</span></td>}
                      {visible.supplierName && <td className="px-3.5 py-2.5"><div className="font-extrabold text-[#040466] text-[12.5px] truncate max-w-[160px]">{row.supplierName}</div></td>}
                      {visible.documentDate && <td className="px-3.5 py-2.5 text-center font-mono">{row.documentDate}</td>}
                      {visible.documentValue && <td className="px-3.5 py-2.5 text-center font-black text-red-600 font-mono">{row.documentValue.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}</td>}
                      {visible.documentType && <td className="px-3.5 py-2.5 text-center"><span className="text-[10px] px-2 py-0.5 rounded border bg-orange-50 text-orange-700 border-orange-200">{typeLabel(row.documentType, isAr)}</span></td>}
                      {visible.user && <td className="px-3.5 py-2.5 text-center">{row.user}</td>}
                      {visible.balance && <td className="px-3.5 py-2.5 text-center font-mono font-black text-slate-800">{row.balance.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}</td>}
                      {visible.group && <td className="px-3.5 py-2.5 text-center">{row.group}</td>}
                      {visible.phone && <td className="px-3.5 py-2.5 text-center font-mono">{row.phone}</td>}
                      {visible.contactPerson && <td className="px-3.5 py-2.5 text-center">{row.contactPerson}</td>}
                      <td className="px-3.5 py-2.5 text-center">{actionsMenu(row)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {pageRows.map((row) => (
                <div key={row.id} className="border border-gray-300 rounded-[10px] bg-white p-3 shadow-sm hover:border-orange-300 transition-colors">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div><div className="font-black text-slate-800 text-sm">{row.supplierName}</div><div className="font-mono text-[11px] text-blue-600 font-bold">{row.documentNo}</div></div>
                    {actionsMenu(row)}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px] font-bold text-slate-600">
                    <div>{isAr ? 'التاريخ' : 'Date'}: <span className="text-slate-800">{row.documentDate}</span></div>
                    <div>{isAr ? 'النوع' : 'Type'}: <span className="text-slate-800">{typeLabel(row.documentType, isAr)}</span></div>
                    <div className="col-span-2 text-red-600 font-black font-mono text-sm">{row.documentValue.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="h-[44px] px-3 border-t border-gray-200 bg-slate-50/80 flex items-center justify-between gap-2 rounded-b-[12px]">
            <div className="flex items-center gap-2 text-[11px] font-bold text-slate-600">
              <span>{isAr ? 'عرض' : 'Show'}</span>
              <select value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))} className="h-7 border border-gray-300 rounded-md px-1.5 bg-white text-[11px] font-bold">{[5, 10, 20, 50].map((n) => <option key={n} value={n}>{n}</option>)}</select>
              <span>{isAr ? `من ${filtered.length}` : `of ${filtered.length}`}</span>
            </div>
            <div className="flex items-center gap-1">
              <button type="button" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="w-7 h-7 rounded-md border border-gray-300 bg-white disabled:opacity-40 flex items-center justify-center">{isAr ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}</button>
              <span className="text-[11px] font-black px-2">{safePage} / {pageCount}</span>
              <button type="button" disabled={safePage >= pageCount} onClick={() => setPage((p) => Math.min(pageCount, p + 1))} className="w-7 h-7 rounded-md border border-gray-300 bg-white disabled:opacity-40 flex items-center justify-center">{isAr ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}</button>
            </div>
          </div>
        </div>
      </div>

      <ColumnsModal open={colsOpen} onClose={() => setColsOpen(false)} visible={visible} onApply={setVisible} lang={lang} />


      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={resetForm} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative w-full max-w-4xl bg-white rounded-[8px] shadow-2xl overflow-hidden border border-gray-300 max-h-[90vh] flex flex-col font-[Cairo]" dir={isAr ? 'rtl' : 'ltr'}>
              <div className="h-[46px] border-b border-orange-600 flex items-center justify-between bg-[#FF6900] text-white rounded-t-[8px] px-5 shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 bg-white/20 rounded-lg flex items-center justify-center shrink-0"><Users className="w-4 h-4 text-white" /></div>
                  <div><h3 className="text-sm font-black text-white leading-tight">{editingId ? (isAr ? 'تعديل إذن دفع مورد' : 'Edit Supplier Payment Note') : (isAr ? 'إضافة إذن دفع جديد' : 'Add New Payment Note')}</h3></div>
                </div>
                <button type="button" onClick={resetForm} className="w-7 h-7 rounded-[6px] bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-colors cursor-pointer" title={isAr ? 'إغلاق' : 'Close'}><X size={15} /></button>
              </div>
              <div className="p-4 sm:p-6 overflow-y-auto overflow-x-hidden space-y-[15px] w-full flex-1">{renderFields(false)}</div>
              <div className="px-6 bg-slate-50 border-t border-gray-200 flex justify-end items-center gap-3 h-[46px] w-full shrink-0">
                <button type="button" onClick={resetForm} className="flex items-center justify-center gap-1.5 px-4 h-[32px] border border-gray-300 text-slate-700 bg-white hover:bg-slate-100 rounded-[5px] text-[12px] font-bold transition cursor-pointer shadow-xs active:scale-95"><RotateCcw size={14} className="opacity-70" /><span>{isAr ? 'إلغاء ورجوع' : 'Cancel & Return'}</span></button>
                <button type="button" onClick={onSave} className="px-7 h-[32px] rounded-[5px] text-white bg-[#FF6900] font-black hover:bg-orange-600 transition-all shadow-md active:scale-95 flex items-center justify-center gap-2 text-[12px] cursor-pointer"><Save className="w-4 h-4" />{isAr ? 'حفظ' : 'Save'}</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {viewOpen && viewing && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setViewOpen(false)} className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs" />
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative w-full max-w-4xl bg-white rounded-[8px] shadow-2xl overflow-hidden border border-gray-300 max-h-[90vh] flex flex-col font-[Cairo]" dir={isAr ? 'rtl' : 'ltr'}>
              <div className="h-[46px] border-b border-orange-600 flex items-center justify-between bg-[#FF6900] text-white rounded-t-[8px] px-5 shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 bg-white/20 rounded-lg flex items-center justify-center shrink-0"><Users className="w-4 h-4 text-white" /></div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-black text-white leading-tight">{isAr ? 'عرض إذن دفع مورد' : 'View Supplier Payment Note'}</h3>
                    {viewing.documentNo && <span className="text-[11px] font-mono bg-white/20 px-2 py-0.5 rounded-[4px] font-bold">{viewing.documentNo}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button type="button" onClick={() => window.print()} className="w-7 h-7 rounded-[6px] bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-colors cursor-pointer" title={isAr ? 'طباعة' : 'Print'}><Printer size={15} /></button>
                  <button type="button" onClick={() => setExportOpen(true)} className="w-7 h-7 rounded-[6px] bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-colors cursor-pointer" title={isAr ? 'تصدير' : 'Export'}><Download size={15} /></button>
                  <div className="w-[20px] shrink-0" />
                  <button type="button" onClick={() => setViewOpen(false)} className="w-7 h-7 rounded-[6px] bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-colors cursor-pointer" title={isAr ? 'إغلاق' : 'Close'}><X size={15} /></button>
                </div>
              </div>
              <div className="p-4 sm:p-6 overflow-y-auto overflow-x-hidden space-y-[15px] w-full flex-1">{renderFields(true, viewing)}</div>
              <div className="px-6 bg-slate-50 border-t border-gray-200 flex justify-end items-center gap-3 h-[46px] w-full shrink-0">
                <button type="button" onClick={() => setViewOpen(false)} className="flex items-center justify-center gap-1.5 px-4 h-[32px] border border-gray-300 text-slate-700 bg-white hover:bg-slate-100 rounded-[5px] text-[12px] font-bold transition cursor-pointer shadow-xs active:scale-95"><RotateCcw size={14} className="opacity-70" /><span>{isAr ? 'إلغاء ورجوع' : 'Cancel & Return'}</span></button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <SupplierDetailsModal
        isOpen={detailsOpen}
        onClose={() => { setDetailsOpen(false); setDetailsRow(null); }}
        supplier={detailsRow}
        lang={lang}
        groups={GROUPS}
      />

      {statementParamsOpen && statementParamsSupplier && (
        <SupplierStatementParamsPopup
          lang={lang}
          initialSupplier={statementParamsSupplier}
          isSupplierLocked
          supplierOptions={SUPPLIER_NAMES}
          onClose={() => { setStatementParamsOpen(false); setStatementParamsSupplier(null); }}
          onSubmit={(params) => {
            setStatementParams(params);
            setStatementParamsOpen(false);
            setStatementReportOpen(true);
          }}
        />
      )}

      <AnimatePresence>
        {statementReportOpen && statementParamsSupplier && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} transition={{ duration: 0.2 }} className="fixed inset-0 z-[200] bg-slate-100 flex flex-col font-[Cairo]" dir={isAr ? 'rtl' : 'ltr'}>
            <div className="h-[46px] bg-[#FF6900] text-white px-5 flex items-center justify-between border-b border-orange-600 shadow-md shrink-0">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2"><FileText className="w-5 h-5" /><h2 className="text-base font-black">{isAr ? 'كشف حساب مورد' : 'Supplier Statement Report'}</h2></div>
                <div className="hidden lg:flex items-center gap-2">
                  <button type="button" onClick={() => setShowSeasonSales((v) => !v)} className="flex items-center justify-center gap-1.5 px-3 h-[28px] border border-white/40 text-white bg-white/10 hover:bg-white/20 rounded-[5px] text-[11px] font-bold transition cursor-pointer whitespace-nowrap active:scale-95"><span>{isAr ? 'عرض مبيعات المورد بسعر الشراء خلال الموسم المحدد' : 'Show supplier sales at cost price for selected season'}</span></button>
                  {showSeasonSales && <div className="h-[28px] px-2.5 flex items-center justify-center border border-white/40 text-white bg-white/20 rounded-[5px] text-[11px] font-bold font-mono shadow-xs whitespace-nowrap"><span>{isAr ? '142,500,000 ج.م' : '142,500,000 EGP'}</span></div>}
                </div>
              </div>
              <button type="button" onClick={() => { setStatementReportOpen(false); setStatementParams(null); setStatementParamsSupplier(null); setShowSeasonSales(false); }} className="flex items-center justify-center gap-1.5 px-3 h-[28px] border border-white/40 text-white bg-white/10 hover:bg-white/20 rounded-[5px] text-[11px] font-bold transition cursor-pointer"><RotateCcw size={13} /><span>{isAr ? 'إلغاء ورجوع' : 'Cancel & Return'}</span></button>
            </div>
            <div className="block lg:hidden mx-4 mt-2 bg-white border border-gray-300 rounded-[8px] p-2 shadow-xs shrink-0">
              <button type="button" onClick={() => setShowSeasonSales((v) => !v)} className="w-full px-3 h-[32px] flex items-center justify-center gap-1.5 border border-red-200 text-[#0c4a7e] bg-red-50/50 hover:bg-red-50 rounded-[6px] text-[11px] font-bold transition cursor-pointer shadow-2xs active:scale-95"><span className="text-center text-[#0c4a7e]">{isAr ? 'عرض مبيعات المورد بسعر الشراء خلال الموسم المحدد' : 'Show supplier sales at cost price for selected season'}</span></button>
              {showSeasonSales && <div className="w-full mt-1.5 h-[32px] px-3 flex items-center justify-center border border-red-200 text-[#0c4a7e] bg-red-50/80 rounded-[6px] text-[12px] font-bold font-mono shadow-2xs text-center"><span className="text-[#0c4a7e]">{isAr ? '142,500,000 ج.م' : '142,500,000 EGP'}</span></div>}
            </div>
            <div className="h-[26px] bg-[#FF6900] rounded-[6px] px-4 flex flex-wrap items-center gap-6 text-white text-[11px] font-bold mx-4 mt-2 shadow-sm overflow-hidden shrink-0">
              <span>{isAr ? `المورد: ${statementParamsSupplier.supplierName || statementParamsSupplier.name}` : `Supplier: ${statementParamsSupplier.supplierName || statementParamsSupplier.name}`}</span>
              {statementParams?.season && <span>{isAr ? `الموسم: ${statementParams.season}` : `Season: ${statementParams.season}`}</span>}
              {statementParams?.fromDate && statementParams?.toDate && (
                <span>{isAr ? `التاريخ: ${statementParams.fromDate} - ${statementParams.toDate}` : `Date: ${statementParams.fromDate} - ${statementParams.toDate}`}</span>
              )}
              {statementParams?.showFullMovement && <span>{isAr ? 'حركة كاملة' : 'Full movement'}</span>}
            </div>
            <div className="flex-1 overflow-auto p-4 bg-slate-50 relative">
              <SupplierStatementReport lang={lang} supplier={statementParamsSupplier} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <ExportShareModal
        isOpen={!!(exportOpen && viewing)}
        onClose={() => setExportOpen(false)}
        title={isAr ? `إذن دفع رقم ${viewing?.documentNo || ''}` : `Payment Note ${viewing?.documentNo || ''}`}
        lang={lang}
        defaultCategory="suppliers"
        defaultContactPhone={viewing?.phone}
        defaultContactName={viewing?.supplierName || viewing?.name}
        data={
          viewing
            ? [
                isAr
                  ? {
                      'رقم المستند': viewing.documentNo,
                      المورد: viewing.supplierName || viewing.name,
                      التاريخ: viewing.documentDate,
                      'نوع الدفع': viewing.documentType,
                      'قيمة الدفع': viewing.documentValue,
                      الملاحظات: viewing.notes || '',
                    }
                  : {
                      'Document No': viewing.documentNo,
                      Supplier: viewing.supplierName || viewing.name,
                      Date: viewing.documentDate,
                      'Payment Type': viewing.documentType,
                      'Payment Value': viewing.documentValue,
                      Notes: viewing.notes || '',
                    },
              ]
            : []
        }
      />
    </div>
  );
}
