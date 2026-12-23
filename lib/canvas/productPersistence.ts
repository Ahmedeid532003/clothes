/**
 * Bridge Studio product canvas rows ↔ inventory API.
 * No UI changes — list/create/update/delete only.
 */
import {
  colorsApi,
  createCompositeProduct,
  createProduct,
  deleteCompositeProduct,
  deleteProduct,
  fetchCompositeProducts,
  fetchProducts,
  fetchStockBalances,
  sizesApi,
  syncProductVariants,
  updateCompositeProduct,
  updateProduct,
  uploadProductImages,
  type CatalogItem,
  type CompositeProductDto,
  type ProductDto,
  type StockBalanceDto,
} from '@/lib/api/inventory';
import { invalidateApiCache } from '@/lib/api/request-cache';
import { fetchReorderAlerts, type ReorderAlertItem } from '@/lib/api/reorderAlerts';

export type CanvasProduct = Record<string, any>;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isPersistedUuid(id: unknown): boolean {
  return UUID_RE.test(String(id || '').trim());
}

function uniqueUuids(values: unknown[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const value of values) {
    const id = String(value || '').trim();
    if (!UUID_RE.test(id) || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

function matchCatalogIds(rows: CatalogItem[], values: unknown[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const value of values) {
    const raw = String(value || '').trim();
    if (!raw) continue;
    let id = '';
    if (UUID_RE.test(raw)) {
      id = rows.some((r) => r.id === raw) ? raw : '';
    } else {
      const lower = raw.toLowerCase();
      const hit = rows.find(
        (r) =>
          String(r.code || '').toLowerCase() === lower ||
          String(r.name_ar || '').trim() === raw ||
          String(r.name_en || '').trim().toLowerCase() === lower,
      );
      id = hit?.id || '';
    }
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

async function resolveSizeColorIds(row: CanvasProduct): Promise<{
  sizeIds: string[];
  colorIds: string[];
}> {
  const rawSizes = [
    row.sizeId,
    ...((row.variants || []).map((v: { sizeId?: string }) => v.sizeId)),
  ];
  const rawColors = [
    row.colorId,
    ...((row.variants || []).map((v: { colorId?: string }) => v.colorId)),
  ];
  const uuidSizes = uniqueUuids(rawSizes);
  const uuidColors = uniqueUuids(rawColors);
  if (uuidSizes.length && uuidColors.length) {
    return { sizeIds: uuidSizes, colorIds: uuidColors };
  }

  const [sizes, colors] = await Promise.all([sizesApi.list(), colorsApi.list()]);
  let sizeIds = matchCatalogIds(sizes, rawSizes);
  let colorIds = matchCatalogIds(colors, rawColors);

  if (!sizeIds.length && sizes.length && rawSizes.some((v) => String(v || '').trim())) {
    sizeIds = [sizes[0].id];
  }
  if (!colorIds.length && colors.length && rawColors.some((v) => String(v || '').trim())) {
    colorIds = [colors[0].id];
  }
  return { sizeIds, colorIds };
}

function num(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export type CanvasExtraUnit = {
  unitId: string;
  unitName: string;
  pieces: number;
};

export type CanvasBranchStock = {
  branchId: string;
  branchName: string;
  qty: number;
};

function normalizeExtraUnits(raw: unknown): CanvasExtraUnit[] {
  let rows = raw;
  if (typeof rows === 'string') {
    try {
      rows = JSON.parse(rows);
    } catch {
      rows = [];
    }
  }
  if (!Array.isArray(rows)) return [];
  return rows
    .map((row) => {
      const item = (row || {}) as Record<string, unknown>;
      const unitName = String(item.unit_name || item.unitName || item.name || '').trim();
      const pieces = num(item.pieces ?? item.piece_count, 0);
      if (!unitName || pieces <= 0) return null;
      return {
        unitId: String(item.unit_id || item.unitId || ''),
        unitName,
        pieces,
      };
    })
    .filter((row): row is CanvasExtraUnit => Boolean(row));
}

export function productDtoToCanvas(p: ProductDto): CanvasProduct {
  const cost = Number(p.purchase_price) || 0;
  const sell = Number(p.sale_price) || 0;
  const markup = Number(p.markup_percent) || 0;
  const variants = (p.variants || []).map((v) => ({
    id: v.id,
    sizeId: v.size || '',
    colorId: v.color || '',
    sizeName: v.size_name || '',
    colorName: v.color_name || '',
    barcode: v.barcode || p.barcode || '',
  }));
  const first = variants[0];
  const gallery = Array.isArray(p.gallery_urls) ? p.gallery_urls : [];
  return {
    id: p.id,
    code: p.code,
    barcode: p.barcode || '',
    nameAr: p.name_ar || p.name_en || p.code,
    nameEn: p.name_en || p.name_ar || p.code,
    name: p.name_ar || p.name_en || p.code,
    description: p.description || '',
    category: p.classification_name || p.section_name || '',
    costPrice: cost,
    sellPrice: sell,
    profitMargin: markup,
    promoPrice: p.offer_price != null ? Number(p.offer_price) : null,
    promoDetails: [],
    qty: num(p.on_hand),
    initialQty: num(p.on_hand),
    allBranchesStock: num(p.on_hand),
    soldQty: 0,
    salesPercent: 0,
    reorderPoint: num(p.reorder_qty),
    reorderSalePercent: Number(p.reorder_percent) || 0,
    isCustomReorderPoint: num(p.reorder_qty) > 0,
    showInStore: p.show_in_store !== false,
    commissionType: p.commission_type || 'none',
    commissionValue: num(p.commission_value),
    extraUnits: normalizeExtraUnits(p.extra_units),
    branchStocks: [],
    status: p.is_active ? 'In Stock' : 'Out of Stock',
    brandId: p.brand || '',
    brandName: p.brand_name || '',
    divisionId: p.section || '',
    divisionName: p.section_name || '',
    groupId: p.classification || '',
    groupName: p.classification_name || '',
    itemId: p.item || '',
    itemName: p.item_name || '',
    supplierId: p.supplier || '',
    supplierName: p.supplier_name || '',
    seasonId: p.season || '',
    seasonName: p.season_name || '',
    sizeId: first?.sizeId || '',
    colorId: first?.colorId || '',
    sizeName: first?.sizeName || '',
    colorName: first?.colorName || '',
    mainImage: p.main_image_url || null,
    subImages: [gallery[0] || null, gallery[1] || null, gallery[2] || null],
    variants,
  };
}

function applyReorderAlert(canvas: CanvasProduct, alert?: ReorderAlertItem): CanvasProduct {
  const ledgerQty = num(canvas.qty);
  if (!alert) {
    canvas.soldQty = 0;
    canvas.salesPercent = 0;
    canvas.initialQty = ledgerQty;
    canvas.allBranchesStock = ledgerQty;
    return canvas;
  }
  const inbound = num(alert.net_in ?? alert.in_qty ?? alert.purchased_qty, 0);
  const soldQty = num(alert.net_sold ?? alert.sold_qty, 0);
  const salesPercent =
    alert.sold_percent != null && alert.sold_percent !== ''
      ? num(alert.sold_percent)
      : inbound > 0
        ? (soldQty / inbound) * 100
        : 0;
  // On-hand stock stays the ledger quantity. Alerts only add inbound / sold.
  canvas.qty = ledgerQty;
  canvas.allBranchesStock = ledgerQty;
  canvas.initialQty = inbound > 0 ? inbound : ledgerQty;
  canvas.soldQty = soldQty;
  canvas.salesPercent = salesPercent;
  if (alert.supplier_name && alert.supplier_name !== '—' && !canvas.supplierName) {
    canvas.supplierName = alert.supplier_name;
  }
  if (alert.supplier_id && !canvas.supplierId) {
    canvas.supplierId = alert.supplier_id;
  }
  const reorderQty = num(canvas.reorderPoint);
  const reorderPct = num(canvas.reorderSalePercent);
  const below =
    (reorderQty > 0 && ledgerQty <= reorderQty) ||
    (reorderPct > 0 && salesPercent >= reorderPct) ||
    Boolean(alert.meets_threshold && ledgerQty === 0);
  canvas.status = ledgerQty === 0 ? 'Out of Stock' : below ? 'Low Stock' : 'In Stock';
  return canvas;
}

export async function loadCanvasProducts(): Promise<CanvasProduct[]> {
  // Always refresh ledger qty after sales/transfers — stale 5m cache hides sold qty.
  invalidateApiCache('/inventory/products/');
  invalidateApiCache('/inventory/stock-balances/');
  const [rows, balances, alertsRes] = await Promise.all([
    fetchProducts(),
    fetchStockBalances().catch(() => [] as StockBalanceDto[]),
    fetchReorderAlerts().catch(() => null),
  ]);
  const qtyByCode = new Map<string, number>();
  const branchByCode = new Map<string, Map<string, CanvasBranchStock>>();
  for (const balance of balances) {
    const code = String(balance.product_code || '');
    if (!code) continue;
    const qty = Number(balance.quantity) || 0;
    qtyByCode.set(code, (qtyByCode.get(code) || 0) + qty);
    const branchId = String(balance.branch_id || balance.warehouse || '');
    const branchName = String(
      balance.branch_name || balance.warehouse_name || balance.warehouse_code || 'فرع',
    );
    if (!branchByCode.has(code)) branchByCode.set(code, new Map());
    const bucket = branchByCode.get(code)!;
    const prev = bucket.get(branchId);
    bucket.set(branchId, {
      branchId,
      branchName,
      qty: (prev?.qty || 0) + qty,
    });
  }
  const alertsById = new Map<string, ReorderAlertItem>();
  const alertsByCode = new Map<string, ReorderAlertItem>();
  for (const item of alertsRes?.items || []) {
    if (item.product_id) alertsById.set(String(item.product_id), item);
    if (item.product_code) alertsByCode.set(String(item.product_code), item);
  }
  return rows.map((p) => {
    const canvas = productDtoToCanvas(p);
    const fromBalances = qtyByCode.has(p.code) ? qtyByCode.get(p.code) || 0 : null;
    const qty = fromBalances != null ? fromBalances : num(p.on_hand);
    canvas.qty = qty;
    canvas.initialQty = qty;
    canvas.allBranchesStock = qty;
    canvas.branchStocks = Array.from(branchByCode.get(p.code)?.values() || []);
    canvas.status = !p.is_active ? 'Inactive' : qty === 0 ? 'Out of Stock' : 'In Stock';
    const alert = alertsById.get(p.id) || alertsByCode.get(p.code);
    return applyReorderAlert(canvas, alert);
  });
}

function canvasToPayload(row: CanvasProduct): Record<string, unknown> {
  const nameAr = String(row.nameAr || row.name || '').trim();
  const nameEn = String(row.nameEn || row.name || nameAr).trim();
  const payload: Record<string, unknown> = {
    name_ar: nameAr || nameEn || 'صنف',
    name_en: nameEn || nameAr || 'Item',
    purchase_price: String(Number(row.costPrice) || 0),
    sale_price: String(Number(row.sellPrice) || 0),
    markup_percent: String(Number(row.profitMargin) || 0),
  };
  const description = String(row.description || '').trim();
  if (description) payload.description = description;
  const code = String(row.code || '').trim();
  if (code) payload.code = code;
  const barcode = String(row.barcode || '').trim();
  if (barcode) payload.barcode = barcode;
  if (row.promoPrice != null && row.promoPrice !== '') {
    payload.offer_price = String(Number(row.promoPrice));
  } else if (row.promoPrice === null || row.promoPrice === '') {
    payload.offer_price = null;
  }
  if (row.reorderSalePercent != null && row.reorderSalePercent !== '') {
    payload.reorder_percent = String(Number(row.reorderSalePercent) || 0);
  }
  if (row.reorderPoint != null && row.reorderPoint !== '') {
    payload.reorder_qty = String(Number(row.reorderPoint) || 0);
  }
  if (typeof row.showInStore === 'boolean') {
    payload.show_in_store = row.showInStore;
  }
  const commissionType = String(row.commissionType || 'none');
  if (commissionType === 'fixed' || commissionType === 'percent' || commissionType === 'none') {
    payload.commission_type = commissionType;
    payload.commission_value = String(Number(row.commissionValue) || 0);
  }
  const brand = uniqueUuids([row.brandId])[0];
  if (brand) payload.brand = brand;
  const section = uniqueUuids([row.divisionId])[0];
  if (section) payload.section = section;
  const classification = uniqueUuids([row.groupId])[0];
  if (classification) payload.classification = classification;
  const item = uniqueUuids([row.itemId])[0];
  if (item) payload.item = item;
  const supplier = uniqueUuids([row.supplierId])[0];
  if (supplier) payload.supplier = supplier;
  const season = uniqueUuids([row.seasonId])[0];
  if (season) payload.season = season;
  payload.extra_units = (Array.isArray(row.extraUnits) ? row.extraUnits : []).map(
    (unit: CanvasExtraUnit) => ({
      unit_id: unit.unitId || '',
      unit_name: unit.unitName,
      pieces: Number(unit.pieces) || 0,
    }),
  );
  return payload;
}

export async function persistCanvasProduct(
  row: CanvasProduct,
  isNew: boolean,
  imageFiles?: {
    mainImage?: File | null;
    gallery?: Array<File | null | undefined>;
  },
): Promise<CanvasProduct> {
  const payload = canvasToPayload(row);
  const { sizeIds, colorIds } = await resolveSizeColorIds(row);
  if (sizeIds.length) payload.size_ids = sizeIds;
  if (colorIds.length) payload.color_ids = colorIds;
  let saved: ProductDto;
  if (isNew || !row.id || String(row.id).startsWith('P') || !isPersistedUuid(row.id)) {
    saved = await createProduct(payload);
  } else {
    saved = await updateProduct(String(row.id), payload);
  }
  if (sizeIds.length && colorIds.length) {
    saved = await syncProductVariants(saved.id, sizeIds, colorIds);
  }
  const hasImages =
    Boolean(imageFiles?.mainImage) ||
    Boolean((imageFiles?.gallery || []).some(Boolean));
  if (hasImages) {
    saved = await uploadProductImages(saved.id, imageFiles || {});
  }
  const canvas = productDtoToCanvas(saved);
  canvas.qty = Number(row.qty) || canvas.qty || 0;
  canvas.initialQty = Number(row.initialQty) || canvas.qty;
  canvas.allBranchesStock = canvas.qty;
  canvas.extraUnits = normalizeExtraUnits(canvas.extraUnits?.length ? canvas.extraUnits : row.extraUnits);
  canvas.branchStocks = Array.isArray(row.branchStocks) ? row.branchStocks : canvas.branchStocks || [];
  canvas.soldQty = Number(row.soldQty) || Math.max(0, canvas.initialQty - canvas.qty);
  canvas.salesPercent =
    canvas.initialQty > 0 ? (canvas.soldQty / canvas.initialQty) * 100 : 0;
  canvas.promoDetails = row.promoDetails || [];
  return canvas;
}

export async function removeCanvasProduct(productId: string): Promise<void> {
  if (!productId || String(productId).startsWith('P')) return;
  await deleteProduct(productId);
}

export type CanvasComposite = {
  id: string;
  name: string;
  code: string;
  barcode?: string;
  sellPrice: number;
  costPrice?: number;
  groupId?: string;
  image?: string;
  offerPrice?: number | null;
  components: Array<{ productId: string; qty: number; productCode?: string; costPrice?: number }>;
};

function compositeDtoToCanvas(
  row: CompositeProductDto,
  productByCode?: Map<string, string>,
): CanvasComposite {
  return {
    id: row.id,
    name: row.name_ar || row.name_en || row.code,
    code: row.code,
    barcode: row.barcode || '',
    sellPrice: Number(row.sale_price) || 0,
    costPrice:
      Number(row.cost_price) ||
      (row.lines || []).reduce(
        (sum, line) => sum + (Number(line.cost_price) || 0) * (Number(line.quantity) || 0),
        0,
      ),
    offerPrice: row.offer_price != null ? Number(row.offer_price) : null,
    groupId: row.classification || '',
    components: (row.lines || []).map((line) => {
      const code = String(line.product_code || '').trim();
      const mapped =
        (code && productByCode?.get(code)) ||
        String(line.variant || '');
      return {
        productId: mapped,
        productCode: code,
        costPrice: Number(line.cost_price) || 0,
        qty: Number(line.quantity) || 1,
      };
    }),
  };
}

async function resolveVariantId(
  productId: string,
  products: CanvasProduct[],
): Promise<string> {
  const raw = String(productId || '').trim();
  if (!raw) throw new Error('مكوّن بلا صنف');
  if (UUID_RE.test(raw)) {
    const hit = products.find((p) =>
      (p.variants || []).some((v: { id?: string }) => String(v.id) === raw),
    );
    if (hit) return raw;
    const byProduct = products.find((p) => String(p.id) === raw);
    const variantId = byProduct?.variants?.[0]?.id;
    if (variantId) return String(variantId);
    return raw;
  }
  const lower = raw.toLowerCase();
  const product = products.find(
    (p) =>
      String(p.id) === raw ||
      String(p.code || '').toLowerCase() === lower ||
      String(p.barcode || '') === raw ||
      String(p.nameAr || p.name || '') === raw,
  );
  const variantId = product?.variants?.[0]?.id;
  if (!variantId) {
    throw new Error(
      `الصنف «${raw}» يحتاج متغير مقاس/لون محفوظاً قبل إضافته للعرض المركّب`,
    );
  }
  return String(variantId);
}

export async function loadCanvasComposites(): Promise<CanvasComposite[]> {
  const [rows, products] = await Promise.all([
    fetchCompositeProducts(),
    fetchProducts().catch(() => [] as ProductDto[]),
  ]);
  const productByCode = new Map<string, string>();
  for (const p of products) {
    if (p.code) productByCode.set(String(p.code), p.id);
  }
  return rows
    .filter((r) => r.is_active !== false)
    .map((r) => compositeDtoToCanvas(r, productByCode));
}

export async function persistCanvasComposite(
  row: CanvasComposite,
  products: CanvasProduct[],
  isNew: boolean,
): Promise<CanvasComposite> {
  const lines = [];
  for (const c of row.components || []) {
    const variant = await resolveVariantId(String(c.productId), products);
    lines.push({ variant, quantity: String(Number(c.qty) || 1) });
  }
  if (!lines.length) throw new Error('أضف مكوّناً واحداً على الأقل');

  const payload: Record<string, unknown> = {
    name_ar: String(row.name || '').trim() || 'عرض مركّب',
    name_en: String(row.name || '').trim() || 'Composite',
    sale_price: String(Number(row.sellPrice) || 0),
    barcode: String(row.barcode || '').trim(),
    is_active: true,
    lines,
  };
  const code = String(row.code || '').trim();
  if (code) payload.code = code;
  const groupId = String(row.groupId || '').trim();
  if (groupId) payload.classification = groupId;

  let saved: CompositeProductDto;
  if (isNew || !isPersistedUuid(row.id)) {
    saved = await createCompositeProduct(payload);
  } else {
    saved = await updateCompositeProduct(String(row.id), payload);
  }
  const productByCode = new Map<string, string>();
  for (const p of products) {
    if (p.code) productByCode.set(String(p.code), String(p.id));
  }
  return compositeDtoToCanvas(saved, productByCode);
}

export async function removeCanvasComposite(id: string): Promise<void> {
  if (!isPersistedUuid(id)) return;
  await deleteCompositeProduct(id);
}
