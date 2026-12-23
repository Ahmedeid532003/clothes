/**
 * Bridge Studio purchases canvas ↔ purchases API (create + receive).
 */
import {
  createPurchaseInvoice,
  deletePurchaseInvoice,
  fetchPurchaseInvoices,
  receivePurchaseInvoice,
  type PurchaseInvoiceDto,
} from '@/lib/api/purchases';
import {
  createPurchaseOrder,
  deletePurchaseOrder,
  fetchPurchaseOrders,
  type PurchaseOrderDto,
} from '@/lib/api/purchaseOrders';
import { shippingCompaniesApi, type ShippingCompanyDto } from '@/lib/api/shipping';

import {
  colorsApi,
  fetchProducts,
  fetchSeasons,
  fetchSuppliers,
  fetchWarehouses,
  sizesApi,
  syncProductVariants,
  type ProductDto,
} from '@/lib/api/inventory';
import { fetchBranches } from '@/lib/api/branches';
import { productDtoToCanvas } from '@/lib/canvas/productPersistence';
import { supplierDtoToCanvas, type CanvasSupplier } from '@/suppliers-v13/supplierPersistence';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function findProductForLine(products: ProductDto[], item: any): ProductDto | undefined {
  const productId = String(item.productId || item.id || '').trim();
  const barcode = String(item.barcode || '').trim();
  const name = String(item.description || item.productName || item.nameAr || item.name || '').trim();
  return (
    products.find((p) => p.id === productId) ||
    products.find((p) => productId && (p.code === productId || p.barcode === productId)) ||
    products.find((p) => barcode && (p.barcode === barcode || p.code === barcode)) ||
    products.find(
      (p) =>
        name &&
        (p.name_ar === name ||
          p.name_en === name ||
          String(p.name_ar || '').trim() === name ||
          String(p.name_en || '').trim() === name),
    )
  );
}

function matchCatalogId(
  rows: Array<{ id: string; code?: string; name_ar?: string; name_en?: string }>,
  raw: unknown,
): string | null {
  const value = String(raw || '').trim();
  if (!value) return null;
  if (UUID_RE.test(value)) {
    const byId = rows.find((r) => r.id === value);
    return byId?.id || null;
  }
  const lower = value.toLowerCase();
  const hit = rows.find(
    (r) =>
      String(r.code || '').toLowerCase() === lower ||
      String(r.name_ar || '').trim() === value ||
      String(r.name_en || '').trim().toLowerCase() === lower,
  );
  return hit?.id || null;
}

type SizeColorCache = {
  sizes: Awaited<ReturnType<typeof sizesApi.list>>;
  colors: Awaited<ReturnType<typeof colorsApi.list>>;
};

async function ensureProductVariant(
  product: ProductDto,
  item: any,
  cache?: SizeColorCache,
): Promise<{ product: ProductDto; variantId: string }> {
  const existing = product.variants?.[0];
  if (existing?.id) return { product, variantId: existing.id };

  const sizes = cache?.sizes || (await sizesApi.list());
  const colors = cache?.colors || (await colorsApi.list());
  if (cache) {
    cache.sizes = sizes;
    cache.colors = colors;
  }
  if (!sizes.length || !colors.length) {
    throw new Error(
      `الصنف «${product.name_ar || product.code}» يحتاج مقاس ولون — عرّف المقاسات والألوان من إعداد المخزون أولاً`,
    );
  }

  const sizeId =
    matchCatalogId(sizes, item.sizeId) ||
    matchCatalogId(sizes, item.sizeName) ||
    matchCatalogId(sizes, item.size) ||
    sizes[0].id;
  const colorId =
    matchCatalogId(colors, item.colorId) ||
    matchCatalogId(colors, item.colorName) ||
    matchCatalogId(colors, item.color) ||
    colors[0].id;

  const refreshed = await syncProductVariants(product.id, [sizeId], [colorId]);
  const variantId = refreshed.variants?.[0]?.id;
  if (!variantId) {
    throw new Error(
      `تعذر إنشاء مقاس/لون للصنف «${product.name_ar || product.code}» على الخادم`,
    );
  }
  return { product: refreshed, variantId };
}

export type CanvasPurchaseInvoice = Record<string, any>;

/** Live suppliers for purchase invoice picker (same Turso rows as بيانات الموردين). */
export async function loadCanvasPurchaseSuppliers(): Promise<CanvasSupplier[]> {
  const list = await fetchSuppliers();
  return (Array.isArray(list) ? list : []).map(supplierDtoToCanvas);
}

function paymentLabel(method: string, lang: 'ar' | 'en' = 'ar'): string {
  if (method === 'cash') return lang === 'ar' ? 'نقدي' : 'Cash';
  return lang === 'ar' ? 'اجل' : 'Credit';
}

function paymentMethodToApi(label: string): 'cash' | 'credit' {
  const raw = String(label || '').trim().toLowerCase();
  // Mixed cash+credit invoices stay on supplier credit in GL; cash portion is tracked separately.
  if (raw.includes('اجل') && (raw.includes('نقد') || raw.includes('cash'))) return 'credit';
  if (raw.includes('+')) return 'credit';
  if (raw === 'نقدى' || raw === 'نقدي' || raw === 'نقد' || raw === 'cash') return 'cash';
  if (raw.includes('نقد') || raw.includes('cash')) return 'cash';
  return 'credit';
}

export function purchaseDtoToCanvas(inv: PurchaseInvoiceDto): CanvasPurchaseInvoice {
  const itemsCount = (inv.lines || []).reduce((s, l) => s + (Number(l.quantity) || 0), 0);
  return {
    id: inv.id,
    apiId: inv.id,
    invoiceNo: inv.code,
    /** Aliases used by purchase-return list columns */
    returnNo: inv.code,
    supplierName: inv.supplier_name,
    supplierId: inv.supplier,
    invoiceDate: inv.invoice_date,
    returnDate: inv.invoice_date,
    itemsCount,
    totalAmount: Number(inv.total) || 0,
    paymentMethod: paymentLabel(inv.payment_method),
    username: inv.created_by_name || '',
    branch: inv.branch_name || inv.warehouse_name || '',
    warehouseId: inv.warehouse,
    seasonId: inv.season,
    season: inv.season_name || '',
    status: inv.status,
    notes: inv.notes || '',
    sourceInvoiceId: inv.source_invoice || null,
    returnReason: inv.return_reason || '',
    items: (inv.lines || []).map((l) => ({
      productId: l.variant,
      variantId: l.variant,
      description: l.product_name,
      productName: l.product_name,
      barcode: l.product_code,
      qty: Number(l.quantity) || 0,
      buyPrice: Number(l.unit_cost) || 0,
      costPrice: Number(l.unit_cost) || 0,
      total: Number(l.line_total) || 0,
      sizeName: l.size_name,
      colorName: l.color_name,
    })),
  };
}

export async function loadCanvasPurchaseInvoices(): Promise<CanvasPurchaseInvoice[]> {
  const rows = await fetchPurchaseInvoices('purchase');
  return rows.map(purchaseDtoToCanvas);
}

export async function loadCanvasPurchaseProducts(): Promise<Record<string, any>[]> {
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

async function resolveMasters(canvas: CanvasPurchaseInvoice) {
  const [suppliers, seasons, warehouses, branches] = await Promise.all([
    fetchSuppliers(),
    fetchSeasons(),
    fetchWarehouses(),
    fetchBranches(),
  ]);

  // Never use canvas.apiId here — that is the invoice id, not the supplier.
  let supplierId = String(canvas.supplierId || canvas.supplierApiId || '').trim();
  if (!UUID_RE.test(supplierId)) {
    const name = String(canvas.supplierName || '').trim();
    const hit = suppliers.find(
      (s) =>
        s.id === supplierId ||
        s.code === supplierId ||
        s.name_ar === name ||
        s.name_en === name ||
        String(s.name_ar || '').trim() === name ||
        String(s.name_en || '').trim() === name,
    );
    if (!hit) throw new Error('حدد مورداً صالحاً من قائمة الموردين المحفوظة');
    supplierId = hit.id;
  }

  const seasonName = String(canvas.season || '').trim();
  const season =
    seasons.find((s) => s.id === canvas.seasonId) ||
    seasons.find(
      (s) =>
        s.name_ar === seasonName ||
        s.name_en === seasonName ||
        s.code === seasonName ||
        s.id === seasonName,
    ) ||
    seasons.find((s) => s.is_current && s.is_open) ||
    seasons.find((s) => s.is_open) ||
    seasons[0];
  if (!season) throw new Error('لا يوجد موسم مفتوح — أعد تحميل الصفحة');

  const branchHint = String(canvas.branchId || '').trim();
  const branch =
    (UUID_RE.test(branchHint) && branches.find((b) => b.id === branchHint)) ||
    branches.find(
      (b) =>
        b.name_ar === String(canvas.branch || '').trim() ||
        b.name_en === String(canvas.branch || '').trim() ||
        b.code === String(canvas.branch || '').trim(),
    ) ||
    branches[0];

  const warehouse =
    (UUID_RE.test(String(canvas.warehouseId || '')) &&
      warehouses.find((w) => w.id === canvas.warehouseId)) ||
    (branch &&
      warehouses.find(
        (w) => String(w.primary_branch || '') === String(branch.id),
      )) ||
    (branch &&
      warehouses.find((w) => w.id === branch.sale_warehouse_id)) ||
    warehouses.find(
      (w) =>
        w.name_ar === String(canvas.branch || '').trim() ||
        w.name_en === String(canvas.branch || '').trim() ||
        w.code === String(canvas.branch || '').trim(),
    ) ||
    warehouses.find((w) => w.is_sale_outlet) ||
    warehouses[0];
  if (!warehouse) throw new Error('لا يوجد مخزن — أعد تحميل الصفحة');

  return { supplierId, seasonId: season.id, warehouseId: warehouse.id, branchId: branch?.id || null };
}

async function resolveLines(items: any[]): Promise<Record<string, unknown>[]> {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('أضف صنفاً واحداً على الأقل للفاتورة');
  }
  let products = await fetchProducts();
  const sizeColorCache: SizeColorCache = { sizes: [], colors: [] };
  // Prefetch size/color catalogs once (avoids N+1 on ensureProductVariant).
  const needsVariant = items.some((item) => !UUID_RE.test(String(item.variantId || item.variant || '').trim()));
  if (needsVariant) {
    const [sizes, colors] = await Promise.all([sizesApi.list(), colorsApi.list()]);
    sizeColorCache.sizes = sizes;
    sizeColorCache.colors = colors;
  }

  const resolved = await Promise.all(
    items.map(async (item) => {
      const qty = Number(item.qty || item.quantity || 1);
      const unitCost = Number(item.buyPrice ?? item.costPrice ?? item.price ?? item.unit_cost ?? 0);
      let variantId = String(item.variantId || item.variant || '').trim();
      if (!UUID_RE.test(variantId)) {
        const product = findProductForLine(products, item);
        if (!product) {
          throw new Error(
            `الصنف «${item.description || item.productName || item.productId || ''}» غير موجود على الخادم — احفظه من الأصناف أولاً`,
          );
        }
        const ensured = await ensureProductVariant(product, item, sizeColorCache);
        variantId = ensured.variantId;
        products = products.map((p) => (p.id === ensured.product.id ? ensured.product : p));
      }
      const lineGross = qty * unitCost;
      const discRaw = Number(item.discountValue || 0) || 0;
      const discAmt =
        item.discountType === '%'
          ? (lineGross * discRaw) / 100
          : discRaw;
      const discountPercent =
        lineGross > 0 && discAmt > 0 ? Number(((discAmt / lineGross) * 100).toFixed(4)) : 0;
      return {
        variant: variantId,
        quantity: String(qty),
        unit_cost: String(unitCost),
        discount_percent: String(discountPercent),
        tax_percent: '0',
      };
    }),
  );
  return resolved;
}

export async function persistCanvasPurchaseInvoice(
  canvas: CanvasPurchaseInvoice,
  opts: { receive?: boolean; type?: 'purchase' | 'return' } = { receive: true },
): Promise<CanvasPurchaseInvoice> {
  const masters = await resolveMasters(canvas);
  const lines = await resolveLines(canvas.items || []);
  const invoiceType = opts.type === 'return' ? 'return' : 'purchase';
  const payload: Record<string, unknown> = {
    supplier: masters.supplierId,
    season: masters.seasonId,
    warehouse: masters.warehouseId,
    branch: masters.branchId,
    invoice_date: canvas.invoiceDate || canvas.returnDate || new Date().toISOString().slice(0, 10),
    notes: String(canvas.notes || canvas.supplierInvoiceNo || ''),
    // Header discount only (line discounts go on lines). Avoid `||` so 0 stays 0.
    discount_amount: String(Number(canvas.invoiceDiscountTotal ?? 0) || 0),
    payment_method: paymentMethodToApi(String(canvas.paymentMethod || 'اجل')),
    lines,
  };
  if (invoiceType === 'return') {
    const sourceId = String(canvas.sourceInvoiceId || canvas.source_invoice || '').trim();
    if (sourceId && sourceId.length >= 30) payload.source_invoice = sourceId;
    payload.return_reason =
      String(canvas.returnReason || canvas.return_reason || '').trim() || 'other';
    const ship = String(canvas.shippingCompany || '').trim();
    const track = String(canvas.trackingNumber || '').trim();
    if (ship || track) {
      payload.notes = [payload.notes, ship && `شحن: ${ship}`, track && `تتبع: ${track}`]
        .filter(Boolean)
        .join(' | ');
    }
  }

  let created = await createPurchaseInvoice(invoiceType, payload);
  if (opts.receive !== false && created.status === 'draft') {
    created = await receivePurchaseInvoice(created.id);
  }
  return purchaseDtoToCanvas(created);
}

export async function loadCanvasPurchaseReturns(): Promise<CanvasPurchaseInvoice[]> {
  const rows = await fetchPurchaseInvoices('return');
  return rows.map(purchaseDtoToCanvas);
}

export async function removeCanvasPurchaseInvoice(rowOrId: CanvasPurchaseInvoice | string): Promise<void> {
  const id =
    typeof rowOrId === 'string'
      ? rowOrId
      : String(rowOrId.apiId || rowOrId.id || '');
  if (!id || id.length < 30) return;
  await deletePurchaseInvoice(id);
}

export type CanvasPurchaseOrder = Record<string, any>;
export type CanvasShippingCompany = Record<string, any>;

function purchaseOrderDtoToCanvas(o: PurchaseOrderDto): CanvasPurchaseOrder {
  const statusMap: Record<string, string> = {
    draft: 'مسودة',
    sent: 'مُرسل',
    partial: 'مستلم جزئياً',
    received: 'مكتمل',
    cancelled: 'ملغى',
  };
  const lines = o.lines || [];
  const orderValue = lines.reduce(
    (sum, ln) => sum + (Number(ln.quantity_ordered) || 0) * (Number(ln.unit_price) || 0),
    0,
  );
  const created = String(o.created_at || '').slice(0, 10);
  return {
    id: o.id,
    apiId: o.id,
    code: o.code,
    name: o.supplier_name || o.code,
    barcode: created,
    createdAt: created,
    costPrice: orderValue,
    status: statusMap[o.status] || o.status_label || o.status,
    groupId:
      o.status === 'received'
        ? 'completed'
        : o.status === 'sent' || o.status === 'partial'
          ? 'pending'
          : 'under_request',
    supplierId: o.supplier_id,
    supplierName: o.supplier_name,
    supplierPhone: o.supplier_whatsapp || '',
    supplierWhatsapp: o.supplier_whatsapp || '',
    seasonId: o.season_id,
    notes: o.notes || '',
    components: lines.map((ln) => ({
      productId: ln.product_id,
      productName: ln.product_name,
      barcode: ln.product_code || '',
      description: ln.product_description || ln.product_name,
      brand: ln.brand_name || '',
      qty: Number(ln.quantity_ordered) || 0,
      costPrice: Number(ln.unit_price) || 0,
    })),
  };
}

export async function loadCanvasPurchaseOrders(): Promise<CanvasPurchaseOrder[]> {
  const rows = await fetchPurchaseOrders();
  const phones = new Map<string, string>();
  try {
    const suppliers = await fetchSuppliers();
    for (const s of Array.isArray(suppliers) ? suppliers : []) {
      const phone = String(s.whatsapp || s.phone || '').trim();
      if (s.id && phone) phones.set(String(s.id), phone);
    }
  } catch {
    /* orders still list even if supplier phones fail */
  }
  return rows
    .filter((o) => o.status !== 'cancelled')
    .map((o) => {
      const canvas = purchaseOrderDtoToCanvas(o);
      if (!canvas.supplierPhone) {
        const phone = phones.get(String(o.supplier_id)) || '';
        canvas.supplierPhone = phone;
        canvas.supplierWhatsapp = phone;
      }
      return canvas;
    });
}

export async function persistCanvasPurchaseOrder(
  canvas: CanvasPurchaseOrder,
): Promise<CanvasPurchaseOrder> {
  const comps = Array.isArray(canvas.components) ? canvas.components : [];
  if (!comps.length) throw new Error('أضف صنفاً واحداً على الأقل لأمر الشراء');

  let supplierId = String(canvas.supplierId || '').trim();
  if (!UUID_RE.test(supplierId)) {
    const suppliers = await fetchSuppliers();
    const name = String(canvas.supplierName || canvas.name || '').trim();
    const hit = suppliers.find(
      (s) => s.id === supplierId || s.name_ar === name || s.name_en === name || s.code === supplierId,
    );
    supplierId = hit?.id || '';
  }
  if (!UUID_RE.test(supplierId)) {
    const catalog = await fetchProducts();
    for (const c of comps) {
      const p = catalog.find((x) => x.id === c.productId || x.code === c.productId);
      if (p?.supplier) {
        supplierId = String(p.supplier);
        break;
      }
    }
  }
  if (!UUID_RE.test(supplierId)) {
    throw new Error('حدد مورداً لأمر الشراء (من بيانات الأصناف أو الحقل)');
  }

  const lines = comps.map((c: any) => ({
    product_id: String(c.productId),
    quantity_ordered: String(Number(c.qty) || 1),
    unit_price: String(Number(c.costPrice) || 0),
  }));

  const created = await createPurchaseOrder({
    supplier: supplierId,
    season: canvas.seasonId || undefined,
    code: canvas.code || undefined,
    notes: canvas.notes || '',
    lines,
  });
  return purchaseOrderDtoToCanvas(created);
}

export async function removeCanvasPurchaseOrder(id: string): Promise<void> {
  if (!UUID_RE.test(String(id || ''))) return;
  await deletePurchaseOrder(String(id));
}

function shippingDtoToCanvas(row: ShippingCompanyDto): CanvasShippingCompany {
  return {
    id: row.id,
    code: row.code,
    name: row.name_ar || row.name_en,
    nameAr: row.name_ar,
    nameEn: row.name_en,
    phone: row.phone,
    barcode: row.phone,
    contactPerson: row.contact_person,
    sellPrice: Number(row.sell_price) || 0,
    coverage: row.coverage,
    groupId: row.coverage,
    status: row.is_active ? 'active' : 'inactive',
    address: row.address,
    notes: row.notes,
  };
}

export async function loadCanvasShippingCompanies(): Promise<CanvasShippingCompany[]> {
  const rows = await shippingCompaniesApi.list();
  return rows.filter((r) => r.is_active).map(shippingDtoToCanvas);
}

export async function persistCanvasShippingCompany(
  canvas: CanvasShippingCompany,
  isNew: boolean,
): Promise<CanvasShippingCompany> {
  const payload = {
    code: canvas.code,
    name_ar: canvas.nameAr || canvas.name || 'شركة شحن',
    name_en: canvas.nameEn || canvas.name || '',
    phone: canvas.phone || canvas.barcode || '',
    contact_person: canvas.contactPerson || '',
    coverage: canvas.coverage || canvas.groupId || '',
    address: canvas.address || '',
    notes: canvas.notes || '',
    sell_price: String(Number(canvas.sellPrice) || 0),
    is_active: canvas.status !== 'inactive',
  };
  const saved =
    isNew || !UUID_RE.test(String(canvas.id || ''))
      ? await shippingCompaniesApi.create(payload)
      : await shippingCompaniesApi.update(String(canvas.id), payload);
  return shippingDtoToCanvas(saved);
}

export async function removeCanvasShippingCompany(id: string): Promise<void> {
  if (!UUID_RE.test(String(id || ''))) return;
  await shippingCompaniesApi.remove(String(id));
}
