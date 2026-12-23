import { apiFetch } from './client';

export type ProductMovementRow = {
  date: string;
  doc_no: string;
  statement: string;
  in_qty: string;
  in_price: string;
  in_total: string;
  out_qty: string;
  out_price: string;
  out_total: string;
  balance_qty: string;
  balance_price: string;
  balance_total: string;
  kind: string;
};

export type ProductMovementReport = {
  product_id: string;
  branches: { id: string; name: string }[];
  summary: {
    in_qty: string;
    in_value: string;
    out_qty: string;
    out_value: string;
    balance_qty: string;
    balance_value: string;
    net_sales_qty: string;
    net_sales_value: string;
  };
  rows: ProductMovementRow[];
  totals: {
    in_qty: string;
    in_value: string;
    out_qty: string;
    out_value: string;
    balance_qty: string;
    balance_value: string;
  };
};

export type ProductPromotionRow = {
  date: string;
  doc_no: string;
  doc_type: string;
  qty: string;
  prev_buy: string;
  prev_sell: string;
  delta: string;
  delta_kind: 'increase' | 'decrease' | string;
  current_price: string;
  sell_price: string;
  offer_price: string;
};

export async function fetchProductItemMovement(
  productId: string,
  params?: { branch?: string; date_from?: string; date_to?: string; all?: boolean },
): Promise<ProductMovementReport> {
  const sp = new URLSearchParams();
  if (params?.branch) sp.set('branch', params.branch);
  if (params?.date_from) sp.set('date_from', params.date_from);
  if (params?.date_to) sp.set('date_to', params.date_to);
  if (params?.all) sp.set('all', '1');
  const qs = sp.toString();
  return apiFetch<ProductMovementReport>(
    `/inventory/products/${productId}/movement/${qs ? `?${qs}` : ''}`,
  );
}

export async function fetchProductItemPromotions(
  productId: string,
): Promise<{ product_id: string; rows: ProductPromotionRow[] }> {
  return apiFetch(`/inventory/products/${productId}/promotions/`);
}
