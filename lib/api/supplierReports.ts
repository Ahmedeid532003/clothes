import { apiFetch } from './client';
import {
  fetchSupplierAccountStatement,
  type SupplierAccountStatement,
} from './inventory';
import {
  fetchGeneralItemMovementReport,
  type GeneralItemMovementReport,
  type MovementQuery,
} from './generalItemMovement';
import { purchaseReportsApi, type PurchaseMovementRow, type PurchaseReportQuery } from './purchaseReports';

export type SupplierReportQuery = {
  supplier?: string;
  season?: string;
  group?: string;
  type?: string;
  q?: string;
  from?: string;
  to?: string;
  kind?: 'okazion' | 'supplier' | string;
  payment_method?: string;
  view?: 'detailed' | 'general';
};

export type SupplierBalanceRow = {
  id: string;
  code: string;
  name_ar: string;
  name_en: string;
  phone: string;
  whatsapp: string;
  contact_name: string;
  group_ar: string;
  type_ar: string;
  category_ar: string;
  department_ar: string;
  weekly_inventory_day: string;
  debit: string;
  credit: string;
  balance: string;
  balance_label: string;
};

export type SupplierBalancesReport = {
  rows: SupplierBalanceRow[];
  count: number;
  summary: {
    debit_total: string;
    credit_total: string;
    balance_total: string;
    balance_label: string;
  };
};

export type SupplierPaymentReportRow = {
  id: string;
  code: string;
  date: string;
  supplier_id: string;
  supplier_name: string;
  amount: string;
  payment_method: string;
  is_paper: boolean;
  paper_cheque_number: string;
  notes: string;
  status: string;
};

export type SupplierPaymentsReport = {
  rows: SupplierPaymentReportRow[];
  count: number;
  summary: { cash_total: string; papers_total: string; grand_total: string };
};

export type SupplierDiscountReportRow = {
  id: string;
  date: string;
  document_code: string;
  supplier_id: string;
  supplier_name: string;
  season_id: string;
  season_name: string;
  kind: string;
  kind_label: string;
  amount: string;
  notes: string;
};

export type SupplierDiscountsReport = {
  rows: SupplierDiscountReportRow[];
  count: number;
  summary: {
    okazion_total: string;
    supplier_discount_total: string;
    grand_total: string;
  };
};

function qs(params: Record<string, string | undefined>) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v) sp.set(k, v);
  });
  const s = sp.toString();
  return s ? `?${s}` : '';
}

export const supplierReportsApi = {
  statement(params: SupplierReportQuery): Promise<SupplierAccountStatement> {
    return fetchSupplierAccountStatement({
      supplier: params.supplier || '',
      season: params.season,
      from: params.from,
      to: params.to,
      view: params.view || 'detailed',
    });
  },

  balances(params: SupplierReportQuery = {}): Promise<SupplierBalancesReport> {
    return apiFetch(
      `/inventory/reports/supplier-balances/${qs({
        group: params.group,
        type: params.type,
        q: params.q,
      })}`,
    );
  },

  payments(params: SupplierReportQuery = {}): Promise<SupplierPaymentsReport> {
    return apiFetch(
      `/inventory/reports/supplier-payments/${qs({
        supplier: params.supplier,
        from: params.from,
        to: params.to,
        payment_method: params.payment_method,
      })}`,
    );
  },

  discounts(params: SupplierReportQuery = {}): Promise<SupplierDiscountsReport> {
    return apiFetch(
      `/inventory/reports/supplier-discounts/${qs({
        supplier: params.supplier,
        season: params.season,
        from: params.from,
        to: params.to,
        kind: params.kind,
      })}`,
    );
  },

  itemsMovement(params: MovementQuery): Promise<GeneralItemMovementReport> {
    return fetchGeneralItemMovementReport(params);
  },

  async purchasesReturnsMovement(params: PurchaseReportQuery): Promise<{
    purchases: PurchaseMovementRow[];
    returns: PurchaseMovementRow[];
    purchaseTotals: { quantity: string; amount: string; lines: number } | null;
    returnTotals: { quantity: string; amount: string; lines: number } | null;
  }> {
    const [purchases, returns] = await Promise.all([
      purchaseReportsApi.purchaseMovement(params),
      purchaseReportsApi.purchaseReturnsMovement(params),
    ]);
    return {
      purchases: purchases.rows || [],
      returns: returns.rows || [],
      purchaseTotals: purchases.totals || null,
      returnTotals: returns.totals || null,
    };
  },
};
