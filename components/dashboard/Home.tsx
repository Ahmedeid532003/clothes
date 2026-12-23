import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  ArrowRightLeft,
  ArrowUpRight,
  Barcode,
  Boxes,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  DollarSign,
  FileText,
  Flame,
  KeyRound,
  Landmark,
  LayoutGrid,
  Lock,
  Plus,
  Printer,
  Receipt,
  RefreshCw,
  RotateCcw,
  Settings,
  ShoppingCart,
  Snowflake,
  Tag,
  TrendingUp,
  Wallet,
  X as XIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { useAuth } from '@/lib/auth/AuthContext';
import { getUserInitials } from '@/lib/user-display';
import { ShiftCashReportPanel } from '@/components/dashboard/ShiftCashReportPanel';
import { ShiftHandoverSummaryPanel } from '@/components/dashboard/ShiftHandoverSummaryPanel';
import { fetchProducts, fetchStockBalances } from '@/lib/api/inventory';
import { fetchGeneralItemMovementReport } from '@/lib/api/generalItemMovement';
import { cashShiftsApi } from '@/lib/api/accounting';

type QuickColor =
  | 'emerald'
  | 'blue'
  | 'purple'
  | 'amber'
  | 'rose'
  | 'red'
  | 'teal'
  | 'indigo'
  | 'sky'
  | 'orange';

type QuickCard = {
  id: string;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  iconName: string;
  color: QuickColor;
  tab: string;
  enabled: boolean;
};

type HomeProductRow = {
  id: string;
  code: string;
  name: string;
  qty: number;
  costPrice: number;
  sellPrice: number;
  soldQty: number;
  soldValue: number;
};

const DEFAULT_QUICK_CARDS: QuickCard[] = [
  {
    id: 'sales-invoice',
    nameAr: 'فاتورة بيع جديدة',
    nameEn: 'New Sales Invoice',
    descAr: 'تسجيل مبيعات فورية للعملاء وإصدار إيصال دفع',
    descEn: 'Record point-of-sale invoice & receipt',
    iconName: 'ShoppingCart',
    color: 'emerald',
    tab: 'sales-invoices',
    enabled: true,
  },
  {
    id: 'sales-return',
    nameAr: 'مرتجع مبيعات',
    nameEn: 'Sales Return',
    descAr: 'استرجاع أصناف مباعة وتحديث الخزينة والعميل',
    descEn: 'Process customer returns & refunds',
    iconName: 'RotateCcw',
    color: 'rose',
    tab: 'sales-returns',
    enabled: true,
  },
  {
    id: 'purchase-invoice',
    nameAr: 'فاتورة مشتريات',
    nameEn: 'Purchase Invoice',
    descAr: 'استلام بضاعة من مورد وتسجيل فاتورة الوارد',
    descEn: 'Receive incoming supplier shipments',
    iconName: 'FileText',
    color: 'blue',
    tab: 'purchase-invoices',
    enabled: true,
  },
  {
    id: 'purchase-return',
    nameAr: 'مرتد مشتريات',
    nameEn: 'Purchase Return',
    descAr: 'رد أصناف لمورد وتخفيض حسابه الآجل أو النقدي',
    descEn: 'Return items back to suppliers',
    iconName: 'RefreshCw',
    color: 'amber',
    tab: 'purchase-returns',
    enabled: true,
  },
  {
    id: 'item-transfer',
    nameAr: 'إذن تحويل أصناف',
    nameEn: 'Item Transfer Order',
    descAr: 'تحويل ونقل البضاعة بين الفروع والمخازن',
    descEn: 'Transfer inventory between branches & hubs',
    iconName: 'ArrowRightLeft',
    color: 'purple',
    tab: 'item-transfer',
    enabled: true,
  },
  {
    id: 'item-destruction',
    nameAr: 'إذن هالك وإتلاف',
    nameEn: 'Destruction Voucher',
    descAr: 'إسقاط الأصناف التالفة أو الهالكة من رصيد المخزن',
    descEn: 'Write-off damaged or expired stock',
    iconName: 'AlertTriangle',
    color: 'red',
    tab: 'item-destruction',
    enabled: true,
  },
  {
    id: 'item-addition',
    nameAr: 'إذن إضافة مخزني',
    nameEn: 'Stock Addition Voucher',
    descAr: 'تعلية وتسجيل رصيد إضافي للمخزن بتسوية رسمية',
    descEn: 'Add inventory balance adjustments',
    iconName: 'ArrowDownLeft',
    color: 'teal',
    tab: 'item-addition',
    enabled: true,
  },
  {
    id: 'item-issue',
    nameAr: 'إذن صرف مخزني',
    nameEn: 'Stock Issue Voucher',
    descAr: 'صرف بضاعة للاستخدام الداخلي أو التشغيل',
    descEn: 'Issue products for operations',
    iconName: 'ArrowUpRight',
    color: 'indigo',
    tab: 'item-issue',
    enabled: true,
  },
  {
    id: 'inventory-check',
    nameAr: 'جرد الأصناف والمخزون',
    nameEn: 'Stock Inventory Check',
    descAr: 'مطابقة الرصيد الفعلي على الرف مع رصيد الدفاتر',
    descEn: 'Verify physical stock vs recorded books',
    iconName: 'Boxes',
    color: 'sky',
    tab: 'inventory-check',
    enabled: true,
  },
  {
    id: 'barcode-printing',
    nameAr: 'طباعة باركود وملصقات',
    nameEn: 'Print Barcodes & Labels',
    descAr: 'طباعة استيكرات الأسعار والباركود الحراري وA4',
    descEn: 'Print thermal rolls & A4 price tags',
    iconName: 'Barcode',
    color: 'orange',
    tab: 'barcode-printing',
    enabled: true,
  },
  {
    id: 'expense-voucher',
    nameAr: 'سند صرف مصروفات',
    nameEn: 'Expense Voucher',
    descAr: 'صرف نقدية من الخزينة لمصروفات التشغيل والنثريات',
    descEn: 'Record operational expenses from cash box',
    iconName: 'Receipt',
    color: 'rose',
    tab: 'account-expenses',
    enabled: true,
  },
  {
    id: 'bank-deposit',
    nameAr: 'توريد بنكي / سند قبض',
    nameEn: 'Bank Deposit & Receipt',
    descAr: 'إيداع نقدية في الحساب البنكي أو استلام مبالغ',
    descEn: 'Deposit cash into bank ledger accounts',
    iconName: 'Landmark',
    color: 'emerald',
    tab: 'account-cheque-disbursements',
    enabled: false,
  },
];

const COLOR_MAP: Record<
  QuickColor,
  { bg: string; border: string; iconBg: string; accent: string }
> = {
  emerald: {
    bg: 'bg-emerald-50 hover:bg-emerald-100/70',
    border: 'border-emerald-200 hover:border-emerald-400',
    iconBg: 'bg-emerald-500 text-white shadow-emerald-500/20',
    accent: 'text-emerald-700',
  },
  blue: {
    bg: 'bg-blue-50 hover:bg-blue-100/70',
    border: 'border-blue-200 hover:border-blue-400',
    iconBg: 'bg-blue-600 text-white shadow-blue-600/20',
    accent: 'text-blue-700',
  },
  purple: {
    bg: 'bg-purple-50 hover:bg-purple-100/70',
    border: 'border-purple-200 hover:border-purple-400',
    iconBg: 'bg-purple-600 text-white shadow-purple-600/20',
    accent: 'text-purple-700',
  },
  amber: {
    bg: 'bg-amber-50 hover:bg-amber-100/70',
    border: 'border-amber-200 hover:border-amber-400',
    iconBg: 'bg-amber-500 text-white shadow-amber-500/20',
    accent: 'text-amber-800',
  },
  rose: {
    bg: 'bg-rose-50 hover:bg-rose-100/70',
    border: 'border-rose-200 hover:border-rose-400',
    iconBg: 'bg-rose-500 text-white shadow-rose-500/20',
    accent: 'text-rose-700',
  },
  red: {
    bg: 'bg-red-50 hover:bg-red-100/70',
    border: 'border-red-200 hover:border-red-400',
    iconBg: 'bg-red-600 text-white shadow-red-600/20',
    accent: 'text-red-700',
  },
  teal: {
    bg: 'bg-teal-50 hover:bg-teal-100/70',
    border: 'border-teal-200 hover:border-teal-400',
    iconBg: 'bg-teal-600 text-white shadow-teal-600/20',
    accent: 'text-teal-700',
  },
  indigo: {
    bg: 'bg-indigo-50 hover:bg-indigo-100/70',
    border: 'border-indigo-200 hover:border-indigo-400',
    iconBg: 'bg-indigo-600 text-white shadow-indigo-600/20',
    accent: 'text-indigo-700',
  },
  sky: {
    bg: 'bg-sky-50 hover:bg-sky-100/70',
    border: 'border-sky-200 hover:border-sky-400',
    iconBg: 'bg-sky-500 text-white shadow-sky-500/20',
    accent: 'text-sky-700',
  },
  orange: {
    bg: 'bg-orange-50 hover:bg-orange-100/70',
    border: 'border-orange-200 hover:border-orange-400',
    iconBg: 'bg-[#FF6900] text-white shadow-orange-500/20',
    accent: 'text-[#FF6900]',
  },
};

const ICONS: Record<string, React.ComponentType<{ className?: string; strokeWidth?: number; size?: number }>> = {
  ShoppingCart,
  RotateCcw,
  FileText,
  RefreshCw,
  ArrowRightLeft,
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Boxes,
  Barcode,
  Receipt,
  Landmark,
  LayoutGrid,
};

function navigateTab(tab: string) {
  window.dispatchEvent(new CustomEvent('app:navigate', { detail: tab }));
}

function loadQuickCards(): QuickCard[] {
  try {
    const raw = localStorage.getItem('user_quick_access_cards');
    if (!raw) return DEFAULT_QUICK_CARDS;
    const saved = JSON.parse(raw) as { id: string; enabled?: boolean }[];
    return DEFAULT_QUICK_CARDS.map((card) => {
      const match = saved.find((item) => item.id === card.id);
      return match ? { ...card, enabled: !!match.enabled } : card;
    });
  } catch {
    return DEFAULT_QUICK_CARDS;
  }
}

function persistQuickCards(cards: QuickCard[]) {
  localStorage.setItem(
    'user_quick_access_cards',
    JSON.stringify(cards.map(({ id, enabled }) => ({ id, enabled }))),
  );
}

export const DashboardHome: React.FC = () => {
  const { isRtl } = useLanguage();
  const { user, activeBranchId } = useAuth();
  const [shiftOpen, setShiftOpen] = useState(false);
  const [shiftBusy, setShiftBusy] = useState(false);
  const [shiftModalOpen, setShiftModalOpen] = useState(false);
  const [shiftReportOpen, setShiftReportOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [cards, setCards] = useState<QuickCard[]>(() => loadQuickCards());
  const [password, setPassword] = useState('');
  const [openingBalance, setOpeningBalance] = useState('0');
  const [finalCash, setFinalCash] = useState('');
  const [formError, setFormError] = useState('');
  const [toast, setToast] = useState('');
  const [printSize, setPrintSize] = useState<'a4' | 'a5' | 'thermal'>('a4');
  const [catalog, setCatalog] = useState<HomeProductRow[]>([]);
  const openingRef = useRef<HTMLInputElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);

  const displayName =
    localStorage.getItem('user_profile_display_name') ||
    (isRtl ? 'المشرف العام' : 'Admin User');
  const avatar = localStorage.getItem('user_profile_avatar') || user?.avatar_url || '';
  const initials =
    !avatar && (displayName === 'المشرف العام' || displayName === 'Admin User')
      ? 'AU'
      : getUserInitials(displayName) || 'AU';

  const enabledCards = useMemo(() => cards.filter((card) => card.enabled), [cards]);
  const visibleCards = showAll ? enabledCards : enabledCards.slice(0, 10);
  const GoIcon = isRtl ? ChevronLeft : ChevronRight;

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3200);
  };

  const shiftMeta = useMemo(
    () => ({
      shiftNumbers: '—',
      employees: displayName,
      branches: isRtl ? '—' : '—',
      startDate: '—',
      endDate: '—',
      status: 'pending_receipt' as const,
      openingBalance: 0,
      bookBalance: 0,
      actualBalance: 0,
      difference: 0,
      count: 0,
    }),
    [displayName, isRtl],
  );

  useEffect(() => {
    let cancelled = false;
    const n = (v: unknown) => {
      const x = Number(v);
      return Number.isFinite(x) ? x : 0;
    };
    void (async () => {
      try {
        const [products, balances, movement] = await Promise.all([
          fetchProducts().catch(() => []),
          fetchStockBalances().catch(() => []),
          fetchGeneralItemMovementReport({}).catch(() => null),
        ]);
        if (cancelled) return;
        const qtyByCode = new Map<string, number>();
        for (const row of balances) {
          const code = String(row.product_code || '');
          if (!code) continue;
          qtyByCode.set(code, (qtyByCode.get(code) || 0) + n(row.quantity));
        }
        const soldById = new Map<string, { soldQty: number; soldValue: number; balance: number }>();
        for (const row of movement?.rows || []) {
          soldById.set(row.product_id, {
            soldQty: n(row.sold_qty),
            soldValue: n(row.sold_value),
            balance: n(row.balance_qty),
          });
        }
        const rows: HomeProductRow[] = products
          .filter((p) => p.is_active)
          .map((p) => {
            const sold = soldById.get(p.id);
            return {
              id: p.id,
              code: p.code || p.barcode || '',
              name: isRtl ? p.name_ar || p.name_en : p.name_en || p.name_ar,
              qty: sold?.balance ?? qtyByCode.get(p.code) ?? 0,
              costPrice: n(p.purchase_price),
              sellPrice: n(p.offer_price || p.sale_price),
              soldQty: sold?.soldQty ?? 0,
              soldValue: sold?.soldValue ?? 0,
            };
          });
        setCatalog(rows);
      } catch {
        if (!cancelled) setCatalog([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isRtl]);

  const topSelling = useMemo(() => {
    const ranked = catalog
      .filter((p) => p.soldQty > 0)
      .sort((a, b) => b.soldQty - a.soldQty || b.soldValue - a.soldValue)
      .slice(0, 5);
    const maxSold = ranked[0]?.soldQty || 1;
    return ranked.map((product, index) => ({
      ...product,
      rank: index + 1,
      totalRevenue: product.soldValue || product.soldQty * product.sellPrice,
      demandPercent: Math.max(12, Math.round((product.soldQty / maxSold) * 100)),
    }));
  }, [catalog]);

  const deadStock = useMemo(
    () =>
      catalog
        .filter((p) => p.qty > 0 && p.soldQty <= 0)
        .sort((a, b) => b.qty * b.costPrice - a.qty * a.costPrice)
        .slice(0, 5)
        .map((product) => ({
          ...product,
          deadQty: product.qty,
          lockedCapital: product.qty * (product.costPrice || product.sellPrice * 0.65),
        })),
    [catalog],
  );

  const applyShiftState = (open: boolean) => {
    setShiftOpen(open);
    localStorage.setItem('pos_shift_status', open ? 'open' : 'closed');
  };

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const open = await cashShiftsApi.myOpen();
        if (!cancelled) applyShiftState(Boolean(open?.id));
      } catch {
        /* keep the last known home state if the shift API is unreachable */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const openShiftModal = () => {
    setPassword('');
    setOpeningBalance('0');
    setFinalCash('');
    setFormError('');
    setShiftModalOpen(true);
  };

  const handleShiftSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (shiftBusy) return;
    if (!password.trim()) {
      setFormError(isRtl ? 'يرجى إدخال كلمة المرور' : 'Password is required');
      return;
    }
    if (shiftOpen) {
      if (finalCash === '' || finalCash === undefined || finalCash === null) {
        setFormError(
          isRtl
            ? 'يرجى إدخال الرصيد النقدي النهائي للوردية (حتى لو كان 0)'
            : 'Final cash balance is required (even if 0)',
        );
        return;
      }
      const amount = parseFloat(finalCash);
      if (isNaN(amount) || amount < 0) {
        setFormError(
          isRtl
            ? 'يرجى إدخال قيمة نقدية صحيحة أكبر من أو تساوي صفر'
            : 'Please enter a valid cash amount >= 0',
        );
        return;
      }
      setShiftBusy(true);
      try {
        const mine = await cashShiftsApi.myOpen();
        if (!mine?.id) {
          applyShiftState(false);
          setFormError(isRtl ? 'لا توجد وردية مفتوحة لإغلاقها' : 'There is no open shift to close');
          return;
        }
        await cashShiftsApi.close(mine.id, { actual_balance: String(amount) });
        applyShiftState(false);
        localStorage.setItem('pos_shift_final_cash', String(amount));
        setShiftModalOpen(false);
        setPassword('');
        setFinalCash('');
        setFormError('');
        showToast(
          isRtl
            ? `تم إغلاق الوردية الحالية بنجاح وتوريد الرصيد النهائي (${amount.toLocaleString('en-US', { minimumFractionDigits: 2 })} ج.م)`
            : `Current shift closed successfully with final balance (${amount.toFixed(2)} EGP)`,
        );
      } catch (err) {
        setFormError(err instanceof Error ? err.message : String(err));
      } finally {
        setShiftBusy(false);
      }
    } else {
      if (openingBalance === '' || openingBalance === undefined || openingBalance === null) {
        setFormError(
          isRtl
            ? 'يرجى إدخال الرصيد الافتتاحي للوردية (حتى لو كان 0)'
            : 'Opening cash balance is required (even if 0)',
        );
        return;
      }
      const amount = parseFloat(openingBalance);
      if (isNaN(amount) || amount < 0) {
        setFormError(
          isRtl
            ? 'يرجى إدخال قيمة نقدية صحيحة أكبر من أو تساوي صفر'
            : 'Please enter a valid cash amount >= 0',
        );
        return;
      }
      setShiftBusy(true);
      try {
        const opts = await cashShiftsApi.openOptions();
        if (opts.open_shift?.id) {
          applyShiftState(true);
          setShiftModalOpen(false);
          setPassword('');
          setFormError('');
          showToast(isRtl ? 'الوردية مفتوحة بالفعل' : 'Shift is already open');
          return;
        }
        if (!opts.can_open) {
          setFormError(opts.block_reason || (isRtl ? 'لا يمكن فتح وردية الآن' : 'Cannot open a shift now'));
          return;
        }
        const branch =
          opts.branches?.find((row) => row.id === activeBranchId) || opts.branches?.[0];
        const treasury = opts.treasuries?.[0];
        if (!branch || !treasury) {
          setFormError(isRtl ? 'لا يمكن فتح وردية — لا يوجد فرع أو خزينة' : 'Cannot open a shift — missing branch or treasury');
          return;
        }
        const created = await cashShiftsApi.open({
          branch: branch.id,
          treasury: treasury.id,
          opening_balance: String(amount),
        });
        const opened = created?.id ? created : await cashShiftsApi.myOpen();
        if (!opened?.id) {
          applyShiftState(false);
          setFormError(isRtl ? 'تم طلب فتح الوردية لكنها لم تبقَ مفتوحة' : 'The shift did not stay open');
          return;
        }
        const stillOpen = await cashShiftsApi.myOpen().catch(() => opened);
        if (!stillOpen?.id) {
          applyShiftState(false);
          setFormError(isRtl ? 'الوردية أُغلقت مباشرة بعد الفتح' : 'The shift closed right after opening');
          return;
        }
        applyShiftState(true);
        localStorage.setItem('pos_shift_opening_balance', String(amount));
        setShiftModalOpen(false);
        setPassword('');
        setOpeningBalance('0');
        setFormError('');
        showToast(
          isRtl
            ? `تم فتح وردية جديدة وتعيين الرصيد الافتتاحي (${amount.toLocaleString('en-US', { minimumFractionDigits: 2 })} ج.م)`
            : `New shift opened successfully with opening balance (${amount.toFixed(2)} EGP)`,
        );
      } catch (err) {
        applyShiftState(false);
        setFormError(err instanceof Error ? err.message : String(err));
      } finally {
        setShiftBusy(false);
      }
    }
  };

  const openCard = (card: QuickCard) => {
    navigateTab(card.tab);
    showToast(isRtl ? `الانتقال إلى ${card.nameAr}` : `Navigating to ${card.nameEn}`);
  };

  const toggleCardEnabled = (id: string) => {
    setCards((prev) => {
      const next = prev.map((card) =>
        card.id === id ? { ...card, enabled: !card.enabled } : card,
      );
      persistQuickCards(next);
      return next;
    });
  };

  const printShiftReport = () => {
    if (!document.getElementById('shift-report-print-area')) return;
    const style = document.createElement('style');
    style.id = 'print-page-style';
    let page = 'A4 portrait';
    if (printSize === 'thermal') page = '80mm auto';
    else if (printSize === 'a5') page = 'A5 portrait';
    style.innerHTML = `@media print { @page { size: ${page}; margin: 0; } }`;
    document.head.appendChild(style);
    showToast(isRtl ? 'جاري تجهيز تقرير الوردية للطباعة...' : 'Preparing shift report for print...');
    setTimeout(() => {
      window.print();
      document.getElementById('print-page-style')?.remove();
    }, 300);
  };

  return (
    <div
      className={cn(
        'studio-home space-y-6 max-w-7xl mx-auto pb-16 font-sans select-none',
        isRtl ? 'rtl text-right' : 'ltr text-left',
      )}
    >
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-5 left-1/2 -translate-x-1/2 z-[200] bg-emerald-600 text-white px-5 py-2.5 rounded-xl shadow-2xl flex items-center gap-2 font-bold text-xs"
          >
            <Check size={16} strokeWidth={3} />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="bg-white shadow-sm border border-gray-300 rounded-[8px] h-[76px] pt-[9px] pb-[9px] px-[10px] my-0 -mx-[8px] mb-5">
        <div className="flex items-center justify-between h-full gap-4">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-12 h-12 rounded-[8px] overflow-hidden border border-[#FF6900]/40 shadow-xs flex items-center justify-center bg-orange-50/80 text-[#FF6900] font-black text-lg shrink-0">
              {avatar ? (
                <img src={avatar} alt="User" className="w-full h-full object-cover" />
              ) : (
                <span className="text-[#FF6900]">{initials.slice(0, 2).toUpperCase()}</span>
              )}
            </div>
            <div className="space-y-0.5 overflow-hidden">
              <span className="text-[10px] sm:text-[11px] font-medium text-slate-500 block leading-tight truncate">
                {isRtl ? 'أهلاً بعودتك' : 'Welcome back'}
              </span>
              <h1 className="text-[12px] sm:text-[13px] font-black text-slate-900 truncate leading-tight">
                {displayName}
              </h1>
            </div>
          </div>

          <div className="flex flex-col justify-center items-end rtl:items-start gap-1 shrink-0">
            {shiftOpen ? (
              <div className="flex flex-col gap-1 items-end rtl:items-start">
                <button
                  type="button"
                  onClick={openShiftModal}
                  className="w-[125px] sm:w-[145px] h-[32px] px-2 text-[11px] font-black text-red-600 bg-red-50/50 hover:bg-red-100/70 border border-red-200 rounded-[6px] shadow-sm cursor-pointer flex items-center justify-center gap-1.5 transition-all outline-none"
                  title={isRtl ? 'إغلاق الوردية الحالية' : 'Close Shift'}
                >
                  <AlertTriangle size={16} className="text-[#FF6900] shrink-0 stroke-[2.5]" />
                  <span className="whitespace-nowrap">{isRtl ? 'إغلاق الوردية' : 'Close Shift'}</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShiftReportOpen(true);
                  }}
                  className="w-[125px] sm:w-[145px] h-[32px] px-2 text-[11px] font-black text-white bg-emerald-600 hover:bg-emerald-700 border border-emerald-500 rounded-[6px] shadow-sm cursor-pointer flex items-center justify-center gap-1.5 transition-all outline-none"
                >
                  <FileText size={16} className="text-white shrink-0 stroke-[2.5]" />
                  <span className="whitespace-nowrap">{isRtl ? 'تقرير الوردية' : 'Shift Report'}</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={openShiftModal}
                className="w-[145px] h-[44px] px-2 text-[11px] font-black text-emerald-600 bg-emerald-50/30 hover:bg-emerald-100/50 border border-emerald-200 rounded-[8px] shadow-sm cursor-pointer flex items-center justify-center gap-2 transition-all outline-none group"
                title={isRtl ? 'فتح وردية جديدة' : 'Open New Shift'}
              >
                <Plus size={18} className="text-[#FF6900] shrink-0 stroke-[3] group-hover:scale-110 transition-transform" />
                <span className="whitespace-nowrap">{isRtl ? 'فتح وردية جديدة' : 'Open New Shift'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <LayoutGrid className="w-4 h-4 text-orange-500" />
            <h2 className="text-sm font-black text-slate-800">
              {isRtl ? 'إجراءات سريعة' : 'Quick Actions'}
            </h2>
            <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-bold">
              {isRtl ? `${enabledCards.length} كارت متاح` : `${enabledCards.length} active`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowAll((value) => !value)}
            className="text-xs font-bold text-[#FF6900] hover:text-[#e55e00] flex items-center gap-1 transition cursor-pointer"
          >
            <span>{showAll ? (isRtl ? 'إخفاء الكل' : 'Hide All') : isRtl ? 'إظهار الكل' : 'Show All'}</span>
            <ChevronRight
              size={13}
              className={cn(
                'transition-transform',
                isRtl ? (showAll ? '-rotate-90' : 'rotate-180') : showAll ? 'rotate-90' : '',
              )}
            />
          </button>
        </div>

        {enabledCards.length > 0 ? (
          <div className="space-y-4">
            <motion.div
              layout
              className="grid gap-3 transition-all duration-500 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
            >
              <AnimatePresence>
                {visibleCards.map((card, index) => {
                  const tone = COLOR_MAP[card.color];
                  const Icon = ICONS[card.iconName] || LayoutGrid;
                  return (
                    <motion.div
                      key={card.id}
                      role="button"
                      tabIndex={0}
                      layout
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      onClick={() => openCard(card)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          openCard(card);
                        }
                      }}
                      style={index === 9 ? { marginBottom: 5 } : undefined}
                      className={cn(
                        'p-3.5 rounded-[8px] border transition-all duration-200 cursor-pointer flex flex-col justify-between group shadow-2xs hover:shadow-md hover:-translate-y-0.5 min-h-[148px]',
                        tone.bg,
                        tone.border,
                        index === 9 && 'mb-[5px]',
                      )}
                    >
                      <div className="space-y-2">
                        <div
                          className={cn(
                            'w-10 h-10 rounded-xl flex items-center justify-center shadow-xs transition-transform group-hover:scale-105 shrink-0',
                            tone.iconBg,
                          )}
                        >
                          <Icon className="w-5 h-5" strokeWidth={2.2} />
                        </div>
                        <div>
                          <h3 className="text-xs font-black text-slate-900 group-hover:text-slate-950 leading-snug line-clamp-1 h-[18px]">
                            {isRtl ? card.nameAr : card.nameEn}
                          </h3>
                          <p className="text-[10px] text-slate-500 line-clamp-2 mt-1 leading-snug h-[28px]">
                            {isRtl ? card.descAr : card.descEn}
                          </p>
                        </div>
                      </div>
                      <div className="pt-2.5 flex items-center justify-between text-[11px] font-bold border-t border-black/5 mt-2 shrink-0">
                        <span className={cn('text-[10px]', tone.accent)}>
                          {isRtl ? 'فتح الشاشة' : 'Launch'}
                        </span>
                        <GoIcon
                          size={12}
                          className={cn(
                            'transition-transform group-hover:translate-x-1',
                            isRtl && 'rotate-180 group-hover:-translate-x-1',
                            tone.accent,
                          )}
                        />
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>

              <motion.div
                role="button"
                tabIndex={0}
                layout
                onClick={() => setCustomizeOpen(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setCustomizeOpen(true);
                  }
                }}
                style={{ marginBottom: 0 }}
                className="p-3.5 rounded-[8px] border border-dashed border-gray-300 bg-slate-50/50 hover:bg-slate-50 hover:border-[#FF6900] transition-all duration-200 cursor-pointer flex flex-col items-center justify-center gap-3 group min-h-[148px] mb-0"
              >
                <div className="w-12 h-12 rounded-full bg-white border border-gray-200 flex items-center justify-center shadow-sm group-hover:border-[#FF6900] group-hover:text-[#FF6900] transition-colors">
                  <Plus size={24} strokeWidth={2.5} />
                </div>
                <div className="text-center">
                  <h3 className="text-[11px] font-black text-slate-800">
                    {isRtl ? 'إضافة إجراء جديد' : 'Add New Action'}
                  </h3>
                </div>
              </motion.div>
            </motion.div>
          </div>
        ) : (
          <div className="p-8 bg-white border border-dashed border-gray-300 rounded-2xl text-center space-y-2">
            <Flame className="w-6 h-6 text-orange-400 mx-auto" />
            <h4 className="text-xs font-bold text-slate-700">
              {isRtl
                ? 'لم تقم بتفعيل أي كروت وصول سريع بعد'
                : 'No quick access cards are enabled yet'}
            </h4>
            <button
              type="button"
              onClick={() => setCustomizeOpen(true)}
              className="text-xs font-bold text-[#FF6900] underline cursor-pointer"
            >
              {isRtl
                ? 'اضغط هنا لاختيار وتفعيل كروت صفحتك الرئيسية'
                : 'Click here to customize your home cards'}
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-12 relative z-10">
        <div className="bg-white border border-gray-300 rounded-[8px] p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray-200">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              <div>
                <h3 className="text-sm font-black text-slate-800">
                  {isRtl ? 'الأصناف الأكثر طلباً ومبيعاً' : 'Best-Selling & High-Demand Products'}
                </h3>
                <p className="text-[11px] text-slate-400">
                  {isRtl
                    ? 'الأعلى مبيعاً وإيراداً خلال الفترة الحالية'
                    : 'Top revenue and sales volume items'}
                </p>
              </div>
            </div>
            <span className="text-[10.5px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
              {isRtl ? 'رائجة بالطلب' : 'Hot Selling'}
            </span>
          </div>

          <div className="space-y-2.5">
            {topSelling.length === 0 ? (
              <div className="py-8 text-center text-[11px] font-bold text-slate-400">
                {isRtl ? 'لا توجد مبيعات مسجّلة بعد' : 'No product sales recorded yet'}
              </div>
            ) : null}
            {topSelling.map((item) => (
              <div
                key={item.id}
                className="p-2.5 rounded-[8px] border border-gray-100 hover:border-gray-300 hover:bg-slate-50/70 transition flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={cn(
                      'w-7 h-7 rounded-lg flex items-center justify-center font-black text-xs shrink-0',
                      item.rank === 1
                        ? 'bg-amber-100 text-amber-700 border border-amber-300'
                        : item.rank === 2
                          ? 'bg-slate-200 text-slate-700'
                          : item.rank === 3
                            ? 'bg-orange-100 text-orange-700'
                            : 'bg-slate-100 text-slate-500',
                    )}
                  >
                    #{item.rank}
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-slate-900 truncate" title={item.name}>
                      {item.name}
                    </h4>
                    <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono">
                      <span>{item.code}</span>
                      <span>•</span>
                      <span className="text-emerald-700 font-bold">
                        {item.soldQty} {isRtl ? 'قطعة مباعة' : 'sold'}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="text-right rtl:text-left shrink-0">
                  <span className="font-mono font-black text-xs text-slate-800 block">
                    {item.totalRevenue.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                  </span>
                  <div className="w-16 h-1.5 bg-gray-200 rounded-full overflow-hidden mt-1 inline-block">
                    <div
                      className="h-full bg-emerald-500 rounded-full"
                      style={{ width: `${item.demandPercent}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={() => navigateTab('products-list')}
              className="w-full py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-gray-200 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>{isRtl ? 'عرض تقارير مبيعات كافة الأصناف' : 'View All Product Sales Reports'}</span>
              <GoIcon size={12} />
            </button>
          </div>
        </div>

        <div className="bg-white border border-gray-300 rounded-[8px] p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray-200">
            <div className="flex items-center gap-2">
              <Snowflake className="w-4 h-4 text-rose-500" />
              <div>
                <h3 className="text-sm font-black text-slate-800">
                  {isRtl ? 'الأصناف الراكدة (حركة منعدمة)' : 'Dead Stock & Zero-Sales Inventory'}
                </h3>
                <p className="text-[11px] text-slate-400">
                  {isRtl
                    ? 'أصناف ذات رصيد مخزني مكدس لم تسجل حركة بيع'
                    : 'Stock with zero sales requiring clearance'}
                </p>
              </div>
            </div>
            <span className="text-[10.5px] font-extrabold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full">
              {isRtl ? 'رواكد مخزنية' : 'Dead Stock'}
            </span>
          </div>

          <div className="space-y-2.5">
            {deadStock.length === 0 ? (
              <div className="py-8 text-center text-[11px] font-bold text-slate-400">
                {isRtl ? 'لا توجد أصناف راكدة في المخزن' : 'No dead-stock items in inventory'}
              </div>
            ) : null}
            {deadStock.map((item) => (
              <div
                key={item.id}
                className="p-2.5 rounded-[8px] border border-gray-100 hover:border-gray-300 hover:bg-slate-50/70 transition flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center font-black text-[10px] shrink-0">
                    <Snowflake size={13} />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-slate-900 truncate" title={item.name}>
                      {item.name}
                    </h4>
                    <div className="flex items-center gap-2 text-[10px] text-slate-400">
                      <span className="font-mono">{item.code}</span>
                      <span>•</span>
                      <span className="text-rose-600 font-bold">
                        {item.deadQty} {isRtl ? 'قطعة راكدة' : 'idle pcs'}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right rtl:text-left">
                    <span className="text-[11px] font-black text-slate-800 font-mono block">
                      {item.lockedCapital.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                    </span>
                    <span className="text-[9.5px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded-xs border border-amber-200 block">
                      {isRtl ? 'بدون حركة بيع' : 'zero sales'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigateTab('product-offers');
                      showToast(
                        isRtl
                          ? `تطبيق عرض خاص على ${item.name}`
                          : `Create promo for ${item.name}`,
                      );
                    }}
                    title={isRtl ? 'عمل عرض ترويجي / تخفيض السعر' : 'Apply promo offer'}
                    className="p-1.5 rounded-lg bg-orange-50 hover:bg-[#FF6900] text-[#FF6900] hover:text-white border border-orange-200 transition cursor-pointer"
                  >
                    <Tag size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={() => navigateTab('product-offers')}
              className="w-full py-2 bg-orange-50/70 hover:bg-orange-100 text-[#FF6900] border border-orange-200 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Tag size={12} />
              <span>
                {isRtl
                  ? 'تطبيق عروض وتصفيات على كافة الأصناف الراكدة'
                  : 'Apply Clearance Offers on Dead Stock'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Shift report modal — Studio WN parity */}
      <AnimatePresence>
        {shiftReportOpen && (
          <div
            className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
            dir={isRtl ? 'rtl' : 'ltr'}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={cn(
                'bg-white rounded-[12px] shadow-2xl overflow-hidden flex flex-col transition-all border border-gray-200 mx-auto',
                printSize === 'thermal'
                  ? 'w-[380px] max-w-full h-[92vh]'
                  : printSize === 'a5'
                    ? 'w-[90vw] max-w-3xl h-[88vh]'
                    : 'w-[95vw] max-w-5xl h-[88vh]',
              )}
            >
              <div className="bg-[#FF6900] text-white px-4 h-[46px] flex items-center justify-between shrink-0 print:hidden">
                <div className="flex items-center gap-2">
                  <ClipboardList size={17} className="text-white" />
                  <h3 className="font-bold text-[14px]">
                    {isRtl
                      ? `تقرير الوردية الحالية #${shiftMeta.shiftNumbers} - (${shiftMeta.employees})`
                      : `Shift Report #${shiftMeta.shiftNumbers} - (${shiftMeta.employees})`}
                  </h3>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500 text-white border border-emerald-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                    {isRtl ? 'مفتوحة' : 'Open'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShiftReportOpen(false)}
                  className="p-1 hover:bg-white/20 rounded-md text-white transition-colors cursor-pointer"
                >
                  <XIcon size={18} />
                </button>
              </div>

              <div
                id="shift-report-print-area"
                className="p-3.5 flex flex-col gap-3 flex-1 overflow-auto bg-gray-50 print-container print:bg-white print:overflow-visible print:p-0"
              >
                <div className="hidden print:block text-center border-b-2 border-dashed border-gray-400 pb-3 mb-3">
                  <h2 className="text-lg font-black">{isRtl ? 'تقرير الوردية' : 'Shift Report'}</h2>
                  <p className="text-xs text-gray-500 mt-0.5">{new Date().toLocaleString()}</p>
                </div>

                <div className="bg-white border border-gray-200 rounded-lg p-2.5 shadow-xs grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="space-y-0.5">
                    <span className="text-gray-400 text-[10px] block">
                      {isRtl ? 'الموظف المسؤول:' : 'Employee:'}
                    </span>
                    <span className="font-extrabold text-slate-800 text-[11px] truncate block">
                      {shiftMeta.employees}
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-gray-400 text-[10px] block">{isRtl ? 'الفرع:' : 'Branch:'}</span>
                    <span className="font-bold text-slate-800 text-[11px] truncate block">
                      {shiftMeta.branches}
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-gray-400 text-[10px] block">
                      {isRtl ? 'بداية الوردية:' : 'Start:'}
                    </span>
                    <span className="font-mono text-slate-700 text-[11px]">{shiftMeta.startDate}</span>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-gray-400 text-[10px] block">
                      {isRtl ? 'نهاية الوردية:' : 'End:'}
                    </span>
                    <span className="font-mono text-slate-700 text-[11px]">
                      {isRtl ? 'قيد العمل' : 'In Progress'}
                    </span>
                  </div>
                </div>

                <ShiftCashReportPanel
                  lang={isRtl ? 'ar' : 'en'}
                  count={shiftMeta.count}
                  printSize={printSize}
                />

                {shiftMeta.status !== 'open' && (
                  <div
                    className={cn(
                      'p-2.5 rounded-lg border text-xs flex items-center justify-between font-bold',
                      shiftMeta.difference === 0
                        ? 'bg-slate-50 border-gray-300'
                        : shiftMeta.difference < 0
                          ? 'bg-red-50 border-red-200 text-red-700'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-700',
                    )}
                  >
                    <div>
                      <span>
                        {isRtl ? 'الرصيد الفعلي المستلم من الكاشير:' : 'Actual Cash Received:'}{' '}
                      </span>
                      <span className="font-black font-mono mx-1">
                        {shiftMeta.actualBalance.toLocaleString()} ج.م
                      </span>
                    </div>
                    <div>
                      <span>{isRtl ? 'الفارق (عجز / زيادة):' : 'Difference:'} </span>
                      <span className="font-black font-mono text-sm">
                        {shiftMeta.difference > 0
                          ? `+${shiftMeta.difference.toLocaleString()}`
                          : shiftMeta.difference.toLocaleString()}{' '}
                        ج.م
                      </span>
                    </div>
                  </div>
                )}

                <ShiftHandoverSummaryPanel
                  lang={isRtl ? 'ar' : 'en'}
                  count={shiftMeta.count}
                  printSize={printSize}
                />
              </div>

              <div className="bg-white border-t border-gray-200 p-2.5 px-4 shrink-0 flex items-center justify-between print:hidden">
                <button
                  type="button"
                  onClick={() => setShiftReportOpen(false)}
                  className="px-4 h-[32px] flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg transition-colors cursor-pointer"
                >
                  {isRtl ? 'إغلاق' : 'Close'}
                </button>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <select
                      value={printSize}
                      onChange={(e) => setPrintSize(e.target.value as 'a4' | 'a5' | 'thermal')}
                      className="appearance-none h-[32px] bg-white border border-slate-300 rounded-lg text-slate-700 font-bold text-[11px] px-2.5 pr-7 hover:bg-gray-50 hover:border-[#FF6900] transition-colors shadow-2xs outline-none cursor-pointer"
                    >
                      <option value="a4">{isRtl ? 'حجم A4' : 'A4 Size'}</option>
                      <option value="a5">{isRtl ? 'حجم A5' : 'A5 Size'}</option>
                      <option value="thermal">{isRtl ? 'حراري (كاشير)' : 'Thermal'}</option>
                    </select>
                    <ChevronDown
                      size={13}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={printShiftReport}
                    className="h-[32px] px-4 bg-[#FF6900] hover:bg-[#e65c00] rounded-lg text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
                  >
                    <Printer size={14} />
                    {isRtl ? 'طباعة التقرير' : 'Print Report'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Open / close shift modal — Studio WN parity */}
      <AnimatePresence>
        {shiftModalOpen && (
          <div
            className="studio-home-shift-overlay fixed inset-0 z-[100] flex items-center justify-center p-4"
            style={{
              backgroundColor: 'rgba(15, 23, 42, 0.18)',
              backdropFilter: 'blur(8px) saturate(1.08)',
              WebkitBackdropFilter: 'blur(8px) saturate(1.08)',
            }}
            dir={isRtl ? 'rtl' : 'ltr'}
          >
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[85vh] border border-gray-200 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-4 bg-[#FF6900] text-white flex items-center justify-between rounded-t-xl h-[48px] sm:h-[56px] shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center shrink-0">
                    {shiftOpen ? (
                      <AlertTriangle size={18} className="text-white" />
                    ) : (
                      <Lock size={18} className="text-white" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-[14px] sm:text-[15px] font-black text-white leading-tight">
                      {shiftOpen
                        ? isRtl
                          ? 'إغلاق الوردية الحالية'
                          : 'Close Current Shift'
                        : isRtl
                          ? 'فتح وردية جديدة'
                          : 'Open New Shift'}
                    </h3>
                    <p className="text-[10px] sm:text-[11px] font-medium text-white/90 leading-tight">
                      {isRtl
                        ? 'تسجيل إلكتروني لحركات وردية الكاشير'
                        : 'POS Cashier Shift Registration'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShiftModalOpen(false);
                    setPassword('');
                    setFormError('');
                  }}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
                >
                  <XIcon size={18} />
                </button>
              </div>

              <form
                onSubmit={handleShiftSubmit}
                className="p-4 sm:p-5 overflow-y-auto overflow-x-hidden flex-1 space-y-4"
              >
                {formError && (
                  <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold rounded-lg flex items-center gap-2">
                    <AlertTriangle size={14} className="shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-black text-slate-700 flex items-center gap-1.5">
                    <KeyRound size={14} className="text-[#FF6900]" />
                    <span>
                      {isRtl ? 'كلمة سر المستخدم أو المشرف *' : 'User / Supervisor Password *'}
                    </span>
                  </label>
                  <input
                    type="password"
                    name="supervisor-password"
                    autoComplete="current-password"
                    required
                    autoFocus
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (formError) setFormError('');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !shiftOpen && openingRef.current) {
                        e.preventDefault();
                        openingRef.current.focus();
                        openingRef.current.select();
                      }
                    }}
                    className="w-full h-[40px] px-3.5 bg-slate-50 hover:bg-white focus:bg-white border border-gray-300 rounded-[6px] text-xs font-bold text-slate-800 outline-none focus:border-[#FF6900] transition"
                  />
                </div>

                {!shiftOpen && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-slate-700 flex items-center gap-1.5">
                      <DollarSign size={14} className="text-[#FF6900]" />
                      <span>
                        {isRtl
                          ? 'الرصيد الافتتاحي للوردية (نقدية البداية بالدرج) *'
                          : 'Opening Cash Drawer Balance *'}
                      </span>
                    </label>
                    <div className="relative">
                      <input
                        ref={openingRef}
                        type="number"
                        required
                        min="0"
                        step="any"
                        placeholder="0"
                        value={openingBalance}
                        onChange={(e) => {
                          setOpeningBalance(e.target.value);
                          if (formError) setFormError('');
                        }}
                        onFocus={(e) => e.target.select()}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && submitRef.current) {
                            e.preventDefault();
                            submitRef.current.focus();
                          }
                        }}
                        className="w-full h-[40px] ps-3.5 pe-10 bg-slate-50 hover:bg-white focus:bg-white border border-gray-300 rounded-[6px] text-xs font-bold font-mono text-slate-800 outline-none focus:border-[#FF6900] transition"
                      />
                      <span className="absolute left-3 rtl:left-3 ltr:right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 pointer-events-none">
                        {isRtl ? 'ج.م' : 'EGP'}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-500 font-bold block">
                      {isRtl
                        ? 'القيمة الافتراضية صفر (0)، ويجب إدخال رصيد البداية حتى لو كان 0.'
                        : 'Default is 0. Initial cash balance is mandatory (enter 0 if none).'}
                    </span>
                  </div>
                )}

                {shiftOpen && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                      <Wallet size={14} className="text-[#FF6900]" />
                      <span>
                        {isRtl
                          ? 'الرصيد النقدي النهائي للوردية (المبلغ الفعلي بالدرج) *'
                          : 'Final Closing Cash Balance *'}
                      </span>
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        required
                        min="0"
                        step="any"
                        placeholder="0.00"
                        value={finalCash}
                        onChange={(e) => {
                          setFinalCash(e.target.value);
                          if (formError) setFormError('');
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && submitRef.current) {
                            e.preventDefault();
                            submitRef.current.focus();
                          }
                        }}
                        className="w-full h-[40px] px-3.5 bg-slate-50 hover:bg-white focus:bg-white border border-gray-300 rounded-[6px] text-xs font-black font-mono text-slate-900 outline-none focus:border-[#FF6900] transition"
                      />
                      <span className="absolute left-3 rtl:left-3 ltr:right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 pointer-events-none">
                        {isRtl ? 'ج.م' : 'EGP'}
                      </span>
                    </div>
                    <span className="text-[10px] text-amber-700 font-bold block">
                      {isRtl
                        ? '⚠️ إدخال الرصيد النقدي النهائي إلزامي لإتمام الإغلاق (يجب إدخاله حتى لو كان 0).'
                        : '⚠️ Final cash balance is mandatory to close the shift (enter 0 if empty).'}
                    </span>
                  </div>
                )}

                {shiftOpen && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs space-y-1">
                    <span className="font-bold text-amber-800 block">
                      {isRtl ? 'تنبيه إقفال الوردية:' : 'Shift Closing Alert:'}
                    </span>
                    <p className="text-[11px] text-amber-700 leading-relaxed font-medium">
                      {isRtl
                        ? 'سيتم ترحيل إجمالي مبيعات الوردية وإصدار تقرير Z-Report ومطابقة الرصيد المدخل مع الحركات المسجلة.'
                        : 'Closing this shift will generate Z-Report and reconcile the entered cash balance with transactions.'}
                    </p>
                  </div>
                )}

                <div className="pt-3 border-t border-gray-200 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShiftModalOpen(false);
                      setPassword('');
                      setFormError('');
                    }}
                    className="px-4 h-[36px] bg-white hover:bg-slate-50 text-slate-600 font-bold rounded-[6px] text-xs transition cursor-pointer flex items-center gap-1.5 border border-gray-200"
                  >
                    <ArrowRight size={13} className={isRtl ? '' : 'rotate-180'} />
                    <span>{isRtl ? 'إلغاء ورجوع' : 'Cancel & Return'}</span>
                  </button>
                  <button
                    ref={submitRef}
                    type="submit"
                    disabled={shiftBusy}
                    className={cn(
                      'px-5 h-[36px] text-white font-black rounded-[6px] text-xs transition flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95 focus:ring-2 focus:ring-[#FF6900] focus:ring-offset-1 outline-none',
                      shiftOpen
                        ? 'bg-rose-600 hover:bg-rose-700'
                        : 'bg-[#FF6900] hover:bg-[#e05d00]',
                    )}
                  >
                    <Check size={14} strokeWidth={3} />
                    <span>
                      {shiftOpen
                        ? isRtl
                          ? 'تأكيد إغلاق الوردية'
                          : 'Confirm Close Shift'
                        : isRtl
                          ? 'فتح وردية'
                          : 'Open Shift'}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Customize quick actions modal — Studio WN parity */}
      <AnimatePresence>
        {customizeOpen && (
          <div
            className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
            dir={isRtl ? 'rtl' : 'ltr'}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white rounded-2xl w-full max-w-2xl border border-gray-300 shadow-2xl overflow-hidden flex flex-col max-h-[85vh] font-[Cairo]"
            >
              <div className="h-[56px] px-5 bg-[#FF6900] text-white flex justify-between items-center shrink-0">
                <div className="flex items-center gap-2">
                  <Settings size={20} />
                  <h3 className="font-black text-sm sm:text-base">
                    {isRtl ? 'تخصيص الإجراءات السريعة' : 'Customize Quick Actions'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setCustomizeOpen(false)}
                  className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-all cursor-pointer"
                >
                  <XIcon size={18} />
                </button>
              </div>

              <div className="p-5 overflow-y-auto space-y-6">
                <div className="bg-orange-50/50 border border-orange-100 p-4 rounded-xl">
                  <p className="text-xs font-bold text-slate-700 leading-relaxed">
                    {isRtl
                      ? 'اختر الإجراءات التي تظهر في صفحتك الرئيسية لتسهيل الوصول إليها بضغطة واحدة. يمكنك تفعيل حتى 12 إجراء سريعة.'
                      : 'Choose actions to show on your home page for quick access. You can enable up to 12 quick actions.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {DEFAULT_QUICK_CARDS.map((card) => {
                    const enabled = cards.some((c) => c.id === card.id && c.enabled);
                    const tone = COLOR_MAP[card.color];
                    const Icon = ICONS[card.iconName] || LayoutGrid;
                    return (
                      <div
                        key={card.id}
                        onClick={() => toggleCardEnabled(card.id)}
                        className={cn(
                          'p-3 rounded-xl border-2 transition-all cursor-pointer flex items-center gap-3',
                          enabled
                            ? 'border-[#FF6900] bg-orange-50/20'
                            : 'border-gray-100 bg-white hover:border-gray-200',
                        )}
                      >
                        <div
                          className={cn(
                            'w-10 h-10 rounded-lg flex items-center justify-center shrink-0',
                            tone.iconBg,
                          )}
                        >
                          <Icon className="w-5 h-5" strokeWidth={2.2} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-black text-slate-800">
                            {isRtl ? card.nameAr : card.nameEn}
                          </h4>
                          <p className="text-[10px] text-slate-500 truncate">
                            {isRtl ? card.descAr : card.descEn}
                          </p>
                        </div>
                        <div
                          className={cn(
                            'w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors',
                            enabled
                              ? 'bg-[#FF6900] border-[#FF6900] text-white'
                              : 'border-gray-200',
                          )}
                        >
                          {enabled && <Check size={12} strokeWidth={3} />}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="p-4 bg-slate-50 border-t border-gray-200 flex justify-end shrink-0">
                <button
                  type="button"
                  onClick={() => setCustomizeOpen(false)}
                  className="px-6 py-2 bg-[#FF6900] text-white text-xs font-black rounded-lg shadow-sm hover:bg-[#e65c00] transition-all active:scale-95"
                >
                  {isRtl ? 'تم وحفظ الإعدادات' : 'Done & Save Settings'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
