/** ERP voucher tabs ↔ vouchers-v13 sub-tabs (Kipu سندات دفع / قبض). */

export const VOUCHERS_CANVAS_TABS = [
  'disbursals',
  'voucher-supplier-payments',
  'cheque-disbursements',
  'voucher-expenses',
  'owner-withdrawals',
  'owner-deposits',
  'bank-deposits',
  'voucher-payment-systems',
  'voucher-installments',
  'voucher-customer-payments',
] as const;

export type VouchersCanvasTab = (typeof VOUCHERS_CANVAS_TABS)[number];

/** Map ERP tab → internal v13 submenu id (Kipu vouchers menus). */
const ERP_TO_SUB: Record<string, string> = {
  disbursals: 'disbursals',
  'voucher-salary': 'disbursals',
  'voucher-supplier-payments': 'supplier-payments',
  'cheque-disbursements': 'cheque-disbursements',
  'voucher-cheques': 'cheque-disbursements',
  'voucher-expenses': 'expenses',
  'owner-withdrawals': 'owner-withdrawals',
  'owner-deposits': 'owner-deposits',
  'bank-deposits': 'bank-deposits',
  'voucher-payment-systems': 'customer-payment-systems',
  'voucher-installments': 'customer-installments',
  'voucher-customer-payments': 'customer-payments',
};

/** Tabs owned by the customers canvas — must never activate vouchers host. */
const CUSTOMERS_OWNED_TABS = new Set([
  'customer-payment-systems',
  'customer-installments',
  'customer-payments',
  'installment-plans',
  'customer-data',
  'customer-data-corporate',
  'customer-categories',
  'customer-inventory',
  'customer-reports',
]);

export function isVouchersCanvasRoute(tab: string): boolean {
  if (CUSTOMERS_OWNED_TABS.has(tab)) return false;
  return tab in ERP_TO_SUB;
}

export function vouchersTabToSubTab(tab: string): string {
  return ERP_TO_SUB[tab] ?? 'disbursals';
}

export function vouchersSubTabToErpTab(subTab: string): string {
  switch (subTab) {
    case 'disbursals':
      return 'disbursals';
    case 'supplier-payments':
      return 'voucher-supplier-payments';
    case 'cheque-disbursements':
      return 'cheque-disbursements';
    case 'expenses':
      return 'voucher-expenses';
    case 'owner-withdrawals':
      return 'owner-withdrawals';
    case 'owner-deposits':
      return 'owner-deposits';
    case 'bank-deposits':
      return 'bank-deposits';
    case 'customer-payment-systems':
      return 'voucher-payment-systems';
    case 'customer-installments':
      return 'voucher-installments';
    case 'customer-payments':
      return 'voucher-customer-payments';
    default:
      return 'disbursals';
  }
}
