/* eslint-disable @typescript-eslint/no-explicit-any */
// @ts-nocheck
/**
 * نقاط البيع داخل موديول المبيعات — تدفق ذكي:
 * امسح باركود → عدّل السلة → اختَر الدفع → بيع فوري
 * Visual language = Kipu sales (#FF6900, Cairo, rounded-[8px]).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ShoppingBag,
  ScanLine,
  X as XIcon,
  Plus,
  Minus,
  Trash2,
  User,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Banknote,
  Landmark,
  Wallet,
  CreditCard,
  Package,
  Maximize2,
  Minimize2,
  History,
  Loader2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '../lib/utils';
import {
  createPosSale,
  fetchPosContext,
  fetchPosSales,
  searchPosProducts,
  effectivePosSellPrice,
  posProductSellPrice,
  type PosProductHit,
  type PosCompositeHit,
  type SaleDto,
} from '@/lib/api/pos';
import { fetchBranches } from '@/lib/api/branches';
import { ensureOpenCashShift, salesDtoToCanvas } from '../salesPersistence';

type Lang = 'ar' | 'en';
type PayMethod = 'cash' | 'card' | 'wallet' | 'credit';

type CartLine = {
  key: string;
  kind: 'variant' | 'composite';
  variant?: string;
  composite?: string;
  name: string;
  code: string;
  size: string;
  color: string;
  qty: number;
  unitPrice: number;
  listPrice: number;
  discountPercent: number;
  available: number;
};

type CustomerOpt = {
  id: string;
  code: string;
  name: string;
  phone: string;
};

const PAY_OPTS: { id: PayMethod; ar: string; en: string; icon: typeof Banknote }[] = [
  { id: 'cash', ar: 'نقدي', en: 'Cash', icon: Banknote },
  { id: 'card', ar: 'بطاقة', en: 'Card', icon: Landmark },
  { id: 'wallet', ar: 'محفظة', en: 'Wallet', icon: Wallet },
  { id: 'credit', ar: 'آجل', en: 'Credit', icon: CreditCard },
];

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuid(v: unknown): boolean {
  return typeof v === 'string' && UUID_RE.test(v.trim());
}

function money(n: number, isAr: boolean) {
  return `${(Number(n) || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })} ${isAr ? 'ج.م' : 'EGP'}`;
}

function lineAmount(ln: CartLine) {
  const base = ln.qty * ln.unitPrice;
  return Math.max(0, base - (base * (ln.discountPercent || 0)) / 100);
}

function normalizeCustomers(customers: any[]): CustomerOpt[] {
  return (customers || [])
    .map((c) => {
      const apiId = c.apiId || c.api_id || c.customer_id || '';
      const rawId = c.id || '';
      const uuid = isUuid(apiId) ? String(apiId) : isUuid(rawId) ? String(rawId) : '';
      return {
        id: uuid,
        code: String(c.code || (!isUuid(rawId) ? rawId : '') || ''),
        name: String(c.nameAr || c.name_ar || c.name || c.nameEn || c.name_en || ''),
        phone: String(c.phone || c.mobile || c.whatsapp || ''),
      };
    })
    .filter((c) => c.id);
}

async function ensureBranchHeader() {
  if (localStorage.getItem('active_branch_id')) return;
  const branches = await fetchBranches().catch(() => []);
  if (branches[0]) localStorage.setItem('active_branch_id', branches[0].id);
}

export function SalesPosTab({
  lang = 'ar',
  customers = [],
  setSalesInvoices,
  setActiveSubTab,
}: {
  lang?: Lang;
  customers?: any[];
  setSalesInvoices?: (rows: any[] | ((prev: any[]) => any[])) => void;
  setActiveSubTab?: (tab: string) => void;
}) {
  const isAr = lang === 'ar';
  const scanRef = useRef<HTMLInputElement>(null);
  const customerOpts = useMemo(() => normalizeCustomers(customers), [customers]);

  const [fullscreen, setFullscreen] = useState(false);
  const [ctxLabel, setCtxLabel] = useState('');
  const [scanQ, setScanQ] = useState('');
  const [suggestions, setSuggestions] = useState<{
    products: PosProductHit[];
    composites: PosCompositeHit[];
  }>({ products: [], composites: [] });
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [quickPicks, setQuickPicks] = useState<PosProductHit[]>([]);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customerId, setCustomerId] = useState('');
  const [customerQuery, setCustomerQuery] = useState('');
  const [customerOpen, setCustomerOpen] = useState(false);
  const [payMethod, setPayMethod] = useState<PayMethod>('cash');
  const [discount, setDiscount] = useState('');
  const [notes, setNotes] = useState('');
  const [recentSales, setRecentSales] = useState<SaleDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [variantPick, setVariantPick] = useState<PosProductHit | null>(null);
  const [lastSaleCode, setLastSaleCode] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  };

  const hydrate = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (!localStorage.getItem('access_token')) {
        setLoading(false);
        return;
      }
      await ensureBranchHeader();
      const [ctx, stock, sales] = await Promise.all([
        fetchPosContext().catch(() => null),
        searchPosProducts({ inStock: true, limit: 36 }).catch(() => ({
          products: [],
          composites: [],
        })),
        fetchPosSales().catch(() => []),
      ]);
      if (ctx) {
        setCtxLabel(
          `${ctx.branch?.name_ar || ctx.branch?.name_en || ''} · ${ctx.warehouse?.name_ar || ''}`.trim(),
        );
      }
      setQuickPicks(Array.isArray(stock?.products) ? stock.products.slice(0, 24) : []);
      setRecentSales(Array.isArray(sales) ? sales.slice(0, 8) : []);
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setLoading(false);
      setTimeout(() => scanRef.current?.focus(), 80);
    }
  }, []);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    const q = scanQ.trim();
    if (q.length < 2) {
      setSuggestions({ products: [], composites: [] });
      return;
    }
    let cancelled = false;
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await searchPosProducts({ q, limit: 12 });
        if (!cancelled) {
          setSuggestions({
            products: res.products || [],
            composites: res.composites || [],
          });
          setSuggestOpen(true);
        }
      } catch {
        if (!cancelled) setSuggestions({ products: [], composites: [] });
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 220);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [scanQ]);

  const customerSuggestions = useMemo(() => {
    const q = customerQuery.trim().toLowerCase();
    if (!q) return customerOpts.slice(0, 8);
    return customerOpts
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.code.toLowerCase().includes(q) ||
          c.phone.includes(q),
      )
      .slice(0, 8);
  }, [customerQuery, customerOpts]);

  const selectedCustomer = customerOpts.find((c) => c.id === customerId);

  const itemsCount = useMemo(() => cart.reduce((s, ln) => s + ln.qty, 0), [cart]);
  const subtotal = useMemo(() => cart.reduce((s, ln) => s + lineAmount(ln), 0), [cart]);
  const offerDisc = useMemo(
    () =>
      cart.reduce((s, ln) => {
        const list = Number(ln.listPrice ?? ln.unitPrice) || 0;
        return s + Math.max(0, list - ln.unitPrice) * ln.qty;
      }, 0),
    [cart],
  );
  const gross = subtotal + offerDisc;
  const disc = Math.min(Math.max(0, Number(discount) || 0), subtotal);
  const shownDisc = offerDisc + disc;
  const total = Math.max(0, subtotal - disc);

  const upsertVariant = (
    product: PosProductHit,
    variant: PosProductHit['variants'][0],
    qty = 1,
  ) => {
    const key = `v:${variant.variant_id}`;
    const salePrice =
      Number(variant.sale_price || variant.unit_price || product.sale_price || 0) || 0;
    const unitPrice = effectivePosSellPrice(
      salePrice,
      Number(variant.offer_price) > 0 ? variant.offer_price : product.offer_price,
    );
    const available = Number(variant.quantity_available || variant.branch_quantity_available || 0) || 0;
    const discPct = 0;
    setCart((prev) => {
      const hit = prev.find((ln) => ln.key === key);
      if (hit) {
        return prev.map((ln) =>
          ln.key === key ? { ...ln, qty: ln.qty + qty, available } : ln,
        );
      }
      return [
        ...prev,
        {
          key,
          kind: 'variant' as const,
          variant: variant.variant_id,
          name: product.name_ar,
          code: product.code || product.barcode || '',
          size: variant.size_name || '',
          color: variant.color_name || '',
          qty,
          unitPrice,
          listPrice: salePrice || unitPrice,
          discountPercent: Number(discPct.toFixed?.(2) ?? discPct) || 0,
          available,
        },
      ];
    });
    setError('');
    setScanQ('');
    setSuggestOpen(false);
    setVariantPick(null);
    setTimeout(() => scanRef.current?.focus(), 40);
  };

  const upsertComposite = (c: PosCompositeHit, qty = 1) => {
    const key = `c:${c.id}`;
    const listPrice = Number(c.sale_price || c.unit_price) || 0;
    const unitPrice = effectivePosSellPrice(c.sale_price || c.unit_price, c.offer_price);
    setCart((prev) => {
      const hit = prev.find((ln) => ln.key === key);
      if (hit) {
        return prev.map((ln) => (ln.key === key ? { ...ln, qty: ln.qty + qty } : ln));
      }
      return [
        ...prev,
        {
          key,
          kind: 'composite' as const,
          composite: c.id,
          name: c.name_ar,
          code: c.code || c.barcode || '',
          size: '',
          color: '',
          qty,
          unitPrice,
          listPrice: listPrice || unitPrice,
          discountPercent: 0,
          available: Number(c.max_sets_available) || 0,
        },
      ];
    });
    setError('');
    setScanQ('');
    setSuggestOpen(false);
    setTimeout(() => scanRef.current?.focus(), 40);
  };

  const addProductSmart = (product: PosProductHit) => {
    const vars = product.variants || [];
    if (vars.length === 0) {
      setError(isAr ? 'لا يوجد مقاس/لون لهذا الصنف' : 'No variants for this product');
      return;
    }
    if (vars.length === 1) {
      upsertVariant(product, vars[0], 1);
      return;
    }
    setVariantPick(product);
  };

  const runScanEnter = async () => {
    const q = scanQ.trim();
    if (!q) return;
    setSearching(true);
    setError('');
    try {
      const byBarcode = await searchPosProducts({ barcode: q });
      if (byBarcode.composites?.length === 1 && !(byBarcode.products || []).length) {
        upsertComposite(byBarcode.composites[0], 1);
        return;
      }
      if (
        byBarcode.products?.length === 1 &&
        byBarcode.products[0].variants?.length === 1 &&
        !(byBarcode.composites || []).length
      ) {
        upsertVariant(byBarcode.products[0], byBarcode.products[0].variants[0], 1);
        return;
      }
      if ((byBarcode.products?.length || 0) + (byBarcode.composites?.length || 0) > 0) {
        setSuggestions({
          products: byBarcode.products || [],
          composites: byBarcode.composites || [],
        });
        setSuggestOpen(true);
        if (byBarcode.products?.length === 1) setVariantPick(byBarcode.products[0]);
        return;
      }
      const byQ = await searchPosProducts({ q, limit: 8 });
      if (byQ.products?.length === 1 && byQ.products[0].variants?.length === 1) {
        upsertVariant(byQ.products[0], byQ.products[0].variants[0], 1);
        return;
      }
      if ((byQ.products?.length || 0) + (byQ.composites?.length || 0) > 0) {
        setSuggestions({ products: byQ.products || [], composites: byQ.composites || [] });
        setSuggestOpen(true);
        return;
      }
      setError(isAr ? 'الصنف غير موجود' : 'Item not found');
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setSearching(false);
    }
  };

  const updateQty = (key: string, qty: number) => {
    setCart((prev) =>
      prev
        .map((ln) => (ln.key === key ? { ...ln, qty: Math.max(0, Math.floor(qty) || 0) } : ln))
        .filter((ln) => ln.qty > 0),
    );
  };

  const clearCart = () => {
    setCart([]);
    setDiscount('');
    setNotes('');
    setTimeout(() => scanRef.current?.focus(), 40);
  };

  const checkout = async () => {
    if (!cart.length) {
      setError(isAr ? 'أضف أصنافاً للسلة أولاً' : 'Add items to the cart first');
      return;
    }
    if (payMethod === 'credit' && !isUuid(customerId)) {
      setError(isAr ? 'البيع الآجل يحتاج اختيار عميل' : 'Credit sale requires a customer');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await ensureBranchHeader();
      await ensureOpenCashShift();
      const payload: Record<string, unknown> = {
        payment_method: payMethod,
        discount_amount: String(disc || 0),
        notes: notes.trim(),
        lines: cart.map((ln) =>
          ln.kind === 'composite'
            ? {
                composite: ln.composite,
                quantity: String(ln.qty),
                unit_price: String(ln.unitPrice),
                discount_percent: String(ln.discountPercent || 0),
              }
            : {
                variant: ln.variant,
                quantity: String(ln.qty),
                unit_price: String(ln.unitPrice),
                discount_percent: String(ln.discountPercent || 0),
              },
        ),
      };
      if (isUuid(customerId)) payload.customer = customerId;
      const sale = await createPosSale(payload);
      const canvas = salesDtoToCanvas(sale as any);
      setLastSaleCode(sale.code);
      clearCart();
      setRecentSales((prev) => [sale, ...prev.filter((s) => s.id !== sale.id)].slice(0, 8));
      if (setSalesInvoices) {
        setSalesInvoices((prev) => {
          const base = Array.isArray(prev) ? prev : [];
          return [canvas, ...base.filter((x) => (x.id || x.apiId) !== canvas.id)];
        });
      }
      showToast(
        isAr
          ? `تم البيع — فاتورة ${sale.code}`
          : `Sold — invoice ${sale.code}`,
      );
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setBusy(false);
      setTimeout(() => scanRef.current?.focus(), 60);
    }
  };

  const shellClass = cn(
    'flex flex-col gap-3',
    isAr ? 'rtl font-[Cairo]' : 'ltr',
    fullscreen
      ? 'fixed inset-0 z-[180] bg-[#f8fafc] p-3 sm:p-4 overflow-auto'
      : '-mx-[8px]',
  );

  return (
    <div className={shellClass}>
      <div className="bg-white shadow-sm border border-gray-300 rounded-[8px] h-[76px] pt-[9px] pb-[9px] px-[10px] flex items-center justify-between gap-3">
        <div className="space-y-0.5 overflow-hidden">
          <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate">
            <ShoppingBag className="w-5 h-5 text-[#FF6900] shrink-0" />
            <span className="truncate">{isAr ? 'نقاط البيع — POS' : 'Point of Sale — POS'}</span>
          </h2>
          <p className="text-[10px] sm:text-xs text-slate-500 truncate">
            {ctxLabel ||
              (isAr
                ? 'امسح باركود → راجع السلة → ادفع بضغطة'
                : 'Scan barcode → review cart → pay in one tap')}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={hydrate}
            disabled={loading}
            className="w-[36px] h-[36px] rounded-lg border border-gray-300 bg-white text-orange-500 hover:bg-orange-50 flex items-center justify-center cursor-pointer"
            title={isAr ? 'تحديث' : 'Refresh'}
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
          <button
            type="button"
            onClick={() => setFullscreen((v) => !v)}
            className="w-[36px] h-[36px] rounded-lg border border-gray-300 bg-white text-orange-500 hover:bg-orange-50 flex items-center justify-center cursor-pointer"
            title={fullscreen ? (isAr ? 'تصغير' : 'Exit') : isAr ? 'ملء الشاشة' : 'Fullscreen'}
          >
            {fullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>
          {lastSaleCode && setActiveSubTab && (
            <button
              type="button"
              onClick={() => setActiveSubTab('sales-invoices')}
              className="hidden sm:flex h-[36px] px-3 rounded-lg border border-orange-200 bg-orange-50 text-[#FF6900] text-[11px] font-black cursor-pointer items-center gap-1"
            >
              <History size={14} />
              {lastSaleCode}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1.4fr_0.9fr] gap-3 min-h-[520px]">
        {/* Left: scan + picks + cart */}
        <div className="flex flex-col gap-3 min-w-0">
          <div className="bg-white rounded-[8px] border border-gray-200 shadow-sm p-3 relative">
            <label className="text-[11px] font-black text-slate-500 mb-1.5 block">
              {isAr ? 'مسح باركود / بحث سريع' : 'Scan barcode / quick search'}
            </label>
            <div className="relative">
              <ScanLine
                size={16}
                className="absolute left-3 rtl:right-3 rtl:left-auto top-1/2 -translate-y-1/2 text-[#FF6900]"
              />
              <input
                ref={scanRef}
                value={scanQ}
                onChange={(e) => {
                  setScanQ(e.target.value);
                  setSuggestOpen(true);
                }}
                onFocus={() => setSuggestOpen(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    runScanEnter();
                  }
                }}
                placeholder={
                  isAr
                    ? 'امسح الباركود أو اكتب الكود ثم Enter…'
                    : 'Scan barcode or type code then Enter…'
                }
                className="w-full h-[48px] text-sm pl-10 pr-10 rtl:pr-10 rtl:pl-10 border border-dashed border-orange-300 bg-orange-50/50 rounded-[8px] outline-none focus:border-[#FF6900] focus:bg-white font-bold"
                autoComplete="off"
              />
              {searching ? (
                <Loader2
                  size={15}
                  className="absolute right-3 rtl:left-3 rtl:right-auto top-1/2 -translate-y-1/2 text-[#FF6900] animate-spin"
                />
              ) : (
                scanQ && (
                  <button
                    type="button"
                    onClick={() => {
                      setScanQ('');
                      setSuggestOpen(false);
                      scanRef.current?.focus();
                    }}
                    className="absolute right-3 rtl:left-3 rtl:right-auto top-1/2 -translate-y-1/2 text-slate-400"
                  >
                    <XIcon size={14} />
                  </button>
                )
              )}
            </div>
            <AnimatePresence>
              {suggestOpen &&
                (suggestions.products.length > 0 || suggestions.composites.length > 0) && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="absolute z-40 left-3 right-3 top-[84px] bg-white border border-gray-200 rounded-[8px] shadow-xl max-h-[280px] overflow-y-auto"
                  >
                    {suggestions.composites.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => upsertComposite(c, 1)}
                        className="w-full px-3 py-2.5 text-start hover:bg-orange-50 border-b border-gray-100 cursor-pointer flex justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-black text-slate-800 truncate">
                            {c.name_ar}
                          </div>
                          <div className="text-[10px] font-mono text-slate-500 font-bold">
                            {c.code} · {isAr ? 'عرض مركب' : 'Bundle'}
                          </div>
                        </div>
                        <span className="font-mono text-[11px] font-black text-emerald-600">
                          {money(effectivePosSellPrice(c.sale_price || c.unit_price, c.offer_price), isAr)}
                        </span>
                      </button>
                    ))}
                    {suggestions.products.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => addProductSmart(p)}
                        className="w-full px-3 py-2.5 text-start hover:bg-orange-50 border-b border-gray-100 last:border-0 cursor-pointer flex justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-black text-slate-800 truncate">
                            {p.name_ar}
                          </div>
                          <div className="text-[10px] font-mono text-slate-500 font-bold">
                            {p.code || p.barcode} · {(p.variants || []).length}{' '}
                            {isAr ? 'مقاس/لون' : 'variants'}
                          </div>
                        </div>
                        <span className="font-mono text-[11px] font-black text-emerald-600">
                          {money(posProductSellPrice(p), isAr)}
                        </span>
                      </button>
                    ))}
                  </motion.div>
                )}
            </AnimatePresence>
          </div>

          {quickPicks.length > 0 && (
            <div className="bg-white rounded-[8px] border border-gray-200 shadow-sm p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-black text-slate-600">
                  {isAr ? 'أصناف سريعة (متاحة)' : 'Quick picks (in stock)'}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 max-h-[180px] overflow-y-auto">
                {quickPicks.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => addProductSmart(p)}
                    className="rounded-[8px] border border-gray-200 bg-slate-50 hover:border-[#FF6900] hover:bg-orange-50 p-2 text-start cursor-pointer transition-all active:scale-[0.98]"
                  >
                    <div className="text-[11px] font-black text-slate-800 truncate">
                      {p.name_ar}
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 font-bold truncate">
                      {p.code || p.barcode}
                    </div>
                    <div className="text-[11px] font-mono font-black text-emerald-600 mt-1">
                      {money(posProductSellPrice(p), isAr)}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white rounded-[8px] border border-gray-200 shadow-sm overflow-hidden flex-1 flex flex-col min-h-[240px]">
            <div className="h-[44px] px-3 border-b border-gray-200 flex items-center justify-between bg-white">
              <span className="text-xs font-black text-slate-700 flex items-center gap-1.5">
                <Package size={14} className="text-[#FF6900]" />
                {isAr ? 'سلة البيع' : 'Cart'}
                <span className="font-mono text-slate-400">({itemsCount})</span>
              </span>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-[11px] font-bold text-rose-500 hover:text-rose-700 cursor-pointer"
                >
                  {isAr ? 'تفريغ' : 'Clear'}
                </button>
              )}
            </div>
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-xs text-center min-w-[560px]">
                <thead className="bg-[#FF6900] text-white sticky top-0">
                  <tr>
                    <th className="py-2 px-2 font-black text-start">{isAr ? 'الصنف' : 'Item'}</th>
                    <th className="py-2 px-2 font-black w-[120px]">{isAr ? 'الكمية' : 'Qty'}</th>
                    <th className="py-2 px-2 font-black">{isAr ? 'السعر' : 'Price'}</th>
                    <th className="py-2 px-2 font-black">{isAr ? 'الخصم' : 'Discount'}</th>
                    <th className="py-2 px-2 font-black">{isAr ? 'الإجمالي' : 'Total'}</th>
                    <th className="py-2 px-2 font-black w-[40px]" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {cart.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-14 text-slate-400">
                        <div className="flex flex-col items-center gap-2">
                          <ScanLine size={36} className="text-slate-300" />
                          <span className="font-bold">
                            {isAr
                              ? 'ابدأ بمسح باركود — Enter يضيف للصنف فوراً'
                              : 'Start scanning — Enter adds the item instantly'}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    cart.map((ln) => (
                      <tr key={ln.key} className="hover:bg-orange-50/50">
                        <td className="py-2 px-2 text-start">
                          <div className="font-black text-slate-800">{ln.name}</div>
                          <div className="text-[10px] text-slate-500 font-mono font-bold">
                            {ln.code}
                            {(ln.size || ln.color) &&
                              ` · ${[ln.size, ln.color].filter(Boolean).join(' / ')}`}
                            {ln.available > 0 && (
                              <span className="text-slate-400">
                                {' '}
                                · {isAr ? 'متاح' : 'avail'} {ln.available}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2 px-2">
                          <div className="inline-flex items-center gap-1 bg-white border border-gray-300 rounded-[8px] p-0.5">
                            <button
                              type="button"
                              onClick={() => updateQty(ln.key, ln.qty - 1)}
                              className="w-7 h-7 rounded-md hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                            >
                              <Minus size={13} />
                            </button>
                            <input
                              type="number"
                              min={1}
                              value={ln.qty}
                              onChange={(e) => updateQty(ln.key, Number(e.target.value) || 1)}
                              className="w-11 h-7 text-center font-mono font-black outline-none border-0"
                            />
                            <button
                              type="button"
                              onClick={() => updateQty(ln.key, ln.qty + 1)}
                              className="w-7 h-7 rounded-md hover:bg-orange-100 text-[#FF6900] flex items-center justify-center cursor-pointer"
                            >
                              <Plus size={13} />
                            </button>
                          </div>
                        </td>
                        <td className="py-2 px-2 font-mono font-bold">
                          {(Number(ln.listPrice ?? ln.unitPrice) || 0).toLocaleString()}
                        </td>
                        <td className="py-2 px-2 font-mono font-bold text-rose-500">
                          {Math.max(0, (Number(ln.listPrice ?? ln.unitPrice) || 0) - ln.unitPrice) > 0
                            ? (
                                Math.max(0, (Number(ln.listPrice ?? ln.unitPrice) || 0) - ln.unitPrice) *
                                ln.qty
                              ).toLocaleString()
                            : '—'}
                        </td>
                        <td className="py-2 px-2 font-mono font-black text-emerald-600">
                          {lineAmount(ln).toLocaleString()}
                        </td>
                        <td className="py-2 px-2">
                          <button
                            type="button"
                            onClick={() => setCart((prev) => prev.filter((x) => x.key !== ln.key))}
                            className="w-7 h-7 rounded-md text-rose-500 hover:bg-rose-50 flex items-center justify-center cursor-pointer mx-auto"
                          >
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right: checkout panel */}
        <div className="bg-white rounded-[8px] border border-gray-200 shadow-sm p-3 sm:p-4 flex flex-col gap-3 xl:sticky xl:top-2 h-fit">
          <div className="relative">
            <label className="text-[11px] font-black text-slate-500 mb-1.5 block">
              {isAr ? 'العميل (اختياري / مطلوب للآجل)' : 'Customer (optional / required for credit)'}
            </label>
            <div className="relative">
              <User
                size={14}
                className="absolute left-3 rtl:right-3 rtl:left-auto top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={customerQuery}
                onChange={(e) => {
                  setCustomerQuery(e.target.value);
                  setCustomerOpen(true);
                  if (!e.target.value) setCustomerId('');
                }}
                onFocus={() => setCustomerOpen(true)}
                placeholder={isAr ? 'بحث عميل…' : 'Search customer…'}
                className="w-full h-[40px] text-xs pl-9 pr-9 rtl:pr-9 rtl:pl-9 bg-slate-50 border border-gray-300 rounded-[8px] outline-none focus:border-[#FF6900] font-bold"
              />
              {(customerId || customerQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    setCustomerId('');
                    setCustomerQuery('');
                  }}
                  className="absolute right-2.5 rtl:left-2.5 rtl:right-auto top-1/2 -translate-y-1/2 text-slate-400"
                >
                  <XIcon size={13} />
                </button>
              )}
              <AnimatePresence>
                {customerOpen && customerSuggestions.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="absolute z-40 left-0 right-0 top-[44px] bg-white border border-gray-200 rounded-[8px] shadow-xl max-h-[200px] overflow-y-auto"
                  >
                    {customerSuggestions.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setCustomerId(c.id);
                          setCustomerQuery(c.name);
                          setCustomerOpen(false);
                        }}
                        className="w-full px-3 py-2 text-start hover:bg-orange-50 border-b border-gray-100 last:border-0 cursor-pointer"
                      >
                        <div className="text-xs font-black text-slate-800">{c.name}</div>
                        <div className="text-[10px] font-mono text-slate-500 font-bold">
                          {c.code}
                          {c.phone ? ` · ${c.phone}` : ''}
                        </div>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            {selectedCustomer && (
              <div className="mt-1 text-[10px] font-bold text-emerald-700">
                {isAr ? 'محدد:' : 'Selected:'} {selectedCustomer.name}
              </div>
            )}
          </div>

          <div>
            <label className="text-[11px] font-black text-slate-500 mb-1.5 block">
              {isAr ? 'طريقة الدفع' : 'Payment method'}
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {PAY_OPTS.map((opt) => {
                const Icon = opt.icon;
                const active = payMethod === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPayMethod(opt.id)}
                    className={cn(
                      'h-[40px] rounded-[8px] border text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer',
                      active
                        ? 'border-[#FF6900] bg-orange-50 text-[#FF6900]'
                        : 'border-gray-300 bg-white text-slate-600 hover:border-orange-300',
                    )}
                  >
                    <Icon size={14} />
                    {isAr ? opt.ar : opt.en}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[11px] font-black text-slate-500 mb-1 block">
                {isAr ? 'خصم إجمالي' : 'Discount'}
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                className="w-full h-[38px] text-xs px-3 border border-gray-300 rounded-[8px] outline-none focus:border-[#FF6900] font-mono font-bold"
                placeholder="0"
              />
            </div>
            <div>
              <label className="text-[11px] font-black text-slate-500 mb-1 block">
                {isAr ? 'ملاحظات' : 'Notes'}
              </label>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full h-[38px] text-xs px-3 border border-gray-300 rounded-[8px] outline-none focus:border-[#FF6900] font-bold"
                placeholder="…"
              />
            </div>
          </div>

          <div className="rounded-[8px] border-2 border-[#FF6900]/40 bg-gradient-to-br from-orange-50 to-white p-4 space-y-2">
            <div className="flex justify-between text-[11px] font-bold text-slate-600">
              <span>{isAr ? 'المجموع' : 'Subtotal'}</span>
              <span className="font-mono">{money(gross, isAr)}</span>
            </div>
            <div className="flex justify-between text-[11px] font-bold text-slate-600">
              <span>{isAr ? 'الخصم' : 'Discount'}</span>
              <span className="font-mono text-rose-500">-{money(shownDisc, isAr)}</span>
            </div>
            <div className="flex justify-between items-end pt-2 border-t border-orange-200/80">
              <span className="text-xs font-bold text-slate-500">{isAr ? 'المطلوب' : 'Due'}</span>
              <span className="text-3xl font-black font-mono text-slate-900">
                {money(total, isAr)}
              </span>
            </div>
            <button
              type="button"
              disabled={busy || !cart.length}
              onClick={checkout}
              className="w-full h-[48px] rounded-[8px] bg-[#FF6900] hover:bg-[#e65c00] text-white text-sm font-black shadow-md disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2 active:scale-[0.99]"
            >
              {busy ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <CheckCircle2 size={18} />
              )}
              {busy
                ? isAr
                  ? 'جاري الترحيل…'
                  : 'Posting…'
                : isAr
                  ? 'إتمام البيع'
                  : 'Complete sale'}
            </button>
            {setActiveSubTab && (
              <button
                type="button"
                onClick={() => setActiveSubTab('sales-invoices')}
                className="w-full h-[36px] rounded-[8px] border border-gray-300 bg-white text-slate-700 text-[11px] font-bold hover:bg-slate-50 cursor-pointer"
              >
                {isAr ? 'فتح فواتير المبيعات' : 'Open sales invoices'}
              </button>
            )}
          </div>

          {recentSales.length > 0 && (
            <div>
              <div className="text-[11px] font-black text-slate-500 mb-1.5 flex items-center gap-1">
                <History size={12} />
                {isAr ? 'آخر مبيعات POS' : 'Recent POS sales'}
              </div>
              <div className="space-y-1 max-h-[160px] overflow-y-auto">
                {recentSales.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-[6px] border border-gray-100 bg-slate-50 px-2.5 py-1.5 text-[10px]"
                  >
                    <span className="font-mono font-black text-slate-700">{s.code}</span>
                    <span className="font-bold text-slate-500 truncate max-w-[40%]">
                      {s.customer_name || (isAr ? 'نقدي' : 'Cash')}
                    </span>
                    <span className="font-mono font-black text-emerald-600">
                      {money(Number(s.total) || 0, isAr)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-[8px] border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 flex items-start gap-2">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>
      </div>

      {/* Multi-variant picker */}
      <AnimatePresence>
        {variantPick && (
          <div className="fixed inset-0 z-[200] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-[8px] w-full max-w-md border border-gray-300 shadow-2xl overflow-hidden"
            >
              <div className="h-[52px] px-4 bg-[#FF6900] text-white flex items-center justify-between">
                <span className="font-black text-sm truncate">{variantPick.name_ar}</span>
                <button
                  type="button"
                  onClick={() => setVariantPick(null)}
                  className="w-7 h-7 rounded-md bg-white/20 flex items-center justify-center cursor-pointer"
                >
                  <XIcon size={15} />
                </button>
              </div>
              <div className="p-3 space-y-1.5 max-h-[50vh] overflow-y-auto">
                <p className="text-[11px] font-bold text-slate-500 mb-2">
                  {isAr ? 'اختَر المقاس / اللون' : 'Pick size / color'}
                </p>
                {(variantPick.variants || []).map((v) => (
                  <button
                    key={v.variant_id}
                    type="button"
                    onClick={() => upsertVariant(variantPick, v, 1)}
                    className="w-full flex items-center justify-between rounded-[8px] border border-gray-200 hover:border-[#FF6900] hover:bg-orange-50 px-3 py-2.5 cursor-pointer text-start"
                  >
                    <div>
                      <div className="text-xs font-black text-slate-800">
                        {[v.size_name, v.color_name].filter(Boolean).join(' / ') || '—'}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 font-bold">
                        {v.barcode || variantPick.code} · {isAr ? 'متاح' : 'qty'}{' '}
                        {v.quantity_available || v.branch_quantity_available || 0}
                      </div>
                    </div>
                    <span className="font-mono text-xs font-black text-emerald-600">
                      {money(effectivePosSellPrice(v.sale_price || v.unit_price, v.offer_price), isAr)}
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[300] bg-slate-900/90 backdrop-blur-xs text-white px-4 py-2.5 rounded-xl shadow-2xl text-xs font-bold flex items-center gap-2"
          >
            <CheckCircle2 size={16} className="text-emerald-400" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
