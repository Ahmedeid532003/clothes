/** ERP customer tabs ↔ customers-v13 sub-tabs (AI Studio customers module). */

export const CUSTOMERS_CANVAS_TABS = [
  'customer-categories',
  'customer-data',
  'customer-payment-systems',
  'customer-installments',
  'customer-data-corporate',
  'customer-payments',
  'customer-inventory',
  'customer-reports',
] as const;

export type CustomersCanvasTab = (typeof CUSTOMERS_CANVAS_TABS)[number];

/** Legacy ERP CRM tabs → canvas branch. */
const LEGACY_TAB_MAP: Record<string, CustomersCanvasTab> = {
  'customer-types': 'customer-categories',
  'customer-groups': 'customer-categories',
  'customer-dashboard': 'customer-categories',
  customers: 'customer-data',
  'installment-collection': 'customer-installments',
  'installment-follow-up': 'customer-installments',
  'installment-plans': 'customer-payment-systems',
  'customer-stock-count': 'customer-inventory',
  'customer-consignment': 'customer-inventory',
  'customer-accounts': 'customer-reports',
  'customer-arrears': 'customer-reports',
};

export function isCustomersCanvasRoute(tab: string): boolean {
  if ((CUSTOMERS_CANVAS_TABS as readonly string[]).includes(tab)) return true;
  return tab in LEGACY_TAB_MAP;
}

export function customersTabToSubTab(tab: string): CustomersCanvasTab {
  if ((CUSTOMERS_CANVAS_TABS as readonly string[]).includes(tab)) {
    return tab as CustomersCanvasTab;
  }
  return LEGACY_TAB_MAP[tab] ?? 'customer-data';
}

export function customersSubTabToErpTab(subTab: string): string {
  if ((CUSTOMERS_CANVAS_TABS as readonly string[]).includes(subTab)) return subTab;
  return 'customer-data';
}
