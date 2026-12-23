/* eslint-disable @typescript-eslint/no-explicit-any */
// @ts-nocheck
/**
 * حجوزات العملاء — تدفق ذكي: عميل → أصناف → عربون → حفظ
 * ثم تحويل لفاتورة بيع (العربون يُخصم تلقائياً). Visual = Kipu sales.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Plus,
  Search,
  X as XIcon,
  CheckCircle2,
  ScanLine,
  FileText,
  ChevronLeft,
  ChevronRight,
  Eye,
  MoreVertical,
  Settings,
  LayoutGrid,
  Table2,
  Filter,
  ChevronUp,
  ChevronDown,
  ArrowUpDown,
  User,
  Package,
  Minus,
  RefreshCw,
  AlertTriangle,
  Printer,
  Download,
  ShoppingCart,
  Trash2,
  Banknote,
  Landmark,
  Wallet,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '../lib/utils';
import {
  customerReservationsApi,
  type CustomerReservationDto,
} from '@/lib/api/sales';
import { fetchProducts } from '@/lib/api/inventory';
import { convertReservationToCanvasInvoice } from '../salesPersistence';
import { ColumnCustomizerModal, ExportDataButton } from './salesStudioShared';
import { ExportShareModal } from './ExportShareModal';

type Lang = 'ar' | 'en';
type DepositMethod = 'cash' | 'card' | 'wallet';

type VariantOpt = {
  id: string;
  code: string;
  barcode: string;
  name: string;
  size: string;
  color: string;
  price: number;
  label: string;
};

type LineDraft = {
  key: string;
  variant: string;
  code: string;
  name: string;
  size: string;
  color: string;
  qty: number;
  unitPrice: number;
  discountPercent: number;
};

type CustomerOpt = {
  id: string;
  code: string;
  name: string;
  phone: string;
};

const STATUS_META: Record<string, { ar: string; en: string; cls: string }> = {
  active: { ar: 'نشط', en: 'Active', cls: 'bg-emerald-50 text-emerald-700' },
  converted: { ar: 'تحول لفاتورة', en: 'Converted', cls: 'bg-orange-50 text-orange-700' },
  cancelled: { ar: 'ملغى', en: 'Cancelled', cls: 'bg-rose-50 text-rose-700' },
};

const DEPOSIT_OPTS: { id: DepositMethod; ar: string; en: string; icon: typeof Banknote }[] = [
  { id: 'cash', ar: 'نقدي', en: 'Cash', icon: Banknote },
  { id: 'card', ar: 'بطاقة', en: 'Card', icon: Landmark },
  { id: 'wallet', ar: 'محفظة', en: 'Wallet', icon: Wallet },
];

function money(n: number, isAr: boolean) {
  return `${(Number(n) || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })} ${isAr ? 'ج.م' : 'EGP'}`;
}

function statusLabel(status: string, isAr: boolean) {
  const hit = STATUS_META[String(status || '').toLowerCase()];
  return hit ? (isAr ? hit.ar : hit.en) : status || '—';
}

function statusClass(status: string) {
  return STATUS_META[String(status || '').toLowerCase()]?.cls || 'bg-slate-100 text-slate-600';
}

function depositLabel(method: string, isAr: boolean) {
  const hit = DEPOSIT_OPTS.find((o) => o.id === method);
  if (hit) return isAr ? hit.ar : hit.en;
  return method || '—';
}

function lineTotal(qty: number, price: number, disc: number) {
  const base = qty * price;
  return Math.max(0, base - (base * (disc || 0)) / 100);
}

function flattenVariants(products: any[]): VariantOpt[] {
  const out: VariantOpt[] = [];
  for (const p of products || []) {
    const name = p.nameAr || p.name_ar || p.name || p.nameEn || '';
    const code = p.code || '';
    const variants = p.variants?.length
      ? p.variants
      : [
          {
            id: p.variantId,
            sale_price: p.sale_price || p.sellPrice,
            size_name: '',
            color_name: '',
            barcode: p.barcode,
          },
        ];
    for (const v of variants) {
      const id = String(v.id || v.variant_id || p.variantId || '');
      if (!id) continue;
      const size = v.size_name || v.sizeName || '';
      const color = v.color_name || v.colorName || '';
      const price =
        Number(v.sale_price ?? v.sell_price ?? p.sale_price ?? p.sellPrice ?? 0) || 0;
      const barcode = v.barcode || p.barcode || code;
      out.push({
        id,
        code,
        barcode: String(barcode || ''),
        name,
        size,
        color,
        price,
        label: `${code} — ${name}${size || color ? ` / ${[size, color].filter(Boolean).join(' ')}` : ''}`.trim(),
      });
    }
  }
  return out;
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuid(v: unknown): boolean {
  return typeof v === 'string' && UUID_RE.test(v.trim());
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

function ReservationCreator({
  lang,
  products,
  customers,
  onClose,
  onSaved,
}: {
  lang: Lang;
  products: any[];
  customers: any[];
  onClose: () => void;
  onSaved: (row: CustomerReservationDto) => void;
}) {
  const isAr = lang === 'ar';
  const productSearchRef = useRef<HTMLInputElement>(null);
  const variants = useMemo(() => flattenVariants(products), [products]);
  const customerOpts = useMemo(() => normalizeCustomers(customers), [customers]);

  const [customerId, setCustomerId] = useState('');
  const [customerQuery, setCustomerQuery] = useState('');
  const [customerOpen, setCustomerOpen] = useState(false);
  const [productQuery, setProductQuery] = useState('');
  const [productOpen, setProductOpen] = useState(false);
  const [lines, setLines] = useState<LineDraft[]>([]);
  const [discountAmount, setDiscountAmount] = useState('');
  const [depositAmount, setDepositAmount] = useState('');
  const [depositMethod, setDepositMethod] = useState<DepositMethod>('cash');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [stepHint, setStepHint] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => productSearchRef.current?.focus(), 120);
    return () => clearTimeout(t);
  }, []);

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

  const productSuggestions = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    if (!q) return variants.slice(0, 8);
    return variants
      .filter(
        (v) =>
          v.label.toLowerCase().includes(q) ||
          v.code.toLowerCase().includes(q) ||
          v.barcode.toLowerCase().includes(q) ||
          v.name.toLowerCase().includes(q),
      )
      .slice(0, 10);
  }, [productQuery, variants]);

  const selectedCustomer = customerOpts.find((c) => c.id === customerId);
  const subtotal = useMemo(
    () => lines.reduce((s, ln) => s + lineTotal(ln.qty, ln.unitPrice, ln.discountPercent), 0),
    [lines],
  );
  const disc = Number(discountAmount) || 0;
  const total = Math.max(0, subtotal - disc);
  const deposit = Math.min(Math.max(0, Number(depositAmount) || 0), total);
  const remaining = Math.max(0, total - deposit);
  const itemsCount = lines.reduce((s, ln) => s + ln.qty, 0);

  const pickCustomer = (c: CustomerOpt) => {
    setCustomerId(c.id);
    setCustomerQuery(c.name);
    setCustomerOpen(false);
    setStepHint(2);
  };

  const addVariant = (v: VariantOpt, qty = 1) => {
    setLines((prev) => {
      const existing = prev.find((ln) => ln.variant === v.id);
      if (existing) {
        return prev.map((ln) => (ln.variant === v.id ? { ...ln, qty: ln.qty + qty } : ln));
      }
      return [
        ...prev,
        {
          key: `${v.id}-${Date.now()}`,
          variant: v.id,
          code: v.code,
          name: v.name,
          size: v.size,
          color: v.color,
          qty,
          unitPrice: v.price,
          discountPercent: 0,
        },
      ];
    });
    setProductQuery('');
    setProductOpen(false);
    setStepHint(2);
    setError('');
    setTimeout(() => productSearchRef.current?.focus(), 60);
  };

  const handleProductEnter = () => {
    const q = productQuery.trim().toLowerCase();
    if (!q) return;
    const exact =
      variants.find((v) => v.barcode.toLowerCase() === q) ||
      variants.find((v) => v.code.toLowerCase() === q) ||
      productSuggestions[0];
    if (!exact) {
      setError(isAr ? 'لم يتم العثور على الصنف' : 'Product not found');
      return;
    }
    addVariant(exact, 1);
  };

  const updateLine = (key: string, patch: Partial<LineDraft>) => {
    setLines((prev) =>
      prev.map((ln) => {
        if (ln.key !== key) return ln;
        const next = { ...ln, ...patch };
        if (next.qty < 1) next.qty = 1;
        if (next.unitPrice < 0) next.unitPrice = 0;
        if (next.discountPercent < 0) next.discountPercent = 0;
        if (next.discountPercent > 100) next.discountPercent = 100;
        return next;
      }),
    );
    setStepHint(3);
  };

  const removeLine = (key: string) => setLines((prev) => prev.filter((ln) => ln.key !== key));

  const setDepositPct = (pct: number) => {
    const val = Math.round(((total * pct) / 100) * 100) / 100;
    setDepositAmount(String(val));
    setStepHint(3);
  };

  const save = async () => {
    if (!lines.length) {
      setError(isAr ? 'أضف صنفاً واحداً على الأقل' : 'Add at least one item');
      return;
    }
    if (!isUuid(customerId)) {
      setError(isAr ? 'اختر العميل أولاً للحجز' : 'Select a customer for the reservation');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const payload: Record<string, unknown> = {
        customer: customerId,
        discount_amount: disc ? String(disc) : '0',
        deposit_amount: String(deposit || 0),
        deposit_method: depositMethod,
        notes: notes.trim(),
        lines: lines.map((ln) => ({
          variant: ln.variant,
          quantity: String(ln.qty),
          unit_price: String(ln.unitPrice),
          discount_percent: String(ln.discountPercent || 0),
        })),
      };
      const created = await customerReservationsApi.create(payload);
      onSaved(created);
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={cn('flex flex-col h-full min-h-[560px] -mx-[8px]', isAr ? 'rtl font-[Cairo]' : 'ltr')}>
      <div className="bg-white shadow-sm border border-gray-300 rounded-[8px] h-[76px] pt-[9px] pb-[9px] px-[10px] mb-[14px] flex items-center justify-between gap-3">
        <div className="space-y-0.5 overflow-hidden">
          <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate">
            <Bookmark className="w-5 h-5 text-[#FF6900] shrink-0" />
            <span className="truncate">{isAr ? 'حجز عميل جديد' : 'New customer reservation'}</span>
          </h2>
          <p className="text-[10px] sm:text-xs text-slate-500 truncate">
            {isAr
              ? 'عميل → أصناف → عربون (اختياري) → حفظ — التحويل لفاتورة يخصم العربون تلقائياً'
              : 'Customer → items → deposit → save — convert applies deposit automatically'}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="h-[36px] px-3 rounded-lg border border-gray-300 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
        >
          {isAr ? 'رجوع للقائمة' : 'Back to list'}
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2 mb-3 px-0.5">
        {[
          { n: 1, ar: 'العميل', en: 'Customer' },
          { n: 2, ar: 'الأصناف', en: 'Items' },
          { n: 3, ar: 'العربون', en: 'Deposit' },
        ].map((s) => (
          <div
            key={s.n}
            className={cn(
              'rounded-[8px] border px-3 py-2 flex items-center gap-2 text-xs font-black transition-all',
              stepHint >= s.n
                ? 'border-[#FF6900] bg-orange-50 text-[#FF6900]'
                : 'border-gray-200 bg-white text-slate-400',
            )}
          >
            <span
              className={cn(
                'w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black',
                stepHint >= s.n ? 'bg-[#FF6900] text-white' : 'bg-slate-100 text-slate-400',
              )}
            >
              {s.n}
            </span>
            {isAr ? s.ar : s.en}
          </div>
        ))}
      </div>

      <div className="bg-white rounded-[8px] border border-gray-200 shadow-sm p-3 sm:p-4 space-y-4 flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <div className="relative">
            <label className="text-[11px] font-black text-slate-500 mb-1.5 block">
              {isAr ? 'العميل (مطلوب)' : 'Customer (required)'}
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
                placeholder={isAr ? 'ابحث بالاسم / الكود / الموبايل…' : 'Search name / code / phone…'}
                className="w-full h-[42px] text-xs pl-9 pr-9 rtl:pr-9 rtl:pl-9 bg-slate-50 border border-gray-300 rounded-[8px] outline-none focus:border-[#FF6900] focus:bg-white font-bold"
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
                    className="absolute z-40 left-0 right-0 top-[46px] bg-white border border-gray-200 rounded-[8px] shadow-xl max-h-[220px] overflow-y-auto"
                  >
                    {customerSuggestions.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => pickCustomer(c)}
                        className="w-full px-3 py-2 text-start hover:bg-orange-50 border-b border-gray-100 last:border-0 cursor-pointer"
                      >
                        <div className="text-xs font-black text-slate-800">{c.name}</div>
                        <div className="text-[10px] text-slate-500 font-mono font-bold">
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
              <div className="mt-1.5 text-[10px] font-bold text-emerald-700">
                {isAr ? 'محدد:' : 'Selected:'} {selectedCustomer.name}
              </div>
            )}
          </div>
          <div>
            <label className="text-[11px] font-black text-slate-500 mb-1.5 block">
              {isAr ? 'ملاحظات' : 'Notes'}
            </label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={isAr ? 'موعد الاستلام / ملاحظات…' : 'Pickup note / remarks…'}
              className="w-full h-[42px] text-xs px-3 border border-gray-300 rounded-[8px] outline-none focus:border-[#FF6900] font-bold bg-slate-50"
            />
          </div>
        </div>

        <div>
          <label className="text-[11px] font-black text-slate-500 mb-1.5 block">
            {isAr ? 'إضافة أصناف (بحث أو مسح باركود)' : 'Add items (search or scan barcode)'}
          </label>
          <div className="relative">
            <ScanLine
              size={15}
              className="absolute left-3 rtl:right-3 rtl:left-auto top-1/2 -translate-y-1/2 text-[#FF6900]"
            />
            <input
              ref={productSearchRef}
              value={productQuery}
              onChange={(e) => {
                setProductQuery(e.target.value);
                setProductOpen(true);
              }}
              onFocus={() => setProductOpen(true)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleProductEnter();
                }
              }}
              placeholder={
                isAr
                  ? 'اكتب اسم/كود/باركود ثم Enter للإضافة السريعة…'
                  : 'Type name/code/barcode then Enter to add…'
              }
              className="w-full h-[44px] text-sm pl-9 pr-3 rtl:pr-9 rtl:pl-3 border border-dashed border-orange-300 bg-orange-50/40 rounded-[8px] outline-none focus:border-[#FF6900] font-bold"
            />
            <AnimatePresence>
              {productOpen && productQuery.trim() && productSuggestions.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="absolute z-40 left-0 right-0 top-[48px] bg-white border border-gray-200 rounded-[8px] shadow-xl max-h-[260px] overflow-y-auto"
                >
                  {productSuggestions.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => addVariant(v)}
                      className="w-full px-3 py-2.5 text-start hover:bg-orange-50 border-b border-gray-100 last:border-0 cursor-pointer flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-black text-slate-800 truncate">{v.name}</div>
                        <div className="text-[10px] text-slate-500 font-mono font-bold truncate">
                          {v.code}
                          {(v.size || v.color) &&
                            ` · ${[v.size, v.color].filter(Boolean).join(' / ')}`}
                        </div>
                      </div>
                      <span className="font-mono text-[11px] font-black text-emerald-600 shrink-0">
                        {money(v.price, isAr)}
                      </span>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="rounded-[8px] border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-center min-w-[720px]">
              <thead className="bg-[#FF6900] text-white">
                <tr>
                  <th className="py-2.5 px-2 font-black text-start">{isAr ? 'الصنف' : 'Item'}</th>
                  <th className="py-2.5 px-2 font-black w-[130px]">{isAr ? 'الكمية' : 'Qty'}</th>
                  <th className="py-2.5 px-2 font-black w-[120px]">{isAr ? 'السعر' : 'Price'}</th>
                  <th className="py-2.5 px-2 font-black w-[100px]">{isAr ? 'خصم %' : 'Disc %'}</th>
                  <th className="py-2.5 px-2 font-black">{isAr ? 'الإجمالي' : 'Total'}</th>
                  <th className="py-2.5 px-2 font-black w-[48px]" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {lines.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-slate-400">
                      <div className="flex flex-col items-center gap-2">
                        <Package size={36} className="text-slate-300" />
                        <span className="font-bold">
                          {isAr
                            ? 'امسح أو ابحث عن أصناف الحجز'
                            : 'Scan or search reservation items'}
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  lines.map((ln) => (
                    <tr key={ln.key} className="hover:bg-orange-50/50">
                      <td className="py-2 px-2 text-start">
                        <div className="font-black text-slate-800">{ln.name}</div>
                        <div className="text-[10px] text-slate-500 font-mono font-bold">
                          {ln.code}
                          {(ln.size || ln.color) &&
                            ` · ${[ln.size, ln.color].filter(Boolean).join(' / ')}`}
                        </div>
                      </td>
                      <td className="py-2 px-2">
                        <div className="inline-flex items-center gap-1 bg-white border border-gray-300 rounded-[8px] p-0.5">
                          <button
                            type="button"
                            onClick={() => updateLine(ln.key, { qty: Math.max(1, ln.qty - 1) })}
                            className="w-7 h-7 rounded-md hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                          >
                            <Minus size={13} />
                          </button>
                          <input
                            type="number"
                            min={1}
                            value={ln.qty}
                            onChange={(e) => updateLine(ln.key, { qty: Number(e.target.value) || 1 })}
                            className="w-12 h-7 text-center font-mono font-black outline-none border-0"
                          />
                          <button
                            type="button"
                            onClick={() => updateLine(ln.key, { qty: ln.qty + 1 })}
                            className="w-7 h-7 rounded-md hover:bg-orange-100 text-[#FF6900] flex items-center justify-center cursor-pointer"
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={ln.unitPrice}
                          onChange={(e) =>
                            updateLine(ln.key, { unitPrice: Number(e.target.value) || 0 })
                          }
                          className="w-[100px] h-8 text-center font-mono font-bold border border-gray-300 rounded-[6px] outline-none focus:border-[#FF6900]"
                        />
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={ln.discountPercent || ''}
                          onChange={(e) =>
                            updateLine(ln.key, { discountPercent: Number(e.target.value) || 0 })
                          }
                          className="w-[80px] h-8 text-center font-mono font-bold border border-gray-300 rounded-[6px] outline-none focus:border-[#FF6900]"
                          placeholder="0"
                        />
                      </td>
                      <td className="py-2 px-2 font-mono font-black text-emerald-600">
                        {lineTotal(ln.qty, ln.unitPrice, ln.discountPercent).toLocaleString()}
                      </td>
                      <td className="py-2 px-2">
                        <button
                          type="button"
                          onClick={() => removeLine(ln.key)}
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

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <div className="space-y-3">
            <div>
              <label className="text-[11px] font-black text-slate-500 mb-1.5 block">
                {isAr ? 'خصم إجمالي' : 'Header discount'}
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={discountAmount}
                onChange={(e) => {
                  setDiscountAmount(e.target.value);
                  setStepHint(3);
                }}
                className="w-full h-[40px] text-xs px-3 border border-gray-300 rounded-[8px] outline-none focus:border-[#FF6900] font-mono font-bold"
                placeholder="0"
              />
            </div>
            <div>
              <label className="text-[11px] font-black text-slate-500 mb-1.5 block">
                {isAr ? 'قيمة العربون' : 'Deposit amount'}
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {[25, 50, 100].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    disabled={total <= 0}
                    onClick={() => setDepositPct(pct)}
                    className="h-7 px-2.5 rounded-md border border-gray-300 bg-white text-[10px] font-black text-slate-700 hover:border-[#FF6900] hover:text-[#FF6900] disabled:opacity-40 cursor-pointer"
                  >
                    {pct}%
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setDepositAmount('0')}
                  className="h-7 px-2.5 rounded-md border border-gray-300 bg-white text-[10px] font-black text-slate-500 hover:border-rose-300 hover:text-rose-600 cursor-pointer"
                >
                  {isAr ? 'بدون عربون' : 'No deposit'}
                </button>
              </div>
              <input
                type="number"
                min={0}
                step="0.01"
                value={depositAmount}
                onChange={(e) => {
                  setDepositAmount(e.target.value);
                  setStepHint(3);
                }}
                className="w-full h-[40px] text-xs px-3 border border-gray-300 rounded-[8px] outline-none focus:border-[#FF6900] font-mono font-bold"
                placeholder="0"
              />
            </div>
            <div>
              <label className="text-[11px] font-black text-slate-500 mb-1.5 block">
                {isAr ? 'طريقة العربون' : 'Deposit method'}
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {DEPOSIT_OPTS.map((opt) => {
                  const Icon = opt.icon;
                  const active = depositMethod === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDepositMethod(opt.id)}
                      className={cn(
                        'h-[40px] rounded-[8px] border text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer',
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
          </div>

          <div className="rounded-[8px] border-2 border-[#FF6900]/35 bg-gradient-to-br from-orange-50 to-white p-4 flex flex-col justify-between min-h-[200px]">
            <div className="space-y-1.5 text-[11px] font-bold text-slate-600">
              <div className="flex justify-between">
                <span>{isAr ? 'عدد القطع' : 'Pieces'}</span>
                <span className="font-mono text-slate-900">{itemsCount}</span>
              </div>
              <div className="flex justify-between">
                <span>{isAr ? 'إجمالي الحجز' : 'Reservation total'}</span>
                <span className="font-mono">{money(total, isAr)}</span>
              </div>
              <div className="flex justify-between">
                <span>{isAr ? 'العربون' : 'Deposit'}</span>
                <span className="font-mono text-[#FF6900]">{money(deposit, isAr)}</span>
              </div>
              <div className="flex justify-between items-end pt-2 border-t border-orange-200/80">
                <span className="text-slate-500">{isAr ? 'المتبقي عند التحويل' : 'Remaining on convert'}</span>
                <span className="text-2xl font-black font-mono text-slate-900">
                  {money(remaining, isAr)}
                </span>
              </div>
            </div>
            <button
              type="button"
              disabled={busy || !lines.length}
              onClick={save}
              className="mt-3 h-[44px] w-full rounded-[8px] bg-[#FF6900] hover:bg-[#e65c00] text-white text-sm font-black shadow-md disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2 active:scale-[0.99]"
            >
              <CheckCircle2 size={18} />
              {busy
                ? isAr
                  ? 'جاري الحفظ…'
                  : 'Saving…'
                : isAr
                  ? 'حفظ الحجز'
                  : 'Save reservation'}
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-[8px] border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-bold text-rose-700 flex items-start gap-2">
            <AlertTriangle size={14} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export function SalesReservationsTab({
  lang = 'ar',
  customers = [],
  products: productsProp = [],
  salesInvoices = [],
  setSalesInvoices,
  setActiveSubTab,
}: {
  lang?: Lang;
  customers?: any[];
  products?: any[];
  salesInvoices?: any[];
  setSalesInvoices?: (rows: any[] | ((prev: any[]) => any[])) => void;
  setActiveSubTab?: (tab: string) => void;
}) {
  const isAr = lang === 'ar';
  const [rows, setRows] = useState<CustomerReservationDto[]>([]);
  const [products, setProducts] = useState<any[]>(productsProp || []);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [creating, setCreating] = useState(false);
  const [viewRow, setViewRow] = useState<CustomerReservationDto | null>(null);
  const [busyId, setBusyId] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [filterOpen, setFilterOpen] = useState(false);
  const [colsOpen, setColsOpen] = useState(false);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [sort, setSort] = useState<{ key: string; direction: 'asc' | 'desc' } | null>({
    key: 'created_at',
    direction: 'desc',
  });
  const [visible, setVisible] = useState({
    code: true,
    customer: true,
    status: true,
    total: true,
    deposit: true,
    remaining: true,
    date: true,
  });
  const [fCode, setFCode] = useState('');
  const [fCustomer, setFCustomer] = useState('');
  const [exportOpen, setExportOpen] = useState(false);
  const [exportTitle, setExportTitle] = useState('');
  const [exportData, setExportData] = useState<any[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (!localStorage.getItem('access_token')) {
        setLoading(false);
        return;
      }
      const [data, prods] = await Promise.all([
        customerReservationsApi.list().catch(() => []),
        productsProp?.length
          ? Promise.resolve(productsProp)
          : fetchProducts().catch(() => []),
      ]);
      setRows(Array.isArray(data) ? data : []);
      if (!productsProp?.length) setProducts(Array.isArray(prods) ? prods : []);
      else setProducts(productsProp);
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setLoading(false);
    }
  }, [productsProp]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!menuId) return;
    const close = () => setMenuId(null);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [menuId]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  };

  const statusCounts = useMemo(() => {
    const map: Record<string, number> = { all: rows.length };
    for (const r of rows) {
      const s = String(r.status || 'active').toLowerCase();
      map[s] = (map[s] || 0) + 1;
    }
    return map;
  }, [rows]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    let list = [...rows];
    if (statusFilter !== 'all') {
      list = list.filter((r) => String(r.status || '').toLowerCase() === statusFilter);
    }
    list = list.filter((r) => {
      const code = (r.code || '').toLowerCase();
      const cust = (r.customer_name || '').toLowerCase();
      const sale = (r.converted_sale_code || '').toLowerCase();
      if (q && !(code.includes(q) || cust.includes(q) || sale.includes(q))) return false;
      if (fCode && !code.includes(fCode.toLowerCase())) return false;
      if (fCustomer && !cust.includes(fCustomer.toLowerCase())) return false;
      return true;
    });
    if (sort) {
      list.sort((a, b) => {
        let av: any = a[sort.key as keyof CustomerReservationDto];
        let bv: any = b[sort.key as keyof CustomerReservationDto];
        if (sort.key === 'total' || sort.key === 'deposit') {
          av = Number(sort.key === 'deposit' ? a.deposit_amount : a.total) || 0;
          bv = Number(sort.key === 'deposit' ? b.deposit_amount : b.total) || 0;
          return sort.direction === 'asc' ? av - bv : bv - av;
        }
        if (sort.key === 'remaining') {
          av = Math.max(0, (Number(a.total) || 0) - (Number(a.deposit_amount) || 0));
          bv = Math.max(0, (Number(b.total) || 0) - (Number(b.deposit_amount) || 0));
          return sort.direction === 'asc' ? av - bv : bv - av;
        }
        if (sort.key === 'customer') {
          av = a.customer_name || '';
          bv = b.customer_name || '';
        }
        const cmp = String(av ?? '').localeCompare(String(bv ?? ''), undefined, { numeric: true });
        return sort.direction === 'asc' ? cmp : -cmp;
      });
    }
    return list;
  }, [rows, search, statusFilter, fCode, fCustomer, sort]);

  const pageCount = Math.ceil(filtered.length / pageSize) || 1;
  const pageRows = filtered.slice(page * pageSize, page * pageSize + pageSize);

  const toggleSort = (key: string) => {
    setSort((prev) =>
      prev?.key === key
        ? prev.direction === 'asc'
          ? { key, direction: 'desc' }
          : null
        : { key, direction: 'asc' },
    );
  };

  const SortIcon = ({ k }: { k: string }) =>
    sort?.key === k ? (
      sort.direction === 'asc' ? (
        <ChevronUp size={14} />
      ) : (
        <ChevronDown size={14} />
      )
    ) : (
      <ArrowUpDown size={14} className="opacity-50" />
    );

  const canConvert = (r: CustomerReservationDto) => {
    const s = String(r.status || 'active').toLowerCase();
    return s !== 'converted' && s !== 'cancelled';
  };

  const handleConvert = async (row: CustomerReservationDto) => {
    setBusyId(row.id);
    setError('');
    try {
      const canvasInvoice = await convertReservationToCanvasInvoice(row.id);
      await load();
      setViewRow(null);
      if (setSalesInvoices) {
        try {
          const { loadCanvasSalesInvoices } = await import('../salesPersistence');
          const fresh = await loadCanvasSalesInvoices();
          setSalesInvoices([
            canvasInvoice,
            ...fresh.filter((x) => (x.id || x.apiId) !== canvasInvoice.id),
          ]);
        } catch {
          setSalesInvoices((prev) => {
            const base = Array.isArray(prev) ? prev : salesInvoices || [];
            return [
              canvasInvoice,
              ...base.filter((x) => (x.id || x.apiId) !== canvasInvoice.id),
            ];
          });
        }
      }
      showToast(
        isAr
          ? `تم تحويل الحجز لفاتورة ${canvasInvoice.invoiceNo || canvasInvoice.id}`
          : `Reservation converted to ${canvasInvoice.invoiceNo || canvasInvoice.id}`,
      );
      if (setActiveSubTab) {
        setTimeout(() => setActiveSubTab('sales-invoices'), 350);
      }
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setBusyId('');
      setMenuId(null);
    }
  };

  if (creating) {
    return (
      <ReservationCreator
        lang={lang}
        products={products}
        customers={customers}
        onClose={() => setCreating(false)}
        onSaved={(row) => {
          setRows((prev) => [row, ...prev]);
          setCreating(false);
          showToast(isAr ? `تم حفظ الحجز ${row.code}` : `Reservation ${row.code} saved`);
        }}
      />
    );
  }

  const statusChips = [
    { id: 'all', ar: 'الكل', en: 'All' },
    { id: 'active', ar: 'نشط', en: 'Active' },
    { id: 'converted', ar: 'تحول لفاتورة', en: 'Converted' },
  ];

  return (
    <div className={cn('space-y-4', isAr ? 'rtl font-[Cairo]' : 'ltr')}>
      <div className="bg-white shadow-sm border border-gray-300 rounded-[8px] h-[76px] pt-[9px] pb-[9px] px-[10px] mb-[18px] -mx-[8px]">
        <div className="flex items-center justify-between h-full gap-4">
          <div className="space-y-0.5 overflow-hidden">
            <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate">
              <Bookmark className="w-5 h-5 text-[#FF6900] shrink-0" />
              <span className="truncate">{isAr ? 'حجوزات العملاء' : 'Customer reservations'}</span>
            </h2>
            <p className="text-[10px] sm:text-xs text-slate-500 truncate">
              {isAr
                ? 'احجز بضاعة بعربون → حوّل لفاتورة بيع والمتبقي يُحصّل تلقائياً'
                : 'Reserve with deposit → convert to invoice; remaining is collected automatically'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={load}
              disabled={loading}
              className="w-[36px] h-[36px] rounded-lg border border-gray-300 bg-white text-orange-500 hover:bg-orange-50 flex items-center justify-center cursor-pointer"
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            </button>
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="px-3 w-[70px] sm:w-auto sm:min-w-[190px] bg-[#FF6900] hover:bg-[#e65c00] text-white font-extrabold rounded-lg shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer text-xs uppercase tracking-wider h-[36px]"
            >
              <Plus size={16} />
              <span className="text-[11px] whitespace-nowrap font-black hidden sm:inline-block">
                {isAr ? 'حجز جديد' : 'New reservation'}
              </span>
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 -mx-[8px] px-0.5">
        {statusChips.map((chip) => {
          const count = statusCounts[chip.id] || 0;
          const active = statusFilter === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              onClick={() => {
                setStatusFilter(chip.id);
                setPage(0);
              }}
              className={cn(
                'h-8 px-3 rounded-[8px] text-[11px] font-black border cursor-pointer transition-all',
                active
                  ? 'bg-[#FF6900] border-[#FF6900] text-white shadow-sm'
                  : 'bg-white border-gray-300 text-slate-600 hover:border-orange-300',
              )}
            >
              {isAr ? chip.ar : chip.en}
              <span className={cn('ms-1.5 font-mono', active ? 'text-white/90' : 'text-slate-400')}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="rounded-[8px] border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 -mx-[8px]">
          {error}
        </div>
      )}

      <div className="bg-white rounded-[8px] shadow-sm border border-gray-200 overflow-hidden -mx-[8px] flex flex-col">
        <div className="hidden sm:flex h-[50px] px-3 border-b border-gray-200 items-center justify-between gap-3 bg-white shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setColsOpen(true)}
              className="w-[32px] h-[32px] flex items-center justify-center text-orange-500 bg-white border border-gray-300 hover:border-orange-400 hover:bg-orange-50 rounded-[6px] cursor-pointer"
            >
              <Settings size={15} />
            </button>
            <ExportDataButton
              hideText
              lang={lang}
              title={isAr ? 'حجوزات العملاء' : 'Reservations'}
              data={filtered.map((r, i) => ({
                '#': i + 1,
                [isAr ? 'الكود' : 'Code']: r.code,
                [isAr ? 'العميل' : 'Customer']: r.customer_name || '—',
                [isAr ? 'الحالة' : 'Status']: statusLabel(r.status, isAr),
                [isAr ? 'الإجمالي' : 'Total']: Number(r.total) || 0,
                [isAr ? 'العربون' : 'Deposit']: Number(r.deposit_amount) || 0,
                [isAr ? 'المتبقي' : 'Remaining']:
                  Math.max(0, (Number(r.total) || 0) - (Number(r.deposit_amount) || 0)),
                [isAr ? 'التاريخ' : 'Date']: (r.created_at || '').slice(0, 10),
              }))}
              className="w-[32px] h-[32px] shrink-0"
              buttonClassName="rounded-[6px] shadow-none bg-white text-orange-500 border border-gray-300 hover:border-orange-400 hover:bg-orange-50"
            />
            <button
              type="button"
              onClick={() => setViewMode((v) => (v === 'table' ? 'cards' : 'table'))}
              className="h-[32px] px-2 flex items-center justify-center gap-1 bg-white border border-gray-300 rounded-[6px] hover:border-orange-400 hover:text-orange-500 text-slate-700 cursor-pointer font-bold text-[11px]"
            >
              {viewMode === 'table' ? (
                <>
                  <LayoutGrid size={14} className="text-[#FF6900]" />
                  <span>{isAr ? 'بطاقات' : 'Cards'}</span>
                </>
              ) : (
                <>
                  <Table2 size={14} className="text-[#FF6900]" />
                  <span>{isAr ? 'جدول' : 'Table'}</span>
                </>
              )}
            </button>
          </div>
          <div className="flex items-center gap-2 flex-1 max-w-md justify-end">
            <button
              type="button"
              onClick={() => setFilterOpen((v) => !v)}
              className={cn(
                'w-[32px] h-[32px] flex items-center justify-center rounded-[6px] border cursor-pointer',
                filterOpen
                  ? 'bg-[#0a1945] text-white border-[#0a1945]'
                  : 'bg-white text-orange-500 border-gray-300 hover:border-orange-400 hover:bg-orange-50',
              )}
            >
              <Filter size={15} />
            </button>
            <div className="relative flex-1 max-w-[280px]">
              <Search
                size={14}
                className="absolute left-3 rtl:right-3 rtl:left-auto top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
                placeholder={isAr ? 'بحث في الحجوزات…' : 'Search reservations…'}
                className="w-full h-[32px] text-xs pl-8 pr-8 rtl:pr-8 rtl:pl-8 bg-white border border-gray-300 rounded-[6px] outline-none focus:border-[#FF6900] font-bold text-slate-700"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 rtl:left-2.5 rtl:right-auto top-1/2 -translate-y-1/2 text-slate-400"
                >
                  <XIcon size={12} />
                </button>
              )}
            </div>
          </div>
        </div>

        {viewMode === 'table' ? (
          <div className="overflow-x-auto min-h-[380px] hidden sm:block">
            <table className="w-full text-sm text-left rtl:text-right border-collapse">
              <thead className="text-xs uppercase bg-[#FF6900] text-white select-none">
                <tr>
                  <th className="w-[36px] px-1 py-3 text-center border-e border-orange-400/50" />
                  {visible.code && (
                    <th
                      className="px-4 py-3 font-bold border-e border-orange-400/50 cursor-pointer hover:bg-orange-600"
                      onClick={() => toggleSort('code')}
                    >
                      <div className="flex items-center justify-between">
                        <span>{isAr ? 'الكود' : 'Code'}</span>
                        <SortIcon k="code" />
                      </div>
                    </th>
                  )}
                  {visible.customer && (
                    <th
                      className="px-4 py-3 font-bold border-e border-orange-400/50 cursor-pointer hover:bg-orange-600"
                      onClick={() => toggleSort('customer')}
                    >
                      <div className="flex items-center justify-between">
                        <span>{isAr ? 'العميل' : 'Customer'}</span>
                        <SortIcon k="customer" />
                      </div>
                    </th>
                  )}
                  {visible.status && (
                    <th className="px-4 py-3 font-bold border-e border-orange-400/50">
                      {isAr ? 'الحالة' : 'Status'}
                    </th>
                  )}
                  {visible.total && (
                    <th
                      className="px-4 py-3 font-bold border-e border-orange-400/50 cursor-pointer hover:bg-orange-600"
                      onClick={() => toggleSort('total')}
                    >
                      <div className="flex items-center justify-between">
                        <span>{isAr ? 'الإجمالي' : 'Total'}</span>
                        <SortIcon k="total" />
                      </div>
                    </th>
                  )}
                  {visible.deposit && (
                    <th
                      className="px-4 py-3 font-bold border-e border-orange-400/50 cursor-pointer hover:bg-orange-600"
                      onClick={() => toggleSort('deposit')}
                    >
                      <div className="flex items-center justify-between">
                        <span>{isAr ? 'العربون' : 'Deposit'}</span>
                        <SortIcon k="deposit" />
                      </div>
                    </th>
                  )}
                  {visible.remaining && (
                    <th
                      className="px-4 py-3 font-bold border-e border-orange-400/50 cursor-pointer hover:bg-orange-600"
                      onClick={() => toggleSort('remaining')}
                    >
                      <div className="flex items-center justify-between">
                        <span>{isAr ? 'المتبقي' : 'Remaining'}</span>
                        <SortIcon k="remaining" />
                      </div>
                    </th>
                  )}
                  {visible.date && (
                    <th
                      className="px-4 py-3 font-bold border-e border-orange-400/50 cursor-pointer hover:bg-orange-600"
                      onClick={() => toggleSort('created_at')}
                    >
                      <div className="flex items-center justify-between">
                        <span>{isAr ? 'التاريخ' : 'Date'}</span>
                        <SortIcon k="created_at" />
                      </div>
                    </th>
                  )}
                </tr>
                {filterOpen && (
                  <tr className="bg-white border-b border-gray-200 text-slate-700">
                    <td className="p-[1.5px] text-center border-e border-gray-200 h-[34px]">
                      <button
                        type="button"
                        onClick={() => {
                          setFCode('');
                          setFCustomer('');
                          setPage(0);
                        }}
                        className="w-full h-full flex items-center justify-center text-red-500 hover:bg-red-50 cursor-pointer"
                      >
                        <XIcon size={15} />
                      </button>
                    </td>
                    {visible.code && (
                      <td className="p-[1.5px] border-e border-gray-200">
                        <input
                          value={fCode}
                          onChange={(e) => {
                            setFCode(e.target.value);
                            setPage(0);
                          }}
                          placeholder={isAr ? 'بحث…' : 'Search…'}
                          className="w-full h-full text-xs px-2 bg-transparent outline-none font-bold"
                        />
                      </td>
                    )}
                    {visible.customer && (
                      <td className="p-[1.5px] border-e border-gray-200">
                        <input
                          value={fCustomer}
                          onChange={(e) => {
                            setFCustomer(e.target.value);
                            setPage(0);
                          }}
                          placeholder={isAr ? 'بحث…' : 'Search…'}
                          className="w-full h-full text-xs px-2 bg-transparent outline-none font-bold"
                        />
                      </td>
                    )}
                    {visible.status && <td className="border-e border-gray-200" />}
                    {visible.total && <td className="border-e border-gray-200" />}
                    {visible.deposit && <td className="border-e border-gray-200" />}
                    {visible.remaining && <td className="border-e border-gray-200" />}
                    {visible.date && <td className="border-e border-gray-200" />}
                  </tr>
                )}
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-400 font-bold">
                      {isAr ? 'جاري التحميل…' : 'Loading…'}
                    </td>
                  </tr>
                ) : pageRows.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-400">
                      <div className="flex flex-col items-center gap-2">
                        <Bookmark size={36} className="text-slate-300" />
                        <span className="font-bold">
                          {isAr ? 'لا توجد حجوزات بعد' : 'No reservations yet'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setCreating(true)}
                          className="mt-1 h-9 px-4 rounded-lg bg-[#FF6900] text-white text-xs font-black cursor-pointer"
                        >
                          {isAr ? 'إنشاء أول حجز' : 'Create first reservation'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  pageRows.map((row) => {
                    const open = menuId === row.id;
                    const remainingAmt = Math.max(
                      0,
                      (Number(row.total) || 0) - (Number(row.deposit_amount) || 0),
                    );
                    return (
                      <tr key={row.id} className="h-[40px] border-b hover:bg-slate-100/80 transition-colors">
                        <td className="w-[36px] px-1 text-center border-e border-gray-200 relative">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setMenuId(open ? null : row.id);
                            }}
                            className={cn(
                              'w-[28px] h-[28px] rounded-[4px] flex items-center justify-center mx-auto cursor-pointer',
                              open
                                ? 'border border-[#FF6900] text-[#FF6900] bg-orange-50'
                                : 'hover:border-[#FF6900] text-slate-500 hover:text-[#FF6900] border border-transparent',
                            )}
                          >
                            <MoreVertical size={14} />
                          </button>
                          {open && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className={cn(
                                'absolute z-50 top-8 bg-white border border-gray-200 rounded-[8px] shadow-xl py-1 w-44 text-xs font-bold',
                                isAr ? 'right-2' : 'left-2',
                              )}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setViewRow(row);
                                  setMenuId(null);
                                }}
                                className="w-full px-3 py-1.5 text-start hover:bg-slate-100 flex items-center gap-2 cursor-pointer"
                              >
                                <Eye size={13} className="text-blue-500" />
                                {isAr ? 'عرض' : 'View'}
                              </button>
                              {canConvert(row) && (
                                <button
                                  type="button"
                                  disabled={busyId === row.id}
                                  onClick={() => handleConvert(row)}
                                  className="w-full px-3 py-1.5 text-start hover:bg-slate-100 flex items-center gap-2 cursor-pointer text-[#FF6900]"
                                >
                                  <ShoppingCart size={13} />
                                  {isAr ? 'تحويل لفاتورة' : 'Convert'}
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                        {visible.code && (
                          <td className="px-4 border-e border-gray-200 font-mono font-bold text-slate-700">
                            {row.code}
                          </td>
                        )}
                        {visible.customer && (
                          <td className="px-4 border-e border-gray-200 font-bold text-slate-700">
                            {row.customer_name || '—'}
                          </td>
                        )}
                        {visible.status && (
                          <td className="px-4 border-e border-gray-200">
                            <span
                              className={cn(
                                'inline-flex px-2 py-0.5 rounded-md text-[10px] font-black',
                                statusClass(row.status),
                              )}
                            >
                              {statusLabel(row.status, isAr)}
                            </span>
                            {row.converted_sale_code && (
                              <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                                → {row.converted_sale_code}
                              </div>
                            )}
                          </td>
                        )}
                        {visible.total && (
                          <td className="px-4 border-e border-gray-200 font-mono font-black text-slate-800 text-center">
                            {money(Number(row.total) || 0, isAr)}
                          </td>
                        )}
                        {visible.deposit && (
                          <td className="px-4 border-e border-gray-200 font-mono font-bold text-[#FF6900] text-center">
                            {money(Number(row.deposit_amount) || 0, isAr)}
                          </td>
                        )}
                        {visible.remaining && (
                          <td className="px-4 border-e border-gray-200 font-mono font-black text-emerald-600 text-center">
                            {money(remainingAmt, isAr)}
                          </td>
                        )}
                        {visible.date && (
                          <td className="px-4 border-e border-gray-200 font-mono text-slate-500 text-center font-bold">
                            {(row.created_at || '').slice(0, 10)}
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        ) : null}

        <div className={cn(viewMode === 'cards' ? 'block' : 'sm:hidden')}>
          {loading ? (
            <div className="py-12 text-center text-slate-400 font-bold">
              {isAr ? 'جاري التحميل…' : 'Loading…'}
            </div>
          ) : pageRows.length === 0 ? (
            <div className="py-12 text-center text-slate-400 font-bold">
              {isAr ? 'لا توجد حجوزات' : 'No reservations'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 p-3">
              {pageRows.map((row) => {
                const remainingAmt = Math.max(
                  0,
                  (Number(row.total) || 0) - (Number(row.deposit_amount) || 0),
                );
                return (
                  <div
                    key={row.id}
                    className="rounded-[12px] border border-gray-200 bg-white p-3.5 shadow-xs flex flex-col gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => setViewRow(row)}
                      className="text-start cursor-pointer"
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                        <span className="font-mono font-black text-xs text-slate-800">{row.code}</span>
                        <span
                          className={cn(
                            'text-[10px] font-black px-2 py-0.5 rounded',
                            statusClass(row.status),
                          )}
                        >
                          {statusLabel(row.status, isAr)}
                        </span>
                      </div>
                      <div className="py-2 space-y-1 text-[11px]">
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-400 font-bold">{isAr ? 'العميل' : 'Customer'}</span>
                          <span className="font-bold truncate">{row.customer_name || '—'}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-400 font-bold">{isAr ? 'العربون' : 'Deposit'}</span>
                          <span className="font-mono font-bold text-[#FF6900]">
                            {money(Number(row.deposit_amount) || 0, isAr)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-400 font-bold">{isAr ? 'المتبقي' : 'Remaining'}</span>
                          <span className="font-mono font-black text-emerald-600">
                            {money(remainingAmt, isAr)}
                          </span>
                        </div>
                      </div>
                      <div className="pt-2 border-t border-gray-100 flex justify-between items-center">
                        <span className="text-[10px] font-mono text-slate-400">
                          {(row.created_at || '').slice(0, 10)}
                        </span>
                        <span className="font-mono font-black text-slate-800 text-sm">
                          {money(Number(row.total) || 0, isAr)}
                        </span>
                      </div>
                    </button>
                    {canConvert(row) && (
                      <button
                        type="button"
                        disabled={busyId === row.id}
                        onClick={() => handleConvert(row)}
                        className="h-8 rounded-md bg-[#FF6900] text-white text-[10px] font-black hover:bg-[#e65c00] cursor-pointer"
                      >
                        {isAr ? 'تحويل لفاتورة بيع' : 'Convert to invoice'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="h-[44px] px-3 bg-white border-t border-gray-200 flex items-center justify-between text-xs font-bold text-slate-500">
          <div>
            {isAr ? (
              <span>
                عرض{' '}
                <span className="font-mono text-slate-800">
                  {filtered.length ? page * pageSize + 1 : 0}
                </span>{' '}
                -{' '}
                <span className="font-mono text-slate-800">
                  {Math.min(filtered.length, (page + 1) * pageSize)}
                </span>{' '}
                من أصل <span className="font-mono text-slate-800">{filtered.length}</span>
              </span>
            ) : (
              <span>
                Showing{' '}
                <span className="font-mono text-slate-800">
                  {filtered.length ? page * pageSize + 1 : 0}
                </span>{' '}
                -{' '}
                <span className="font-mono text-slate-800">
                  {Math.min(filtered.length, (page + 1) * pageSize)}
                </span>{' '}
                of <span className="font-mono text-slate-800">{filtered.length}</span>
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="p-1 rounded border border-gray-300 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
            >
              {isAr ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
            </button>
            <span className="px-2 font-mono text-slate-700">
              {page + 1} / {pageCount}
            </span>
            <button
              type="button"
              disabled={page >= pageCount - 1}
              onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
              className="p-1 rounded border border-gray-300 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
            >
              {isAr ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
            </button>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(0);
              }}
              className="ms-1 bg-white border border-gray-300 rounded text-xs font-bold outline-none cursor-pointer w-[40px] h-[28px] text-center appearance-none focus:border-[#FF6900]"
            >
              {[5, 10, 15, 20, 50].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <ColumnCustomizerModal
        isOpen={colsOpen}
        onClose={() => setColsOpen(false)}
        lang={lang}
        columns={[
          { key: 'code', labelAr: 'الكود', labelEn: 'Code' },
          { key: 'customer', labelAr: 'العميل', labelEn: 'Customer' },
          { key: 'status', labelAr: 'الحالة', labelEn: 'Status' },
          { key: 'total', labelAr: 'الإجمالي', labelEn: 'Total' },
          { key: 'deposit', labelAr: 'العربون', labelEn: 'Deposit' },
          { key: 'remaining', labelAr: 'المتبقي', labelEn: 'Remaining' },
          { key: 'date', labelAr: 'التاريخ', labelEn: 'Date' },
        ]}
        visibleColumns={visible}
        onApply={setVisible}
      />

      <AnimatePresence>
        {viewRow && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-[200] p-3 sm:p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-[8px] w-full max-w-2xl border border-gray-300 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
            >
              <div className="px-4 flex items-center justify-between bg-[#FF6900] text-white h-[56px] shrink-0 rounded-t-[8px]">
                <div className="flex items-center gap-2">
                  <FileText size={18} />
                  <h3 className="font-black text-[15px]">
                    {isAr ? 'تفاصيل الحجز' : 'Reservation details'} — {viewRow.code}
                  </h3>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="w-7 h-7 rounded-[6px] bg-white/20 hover:bg-white/30 flex items-center justify-center cursor-pointer"
                  >
                    <Printer size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setExportTitle(`${isAr ? 'حجز' : 'Reservation'} ${viewRow.code}`);
                      setExportData(
                        (viewRow.lines || []).map((ln) => ({
                          [isAr ? 'الصنف' : 'Item']: ln.product_name,
                          [isAr ? 'الكمية' : 'Qty']: ln.quantity,
                          [isAr ? 'السعر' : 'Price']: ln.unit_price,
                          [isAr ? 'الإجمالي' : 'Total']: ln.line_total,
                        })),
                      );
                      setExportOpen(true);
                    }}
                    className="w-7 h-7 rounded-[6px] bg-white/20 hover:bg-white/30 flex items-center justify-center cursor-pointer"
                  >
                    <Download size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewRow(null)}
                    className="w-7 h-7 rounded-[6px] bg-white/20 hover:bg-white/30 flex items-center justify-center cursor-pointer"
                  >
                    <XIcon size={15} />
                  </button>
                </div>
              </div>
              <div
                className="overflow-y-auto flex-1 p-4 sm:p-5 space-y-4 text-xs font-bold text-slate-700"
                style={{ direction: isAr ? 'rtl' : 'ltr' }}
              >
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 p-3 rounded-xl border border-gray-200">
                  <div>
                    <span className="text-[10px] text-slate-500 block">{isAr ? 'العميل' : 'Customer'}</span>
                    <span>{viewRow.customer_name || '—'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">{isAr ? 'الحالة' : 'Status'}</span>
                    <span
                      className={cn(
                        'inline-flex px-2 py-0.5 rounded-md text-[10px] font-black',
                        statusClass(viewRow.status),
                      )}
                    >
                      {statusLabel(viewRow.status, isAr)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">
                      {isAr ? 'طريقة العربون' : 'Deposit method'}
                    </span>
                    <span>{depositLabel(viewRow.deposit_method, isAr)}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">{isAr ? 'الإجمالي' : 'Total'}</span>
                    <span className="font-mono font-black">
                      {money(Number(viewRow.total) || 0, isAr)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">{isAr ? 'العربون' : 'Deposit'}</span>
                    <span className="font-mono font-black text-[#FF6900]">
                      {money(Number(viewRow.deposit_amount) || 0, isAr)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">{isAr ? 'المتبقي' : 'Remaining'}</span>
                    <span className="font-mono font-black text-emerald-600">
                      {money(
                        Math.max(
                          0,
                          (Number(viewRow.total) || 0) - (Number(viewRow.deposit_amount) || 0),
                        ),
                        isAr,
                      )}
                    </span>
                  </div>
                  {viewRow.converted_sale_code && (
                    <div className="col-span-2 sm:col-span-3">
                      <span className="text-[10px] text-slate-500 block">
                        {isAr ? 'فاتورة البيع' : 'Sales invoice'}
                      </span>
                      <span className="font-mono font-black text-[#FF6900]">
                        {viewRow.converted_sale_code}
                      </span>
                    </div>
                  )}
                </div>
                {viewRow.notes && (
                  <div className="rounded-xl border border-gray-200 p-3 bg-white text-[11px]">
                    <span className="text-slate-400">{isAr ? 'ملاحظات: ' : 'Notes: '}</span>
                    {viewRow.notes}
                  </div>
                )}
                <div className="rounded-xl border border-gray-200 overflow-hidden">
                  <table className="w-full text-[11px] text-center">
                    <thead className="bg-slate-100 text-slate-600">
                      <tr>
                        <th className="py-2 px-3 font-extrabold">{isAr ? 'الصنف' : 'Item'}</th>
                        <th className="py-2 px-3 font-extrabold">{isAr ? 'الكمية' : 'Qty'}</th>
                        <th className="py-2 px-3 font-extrabold">{isAr ? 'السعر' : 'Price'}</th>
                        <th className="py-2 px-3 font-extrabold">{isAr ? 'الإجمالي' : 'Total'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {(viewRow.lines || []).map((ln) => (
                        <tr key={ln.id} className="hover:bg-orange-50/50">
                          <td className="py-2 px-3 text-start font-bold">
                            {ln.product_name}
                            <div className="text-[10px] text-slate-400 font-mono">
                              {ln.product_code}
                              {(ln.size_name || ln.color_name) &&
                                ` · ${[ln.size_name, ln.color_name].filter(Boolean).join(' / ')}`}
                            </div>
                          </td>
                          <td className="py-2 px-3 font-mono font-bold">{ln.quantity}</td>
                          <td className="py-2 px-3 font-mono">{ln.unit_price}</td>
                          <td className="py-2 px-3 font-mono font-bold text-emerald-600">
                            {Number(ln.line_total || 0).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="px-4 bg-[#f3f4f6] border-t border-slate-200 flex justify-between items-center gap-2 h-[52px] rounded-b-[8px]">
                <div>
                  {canConvert(viewRow) && (
                    <button
                      type="button"
                      disabled={busyId === viewRow.id}
                      onClick={() => handleConvert(viewRow)}
                      className="h-[32px] px-3 rounded-[8px] bg-[#FF6900] text-white text-xs font-black cursor-pointer hover:bg-[#e65c00]"
                    >
                      {isAr ? 'تحويل لفاتورة بيع' : 'Convert to invoice'}
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setViewRow(null)}
                  className="px-6 h-[32px] rounded-[8px] text-slate-700 bg-white border border-gray-300 hover:bg-slate-100 text-xs font-bold cursor-pointer"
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
        title={exportTitle}
        data={exportData}
      />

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
