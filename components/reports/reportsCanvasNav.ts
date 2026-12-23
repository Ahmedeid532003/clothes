/** ERP reports tabs ↔ reports-v13 sub-tabs (Kipu التقارير). */

export const REPORTS_CANVAS_TABS = [
  'reports',
  // sales-reports → sales-v13
  // purchase-reports → purchases-v13
  // customer-reports → customers-v13 (Studio تقارير العملاء)
  'seller-performance',
  'general-item-movement',
] as const;

export type ReportsCanvasTab = (typeof REPORTS_CANVAS_TABS)[number];

const ERP_TO_SUB: Record<string, string> = {
  reports: 'reports-hub',
  // Studio: تقارير العملاء lives under العملاء — customers-v13 CustomerReportsTab.
  // Studio: تقارير الحسابات under الحسابات (kN) — not التقارير hub.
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
