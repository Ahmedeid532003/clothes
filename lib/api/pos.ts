import { apiFetch } from './client';
import { invalidateApiCache } from './request-cache';

export type PosContext = {
  branch: { id: string; code: string; name_ar: string; name_en: string };
  warehouse: { id: string; code: string; name_ar: string };
  is_pos: boolean;
  message_ar: string;
  message_en: string;
};

export type PosVariantHit = {
  variant_id: string;
  size_name: string;
  color_name: string;
  barcode: string;
  quantity_available: string;
  branch_quantity_available?: string;
  unit_price: string;
  sale_price?: string;
  offer_price?: string | null;
  offer_discount_per_unit?: string;
  discount_percent?: string;
};

export type PosProductHit = {
  id: string;
  code: string;
  name_ar: string;
  barcode: string;
  sale_price: string;
  offer_price?: string | null;
  season?: string;
  season_name?: string;
  is_current_season?: boolean;
  variants: PosVariantHit[];
};

/** سعر البيع الفعلي: سعر العرض إن كان أقل من سعر البيع. */
export function effectivePosSellPrice(
  salePrice: string | number | null | undefined,
  offerPrice?: string | number | null,
): number {
  const sale = Number(salePrice) || 0;
  const offer = Number(offerPrice) || 0;
  if (offer > 0 && (sale <= 0 || offer < sale)) return offer;
  return sale;
}

export function posProductSellPrice(product: {
  sale_price?: string | number | null;
  offer_price?: string | number | null;
  variants?: Array<{ sale_price?: string | null; offer_price?: string | null; unit_price?: string | null }>;
}): number {
  const variant = (product.variants || []).find((row) => Number(row.offer_price) > 0) || product.variants?.[0];
  const sale = variant?.sale_price || variant?.unit_price || product.sale_price;
  const offer = [variant?.offer_price, product.offer_price].find((value) => Number(value) > 0);
  return effectivePosSellPrice(sale, offer);
}

export type PosCompositeComponent = {
  variant_id: string;
  product_code: string;
  product_name: string;
  size_name: string;
  color_name: string;
  quantity_per_set: string;
  quantity_available: string;
};

export type PosCompositeHit = {
  id: string;
  code: string;
  name_ar: string;
  barcode: string;
  sale_price: string;
  offer_price: string | null;
  unit_price: string;
  max_sets_available: string;
  components: PosCompositeComponent[];
};

export type PosSearchResult = {
  products: PosProductHit[];
  composites: PosCompositeHit[];
};

export type PosCartLine = {
  key: string;
  kind: 'variant' | 'composite';
  variant?: string;
  composite?: string;
  label: string;
  product_code?: string;
  product_name?: string;
  size_name?: string;
  color_name?: string;
  quantity: string;
  unit_price: string;
  discount_percent: string;
  discount_amount?: string;
  offer_discount_per_unit?: string;
  available: string;
  seller_id?: string;
  seller_name?: string;
};

export type PosExchangeResult = {
  return_codes: string[];
  sale_code: string | null;
  return_total: string;
  new_total: string;
  difference: string;
  settlement_ar: string;
  settlement_en: string;
  original_payment_method: string;
  customer_id: string | null;
};

export type SaleDto = {
  id: string;
  code: string;
  branch: string;
  branch_name: string;
  customer?: string;
  customer_name?: string;
  customer_phone?: string;
  total: string;
  payment_method: string;
  subtotal?: string;
  discount_amount?: string;
  is_delivery?: boolean;
  delivery_fee?: string;
  delivery_fee_effective?: string;
  delivery_agent?: string | null;
  delivery_agent_name?: string;
  delivery_status?: string;
  notes?: string;
  lines: Array<{
    id?: string;
    product_name: string;
    product_code?: string;
    size_name: string;
    color_name: string;
    quantity: string;
    unit_price?: string;
    line_total: string;
    seller_name?: string;
  }>;
  installment_receipt?: import('./receivables').InstallmentReceipt;
  created_at: string;
};

export type DeliveryOrderDto = SaleDto;

export type DeliveryOrdersResponse = {
  count: number;
  total_delivery_fees: string;
  orders: DeliveryOrderDto[];
};

export async function fetchPosContext(): Promise<PosContext> {
  return apiFetch<PosContext>('/pos/context/');
}

export async function searchPosProducts(params: {
  q?: string;
  barcode?: string;
  inStock?: boolean;
  catalog?: boolean;
  limit?: number;
}): Promise<PosSearchResult> {
  const sp = new URLSearchParams();
  if (params.q) sp.set('q', params.q);
  if (params.barcode) sp.set('barcode', params.barcode);
  if (params.inStock) sp.set('in_stock', '1');
  if (params.catalog) sp.set('catalog', '1');
  if (params.limit) sp.set('limit', String(params.limit));
  const qs = sp.toString();
  const result = await apiFetch<PosSearchResult>(qs ? `/pos/products/?${qs}` : '/pos/products/');
  return withCatalogOfferPrices(result);
}

function posHitMissingOffer(product: PosProductHit): boolean {
  if (!Object.prototype.hasOwnProperty.call(product, 'offer_price')) return true;
  return (product.variants || []).some(
    (variant) => !Object.prototype.hasOwnProperty.call(variant, 'offer_price'),
  );
}

async function withCatalogOfferPrices(result: PosSearchResult): Promise<PosSearchResult> {
  const products = result.products || [];
  if (!products.some(posHitMissingOffer)) return result;
  try {
    const { fetchProducts } = await import('./inventory');
    const catalog = await fetchProducts();
    const byId = new Map(catalog.map((row) => [String(row.id), row]));
    const byCode = new Map(catalog.map((row) => [String(row.code), row]));
    return {
      ...result,
      products: products.map((product) => {
        const source = byId.get(String(product.id)) || byCode.get(String(product.code));
        const catalogOffer = source?.offer_price ?? null;
        const offer = Object.prototype.hasOwnProperty.call(product, 'offer_price')
          ? product.offer_price
          : catalogOffer;
        return {
          ...product,
          offer_price: offer ?? null,
          variants: (product.variants || []).map((variant) => ({
            ...variant,
            offer_price: Object.prototype.hasOwnProperty.call(variant, 'offer_price')
              ? variant.offer_price
              : offer ?? null,
          })),
        };
      }),
    };
  } catch {
    return result;
  }
}

export async function createPosSale(payload: Record<string, unknown>): Promise<SaleDto> {
  const sale = await apiFetch<SaleDto>('/pos/sales/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  invalidateApiCache('/inventory/products/');
  invalidateApiCache('/inventory/stock-balances/');
  return sale;
}

export async function fetchPosSales(code?: string): Promise<SaleDto[]> {
  const qs = code ? `?code=${encodeURIComponent(code)}` : '';
  return apiFetch<SaleDto[]>(`/pos/sales/${qs}`);
}

export async function createPosExchange(payload: Record<string, unknown>): Promise<PosExchangeResult> {
  const result = await apiFetch<PosExchangeResult>('/pos/exchanges/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  invalidateApiCache('/inventory/products/');
  invalidateApiCache('/inventory/stock-balances/');
  return result;
}

export type PosCustomerReviewRow = {
  id: string;
  code: string;
  name_ar: string;
  phone: string;
  whatsapp: string;
  notes: string;
  balance_due: string;
  customer_group: string;
  customer_group_name: string;
  customer_group_color?: string;
  customer_type_slug: string;
  profile_data: Record<string, string | number | boolean>;
  tier: 'normal' | 'excellent' | 'black' | 'lawyer';
  tier_label: string;
  tier_color: string;
  tier_source: 'auto' | 'manual' | 'group';
  spouse_name: string;
  guarantor_summary: string;
  guarantor_name: string;
  compliance_percent?: string;
  max_days_overdue?: number;
  overdue_total?: string;
  late_installment_count?: number;
  workflow_status: string;
  form_schema: import('./customers').CustomerDto['form_schema'];
  workflow_steps: import('./customers').CustomerDto['workflow_steps'];
  mandatory_fields: string[];
};

export async function fetchPosCustomerReview(search?: string): Promise<PosCustomerReviewRow[]> {
  const base = '/pos/customers/review/';
  return apiFetch<PosCustomerReviewRow[]>(
    search?.trim() ? `${base}?q=${encodeURIComponent(search.trim())}` : base,
  );
}

export type PosSellerDto = {
  id: string;
  employee_code: string;
  full_name: string;
  username?: string;
};

export async function fetchPosSellers(): Promise<PosSellerDto[]> {
  return apiFetch<PosSellerDto[]>('/pos/sellers/');
}

export type PosCustomerSaleDto = {
  id: string;
  code: string;
  customer?: string;
  total: string;
  discount_amount?: string;
  created_at: string;
  lines: Array<{
    variant?: string | null;
    composite_product?: string | null;
    is_composite?: boolean;
    product_code: string;
    product_name: string;
    size_name: string;
    color_name: string;
    quantity: string;
    unit_price: string;
    discount_percent: string;
    line_total: string;
    seller?: string | null;
    seller_name?: string;
  }>;
};

export async function fetchPosCustomerOpenDocs(customerId: string): Promise<{
  reservations: import('./sales').CustomerReservationDto[];
  quotations: import('./sales').SalesQuotationDto[];
  sales: PosCustomerSaleDto[];
}> {
  return apiFetch(`/pos/customers/${customerId}/open-docs/`);
}

export async function lookupPosSeller(code: string): Promise<PosSellerDto> {
  return apiFetch<PosSellerDto>(`/pos/sellers/lookup/?code=${encodeURIComponent(code)}`);
}

export async function fetchDeliveryOrders(params?: {
  q?: string;
  from?: string;
  to?: string;
  agent?: string;
  status?: string;
}): Promise<DeliveryOrdersResponse> {
  const sp = new URLSearchParams();
  if (params?.q) sp.set('q', params.q);
  if (params?.from) sp.set('from', params.from);
  if (params?.to) sp.set('to', params.to);
  if (params?.agent) sp.set('agent', params.agent);
  if (params?.status) sp.set('status', params.status);
  const qs = sp.toString();
  return apiFetch<DeliveryOrdersResponse>(qs ? `/pos/delivery-orders/?${qs}` : '/pos/delivery-orders/');
}

export async function fetchDeliveryOrder(id: string): Promise<DeliveryOrderDto> {
  return apiFetch<DeliveryOrderDto>(`/pos/delivery-orders/${id}/`);
}

export async function updateDeliveryOrder(
  id: string,
  payload: { delivery_agent?: string | null; delivery_status?: string },
): Promise<DeliveryOrderDto> {
  return apiFetch<DeliveryOrderDto>(`/pos/delivery-orders/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}
