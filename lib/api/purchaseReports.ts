import { apiFetch } from './client';

export type PurchaseReportQuery = {
  date_from?: string;
  date_to?: string;
  product?: string;
  product_q?: string;
  brands?: string;
  seasons?: string;
  sections?: string;
  branches?: string;
  supplier?: string;
};

export type PriceMovementDetail = {
  date: string;
  date_display: string;
  doc_id: string;
  doc_number: string;
  quantity: string;
  purchase_price: string;
  doc_type_ar: string;
  doc_type_en: string;
  price_difference: string;
  user_ar: string;
  user_en: string;
  branch_ar: string;
  branch_en: string;
  supplier_ar?: string;
  supplier_en?: string;
};

export type PriceMovementItem = {
  product_id: string;
  barcode: string;
  code: string;
  name_ar: string;
  name_en: string;
  brand_ar: string;
  brand_en: string;
  model: string;
  total_change: string;
  details: PriceMovementDetail[];
};

export type PurchaseMovementRow = {
  product_id: string;
  barcode: string;
  code: string;
  name_ar: string;
  name_en: string;
  brand_ar: string;
  brand_en: string;
  date_display: string;
  doc_id: string;
  doc_number: string;
  quantity: string;
  unit_cost: string;
  line_total: string;
  supplier_ar: string;
  supplier_en: string;
  season_ar: string;
  season_en: string;
  branch_ar: string;
  branch_en: string;
  user_ar: string;
  user_en: string;
  size: string;
  color_ar: string;
  color_en: string;
  status: string;
};

export type TopPurchasedItem = {
  rank: number;
  product_id: string;
  barcode: string;
  code: string;
  name_ar: string;
  name_en: string;
  brand_ar: string;
  brand_en: string;
  model: string;
  quantity: string;
  amount: string;
  avg_cost: string;
  last_price: string;
  invoice_count: number;
  last_date: string;
};

function toQuery(params: PurchaseReportQuery): string {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v) q.set(k, String(v));
  });
  const s = q.toString();
  return s ? `?${s}` : '';
}

export const purchaseReportsApi = {
  priceMovement: (params: PurchaseReportQuery = {}) =>
    apiFetch<{ report: string; count: number; items: PriceMovementItem[] }>(
      `/purchases/reports/price-movement/${toQuery(params)}`,
    ),
  purchaseMovement: (params: PurchaseReportQuery = {}) =>
    apiFetch<{
      report: string;
      count: number;
      rows: PurchaseMovementRow[];
      totals: { quantity: string; amount: string; lines: number };
    }>(`/purchases/reports/purchase-movement/${toQuery(params)}`),
  purchaseReturnsMovement: (params: PurchaseReportQuery = {}) =>
    apiFetch<{
      report: string;
      count: number;
      rows: PurchaseMovementRow[];
      totals: { quantity: string; amount: string; lines: number };
    }>(`/purchases/reports/purchase-returns-movement/${toQuery(params)}`),
  topPurchasedItems: (params: PurchaseReportQuery = {}) =>
    apiFetch<{
      report: string;
      count: number;
      items: TopPurchasedItem[];
      totals: { quantity: string; amount: string };
    }>(`/purchases/reports/top-purchased-items/${toQuery(params)}`),
};
