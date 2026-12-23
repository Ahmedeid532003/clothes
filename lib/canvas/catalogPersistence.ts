/**
 * Bridge Studio catalog masters (divisions/groups/brands/sizes/colors)
 * ↔ inventory catalog APIs. Mirrors productPersistence patterns.
 */
import {
  approveStockAddition,
  approveStockDisbursement,
  approveStockScrap,
  approveStockTransfer,
  brandsApi,
  cancelStockAddition,
  cancelStockDisbursement,
  cancelStockScrap,
  cancelStockTransfer,
  catalogItemsApi,
  catalogUnitsApi,
  classificationsApi,
  colorsApi,
  createStockAddition,
  createStockDisbursement,
  createStockScrap,
  createStockTransfer,
  fetchStockAdditions,
  fetchStockDisbursements,
  fetchStockScrap,
  fetchStockTransferOptions,
  fetchStockTransfers,
  productSectionsApi,
  sizesApi,
  type CatalogItem,
  type StockAdditionDto,
  type StockDisbursementDto,
  type StockScrapDto,
  type StockTransferDto,
  type StockTransferOptions,
} from '@/lib/api/inventory';

export type CanvasCatalogKind =
  | 'division'
  | 'group'
  | 'brand'
  | 'item'
  | 'size'
  | 'color'
  | 'unit';

export type CanvasCatalogItem = {
  id: string;
  code?: string;
  nameAr: string;
  nameEn: string;
  /** UI-only badge color for groups (not stored on classifications). */
  color?: string;
  /** UI-only brand country (not on Brand model). */
  country?: string;
  /** Color swatch — maps to hex_code. */
  hex?: string;
  /** البند → قسم المنتجات (section). */
  divisionId?: string;
  isActive?: boolean;
};

export type CanvasCatalogBundle = {
  divisions: CanvasCatalogItem[];
  groups: CanvasCatalogItem[];
  brands: CanvasCatalogItem[];
  items: CanvasCatalogItem[];
  sizes: CanvasCatalogItem[];
  colors: CanvasCatalogItem[];
  units: CanvasCatalogItem[];
};

type ColorCatalogItem = CatalogItem & { hex_code?: string };
type ClassificationCatalogItem = CatalogItem & {
  section?: string | null;
  section_name?: string;
};
type ItemCatalogDto = CatalogItem & {
  section?: string | null;
  section_name?: string;
};

const LOCAL_ID_RE = /^(DIV|GRP|BRD|ITM|SZ|CLR|UNT)\d+$/i;

export function isLocalCatalogId(id: string | null | undefined): boolean {
  if (!id) return true;
  return LOCAL_ID_RE.test(String(id));
}

function catalogDtoToCanvas(row: CatalogItem): CanvasCatalogItem {
  return {
    id: row.id,
    code: row.code,
    nameAr: row.name_ar || row.name_en || row.code,
    nameEn: row.name_en || row.name_ar || row.code,
    isActive: row.is_active,
  };
}

function colorDtoToCanvas(row: ColorCatalogItem): CanvasCatalogItem {
  return {
    ...catalogDtoToCanvas(row),
    hex: row.hex_code || '#000000',
  };
}

function classificationDtoToCanvas(row: ClassificationCatalogItem): CanvasCatalogItem {
  return {
    ...catalogDtoToCanvas(row),
    color: 'bg-blue-500',
  };
}

function itemDtoToCanvas(row: ItemCatalogDto): CanvasCatalogItem {
  return {
    ...catalogDtoToCanvas(row),
    divisionId: row.section || undefined,
  } as CanvasCatalogItem;
}

function canvasToCatalogPayload(row: CanvasCatalogItem): Record<string, unknown> {
  const nameAr = String(row.nameAr || '').replace(/\\/g, '').trim();
  const nameEn = String(row.nameEn || nameAr).replace(/\\/g, '').trim();
  return {
    name_ar: nameAr || nameEn || 'بدون اسم',
    name_en: nameEn || nameAr || 'Untitled',
    is_active: row.isActive !== false,
  };
}

function apiForKind(kind: CanvasCatalogKind) {
  switch (kind) {
    case 'division':
      return productSectionsApi;
    case 'group':
      return classificationsApi;
    case 'brand':
      return brandsApi;
    case 'item':
      return catalogItemsApi;
    case 'size':
      return sizesApi;
    case 'color':
      return colorsApi;
    case 'unit':
      return catalogUnitsApi;
    default:
      throw new Error(`Unknown catalog kind: ${kind}`);
  }
}

function dtoToCanvas(kind: CanvasCatalogKind, row: CatalogItem): CanvasCatalogItem {
  if (kind === 'color') return colorDtoToCanvas(row as ColorCatalogItem);
  if (kind === 'group') return classificationDtoToCanvas(row as ClassificationCatalogItem);
  if (kind === 'item') return itemDtoToCanvas(row as ItemCatalogDto);
  return catalogDtoToCanvas(row);
}

export async function loadCanvasCatalogs(): Promise<CanvasCatalogBundle> {
  const [divisions, groups, brands, items, sizes, colors, units] = await Promise.all([
    productSectionsApi.list(),
    classificationsApi.list(),
    brandsApi.list(),
    catalogItemsApi.list(),
    sizesApi.list(),
    colorsApi.list(),
    catalogUnitsApi.list(),
  ]);
  return {
    divisions: divisions.map(catalogDtoToCanvas),
    groups: (groups as ClassificationCatalogItem[]).map(classificationDtoToCanvas),
    brands: brands.map(catalogDtoToCanvas),
    items: (items as ItemCatalogDto[]).map(itemDtoToCanvas),
    sizes: sizes.map(catalogDtoToCanvas),
    colors: (colors as ColorCatalogItem[]).map(colorDtoToCanvas),
    units: units.map(catalogDtoToCanvas),
  };
}

export async function persistCanvasCatalogItem(
  kind: CanvasCatalogKind,
  row: CanvasCatalogItem,
  isNew: boolean,
): Promise<CanvasCatalogItem> {
  const api = apiForKind(kind);
  const payload = canvasToCatalogPayload(row);
  if (kind === 'color') {
    payload.hex_code = String(row.hex || '#000000').trim() || '#000000';
  }
  if (kind === 'item' && row.divisionId && !isLocalCatalogId(row.divisionId)) {
    payload.section = row.divisionId;
  }

  if (isNew || isLocalCatalogId(row.id)) {
    const created = await api.create(payload);
    const canvas = dtoToCanvas(kind, created);
    if (kind === 'group' && row.color) canvas.color = row.color;
    if (kind === 'brand' && row.country) canvas.country = row.country;
    if (kind === 'item' && row.divisionId) canvas.divisionId = row.divisionId;
    return canvas;
  }

  const updated = await api.update(String(row.id), payload);
  const canvas = dtoToCanvas(kind, updated);
  if (kind === 'group' && row.color) canvas.color = row.color;
  if (kind === 'brand' && row.country) canvas.country = row.country;
  if (kind === 'item' && row.divisionId) canvas.divisionId = row.divisionId;
  return canvas;
}

export async function removeCanvasCatalogItem(
  kind: CanvasCatalogKind,
  id: string,
): Promise<void> {
  if (!id || isLocalCatalogId(id)) return;
  await apiForKind(kind).remove(id);
}

export function catalogSaveErrorMessage(err: unknown, lang: 'ar' | 'en'): string {
  const fallback =
    lang === 'ar' ? 'فشل الحفظ على الخادم — راجع البيانات وحاول مرة أخرى' : 'Failed to save on server';
  if (err instanceof Error && err.message.trim()) return err.message.trim();
  return fallback;
}

/* ─── Stock docs (transfer / issue / addition / scrap) ─── */

export type CanvasStockDocItem = {
  id: string;
  code?: string;
  barcode?: string;
  nameAr?: string;
  nameEn?: string;
  quantity: number;
  buyPrice?: number;
  currentStock?: number;
  variantId?: string;
};

export type CanvasStockDoc = {
  id: string;
  type: string;
  fromBranch: string;
  toBranch: string;
  date: string;
  username: string;
  status: string;
  notes: string;
  items: CanvasStockDocItem[];
  code?: string;
};

function mapTransferLines(dto: StockTransferDto): CanvasStockDocItem[] {
  return (dto.lines || []).map((ln, idx) => ({
    id: ln.variant || `line-${idx}`,
    code: ln.product_code || '',
    barcode: '',
    nameAr: ln.product_name || '',
    nameEn: ln.product_name || '',
    quantity: Number(ln.quantity) || 0,
    buyPrice: Number(ln.unit_cost) || 0,
    variantId: ln.variant,
  }));
}

export function stockTransferDtoToCanvas(dto: StockTransferDto): CanvasStockDoc {
  return {
    id: dto.id,
    code: dto.code,
    type: 'item-transfer',
    fromBranch: dto.from_branch_name || dto.from_warehouse_name || '',
    toBranch: dto.to_branch_name || dto.to_warehouse_name || '',
    date: (dto.created_at || '').slice(0, 10),
    username: dto.created_by_name || '',
    status: dto.status === 'draft' ? 'pending' : dto.status || 'draft',
    notes: dto.notes || '',
    items: mapTransferLines(dto),
  };
}

function voucherLinesToItems(
  lines: Array<{
    variant: string;
    quantity: string;
    product_code?: string;
    product_name?: string;
  }>,
): CanvasStockDocItem[] {
  return (lines || []).map((ln, idx) => ({
    id: ln.variant || `line-${idx}`,
    code: ln.product_code || '',
    nameAr: ln.product_name || '',
    nameEn: ln.product_name || '',
    quantity: Number(ln.quantity) || 0,
    variantId: ln.variant,
  }));
}

export function stockDisbursementDtoToCanvas(dto: StockDisbursementDto): CanvasStockDoc {
  return {
    id: dto.id,
    code: dto.code,
    type: 'item-issue',
    fromBranch: dto.warehouse_name || '',
    toBranch: dto.purpose_label || dto.purpose || '',
    date: (dto.created_at || '').slice(0, 10),
    username: '',
    status: dto.status === 'draft' ? 'pending' : dto.status || 'draft',
    notes: dto.notes || '',
    items: voucherLinesToItems(dto.lines || []),
  };
}

export function stockAdditionDtoToCanvas(dto: StockAdditionDto): CanvasStockDoc {
  return {
    id: dto.id,
    code: dto.code,
    type: 'item-addition',
    fromBranch: dto.purpose_label || dto.purpose || '',
    toBranch: dto.warehouse_name || '',
    date: (dto.created_at || '').slice(0, 10),
    username: '',
    status: dto.status === 'draft' ? 'pending' : dto.status || 'draft',
    notes: dto.notes || '',
    items: voucherLinesToItems(dto.lines || []),
  };
}

export function stockScrapDtoToCanvas(dto: StockScrapDto): CanvasStockDoc {
  return {
    id: dto.id,
    code: dto.code,
    type: 'item-destruction',
    fromBranch: dto.warehouse_name || '',
    toBranch: '',
    date: (dto.created_at || '').slice(0, 10),
    username: '',
    status: dto.status === 'draft' ? 'pending' : dto.status || 'draft',
    notes: dto.reason || '',
    items: voucherLinesToItems(dto.lines || []),
  };
}

export async function loadCanvasStockDocs(): Promise<CanvasStockDoc[]> {
  const [transfers, issues, additions, scraps] = await Promise.all([
    fetchStockTransfers().catch(() => [] as StockTransferDto[]),
    fetchStockDisbursements().catch(() => [] as StockDisbursementDto[]),
    fetchStockAdditions().catch(() => [] as StockAdditionDto[]),
    fetchStockScrap().catch(() => [] as StockScrapDto[]),
  ]);
  return [
    ...transfers.map(stockTransferDtoToCanvas),
    ...issues.map(stockDisbursementDtoToCanvas),
    ...additions.map(stockAdditionDtoToCanvas),
    ...scraps.map(stockScrapDtoToCanvas),
  ];
}

function resolveBranchOrWarehouse(
  options: StockTransferOptions,
  label: string,
): { branchId?: string; warehouseId?: string; name: string } | null {
  const q = String(label || '').trim();
  if (!q) return null;
  const branch =
    options.branches.find((b) => b.name_ar === q) ||
    options.branches.find((b) => b.name_ar.includes(q) || q.includes(b.name_ar));
  if (branch) {
    return {
      branchId: branch.id,
      warehouseId: branch.sale_warehouse_id,
      name: branch.name_ar,
    };
  }
  const wh =
    options.warehouses.find((w) => w.name_ar === q) ||
    options.warehouses.find((w) => w.name_ar.includes(q) || q.includes(w.name_ar));
  if (wh) return { warehouseId: wh.id, name: wh.name_ar };
  return null;
}

function resolveVariantId(
  item: CanvasStockDocItem,
  products: Array<Record<string, any>>,
): string | null {
  if (item.variantId) return String(item.variantId);
  const prod = products.find((p) => String(p.id) === String(item.id));
  const variant = prod?.variants?.[0];
  if (variant?.id) return String(variant.id);
  return null;
}

export async function persistCanvasStockDoc(
  doc: CanvasStockDoc,
  products: Array<Record<string, any>>,
): Promise<CanvasStockDoc> {
  const lines = [];
  for (const item of doc.items || []) {
    const variant = resolveVariantId(item, products);
    if (!variant) {
      throw new Error(
        `Missing variant for product ${item.code || item.nameAr || item.id} — save a product with sizes/colors first`,
      );
    }
    lines.push({ variant, quantity: String(item.quantity) });
  }
  if (!lines.length) {
    throw new Error('At least one line is required');
  }

  const options = await fetchStockTransferOptions();
  const from = resolveBranchOrWarehouse(options, doc.fromBranch);
  const to = resolveBranchOrWarehouse(options, doc.toBranch);

  if (doc.type === 'item-transfer') {
    if (!from || !to) {
      throw new Error(
        'Could not map source/destination to a warehouse or branch from the server — pick names that exist in organization setup',
      );
    }
    let payload: Record<string, unknown>;
    if (from.branchId && to.branchId) {
      payload = {
        transfer_type: 'branch_branch',
        from_branch: from.branchId,
        to_branch: to.branchId,
        notes: doc.notes || '',
        lines,
      };
    } else if (from.warehouseId && to.warehouseId) {
      payload = {
        transfer_type: 'warehouse_warehouse',
        from_warehouse: from.warehouseId,
        to_warehouse: to.warehouseId,
        notes: doc.notes || '',
        lines,
      };
    } else if (from.warehouseId && to.branchId) {
      payload = {
        transfer_type: 'warehouse_branch',
        from_warehouse: from.warehouseId,
        to_branch: to.branchId,
        notes: doc.notes || '',
        lines,
      };
    } else {
      throw new Error('Unsupported transfer source/destination combination');
    }
    const created = await createStockTransfer(payload);
    return stockTransferDtoToCanvas(created);
  }

  const warehouseId = from?.warehouseId || to?.warehouseId;
  if (!warehouseId) {
    throw new Error(
      'Could not map warehouse for this voucher — use a branch/warehouse name that exists on the server',
    );
  }

  if (doc.type === 'item-issue') {
    const created = await createStockDisbursement({
      warehouse: warehouseId,
      purpose: 'other',
      notes: doc.notes || '',
      lines,
    });
    return stockDisbursementDtoToCanvas(created);
  }

  if (doc.type === 'item-addition') {
    const created = await createStockAddition({
      warehouse: warehouseId,
      purpose: 'other',
      notes: doc.notes || '',
      lines,
    });
    return stockAdditionDtoToCanvas(created);
  }

  if (doc.type === 'item-destruction') {
    const created = await createStockScrap({
      warehouse: warehouseId,
      reason: doc.notes || 'scrap',
      lines,
    });
    return stockScrapDtoToCanvas(created);
  }

  throw new Error(`Unsupported stock document type: ${doc.type}`);
}

export async function cancelCanvasStockDoc(doc: CanvasStockDoc): Promise<void> {
  const id = String(doc.id || '');
  if (!id || isLocalCatalogId(id)) {
    throw new Error('لا يمكن إلغاء إذن غير محفوظ على الخادم');
  }
  switch (doc.type) {
    case 'item-transfer':
      await cancelStockTransfer(id);
      return;
    case 'item-issue':
      await cancelStockDisbursement(id);
      return;
    case 'item-addition':
      await cancelStockAddition(id);
      return;
    case 'item-destruction':
      await cancelStockScrap(id);
      return;
    default:
      throw new Error(`Unsupported stock document type: ${doc.type}`);
  }
}

export async function approveCanvasStockDoc(doc: CanvasStockDoc): Promise<CanvasStockDoc> {
  const id = String(doc.id || '');
  if (!id || isLocalCatalogId(id)) {
    throw new Error('لا يمكن اعتماد إذن غير محفوظ على الخادم');
  }
  switch (doc.type) {
    case 'item-transfer':
      return stockTransferDtoToCanvas(await approveStockTransfer(id));
    case 'item-issue':
      return stockDisbursementDtoToCanvas(await approveStockDisbursement(id));
    case 'item-addition':
      return stockAdditionDtoToCanvas(await approveStockAddition(id));
    case 'item-destruction':
      return stockScrapDtoToCanvas(await approveStockScrap(id));
    default:
      throw new Error(`Unsupported stock document type: ${doc.type}`);
  }
}
