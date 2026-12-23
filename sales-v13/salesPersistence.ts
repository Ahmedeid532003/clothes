/**
 * Bridge Studio sales canvas ↔ sales invoices API.
 */
import {
  salesInvoicesApi,
  salesQuotationsApi,
  customerReservationsApi,
  type SalesInvoiceDto,
} from '@/lib/api/sales';
import { fetchProducts } from '@/lib/api/inventory';
import { cashShiftsApi } from '@/lib/api/accounting';
import { fetchBranches } from '@/lib/api/branches';
import { productDtoToCanvas } from '@/lib/canvas/productPersistence';

export type CanvasSalesInvoice = Record<string, any>;

function paymentLabel(method: string): string {
  const m = String(method || '').toLowerCase();
  if (m.includes('card') || m.includes('visa') || m.includes('بطاقة')) return 'بطاقة';
  if (m.includes('wallet') || m.includes('محفظ')) return 'محفظة';
  if (m.includes('credit') || m.includes('اجل') || m.includes('آجل')) return 'اجل';
  if (m.includes('installment') || m.includes('تقسيط')) return 'تقسيط';
  return 'نقدي';
}

function paymentMethodToApi(label: string): string {
  const raw = String(label || '').toLowerCase();
  if (raw.includes('بطاقة') || raw.includes('card') || raw.includes('visa')) return 'card';
  if (raw.includes('محفظ') || raw.includes('wallet')) return 'wallet';
  if (raw.includes('اجل') || raw.includes('آجل') || raw.includes('credit')) return 'credit';
  if (raw.includes('تقسيط') || raw.includes('installment')) return 'installment';
  return 'cash';
}

export function salesDtoToCanvas(inv: SalesInvoiceDto): CanvasSalesInvoice {
  const itemsCount = (inv.lines || []).reduce((s, l) => s + (Number(l.quantity) || 0), 0);
  return {
    id: inv.id,
    apiId: inv.id,
    invoiceNo: inv.code,
    customerName: inv.customer_name || 'عميل نقدي',
    customerId: inv.customer || '',
    invoiceDate: (inv as any).created_at?.slice?.(0, 10) || new Date().toISOString().slice(0, 10),
    itemsCount,
    totalAmount: Number((inv as any).total || inv.subtotal || 0),
    paidAmount: Number((inv as any).total || 0),
    remainingAmount: 0,
    paymentMethod: paymentLabel((inv as any).payment_method || 'cash'),
    paymentStatus: 'paid',
    deliveryStatus: 'delivered',
    username: (inv as any).created_by_name || '',
    branch: (inv as any).branch_name || '',
    items: (inv.lines || []).map((l) => ({
      productId: l.variant || '',
      variantId: l.variant || '',
      name: l.product_name,
      productName: l.product_name,
      qty: Number(l.quantity) || 0,
      sellPrice: Number(l.unit_price) || 0,
      price: Number(l.unit_price) || 0,
      total: Number(l.line_total) || 0,
    })),
  };
}

export async function loadCanvasSalesInvoices(): Promise<CanvasSalesInvoice[]> {
  const rows = await salesInvoicesApi.list();
  return rows.map(salesDtoToCanvas);
}

export async function loadCanvasSalesProducts(): Promise<Record<string, any>[]> {
  const rows = await fetchProducts();
  return rows.map((p) => {
    const canvas = productDtoToCanvas(p);
    const firstVariant = (p.variants || [])[0];
    return {
      ...canvas,
      nameAr: canvas.nameAr,
      nameEn: canvas.nameEn,
      variantId: firstVariant?.id || '',
      variants: p.variants || [],
    };
  });
}

/** Open cash shift if required — same path as POS / new sales invoice. */
export async function ensureOpenCashShift(): Promise<void> {
  const open = await cashShiftsApi.myOpen();
  if (open) return;
  const opts = await cashShiftsApi.openOptions();
  if (opts.open_shift) return;
  if (!opts.can_open) {
    throw new Error(opts.block_reason || 'يجب فتح وردية قبل إنشاء فاتورة بيع');
  }
  const branch = opts.branches?.[0];
  const treasury = opts.treasuries?.[0];
  if (!branch || !treasury) {
    throw new Error('لا يمكن فتح وردية — لا يوجد فرع/خزينة');
  }
  // Ensure branch header for subsequent sale create
  if (!localStorage.getItem('active_branch_id')) {
    localStorage.setItem('active_branch_id', branch.id);
  }
  await cashShiftsApi.open({
    branch: branch.id,
    treasury: treasury.id,
    opening_balance: '0',
  });
}

async function ensureOpenShift(): Promise<void> {
  await ensureOpenCashShift();
}

/**
 * Convert quotation → completed sales invoice (stock + payments + JE),
 * then return canvas row for فواتير المبيعات.
 */
export async function convertQuotationToCanvasInvoice(
  quotationId: string,
): Promise<CanvasSalesInvoice> {
  if (!localStorage.getItem('active_branch_id')) {
    const branches = await fetchBranches();
    if (branches[0]) localStorage.setItem('active_branch_id', branches[0].id);
  }
  await ensureOpenCashShift();
  const sale = await salesQuotationsApi.convert(quotationId);
  return salesDtoToCanvas(sale);
}

/** Convert customer reservation → completed sale (deposit applied) for فواتير المبيعات. */
export async function convertReservationToCanvasInvoice(
  reservationId: string,
): Promise<CanvasSalesInvoice> {
  if (!localStorage.getItem('active_branch_id')) {
    const branches = await fetchBranches();
    if (branches[0]) localStorage.setItem('active_branch_id', branches[0].id);
  }
  await ensureOpenCashShift();
  const sale = await customerReservationsApi.convert(reservationId);
  return salesDtoToCanvas(sale);
}

async function resolveDefaultSellerId(): Promise<string | undefined> {
  try {
    const { fetchMe } = await import('@/lib/api/auth');
    const me = await fetchMe();
    return me?.user?.id ? String(me.user.id) : undefined;
  } catch {
    return undefined;
  }
}

async function resolveLines(items: any[]): Promise<Record<string, unknown>[]> {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('أضف صنفاً واحداً على الأقل للبيع');
  }
  const products = await fetchProducts();
  const defaultSeller = await resolveDefaultSellerId();
  const lines: Record<string, unknown>[] = [];
  for (const item of items) {
    const qty = Number(item.qty || item.quantity || 1);
    const lineTotal = Number(item.total);
    const sell = Number(item.sellPrice ?? item.price ?? item.unit_price ?? 0);
    const discountValue = Number(item.discountValue) || 0;
    const discount =
      item.discountType === '%'
        ? (sell * qty * discountValue) / 100
        : discountValue;
    const unitPrice =
      lineTotal > 0 && qty > 0
        ? lineTotal / qty
        : Math.max(0, sell - (qty > 0 ? discount / qty : 0));
    let variantId = String(item.variantId || item.variant || '').trim();
    if (!variantId || variantId.length < 30) {
      const productId = String(item.productId || item.id || '').trim();
      const product =
        products.find((p) => p.id === productId) ||
        products.find((p) => p.code === productId || p.barcode === item.barcode);
      const first = product?.variants?.[0];
      if (!first?.id) {
        throw new Error(
          `الصنف «${item.name || item.productName || productId}» يحتاج variant على الخادم`,
        );
      }
      variantId = first.id;
    }
    const line: Record<string, unknown> = {
      variant: variantId,
      quantity: String(qty),
      unit_price: String(unitPrice),
      discount_percent: '0',
    };
    const seller = String(item.sellerId || item.seller || defaultSeller || '').trim();
    if (seller) line.seller = seller;
    lines.push(line);
  }
  return lines;
}

export async function persistCanvasSalesInvoice(
  canvas: CanvasSalesInvoice,
): Promise<CanvasSalesInvoice> {
  if (!localStorage.getItem('active_branch_id')) {
    const branches = await fetchBranches();
    if (branches[0]) localStorage.setItem('active_branch_id', branches[0].id);
  }
  await ensureOpenShift();
  const lines = await resolveLines(canvas.items || []);
  const payload: Record<string, unknown> = {
    payment_method: paymentMethodToApi(String(canvas.paymentMethod || 'نقدي')),
    notes: String(canvas.notes || ''),
    discount_amount: String(Number(canvas.discountAmount || 0) || 0),
    lines,
  };
  let customerId = String(canvas.customerId || canvas.customerApiId || '').trim();
  if (customerId.length < 30) {
    const name = String(canvas.customerName || '').trim();
    if (name) {
      try {
        const { customersApi } = await import('@/lib/api/customers');
        const list = await customersApi.list();
        const hit = list.find(
          (c) =>
            c.name_ar === name ||
            c.name_en === name ||
            c.code === name ||
            c.phone === name,
        );
        if (hit) customerId = hit.id;
      } catch {
        /* keep empty for cash walk-in */
      }
    }
  }
  const paymentMethod = String(payload.payment_method || 'cash');
  if ((paymentMethod === 'credit' || paymentMethod === 'installment') && customerId.length < 30) {
    throw new Error('اختر عميلاً مسجلاً في النظام للبيع الآجل أو التقسيط');
  }
  if (customerId.length >= 30) {
    payload.customer = customerId;
  }
  if (paymentMethod === 'installment') {
    const planId = String(canvas.installmentPlanId || canvas.installment_plan || '').trim();
    if (planId.length < 30) {
      throw new Error('اختر نظام التقسيط من الأنظمة المسجلة في النظام');
    }
    payload.installment_plan = planId;
    if (canvas.downPaymentAmount != null && canvas.downPaymentAmount !== '') {
      payload.down_payment_amount = String(Number(canvas.downPaymentAmount) || 0);
    }
    const months = Number(canvas.numInstallments || canvas.num_installments || 0);
    if (months > 0) payload.num_installments = months;
  }
  const created = await salesInvoicesApi.create(payload);
  return salesDtoToCanvas(created);
}
