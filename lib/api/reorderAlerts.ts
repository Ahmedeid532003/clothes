import { apiFetch } from './client';

export type ReorderBranchStock = {
  branch_id: string;
  branch_name: string;
  quantity: string;
};

export type ReorderAlertItem = {
  product_id: string;
  supplier_id: string;
  supplier_name: string;
  supplier_phone?: string;
  supplier_whatsapp?: string;
  product_code: string;
  product_name: string;
  product_description: string;
  barcode?: string;
  model?: string;
  brand_name: string;
  department?: string;
  section_id?: string;
  group_name?: string;
  season_id: string;
  season_name: string;
  purchased_qty: string;
  in_qty?: string;
  return_qty?: string;
  net_in?: string;
  sold_qty: string;
  net_sold?: string;
  remaining_qty: string;
  balance?: string;
  reorder_percent: string;
  threshold_qty: string;
  sold_percent?: string;
  meets_threshold?: boolean;
  purchase_count: number;
  branch_stocks: ReorderBranchStock[];
  suggested_order_qty: string;
};

export type ReorderAlertsResponse = {
  season_id: string;
  season_name: string;
  branches: Array<{ branch_id: string; branch_name: string }>;
  items: ReorderAlertItem[];
  total: number;
  warning?: string;
};

export async function fetchReorderAlerts(seasonId?: string | null): Promise<ReorderAlertsResponse> {
  const params = new URLSearchParams();
  if (seasonId) params.set('season', seasonId);
  const q = params.toString();
  return apiFetch<ReorderAlertsResponse>(`/inventory/reorder-alerts/${q ? `?${q}` : ''}`);
}
