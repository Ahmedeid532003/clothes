import { fetchGeneralItemMovementReport } from './generalItemMovement';
import {
  fetchStockAdditions,
  fetchStockDisbursements,
  fetchStockTransfers,
  fetchStockValuation,
  type StockValuationRow,
} from './inventory';
import { fetchReorderAlerts, type ReorderAlertItem } from './reorderAlerts';
import { salesInvoicesApi, salesReturnsApi } from './sales';
import { whenCanvasAuthReady } from '@/lib/canvas/waitAuth';

export function onProductCanvasAuth(run: () => void): () => void {
  return whenCanvasAuthReady('mahaly-product-auth-ready', run);
}

export function mapStockValuationRows(rows: StockValuationRow[]) {
  return (rows || []).map((r, idx) => {
    const quantity = Number(r.quantity) || 0;
    const costPrice = Number(r.purchase_price) || 0;
    const sellPrice = Number(r.sale_price) || 0;
    const promoPrice = Number(r.offer_price) || sellPrice;
    return {
      id: r.balance_id || r.product_id || `${r.product_code}-${idx}`,
      barcode: r.product_code || '',
      name: r.product_name || '',
      nameAr: r.product_name || '',
      quantity,
      costPrice,
      sellPrice,
      promoPrice,
      group: r.section_name || '',
      groupAr: r.section_name || '',
      supplierName: r.supplier_name || '',
      supplierNameAr: r.supplier_name || '',
      department: r.section_name || r.warehouse_name || '',
      departmentAr: r.section_name || r.warehouse_name || '',
      brand: r.brand_name || [r.size_name, r.color_name].filter(Boolean).join(' / '),
      brandAr: r.brand_name || [r.size_name, r.color_name].filter(Boolean).join(' / '),
    };
  });
}

export async function loadStoreValueRows(params?: {
  warehouse?: string;
  season?: string;
}) {
  const data = await fetchStockValuation({
    warehouse: params?.warehouse,
    season: params?.season,
    merge: true,
  });
  return mapStockValuationRows(data.rows || []);
}

export async function loadItemsMovementRows(params?: {
  date_from?: string;
  date_to?: string;
  supplier?: string;
  season?: string;
  product?: string;
  branch?: string;
}) {
  const data = await fetchGeneralItemMovementReport({
    date_from: params?.date_from,
    date_to: params?.date_to,
    supplier: params?.supplier,
    season: params?.season,
    product: params?.product,
    branch: params?.branch,
    valuation: 'sale',
  });
  const branchCols = data.branches || [];
  return (data.rows || []).map((r) => {
    const branchBalances: Record<string, number> = {};
    const branchData: Record<
      string,
      {
        purchases: { qty: number; value: number };
        purchaseReturns: { qty: number; value: number };
        netSales: { qty: number; value: number };
        balance: { qty: number; value: number };
        purchaseFreq: number;
      }
    > = {};
    for (const b of r.branch_stocks || []) {
      const qty = Number(b.quantity) || 0;
      const key = String(b.branch_id || '');
      const name = String(b.branch_name || '');
      const cell = {
        purchases: { qty: 0, value: 0 },
        purchaseReturns: { qty: 0, value: 0 },
        netSales: { qty: 0, value: 0 },
        balance: { qty, value: qty * (Number(r.sale_price) || 0) },
        purchaseFreq: 0,
      };
      if (key) {
        branchBalances[key] = qty;
        branchData[key] = cell;
      }
      if (name) {
        branchBalances[name] = qty;
        branchData[name] = cell;
      }
    }
    return {
      id: r.product_id,
      barcode: r.product_code,
      code: r.product_code,
      name: r.product_name,
      nameAr: r.product_name,
      nameEn: r.product_name,
      supplier: r.supplier_name,
      supplierName: r.supplier_name,
      supplierNameAr: r.supplier_name,
      brand: r.brand_name,
      brandAr: r.brand_name,
      department: r.section_name,
      departmentAr: r.section_name,
      season: r.season_name,
      purchaseFreq: r.purchase_count,
      purchasedQty: Number(r.purchased_qty) || 0,
      purchasedValue: Number(r.purchased_value) || 0,
      returnQty: Number(r.return_qty) || 0,
      soldQty: Number(r.sold_qty) || 0,
      soldValue: Number(r.sold_value) || 0,
      balanceQty: Number(r.balance_qty) || 0,
      balanceValue: Number(r.balance_value) || 0,
      salePrice: Number(r.sale_price) || 0,
      costPrice: Number(r.purchase_price) || 0,
      branchBalances,
      branchData,
      _branches: branchCols,
    };
  });
}

export async function loadItemMovementLedger(params?: {
  product?: string;
  product_q?: string;
  date_from?: string;
  date_to?: string;
}) {
  const data = await fetchGeneralItemMovementReport({
    product: params?.product,
    product_q: params?.product_q,
    date_from: params?.date_from,
    date_to: params?.date_to,
    valuation: 'sale',
  });
  const rows = data.rows || [];
  if (!rows.length) return [];
  const r = rows[0];
  const purchased = Number(r.purchased_qty) || 0;
  const returned = Number(r.return_qty) || 0;
  const sold = Number(r.sold_qty) || 0;
  const balance = Number(r.balance_qty) || 0;
  const purchasePrice = Number(r.purchase_price) || 0;
  const salePrice = Number(r.sale_price) || 0;
  const ledger = [];
  let running = 0;
  if (purchased) {
    running += purchased;
    ledger.push({
      id: `${r.product_id}-pur`,
      date: params?.date_from || data.period_label || '',
      docNo: `PUR-${r.product_code}`,
      desc: 'مشتريات / وارد',
      inQty: purchased,
      inPrice: purchasePrice,
      outQty: null,
      outPrice: null,
      balance: running,
      balancePrice: purchasePrice,
    });
  }
  if (returned) {
    running += returned;
    ledger.push({
      id: `${r.product_id}-ret`,
      date: params?.date_to || data.period_label || '',
      docNo: `RET-${r.product_code}`,
      desc: 'مرتجع مبيعات',
      inQty: returned,
      inPrice: salePrice,
      outQty: null,
      outPrice: null,
      balance: running,
      balancePrice: salePrice,
    });
  }
  if (sold) {
    running -= sold;
    ledger.push({
      id: `${r.product_id}-inv`,
      date: params?.date_to || data.period_label || '',
      docNo: `INV-${r.product_code}`,
      desc: 'مبيعات',
      inQty: null,
      inPrice: null,
      outQty: sold,
      outPrice: salePrice,
      balance: running,
      balancePrice: salePrice,
    });
  }
  if (!ledger.length) {
    ledger.push({
      id: `${r.product_id}-bal`,
      date: new Date().toISOString().slice(0, 10),
      docNo: `BAL-${r.product_code}`,
      desc: 'رصيد حالي',
      inQty: null,
      inPrice: null,
      outQty: null,
      outPrice: null,
      balance,
      balancePrice: salePrice,
    });
  } else {
    ledger[ledger.length - 1].balance = balance;
  }
  return ledger;
}

function mapReorderGroups(items: ReorderAlertItem[], mode: 'reorder' | 'stagnant') {
  const bySupplier = new Map<string, any>();
  for (const it of items || []) {
    const sold = Number(it.net_sold ?? it.sold_qty) || 0;
    const inbound = Number(it.net_in ?? it.purchased_qty) || 0;
    const balance = Number(it.balance ?? it.remaining_qty) || 0;
    const soldPct = inbound > 0 ? (sold / inbound) * 100 : 0;
    if (mode === 'stagnant') {
      // keep low movers; UI filters further
      if (soldPct > 40 && sold > 5) continue;
    } else if (mode === 'reorder') {
      if (it.meets_threshold === false && soldPct < 1) continue;
    }
    const sid = String(it.supplier_id || 'unknown');
    if (!bySupplier.has(sid)) {
      bySupplier.set(sid, {
        supplierId: sid,
        supplierName: it.supplier_name || '—',
        items: [],
      });
    }
    bySupplier.get(sid).items.push({
      id: it.product_id,
      barcode: it.barcode || it.product_code,
      code: it.product_code,
      name: it.product_name,
      nameAr: it.product_name,
      department: it.department || it.group_name || '',
      brand: it.brand_name || '',
      inQty: inbound,
      netIn: inbound,
      netSold: sold,
      balance,
      suggestedQty: Number(it.suggested_order_qty) || 0,
      reorderPercent: Number(it.reorder_percent) || 0,
    });
  }
  return Array.from(bySupplier.values());
}

export async function loadReorderGroups(seasonId?: string | null) {
  const data = await fetchReorderAlerts(seasonId);
  return mapReorderGroups(data.items || [], 'reorder');
}

export async function loadStagnantGroups(seasonId?: string | null) {
  const data = await fetchReorderAlerts(seasonId);
  return mapReorderGroups(data.items || [], 'stagnant');
}

export async function loadStoreDocuments(params?: {
  fromDate?: string;
  toDate?: string;
}) {
  const [transfers, additions, disbursements, sales, returns] = await Promise.all([
    fetchStockTransfers().catch(() => []),
    fetchStockAdditions().catch(() => []),
    fetchStockDisbursements().catch(() => []),
    salesInvoicesApi.list().catch(() => []),
    salesReturnsApi.list().catch(() => []),
  ]);

  const inRange = (dateStr: string) => {
    const d = (dateStr || '').slice(0, 10);
    if (!d) return true;
    if (params?.fromDate && d < params.fromDate) return false;
    if (params?.toDate && d > params.toDate) return false;
    return true;
  };

  const rows: any[] = [];

  for (const t of transfers || []) {
    const date = (t.created_at || '').slice(0, 10);
    if (!inRange(date)) continue;
    rows.push({
      id: t.id,
      docNo: t.code,
      date,
      docType: 'transfer',
      docTypeCode: 'transfer',
      docTypeAr: 'تحويل أصناف',
      docTypeEn: 'Transfer',
      value: 0,
      userName: (t as { created_by_name?: string }).created_by_name || '—',
      branchName: `${t.from_warehouse_name || ''} → ${t.to_warehouse_name || ''}`,
    });
  }
  for (const a of additions || []) {
    const date = (a.created_at || '').slice(0, 10);
    if (!inRange(date)) continue;
    rows.push({
      id: a.id,
      docNo: a.code,
      date,
      docType: 'addition',
      docTypeCode: 'addition',
      docTypeAr: 'إذن إضافة',
      docTypeEn: 'Addition',
      value: 0,
      userName: '—',
      branchName: a.warehouse_name || '',
    });
  }
  for (const d of disbursements || []) {
    const date = (d.created_at || '').slice(0, 10);
    if (!inRange(date)) continue;
    rows.push({
      id: d.id,
      docNo: d.code,
      date,
      docType: 'disbursement',
      docTypeCode: 'disbursement',
      docTypeAr: 'إذن صرف',
      docTypeEn: 'Disbursement',
      value: 0,
      userName: '—',
      branchName: d.warehouse_name || '',
    });
  }
  for (const s of sales || []) {
    const date = String(s.created_at || '').slice(0, 10);
    if (!inRange(date)) continue;
    rows.push({
      id: s.id,
      docNo: s.code,
      date,
      docType: 'sales',
      docTypeCode: 'sales',
      docTypeAr: 'فاتورة مبيعات',
      docTypeEn: 'Sales Invoice',
      value: Number(s.total) || 0,
      userName: s.customer_name || '—',
      branchName: s.branch_name || '',
    });
  }
  for (const r of returns || []) {
    const date = String(r.created_at || '').slice(0, 10);
    if (!inRange(date)) continue;
    rows.push({
      id: r.id,
      docNo: r.code,
      date,
      docType: 'sales_return',
      docTypeCode: 'sales_return',
      docTypeAr: 'مرتجع مبيعات',
      docTypeEn: 'Sales Return',
      value: Number(r.total) || 0,
      userName: r.created_by_name || r.customer_name || '—',
      branchName: r.branch_name || '',
    });
  }

  rows.sort((a, b) => String(a.date).localeCompare(String(b.date)));
  return rows;
}

export async function loadBranchMovement(params?: {
  branchNameAr?: string;
  fromDate?: string;
  toDate?: string;
}) {
  const docs = await loadStoreDocuments({
    fromDate: params?.fromDate,
    toDate: params?.toDate,
  });
  return docs
    .filter((d) => {
      if (!params?.branchNameAr) return true;
      return String(d.branchName || '').includes(params.branchNameAr);
    })
    .map((d) => ({
      id: d.id,
      docNo: d.docNo,
      docType: d.docType,
      docTypeAr: d.docTypeAr,
      docTypeEn: d.docTypeEn,
      date: d.date,
      time: '',
      branchName: d.branchName,
      oppositeParty: d.userName,
      direction: d.docType === 'sales' || d.docType === 'disbursement' ? 'out' : 'in',
      itemsCount: 0,
      totalQty: 0,
      amount: d.value || 0,
      statusAr: 'معتمد',
      statusEn: 'Approved',
      userName: d.userName,
      notes: '',
      items: [],
    }));
}
