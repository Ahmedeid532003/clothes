/* eslint-disable @typescript-eslint/no-explicit-any */
// @ts-nocheck
/**
 * فواتير مردود المبيعات — تدفق ذكي: ابحث عن الفاتورة → اختَر الأصناف → استرداد
 * Visual language matches Kipu sales invoices (orange #FF6900, Cairo, rounded-[8px]).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Undo2,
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
  Banknote,
  Wallet,
  Landmark,
  User,
  Package,
  Minus,
  RefreshCw,
  AlertTriangle,
  Printer,
  Download,
  Pencil,
  Trash2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '../lib/utils';
import {
  salesInvoicesApi,
  salesReturnsApi,
  type SaleReturnDto,
  type SalesInvoiceDto,
} from '@/lib/api/sales';
import { ColumnCustomizerModal, ExportDataButton } from './salesStudioShared';
import { ExportShareModal } from './ExportShareModal';

type Lang = 'ar' | 'en';
type RefundMethod = 'cash' | 'customer_account' | 'bank' | 'wallet';

type ReturnLineDraft = {
  saleLineId: string;
  productCode: string;
  productName: string;
  sizeName: string;
  colorName: string;
  soldQty: number;
  alreadyReturned: number;
  remaining: number;
  unitPrice: number;
  qty: number;
};

const REFUND_OPTIONS: { id: RefundMethod; ar: string; en: string; icon: typeof Banknote }[] = [
  { id: 'cash', ar: 'نقدي', en: 'Cash', icon: Banknote },
  { id: 'customer_account', ar: 'حساب العميل', en: 'Customer account', icon: User },
  { id: 'bank', ar: 'بنك', en: 'Bank', icon: Landmark },
  { id: 'wallet', ar: 'محفظة', en: 'Wallet', icon: Wallet },
];

function money(n: number, isAr: boolean) {
  return `${(Number(n) || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })} ${isAr ? 'ج.م' : 'EGP'}`;
}

function refundLabel(method: string, isAr: boolean) {
  const hit = REFUND_OPTIONS.find((o) => o.id === method);
  if (hit) return isAr ? hit.ar : hit.en;
  return method || '—';
}

function statusLabel(status: string, isAr: boolean) {
  const map: Record<string, { ar: string; en: string }> = {
    posted: { ar: 'مرحّل', en: 'Posted' },
    draft: { ar: 'مسودة', en: 'Draft' },
    cancelled: { ar: 'ملغى', en: 'Cancelled' },
  };
  const hit = map[String(status || '').toLowerCase()];
  return hit ? (isAr ? hit.ar : hit.en) : status || '—';
}

function buildReturnedMap(returns: SaleReturnDto[], saleId: string, excludeReturnId?: string) {
  const map: Record<string, number> = {};
  for (const ret of returns) {
    if (excludeReturnId && String(ret.id) === String(excludeReturnId)) continue;
    if (String(ret.sale) !== String(saleId)) continue;
    if (String(ret.status || '').toLowerCase() === 'cancelled') continue;
    for (const ln of ret.lines || []) {
      const key = String(ln.sale_line || '');
      if (!key) continue;
      map[key] = (map[key] || 0) + (Number(ln.quantity) || 0);
    }
  }
  return map;
}

function invoiceToDraftLines(
  invoice: SalesInvoiceDto,
  returns: SaleReturnDto[],
  excludeReturnId?: string,
): ReturnLineDraft[] {
  const returned = buildReturnedMap(returns, invoice.id, excludeReturnId);
  return (invoice.lines || []).map((ln) => {
    const sold = Number(ln.quantity) || 0;
    const already = returned[ln.id] || 0;
    const remaining = Math.max(0, sold - already);
    return {
      saleLineId: ln.id,
      productCode: ln.product_code || '',
      productName: ln.product_name || '',
      sizeName: ln.size_name || '',
      colorName: ln.color_name || '',
      soldQty: sold,
      alreadyReturned: already,
      remaining,
      unitPrice: Number(ln.unit_price) || 0,
      qty: 0,
    };
  });
}

function SalesReturnCreator({
  lang,
  invoices,
  returns,
  editing,
  onClose,
  onSaved,
}: {
  lang: Lang;
  invoices: SalesInvoiceDto[];
  returns: SaleReturnDto[];
  editing?: SaleReturnDto | null;
  onClose: () => void;
  onSaved: (row: SaleReturnDto) => void;
}) {
  const isAr = lang === 'ar';
  const searchRef = useRef<HTMLInputElement>(null);
  const scanRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState('');
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [loadingInvoice, setLoadingInvoice] = useState(false);
  const [invoice, setInvoice] = useState<SalesInvoiceDto | null>(null);
  const [lines, setLines] = useState<ReturnLineDraft[]>([]);
  const [refundMethod, setRefundMethod] = useState<RefundMethod>('cash');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [downPaymentRefund, setDownPaymentRefund] = useState('');
  const [scanCode, setScanCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [stepHint, setStepHint] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => searchRef.current?.focus(), 120);
    return () => clearTimeout(t);
  }, []);

  const recentInvoices = useMemo(
    () =>
      [...invoices]
        .filter((inv) => String(inv.status || '').toLowerCase() === 'completed' || !inv.status)
        .slice(0, 8),
    [invoices],
  );

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || q.length < 1) return recentInvoices.slice(0, 6);
    return invoices
      .filter((inv) => {
        const code = (inv.code || '').toLowerCase();
        const cust = (inv.customer_name || '').toLowerCase();
        return code.includes(q) || cust.includes(q) || inv.id === query.trim();
      })
      .slice(0, 8);
  }, [query, invoices, recentInvoices]);

  const selectedTotal = useMemo(
    () => lines.reduce((sum, ln) => sum + ln.qty * ln.unitPrice, 0),
    [lines],
  );
  const selectedQty = useMemo(() => lines.reduce((sum, ln) => sum + ln.qty, 0), [lines]);
  const returnableCount = useMemo(() => lines.filter((ln) => ln.remaining > 0).length, [lines]);

  const applyInvoice = useCallback(
    (inv: SalesInvoiceDto) => {
      const draft = invoiceToDraftLines(inv, returns, editing?.id);
      setInvoice(inv);
      setLines(draft);
      setError('');
      setStepHint(2);
      setSuggestionsOpen(false);
      setQuery(inv.code || '');
      setTimeout(() => scanRef.current?.focus(), 180);
    },
    [returns, editing?.id],
  );

  useEffect(() => {
    if (!editing) return;
    let cancelled = false;
    (async () => {
      setLoadingInvoice(true);
      setError('');
      try {
        const inv = await salesInvoicesApi.get(String(editing.sale));
        if (cancelled) return;
        const draft = invoiceToDraftLines(inv, returns, editing.id);
        const qtyByLine: Record<string, number> = {};
        for (const ln of editing.lines || []) {
          const key = String(ln.sale_line || '');
          if (key) qtyByLine[key] = Number(ln.quantity) || 0;
        }
        setInvoice(inv);
        setLines(
          draft.map((ln) => ({
            ...ln,
            qty: Math.max(0, Math.min(ln.remaining, qtyByLine[ln.saleLineId] || 0)),
          })),
        );
        setRefundMethod((editing.refund_method as RefundMethod) || 'cash');
        setReason(editing.reason || '');
        setNotes(editing.notes || '');
        setDownPaymentRefund(
          Number(editing.down_payment_refund || 0) > 0 ? String(editing.down_payment_refund) : '',
        );
        setQuery(inv.code || editing.sale_code || '');
        setStepHint(3);
        setSuggestionsOpen(false);
      } catch (e: any) {
        if (!cancelled) setError(e?.message || String(e));
      } finally {
        if (!cancelled) setLoadingInvoice(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [editing, returns]);

  const loadByQuery = async (raw?: string) => {
    const q = (raw ?? query).trim();
    if (!q) {
      setError(isAr ? 'اكتب رقم فاتورة البيع أو اسم العميل' : 'Enter sales invoice code or customer');
      return;
    }
    setLoadingInvoice(true);
    setError('');
    try {
      let inv = await salesInvoicesApi.findByCode(q);
      if (!inv) {
        const local = invoices.find(
          (r) =>
            r.id === q ||
            (r.code || '').toLowerCase() === q.toLowerCase() ||
            (r.customer_name || '').toLowerCase().includes(q.toLowerCase()),
        );
        if (local) inv = await salesInvoicesApi.get(local.id).catch(() => local);
      }
      if (!inv) {
        setError(isAr ? 'لم يتم العثور على فاتورة بهذا الرقم' : 'Invoice not found');
        setInvoice(null);
        setLines([]);
        return;
      }
      if (String(inv.status || '').toLowerCase() === 'cancelled') {
        setError(isAr ? 'لا يمكن عمل مردود لفاتورة ملغاة' : 'Cannot return a cancelled invoice');
        return;
      }
      applyInvoice(inv);
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setLoadingInvoice(false);
    }
  };

  const setLineQty = (saleLineId: string, qty: number) => {
    setLines((prev) =>
      prev.map((ln) =>
        ln.saleLineId === saleLineId
          ? { ...ln, qty: Math.max(0, Math.min(ln.remaining, Math.floor(qty) || 0)) }
          : ln,
      ),
    );
    setStepHint(3);
  };

  const returnAll = () => {
    setLines((prev) => prev.map((ln) => ({ ...ln, qty: ln.remaining })));
    setStepHint(3);
  };

  const clearQtys = () => setLines((prev) => prev.map((ln) => ({ ...ln, qty: 0 })));

  const handleScan = () => {
    const code = scanCode.trim().toLowerCase();
    if (!code || !invoice) return;
    setLines((prev) => {
      const idx = prev.findIndex(
        (ln) =>
          ln.productCode.toLowerCase() === code ||
          ln.productCode.toLowerCase().includes(code) ||
          ln.productName.toLowerCase().includes(code),
      );
      if (idx < 0) {
        setError(isAr ? 'الباركود غير موجود في هذه الفاتورة' : 'Barcode not on this invoice');
        return prev;
      }
      const next = [...prev];
      const ln = next[idx];
      if (ln.remaining <= 0) {
        setError(isAr ? 'تم إرجاع هذا الصنف بالكامل مسبقاً' : 'Item already fully returned');
        return prev;
      }
      if (ln.qty >= ln.remaining) {
        setError(isAr ? 'وصلت للحد الأقصى لهذا الصنف' : 'Max return qty reached for this item');
        return prev;
      }
      next[idx] = { ...ln, qty: ln.qty + 1 };
      setError('');
      setStepHint(3);
      return next;
    });
    setScanCode('');
    scanRef.current?.focus();
  };

  const save = async () => {
    if (!invoice) {
      setError(isAr ? 'اختر فاتورة البيع أولاً' : 'Select a sales invoice first');
      return;
    }
    const payloadLines = lines
      .filter((ln) => ln.qty > 0)
      .map((ln) => ({ sale_line: ln.saleLineId, quantity: String(ln.qty) }));
    if (!payloadLines.length) {
      setError(isAr ? 'حدد كمية مردود لصنف واحد على الأقل' : 'Set return qty on at least one item');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const payload = {
        sale: invoice.id,
        refund_method: refundMethod,
        reason: reason.trim(),
        notes: notes.trim(),
        down_payment_refund: downPaymentRefund || undefined,
        lines: payloadLines,
      };
      const created = editing
        ? await salesReturnsApi.update(editing.id, payload)
        : await salesReturnsApi.create(payload);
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
            <Undo2 className="w-5 h-5 text-[#FF6900] shrink-0" />
            <span className="truncate">
              {editing
                ? isAr
                  ? `تعديل مردود ${editing.code}`
                  : `Edit return ${editing.code}`
                : isAr
                  ? 'مردود مبيعات جديد'
                  : 'New sales return'}
            </span>
          </h2>
          <p className="text-[10px] sm:text-xs text-slate-500 truncate">
            {isAr
              ? 'ابحث عن فاتورة البيع → حدّد الأصناف → اختر طريقة الاسترداد'
              : 'Find invoice → pick items → choose refund method'}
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
          { n: 1, ar: 'الفاتورة', en: 'Invoice' },
          { n: 2, ar: 'الأصناف', en: 'Items' },
          { n: 3, ar: 'الاسترداد', en: 'Refund' },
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
        <div className="relative">
          <label className="text-[11px] font-black text-slate-500 mb-1.5 block">
            {isAr ? 'رقم فاتورة البيع / العميل' : 'Sales invoice code / customer'}
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search
                size={15}
                className="absolute left-3 rtl:right-3 rtl:left-auto top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                ref={searchRef}
                value={query}
                onChange={(e) => {
                  if (editing) return;
                  setQuery(e.target.value);
                  setSuggestionsOpen(true);
                }}
                readOnly={Boolean(editing)}
                onFocus={() => {
                  if (!editing) setSuggestionsOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    loadByQuery();
                  }
                }}
                placeholder={isAr ? 'الصق رقم الفاتورة أو ابحث بالعميل…' : 'Paste invoice no. or search customer…'}
                className="w-full h-[44px] text-sm pl-9 pr-9 rtl:pr-9 rtl:pl-9 bg-slate-50 border border-gray-300 rounded-[8px] outline-none focus:border-[#FF6900] focus:bg-white font-bold text-slate-800"
              />
              {query && !editing && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setInvoice(null);
                    setLines([]);
                    setSuggestionsOpen(false);
                    searchRef.current?.focus();
                  }}
                  className="absolute right-2.5 rtl:left-2.5 rtl:right-auto top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <XIcon size={14} />
                </button>
              )}
              <AnimatePresence>
                {suggestionsOpen && suggestions.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="absolute z-40 left-0 right-0 top-[48px] bg-white border border-gray-200 rounded-[8px] shadow-xl overflow-hidden max-h-[260px] overflow-y-auto"
                  >
                    {suggestions.map((inv) => (
                      <button
                        key={inv.id}
                        type="button"
                        onClick={() => applyInvoice(inv)}
                        className="w-full px-3 py-2.5 text-start hover:bg-orange-50 border-b border-gray-100 last:border-0 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-black text-slate-800 text-xs">{inv.code}</span>
                          <span className="font-mono text-[11px] font-bold text-emerald-600">
                            {money(Number(inv.total) || 0, isAr)}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 font-bold truncate mt-0.5">
                          {inv.customer_name || (isAr ? 'عميل نقدي' : 'Walk-in')} ·{' '}
                          {(inv.created_at || '').slice(0, 10)}
                        </div>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <button
              type="button"
              disabled={loadingInvoice}
              onClick={() => loadByQuery()}
              className="h-[44px] px-4 rounded-[8px] bg-[#FF6900] hover:bg-[#e65c00] text-white text-xs font-black shadow-sm disabled:opacity-60 cursor-pointer shrink-0"
            >
              {loadingInvoice ? (isAr ? 'جاري…' : '…') : isAr ? 'تحميل' : 'Load'}
            </button>
          </div>
          {!invoice && recentInvoices.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              <span className="text-[10px] font-bold text-slate-400 self-center">
                {isAr ? 'أحدث فواتير:' : 'Recent:'}
              </span>
              {recentInvoices.slice(0, 5).map((inv) => (
                <button
                  key={inv.id}
                  type="button"
                  onClick={() => applyInvoice(inv)}
                  className="h-7 px-2.5 rounded-md border border-gray-300 bg-white text-[10px] font-black text-slate-700 hover:border-[#FF6900] hover:text-[#FF6900] cursor-pointer font-mono"
                >
                  {inv.code}
                </button>
              ))}
            </div>
          )}
        </div>

        {invoice && (
          <>
            <div className="rounded-[8px] border border-orange-200 bg-orange-50/60 p-3 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div>
                <span className="text-[10px] text-slate-500 font-bold block">{isAr ? 'الفاتورة' : 'Invoice'}</span>
                <span className="font-mono font-black text-slate-900">{invoice.code}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 font-bold block">{isAr ? 'العميل' : 'Customer'}</span>
                <span className="font-black text-slate-800 truncate block">
                  {invoice.customer_name || (isAr ? 'عميل نقدي' : 'Walk-in')}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 font-bold block">{isAr ? 'الفرع' : 'Branch'}</span>
                <span className="font-bold text-slate-800">{invoice.branch_name || '—'}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 font-bold block">{isAr ? 'إجمالي البيع' : 'Sale total'}</span>
                <span className="font-mono font-black text-[#FF6900]">
                  {money(Number(invoice.total) || 0, isAr)}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center justify-between">
              <div className="relative flex-1 max-w-md">
                <ScanLine
                  size={14}
                  className="absolute left-3 rtl:right-3 rtl:left-auto top-1/2 -translate-y-1/2 text-[#FF6900]"
                />
                <input
                  ref={scanRef}
                  value={scanCode}
                  onChange={(e) => setScanCode(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleScan();
                    }
                  }}
                  placeholder={
                    isAr
                      ? 'امسح باركود الصنف لإضافة كمية مردود…'
                      : 'Scan item barcode to add return qty…'
                  }
                  className="w-full h-[38px] text-xs pl-9 pr-3 rtl:pr-9 rtl:pl-3 border border-dashed border-orange-300 bg-orange-50/40 rounded-[8px] outline-none focus:border-[#FF6900] font-bold"
                />
              </div>
              <div className="flex gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={returnAll}
                  disabled={!returnableCount}
                  className="h-[38px] px-3 rounded-[8px] border border-[#FF6900] text-[#FF6900] bg-white text-[11px] font-black hover:bg-orange-50 disabled:opacity-40 cursor-pointer"
                >
                  {isAr ? 'إرجاع المتاح كله' : 'Return all remaining'}
                </button>
                <button
                  type="button"
                  onClick={clearQtys}
                  className="h-[38px] px-3 rounded-[8px] border border-gray-300 text-slate-600 bg-white text-[11px] font-bold hover:bg-slate-50 cursor-pointer"
                >
                  {isAr ? 'تصفير' : 'Clear'}
                </button>
              </div>
            </div>

            <div className="rounded-[8px] border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-center min-w-[640px]">
                  <thead className="bg-[#FF6900] text-white">
                    <tr>
                      <th className="py-2.5 px-2 font-black">{isAr ? 'الصنف' : 'Item'}</th>
                      <th className="py-2.5 px-2 font-black">{isAr ? 'مباع' : 'Sold'}</th>
                      <th className="py-2.5 px-2 font-black">{isAr ? 'مرتجع سابقاً' : 'Returned'}</th>
                      <th className="py-2.5 px-2 font-black">{isAr ? 'متاح' : 'Left'}</th>
                      <th className="py-2.5 px-2 font-black">{isAr ? 'السعر' : 'Price'}</th>
                      <th className="py-2.5 px-2 font-black w-[160px]">{isAr ? 'كمية المردود' : 'Return qty'}</th>
                      <th className="py-2.5 px-2 font-black">{isAr ? 'القيمة' : 'Value'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 bg-white">
                    {lines.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-slate-400 font-bold">
                          {isAr ? 'لا توجد بنود' : 'No lines'}
                        </td>
                      </tr>
                    ) : (
                      lines.map((ln) => {
                        const locked = ln.remaining <= 0;
                        return (
                          <tr
                            key={ln.saleLineId}
                            className={cn(
                              'transition-colors',
                              locked ? 'bg-slate-50 opacity-60' : ln.qty > 0 ? 'bg-orange-50/70' : 'hover:bg-slate-50',
                            )}
                          >
                            <td className="py-2.5 px-2 text-start">
                              <div className="font-black text-slate-800">{ln.productName}</div>
                              <div className="text-[10px] text-slate-500 font-mono font-bold">
                                {ln.productCode}
                                {(ln.sizeName || ln.colorName) &&
                                  ` · ${[ln.sizeName, ln.colorName].filter(Boolean).join(' / ')}`}
                              </div>
                            </td>
                            <td className="py-2.5 px-2 font-mono font-bold">{ln.soldQty}</td>
                            <td className="py-2.5 px-2 font-mono font-bold text-rose-500">
                              {ln.alreadyReturned || 0}
                            </td>
                            <td className="py-2.5 px-2 font-mono font-black text-slate-800">
                              {ln.remaining}
                            </td>
                            <td className="py-2.5 px-2 font-mono">{ln.unitPrice.toLocaleString()}</td>
                            <td className="py-2.5 px-2">
                              {locked ? (
                                <span className="text-[10px] font-bold text-slate-400">
                                  {isAr ? 'مكتمل الإرجاع' : 'Fully returned'}
                                </span>
                              ) : (
                                <div className="inline-flex items-center gap-1 bg-white border border-gray-300 rounded-[8px] p-0.5">
                                  <button
                                    type="button"
                                    onClick={() => setLineQty(ln.saleLineId, ln.qty - 1)}
                                    className="w-7 h-7 rounded-md hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                                  >
                                    <Minus size={13} />
                                  </button>
                                  <input
                                    type="number"
                                    min={0}
                                    max={ln.remaining}
                                    value={ln.qty || ''}
                                    onChange={(e) => setLineQty(ln.saleLineId, Number(e.target.value))}
                                    className="w-12 h-7 text-center font-mono font-black outline-none border-0"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => setLineQty(ln.saleLineId, ln.qty + 1)}
                                    className="w-7 h-7 rounded-md hover:bg-orange-100 text-[#FF6900] flex items-center justify-center cursor-pointer"
                                  >
                                    <Plus size={13} />
                                  </button>
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-2 font-mono font-black text-emerald-600">
                              {(ln.qty * ln.unitPrice).toLocaleString()}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <div className="space-y-2">
                <label className="text-[11px] font-black text-slate-500 block">
                  {isAr ? 'طريقة الاسترداد' : 'Refund method'}
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {REFUND_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = refundMethod === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setRefundMethod(opt.id);
                          setStepHint(3);
                        }}
                        className={cn(
                          'h-[40px] rounded-[8px] border text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer transition-all',
                          active
                            ? 'border-[#FF6900] bg-orange-50 text-[#FF6900] shadow-2xs'
                            : 'border-gray-300 bg-white text-slate-600 hover:border-orange-300',
                        )}
                      >
                        <Icon size={14} />
                        {isAr ? opt.ar : opt.en}
                      </button>
                    );
                  })}
                </div>
                <input
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={isAr ? 'سبب المردود (اختياري)' : 'Return reason (optional)'}
                  className="w-full h-[38px] text-xs px-3 border border-gray-300 rounded-[8px] outline-none focus:border-[#FF6900] font-bold"
                />
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={isAr ? 'ملاحظات' : 'Notes'}
                  className="w-full h-[38px] text-xs px-3 border border-gray-300 rounded-[8px] outline-none focus:border-[#FF6900] font-bold"
                />
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={downPaymentRefund}
                  onChange={(e) => setDownPaymentRefund(e.target.value)}
                  placeholder={isAr ? 'رد مقدم / حجز (إن وجد)' : 'Down-payment refund (if any)'}
                  className="w-full h-[38px] text-xs px-3 border border-gray-300 rounded-[8px] outline-none focus:border-[#FF6900] font-bold font-mono"
                />
              </div>

              <div className="rounded-[8px] border-2 border-[#FF6900]/35 bg-gradient-to-br from-orange-50 to-white p-4 flex flex-col justify-between min-h-[180px]">
                <div>
                  <div className="text-[11px] font-bold text-slate-500 mb-1">
                    {isAr ? 'ملخص المردود' : 'Return summary'}
                  </div>
                  <div className="flex items-end justify-between gap-2 mb-3">
                    <span className="text-xs font-bold text-slate-600">
                      {isAr ? `${selectedQty} قطعة` : `${selectedQty} pcs`}
                    </span>
                    <span className="text-2xl font-black font-mono text-slate-900">
                      {money(selectedTotal, isAr)}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 font-bold space-y-1">
                    <div className="flex justify-between">
                      <span>{isAr ? 'طريقة الاسترداد' : 'Refund'}</span>
                      <span className="text-slate-800">{refundLabel(refundMethod, isAr)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>{isAr ? 'أصناف قابلة للإرجاع' : 'Returnable items'}</span>
                      <span className="font-mono text-slate-800">{returnableCount}</span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busy || selectedQty <= 0}
                  onClick={save}
                  className="mt-4 h-[44px] w-full rounded-[8px] bg-[#FF6900] hover:bg-[#e65c00] text-white text-sm font-black shadow-md disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2 active:scale-[0.99]"
                >
                  <CheckCircle2 size={18} />
                  {busy
                    ? isAr
                      ? 'جاري الترحيل…'
                      : 'Posting…'
                    : editing
                      ? isAr
                        ? 'حفظ تعديل المردود'
                        : 'Save return changes'
                      : isAr
                        ? 'ترحيل فاتورة المردود'
                        : 'Post sales return'}
                </button>
              </div>
            </div>
          </>
        )}

        {!invoice && (
          <div className="py-14 flex flex-col items-center justify-center text-slate-400 gap-2">
            <Package size={40} className="text-slate-300" />
            <p className="text-sm font-bold">
              {isAr
                ? 'ابدأ بكتابة رقم فاتورة البيع — النظام يحسب المتاح للإرجاع تلقائياً'
                : 'Start with a sales invoice — remaining returnable qty is calculated automatically'}
            </p>
          </div>
        )}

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

export function SalesReturnsTab({
  lang = 'ar',
  customers: _customers = [],
  products: _products = [],
}: {
  lang?: Lang;
  customers?: any[];
  products?: any[];
}) {
  const isAr = lang === 'ar';
  const [returns, setReturns] = useState<SaleReturnDto[]>([]);
  const [invoices, setInvoices] = useState<SalesInvoiceDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [creating, setCreating] = useState(false);
  const [editingReturn, setEditingReturn] = useState<SaleReturnDto | null>(null);
  const [deleteRow, setDeleteRow] = useState<SaleReturnDto | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [viewRow, setViewRow] = useState<SaleReturnDto | null>(null);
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
    saleCode: true,
    customer: true,
    refund: true,
    total: true,
    status: true,
    date: true,
  });
  const [fCode, setFCode] = useState('');
  const [fSale, setFSale] = useState('');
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
      const [r, inv] = await Promise.all([
        salesReturnsApi.list().catch(() => []),
        salesInvoicesApi.list().catch(() => []),
      ]);
      setReturns(
        (Array.isArray(r) ? r : []).filter(
          (row) => String(row.status || '').toLowerCase() !== 'cancelled',
        ),
      );
      setInvoices(Array.isArray(inv) ? inv : []);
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

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    let rows = [...returns];
    rows = rows.filter((r) => {
      const code = (r.code || '').toLowerCase();
      const sale = (r.sale_code || '').toLowerCase();
      const cust = (r.customer_name || '').toLowerCase();
      const refund = (r.refund_method || '').toLowerCase();
      if (q && !(code.includes(q) || sale.includes(q) || cust.includes(q) || refund.includes(q))) {
        return false;
      }
      if (fCode && !code.includes(fCode.toLowerCase())) return false;
      if (fSale && !sale.includes(fSale.toLowerCase())) return false;
      if (fCustomer && !cust.includes(fCustomer.toLowerCase())) return false;
      return true;
    });
    if (sort) {
      rows.sort((a, b) => {
        let av: any = a[sort.key as keyof SaleReturnDto];
        let bv: any = b[sort.key as keyof SaleReturnDto];
        if (sort.key === 'total') {
          av = Number(a.total) || 0;
          bv = Number(b.total) || 0;
          return sort.direction === 'asc' ? av - bv : bv - av;
        }
        if (sort.key === 'saleCode') {
          av = a.sale_code || '';
          bv = b.sale_code || '';
        }
        if (sort.key === 'customer') {
          av = a.customer_name || '';
          bv = b.customer_name || '';
        }
        if (sort.key === 'refund') {
          av = a.refund_method || '';
          bv = b.refund_method || '';
        }
        if (sort.key === 'date' || sort.key === 'created_at') {
          av = a.created_at || '';
          bv = b.created_at || '';
        }
        const cmp = String(av ?? '').localeCompare(String(bv ?? ''), undefined, { numeric: true });
        return sort.direction === 'asc' ? cmp : -cmp;
      });
    }
    return rows;
  }, [returns, search, fCode, fSale, fCustomer, sort]);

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

  if (creating || editingReturn) {
    return (
      <SalesReturnCreator
        lang={lang}
        invoices={invoices}
        returns={returns}
        editing={editingReturn}
        onClose={() => {
          setCreating(false);
          setEditingReturn(null);
        }}
        onSaved={(row) => {
          setReturns((prev) => [row, ...prev.filter((r) => r.id !== row.id)]);
          setCreating(false);
          setEditingReturn(null);
          showToast(
            editingReturn
              ? isAr
                ? `تم حفظ تعديل المردود ${row.code}`
                : `Return ${row.code} updated`
              : isAr
                ? `تم ترحيل المردود ${row.code}`
                : `Return ${row.code} posted`,
          );
          load();
        }}
      />
    );
  }

  return (
    <div className={cn('space-y-4', isAr ? 'rtl font-[Cairo]' : 'ltr')}>
      <div className="bg-white shadow-sm border border-gray-300 rounded-[8px] h-[76px] pt-[9px] pb-[9px] px-[10px] mb-[18px] -mx-[8px]">
        <div className="flex items-center justify-between h-full gap-4">
          <div className="space-y-0.5 overflow-hidden">
            <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate">
              <Undo2 className="w-5 h-5 text-[#FF6900] shrink-0" />
              <span className="truncate">{isAr ? 'فواتير مردود المبيعات' : 'Sales return invoices'}</span>
            </h2>
            <p className="text-[10px] sm:text-xs text-slate-500 truncate">
              {isAr
                ? 'مرتجع من فاتورة بيع — يحسب المتاح ويرجّع المخزون ويقيّد الاسترداد تلقائياً'
                : 'Invoice-linked returns — remaining qty, stock restore & refund posting'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={load}
              disabled={loading}
              className="w-[36px] h-[36px] rounded-lg border border-gray-300 bg-white text-orange-500 hover:bg-orange-50 flex items-center justify-center cursor-pointer"
              title={isAr ? 'تحديث' : 'Refresh'}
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
                {isAr ? 'مردود مبيعات جديد' : 'New sales return'}
              </span>
            </button>
          </div>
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
              title={isAr ? 'تخصيص الأعمدة' : 'Customize columns'}
            >
              <Settings size={15} />
            </button>
            <ExportDataButton
              hideText
              lang={lang}
              title={isAr ? 'فواتير مردود المبيعات' : 'Sales returns'}
              data={filtered.map((r, i) => ({
                '#': i + 1,
                [isAr ? 'كود المردود' : 'Return code']: r.code,
                [isAr ? 'فاتورة البيع' : 'Sale invoice']: r.sale_code,
                [isAr ? 'العميل' : 'Customer']: r.customer_name || '—',
                [isAr ? 'الاسترداد' : 'Refund']: refundLabel(r.refund_method, isAr),
                [isAr ? 'الإجمالي' : 'Total']: Number(r.total) || 0,
                [isAr ? 'الحالة' : 'Status']: statusLabel(r.status, isAr),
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
                placeholder={isAr ? 'بحث في مردودات المبيعات…' : 'Search sales returns…'}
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
                        <span>{isAr ? 'كود المردود' : 'Return code'}</span>
                        <SortIcon k="code" />
                      </div>
                    </th>
                  )}
                  {visible.saleCode && (
                    <th
                      className="px-4 py-3 font-bold border-e border-orange-400/50 cursor-pointer hover:bg-orange-600"
                      onClick={() => toggleSort('saleCode')}
                    >
                      <div className="flex items-center justify-between">
                        <span>{isAr ? 'فاتورة البيع' : 'Sale invoice'}</span>
                        <SortIcon k="saleCode" />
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
                  {visible.refund && (
                    <th
                      className="px-4 py-3 font-bold border-e border-orange-400/50 cursor-pointer hover:bg-orange-600"
                      onClick={() => toggleSort('refund')}
                    >
                      <div className="flex items-center justify-between">
                        <span>{isAr ? 'الاسترداد' : 'Refund'}</span>
                        <SortIcon k="refund" />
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
                  {visible.status && (
                    <th className="px-4 py-3 font-bold border-e border-orange-400/50">
                      {isAr ? 'الحالة' : 'Status'}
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
                          setFSale('');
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
                          className="w-full h-full text-xs px-2 bg-transparent outline-none font-bold text-slate-700"
                        />
                      </td>
                    )}
                    {visible.saleCode && (
                      <td className="p-[1.5px] border-e border-gray-200">
                        <input
                          value={fSale}
                          onChange={(e) => {
                            setFSale(e.target.value);
                            setPage(0);
                          }}
                          placeholder={isAr ? 'بحث…' : 'Search…'}
                          className="w-full h-full text-xs px-2 bg-transparent outline-none font-bold text-slate-700"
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
                          className="w-full h-full text-xs px-2 bg-transparent outline-none font-bold text-slate-700"
                        />
                      </td>
                    )}
                    {visible.refund && <td className="border-e border-gray-200" />}
                    {visible.total && <td className="border-e border-gray-200" />}
                    {visible.status && <td className="border-e border-gray-200" />}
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
                        <Undo2 size={36} className="text-slate-300" />
                        <span className="font-bold">
                          {isAr ? 'لا توجد فواتير مردود بعد' : 'No sales returns yet'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setCreating(true)}
                          className="mt-1 h-9 px-4 rounded-lg bg-[#FF6900] text-white text-xs font-black cursor-pointer"
                        >
                          {isAr ? 'إنشاء أول مردود' : 'Create first return'}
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
                                  setEditingReturn(row);
                                  setMenuId(null);
                                }}
                                className="w-full px-3 py-1.5 text-start hover:bg-slate-100 flex items-center gap-2 cursor-pointer"
                              >
                                <Pencil size={13} className="text-green-600" />
                                {isAr ? 'تعديل' : 'Edit'}
                              </button>
                              <div className="my-1 border-t border-red-200 mx-2" />
                              <button
                                type="button"
                                onClick={() => {
                                  setDeleteRow(row);
                                  setMenuId(null);
                                }}
                                className="w-full px-3 py-1.5 text-start hover:bg-red-50 flex items-center gap-2 text-red-600 cursor-pointer"
                              >
                                <Trash2 size={13} />
                                {isAr ? 'حذف' : 'Delete'}
                              </button>
                            </div>
                          )}
                        </td>
                        {visible.code && (
                          <td className="px-4 border-e border-gray-200 font-mono font-bold text-slate-700">
                            {row.code}
                          </td>
                        )}
                        {visible.saleCode && (
                          <td className="px-4 border-e border-gray-200 font-mono font-bold text-slate-600">
                            {row.sale_code}
                          </td>
                        )}
                        {visible.customer && (
                          <td className="px-4 border-e border-gray-200 font-bold text-slate-700">
                            {row.customer_name || (isAr ? 'عميل نقدي' : 'Walk-in')}
                          </td>
                        )}
                        {visible.refund && (
                          <td className="px-4 border-e border-gray-200 text-xs font-bold">
                            {refundLabel(row.refund_method, isAr)}
                          </td>
                        )}
                        {visible.total && (
                          <td className="px-4 border-e border-gray-200 font-mono font-black text-emerald-600 text-center">
                            {money(Number(row.total) || 0, isAr)}
                          </td>
                        )}
                        {visible.status && (
                          <td className="px-4 border-e border-gray-200">
                            <span className="inline-flex px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-black">
                              {statusLabel(row.status, isAr)}
                            </span>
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
            <div className="py-12 text-center text-slate-400 font-bold">{isAr ? 'جاري التحميل…' : 'Loading…'}</div>
          ) : pageRows.length === 0 ? (
            <div className="py-12 text-center text-slate-400 font-bold">
              {isAr ? 'لا توجد مردودات' : 'No returns'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 p-3">
              {pageRows.map((row) => (
                <div
                  key={row.id}
                  className="rounded-[12px] border border-gray-200 bg-white p-3.5 text-start hover:border-[#FF6900] hover:bg-orange-50/40 transition-all shadow-xs"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-gray-100 gap-2">
                    <button
                      type="button"
                      onClick={() => setViewRow(row)}
                      className="font-mono font-black text-xs text-slate-800 cursor-pointer"
                    >
                      {row.code}
                    </button>
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                        {statusLabel(row.status, isAr)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setViewRow(row)}
                        className="h-7 px-2 rounded-md text-[10px] font-black text-blue-600 hover:bg-blue-50 cursor-pointer"
                      >
                        {isAr ? 'عرض' : 'View'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingReturn(row)}
                        className="h-7 px-2 rounded-md text-[10px] font-black text-green-700 hover:bg-green-50 cursor-pointer"
                      >
                        {isAr ? 'تعديل' : 'Edit'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteRow(row)}
                        className="h-7 px-2 rounded-md text-[10px] font-black text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        {isAr ? 'حذف' : 'Delete'}
                      </button>
                    </div>
                  </div>
                  <div className="py-2 space-y-1.5 text-[11px]">
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400 font-bold">{isAr ? 'فاتورة البيع' : 'Sale'}</span>
                      <span className="font-mono font-bold">{row.sale_code}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400 font-bold">{isAr ? 'العميل' : 'Customer'}</span>
                      <span className="font-bold truncate">{row.customer_name || '—'}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400 font-bold">{isAr ? 'الاسترداد' : 'Refund'}</span>
                      <span className="font-bold">{refundLabel(row.refund_method, isAr)}</span>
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
                </div>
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
            <span className="mx-1 text-slate-300">|</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(0);
              }}
              className="bg-white border border-gray-300 rounded text-xs font-bold outline-none cursor-pointer w-[40px] h-[28px] text-center appearance-none focus:border-[#FF6900]"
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
          { key: 'code', labelAr: 'كود المردود', labelEn: 'Return code' },
          { key: 'saleCode', labelAr: 'فاتورة البيع', labelEn: 'Sale invoice' },
          { key: 'customer', labelAr: 'العميل', labelEn: 'Customer' },
          { key: 'refund', labelAr: 'الاسترداد', labelEn: 'Refund' },
          { key: 'total', labelAr: 'الإجمالي', labelEn: 'Total' },
          { key: 'status', labelAr: 'الحالة', labelEn: 'Status' },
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
                    {isAr ? 'تفاصيل المردود' : 'Return details'} — {viewRow.code}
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
                      setExportTitle(`${isAr ? 'مردود' : 'Return'} ${viewRow.code}`);
                      setExportData(
                        (viewRow.lines || []).map((ln) => ({
                          [isAr ? 'الصنف' : 'Item']: ln.product_name,
                          [isAr ? 'الباركود' : 'Code']: ln.product_code,
                          [isAr ? 'الكمية' : 'Qty']: ln.quantity,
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
                    <span className="text-[10px] text-slate-500 block">{isAr ? 'فاتورة البيع' : 'Sale'}</span>
                    <span className="font-mono font-black">{viewRow.sale_code}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">{isAr ? 'العميل' : 'Customer'}</span>
                    <span>{viewRow.customer_name || '—'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">{isAr ? 'الاسترداد' : 'Refund'}</span>
                    <span>{refundLabel(viewRow.refund_method, isAr)}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">{isAr ? 'الفرع' : 'Branch'}</span>
                    <span>{viewRow.branch_name || '—'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">{isAr ? 'التاريخ' : 'Date'}</span>
                    <span className="font-mono">{(viewRow.created_at || '').slice(0, 19).replace('T', ' ')}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">{isAr ? 'الإجمالي' : 'Total'}</span>
                    <span className="font-mono font-black text-emerald-600 text-sm">
                      {money(Number(viewRow.total) || 0, isAr)}
                    </span>
                  </div>
                </div>
                {(viewRow.reason || viewRow.notes) && (
                  <div className="rounded-xl border border-gray-200 p-3 bg-white text-[11px] space-y-1">
                    {viewRow.reason && (
                      <div>
                        <span className="text-slate-400">{isAr ? 'السبب: ' : 'Reason: '}</span>
                        {viewRow.reason}
                      </div>
                    )}
                    {viewRow.notes && (
                      <div>
                        <span className="text-slate-400">{isAr ? 'ملاحظات: ' : 'Notes: '}</span>
                        {viewRow.notes}
                      </div>
                    )}
                  </div>
                )}
                <div className="rounded-xl border border-gray-200 overflow-hidden">
                  <table className="w-full text-[11px] text-center">
                    <thead className="bg-slate-100 text-slate-600">
                      <tr>
                        <th className="py-2 px-3 font-extrabold">{isAr ? 'الصنف' : 'Item'}</th>
                        <th className="py-2 px-3 font-extrabold">{isAr ? 'الكمية' : 'Qty'}</th>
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
                          <td className="py-2 px-3 font-mono font-bold text-emerald-600">
                            {Number(ln.line_total || 0).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="px-4 bg-[#f3f4f6] border-t border-slate-200 flex justify-end items-center h-[46px] rounded-b-[8px]">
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

      <ExportShareModal isOpen={exportOpen} onClose={() => setExportOpen(false)} title={exportTitle} data={exportData} />

      {deleteRow && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-[220] p-4">
          <div className="bg-white rounded-[8px] w-full max-w-md border border-gray-300 shadow-2xl overflow-hidden">
            <div className="px-4 h-[52px] bg-[#FF6900] text-white flex items-center font-black text-sm">
              {isAr ? 'حذف فاتورة المردود' : 'Delete sales return'}
            </div>
            <div className="p-4 text-xs font-bold text-slate-700" style={{ direction: isAr ? 'rtl' : 'ltr' }}>
              {isAr
                ? `هل تريد حذف المردود ${deleteRow.code}؟ سيتم عكس الكمية والاسترداد المرتبط.`
                : `Delete return ${deleteRow.code}? Quantity and refund effects will be reversed.`}
            </div>
            <div className="px-4 bg-[#f3f4f6] border-t border-slate-200 flex justify-end items-center gap-2 h-[52px]">
              <button
                type="button"
                onClick={() => setDeleteRow(null)}
                className="px-4 h-[32px] rounded-[8px] text-slate-700 bg-white border border-gray-300 text-xs font-bold cursor-pointer"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={async () => {
                  setDeleting(true);
                  try {
                    await salesReturnsApi.remove(deleteRow.id);
                    setReturns((prev) => prev.filter((r) => r.id !== deleteRow.id));
                    setDeleteRow(null);
                    showToast(isAr ? `تم حذف المردود ${deleteRow.code}` : `Return ${deleteRow.code} deleted`);
                    load();
                  } catch (e: any) {
                    setError(e?.message || String(e));
                    setDeleteRow(null);
                  } finally {
                    setDeleting(false);
                  }
                }}
                className="px-4 h-[32px] rounded-[8px] text-white bg-red-600 hover:bg-red-700 text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {deleting ? (isAr ? 'جاري الحذف…' : 'Deleting…') : isAr ? 'حذف' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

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
