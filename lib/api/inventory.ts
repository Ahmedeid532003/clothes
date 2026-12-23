import { apiFetch, apiFetchFormData } from './client';
import { cacheKey, cachedGet, invalidateApiCache, appendCachedListItem, removeCachedListItem, replaceCachedListItem } from './request-cache';

export type CatalogItem = {
  id: string;
  code: string;
  name_ar: string;
  name_en: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
};

export type WarehouseDto = {
  id: string;
  code: string;
  name_ar: string;
  name_en: string;
  manager_name: string;
  primary_branch: string | null;
  primary_branch_name?: string;
  is_sale_outlet?: boolean;
  is_active: boolean;
};

export type SeasonDto = {
  id: string;
  code: string;
  name_ar: string;
  name_en: string;
  is_open: boolean;
  is_current: boolean;
  starts_at: string | null;
  ends_at: string | null;
  barcode_prefix?: string;
  barcode_next_number?: number;
};

export type InventorySettingsDto = {
  default_reorder_percent: string;
  transfer_requires_approval?: boolean;
  pos_force_return_from_invoice?: boolean;
  pos_require_seller_on_scan?: boolean;
  pos_commission_basis?: 'seller' | 'product';
  pos_allow_multiple_sellers?: boolean;
  updated_at?: string;
};

export type ProductDto = {
  id: string;
  code: string;
  barcode: string;
  name_ar: string;
  name_en: string;
  description?: string;
  brand: string | null;
  section: string | null;
  classification: string | null;
  item?: string | null;
  supplier: string | null;
  season: string;
  brand_name?: string;
  section_name?: string;
  supplier_name?: string;
  classification_name?: string;
  item_name?: string;
  season_name?: string;
  purchase_price: string;
  markup_percent: string;
  sale_price: string;
  offer_price: string | null;
  reorder_percent: string;
  reorder_qty?: string;
  show_in_store?: boolean;
  commission_type?: 'none' | 'fixed' | 'percent';
  commission_value?: string;
  extra_units?: Array<{ unit_id?: string; unit_name?: string; pieces?: number }>;
  main_image_url?: string | null;
  gallery_urls?: string[];
  on_hand?: string;
  is_active: boolean;
  variants?: Array<{
    id: string;
    size: string;
    color: string;
    size_name: string;
    color_name: string;
    barcode?: string;
  }>;
};

export type StockBalanceDto = {
  id: string;
  warehouse: string;
  variant: string;
  warehouse_code: string;
  warehouse_name: string;
  branch_id?: string | null;
  branch_name?: string | null;
  product_code: string;
  product_name: string;
  size_name: string;
  color_name: string;
  quantity: string;
  purchase_price: string;
  sale_price: string;
  offer_price: string | null;
};

export type StockTransferLineDto = {
  variant: string;
  quantity: string;
  product_code?: string;
  product_name?: string;
  size_name?: string;
  color_name?: string;
  unit_cost?: string | number;
};

export type StockTransferDto = {
  id: string;
  code: string;
  transfer_type: string;
  from_warehouse: string;
  to_warehouse: string;
  from_branch: string | null;
  to_branch: string | null;
  from_warehouse_name: string;
  to_warehouse_name: string;
  from_branch_name?: string;
  to_branch_name?: string;
  status: string;
  requires_approval: boolean;
  notes: string;
  lines: StockTransferLineDto[];
  created_by_name?: string;
  created_at: string;
  approved_at?: string | null;
};

export type StockTransferOptions = {
  transfer_types: Array<{ key: string; label_ar: string }>;
  warehouses: Array<{
    id: string;
    code: string;
    name_ar: string;
    is_branch_sale: boolean;
  }>;
  branches: Array<{
    id: string;
    code: string;
    name_ar: string;
    sale_warehouse_id: string;
    sale_warehouse_name: string;
  }>;
  transfer_requires_approval: boolean;
  can_approve: boolean;
};

export type StockScrapDto = {
  id: string;
  code: string;
  warehouse: string;
  warehouse_name: string;
  reason: string;
  status: string;
  lines: StockTransferLineDto[];
  created_at: string;
};

function catalogApi(base: string) {
  const listPath = `${base}/`;
  return {
    list: () => cachedGet(cacheKey(listPath), () => apiFetch<CatalogItem[]>(listPath), 300_000),
    create: async (payload: Record<string, unknown>) => {
      const row = await apiFetch<CatalogItem>(listPath, { method: 'POST', body: JSON.stringify(payload) });
      appendCachedListItem<CatalogItem>(listPath, row);
      return row;
    },
    update: async (id: string, payload: Record<string, unknown>) => {
      const row = await apiFetch<CatalogItem>(`${base}/${id}/`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      replaceCachedListItem<CatalogItem>(listPath, row);
      return row;
    },
    remove: async (id: string) => {
      await apiFetch<void>(`${base}/${id}/`, { method: 'DELETE' });
      removeCachedListItem<CatalogItem>(listPath, id);
    },
  };
}

export const productSectionsApi = catalogApi('/inventory/sections');
export const brandsApi = catalogApi('/inventory/brands');
export const classificationsApi = catalogApi('/inventory/classifications');
export const sizesApi = catalogApi('/inventory/sizes');
export const catalogItemsApi = catalogApi('/inventory/items');
export const catalogUnitsApi = catalogApi('/inventory/units');
export const colorsApi = catalogApi('/inventory/colors');
export const supplierTypesApi = catalogApi('/inventory/supplier-types');
export const supplierGroupsApi = catalogApi('/inventory/supplier-groups');
export const supplierCategoriesApi = catalogApi('/inventory/supplier-categories');
export const supplierDepartmentsApi = catalogApi('/inventory/supplier-departments');

export async function fetchWarehouses(): Promise<WarehouseDto[]> {
  return cachedGet(cacheKey('/organization/warehouses/'), () => apiFetch<WarehouseDto[]>('/organization/warehouses/'), 300_000);
}

export async function createWarehouse(payload: Record<string, unknown>): Promise<WarehouseDto> {
  const listPath = '/organization/warehouses/';
  const branchId = String(payload.primary_branch_id ?? payload.primary_branch ?? '').trim();
  const body: Record<string, unknown> = { ...payload };
  if (branchId) {
    body.primary_branch_id = branchId;
    body.primary_branch = branchId;
  }

  const row = await apiFetch<WarehouseDto>(listPath, {
    method: 'POST',
    body: JSON.stringify(body),
  });
  appendCachedListItem<WarehouseDto>(listPath, row);
  return row;
}

export async function updateWarehouse(id: string, payload: Record<string, unknown>): Promise<WarehouseDto> {
  const row = await apiFetch<WarehouseDto>(`/organization/warehouses/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  replaceCachedListItem<WarehouseDto>('/organization/warehouses/', row);
  return row;
}

export async function deleteWarehouse(id: string): Promise<void> {
  await apiFetch<void>(`/organization/warehouses/${id}/`, { method: 'DELETE' });
  removeCachedListItem<WarehouseDto>('/organization/warehouses/', id);
}

export async function fetchSeasons(): Promise<SeasonDto[]> {
  return cachedGet(cacheKey('/organization/seasons/'), () => apiFetch<SeasonDto[]>('/organization/seasons/'), 300_000);
}

export async function createSeason(payload: Record<string, unknown>): Promise<SeasonDto> {
  const row = await apiFetch<SeasonDto>('/organization/seasons/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  appendCachedListItem<SeasonDto>('/organization/seasons/', row);
  return row;
}

export async function updateSeason(id: string, payload: Record<string, unknown>): Promise<SeasonDto> {
  const row = await apiFetch<SeasonDto>(`/organization/seasons/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  replaceCachedListItem<SeasonDto>('/organization/seasons/', row);
  return row;
}

export async function deleteSeason(id: string): Promise<void> {
  await apiFetch<void>(`/organization/seasons/${id}/`, { method: 'DELETE' });
  removeCachedListItem<SeasonDto>('/organization/seasons/', id);
}

export async function fetchProducts(): Promise<ProductDto[]> {
  return cachedGet(cacheKey('/inventory/products/'), () => apiFetch<ProductDto[]>('/inventory/products/'), 300_000);
}

export async function createProduct(payload: Record<string, unknown>): Promise<ProductDto> {
  const row = await apiFetch<ProductDto>('/inventory/products/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  // Full invalidate — append-only can leave a one-row cache that hides DB siblings.
  invalidateApiCache('/inventory/products/');
  invalidateApiCache('/inventory/stock-balances/');
  return row;
}

export async function updateProduct(id: string, payload: Record<string, unknown>): Promise<ProductDto> {
  const row = await apiFetch<ProductDto>(`/inventory/products/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  invalidateApiCache('/inventory/products/');
  invalidateApiCache('/inventory/stock-balances/');
  return row;
}

export async function uploadProductImages(
  id: string,
  files: {
    mainImage?: File | null;
    gallery?: Array<File | null | undefined>;
  },
): Promise<ProductDto> {
  const fd = new FormData();
  if (files.mainImage) fd.append('main_image', files.mainImage);
  (files.gallery || []).forEach((file, idx) => {
    if (file) fd.append(`gallery_${idx}`, file);
  });
  const row = await apiFetchFormData<ProductDto>(`/inventory/products/${id}/images/`, fd, 'POST');
  invalidateApiCache('/inventory/products/');
  return row;
}

export async function deleteProduct(id: string): Promise<void> {
  await apiFetch<void>(`/inventory/products/${id}/`, { method: 'DELETE' });
  removeCachedListItem<ProductDto>('/inventory/products/', id);
  invalidateApiCache('/inventory/stock-balances/');
}

export async function fetchProduct(id: string): Promise<ProductDto> {
  return apiFetch<ProductDto>(`/inventory/products/${id}/`);
}

export async function fetchNextBarcode(params?: {
  season?: string;
  size?: string;
  color?: string;
}): Promise<{
  barcode: string;
  season_id: string;
  barcode_prefix: string;
  size_code?: string | null;
  color_code?: string | null;
}> {
  const sp = new URLSearchParams();
  if (params?.season) sp.set('season', params.season);
  if (params?.size) sp.set('size', params.size);
  if (params?.color) sp.set('color', params.color);
  const qs = sp.toString();
  return apiFetch(qs ? `/inventory/products/next-barcode/?${qs}` : '/inventory/products/next-barcode/');
}

export type BarcodePreviewRow = {
  size_id?: string;
  color_id?: string;
  size_code?: string;
  color_code?: string;
  size_name?: string;
  color_name?: string;
  barcode_preview: string;
  prefix?: string;
};

export async function fetchBarcodePreviews(params: {
  season: string;
  sizes: string[];
  colors: string[];
}): Promise<{ rows: BarcodePreviewRow[] }> {
  const sp = new URLSearchParams();
  sp.set('season', params.season);
  if (params.sizes.length) sp.set('sizes', params.sizes.join(','));
  if (params.colors.length) sp.set('colors', params.colors.join(','));
  return apiFetch(`/inventory/products/barcode-preview/?${sp.toString()}`);
}

export async function fetchInventorySettings(): Promise<InventorySettingsDto> {
  return apiFetch<InventorySettingsDto>('/inventory/inventory-settings/');
}

export async function updateInventorySettings(
  payload: Partial<InventorySettingsDto>,
): Promise<InventorySettingsDto> {
  return apiFetch<InventorySettingsDto>('/inventory/inventory-settings/', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function fetchStockBalances(warehouseId?: string): Promise<StockBalanceDto[]> {
  const url = warehouseId
    ? `/inventory/stock-balances/?warehouse=${warehouseId}`
    : '/inventory/stock-balances/';
  return cachedGet(cacheKey(url), () => apiFetch<StockBalanceDto[]>(url), 300_000);
}

export type MgmtDashboardDto = {
  summary: {
    products_count: number;
    composite_products_count: number;
    total_stock_quantity: string;
    total_purchase_value: string;
    total_sale_value: string;
    profit_margin_percent: string;
  };
  stock_by_warehouse: Array<{
    warehouse_code: string;
    warehouse_name: string;
    quantity: string;
    sale_value: string;
  }>;
  stock_by_classification: Array<{
    classification_code: string;
    classification_name: string;
    quantity: string;
    sale_value: string;
  }>;
  low_stock_alerts: Array<{
    product_code: string;
    product_name: string;
    remaining_qty: string;
    threshold_qty: string;
    reorder_percent: string;
  }>;
  reorder_warning: string;
  composite_products: Array<{
    code: string;
    name: string;
    description: string;
    sell_price: string;
  }>;
  recent_permits: Array<{
    type: 'transfer' | 'disbursement' | 'addition' | 'scrap';
    code: string;
    status: string;
    purpose: string;
    date: string;
    from_warehouse_code: string;
    from_warehouse_name: string;
    to_warehouse_code: string;
    to_warehouse_name: string;
    items_qty: string;
  }>;
};

export async function fetchMgmtDashboard(): Promise<MgmtDashboardDto> {
  return cachedGet(
    cacheKey('/inventory/mgmt-dashboard/'),
    () => apiFetch<MgmtDashboardDto>('/inventory/mgmt-dashboard/'),
    120_000,
  );
}

export type SupplierListFilters = {
  entity_kind?: string;
  settlement_mode?: string;
  supplier_type?: string;
  supplier_group?: string;
};

export type SupplierDto = CatalogItem & {
  supplier_type: string;
  supplier_group: string;
  supplier_type_name?: string;
  supplier_group_name?: string;
  supplier_type_kind?: string;
  supplier_group_mode?: string;
  supplier_category?: string | null;
  supplier_department?: string | null;
  supplier_category_name?: string;
  supplier_department_name?: string;
  supplier_category_kind?: string;
  supplier_department_kind?: string;
  contact_name?: string;
  contact_title?: string;
  weekly_inventory_day?: string;
  is_also_customer?: boolean;
  linked_customer?: string | null;
  linked_customer_code?: string;
  linked_customer_name?: string;
  phone?: string;
  whatsapp?: string;
  notes?: string;
  profile_data?: Record<string, unknown>;
};

export async function fetchSuppliers(filters?: SupplierListFilters): Promise<SupplierDto[]> {
  const params = new URLSearchParams();
  if (filters?.entity_kind) params.set('entity_kind', filters.entity_kind);
  if (filters?.settlement_mode) params.set('settlement_mode', filters.settlement_mode);
  if (filters?.supplier_type) params.set('supplier_type', filters.supplier_type);
  if (filters?.supplier_group) params.set('supplier_group', filters.supplier_group);
  const q = params.toString();
  const path = `/inventory/suppliers/${q ? `?${q}` : ''}`;
  const list = await cachedGet(cacheKey(path), () => apiFetch<SupplierDto[]>(path), 120_000);
  return Array.isArray(list) ? list : [];
}

export async function createSupplier(payload: Record<string, unknown>) {
  const created = await apiFetch<SupplierDto>('/inventory/suppliers/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  appendCachedListItem('/inventory/suppliers/', created);
  return created;
}

export async function updateSupplier(id: string, payload: Record<string, unknown>) {
  const updated = await apiFetch<SupplierDto>(`/inventory/suppliers/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  replaceCachedListItem('/inventory/suppliers/', updated);
  return updated;
}

export async function deleteSupplier(id: string): Promise<void> {
  await apiFetch<void>(`/inventory/suppliers/${id}/`, { method: 'DELETE' });
  removeCachedListItem('/inventory/suppliers/', id);
}

export async function syncProductVariants(
  productId: string,
  sizeIds: string[],
  colorIds: string[],
): Promise<ProductDto> {
  const row = await apiFetch<ProductDto>(`/inventory/products/${productId}/variants/`, {
    method: 'POST',
    body: JSON.stringify({ size_ids: sizeIds, color_ids: colorIds }),
  });
  invalidateApiCache('/inventory/products/');
  invalidateApiCache('/inventory/stock-balances/');
  return row;
}

export async function fetchStockTransferOptions(): Promise<StockTransferOptions> {
  return apiFetch<StockTransferOptions>('/inventory/stock-transfers/options/');
}

export async function fetchStockTransfers(): Promise<StockTransferDto[]> {
  return cachedGet(cacheKey('/inventory/stock-transfers/'), () => apiFetch<StockTransferDto[]>('/inventory/stock-transfers/'), 60_000);
}

export async function createStockTransfer(payload: Record<string, unknown>): Promise<StockTransferDto> {
  const row = await apiFetch<StockTransferDto>('/inventory/stock-transfers/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  invalidateApiCache('/inventory/stock-transfers/');
  invalidateApiCache('/inventory/stock-balances/');
  return row;
}

export async function submitStockTransfer(id: string): Promise<StockTransferDto> {
  return apiFetch<StockTransferDto>(`/inventory/stock-transfers/${id}/submit/`, { method: 'POST' });
}

export async function approveStockTransfer(id: string): Promise<StockTransferDto> {
  const row = await apiFetch<StockTransferDto>(`/inventory/stock-transfers/${id}/approve/`, { method: 'POST' });
  invalidateApiCache('/inventory/stock-transfers/');
  invalidateApiCache('/inventory/stock-balances/');
  return row;
}

export async function cancelStockTransfer(id: string): Promise<StockTransferDto> {
  const row = await apiFetch<StockTransferDto>(`/inventory/stock-transfers/${id}/cancel/`, {
    method: 'POST',
  });
  invalidateApiCache('/inventory/stock-transfers/');
  invalidateApiCache('/inventory/stock-balances/');
  return row;
}

export async function fetchStockScrap(): Promise<StockScrapDto[]> {
  return cachedGet(cacheKey('/inventory/stock-scrap/'), () => apiFetch<StockScrapDto[]>('/inventory/stock-scrap/'), 60_000);
}

export async function createStockScrap(payload: Record<string, unknown>): Promise<StockScrapDto> {
  const row = await apiFetch<StockScrapDto>('/inventory/stock-scrap/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  invalidateApiCache('/inventory/stock-scrap/');
  invalidateApiCache('/inventory/stock-balances/');
  return row;
}

export async function approveStockScrap(id: string): Promise<StockScrapDto> {
  const row = await apiFetch<StockScrapDto>(`/inventory/stock-scrap/${id}/approve/`, {
    method: 'POST',
  });
  invalidateApiCache('/inventory/stock-scrap/');
  invalidateApiCache('/inventory/stock-balances/');
  return row;
}

export async function cancelStockScrap(id: string): Promise<StockScrapDto> {
  const row = await apiFetch<StockScrapDto>(`/inventory/stock-scrap/${id}/cancel/`, {
    method: 'POST',
  });
  invalidateApiCache('/inventory/stock-scrap/');
  invalidateApiCache('/inventory/stock-balances/');
  return row;
}

export type StockVoucherLineDto = {
  id?: string;
  variant: string;
  quantity: string;
  product_code?: string;
  product_name?: string;
  size_name?: string;
  color_name?: string;
};

export type StockVoucherOptions = {
  warehouses: Array<{ id: string; code: string; name_ar: string }>;
  purposes: Array<{ key: string; label_ar: string }>;
};

export type StockDisbursementDto = {
  id: string;
  code: string;
  warehouse: string;
  warehouse_name: string;
  purpose: string;
  purpose_label: string;
  notes: string;
  status: string;
  lines: StockVoucherLineDto[];
  created_at: string;
  approved_at?: string | null;
};

export type StockAdditionDto = {
  id: string;
  code: string;
  warehouse: string;
  warehouse_name: string;
  purpose: string;
  purpose_label: string;
  notes: string;
  status: string;
  lines: StockVoucherLineDto[];
  created_at: string;
  approved_at?: string | null;
};

export async function fetchStockDisbursementOptions(): Promise<StockVoucherOptions> {
  return apiFetch<StockVoucherOptions>('/inventory/stock-disbursements/options/');
}

export async function fetchStockDisbursements(): Promise<StockDisbursementDto[]> {
  return cachedGet(cacheKey('/inventory/stock-disbursements/'), () => apiFetch<StockDisbursementDto[]>('/inventory/stock-disbursements/'), 60_000);
}

export async function createStockDisbursement(
  payload: Record<string, unknown>,
): Promise<StockDisbursementDto> {
  const row = await apiFetch<StockDisbursementDto>('/inventory/stock-disbursements/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  invalidateApiCache('/inventory/stock-disbursements/');
  invalidateApiCache('/inventory/stock-balances/');
  return row;
}

export async function approveStockDisbursement(id: string): Promise<StockDisbursementDto> {
  const row = await apiFetch<StockDisbursementDto>(`/inventory/stock-disbursements/${id}/approve/`, {
    method: 'POST',
  });
  invalidateApiCache('/inventory/stock-disbursements/');
  invalidateApiCache('/inventory/stock-balances/');
  return row;
}

export async function cancelStockDisbursement(id: string): Promise<StockDisbursementDto> {
  const row = await apiFetch<StockDisbursementDto>(`/inventory/stock-disbursements/${id}/cancel/`, {
    method: 'POST',
  });
  invalidateApiCache('/inventory/stock-disbursements/');
  invalidateApiCache('/inventory/stock-balances/');
  return row;
}

export async function fetchStockAdditionOptions(): Promise<StockVoucherOptions> {
  return apiFetch<StockVoucherOptions>('/inventory/stock-additions/options/');
}

export async function fetchStockAdditions(): Promise<StockAdditionDto[]> {
  return cachedGet(cacheKey('/inventory/stock-additions/'), () => apiFetch<StockAdditionDto[]>('/inventory/stock-additions/'), 60_000);
}

export async function createStockAddition(
  payload: Record<string, unknown>,
): Promise<StockAdditionDto> {
  const row = await apiFetch<StockAdditionDto>('/inventory/stock-additions/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  invalidateApiCache('/inventory/stock-additions/');
  invalidateApiCache('/inventory/stock-balances/');
  return row;
}

export async function approveStockAddition(id: string): Promise<StockAdditionDto> {
  const row = await apiFetch<StockAdditionDto>(`/inventory/stock-additions/${id}/approve/`, {
    method: 'POST',
  });
  invalidateApiCache('/inventory/stock-additions/');
  invalidateApiCache('/inventory/stock-balances/');
  return row;
}

export async function cancelStockAddition(id: string): Promise<StockAdditionDto> {
  const row = await apiFetch<StockAdditionDto>(`/inventory/stock-additions/${id}/cancel/`, {
    method: 'POST',
  });
  invalidateApiCache('/inventory/stock-additions/');
  invalidateApiCache('/inventory/stock-balances/');
  return row;
}

export type StockValuationRow = {
  balance_id?: string;
  product_id?: string;
  warehouse_code?: string;
  warehouse_name?: string;
  product_code: string;
  product_name: string;
  supplier_name?: string;
  section_name?: string;
  brand_name?: string;
  size_name?: string;
  color_name?: string;
  quantity: string;
  purchase_price: string;
  sale_price: string;
  offer_price: string;
  purchase_value: string;
  sale_value: string;
  offer_value: string;
};

export type StockValuationReport = {
  rows: StockValuationRow[];
  totals: {
    quantity: string;
    purchase_value: string;
    sale_value: string;
    offer_value: string;
  };
};

export async function fetchStockValuation(params: {
  warehouse?: string;
  season?: string;
  merge?: boolean;
}): Promise<StockValuationReport> {
  const sp = new URLSearchParams();
  if (params.warehouse) sp.set('warehouse', params.warehouse);
  if (params.season) sp.set('season', params.season);
  if (params.merge) sp.set('merge', '1');
  const qs = sp.toString();
  return apiFetch<StockValuationReport>(
    qs ? `/inventory/stock-valuation/?${qs}` : '/inventory/stock-valuation/',
  );
}

export type StockCountLineDto = {
  id: string;
  variant: string;
  product_code: string;
  product_name: string;
  section_name: string;
  size_name: string;
  color_name: string;
  sale_price: string;
  system_qty: string;
  counted_qty: string;
  variance: string;
  variance_value: string;
  count_value: string;
};

export type StockCountDto = {
  id: string;
  code: string;
  branch: string | null;
  branch_name?: string;
  warehouse: string;
  warehouse_name: string;
  count_mode: 'filter' | 'order';
  count_mode_label?: string;
  scan_order: string | null;
  scan_order_code?: string;
  supplier: string | null;
  supplier_name?: string;
  supplier_group: string | null;
  supplier_group_name?: string;
  section: string | null;
  section_name?: string;
  brand: string | null;
  brand_name?: string;
  classification: string | null;
  classification_name?: string;
  product: string | null;
  product_name_filter?: string;
  notes: string;
  status: string;
  addition_voucher: string | null;
  addition_code?: string;
  disbursement_voucher: string | null;
  disbursement_code?: string;
  line_count?: number;
  total_variance_value?: string;
  created_by_name?: string;
  lines: StockCountLineDto[];
  created_at: string;
  approved_at: string | null;
};

export async function fetchStockCount(id: string): Promise<StockCountDto> {
  return apiFetch<StockCountDto>(`/inventory/stock-count/${id}/`);
}

export async function fetchStockCounts(): Promise<StockCountDto[]> {
  return cachedGet(cacheKey('/inventory/stock-count/'), () => apiFetch<StockCountDto[]>('/inventory/stock-count/'), 60_000);
}

export async function createStockCount(payload: Record<string, unknown>): Promise<StockCountDto> {
  const body = { ...payload };
  if (Array.isArray(body.lines)) {
    body.lines = (body.lines as Array<Record<string, unknown>>).map((row) => ({
      variant: row.variant ?? row.variant_id,
      system_qty: row.system_qty ?? 0,
      counted_qty: row.counted_qty ?? row.system_qty ?? 0,
    }));
  }
  const row = await apiFetch<StockCountDto>('/inventory/stock-count/', {
    method: 'POST',
    body: JSON.stringify(body),
  });
  invalidateApiCache('/inventory/stock-count/');
  return row;
}

export async function updateStockCount(
  id: string,
  payload: Record<string, unknown>,
): Promise<StockCountDto> {
  return apiFetch<StockCountDto>(`/inventory/stock-count/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function approveStockCount(id: string): Promise<StockCountDto> {
  const row = await apiFetch<StockCountDto>(`/inventory/stock-count/${id}/approve/`, { method: 'POST' });
  invalidateApiCache('/inventory/stock-count/');
  invalidateApiCache('/inventory/stock-balances/');
  return row;
}

export async function undoStockCount(id: string): Promise<StockCountDto> {
  return apiFetch<StockCountDto>(`/inventory/stock-count/${id}/undo/`, { method: 'POST', body: '{}' });
}

export async function cancelStockCount(id: string): Promise<StockCountDto> {
  return apiFetch<StockCountDto>(`/inventory/stock-count/${id}/cancel/`, { method: 'POST', body: '{}' });
}

export async function deleteStockCount(id: string): Promise<void> {
  await apiFetch<void>(`/inventory/stock-count/${id}/`, { method: 'DELETE' });
}

export async function loadOrderIntoStockCount(
  id: string,
  code: string,
): Promise<StockCountDto> {
  return apiFetch<StockCountDto>(`/inventory/stock-count/${id}/load-order/`, {
    method: 'POST',
    body: JSON.stringify({ code }),
  });
}

export type SupplierGroupInventoryRow = {
  variant_id: string;
  product_id: string;
  product_code: string;
  product_name: string;
  supplier_id: string | null;
  supplier_name: string;
  size_name: string;
  color_name: string;
  purchased_qty: string;
  purchased_cost: string;
  sold_qty: string;
  sold_amount: string;
  stock_qty: string;
  expected_stock: string;
  diff_qty: string;
  return_qty: string;
  stock_value: string;
};

export type SupplierGroupInventoryReport = {
  supplier_group_id: string;
  supplier_group_name: string;
  warehouse_id: string;
  season_id: string | null;
  rows: SupplierGroupInventoryRow[];
  totals: {
    purchased_qty: string;
    purchased_cost: string;
    sold_qty: string;
    sold_amount: string;
    stock_qty: string;
    expected_stock: string;
    diff_qty: string;
    return_qty: string;
    stock_value: string;
  };
};

export async function fetchSupplierGroupInventoryReport(params: {
  supplier_group: string;
  warehouse: string;
  season?: string;
}): Promise<SupplierGroupInventoryReport> {
  const sp = new URLSearchParams();
  sp.set('supplier_group', params.supplier_group);
  sp.set('warehouse', params.warehouse);
  if (params.season) sp.set('season', params.season);
  return apiFetch<SupplierGroupInventoryReport>(
    `/inventory/reports/supplier-group/?${sp.toString()}`,
  );
}

export type CompositeProductDto = {
  id: string;
  code: string;
  barcode: string;
  name_ar: string;
  name_en: string;
  sale_price: string;
  offer_price: string | null;
  cost_price?: string;
  classification?: string | null;
  classification_name?: string;
  is_active: boolean;
  lines: Array<{
    id: string;
    variant: string;
    quantity: string;
    product_code: string;
    product_name: string;
    size_name: string;
    color_name: string;
    cost_price?: string;
  }>;
};

export async function fetchCompositeProducts(): Promise<CompositeProductDto[]> {
  return cachedGet(cacheKey('/inventory/composite-products/'), () => apiFetch<CompositeProductDto[]>('/inventory/composite-products/'), 300_000);
}

export async function createCompositeProduct(
  payload: Record<string, unknown>,
): Promise<CompositeProductDto> {
  const row = await apiFetch<CompositeProductDto>('/inventory/composite-products/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  appendCachedListItem<CompositeProductDto>('/inventory/composite-products/', row);
  return row;
}

export async function updateCompositeProduct(
  id: string,
  payload: Record<string, unknown>,
): Promise<CompositeProductDto> {
  return apiFetch<CompositeProductDto>(`/inventory/composite-products/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteCompositeProduct(id: string): Promise<void> {
  await apiFetch<void>(`/inventory/composite-products/${id}/`, { method: 'DELETE' });
  removeCachedListItem<CompositeProductDto>('/inventory/composite-products/', id);
}

export type PriceAdjustmentDto = {
  id: string;
  code: string;
  scope: string;
  target: string;
  mode: string;
  direction: string;
  value: string;
  supplier?: string | null;
  supplier_name?: string;
  season?: string | null;
  season_name?: string;
  products_affected: number;
  supplier_account_amount: string | null;
  offer_starts_at: string | null;
  offer_ends_at: string | null;
  notes?: string;
  is_bulk?: boolean;
  created_by_name?: string;
  created_at: string;
};

export async function fetchPriceAdjustments(): Promise<PriceAdjustmentDto[]> {
  return apiFetch<PriceAdjustmentDto[]>('/inventory/price-adjustments/');
}

export async function applyPriceAdjustment(
  payload: Record<string, unknown>,
): Promise<PriceAdjustmentDto> {
  return apiFetch<PriceAdjustmentDto>('/inventory/price-adjustments/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export type PriceAdjustmentPreviewRow = {
  product_id: string;
  code: string;
  name_ar: string;
  supplier_name: string;
  current_price: string;
  new_price: string;
  stock_qty?: string;
  account_delta?: string;
};

export async function previewPriceAdjustment(
  payload: Record<string, unknown>,
): Promise<{
  count: number;
  rows: PriceAdjustmentPreviewRow[];
  supplier_account_delta?: string;
}> {
  return apiFetch('/inventory/price-adjustments/preview/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export type OkazionNoticeRow = {
  product_id: string;
  code: string;
  barcode: string;
  name_ar: string;
  brand_name: string;
  section_name: string;
  classification_name: string;
  supplier_name: string;
  stock_qty: string;
  qty?: string;
  old_purchase_price: string;
  old_sale_price: string;
  mode: 'percent' | 'amount';
  value: string;
  enabled: boolean;
  excluded?: boolean;
  has_discount: boolean;
  new_purchase_price: string;
  markup_percent: string;
  new_offer_price?: string;
  new_sale_price: string;
  offer_discount_per_unit?: string;
  total_discount_value: string;
  account_delta: string;
};

export type OkazionNoticeListItem = {
  id: string;
  code: string;
  season_id: string;
  season_name: string;
  supplier_id: string;
  supplier_name: string;
  notice_date: string;
  user_name: string;
  total_value: string;
  products_affected: number;
  offer_starts_at?: string | null;
  offer_ends_at?: string | null;
  offer_end_date?: string | null;
  is_offer_stopped?: boolean;
  notes?: string;
};

export async function previewOkazionNotice(payload: Record<string, unknown>): Promise<{
  count: number;
  total_discount_value: string;
  supplier_account_delta: string;
  rows: OkazionNoticeRow[];
}> {
  return apiFetch('/inventory/okazion-notice/preview/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function applyOkazionNotice(payload: Record<string, unknown>): Promise<{
  id: string;
  code: string;
  products_affected: number;
  supplier_account_amount: string;
  total_discount_value: string;
  default_branch_id?: string | null;
  rows: OkazionNoticeRow[];
}> {
  return apiFetch('/inventory/okazion-notice/apply/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

function okazionNoticeFromAdjustment(row: PriceAdjustmentDto): OkazionNoticeListItem {
  const notes = String(row.notes || '');
  return {
    id: row.id,
    code: row.code,
    season_id: String(row.season || ''),
    season_name: row.season_name || '',
    supplier_id: String(row.supplier || ''),
    supplier_name: row.supplier_name || '',
    notice_date: String(row.created_at || '').slice(0, 10),
    user_name: row.created_by_name || '',
    total_value: String(row.supplier_account_amount || '0'),
    products_affected: row.products_affected || 0,
    offer_starts_at: row.offer_starts_at,
    offer_ends_at: row.offer_ends_at,
    offer_end_date: row.offer_ends_at,
    is_offer_stopped: notes.includes('[STOPPED]'),
    notes: notes.replace('[STOPPED]', '').trim(),
  };
}

async function fetchOkazionNoticesFromAdjustments(limit = 200): Promise<OkazionNoticeListItem[]> {
  const rows = await fetchPriceAdjustments();
  return (rows || [])
    .filter((row) => String(row.code || '').startsWith('OKZ'))
    .slice(0, limit)
    .map(okazionNoticeFromAdjustment);
}

export async function fetchOkazionNotices(limit = 200): Promise<OkazionNoticeListItem[]> {
  try {
    const rows = await apiFetch<OkazionNoticeListItem[]>(`/inventory/okazion-notices/?limit=${limit}`);
    if (Array.isArray(rows)) return rows;
  } catch {
    /* قائمة الأوكازيون على الخادم قد تتعطل — نقرأ الإشعارات المحفوظة من تعديلات الأسعار */
  }
  return fetchOkazionNoticesFromAdjustments(limit);
}

export async function fetchOkazionNotice(id: string): Promise<{
  id: string;
  code: string;
  season_id?: string;
  season_name: string;
  supplier_id?: string;
  supplier_name: string;
  notice_date: string;
  user_name: string;
  total_value: string;
  products_affected?: number;
  offer_starts_at?: string | null;
  offer_ends_at?: string | null;
  is_offer_stopped?: boolean;
  notes?: string;
  lines: OkazionNoticeRow[];
}> {
  try {
    return await apiFetch(`/inventory/okazion-notices/${id}/`);
  } catch (err) {
    const rows = await fetchOkazionNoticesFromAdjustments(500);
    const hit = rows.find((row) => row.id === id);
    if (!hit) throw err;
    return { ...hit, lines: [] };
  }
}

export async function deleteOkazionNotice(id: string): Promise<void> {
  await apiFetch<void>(`/inventory/okazion-notices/${id}/`, { method: 'DELETE' });
}

export async function stopOkazionNotice(id: string): Promise<void> {
  await apiFetch(`/inventory/okazion-notices/${id}/stop/`, { method: 'POST', body: '{}' });
}

export type StoreOfferNoticeRow = {
  product_id: string;
  code: string;
  barcode: string;
  name_ar: string;
  brand_name: string;
  section_name: string;
  classification_name: string;
  supplier_name: string;
  stock_qty: string;
  qty?: string;
  old_sale_price: string;
  mode: 'percent' | 'amount';
  value: string;
  enabled: boolean;
  excluded?: boolean;
  has_discount: boolean;
  new_offer_price: string;
  new_sale_price: string;
  total_discount_value: string;
};

export type StoreOfferNoticeListItem = {
  id: string;
  code: string;
  season_id: string;
  season_name: string;
  supplier_id: string;
  supplier_name: string;
  notice_date: string;
  user_name: string;
  total_value: string;
  products_affected: number;
  mode?: string;
  value?: string;
  notes?: string;
  is_bulk?: boolean;
  offer_starts_at?: string | null;
  offer_ends_at?: string | null;
};

export async function previewStoreOfferNotice(payload: Record<string, unknown>): Promise<{
  count: number;
  total_discount_value: string;
  rows: StoreOfferNoticeRow[];
}> {
  return apiFetch('/inventory/store-offer-notice/preview/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function applyStoreOfferNotice(payload: Record<string, unknown>): Promise<{
  id: string;
  code: string;
  products_affected: number;
  total_discount_value: string;
  default_branch_id?: string | null;
  rows: StoreOfferNoticeRow[];
}> {
  return apiFetch('/inventory/store-offer-notice/apply/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchStoreOfferNotices(limit = 200): Promise<StoreOfferNoticeListItem[]> {
  return apiFetch(`/inventory/store-offer-notices/?limit=${limit}`);
}

export async function fetchStoreOfferNotice(id: string): Promise<{
  id: string;
  code: string;
  notice_date: string;
  lines: StoreOfferNoticeRow[];
}> {
  return apiFetch(`/inventory/store-offer-notices/${id}/`);
}

export type BarcodeLabelDto = {
  variant_id: string;
  product_code: string;
  product_name: string;
  size_name: string;
  color_name: string;
  barcode: string;
  sale_price: string;
  offer_price?: string;
  quantity: string;
  branch_name?: string;
  brand_name?: string;
  supplier_name?: string;
  section_name?: string;
  scale_barcode?: string;
  label_kind?: string;
};

export async function fetchBarcodeLabels(params: {
  warehouse?: string;
  q?: string;
  product?: string;
  purchase_invoice?: string;
  price_adjustment?: string;
  okazion_notice?: string;
  store_offer_notice?: string;
  branch?: string;
}): Promise<BarcodeLabelDto[]> {
  const sp = new URLSearchParams();
  if (params.warehouse) sp.set('warehouse', params.warehouse);
  if (params.q) sp.set('q', params.q);
  if (params.product) sp.set('product', params.product);
  if (params.purchase_invoice) sp.set('purchase_invoice', params.purchase_invoice);
  if (params.price_adjustment) sp.set('price_adjustment', params.price_adjustment);
  if (params.okazion_notice) sp.set('okazion_notice', params.okazion_notice);
  if (params.store_offer_notice) sp.set('store_offer_notice', params.store_offer_notice);
  if (params.branch) sp.set('branch', params.branch);
  const qs = sp.toString();
  return apiFetch<BarcodeLabelDto[]>(
    qs ? `/inventory/barcode-labels/?${qs}` : '/inventory/barcode-labels/',
  );
}

export type SupplierAccountEntryDto = {
  id: string;
  code: string;
  supplier: string;
  supplier_name: string;
  entry_type: 'debit' | 'credit';
  amount: string;
  signed_amount: string;
  source_type: 'sale' | 'price_adjustment' | '';
  source_code: string;
  sale_id: string | null;
  price_adjustment_id: string | null;
  notes: string;
  created_at: string;
};

export type SupplierAccountLedger = {
  rows: SupplierAccountEntryDto[];
  count: number;
  summary: {
    debit_total: string;
    credit_total: string;
    balance: string;
  };
};

export type CounterpartyStatementRow = {
  id: string;
  date: string;
  description: string;
  debit: string;
  credit: string;
  role: 'supplier' | 'customer';
  source_type: string;
  source_code: string;
  branch_name?: string;
  created_at: string;
};

export type CounterpartyStatement = {
  supplier_id: string;
  supplier_code: string;
  supplier_name: string;
  is_also_customer: boolean;
  linked_customer: { id: string; code: string; name_ar: string } | null;
  rows: CounterpartyStatementRow[];
  count: number;
  summary: {
    debit_total: string;
    credit_total: string;
    net_balance: string;
    net_label: string;
  };
};

export async function fetchSupplierAccountLedger(params: {
  supplier?: string;
  from?: string;
  to?: string;
  unified?: boolean;
}): Promise<SupplierAccountLedger | CounterpartyStatement> {
  const sp = new URLSearchParams();
  if (params.supplier) sp.set('supplier', params.supplier);
  if (params.from) sp.set('from', params.from);
  if (params.to) sp.set('to', params.to);
  if (params.unified) sp.set('unified', '1');
  const qs = sp.toString();
  return apiFetch(
    qs ? `/inventory/supplier-accounts/?${qs}` : '/inventory/supplier-accounts/',
  );
}

export type SupplierStatementRow = {
  id: string;
  date: string;
  document_code: string;
  season_id: string;
  season_name: string;
  transaction_type: string;
  transaction_label: string;
  purchases_total: string;
  purchases_discount: string;
  purchases_net: string;
  returns_total: string;
  returns_discount: string;
  returns_net: string;
  okazion_discount: string;
  payment_cash: string;
  payment_papers: string;
  debit: string;
  credit: string;
  balance: string;
  notes: string;
  source_type: string;
  source_id: string;
  navigate_tab: string;
};

export type SupplierAccountStatement = {
  view: 'detailed' | 'general';
  supplier: { id: string; code: string; name_ar: string };
  season_id: string;
  season_name: string;
  rows: SupplierStatementRow[];
  count: number;
  summary: {
    columns: Record<string, string>;
    net_purchases: string;
    net_after_returns_discount: string;
    net_payments: string;
    closing_balance: string;
    closing_debit: string;
    closing_credit: string;
    balance_label: string;
    actual_supplier_sales: string;
  };
};

export async function fetchSupplierAccountStatement(params: {
  supplier: string;
  season?: string;
  from?: string;
  to?: string;
  view?: 'detailed' | 'general';
}): Promise<SupplierAccountStatement> {
  const sp = new URLSearchParams({ statement: '1' });
  sp.set('supplier', params.supplier);
  if (params.season) sp.set('season', params.season);
  if (params.from) sp.set('from', params.from);
  if (params.to) sp.set('to', params.to);
  if (params.view) sp.set('view', params.view);
  return apiFetch(`/inventory/supplier-accounts/?${sp.toString()}`);
}
