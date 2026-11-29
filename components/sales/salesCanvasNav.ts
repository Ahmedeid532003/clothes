/** ERP sales tabs ↔ sales-v13 sub-tabs (AI Studio sales module). */

export const SALES_CANVAS_TABS = [
  'sales-orders',
  'sales-order-fast',
  'new-sales-invoice-custom',
  'sales-invoices',
  'sales-returns',
  'sales-quotations',
  'sales-reservations',
  'sales-pos',
  'sales-tax-invoices',
  'sales-reports',
] as const;

export type SalesCanvasTab = (typeof SALES_CANVAS_TABS)[number];

/** Legacy ERP sales tabs → canvas branch. */
const LEGACY_TAB_MAP: Record<string, SalesCanvasTab> = {
  'scan-orders': 'sales-orders',
  'tax-invoices': 'sales-tax-invoices',
  'customer-reservations': 'sales-reservations',
  pos: 'sales-pos',
  'pos-barcode': 'sales-pos',
  'seller-performance': 'sales-reports',
};

export function isSalesCanvasRoute(tab: string): boolean {
  if ((SALES_CANVAS_TABS as readonly string[]).includes(tab)) return true;
  return tab in LEGACY_TAB_MAP;
}

export function salesTabToSubTab(tab: string): SalesCanvasTab {
  if ((SALES_CANVAS_TABS as readonly string[]).includes(tab)) {
    return tab as SalesCanvasTab;
  }
  return LEGACY_TAB_MAP[tab] ?? 'sales-invoices';
}

export function salesSubTabToErpTab(subTab: string): string {
  if ((SALES_CANVAS_TABS as readonly string[]).includes(subTab)) return subTab;
  return 'sales-invoices';
}
