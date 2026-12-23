/**
 * ربط شاشة إشعار خصم الأوكازيون بقاعدة البيانات والنظام.
 */
import {
  applyOkazionNotice,
  deleteOkazionNotice,
  fetchBarcodeLabels,
  fetchOkazionNotice,
  fetchOkazionNotices,
  fetchProducts,
  fetchSeasons,
  fetchSuppliers,
  stopOkazionNotice,
  type SeasonDto,
} from '@/lib/api/inventory';
import { fetchProductItemPromotions } from '@/lib/api/productItemCard';
import { printOkazionBarcodeLabels } from '@/lib/print/okazionBarcodePrint';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type OkazionCanvasItem = Record<string, any>;

export type OkazionCanvasNotice = {
  id: string;
  documentNo: string;
  date: string;
  supplierName: string;
  supplierId?: string;
  season: string;
  seasonId?: string;
  itemsCount: number;
  totalDiscount: number;
  notes?: string;
  items?: OkazionCanvasItem[];
  offerType?: 'dated' | 'continuous';
  offerEndDate?: string;
  isOfferStopped?: boolean;
};

function isAllSeasons(season: string) {
  const value = String(season || '').trim();
  return !value || value.includes('كل المواسم') || value.toLowerCase().includes('all season');
}

function lineToItem(line: Record<string, any>): OkazionCanvasItem {
  const oldPurchase = Number(line.old_purchase_price) || 0;
  const newPurchase = Number(line.new_purchase_price) || 0;
  const oldSale = Number(line.old_sale_price) || 0;
  const offer = Number(line.new_offer_price) || 0;
  const mode = line.mode === 'amount' || line.mode === 'value' ? 'value' : 'percentage';
  const value = Number(line.value) || 0;
  const markup = Number(line.markup_percent) || 0;
  const stock = Number(line.qty || line.stock_qty) || 0;
  const modAmount = Math.max(0, oldPurchase - newPurchase);
  return {
    id: String(line.product_id || line.code || ''),
    productId: String(line.product_id || ''),
    nameAr: line.name_ar || '',
    nameEn: line.name_ar || '',
    model: line.code || '',
    barcode: line.barcode || '',
    stock,
    quantity: 1,
    oldPrice: oldSale,
    oldPurchasePrice: oldPurchase,
    newPurchasePrice: newPurchase,
    profitMargin: markup,
    suggestedSellPrice: offer,
    modType: 'decrease',
    calcMethod: mode,
    modValue: value,
    modAmount,
    newPrice: offer,
  };
}

function parsePromotionDelta(delta: string) {
  const text = String(delta || '');
  const value = Number((text.match(/[\d.]+/) || ['0'])[0]) || 0;
  return {
    mode: text.includes('%') ? 'percent' : 'amount',
    value,
  };
}

async function reconstructNoticeLines(notice: OkazionCanvasNotice): Promise<OkazionCanvasItem[]> {
  const products = await fetchProducts().catch(() => []);
  const candidates = (products || []).filter((product) => {
    const supplierOk =
      !notice.supplierId || String(product.supplier || '') === String(notice.supplierId);
    const seasonOk = !notice.seasonId || String(product.season || '') === String(notice.seasonId);
    return supplierOk && seasonOk;
  });
  const lines: OkazionCanvasItem[] = [];
  for (const product of candidates) {
    const promo = await fetchProductItemPromotions(product.id).catch(() => null);
    const hit = (promo?.rows || []).find(
      (row) =>
        String(row.doc_no || '') === String(notice.documentNo || '') &&
        String(row.doc_type || '').includes('اوكازيون'),
    );
    if (!hit) continue;
    const delta = parsePromotionDelta(hit.delta);
    const oldPurchase = Number(hit.prev_buy) || 0;
    const newPurchase = Number(hit.current_price) || 0;
    const qty = Number(hit.qty) || 0;
    lines.push(
      lineToItem({
        product_id: product.id,
        code: product.code,
        barcode: product.barcode,
        name_ar: product.name_ar,
        qty,
        mode: delta.mode,
        value: delta.value,
        markup_percent: product.markup_percent,
        old_purchase_price: oldPurchase,
        new_purchase_price: newPurchase,
        old_sale_price: hit.prev_sell,
        new_offer_price: hit.offer_price,
        total_discount_value: Math.max(0, oldPurchase - newPurchase) * qty,
      }),
    );
  }
  return lines;
}

function noticeFromList(row: Record<string, any>): OkazionCanvasNotice {
  const stopped = Boolean(row.is_offer_stopped) || String(row.notes || '').includes('[STOPPED]');
  return {
    id: String(row.id),
    documentNo: String(row.code || ''),
    date: String(row.notice_date || ''),
    supplierName: String(row.supplier_name || ''),
    supplierId: String(row.supplier_id || ''),
    season: String(row.season_name || ''),
    seasonId: String(row.season_id || ''),
    itemsCount: Number(row.products_affected) || 0,
    totalDiscount: Number(row.total_value) || 0,
    notes: String(row.notes || '').replace('[STOPPED]', '').trim(),
    offerType: row.offer_ends_at || row.offer_end_date ? 'dated' : 'continuous',
    offerEndDate: row.offer_ends_at || row.offer_end_date || undefined,
    isOfferStopped: stopped,
    items: [],
  };
}

export async function loadOkazionCanvasNotices(): Promise<OkazionCanvasNotice[]> {
  const rows = await fetchOkazionNotices(200);
  const notices = (rows || []).map((row) => noticeFromList(row as Record<string, any>));
  for (const notice of notices) {
    if (notice.totalDiscount > 0 || !notice.itemsCount) continue;
    const cached = readCachedNotice(notice.id);
    const items = cached?.items?.length ? cached.items : await reconstructNoticeLines(notice);
    if (!items.length) continue;
    notice.items = items;
    notice.itemsCount = items.length;
    notice.totalDiscount = items.reduce(
      (sum, item) => sum + (Number(item.modAmount) || 0) * (Number(item.quantity) || 1),
      0,
    );
    cacheNotice(notice);
  }
  return notices;
}

const NOTICE_CACHE_PREFIX = 'okazion-notice:';

function cacheNotice(notice: OkazionCanvasNotice) {
  try {
    localStorage.setItem(NOTICE_CACHE_PREFIX + notice.id, JSON.stringify(notice));
  } catch {
    /* ignore */
  }
}

function readCachedNotice(id: string): OkazionCanvasNotice | null {
  try {
    const raw = localStorage.getItem(NOTICE_CACHE_PREFIX + id);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.id ? parsed : null;
  } catch {
    return null;
  }
}

function noticeFromApply(
  saved: { id: string; code: string; products_affected?: number; total_discount_value?: string; rows?: Record<string, any>[] },
  input: { supplierName: string; seasonName: string; dated?: boolean; endDate?: string },
): OkazionCanvasNotice {
  const items = (saved.rows || []).map((line) => lineToItem(line));
  return {
    id: String(saved.id),
    documentNo: String(saved.code || ''),
    date: new Date().toISOString().slice(0, 10),
    supplierName: input.supplierName,
    season: input.seasonName,
    itemsCount: items.length || Number(saved.products_affected) || 0,
    totalDiscount: Number(saved.total_discount_value) || 0,
    offerType: input.dated && input.endDate ? 'dated' : 'continuous',
    offerEndDate: input.dated && input.endDate ? input.endDate : undefined,
    isOfferStopped: false,
    items,
  };
}

export async function loadOkazionCanvasNotice(id: string): Promise<OkazionCanvasNotice> {
  try {
    const detail = await fetchOkazionNotice(id);
    const base = noticeFromList(detail as Record<string, any>);
    const items = ((detail as any).lines || []).map((line: Record<string, any>) => lineToItem(line));
    let resolvedItems = items.length ? items : readCachedNotice(id)?.items || [];
    if (!resolvedItems.length) resolvedItems = await reconstructNoticeLines(base);
    const lineTotal = resolvedItems.reduce(
      (sum, item) => sum + (Number(item.modAmount) || 0) * (Number(item.quantity) || 1),
      0,
    );
    const notice = {
      ...base,
      items: resolvedItems,
      itemsCount: resolvedItems.length || base.itemsCount,
      totalDiscount: resolvedItems.length ? lineTotal : base.totalDiscount,
    };
    if (notice.items?.length) cacheNotice(notice);
    return notice;
  } catch (err) {
    const cached = readCachedNotice(id);
    if (cached) return cached;
    throw err;
  }
}

export function filterOkazionProducts(
  products: any[],
  suppliers: any[],
  supplierName: string,
  seasonName: string,
) {
  const supplier = (suppliers || []).find(
    (row) =>
      String(row.name || row.supplierName || '').trim() === String(supplierName || '').trim() ||
      String(row.id || '') === String(supplierName || ''),
  );
  const supplierId = String(supplier?.id || '');
  const supplierLabel = String(supplierName || '').trim();
  return (Array.isArray(products) ? products : []).filter((prod) => {
    const prodSupplierId = String(prod.supplierId || prod.supplier || '');
    const prodSupplierName = String(prod.supplierName || prod.supplier_name || '').trim();
    const supplierOk =
      !supplierLabel ||
      (supplierId && prodSupplierId === supplierId) ||
      prodSupplierName === supplierLabel;
    if (!supplierOk) return false;
    if (isAllSeasons(seasonName)) return true;
    const prodSeason = String(prod.seasonName || prod.season_name || prod.season || '').trim();
    const prodSeasonId = String(prod.seasonId || '');
    return prodSeason === String(seasonName).trim() || prodSeasonId === String(seasonName).trim();
  });
}

async function resolveSupplierId(supplierName: string, suppliers: any[]) {
  const local = (suppliers || []).find(
    (row) =>
      String(row.name || row.supplierName || '').trim() === String(supplierName || '').trim() ||
      String(row.id || '') === String(supplierName || ''),
  );
  if (local?.id && UUID_RE.test(String(local.id))) return String(local.id);
  const remote = await fetchSuppliers();
  const hit = remote.find(
    (row) =>
      row.name_ar === supplierName ||
      row.name_en === supplierName ||
      row.code === supplierName ||
      row.id === supplierName,
  );
  if (!hit) throw new Error('حدد مورداً صالحاً من بيانات الموردين');
  return hit.id;
}

async function resolveSeasonId(seasonName: string, items: OkazionCanvasItem[], products: any[]) {
  const seasons = await fetchSeasons();
  const label = String(seasonName || '').trim();
  const byName = seasons.find(
    (row: SeasonDto) => row.name_ar === label || row.name_en === label || row.code === label || row.id === label,
  );
  if (byName) return byName.id;

  const seasonIds = new Set<string>();
  for (const item of items || []) {
    const product = (products || []).find((row) => String(row.id) === String(item.productId || item.id || ''));
    const seasonId = String(product?.seasonId || '');
    if (UUID_RE.test(seasonId)) seasonIds.add(seasonId);
  }
  if (seasonIds.size === 1) return [...seasonIds][0];
  if (seasonIds.size > 1) throw new Error('اختر موسماً محدداً لأن الأصناف تتبع أكثر من موسم');

  const current = seasons.find((row) => row.is_current) || seasons.find((row) => row.is_open) || seasons[0];
  if (!current) throw new Error('لا يوجد موسم مسجل في النظام');
  return current.id;
}

function noticeLines(items: OkazionCanvasItem[]) {
  return (items || [])
    .filter((item) => Number(item.modValue) > 0)
    .map((item) => {
      const productId = String(item.productId || item.id || '');
      const mode = item.calcMethod === 'value' || item.calcMethod === 'fixed' ? 'amount' : 'percent';
      return {
        product_id: productId,
        mode,
        value: String(Number(item.modValue) || 0),
        markup_percent: String(Number(item.profitMargin) || 0),
        new_offer_price: String(Number(item.newPrice) || 0),
        old_purchase_price: String(Number(item.oldPurchasePrice) || 0),
        old_sale_price: String(Number(item.oldPrice) || 0),
        qty: String(Number(item.stock) || 0),
        enabled: true,
        excluded: false,
      };
    })
    .filter((line) => UUID_RE.test(line.product_id));
}

export async function persistOkazionCanvasNotice(input: {
  existingId?: string;
  supplierName: string;
  seasonName: string;
  items: OkazionCanvasItem[];
  suppliers: any[];
  products: any[];
  dated?: boolean;
  endDate?: string;
  discountValue?: string;
  discountType?: string;
  markup?: string;
}) {
  if (input.existingId && UUID_RE.test(input.existingId)) {
    throw new Error('الإشعار محفوظ ومطبّق على الأسعار وحساب المورد. أنشئ إشعاراً جديداً لأي تعديل.');
  }
  const lines = noticeLines(input.items);
  if (!lines.length) throw new Error('أضف صنفاً واحداً على الأقل بقيمة خصم');
  const supplierId = await resolveSupplierId(input.supplierName, input.suppliers);
  const seasonId = await resolveSeasonId(input.seasonName, input.items, input.products);
  const mode = input.discountType === 'value' || input.discountType === 'fixed' ? 'amount' : 'percent';
  const saved = await applyOkazionNotice({
    supplier: supplierId,
    season: seasonId,
    default_mode: mode,
    default_value: '0',
    default_markup_percent: input.markup || '0',
    default_enabled: false,
    view_mode: 'all',
    offer_starts_at: new Date().toISOString().slice(0, 10),
    offer_ends_at: input.dated && input.endDate ? input.endDate : null,
    lines,
  });
  try {
    const loaded = await loadOkazionCanvasNotice(saved.id);
    if (loaded.items?.length) return loaded;
  } catch {
    /* التفاصيل قد تتعطل بعد الحفظ — نبني الإشعار من نتيجة التطبيق */
  }
  const built = noticeFromApply(saved, input);
  cacheNotice(built);
  return built;
}

export async function removeOkazionCanvasNotice(id: string) {
  if (!UUID_RE.test(String(id || ''))) return;
  await deleteOkazionNotice(id);
}

export async function stopOkazionCanvasNotice(id: string) {
  if (!UUID_RE.test(String(id || ''))) {
    throw new Error('احفظ الإشعار أولاً قبل إيقاف العرض');
  }
  await stopOkazionNotice(id);
}

export async function printOkazionCanvasNotice(id: string) {
  const branch = localStorage.getItem('active_branch_id') || '';
  if (!branch) throw new Error('حدد الفرع قبل طباعة الباركود');
  const labels = await fetchBarcodeLabels({ okazion_notice: id, branch });
  if (!labels.length) throw new Error('لا توجد ملصقات باركود لهذا الإشعار في الفرع الحالي');
  printOkazionBarcodeLabels(labels);
}

export async function loadOkazionSeasonOptions(isAr: boolean) {
  const seasons = await fetchSeasons().catch(() => [] as SeasonDto[]);
  const names = seasons.map((row) => (isAr ? row.name_ar : row.name_en || row.name_ar)).filter(Boolean);
  return [isAr ? 'كل المواسم ...' : 'All seasons ...', ...names];
}
