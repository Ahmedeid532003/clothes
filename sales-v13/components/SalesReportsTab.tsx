/* eslint-disable @typescript-eslint/no-explicit-any */
// @ts-nocheck
/**
 * تقارير المبيعات — لوحة تقارير ذكية مفصّلة متناسقة مع ديزاين المبيعات Kipu.
 * Visual: #FF6900 · Cairo · rounded-[8px] · بطاقات → معاملات → جداول KPI.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BadgePercent,
  BarChart3,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  FileBarChart2,
  FileText,
  Layers,
  Loader2,
  PieChart,
  RotateCcw,
  Search,
  ShoppingBag,
  Store,
  TrendingUp,
  UserRound,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '../lib/utils';
import {
  customerReservationsApi,
  salesInvoicesApi,
  salesQuotationsApi,
  salesReturnsApi,
  taxInvoicesApi,
  type CustomerReservationDto,
  type SaleReturnDto,
  type SalesInvoiceDto,
  type SalesQuotationDto,
} from '@/lib/api/sales';
import { fetchSellerPerformance, type SellerPerformanceRow } from '@/lib/api/sellerReports';
import { fetchBranches } from '@/lib/api/branches';
import { ApiRequestError } from '@/lib/api/errors';
import { ExportDataButton } from './salesStudioShared';

type Lang = 'ar' | 'en';

type ReportId =
  | 'sales-overview'
  | 'sales-movement'
  | 'sales-returns-movement'
  | 'top-sold-items'
  | 'seller-performance'
  | 'payment-mix'
  | 'branch-summary'
  | 'customer-sales'
  | 'tax-summary'
  | 'quotations-pipeline'
  | 'reservations-pipeline';

type ReportUiParams = {
  fromDate: string;
  toDate: string;
  branches: string[];
  paymentMethod: string;
  status: string;
  customerQ: string;
  productQ: string;
};

type MovementRow = {
  key: string;
  date: string;
  doc: string;
  barcode: string;
  item: string;
  size: string;
  color: string;
  customer: string;
  branch: string;
  seller: string;
  payment: string;
  qty: number;
  price: number;
  discount: number;
  total: number;
  status: string;
};

type TopItemRow = {
  key: string;
  rank: number;
  code: string;
  name: string;
  size: string;
  color: string;
  qty: number;
  amount: number;
  invoices: number;
  avgPrice: number;
};

type BranchRow = {
  key: string;
  branch: string;
  invoices: number;
  qty: number;
  sales: number;
  returns: number;
  net: number;
  tax: number;
  avgTicket: number;
};

type CustomerRow = {
  key: string;
  customer: string;
  invoices: number;
  qty: number;
  sales: number;
  returns: number;
  net: number;
  lastDate: string;
};

type PaymentRow = {
  key: string;
  method: string;
  label: string;
  invoices: number;
  amount: number;
  pct: number;
};

type TaxRow = {
  key: string;
  code: string;
  customer: string;
  taxId: string;
  taxPercent: number;
  taxAmount: number;
  subtotal: number;
  total: number;
  date: string;
};

type PipelineRow = {
  key: string;
  code: string;
  customer: string;
  status: string;
  total: number;
  extra: string;
  converted: string;
  date: string;
};

const REPORTS: Array<{
  id: ReportId;
  icon: typeof TrendingUp;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
}> = [
  {
    id: 'sales-overview',
    icon: BarChart3,
    titleAr: 'نظرة عامة على المبيعات',
    titleEn: 'Sales Overview',
    descAr: 'ملخص ذكي: صافي المبيعات، المرتجعات، الضرائب، العروض، الحجوزات ومؤشرات الفترة',
    descEn: 'Smart summary: net sales, returns, tax, quotes, reservations and period KPIs',
  },
  {
    id: 'sales-movement',
    icon: ShoppingBag,
    titleAr: 'تقرير حركة المبيعات',
    titleEn: 'Sales Movement',
    descAr: 'تفاصيل أسطر الفواتير: صنف، مقاس، لون، عميل، فرع، بائع، دفع وكمية',
    descEn: 'Invoice line detail: item, size, color, customer, branch, seller, payment & qty',
  },
  {
    id: 'sales-returns-movement',
    icon: RotateCcw,
    titleAr: 'تقرير حركة مرتجع المبيعات',
    titleEn: 'Sales Returns Movement',
    descAr: 'كل مرتجع مرتبط بفاتورة الأصل مع سبب الاسترجاع وطريقة الرد',
    descEn: 'Every return linked to original invoice with reason and refund method',
  },
  {
    id: 'top-sold-items',
    icon: TrendingUp,
    titleAr: 'الأصناف الأكثر مبيعاً',
    titleEn: 'Top Sold Items',
    descAr: 'ترتيب الأصناف حسب الكمية والقيمة مع تفصيل المقاس/اللون',
    descEn: 'Rank items by qty and value with size/color breakdown',
  },
  {
    id: 'seller-performance',
    icon: UserRound,
    titleAr: 'أداء البائعين',
    titleEn: 'Seller Performance',
    descAr: 'فواتير، كميات، مبيعات وعمولات لكل بائع خلال الفترة',
    descEn: 'Invoices, qty, sales and commissions per seller in the period',
  },
  {
    id: 'payment-mix',
    icon: Wallet,
    titleAr: 'تحليل طرق الدفع',
    titleEn: 'Payment Mix',
    descAr: 'توزيع النقد / البطاقة / المحفظة / الآجل ونسبة كل طريقة',
    descEn: 'Cash / card / wallet / credit split with share percentages',
  },
  {
    id: 'branch-summary',
    icon: Store,
    titleAr: 'ملخص مبيعات الفروع',
    titleEn: 'Branch Sales Summary',
    descAr: 'مقارنة الفروع: مبيعات، مرتجعات، صافي ومتوسط الفاتورة',
    descEn: 'Branch compare: sales, returns, net and average ticket',
  },
  {
    id: 'customer-sales',
    icon: Users,
    titleAr: 'مبيعات العملاء',
    titleEn: 'Customer Sales',
    descAr: 'أعلى العملاء شراءً مع عدد الفواتير والصافي وآخر حركة',
    descEn: 'Top customers by spend with invoice count, net and last activity',
  },
  {
    id: 'tax-summary',
    icon: BadgePercent,
    titleAr: 'ملخص الفواتير الضريبية',
    titleEn: 'Tax Invoices Summary',
    descAr: 'ضريبة القيمة المضافة، الرقم الضريبي وإجماليات الفواتير الضريبية',
    descEn: 'VAT, tax registration and tax-invoice totals',
  },
  {
    id: 'quotations-pipeline',
    icon: FileText,
    titleAr: 'خط عروض الأسعار',
    titleEn: 'Quotations Pipeline',
    descAr: 'عروض مفتوحة مقابل محوّلة ونسب التحويل وقيم العروض',
    descEn: 'Open vs converted quotes with conversion rate and values',
  },
  {
    id: 'reservations-pipeline',
    icon: Layers,
    titleAr: 'خط حجوزات العملاء',
    titleEn: 'Reservations Pipeline',
    descAr: 'الحجوزات والودائع والتحويل لفاتورة بيع فعلية',
    descEn: 'Reservations, deposits and conversion into real sales',
  },
];

const PAY_LABEL: Record<string, { ar: string; en: string }> = {
  cash: { ar: 'نقدي', en: 'Cash' },
  card: { ar: 'بطاقة', en: 'Card' },
  wallet: { ar: 'محفظة', en: 'Wallet' },
  credit: { ar: 'آجل', en: 'Credit' },
  installment: { ar: 'تقسيط', en: 'Installment' },
  mixed: { ar: 'متعدد', en: 'Mixed' },
};

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

function defaultParams(): ReportUiParams {
  return {
    fromDate: daysAgo(30),
    toDate: todayStr(),
    branches: [],
    paymentMethod: '',
    status: '',
    customerQ: '',
    productQ: '',
  };
}

function num(v: unknown) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function money(n: number, isAr: boolean) {
  return `${(Number(n) || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })} ${isAr ? 'ج.م' : 'EGP'}`;
}

function payLabel(method: string, isAr: boolean) {
  const m = String(method || '').toLowerCase();
  const hit = PAY_LABEL[m];
  if (hit) return isAr ? hit.ar : hit.en;
  return method || '—';
}

function inDateRange(iso: string | undefined, from: string, to: string) {
  const d = (iso || '').slice(0, 10);
  if (!d) return false;
  if (from && d < from) return false;
  if (to && d > to) return false;
  return true;
}

function matchText(hay: string, q: string) {
  if (!q.trim()) return true;
  return hay.toLowerCase().includes(q.trim().toLowerCase());
}

function filterInvoices(rows: SalesInvoiceDto[], p: ReportUiParams) {
  return rows.filter((r) => {
    if (!inDateRange(r.created_at, p.fromDate, p.toDate)) return false;
    if (p.branches.length && !p.branches.includes(String(r.branch || ''))) return false;
    if (p.paymentMethod && String(r.payment_method || '').toLowerCase() !== p.paymentMethod) return false;
    if (p.status && String((r as any).status || '').toLowerCase() !== p.status.toLowerCase()) return false;
    if (
      p.customerQ &&
      !matchText(`${r.customer_name || ''} ${r.customer_phone || ''} ${r.code || ''}`, p.customerQ)
    )
      return false;
    if (p.productQ) {
      const lines = Array.isArray(r.lines) ? r.lines : [];
      const hit = lines.some((ln) =>
        matchText(`${ln.product_code || ''} ${ln.product_name || ''} ${ln.size_name || ''} ${ln.color_name || ''}`, p.productQ),
      );
      if (!hit) return false;
    }
    return true;
  });
}

function filterReturns(rows: SaleReturnDto[], p: ReportUiParams) {
  return rows.filter((r) => {
    if (!inDateRange(r.created_at, p.fromDate, p.toDate)) return false;
    if (p.branches.length) {
      // returns list may not expose branch id — soft match by name via later join; skip hard branch id filter if missing
    }
    if (p.customerQ && !matchText(`${r.customer_name || ''} ${r.code || ''} ${r.sale_code || ''}`, p.customerQ))
      return false;
    if (p.productQ) {
      const lines = Array.isArray(r.lines) ? r.lines : [];
      const hit = lines.some((ln) =>
        matchText(`${ln.product_code || ''} ${ln.product_name || ''} ${ln.size_name || ''} ${ln.color_name || ''}`, p.productQ),
      );
      if (!hit) return false;
    }
    if (p.status && String(r.status || '').toLowerCase() !== p.status.toLowerCase()) return false;
    return true;
  });
}

function buildMovement(invoices: SalesInvoiceDto[]): MovementRow[] {
  const out: MovementRow[] = [];
  for (const inv of invoices) {
    const lines = Array.isArray(inv.lines) ? inv.lines : [];
    if (!lines.length) {
      out.push({
        key: `${inv.id}-h`,
        date: (inv.created_at || '').slice(0, 10),
        doc: inv.code || '',
        barcode: '—',
        item: '—',
        size: '—',
        color: '—',
        customer: inv.customer_name || '—',
        branch: inv.branch_name || '—',
        seller: (inv as any).created_by_name || '—',
        payment: inv.payment_method || '',
        qty: 0,
        price: 0,
        discount: num(inv.discount_amount),
        total: num(inv.total),
        status: String((inv as any).status || ''),
      });
      continue;
    }
    for (const ln of lines) {
      out.push({
        key: `${inv.id}-${ln.id || `${ln.product_code}-${ln.size_name}-${ln.color_name}`}`,
        date: (inv.created_at || '').slice(0, 10),
        doc: inv.code || '',
        barcode: ln.product_code || '—',
        item: ln.product_name || '—',
        size: ln.size_name || '—',
        color: ln.color_name || '—',
        customer: inv.customer_name || '—',
        branch: inv.branch_name || '—',
        seller: (ln as any).seller_name || (inv as any).created_by_name || '—',
        payment: inv.payment_method || '',
        qty: num(ln.quantity),
        price: num(ln.unit_price),
        discount: num(ln.discount_percent),
        total: num(ln.line_total),
        status: String((inv as any).status || ''),
      });
    }
  }
  return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

function buildReturnMovement(returns: SaleReturnDto[]): MovementRow[] {
  const out: MovementRow[] = [];
  for (const ret of returns) {
    const lines = Array.isArray(ret.lines) ? ret.lines : [];
    if (!lines.length) {
      out.push({
        key: `${ret.id}-h`,
        date: (ret.created_at || '').slice(0, 10),
        doc: `${ret.code} ← ${ret.sale_code || ''}`,
        barcode: '—',
        item: ret.reason || '—',
        size: '—',
        color: '—',
        customer: ret.customer_name || '—',
        branch: ret.branch_name || '—',
        seller: ret.created_by_name || '—',
        payment: ret.refund_method || '',
        qty: 0,
        price: 0,
        discount: 0,
        total: num(ret.total),
        status: ret.status || '',
      });
      continue;
    }
    for (const ln of lines) {
      out.push({
        key: `${ret.id}-${ln.id || ln.product_code}`,
        date: (ret.created_at || '').slice(0, 10),
        doc: `${ret.code} ← ${ret.sale_code || ''}`,
        barcode: ln.product_code || '—',
        item: ln.product_name || '—',
        size: ln.size_name || '—',
        color: ln.color_name || '—',
        customer: ret.customer_name || '—',
        branch: ret.branch_name || '—',
        seller: ret.created_by_name || '—',
        payment: ret.refund_method || '',
        qty: num(ln.quantity),
        price: num(ln.unit_price),
        discount: 0,
        total: num(ln.line_total),
        status: ret.status || '',
      });
    }
  }
  return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

function buildTopItems(invoices: SalesInvoiceDto[]): TopItemRow[] {
  const map = new Map<
    string,
    { code: string; name: string; size: string; color: string; qty: number; amount: number; docs: Set<string> }
  >();
  for (const inv of invoices) {
    for (const ln of inv.lines || []) {
      const key = `${ln.product_code || ''}|${ln.size_name || ''}|${ln.color_name || ''}|${ln.product_name || ''}`;
      const cur = map.get(key) || {
        code: ln.product_code || '',
        name: ln.product_name || '',
        size: ln.size_name || '',
        color: ln.color_name || '',
        qty: 0,
        amount: 0,
        docs: new Set<string>(),
      };
      cur.qty += num(ln.quantity);
      cur.amount += num(ln.line_total);
      cur.docs.add(inv.id);
      map.set(key, cur);
    }
  }
  return Array.from(map.entries())
    .map(([key, v]) => ({
      key,
      rank: 0,
      code: v.code,
      name: v.name,
      size: v.size || '—',
      color: v.color || '—',
      qty: v.qty,
      amount: v.amount,
      invoices: v.docs.size,
      avgPrice: v.qty ? v.amount / v.qty : 0,
    }))
    .sort((a, b) => b.qty - a.qty || b.amount - a.amount)
    .map((r, i) => ({ ...r, rank: i + 1 }));
}

function buildBranchRows(invoices: SalesInvoiceDto[], returns: SaleReturnDto[]): BranchRow[] {
  const map = new Map<string, BranchRow>();
  const ensure = (name: string) => {
    const key = name || '—';
    if (!map.has(key)) {
      map.set(key, {
        key,
        branch: key,
        invoices: 0,
        qty: 0,
        sales: 0,
        returns: 0,
        net: 0,
        tax: 0,
        avgTicket: 0,
      });
    }
    return map.get(key)!;
  };
  for (const inv of invoices) {
    const row = ensure(inv.branch_name || '—');
    row.invoices += 1;
    row.sales += num(inv.total);
    row.tax += num(inv.tax_amount);
    row.qty += (inv.lines || []).reduce((s, ln) => s + num(ln.quantity), 0);
  }
  for (const ret of returns) {
    const row = ensure(ret.branch_name || '—');
    row.returns += num(ret.total);
  }
  for (const row of map.values()) {
    row.net = row.sales - row.returns;
    row.avgTicket = row.invoices ? row.sales / row.invoices : 0;
  }
  return Array.from(map.values()).sort((a, b) => b.net - a.net);
}

function buildCustomerRows(invoices: SalesInvoiceDto[], returns: SaleReturnDto[]): CustomerRow[] {
  const map = new Map<string, CustomerRow>();
  const ensure = (name: string) => {
    const k = name?.trim() ? name.trim() : '—';
    if (!map.has(k)) {
      map.set(k, {
        key: k,
        customer: k,
        invoices: 0,
        qty: 0,
        sales: 0,
        returns: 0,
        net: 0,
        lastDate: '',
      });
    }
    return map.get(k)!;
  };
  for (const inv of invoices) {
    const row = ensure(inv.customer_name || '—');
    row.invoices += 1;
    row.sales += num(inv.total);
    row.qty += (inv.lines || []).reduce((s, ln) => s + num(ln.quantity), 0);
    const d = (inv.created_at || '').slice(0, 10);
    if (!row.lastDate || d > row.lastDate) row.lastDate = d;
  }
  for (const ret of returns) {
    const row = ensure(ret.customer_name || '—');
    row.returns += num(ret.total);
  }
  for (const row of map.values()) row.net = row.sales - row.returns;
  return Array.from(map.values())
    .sort((a, b) => b.net - a.net)
    .slice(0, 100);
}

function buildPaymentRows(invoices: SalesInvoiceDto[]): PaymentRow[] {
  const map = new Map<string, { invoices: number; amount: number }>();
  for (const inv of invoices) {
    const payments = Array.isArray(inv.payments) ? inv.payments : [];
    if (payments.length) {
      for (const p of payments) {
        const m = String(p.payment_method || 'cash').toLowerCase();
        const cur = map.get(m) || { invoices: 0, amount: 0 };
        cur.invoices += 1;
        cur.amount += num(p.amount);
        map.set(m, cur);
      }
    } else {
      const m = String(inv.payment_method || 'cash').toLowerCase();
      const cur = map.get(m) || { invoices: 0, amount: 0 };
      cur.invoices += 1;
      cur.amount += num(inv.total);
      map.set(m, cur);
    }
  }
  const total = Array.from(map.values()).reduce((s, v) => s + v.amount, 0) || 1;
  return Array.from(map.entries())
    .map(([method, v]) => ({
      key: method,
      method,
      label: method,
      invoices: v.invoices,
      amount: v.amount,
      pct: (v.amount / total) * 100,
    }))
    .sort((a, b) => b.amount - a.amount);
}

function buildTaxRows(rows: SalesInvoiceDto[]): TaxRow[] {
  return rows
    .filter((r) => r.is_tax_invoice || num(r.tax_amount) > 0)
    .map((r) => ({
      key: r.id,
      code: r.code,
      customer: r.customer_name || '—',
      taxId: r.tax_registration_number || r.customer_tax_registration_number || '—',
      taxPercent: num(r.tax_percent),
      taxAmount: num(r.tax_amount),
      subtotal: num(r.subtotal),
      total: num(r.total),
      date: (r.created_at || '').slice(0, 10),
    }))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

function buildQuotePipeline(rows: SalesQuotationDto[], p: ReportUiParams): PipelineRow[] {
  return rows
    .filter((r) => inDateRange(r.created_at, p.fromDate, p.toDate))
    .filter((r) => !p.customerQ || matchText(`${r.customer_name || ''} ${r.code}`, p.customerQ))
    .filter((r) => !p.status || String(r.status || '').toLowerCase() === p.status.toLowerCase())
    .map((r) => ({
      key: r.id,
      code: r.code,
      customer: r.customer_name || '—',
      status: r.status || '',
      total: num(r.total),
      extra: r.valid_until ? String(r.valid_until).slice(0, 10) : '—',
      converted: r.converted_sale_code || '—',
      date: (r.created_at || '').slice(0, 10),
    }))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

function buildReservationPipeline(rows: CustomerReservationDto[], p: ReportUiParams): PipelineRow[] {
  return rows
    .filter((r) => inDateRange(r.created_at, p.fromDate, p.toDate))
    .filter((r) => !p.customerQ || matchText(`${r.customer_name || ''} ${r.code}`, p.customerQ))
    .filter((r) => !p.status || String(r.status || '').toLowerCase() === p.status.toLowerCase())
    .map((r) => ({
      key: r.id,
      code: r.code,
      customer: r.customer_name || '—',
      status: r.status || '',
      total: num(r.total),
      extra: `${num(r.deposit_amount)} · ${r.deposit_method || '—'}`,
      converted: r.converted_sale_code || '—',
      date: (r.created_at || '').slice(0, 10),
    }))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/* ─── Params popup ─── */

function IdMultiSelect({
  label,
  options,
  selected,
  onChange,
  isAr,
}: {
  label: string;
  options: Array<{ id: string; label: string }>;
  selected: string[];
  onChange: (next: string[]) => void;
  isAr: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, search]);

  const summary =
    selected.length === 0
      ? isAr
        ? 'الكل'
        : 'All'
      : selected.length <= 2
        ? selected.map((id) => options.find((o) => o.id === id)?.label || id).join('، ')
        : isAr
          ? `محدد (${selected.length})`
          : `Selected (${selected.length})`;

  return (
    <div className="relative w-full space-y-1" ref={ref}>
      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block px-1">{label}</label>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full bg-slate-50 border border-gray-300 text-slate-700 text-xs rounded-[8px] p-2.5 flex justify-between items-center cursor-pointer hover:border-orange-300 transition h-[38px]"
      >
        <span className="truncate font-bold text-start">{summary}</span>
        <ChevronDown size={14} className={cn('text-slate-400 shrink-0 transition-transform', open && 'rotate-180')} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="absolute z-[120] mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden"
          >
            <div className="p-2 border-b border-gray-100">
              <div className="relative">
                <Search size={13} className="absolute start-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={isAr ? 'بحث...' : 'Search...'}
                  className="w-full ps-8 pe-2 py-2 text-xs font-bold border border-gray-200 rounded-lg outline-none focus:border-orange-400"
                />
              </div>
            </div>
            <div className="max-h-48 overflow-y-auto p-1">
              {filtered.map((o) => {
                const on = selected.includes(o.id);
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() =>
                      onChange(on ? selected.filter((x) => x !== o.id) : [...selected, o.id])
                    }
                    className={cn(
                      'w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-bold cursor-pointer',
                      on ? 'bg-orange-50 text-[#FF6900]' : 'hover:bg-slate-50 text-slate-700',
                    )}
                  >
                    <span
                      className={cn(
                        'w-4 h-4 rounded border flex items-center justify-center shrink-0',
                        on ? 'bg-[#FF6900] border-[#FF6900] text-white' : 'border-gray-300',
                      )}
                    >
                      {on && <Check size={10} strokeWidth={3} />}
                    </span>
                    <span className="truncate text-start">{o.label}</span>
                  </button>
                );
              })}
              {!filtered.length && (
                <p className="text-center text-[11px] font-bold text-slate-400 py-4">
                  {isAr ? 'لا نتائج' : 'No results'}
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function SalesReportParamsPopup({
  lang,
  reportTitle,
  branchOptions,
  initial,
  onClose,
  onSubmit,
}: {
  lang: Lang;
  reportTitle: string;
  branchOptions: Array<{ id: string; label: string }>;
  initial?: ReportUiParams | null;
  onClose: () => void;
  onSubmit: (p: ReportUiParams) => void;
}) {
  const isAr = lang === 'ar';
  const [p, setP] = useState<ReportUiParams>(initial || defaultParams());

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" onClick={onClose} />
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className={cn(
          'relative w-full max-w-xl bg-white rounded-[12px] shadow-2xl border border-gray-200 overflow-hidden',
          isAr && 'font-[Cairo]',
        )}
        dir={isAr ? 'rtl' : 'ltr'}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gradient-to-l from-orange-50/80 to-white">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-[8px] bg-orange-50 text-[#FF6900] flex items-center justify-center shrink-0">
              <FileBarChart2 size={20} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-black text-[#0a1945] truncate">{reportTitle}</h3>
              <p className="text-[11px] font-bold text-slate-500">
                {isAr ? 'حدد معاملات التقرير ثم اعرض النتيجة' : 'Set report parameters then view results'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider px-1 flex items-center gap-1">
                <Calendar size={12} /> {isAr ? 'من تاريخ' : 'From'}
              </label>
              <input
                type="date"
                value={p.fromDate}
                onChange={(e) => setP((s) => ({ ...s, fromDate: e.target.value }))}
                className="w-full h-[38px] px-3 text-xs font-bold bg-slate-50 border border-gray-300 rounded-[8px] outline-none focus:border-orange-400"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider px-1 flex items-center gap-1">
                <Calendar size={12} /> {isAr ? 'إلى تاريخ' : 'To'}
              </label>
              <input
                type="date"
                value={p.toDate}
                onChange={(e) => setP((s) => ({ ...s, toDate: e.target.value }))}
                className="w-full h-[38px] px-3 text-xs font-bold bg-slate-50 border border-gray-300 rounded-[8px] outline-none focus:border-orange-400"
              />
            </div>
          </div>

          <IdMultiSelect
            label={isAr ? 'الفروع' : 'Branches'}
            options={branchOptions}
            selected={p.branches}
            onChange={(branches) => setP((s) => ({ ...s, branches }))}
            isAr={isAr}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block px-1">
                {isAr ? 'طريقة الدفع' : 'Payment'}
              </label>
              <select
                value={p.paymentMethod}
                onChange={(e) => setP((s) => ({ ...s, paymentMethod: e.target.value }))}
                className="w-full h-[38px] px-3 text-xs font-bold bg-slate-50 border border-gray-300 rounded-[8px] outline-none focus:border-orange-400"
              >
                <option value="">{isAr ? 'الكل' : 'All'}</option>
                <option value="cash">{isAr ? 'نقدي' : 'Cash'}</option>
                <option value="card">{isAr ? 'بطاقة' : 'Card'}</option>
                <option value="wallet">{isAr ? 'محفظة' : 'Wallet'}</option>
                <option value="credit">{isAr ? 'آجل' : 'Credit'}</option>
                <option value="installment">{isAr ? 'تقسيط' : 'Installment'}</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block px-1">
                {isAr ? 'الحالة' : 'Status'}
              </label>
              <input
                value={p.status}
                onChange={(e) => setP((s) => ({ ...s, status: e.target.value }))}
                placeholder={isAr ? 'مثال: completed' : 'e.g. completed'}
                className="w-full h-[38px] px-3 text-xs font-bold bg-slate-50 border border-gray-300 rounded-[8px] outline-none focus:border-orange-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block px-1">
                {isAr ? 'عميل / فاتورة' : 'Customer / Invoice'}
              </label>
              <div className="relative">
                <Search size={13} className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={p.customerQ}
                  onChange={(e) => setP((s) => ({ ...s, customerQ: e.target.value }))}
                  placeholder={isAr ? 'اسم أو هاتف أو كود…' : 'Name, phone or code…'}
                  className="w-full h-[38px] ps-9 pe-3 text-xs font-bold bg-slate-50 border border-gray-300 rounded-[8px] outline-none focus:border-orange-400"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block px-1">
                {isAr ? 'صنف / مقاس / لون' : 'Item / Size / Color'}
              </label>
              <div className="relative">
                <Search size={13} className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={p.productQ}
                  onChange={(e) => setP((s) => ({ ...s, productQ: e.target.value }))}
                  placeholder={isAr ? 'كود أو اسم أو مقاس…' : 'Code, name or size…'}
                  className="w-full h-[38px] ps-9 pe-3 text-xs font-bold bg-slate-50 border border-gray-300 rounded-[8px] outline-none focus:border-orange-400"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            {[
              { id: '7', ar: 'آخر 7 أيام', en: 'Last 7 days', n: 7 },
              { id: '30', ar: 'آخر 30 يوم', en: 'Last 30 days', n: 30 },
              { id: '90', ar: 'آخر 90 يوم', en: 'Last 90 days', n: 90 },
            ].map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => setP((s) => ({ ...s, fromDate: daysAgo(q.n), toDate: todayStr() }))}
                className="px-3 py-1.5 rounded-full text-[11px] font-black border border-gray-300 text-slate-600 hover:border-[#FF6900] hover:text-[#FF6900] bg-white cursor-pointer"
              >
                {isAr ? q.ar : q.en}
              </button>
            ))}
          </div>
        </div>

        <div className="px-5 py-4 border-t border-gray-100 flex items-center justify-end gap-2 bg-slate-50/60">
          <button
            type="button"
            onClick={onClose}
            className="h-[38px] px-4 rounded-[8px] border border-gray-300 text-xs font-black text-slate-600 bg-white hover:bg-slate-50 cursor-pointer"
          >
            {isAr ? 'إلغاء' : 'Cancel'}
          </button>
          <button
            type="button"
            onClick={() => onSubmit(p)}
            className="h-[38px] px-5 rounded-[8px] bg-[#FF6900] hover:bg-[#e05d00] text-white text-xs font-black shadow-sm cursor-pointer"
          >
            {isAr ? 'عرض التقرير' : 'Show Report'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

/* ─── Shared UI bits ─── */

function KpiPills({
  items,
}: {
  items: Array<{ label: string; value: string; accent?: boolean }>;
}) {
  return (
    <div className="flex flex-wrap gap-2 px-1">
      {items.map((it) => (
        <span
          key={it.label}
          className={cn(
            'bg-white text-[11px] font-black px-3 py-1.5 rounded-full border',
            it.accent ? 'border-[#FF6900] text-[#FF6900]' : 'border-gray-300 text-slate-700',
          )}
        >
          {it.label}: {it.value}
        </span>
      ))}
    </div>
  );
}

function LoadingBlock({ isAr }: { isAr: boolean }) {
  return (
    <p className="p-10 text-center text-sm font-bold text-slate-500 flex items-center justify-center gap-2">
      <Loader2 className="w-4 h-4 animate-spin text-orange-500" />
      {isAr ? 'جاري تجهيز التقرير…' : 'Preparing report…'}
    </p>
  );
}

function ErrorBlock({ error }: { error: string }) {
  return <p className="p-10 text-center text-sm font-bold text-rose-600">{error}</p>;
}

function EmptyBlock({ isAr }: { isAr: boolean }) {
  return (
    <p className="p-10 text-center text-sm font-bold text-slate-400">
      {isAr ? 'لا توجد بيانات مطابقة للمعاملات المحددة.' : 'No data matches the selected parameters.'}
    </p>
  );
}

function ReportToolbar({
  lang,
  title,
  exportData,
}: {
  lang: Lang;
  title: string;
  exportData: Array<Record<string, unknown>>;
}) {
  return (
    <div className="flex justify-end px-1">
      <ExportDataButton
        hideText
        lang={lang}
        title={title}
        data={exportData}
        className="w-[32px] h-[32px] shrink-0"
        buttonClassName="rounded-[6px] shadow-none bg-white text-orange-500 border border-gray-300 hover:border-orange-400 hover:bg-orange-50"
      />
    </div>
  );
}

/* ─── Report views ─── */

function OverviewView({
  isAr,
  lang,
  invoices,
  returns,
  quotes,
  reservations,
  taxRows,
  loading,
  error,
}: {
  isAr: boolean;
  lang: Lang;
  invoices: SalesInvoiceDto[];
  returns: SaleReturnDto[];
  quotes: SalesQuotationDto[];
  reservations: CustomerReservationDto[];
  taxRows: SalesInvoiceDto[];
  loading: boolean;
  error: string;
}) {
  if (loading) return <LoadingBlock isAr={isAr} />;
  if (error) return <ErrorBlock error={error} />;

  const sales = invoices.reduce((s, r) => s + num(r.total), 0);
  const discounts = invoices.reduce((s, r) => s + num(r.discount_amount), 0);
  const tax = invoices.reduce((s, r) => s + num(r.tax_amount), 0);
  const ret = returns.reduce((s, r) => s + num(r.total), 0);
  const net = sales - ret;
  const qty = invoices.reduce(
    (s, inv) => s + (inv.lines || []).reduce((a, ln) => a + num(ln.quantity), 0),
    0,
  );
  const convertedQuotes = quotes.filter((q) => q.converted_sale).length;
  const convertedRes = reservations.filter((r) => r.converted_sale).length;
  const avg = invoices.length ? sales / invoices.length : 0;

  const cards = [
    { ar: 'فواتير البيع', en: 'Sales invoices', value: String(invoices.length), tone: 'orange' },
    { ar: 'إجمالي المبيعات', en: 'Gross sales', value: money(sales, isAr), tone: 'navy' },
    { ar: 'المرتجعات', en: 'Returns', value: money(ret, isAr), tone: 'rose' },
    { ar: 'صافي المبيعات', en: 'Net sales', value: money(net, isAr), tone: 'green' },
    { ar: 'الخصومات', en: 'Discounts', value: money(discounts, isAr), tone: 'slate' },
    { ar: 'الضريبة', en: 'Tax', value: money(tax, isAr), tone: 'slate' },
    { ar: 'الكمية المباعة', en: 'Qty sold', value: qty.toLocaleString(), tone: 'orange' },
    { ar: 'متوسط الفاتورة', en: 'Avg ticket', value: money(avg, isAr), tone: 'navy' },
    {
      ar: 'عروض محوّلة',
      en: 'Converted quotes',
      value: `${convertedQuotes}/${quotes.length}`,
      tone: 'slate',
    },
    {
      ar: 'حجوزات محوّلة',
      en: 'Converted reservations',
      value: `${convertedRes}/${reservations.length}`,
      tone: 'slate',
    },
    { ar: 'فواتير ضريبية', en: 'Tax invoices', value: String(taxRows.length), tone: 'orange' },
  ];

  const toneClass: Record<string, string> = {
    orange: 'border-orange-200 bg-orange-50/50 text-[#FF6900]',
    navy: 'border-slate-200 bg-slate-50 text-[#0a1945]',
    rose: 'border-rose-200 bg-rose-50/60 text-rose-600',
    green: 'border-emerald-200 bg-emerald-50/60 text-emerald-700',
    slate: 'border-gray-200 bg-white text-slate-700',
  };

  const exportData = cards.map((c) => ({
    [isAr ? 'المؤشر' : 'KPI']: isAr ? c.ar : c.en,
    [isAr ? 'القيمة' : 'Value']: c.value,
  }));

  return (
    <div className="space-y-4 -mx-[8px]">
      <ReportToolbar lang={lang} title={isAr ? 'نظرة عامة' : 'Overview'} exportData={exportData} />
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
        {cards.map((c) => (
          <div
            key={c.ar}
            className={cn('rounded-[8px] border p-4 shadow-sm', toneClass[c.tone] || toneClass.slate)}
          >
            <p className="text-[11px] font-bold opacity-70 mb-1">{isAr ? c.ar : c.en}</p>
            <p className="text-base sm:text-lg font-black truncate">{c.value}</p>
          </div>
        ))}
      </div>
      {!invoices.length && !returns.length ? <EmptyBlock isAr={isAr} /> : null}
    </div>
  );
}

function MovementTableView({
  isAr,
  lang,
  rows,
  loading,
  error,
  returnsMode,
}: {
  isAr: boolean;
  lang: Lang;
  rows: MovementRow[];
  loading: boolean;
  error: string;
  returnsMode?: boolean;
}) {
  if (loading) return <LoadingBlock isAr={isAr} />;
  if (error) return <ErrorBlock error={error} />;
  if (!rows.length) return <EmptyBlock isAr={isAr} />;

  const qty = rows.reduce((s, r) => s + r.qty, 0);
  const amount = rows.reduce((s, r) => s + r.total, 0);

  const exportData = rows.map((r, i) => ({
    '#': i + 1,
    [isAr ? 'التاريخ' : 'Date']: r.date,
    [isAr ? 'المستند' : 'Doc']: r.doc,
    [isAr ? 'الكود' : 'Code']: r.barcode,
    [isAr ? 'الصنف' : 'Item']: r.item,
    [isAr ? 'المقاس' : 'Size']: r.size,
    [isAr ? 'اللون' : 'Color']: r.color,
    [isAr ? 'العميل' : 'Customer']: r.customer,
    [isAr ? 'الفرع' : 'Branch']: r.branch,
    [isAr ? 'البائع' : 'Seller']: r.seller,
    [isAr ? (returnsMode ? 'الرد' : 'الدفع') : returnsMode ? 'Refund' : 'Pay']: payLabel(r.payment, isAr),
    [isAr ? 'الكمية' : 'Qty']: r.qty,
    [isAr ? 'السعر' : 'Price']: r.price,
    [isAr ? 'الإجمالي' : 'Total']: r.total,
  }));

  return (
    <div className="space-y-3 -mx-[8px]">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <KpiPills
          items={[
            { label: isAr ? 'الأسطر' : 'Lines', value: String(rows.length), accent: true },
            { label: isAr ? 'الكمية' : 'Qty', value: qty.toLocaleString() },
            { label: isAr ? 'القيمة' : 'Amount', value: money(amount, isAr) },
          ]}
        />
        <ReportToolbar
          lang={lang}
          title={isAr ? (returnsMode ? 'مرتجعات' : 'حركة مبيعات') : returnsMode ? 'Returns' : 'Sales movement'}
          exportData={exportData}
        />
      </div>
      <div className="bg-white border border-gray-200 rounded-[8px] overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[12px] font-bold text-slate-700 min-w-[1100px]">
            <thead>
              <tr className="bg-[#FF6900] text-white select-none">
                <th className="px-3 py-2.5 text-center whitespace-nowrap font-extrabold">{isAr ? 'التاريخ' : 'Date'}</th>
                <th className="px-3 py-2.5 text-center whitespace-nowrap font-extrabold">{isAr ? 'المستند' : 'Doc'}</th>
                <th className="px-3 py-2.5 text-center whitespace-nowrap font-extrabold">{isAr ? 'الكود' : 'Code'}</th>
                <th className="px-3 py-2.5 text-center whitespace-nowrap font-extrabold">{isAr ? 'الصنف' : 'Item'}</th>
                <th className="px-3 py-2.5 text-center whitespace-nowrap font-extrabold">{isAr ? 'المقاس' : 'Size'}</th>
                <th className="px-3 py-2.5 text-center whitespace-nowrap font-extrabold">{isAr ? 'اللون' : 'Color'}</th>
                <th className="px-3 py-2.5 text-center whitespace-nowrap font-extrabold">{isAr ? 'العميل' : 'Customer'}</th>
                <th className="px-3 py-2.5 text-center whitespace-nowrap font-extrabold">{isAr ? 'الفرع' : 'Branch'}</th>
                <th className="px-3 py-2.5 text-center whitespace-nowrap font-extrabold">{isAr ? 'البائع' : 'Seller'}</th>
                <th className="px-3 py-2.5 text-center whitespace-nowrap font-extrabold">
                  {isAr ? (returnsMode ? 'الرد' : 'الدفع') : returnsMode ? 'Refund' : 'Pay'}
                </th>
                <th className="px-3 py-2.5 text-center whitespace-nowrap font-extrabold">{isAr ? 'الكمية' : 'Qty'}</th>
                <th className="px-3 py-2.5 text-center whitespace-nowrap font-extrabold">{isAr ? 'السعر' : 'Price'}</th>
                <th className="px-3 py-2.5 text-center whitespace-nowrap font-extrabold">{isAr ? 'الإجمالي' : 'Total'}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key} className="bg-white hover:bg-orange-50/40 transition-colors">
                  <td className="px-3 py-2.5 text-center whitespace-nowrap border border-gray-200">{r.date}</td>
                  <td className="px-3 py-2.5 text-center whitespace-nowrap border border-gray-200">
                    <span className="text-[#2563eb] font-black">{r.doc}</span>
                  </td>
                  <td className="px-3 py-2.5 text-center whitespace-nowrap border border-gray-200 font-mono">{r.barcode}</td>
                  <td className="px-3 py-2.5 text-center whitespace-nowrap border border-gray-200">{r.item}</td>
                  <td className="px-3 py-2.5 text-center whitespace-nowrap border border-gray-200">{r.size}</td>
                  <td className="px-3 py-2.5 text-center whitespace-nowrap border border-gray-200">{r.color}</td>
                  <td className="px-3 py-2.5 text-center whitespace-nowrap border border-gray-200">{r.customer}</td>
                  <td className="px-3 py-2.5 text-center whitespace-nowrap border border-gray-200">{r.branch}</td>
                  <td className="px-3 py-2.5 text-center whitespace-nowrap border border-gray-200">{r.seller}</td>
                  <td className="px-3 py-2.5 text-center whitespace-nowrap border border-gray-200">{payLabel(r.payment, isAr)}</td>
                  <td className="px-3 py-2.5 text-center whitespace-nowrap border border-gray-200 font-black text-[#FF6900]">{r.qty}</td>
                  <td className="px-3 py-2.5 text-center whitespace-nowrap border border-gray-200">{r.price.toLocaleString()}</td>
                  <td className="px-3 py-2.5 text-center whitespace-nowrap border border-gray-200 font-black">{r.total.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-orange-50 font-black text-[#0a1945]">
                <td className="px-3 py-2.5 text-center border border-gray-200" colSpan={10}>
                  {isAr ? 'الإجمالي' : 'Total'}
                </td>
                <td className="px-3 py-2.5 text-center border border-gray-200 text-[#FF6900]">{qty.toLocaleString()}</td>
                <td className="px-3 py-2.5 text-center border border-gray-200">—</td>
                <td className="px-3 py-2.5 text-center border border-gray-200 text-[#FF6900]">{amount.toLocaleString()}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}

function TopSoldView({
  isAr,
  lang,
  rows,
  loading,
  error,
}: {
  isAr: boolean;
  lang: Lang;
  rows: TopItemRow[];
  loading: boolean;
  error: string;
}) {
  if (loading) return <LoadingBlock isAr={isAr} />;
  if (error) return <ErrorBlock error={error} />;
  if (!rows.length) return <EmptyBlock isAr={isAr} />;

  const qty = rows.reduce((s, r) => s + r.qty, 0);
  const amount = rows.reduce((s, r) => s + r.amount, 0);
  const exportData = rows.map((r) => ({
    '#': r.rank,
    [isAr ? 'الكود' : 'Code']: r.code,
    [isAr ? 'الصنف' : 'Item']: r.name,
    [isAr ? 'المقاس' : 'Size']: r.size,
    [isAr ? 'اللون' : 'Color']: r.color,
    [isAr ? 'الكمية' : 'Qty']: r.qty,
    [isAr ? 'القيمة' : 'Amount']: r.amount,
    [isAr ? 'متوسط السعر' : 'Avg price']: Number(r.avgPrice.toFixed(2)),
    [isAr ? 'فواتير' : 'Invoices']: r.invoices,
  }));

  return (
    <div className="space-y-3 -mx-[8px]">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <KpiPills
          items={[
            { label: isAr ? 'الأصناف' : 'Items', value: String(rows.length), accent: true },
            { label: isAr ? 'الكمية' : 'Qty', value: qty.toLocaleString() },
            { label: isAr ? 'القيمة' : 'Amount', value: money(amount, isAr) },
          ]}
        />
        <ReportToolbar lang={lang} title={isAr ? 'الأكثر مبيعاً' : 'Top sold'} exportData={exportData} />
      </div>
      <div className="bg-white border border-gray-200 rounded-[8px] overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[12px] font-bold text-slate-700 min-w-[900px]">
            <thead>
              <tr className="bg-[#FF6900] text-white select-none">
                <th className="px-3 py-2.5 text-center font-extrabold">#</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'الكود' : 'Code'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'الصنف' : 'Item'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'المقاس' : 'Size'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'اللون' : 'Color'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'الكمية' : 'Qty'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'القيمة' : 'Amount'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'متوسط السعر' : 'Avg'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'فواتير' : 'Invoices'}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key} className="bg-white hover:bg-orange-50/40 transition-colors">
                  <td className="px-3 py-2.5 text-center border border-gray-200 font-black text-[#FF6900]">{r.rank}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200 font-mono">{r.code || '—'}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">{r.name || '—'}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">{r.size}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">{r.color}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200 font-black text-[#FF6900]">{r.qty}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200 font-black">{r.amount.toLocaleString()}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">{r.avgPrice.toFixed(2)}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">{r.invoices}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-orange-50 font-black text-[#0a1945]">
                <td className="px-3 py-2.5 text-center border border-gray-200" colSpan={5}>
                  {isAr ? 'الإجمالي' : 'Total'}
                </td>
                <td className="px-3 py-2.5 text-center border border-gray-200 text-[#FF6900]">{qty.toLocaleString()}</td>
                <td className="px-3 py-2.5 text-center border border-gray-200 text-[#FF6900]">{amount.toLocaleString()}</td>
                <td className="px-3 py-2.5 text-center border border-gray-200" colSpan={2}>
                  —
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}

function SellerView({
  isAr,
  lang,
  rows,
  loading,
  error,
}: {
  isAr: boolean;
  lang: Lang;
  rows: SellerPerformanceRow[];
  loading: boolean;
  error: string;
}) {
  if (loading) return <LoadingBlock isAr={isAr} />;
  if (error) return <ErrorBlock error={error} />;
  if (!rows.length) return <EmptyBlock isAr={isAr} />;

  const sales = rows.reduce((s, r) => s + num(r.sales_total), 0);
  const commission = rows.reduce((s, r) => s + num(r.commission_total), 0);
  const qty = rows.reduce((s, r) => s + num(r.qty_total), 0);
  const exportData = rows.map((r, i) => ({
    '#': i + 1,
    [isAr ? 'الكود' : 'Code']: r.employee_code,
    [isAr ? 'البائع' : 'Seller']: r.full_name,
    [isAr ? 'فواتير' : 'Invoices']: r.invoice_count,
    [isAr ? 'أسطر' : 'Lines']: r.line_count,
    [isAr ? 'الكمية' : 'Qty']: num(r.qty_total),
    [isAr ? 'المبيعات' : 'Sales']: num(r.sales_total),
    [isAr ? 'العمولة' : 'Commission']: num(r.commission_total),
  }));

  return (
    <div className="space-y-3 -mx-[8px]">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <KpiPills
          items={[
            { label: isAr ? 'البائعون' : 'Sellers', value: String(rows.length), accent: true },
            { label: isAr ? 'الكمية' : 'Qty', value: qty.toLocaleString() },
            { label: isAr ? 'المبيعات' : 'Sales', value: money(sales, isAr) },
            { label: isAr ? 'العمولات' : 'Commission', value: money(commission, isAr) },
          ]}
        />
        <ReportToolbar lang={lang} title={isAr ? 'أداء البائعين' : 'Sellers'} exportData={exportData} />
      </div>
      <div className="bg-white border border-gray-200 rounded-[8px] overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[12px] font-bold text-slate-700 min-w-[860px]">
            <thead>
              <tr className="bg-[#FF6900] text-white select-none">
                <th className="px-3 py-2.5 text-center font-extrabold">#</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'الكود' : 'Code'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'البائع' : 'Seller'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'فواتير' : 'Invoices'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'أسطر' : 'Lines'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'الكمية' : 'Qty'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'المبيعات' : 'Sales'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'العمولة' : 'Commission'}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.seller_id || r.employee_code || i} className="bg-white hover:bg-orange-50/40 transition-colors">
                  <td className="px-3 py-2.5 text-center border border-gray-200 font-black text-[#FF6900]">{i + 1}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200 font-mono">{r.employee_code || '—'}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">{r.full_name || '—'}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">{r.invoice_count}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">{r.line_count}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200 font-black text-[#FF6900]">{num(r.qty_total).toLocaleString()}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200 font-black">{num(r.sales_total).toLocaleString()}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">{num(r.commission_total).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-orange-50 font-black text-[#0a1945]">
                <td className="px-3 py-2.5 text-center border border-gray-200" colSpan={5}>
                  {isAr ? 'الإجمالي' : 'Total'}
                </td>
                <td className="px-3 py-2.5 text-center border border-gray-200 text-[#FF6900]">{qty.toLocaleString()}</td>
                <td className="px-3 py-2.5 text-center border border-gray-200 text-[#FF6900]">{sales.toLocaleString()}</td>
                <td className="px-3 py-2.5 text-center border border-gray-200 text-[#FF6900]">{commission.toLocaleString()}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}

function PaymentMixView({
  isAr,
  lang,
  rows,
  loading,
  error,
}: {
  isAr: boolean;
  lang: Lang;
  rows: PaymentRow[];
  loading: boolean;
  error: string;
}) {
  if (loading) return <LoadingBlock isAr={isAr} />;
  if (error) return <ErrorBlock error={error} />;
  if (!rows.length) return <EmptyBlock isAr={isAr} />;

  const amount = rows.reduce((s, r) => s + r.amount, 0);
  const exportData = rows.map((r) => ({
    [isAr ? 'الطريقة' : 'Method']: payLabel(r.method, isAr),
    [isAr ? 'فواتير/دفعات' : 'Count']: r.invoices,
    [isAr ? 'المبلغ' : 'Amount']: r.amount,
    '%': Number(r.pct.toFixed(1)),
  }));

  return (
    <div className="space-y-3 -mx-[8px]">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <KpiPills
          items={[
            { label: isAr ? 'الطرق' : 'Methods', value: String(rows.length), accent: true },
            { label: isAr ? 'الإجمالي' : 'Total', value: money(amount, isAr) },
          ]}
        />
        <ReportToolbar lang={lang} title={isAr ? 'طرق الدفع' : 'Payments'} exportData={exportData} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-gray-200 rounded-[8px] p-4 space-y-3 shadow-sm">
          {rows.map((r) => (
            <div key={r.key} className="space-y-1.5">
              <div className="flex items-center justify-between text-[12px] font-black">
                <span className="text-[#0a1945]">{payLabel(r.method, isAr)}</span>
                <span className="text-[#FF6900]">{r.pct.toFixed(1)}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full rounded-full bg-[#FF6900]" style={{ width: `${Math.min(100, r.pct)}%` }} />
              </div>
              <div className="flex justify-between text-[11px] font-bold text-slate-500">
                <span>
                  {r.invoices} {isAr ? 'دفعة' : 'payments'}
                </span>
                <span>{money(r.amount, isAr)}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="bg-white border border-gray-200 rounded-[8px] overflow-hidden shadow-sm">
          <table className="w-full border-collapse text-[12px] font-bold text-slate-700">
            <thead>
              <tr className="bg-[#FF6900] text-white">
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'الطريقة' : 'Method'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'العدد' : 'Count'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'المبلغ' : 'Amount'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">%</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key} className="hover:bg-orange-50/40">
                  <td className="px-3 py-2.5 text-center border border-gray-200">{payLabel(r.method, isAr)}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">{r.invoices}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200 font-black text-[#FF6900]">
                    {r.amount.toLocaleString()}
                  </td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">{r.pct.toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function BranchSummaryView({
  isAr,
  lang,
  rows,
  loading,
  error,
}: {
  isAr: boolean;
  lang: Lang;
  rows: BranchRow[];
  loading: boolean;
  error: string;
}) {
  if (loading) return <LoadingBlock isAr={isAr} />;
  if (error) return <ErrorBlock error={error} />;
  if (!rows.length) return <EmptyBlock isAr={isAr} />;

  const sales = rows.reduce((s, r) => s + r.sales, 0);
  const net = rows.reduce((s, r) => s + r.net, 0);
  const exportData = rows.map((r) => ({
    [isAr ? 'الفرع' : 'Branch']: r.branch,
    [isAr ? 'فواتير' : 'Invoices']: r.invoices,
    [isAr ? 'كمية' : 'Qty']: r.qty,
    [isAr ? 'مبيعات' : 'Sales']: r.sales,
    [isAr ? 'مرتجعات' : 'Returns']: r.returns,
    [isAr ? 'صافي' : 'Net']: r.net,
    [isAr ? 'ضريبة' : 'Tax']: r.tax,
    [isAr ? 'متوسط فاتورة' : 'Avg ticket']: Number(r.avgTicket.toFixed(2)),
  }));

  return (
    <div className="space-y-3 -mx-[8px]">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <KpiPills
          items={[
            { label: isAr ? 'الفروع' : 'Branches', value: String(rows.length), accent: true },
            { label: isAr ? 'المبيعات' : 'Sales', value: money(sales, isAr) },
            { label: isAr ? 'الصافي' : 'Net', value: money(net, isAr) },
          ]}
        />
        <ReportToolbar lang={lang} title={isAr ? 'الفروع' : 'Branches'} exportData={exportData} />
      </div>
      <div className="bg-white border border-gray-200 rounded-[8px] overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[12px] font-bold text-slate-700 min-w-[920px]">
            <thead>
              <tr className="bg-[#FF6900] text-white select-none">
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'الفرع' : 'Branch'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'فواتير' : 'Invoices'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'كمية' : 'Qty'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'مبيعات' : 'Sales'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'مرتجعات' : 'Returns'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'صافي' : 'Net'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'ضريبة' : 'Tax'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'متوسط فاتورة' : 'Avg ticket'}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key} className="bg-white hover:bg-orange-50/40 transition-colors">
                  <td className="px-3 py-2.5 text-center border border-gray-200 font-black text-[#0a1945]">{r.branch}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">{r.invoices}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200 font-black text-[#FF6900]">{r.qty}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">{r.sales.toLocaleString()}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200 text-rose-600">{r.returns.toLocaleString()}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200 font-black text-emerald-700">{r.net.toLocaleString()}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">{r.tax.toLocaleString()}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">{r.avgTicket.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function CustomerSalesView({
  isAr,
  lang,
  rows,
  loading,
  error,
}: {
  isAr: boolean;
  lang: Lang;
  rows: CustomerRow[];
  loading: boolean;
  error: string;
}) {
  if (loading) return <LoadingBlock isAr={isAr} />;
  if (error) return <ErrorBlock error={error} />;
  if (!rows.length) return <EmptyBlock isAr={isAr} />;

  const net = rows.reduce((s, r) => s + r.net, 0);
  const exportData = rows.map((r, i) => ({
    '#': i + 1,
    [isAr ? 'العميل' : 'Customer']: r.customer,
    [isAr ? 'فواتير' : 'Invoices']: r.invoices,
    [isAr ? 'كمية' : 'Qty']: r.qty,
    [isAr ? 'مبيعات' : 'Sales']: r.sales,
    [isAr ? 'مرتجعات' : 'Returns']: r.returns,
    [isAr ? 'صافي' : 'Net']: r.net,
    [isAr ? 'آخر حركة' : 'Last']: r.lastDate,
  }));

  return (
    <div className="space-y-3 -mx-[8px]">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <KpiPills
          items={[
            { label: isAr ? 'العملاء' : 'Customers', value: String(rows.length), accent: true },
            { label: isAr ? 'صافي' : 'Net', value: money(net, isAr) },
          ]}
        />
        <ReportToolbar lang={lang} title={isAr ? 'مبيعات العملاء' : 'Customers'} exportData={exportData} />
      </div>
      <div className="bg-white border border-gray-200 rounded-[8px] overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[12px] font-bold text-slate-700 min-w-[860px]">
            <thead>
              <tr className="bg-[#FF6900] text-white select-none">
                <th className="px-3 py-2.5 text-center font-extrabold">#</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'العميل' : 'Customer'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'فواتير' : 'Invoices'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'كمية' : 'Qty'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'مبيعات' : 'Sales'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'مرتجعات' : 'Returns'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'صافي' : 'Net'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'آخر حركة' : 'Last'}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.key} className="bg-white hover:bg-orange-50/40 transition-colors">
                  <td className="px-3 py-2.5 text-center border border-gray-200 font-black text-[#FF6900]">{i + 1}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">{r.customer}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">{r.invoices}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200 font-black text-[#FF6900]">{r.qty}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">{r.sales.toLocaleString()}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200 text-rose-600">{r.returns.toLocaleString()}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200 font-black text-emerald-700">{r.net.toLocaleString()}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">{r.lastDate || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function TaxSummaryView({
  isAr,
  lang,
  rows,
  loading,
  error,
}: {
  isAr: boolean;
  lang: Lang;
  rows: TaxRow[];
  loading: boolean;
  error: string;
}) {
  if (loading) return <LoadingBlock isAr={isAr} />;
  if (error) return <ErrorBlock error={error} />;
  if (!rows.length) return <EmptyBlock isAr={isAr} />;

  const tax = rows.reduce((s, r) => s + r.taxAmount, 0);
  const total = rows.reduce((s, r) => s + r.total, 0);
  const exportData = rows.map((r) => ({
    [isAr ? 'الكود' : 'Code']: r.code,
    [isAr ? 'العميل' : 'Customer']: r.customer,
    [isAr ? 'الرقم الضريبي' : 'Tax ID']: r.taxId,
    'VAT %': r.taxPercent,
    VAT: r.taxAmount,
    [isAr ? 'قبل الضريبة' : 'Subtotal']: r.subtotal,
    [isAr ? 'الإجمالي' : 'Total']: r.total,
    [isAr ? 'التاريخ' : 'Date']: r.date,
  }));

  return (
    <div className="space-y-3 -mx-[8px]">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <KpiPills
          items={[
            { label: isAr ? 'الفواتير' : 'Invoices', value: String(rows.length), accent: true },
            { label: isAr ? 'الضريبة' : 'VAT', value: money(tax, isAr) },
            { label: isAr ? 'الإجمالي' : 'Total', value: money(total, isAr) },
          ]}
        />
        <ReportToolbar lang={lang} title={isAr ? 'ضريبي' : 'Tax'} exportData={exportData} />
      </div>
      <div className="bg-white border border-gray-200 rounded-[8px] overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[12px] font-bold text-slate-700 min-w-[920px]">
            <thead>
              <tr className="bg-[#FF6900] text-white select-none">
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'الكود' : 'Code'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'العميل' : 'Customer'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'الرقم الضريبي' : 'Tax ID'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">VAT %</th>
                <th className="px-3 py-2.5 text-center font-extrabold">VAT</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'قبل الضريبة' : 'Subtotal'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'الإجمالي' : 'Total'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'التاريخ' : 'Date'}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key} className="bg-white hover:bg-orange-50/40 transition-colors">
                  <td className="px-3 py-2.5 text-center border border-gray-200 text-[#2563eb] font-black">{r.code}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">{r.customer}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200 font-mono">{r.taxId}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">{r.taxPercent}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200 font-black text-[#FF6900]">{r.taxAmount.toLocaleString()}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">{r.subtotal.toLocaleString()}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200 font-black">{r.total.toLocaleString()}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">{r.date}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-orange-50 font-black text-[#0a1945]">
                <td className="px-3 py-2.5 text-center border border-gray-200" colSpan={4}>
                  {isAr ? 'الإجمالي' : 'Total'}
                </td>
                <td className="px-3 py-2.5 text-center border border-gray-200 text-[#FF6900]">{tax.toLocaleString()}</td>
                <td className="px-3 py-2.5 text-center border border-gray-200">—</td>
                <td className="px-3 py-2.5 text-center border border-gray-200 text-[#FF6900]">{total.toLocaleString()}</td>
                <td className="px-3 py-2.5 text-center border border-gray-200">—</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}

function PipelineView({
  isAr,
  lang,
  rows,
  loading,
  error,
  mode,
}: {
  isAr: boolean;
  lang: Lang;
  rows: PipelineRow[];
  loading: boolean;
  error: string;
  mode: 'quotes' | 'reservations';
}) {
  if (loading) return <LoadingBlock isAr={isAr} />;
  if (error) return <ErrorBlock error={error} />;
  if (!rows.length) return <EmptyBlock isAr={isAr} />;

  const total = rows.reduce((s, r) => s + r.total, 0);
  const converted = rows.filter((r) => r.converted && r.converted !== '—').length;
  const rate = rows.length ? (converted / rows.length) * 100 : 0;
  const exportData = rows.map((r) => ({
    [isAr ? 'الكود' : 'Code']: r.code,
    [isAr ? 'العميل' : 'Customer']: r.customer,
    [isAr ? 'الحالة' : 'Status']: r.status,
    [isAr ? 'الإجمالي' : 'Total']: r.total,
    [isAr ? (mode === 'quotes' ? 'صالح حتى' : 'الوديعة') : mode === 'quotes' ? 'Valid until' : 'Deposit']: r.extra,
    [isAr ? 'محوّل لـ' : 'Converted']: r.converted,
    [isAr ? 'التاريخ' : 'Date']: r.date,
  }));

  return (
    <div className="space-y-3 -mx-[8px]">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <KpiPills
          items={[
            { label: isAr ? 'العدد' : 'Count', value: String(rows.length), accent: true },
            { label: isAr ? 'القيمة' : 'Value', value: money(total, isAr) },
            { label: isAr ? 'محوّل' : 'Converted', value: `${converted} (${rate.toFixed(0)}%)` },
          ]}
        />
        <ReportToolbar
          lang={lang}
          title={isAr ? (mode === 'quotes' ? 'عروض' : 'حجوزات') : mode === 'quotes' ? 'Quotes' : 'Reservations'}
          exportData={exportData}
        />
      </div>
      <div className="bg-white border border-gray-200 rounded-[8px] overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[12px] font-bold text-slate-700 min-w-[900px]">
            <thead>
              <tr className="bg-[#FF6900] text-white select-none">
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'الكود' : 'Code'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'العميل' : 'Customer'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'الحالة' : 'Status'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'الإجمالي' : 'Total'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">
                  {isAr ? (mode === 'quotes' ? 'صالح حتى' : 'الوديعة') : mode === 'quotes' ? 'Valid until' : 'Deposit'}
                </th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'محوّل لـ' : 'Converted'}</th>
                <th className="px-3 py-2.5 text-center font-extrabold">{isAr ? 'التاريخ' : 'Date'}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key} className="bg-white hover:bg-orange-50/40 transition-colors">
                  <td className="px-3 py-2.5 text-center border border-gray-200 text-[#2563eb] font-black">{r.code}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">{r.customer}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">{r.status || '—'}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200 font-black text-[#FF6900]">{r.total.toLocaleString()}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">{r.extra}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">{r.converted}</td>
                  <td className="px-3 py-2.5 text-center border border-gray-200">{r.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ─── Main tab ─── */

export function SalesReportsTab({ lang = 'ar' }: { lang?: Lang; products?: any[]; customers?: any[] }) {
  const isAr = lang === 'ar';
  const [activeId, setActiveId] = useState<ReportId | null>(null);
  const [paramsOpen, setParamsOpen] = useState(false);
  const [showContent, setShowContent] = useState(false);
  const [params, setParams] = useState<ReportUiParams | null>(null);
  const [branchOptions, setBranchOptions] = useState<Array<{ id: string; label: string }>>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [invoices, setInvoices] = useState<SalesInvoiceDto[]>([]);
  const [returns, setReturns] = useState<SaleReturnDto[]>([]);
  const [quotes, setQuotes] = useState<SalesQuotationDto[]>([]);
  const [reservations, setReservations] = useState<CustomerReservationDto[]>([]);
  const [taxInvoices, setTaxInvoices] = useState<SalesInvoiceDto[]>([]);
  const [sellers, setSellers] = useState<SellerPerformanceRow[]>([]);
  const [movement, setMovement] = useState<MovementRow[]>([]);
  const [returnMovement, setReturnMovement] = useState<MovementRow[]>([]);
  const [topItems, setTopItems] = useState<TopItemRow[]>([]);
  const [paymentRows, setPaymentRows] = useState<PaymentRow[]>([]);
  const [branchRows, setBranchRows] = useState<BranchRow[]>([]);
  const [customerRows, setCustomerRows] = useState<CustomerRow[]>([]);
  const [taxRows, setTaxRows] = useState<TaxRow[]>([]);
  const [quoteRows, setQuoteRows] = useState<PipelineRow[]>([]);
  const [reservationRows, setReservationRows] = useState<PipelineRow[]>([]);

  const activeMeta = useMemo(() => REPORTS.find((r) => r.id === activeId) || null, [activeId]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const branches = await fetchBranches().catch(() => []);
        if (cancelled) return;
        setBranchOptions(
          (Array.isArray(branches) ? branches : []).map((b: any) => ({
            id: String(b.id),
            label: b.name_ar || b.name_en || b.code || String(b.id),
          })),
        );
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const loadReport = useCallback(async (reportId: ReportId, p: ReportUiParams) => {
    setLoading(true);
    setError('');
    try {
      if (reportId === 'seller-performance') {
        const rows = await fetchSellerPerformance({
          from: p.fromDate || undefined,
          to: p.toDate || undefined,
        });
        setSellers(Array.isArray(rows) ? rows : []);
        setShowContent(true);
        return;
      }

      if (reportId === 'quotations-pipeline') {
        const rows = await salesQuotationsApi.list();
        setQuoteRows(buildQuotePipeline(Array.isArray(rows) ? rows : [], p));
        setQuotes(Array.isArray(rows) ? rows : []);
        setShowContent(true);
        return;
      }

      if (reportId === 'reservations-pipeline') {
        const rows = await customerReservationsApi.list();
        setReservationRows(buildReservationPipeline(Array.isArray(rows) ? rows : [], p));
        setReservations(Array.isArray(rows) ? rows : []);
        setShowContent(true);
        return;
      }

      if (reportId === 'tax-summary') {
        const [taxList, allInv] = await Promise.all([
          taxInvoicesApi.list().catch(() => [] as SalesInvoiceDto[]),
          salesInvoicesApi.list().catch(() => [] as SalesInvoiceDto[]),
        ]);
        const merged = [
          ...(Array.isArray(taxList) ? taxList : []),
          ...(Array.isArray(allInv) ? allInv.filter((r) => r.is_tax_invoice) : []),
        ];
        const byId = new Map(merged.map((r) => [r.id, r]));
        const filtered = filterInvoices(Array.from(byId.values()), p);
        setTaxInvoices(filtered);
        setTaxRows(buildTaxRows(filtered));
        setShowContent(true);
        return;
      }

      const needReturns =
        reportId === 'sales-overview' ||
        reportId === 'sales-returns-movement' ||
        reportId === 'branch-summary' ||
        reportId === 'customer-sales';

      const [invList, retList, quoteList, resList] = await Promise.all([
        salesInvoicesApi.list(),
        needReturns ? salesReturnsApi.list().catch(() => [] as SaleReturnDto[]) : Promise.resolve([] as SaleReturnDto[]),
        reportId === 'sales-overview'
          ? salesQuotationsApi.list().catch(() => [] as SalesQuotationDto[])
          : Promise.resolve([] as SalesQuotationDto[]),
        reportId === 'sales-overview'
          ? customerReservationsApi.list().catch(() => [] as CustomerReservationDto[])
          : Promise.resolve([] as CustomerReservationDto[]),
      ]);

      const invFiltered = filterInvoices(Array.isArray(invList) ? invList : [], p);
      const retFiltered = filterReturns(Array.isArray(retList) ? retList : [], p);
      const quoteFiltered = (Array.isArray(quoteList) ? quoteList : []).filter((r) =>
        inDateRange(r.created_at, p.fromDate, p.toDate),
      );
      const resFiltered = (Array.isArray(resList) ? resList : []).filter((r) =>
        inDateRange(r.created_at, p.fromDate, p.toDate),
      );

      setInvoices(invFiltered);
      setReturns(retFiltered);
      setQuotes(quoteFiltered);
      setReservations(resFiltered);

      if (reportId === 'sales-movement') setMovement(buildMovement(invFiltered));
      if (reportId === 'sales-returns-movement') setReturnMovement(buildReturnMovement(retFiltered));
      if (reportId === 'top-sold-items') setTopItems(buildTopItems(invFiltered));
      if (reportId === 'payment-mix') setPaymentRows(buildPaymentRows(invFiltered));
      if (reportId === 'branch-summary') setBranchRows(buildBranchRows(invFiltered, retFiltered));
      if (reportId === 'customer-sales') setCustomerRows(buildCustomerRows(invFiltered, retFiltered));
      if (reportId === 'sales-overview') {
        const taxOnly = invFiltered.filter((r) => r.is_tax_invoice || num(r.tax_amount) > 0);
        setTaxInvoices(taxOnly);
      }

      setShowContent(true);
    } catch (e) {
      setError(e instanceof ApiRequestError ? e.message : e instanceof Error ? e.message : String(e));
      setShowContent(true);
    } finally {
      setLoading(false);
    }
  }, []);

  const openCard = (id: ReportId) => {
    setActiveId(id);
    setParams(null);
    setParamsOpen(true);
    setShowContent(false);
    setError('');
  };

  const handleParamsSubmit = (p: ReportUiParams) => {
    if (!activeId) return;
    setParams(p);
    setParamsOpen(false);
    void loadReport(activeId, p);
  };

  const resetAll = () => {
    setActiveId(null);
    setParamsOpen(false);
    setShowContent(false);
    setParams(null);
    setError('');
    setInvoices([]);
    setReturns([]);
    setMovement([]);
    setReturnMovement([]);
    setTopItems([]);
    setSellers([]);
    setPaymentRows([]);
    setBranchRows([]);
    setCustomerRows([]);
    setTaxRows([]);
    setQuoteRows([]);
    setReservationRows([]);
  };

  const renderContent = () => {
    if (!activeId) return null;
    switch (activeId) {
      case 'sales-overview':
        return (
          <OverviewView
            isAr={isAr}
            lang={lang}
            invoices={invoices}
            returns={returns}
            quotes={quotes}
            reservations={reservations}
            taxRows={taxInvoices}
            loading={loading}
            error={error}
          />
        );
      case 'sales-movement':
        return (
          <MovementTableView isAr={isAr} lang={lang} rows={movement} loading={loading} error={error} />
        );
      case 'sales-returns-movement':
        return (
          <MovementTableView
            isAr={isAr}
            lang={lang}
            rows={returnMovement}
            loading={loading}
            error={error}
            returnsMode
          />
        );
      case 'top-sold-items':
        return <TopSoldView isAr={isAr} lang={lang} rows={topItems} loading={loading} error={error} />;
      case 'seller-performance':
        return <SellerView isAr={isAr} lang={lang} rows={sellers} loading={loading} error={error} />;
      case 'payment-mix':
        return <PaymentMixView isAr={isAr} lang={lang} rows={paymentRows} loading={loading} error={error} />;
      case 'branch-summary':
        return <BranchSummaryView isAr={isAr} lang={lang} rows={branchRows} loading={loading} error={error} />;
      case 'customer-sales':
        return <CustomerSalesView isAr={isAr} lang={lang} rows={customerRows} loading={loading} error={error} />;
      case 'tax-summary':
        return <TaxSummaryView isAr={isAr} lang={lang} rows={taxRows} loading={loading} error={error} />;
      case 'quotations-pipeline':
        return (
          <PipelineView isAr={isAr} lang={lang} rows={quoteRows} loading={loading} error={error} mode="quotes" />
        );
      case 'reservations-pipeline':
        return (
          <PipelineView
            isAr={isAr}
            lang={lang}
            rows={reservationRows}
            loading={loading}
            error={error}
            mode="reservations"
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className={cn('space-y-6 flex-1 font-sans', isAr && 'rtl font-[Cairo]')} dir={isAr ? 'rtl' : 'ltr'}>
      {paramsOpen && activeMeta && (
        <SalesReportParamsPopup
          lang={lang}
          reportTitle={isAr ? activeMeta.titleAr : activeMeta.titleEn}
          branchOptions={branchOptions}
          initial={params}
          onClose={() => {
            setParamsOpen(false);
            if (!showContent) setActiveId(null);
          }}
          onSubmit={handleParamsSubmit}
        />
      )}

      <div className="bg-white shadow-sm border border-gray-300 rounded-[12px] h-[76px] pt-[9px] pb-[9px] px-[10px] my-0 -mx-[8px]">
        <div className="flex items-center justify-between h-full gap-4">
          <div className="space-y-0.5 overflow-hidden text-left rtl:text-right min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate">
              <FileBarChart2 className="w-5 h-5 text-orange-500 shrink-0" />
              <span className="truncate">
                {showContent && activeMeta
                  ? isAr
                    ? activeMeta.titleAr
                    : activeMeta.titleEn
                  : isAr
                    ? 'تقارير المبيعات'
                    : 'Sales Reports'}
              </span>
              {loading && <Loader2 className="w-4 h-4 animate-spin text-orange-500" />}
            </h2>
            <p className="text-[10px] sm:text-xs text-slate-500 truncate">
              {showContent && activeMeta
                ? isAr
                  ? activeMeta.descAr
                  : activeMeta.descEn
                : isAr
                  ? 'تقارير مفصّلة وذكية لكل تفاصيل المبيعات والمرتجعات والدفع والضرائب'
                  : 'Detailed smart reports for sales, returns, payments, tax and pipelines'}
            </p>
          </div>
          {activeId && (
            <div className="flex flex-col items-stretch gap-1.5 shrink-0 min-w-[150px] h-[70px]">
              <button
                type="button"
                onClick={resetAll}
                className="px-4 h-[32px] flex items-center justify-center gap-2 border border-red-200 text-red-500 bg-red-50/50 hover:bg-red-50 rounded-[8px] text-[12px] font-black transition cursor-pointer mt-[2px] -mb-[2px]"
              >
                <ChevronLeft size={14} strokeWidth={2.5} />
                <span className="whitespace-nowrap">{isAr ? 'الغاء ورجوع' : 'Cancel & Return'}</span>
              </button>
              {showContent && (
                <button
                  type="button"
                  onClick={() => setParamsOpen(true)}
                  className="px-4 h-[32px] flex items-center justify-center bg-[#FF6900] text-white hover:bg-[#e05d00] rounded-[8px] text-[12px] font-black transition cursor-pointer shadow-sm -mt-[1px]"
                >
                  <span className="whitespace-nowrap">{isAr ? 'عرض معاملات التقرير' : 'Report Parameters'}</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="mt-8 flex-1">
        {showContent && activeId ? (
          renderContent()
        ) : (
          <div className="-mx-[8px]">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {REPORTS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => openCard(r.id)}
                  className="bg-white border border-gray-300 hover:border-orange-300 rounded-[8px] p-5 text-left rtl:text-right flex items-start gap-4 transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md hover:-translate-y-0.5 group"
                >
                  <div className="p-3 bg-orange-50 text-orange-500 rounded-[8px] shrink-0 group-hover:bg-orange-500 group-hover:text-white transition-colors">
                    <r.icon size={24} />
                  </div>
                  <div className="space-y-1 flex-1 min-w-0">
                    <h4 className="text-sm font-black text-[#0a1945] truncate">{isAr ? r.titleAr : r.titleEn}</h4>
                    <p className="text-[11px] text-slate-500 leading-relaxed font-medium whitespace-normal line-clamp-2">
                      {isAr ? r.descAr : r.descEn}
                    </p>
                  </div>
                  <PieChart size={16} className="text-slate-300 shrink-0 mt-1 opacity-0 group-hover:opacity-100 transition" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
