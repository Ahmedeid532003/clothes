/** ERP reports tabs ↔ reports-v13 sub-tabs (AI Studio التقارير). */

export const REPORTS_CANVAS_TABS = [
  'reports',
  'sales-reports',
  'purchase-reports',
  'customer-reports',
  'seller-performance',
  'general-item-movement',
] as const;

export type ReportsCanvasTab = (typeof REPORTS_CANVAS_TABS)[number];

const ERP_TO_SUB: Record<string, string> = {
  reports: 'reports-hub',
  'sales-reports': 'sales-reports',
  'purchase-reports': 'purchase-reports',
  'customer-reports': 'customer-reports',
  // Studio: تقارير الحسابات under الحسابات (kN) — not التقارير hub.
  // Keep reports nav label pointing at account-reports so it opens accounts-v13.
  'seller-performance': 'seller-performance',
  'general-item-movement': 'general-item-movement',
};

export function isReportsCanvasRoute(tab: string): boolean {
  return tab in ERP_TO_SUB;
}

export function reportsTabToSubTab(tab: string): string {
  return ERP_TO_SUB[tab] ?? 'reports-hub';
}

export function reportsSubTabToErpTab(subTab: string): string {
  switch (subTab) {
    case 'reports-hub':
      return 'reports';
    case 'sales-reports':
      return 'sales-reports';
    case 'purchase-reports':
      return 'purchase-reports';
    case 'customer-reports':
      return 'customer-reports';
    case 'account-reports':
      return 'account-reports';
    case 'seller-performance':
      return 'seller-performance';
    case 'general-item-movement':
      return 'general-item-movement';
    default:
      return 'reports';
  }
}
