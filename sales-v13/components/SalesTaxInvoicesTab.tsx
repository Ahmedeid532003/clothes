/* eslint-disable @typescript-eslint/no-explicit-any */
// @ts-nocheck
/**
 * الفواتير الضريبية — قائمة ذكية + إصدار فاتورة ضريبية (VAT + QR ETA-ready)
 * Visual language = Kipu sales (#FF6900, Cairo, rounded-[8px]).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BadgePercent,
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
  QrCode,
  Building2,
  Trash2,
  Banknote,
  Landmark,
  Wallet,
  CreditCard,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import { cn } from '../lib/utils';
import {
  salesInvoicesApi,
  taxInvoicesApi,
  type SalesInvoiceDto,
} from '@/lib/api/sales';
import { searchPosProducts, type PosProductHit } from '@/lib/api/pos';
import { fetchBranches } from '@/lib/api/branches';
import { ensureOpenCashShift, salesDtoToCanvas } from '../salesPersistence';
import { ColumnCustomizerModal, ExportDataButton } from './salesStudioShared';
import { ExportShareModal } from './ExportShareModal';

type Lang = 'ar' | 'en';
type PayMethod = 'cash' | 'card' | 'wallet' | 'credit';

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
  taxId: string;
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

function lineTotal(qty: number, price: number, disc: number) {
  const base = qty * price;
  return Math.max(0, base - (base * (disc || 0)) / 100);
}

function taxPayload(row: SalesInvoiceDto) {
  return (
    row.qr_payload ||
    JSON.stringify({
      invoice_number: row.code,
      seller: row.company_name,
      tax_registration_number: row.tax_registration_number,
      vat_amount: row.tax_amount,
      total: row.total,
    })
  );
}

function payLabel(method: string, isAr: boolean) {
  const hit = PAY_OPTS.find((o) => o.id === method);
  if (hit) return isAr ? hit.ar : hit.en;
  return method || '—';
}

function normalizeCustomers(customers: any[]): CustomerOpt[] {
  return (customers || [])
    .map((c) => {
      const apiId = c.apiId || c.api_id || c.customer_id || '';
      const rawId = c.id || '';
      const uuid = isUuid(apiId) ? String(apiId) : isUuid(rawId) ? String(rawId) : '';
      const profile = c.profile_data || {};
      return {
        id: uuid,
        code: String(c.code || (!isUuid(rawId) ? rawId : '') || ''),
        name: String(c.nameAr || c.name_ar || c.name || c.nameEn || c.name_en || ''),
        phone: String(c.phone || c.mobile || c.whatsapp || ''),
        taxId: String(
          c.taxId ||
            c.tax_id ||
            c.tax_registration_number ||
            profile.tax_registration_number ||
            '',
        ),
      };
    })
    .filter((c) => c.id);
}

function flattenFromPosProducts(products: PosProductHit[]): VariantOpt[] {
  const out: VariantOpt[] = [];
  for (const p of products || []) {
    for (const v of p.variants || []) {
      const id = String(v.variant_id || '');
      if (!id) continue;
      const price = Number(v.sale_price || v.unit_price || p.sale_price || 0) || 0;
      out.push({
        id,
        code: p.code || '',
        barcode: v.barcode || p.barcode || p.code || '',
        name: p.name_ar || '',
        size: v.size_name || '',
        color: v.color_name || '',
        price,
        label: `${p.code || ''} — ${p.name_ar}${v.size_name || v.color_name ? ` / ${[v.size_name, v.color_name].filter(Boolean).join(' ')}` : ''}`.trim(),
      });
    }
  }
  return out;
}

function flattenFromCanvasProducts(products: any[]): VariantOpt[] {
  const out: VariantOpt[] = [];
  for (const p of products || []) {
    const name = p.nameAr || p.name_ar || p.name || '';
    const code = p.code || '';
    const variants = p.variants?.length
      ? p.variants
      : [{ id: p.variantId, sale_price: p.sale_price || p.sellPrice, size_name: '', color_name: '', barcode: p.barcode }];
    for (const v of variants) {
      const id = String(v.id || v.variant_id || p.variantId || '');
      if (!id) continue;
      out.push({
        id,
        code,
        barcode: String(v.barcode || p.barcode || code || ''),
        name,
        size: v.size_name || v.sizeName || '',
        color: v.color_name || v.colorName || '',
        price: Number(v.sale_price ?? v.sell_price ?? p.sale_price ?? p.sellPrice ?? 0) || 0,
        label: `${code} — ${name}`.trim(),
      });
    }
  }
  return out;
}

async function ensureBranchHeader() {
  if (localStorage.getItem('active_branch_id')) return;
  const branches = await fetchBranches().catch(() => []);
  if (branches[0]) localStorage.setItem('active_branch_id', branches[0].id);
}

function TaxInvoiceCreator({
  lang,
  customers,
  products,
  onClose,
  onSaved,
}: {
  lang: Lang;
  customers: any[];
  products: any[];
  onClose: () => void;
  onSaved: (row: SalesInvoiceDto) => void;
}) {
  const isAr = lang === 'ar';
  const scanRef = useRef<HTMLInputElement>(null);
  const customerOpts = useMemo(() => normalizeCustomers(customers), [customers]);
  const canvasVariants = useMemo(() => flattenFromCanvasProducts(products), [products]);

  const [customerId, setCustomerId] = useState('');
  const [customerQuery, setCustomerQuery] = useState('');
  const [customerOpen, setCustomerOpen] = useState(false);
  const [taxReg, setTaxReg] = useState('');
  const [taxPercent, setTaxPercent] = useState('14');
  const [payMethod, setPayMethod] = useState<PayMethod>('cash');
  const [discount, setDiscount] = useState('');
  const [notes, setNotes] = useState('');
  const [scanQ, setScanQ] = useState('');
  const [suggestions, setSuggestions] = useState<VariantOpt[]>([]);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [lines, setLines] = useState<LineDraft[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [stepHint, setStepHint] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => scanRef.current?.focus(), 120);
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
          c.phone.includes(q) ||
          c.taxId.includes(q),
      )
      .slice(0, 8);
  }, [customerQuery, customerOpts]);

  const selectedCustomer = customerOpts.find((c) => c.id === customerId);

  const subtotal = useMemo(
    () => lines.reduce((s, ln) => s + lineTotal(ln.qty, ln.unitPrice, ln.discountPercent), 0),
    [lines],
  );
  const disc = Math.min(Math.max(0, Number(discount) || 0), subtotal);
  const taxable = Math.max(0, subtotal - disc);
  const taxPct = Math.max(0, Number(taxPercent) || 0);
  const taxAmt = (taxable * taxPct) / 100;
  const total = taxable + taxAmt;
  const itemsCount = lines.reduce((s, ln) => s + ln.qty, 0);

  const pickCustomer = (c: CustomerOpt) => {
    setCustomerId(c.id);
    setCustomerQuery(c.name);
    setCustomerOpen(false);
    if (c.taxId && !taxReg) setTaxReg(c.taxId);
    setStepHint(2);
  };

  const addVariant = (v: VariantOpt, qty = 1) => {
    setLines((prev) => {
      const hit = prev.find((ln) => ln.variant === v.id);
      if (hit) {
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
    setScanQ('');
    setSuggestOpen(false);
    setStepHint(2);
    setError('');
    setTimeout(() => scanRef.current?.focus(), 40);
  };

  const runSearch = async () => {
    const q = scanQ.trim();
    if (!q) return;
    setError('');
    try {
      const local = canvasVariants.filter(
        (v) =>
          v.barcode.toLowerCase() === q.toLowerCase() ||
          v.code.toLowerCase() === q.toLowerCase() ||
          v.label.toLowerCase().includes(q.toLowerCase()),
      );
      if (local.length === 1) {
        addVariant(local[0], 1);
        return;
      }
      const res = await searchPosProducts({ q, barcode: q, limit: 12 }).catch(() => null);
      const fromPos = res ? flattenFromPosProducts(res.products || []) : [];
      const merged = [...local, ...fromPos.filter((p) => !local.some((l) => l.id === p.id))];
      if (merged.length === 1) {
        addVariant(merged[0], 1);
        return;
      }
      if (merged.length > 0) {
        setSuggestions(merged.slice(0, 12));
        setSuggestOpen(true);
        return;
      }
      setError(isAr ? 'الصنف غير موجود' : 'Item not found');
    } catch (e: any) {
      setError(e?.message || String(e));
    }
  };

  useEffect(() => {
    const q = scanQ.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    const t = setTimeout(() => {
      const local = canvasVariants
        .filter((v) => v.label.toLowerCase().includes(q.toLowerCase()) || v.barcode.includes(q))
        .slice(0, 10);
      setSuggestions(local);
      setSuggestOpen(local.length > 0);
    }, 180);
    return () => clearTimeout(t);
  }, [scanQ, canvasVariants]);

  const updateLine = (key: string, patch: Partial<LineDraft>) => {
    setLines((prev) =>
      prev.map((ln) => {
        if (ln.key !== key) return ln;
        const next = { ...ln, ...patch };
        if (next.qty < 1) next.qty = 1;
        if (next.unitPrice < 0) next.unitPrice = 0;
        return next;
      }),
    );
    setStepHint(3);
  };

  const save = async () => {
    if (!lines.length) {
      setError(isAr ? 'أضف صنفاً واحداً على الأقل' : 'Add at least one item');
      return;
    }
    if (!taxReg.trim()) {
      setError(
        isAr
          ? 'أدخل الرقم الضريبي للشركة (مطلوب للفاتورة الضريبية)'
          : 'Company tax registration number is required',
      );
      return;
    }
    if (payMethod === 'credit' && !isUuid(customerId)) {
      setError(isAr ? 'البيع الآجل يحتاج عميل' : 'Credit requires a customer');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await ensureBranchHeader();
      await ensureOpenCashShift();
      const payload: Record<string, unknown> = {
        payment_method: payMethod,
        is_tax_invoice: true,
        tax_registration_number: taxReg.trim(),
        tax_percent: String(taxPct || 14),
        discount_amount: String(disc || 0),
        notes: notes.trim() || 'فاتورة ضريبية',
        lines: lines.map((ln) => ({
          variant: ln.variant,
          quantity: String(ln.qty),
          unit_price: String(ln.unitPrice),
          discount_percent: String(ln.discountPercent || 0),
        })),
      };
      if (isUuid(customerId)) payload.customer = customerId;
      const created = await salesInvoicesApi.create(payload);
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
            <BadgePercent className="w-5 h-5 text-[#FF6900] shrink-0" />
            <span className="truncate">{isAr ? 'إصدار فاتورة ضريبية' : 'Issue tax invoice'}</span>
          </h2>
          <p className="text-[10px] sm:text-xs text-slate-500 truncate">
            {isAr
              ? 'رقم ضريبي + أصناف → VAT يُحسب تلقائياً → ترحيل جاهز لـ ETA'
              : 'Tax ID + items → VAT auto-calculated → ETA-ready posting'}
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
          { n: 1, ar: 'الضريبة', en: 'Tax ID' },
          { n: 2, ar: 'الأصناف', en: 'Items' },
          { n: 3, ar: 'VAT', en: 'VAT' },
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
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          <div className="relative lg:col-span-1">
            <label className="text-[11px] font-black text-slate-500 mb-1.5 block">
              {isAr ? 'العميل' : 'Customer'}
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
                className="w-full h-[40px] text-xs pl-9 pr-8 rtl:pr-9 rtl:pl-8 bg-slate-50 border border-gray-300 rounded-[8px] outline-none focus:border-[#FF6900] font-bold"
              />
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
                        onClick={() => pickCustomer(c)}
                        className="w-full px-3 py-2 text-start hover:bg-orange-50 border-b border-gray-100 last:border-0 cursor-pointer"
                      >
                        <div className="text-xs font-black text-slate-800">{c.name}</div>
                        <div className="text-[10px] font-mono text-slate-500 font-bold">
                          {c.code}
                          {c.taxId ? ` · Tax ${c.taxId}` : ''}
                        </div>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
          <div>
            <label className="text-[11px] font-black text-slate-500 mb-1.5 block">
              {isAr ? 'الرقم الضريبي للشركة *' : 'Company tax ID *'}
            </label>
            <input
              value={taxReg}
              onChange={(e) => {
                setTaxReg(e.target.value);
                setStepHint(1);
              }}
              placeholder={isAr ? 'مثال: 123-456-789' : 'e.g. 123-456-789'}
              className="w-full h-[40px] text-xs px-3 border border-gray-300 rounded-[8px] outline-none focus:border-[#FF6900] font-mono font-bold bg-slate-50"
            />
          </div>
          <div>
            <label className="text-[11px] font-black text-slate-500 mb-1.5 block">
              {isAr ? 'نسبة VAT %' : 'VAT %'}
            </label>
            <div className="flex gap-1.5">
              {['0', '14'].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    setTaxPercent(p);
                    setStepHint(3);
                  }}
                  className={cn(
                    'h-[40px] px-3 rounded-[8px] border text-xs font-black cursor-pointer',
                    taxPercent === p
                      ? 'border-[#FF6900] bg-orange-50 text-[#FF6900]'
                      : 'border-gray-300 bg-white text-slate-600',
                  )}
                >
                  {p}%
                </button>
              ))}
              <input
                type="number"
                min={0}
                step="0.01"
                value={taxPercent}
                onChange={(e) => {
                  setTaxPercent(e.target.value);
                  setStepHint(3);
                }}
                className="flex-1 h-[40px] text-xs px-3 border border-gray-300 rounded-[8px] outline-none focus:border-[#FF6900] font-mono font-bold"
              />
            </div>
          </div>
        </div>

        <div className="relative">
          <label className="text-[11px] font-black text-slate-500 mb-1.5 block">
            {isAr ? 'إضافة أصناف (مسح / بحث)' : 'Add items (scan / search)'}
          </label>
          <div className="relative">
            <ScanLine
              size={15}
              className="absolute left-3 rtl:right-3 rtl:left-auto top-1/2 -translate-y-1/2 text-[#FF6900]"
            />
            <input
              ref={scanRef}
              value={scanQ}
              onChange={(e) => {
                setScanQ(e.target.value);
                setSuggestOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  runSearch();
                }
              }}
              placeholder={isAr ? 'باركود أو اسم الصنف ثم Enter…' : 'Barcode or name then Enter…'}
              className="w-full h-[44px] text-sm pl-9 pr-3 rtl:pr-9 rtl:pl-3 border border-dashed border-orange-300 bg-orange-50/40 rounded-[8px] outline-none focus:border-[#FF6900] font-bold"
            />
            <AnimatePresence>
              {suggestOpen && suggestions.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="absolute z-40 left-0 right-0 top-[48px] bg-white border border-gray-200 rounded-[8px] shadow-xl max-h-[240px] overflow-y-auto"
                >
                  {suggestions.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => addVariant(v)}
                      className="w-full px-3 py-2.5 text-start hover:bg-orange-50 border-b border-gray-100 last:border-0 cursor-pointer flex justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-black text-slate-800 truncate">{v.name}</div>
                        <div className="text-[10px] font-mono text-slate-500 font-bold truncate">
                          {v.code}
                          {(v.size || v.color) &&
                            ` · ${[v.size, v.color].filter(Boolean).join(' / ')}`}
                        </div>
                      </div>
                      <span className="font-mono text-[11px] font-black text-emerald-600">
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
            <table className="w-full text-xs text-center min-w-[640px]">
              <thead className="bg-[#FF6900] text-white">
                <tr>
                  <th className="py-2.5 px-2 font-black text-start">{isAr ? 'الصنف' : 'Item'}</th>
                  <th className="py-2.5 px-2 font-black w-[120px]">{isAr ? 'الكمية' : 'Qty'}</th>
                  <th className="py-2.5 px-2 font-black">{isAr ? 'السعر' : 'Price'}</th>
                  <th className="py-2.5 px-2 font-black">{isAr ? 'الإجمالي' : 'Total'}</th>
                  <th className="py-2.5 px-2 font-black w-[40px]" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {lines.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-slate-400">
                      <div className="flex flex-col items-center gap-2">
                        <Package size={36} className="text-slate-300" />
                        <span className="font-bold">
                          {isAr ? 'أضف أصناف الفاتورة الضريبية' : 'Add tax invoice items'}
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  lines.map((ln) => (
                    <tr key={ln.key} className="hover:bg-orange-50/50">
                      <td className="py-2 px-2 text-start">
                        <div className="font-black text-slate-800">{ln.name}</div>
                        <div className="text-[10px] font-mono text-slate-500 font-bold">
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
                            className="w-11 h-7 text-center font-mono font-black outline-none border-0"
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
                      <td className="py-2 px-2 font-mono font-black text-emerald-600">
                        {lineTotal(ln.qty, ln.unitPrice, ln.discountPercent).toLocaleString()}
                      </td>
                      <td className="py-2 px-2">
                        <button
                          type="button"
                          onClick={() => setLines((prev) => prev.filter((x) => x.key !== ln.key))}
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
                {isAr ? 'طريقة الدفع' : 'Payment'}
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
                        'h-[38px] rounded-[8px] border text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer',
                        active
                          ? 'border-[#FF6900] bg-orange-50 text-[#FF6900]'
                          : 'border-gray-300 bg-white text-slate-600',
                      )}
                    >
                      <Icon size={13} />
                      {isAr ? opt.ar : opt.en}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-black text-slate-500 mb-1 block">
                  {isAr ? 'خصم' : 'Discount'}
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={discount}
                  onChange={(e) => {
                    setDiscount(e.target.value);
                    setStepHint(3);
                  }}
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
                />
              </div>
            </div>
          </div>

          <div className="rounded-[8px] border-2 border-[#FF6900]/35 bg-gradient-to-br from-orange-50 to-white p-4 space-y-1.5">
            <div className="flex justify-between text-[11px] font-bold text-slate-600">
              <span>{isAr ? 'القطع' : 'Pieces'}</span>
              <span className="font-mono">{itemsCount}</span>
            </div>
            <div className="flex justify-between text-[11px] font-bold text-slate-600">
              <span>{isAr ? 'قبل الضريبة' : 'Before VAT'}</span>
              <span className="font-mono">{money(taxable, isAr)}</span>
            </div>
            <div className="flex justify-between text-[11px] font-bold text-slate-600">
              <span>
                VAT {taxPct}%
              </span>
              <span className="font-mono text-sky-700">{money(taxAmt, isAr)}</span>
            </div>
            <div className="flex justify-between items-end pt-2 border-t border-orange-200/80">
              <span className="text-xs font-bold text-slate-500">{isAr ? 'الإجمالي شامل الضريبة' : 'Total incl. VAT'}</span>
              <span className="text-2xl font-black font-mono text-slate-900">
                {money(total, isAr)}
              </span>
            </div>
            <button
              type="button"
              disabled={busy || !lines.length}
              onClick={save}
              className="mt-2 w-full h-[44px] rounded-[8px] bg-[#FF6900] hover:bg-[#e65c00] text-white text-sm font-black shadow-md disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
            >
              <CheckCircle2 size={18} />
              {busy
                ? isAr
                  ? 'جاري الإصدار…'
                  : 'Issuing…'
                : isAr
                  ? 'إصدار الفاتورة الضريبية'
                  : 'Issue tax invoice'}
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

export function SalesTaxInvoicesTab({
  lang = 'ar',
  customers = [],
  products = [],
  setSalesInvoices,
}: {
  lang?: Lang;
  customers?: any[];
  products?: any[];
  setSalesInvoices?: (rows: any[] | ((prev: any[]) => any[])) => void;
}) {
  const isAr = lang === 'ar';
  const [rows, setRows] = useState<SalesInvoiceDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [creating, setCreating] = useState(false);
  const [viewRow, setViewRow] = useState<SalesInvoiceDto | null>(null);
  const [search, setSearch] = useState('');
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
    taxId: true,
    taxPercent: true,
    taxAmount: true,
    total: true,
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
      const data = await taxInvoicesApi.list();
      setRows(Array.isArray(data) ? data : []);
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setLoading(false);
    }
  }, []);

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

  const kpi = useMemo(() => {
    return rows.reduce(
      (acc, r) => ({
        count: acc.count + 1,
        tax: acc.tax + (Number(r.tax_amount) || 0),
        total: acc.total + (Number(r.total) || 0),
      }),
      { count: 0, tax: 0, total: 0 },
    );
  }, [rows]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    let list = [...rows];
    list = list.filter((r) => {
      const code = (r.code || '').toLowerCase();
      const cust = (r.customer_name || '').toLowerCase();
      const tax = (r.tax_registration_number || '').toLowerCase();
      if (q && !(code.includes(q) || cust.includes(q) || tax.includes(q))) return false;
      if (fCode && !code.includes(fCode.toLowerCase())) return false;
      if (fCustomer && !cust.includes(fCustomer.toLowerCase())) return false;
      return true;
    });
    if (sort) {
      list.sort((a, b) => {
        let av: any = a[sort.key as keyof SalesInvoiceDto];
        let bv: any = b[sort.key as keyof SalesInvoiceDto];
        if (['total', 'taxAmount', 'tax_amount', 'taxPercent', 'tax_percent'].includes(sort.key)) {
          const ak =
            sort.key === 'taxAmount' || sort.key === 'tax_amount'
              ? 'tax_amount'
              : sort.key === 'taxPercent' || sort.key === 'tax_percent'
                ? 'tax_percent'
                : 'total';
          av = Number(a[ak as keyof SalesInvoiceDto]) || 0;
          bv = Number(b[ak as keyof SalesInvoiceDto]) || 0;
          return sort.direction === 'asc' ? av - bv : bv - av;
        }
        if (sort.key === 'customer') {
          av = a.customer_name || '';
          bv = b.customer_name || '';
        }
        if (sort.key === 'taxId') {
          av = a.tax_registration_number || '';
          bv = b.tax_registration_number || '';
        }
        const cmp = String(av ?? '').localeCompare(String(bv ?? ''), undefined, { numeric: true });
        return sort.direction === 'asc' ? cmp : -cmp;
      });
    }
    return list;
  }, [rows, search, fCode, fCustomer, sort]);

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

  const printRow = (row: SalesInvoiceDto) => {
    const qrEl = document.getElementById(`tax-qr-${row.id}`)?.outerHTML || '';
    const linesHtml = (row.lines || [])
      .map(
        (ln) => `
      <tr>
        <td>${ln.product_code || ''}</td>
        <td>${ln.product_name || ''}</td>
        <td>${ln.quantity || ''}</td>
        <td>${ln.unit_price || ''}</td>
        <td>${ln.line_total || ''}</td>
      </tr>`,
      )
      .join('');
    const html = `<!doctype html><html dir="${isAr ? 'rtl' : 'ltr'}"><head>
      <title>${isAr ? 'فاتورة ضريبية' : 'Tax Invoice'} ${row.code}</title>
      <style>
        body{font-family:Cairo,Arial,sans-serif;margin:24px;color:#111}
        .head{display:flex;justify-content:space-between;gap:16px;border-bottom:2px solid #FF6900;padding-bottom:12px}
        .badge{background:#FF6900;color:#fff;border-radius:8px;padding:6px 12px;font-weight:800;display:inline-block}
        .grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:16px 0}
        .box{border:1px solid #e5e7eb;border-radius:8px;padding:12px}
        table{width:100%;border-collapse:collapse;margin-top:12px}
        th,td{border:1px solid #e5e7eb;padding:8px;text-align:${isAr ? 'right' : 'left'}}
        th{background:#fff7ed}
        .totals{width:320px;margin-${isAr ? 'right' : 'left'}:auto;margin-top:16px}
        .totals div{display:flex;justify-content:space-between;border-bottom:1px solid #eee;padding:6px 0}
        .final{font-size:20px;font-weight:900}
      </style></head><body>
      <div class="head">
        <div>
          <span class="badge">${isAr ? 'فاتورة ضريبية رسمية' : 'Official Tax Invoice'}</span>
          <h2>${row.company_name || (isAr ? 'بيانات الشركة' : 'Company')}</h2>
          <p>${isAr ? 'الرقم الضريبي' : 'Tax ID'}: <b>${row.tax_registration_number || '—'}</b></p>
          <p>${row.branch_name || ''} ${row.branch_address ? '· ' + row.branch_address : ''}</p>
        </div>
        <div>${qrEl}<p style="text-align:center;font-family:monospace">${row.code}</p></div>
      </div>
      <div class="grid">
        <div class="box"><b>${isAr ? 'الفاتورة' : 'Invoice'}</b>
          <p>${isAr ? 'التاريخ' : 'Date'}: ${(row.created_at || '').slice(0, 19).replace('T', ' ')}</p>
          <p>${isAr ? 'الدفع' : 'Payment'}: ${payLabel(row.payment_method, isAr)}</p>
        </div>
        <div class="box"><b>${isAr ? 'العميل' : 'Customer'}</b>
          <p>${row.customer_name || (isAr ? 'عميل نقدي' : 'Walk-in')}</p>
          <p>${isAr ? 'ضريبي العميل' : 'Customer tax'}: ${row.customer_tax_registration_number || '—'}</p>
        </div>
      </div>
      <table><thead><tr>
        <th>${isAr ? 'الكود' : 'Code'}</th><th>${isAr ? 'الصنف' : 'Item'}</th>
        <th>${isAr ? 'الكمية' : 'Qty'}</th><th>${isAr ? 'السعر' : 'Price'}</th><th>${isAr ? 'الإجمالي' : 'Total'}</th>
      </tr></thead><tbody>${linesHtml}</tbody></table>
      <div class="totals">
        <div><span>${isAr ? 'قبل الضريبة' : 'Subtotal'}</span><b>${row.subtotal}</b></div>
        <div><span>${isAr ? 'الخصم' : 'Discount'}</span><b>${row.discount_amount}</b></div>
        <div><span>VAT ${row.tax_percent}%</span><b>${row.tax_amount}</b></div>
        <div class="final"><span>${isAr ? 'الإجمالي' : 'Total'}</span><b>${row.total}</b></div>
      </div>
      </body></html>`;
    const w = window.open('', '_blank', 'width=900,height=900');
    if (!w) return;
    w.document.write(html);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 250);
  };

  if (creating) {
    return (
      <TaxInvoiceCreator
        lang={lang}
        customers={customers}
        products={products}
        onClose={() => setCreating(false)}
        onSaved={(row) => {
          setRows((prev) => [row, ...prev.filter((r) => r.id !== row.id)]);
          setCreating(false);
          setViewRow(row);
          if (setSalesInvoices) {
            const canvas = salesDtoToCanvas(row);
            setSalesInvoices((prev) => {
              const base = Array.isArray(prev) ? prev : [];
              return [canvas, ...base.filter((x) => (x.id || x.apiId) !== canvas.id)];
            });
          }
          showToast(isAr ? `تم إصدار ${row.code}` : `Issued ${row.code}`);
        }}
      />
    );
  }

  return (
    <div className={cn('space-y-4', isAr ? 'rtl font-[Cairo]' : 'ltr')}>
      <div className="bg-white shadow-sm border border-gray-300 rounded-[8px] h-[76px] pt-[9px] pb-[9px] px-[10px] mb-[14px] -mx-[8px]">
        <div className="flex items-center justify-between h-full gap-4">
          <div className="space-y-0.5 overflow-hidden">
            <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate">
              <BadgePercent className="w-5 h-5 text-[#FF6900] shrink-0" />
              <span className="truncate">{isAr ? 'الفواتير الضريبية' : 'Tax invoices'}</span>
            </h2>
            <p className="text-[10px] sm:text-xs text-slate-500 truncate">
              {isAr
                ? 'فواتير رسمية بـ VAT وQR جاهز للفاتورة الإلكترونية (ETA)'
                : 'Official VAT invoices with ETA-ready QR payload'}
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
                {isAr ? 'فاتورة ضريبية جديدة' : 'New tax invoice'}
              </span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 -mx-[8px]">
        <div className="rounded-[8px] border border-gray-200 bg-white p-3 shadow-sm">
          <p className="text-[10px] font-bold text-slate-500">{isAr ? 'عدد الفواتير' : 'Invoices'}</p>
          <p className="text-2xl font-black font-mono text-slate-900 mt-1">{kpi.count}</p>
        </div>
        <div className="rounded-[8px] border border-sky-100 bg-sky-50/60 p-3 shadow-sm">
          <p className="text-[10px] font-bold text-sky-700">{isAr ? 'إجمالي VAT' : 'Total VAT'}</p>
          <p className="text-2xl font-black font-mono text-sky-800 mt-1">{money(kpi.tax, isAr)}</p>
        </div>
        <div className="rounded-[8px] border border-orange-100 bg-orange-50/50 p-3 shadow-sm">
          <p className="text-[10px] font-bold text-[#FF6900]">{isAr ? 'إجمالي الفواتير' : 'Grand total'}</p>
          <p className="text-2xl font-black font-mono text-slate-900 mt-1">{money(kpi.total, isAr)}</p>
        </div>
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
              title={isAr ? 'الفواتير الضريبية' : 'Tax invoices'}
              data={filtered.map((r, i) => ({
                '#': i + 1,
                [isAr ? 'الكود' : 'Code']: r.code,
                [isAr ? 'العميل' : 'Customer']: r.customer_name || '—',
                [isAr ? 'الرقم الضريبي' : 'Tax ID']: r.tax_registration_number || '—',
                'VAT %': r.tax_percent,
                VAT: Number(r.tax_amount) || 0,
                [isAr ? 'الإجمالي' : 'Total']: Number(r.total) || 0,
                [isAr ? 'التاريخ' : 'Date']: (r.created_at || '').slice(0, 10),
              }))}
              className="w-[32px] h-[32px] shrink-0"
              buttonClassName="rounded-[6px] shadow-none bg-white text-orange-500 border border-gray-300 hover:border-orange-400 hover:bg-orange-50"
            />
            <button
              type="button"
              onClick={() => setViewMode((v) => (v === 'table' ? 'cards' : 'table'))}
              className="h-[32px] px-2 flex items-center justify-center gap-1 bg-white border border-gray-300 rounded-[6px] hover:border-orange-400 text-slate-700 cursor-pointer font-bold text-[11px]"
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
                placeholder={isAr ? 'بحث في الفواتير الضريبية…' : 'Search tax invoices…'}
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
          <div className="overflow-x-auto min-h-[360px] hidden sm:block">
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
                  {visible.taxId && (
                    <th
                      className="px-4 py-3 font-bold border-e border-orange-400/50 cursor-pointer hover:bg-orange-600"
                      onClick={() => toggleSort('taxId')}
                    >
                      <div className="flex items-center justify-between">
                        <span>{isAr ? 'الرقم الضريبي' : 'Tax ID'}</span>
                        <SortIcon k="taxId" />
                      </div>
                    </th>
                  )}
                  {visible.taxPercent && (
                    <th
                      className="px-4 py-3 font-bold border-e border-orange-400/50 cursor-pointer hover:bg-orange-600"
                      onClick={() => toggleSort('tax_percent')}
                    >
                      <div className="flex items-center justify-between">
                        <span>VAT %</span>
                        <SortIcon k="tax_percent" />
                      </div>
                    </th>
                  )}
                  {visible.taxAmount && (
                    <th
                      className="px-4 py-3 font-bold border-e border-orange-400/50 cursor-pointer hover:bg-orange-600"
                      onClick={() => toggleSort('tax_amount')}
                    >
                      <div className="flex items-center justify-between">
                        <span>VAT</span>
                        <SortIcon k="tax_amount" />
                      </div>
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
                    {visible.taxId && <td className="border-e border-gray-200" />}
                    {visible.taxPercent && <td className="border-e border-gray-200" />}
                    {visible.taxAmount && <td className="border-e border-gray-200" />}
                    {visible.total && <td className="border-e border-gray-200" />}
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
                        <BadgePercent size={36} className="text-slate-300" />
                        <span className="font-bold">
                          {isAr ? 'لا توجد فواتير ضريبية بعد' : 'No tax invoices yet'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setCreating(true)}
                          className="mt-1 h-9 px-4 rounded-lg bg-[#FF6900] text-white text-xs font-black cursor-pointer"
                        >
                          {isAr ? 'إصدار أول فاتورة' : 'Issue first invoice'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  pageRows.map((row) => {
                    const open = menuId === row.id;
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
                                'absolute z-50 top-8 bg-white border border-gray-200 rounded-[8px] shadow-xl py-1 w-36 text-xs font-bold',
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
                              <button
                                type="button"
                                onClick={() => {
                                  setViewRow(row);
                                  setMenuId(null);
                                  setTimeout(() => printRow(row), 200);
                                }}
                                className="w-full px-3 py-1.5 text-start hover:bg-slate-100 flex items-center gap-2 cursor-pointer text-[#FF6900]"
                              >
                                <Printer size={13} />
                                {isAr ? 'طباعة' : 'Print'}
                              </button>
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
                            {row.customer_name || (isAr ? 'عميل نقدي' : 'Walk-in')}
                          </td>
                        )}
                        {visible.taxId && (
                          <td className="px-4 border-e border-gray-200 font-mono text-xs font-bold text-slate-600">
                            {row.tax_registration_number || '—'}
                          </td>
                        )}
                        {visible.taxPercent && (
                          <td className="px-4 border-e border-gray-200 font-mono text-center font-bold">
                            {row.tax_percent || '0'}%
                          </td>
                        )}
                        {visible.taxAmount && (
                          <td className="px-4 border-e border-gray-200 font-mono font-black text-sky-700 text-center">
                            {money(Number(row.tax_amount) || 0, isAr)}
                          </td>
                        )}
                        {visible.total && (
                          <td className="px-4 border-e border-gray-200 font-mono font-black text-emerald-600 text-center">
                            {money(Number(row.total) || 0, isAr)}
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
              {isAr ? 'لا توجد فواتير' : 'No invoices'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 p-3">
              {pageRows.map((row) => (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => setViewRow(row)}
                  className="rounded-[12px] border border-gray-200 bg-white p-3.5 text-start hover:border-[#FF6900] hover:bg-orange-50/40 transition-all cursor-pointer shadow-xs"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                    <span className="font-mono font-black text-xs text-slate-800">{row.code}</span>
                    <span className="text-[10px] font-black text-sky-700 bg-sky-50 px-2 py-0.5 rounded">
                      VAT {row.tax_percent || 0}%
                    </span>
                  </div>
                  <div className="py-2 space-y-1 text-[11px]">
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400 font-bold">{isAr ? 'العميل' : 'Customer'}</span>
                      <span className="font-bold truncate">{row.customer_name || '—'}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400 font-bold">VAT</span>
                      <span className="font-mono font-black text-sky-700">
                        {money(Number(row.tax_amount) || 0, isAr)}
                      </span>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-gray-100 flex justify-between items-center">
                    <span className="text-[10px] font-mono text-slate-400">
                      {(row.created_at || '').slice(0, 10)}
                    </span>
                    <span className="font-mono font-black text-emerald-600 text-sm">
                      {money(Number(row.total) || 0, isAr)}
                    </span>
                  </div>
                </button>
              ))}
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
          { key: 'taxId', labelAr: 'الرقم الضريبي', labelEn: 'Tax ID' },
          { key: 'taxPercent', labelAr: 'VAT %', labelEn: 'VAT %' },
          { key: 'taxAmount', labelAr: 'قيمة VAT', labelEn: 'VAT amount' },
          { key: 'total', labelAr: 'الإجمالي', labelEn: 'Total' },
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
              className="bg-white rounded-[8px] w-full max-w-3xl border border-gray-300 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="px-4 flex items-center justify-between bg-[#FF6900] text-white h-[56px] shrink-0 rounded-t-[8px]">
                <div className="flex items-center gap-2">
                  <FileText size={18} />
                  <h3 className="font-black text-[15px]">
                    {isAr ? 'فاتورة ضريبية' : 'Tax invoice'} — {viewRow.code}
                  </h3>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => printRow(viewRow)}
                    className="w-7 h-7 rounded-[6px] bg-white/20 hover:bg-white/30 flex items-center justify-center cursor-pointer"
                    title={isAr ? 'طباعة' : 'Print'}
                  >
                    <Printer size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setExportTitle(`${isAr ? 'فاتورة ضريبية' : 'Tax'} ${viewRow.code}`);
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
                    className="h-7 px-2 rounded-[6px] bg-white/20 hover:bg-white/30 text-[10px] font-black cursor-pointer"
                  >
                    {isAr ? 'تصدير' : 'Export'}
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
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-100 pb-4">
                  <div>
                    <div className="inline-flex items-center gap-2 rounded-full border border-slate-800 px-3 py-1 text-[11px] font-black">
                      <BadgePercent size={14} />
                      {isAr ? 'فاتورة ضريبية رسمية' : 'Official tax invoice'}
                    </div>
                    <h4 className="mt-2 text-lg font-black text-slate-900">
                      {viewRow.company_name || (isAr ? 'بيانات الشركة' : 'Company')}
                    </h4>
                    <p className="text-[11px] text-slate-600 mt-1 flex items-center gap-1">
                      <Building2 size={12} />
                      {isAr ? 'الرقم الضريبي:' : 'Tax ID:'}{' '}
                      <b className="font-mono">{viewRow.tax_registration_number || '—'}</b>
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {viewRow.branch_name || '—'}
                      {viewRow.branch_address ? ` · ${viewRow.branch_address}` : ''}
                    </p>
                  </div>
                  <div className="text-center">
                    <div className="inline-block p-2 bg-white border border-gray-200 rounded-[8px]">
                      <QRCodeSVG id={`tax-qr-${viewRow.id}`} value={taxPayload(viewRow)} size={112} />
                    </div>
                    <p className="mt-1 font-mono text-[10px] text-slate-500 flex items-center justify-center gap-1">
                      <QrCode size={11} />
                      ETA-ready
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-xl border border-gray-200">
                  <div>
                    <span className="text-[10px] text-slate-500 block">{isAr ? 'العميل' : 'Customer'}</span>
                    <span>{viewRow.customer_name || '—'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">
                      {isAr ? 'ضريبي العميل' : 'Customer tax'}
                    </span>
                    <span className="font-mono">
                      {viewRow.customer_tax_registration_number || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">{isAr ? 'الدفع' : 'Payment'}</span>
                    <span>{payLabel(viewRow.payment_method, isAr)}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">{isAr ? 'التاريخ' : 'Date'}</span>
                    <span className="font-mono">
                      {(viewRow.created_at || '').slice(0, 19).replace('T', ' ')}
                    </span>
                  </div>
                </div>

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

                <div className="flex flex-wrap justify-between gap-3 items-end">
                  <div className="rounded-xl bg-sky-50 border border-sky-100 p-3 text-[11px] text-sky-900 max-w-md">
                    <div className="font-black flex items-center gap-1 mb-1">
                      <QrCode size={13} />
                      ETA QR payload
                    </div>
                    {isAr
                      ? 'بيانات البائع والمشتري وVAT والإجمالي محفوظة داخل الـ QR لربط الفاتورة الإلكترونية لاحقاً.'
                      : 'Seller, buyer, VAT and totals are embedded in the QR for future e-invoice (ETA) integration.'}
                  </div>
                  <div className="w-full max-w-xs rounded-xl border border-gray-200 p-3 space-y-1 text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-slate-500">{isAr ? 'قبل الضريبة' : 'Subtotal'}</span>
                      <b className="font-mono">{money(Number(viewRow.subtotal) || 0, isAr)}</b>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">{isAr ? 'الخصم' : 'Discount'}</span>
                      <b className="font-mono">
                        {money(Number(viewRow.discount_amount) || 0, isAr)}
                      </b>
                    </div>
                    <div className="flex justify-between text-sky-700">
                      <span>VAT {viewRow.tax_percent}%</span>
                      <b className="font-mono">{money(Number(viewRow.tax_amount) || 0, isAr)}</b>
                    </div>
                    <div className="flex justify-between border-t pt-2 text-sm">
                      <span className="font-black">{isAr ? 'الإجمالي' : 'Total'}</span>
                      <b className="font-mono font-black text-emerald-600">
                        {money(Number(viewRow.total) || 0, isAr)}
                      </b>
                    </div>
                  </div>
                </div>
              </div>
              <div className="px-4 bg-[#f3f4f6] border-t border-slate-200 flex justify-between items-center h-[52px] rounded-b-[8px]">
                <button
                  type="button"
                  onClick={() => printRow(viewRow)}
                  className="h-[32px] px-3 rounded-[8px] bg-[#FF6900] text-white text-xs font-black cursor-pointer hover:bg-[#e65c00] flex items-center gap-1.5"
                >
                  <Printer size={14} />
                  {isAr ? 'طباعة الفاتورة الضريبية' : 'Print tax invoice'}
                </button>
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
