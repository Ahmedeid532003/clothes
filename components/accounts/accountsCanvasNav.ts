/** ERP accounting tabs ↔ accounts-v13 sub-tabs (AI Studio الحسابات). */

export const ACCOUNTS_CANVAS_TABS = [
  'account-categories',
  'bank-accounts-category',
  'visa-machines-category',
  'sales-payment-methods',
  'expense-types-category',
  'account-expenses',
  'chart-of-accounts',
  'journal-entries',
  'general-ledger',
  'trial-balance',
  'income-statement',
  'account-cheque-disbursements',
  'shift-management',
  'account-reports',
] as const;

export type AccountsCanvasTab = (typeof ACCOUNTS_CANVAS_TABS)[number];

/** Map ERP tab → internal v13 submenu id (matches AI Studio). */
const ERP_TO_SUB: Record<string, string> = {
  'account-categories': 'account-categories',
  'bank-accounts-category': 'bank-accounts-category',
  'bank-accounts': 'bank-accounts-category',
  banks: 'bank-accounts-category',
  'visa-machines-category': 'visa-machines-category',
  'card-transactions': 'visa-machines-category',
  'sales-payment-methods': 'sales-payment-methods',
  'e-wallets': 'sales-payment-methods',
  'expense-types-category': 'expense-types-category',
  'expense-types': 'expense-types-category',
  'account-expenses': 'expenses',
  'general-expenses': 'expenses',
  'expense-vouchers': 'expenses',
  'chart-of-accounts': 'chart-of-accounts',
  'journal-entries': 'journal-entries',
  'general-ledger': 'general-ledger',
  'trial-balance': 'trial-balance',
  'income-statement': 'income-statement',
  'balance-sheet': 'trial-balance',
  'account-cheque-disbursements': 'cheque-disbursements',
  'payment-cheques': 'cheque-disbursements',
  cheques: 'cheque-disbursements',
  'shift-management': 'shift-management',
  'cash-shifts': 'shift-management',
  'shift-handovers': 'shift-management',
  'treasury-movements': 'shift-management',
  'pending-shifts': 'shift-management',
  'enterprise-cash-balances': 'shift-management',
  'account-reports': 'account-reports',
  'banking-statements': 'account-reports',
  'payment-methods-dashboard': 'account-reports',
  currencies: 'chart-of-accounts',
  'asset-depreciation': 'chart-of-accounts',
  'payroll-advances': 'expenses',
};

export function isAccountsCanvasRoute(tab: string): boolean {
  return tab in ERP_TO_SUB;
}

export function accountsTabToSubTab(tab: string): string {
  return ERP_TO_SUB[tab] ?? 'account-categories';
}

export function accountsSubTabToErpTab(subTab: string): string {
  switch (subTab) {
    case 'account-categories':
      return 'account-categories';
    case 'bank-accounts-category':
      return 'bank-accounts-category';
    case 'visa-machines-category':
      return 'visa-machines-category';
    case 'sales-payment-methods':
      return 'sales-payment-methods';
    case 'expense-types-category':
      return 'expense-types-category';
    case 'expenses':
      return 'account-expenses';
    case 'chart-of-accounts':
      return 'chart-of-accounts';
    case 'journal-entries':
      return 'journal-entries';
    case 'general-ledger':
      return 'general-ledger';
    case 'trial-balance':
      return 'trial-balance';
    case 'income-statement':
      return 'income-statement';
    case 'cheque-disbursements':
      return 'account-cheque-disbursements';
    case 'shift-management':
      return 'shift-management';
    case 'account-reports':
      return 'account-reports';
    default:
      return 'account-categories';
  }
}
