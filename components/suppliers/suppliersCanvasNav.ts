/** ERP supplier tabs ↔ suppliers-v13 sub-tabs (AI Studio الموردين module). */

export const SUPPLIERS_CANVAS_TABS = [
  'supplier-categories',
  'supplier-data',
  'sale-discount-note',
  'supplier-discount-note',
  'supplier-payments',
  'supplier-reports',
] as const;

export type SuppliersCanvasTab = (typeof SUPPLIERS_CANVAS_TABS)[number];

/** Legacy ERP tabs that should open the same canvas branch. */
const LEGACY_TAB_MAP: Record<string, SuppliersCanvasTab> = {
  suppliers: 'supplier-data',
  'supplier-types': 'supplier-categories',
  'supplier-groups': 'supplier-categories',
  'store-discounts': 'sale-discount-note',
  'supplier-discounts': 'supplier-discount-note',
  'supplier-weekly-reports': 'supplier-reports',
  'supplier-accounts': 'supplier-reports',
  'supplier-inventories': 'supplier-reports',
};

export function isSuppliersCanvasRoute(tab: string): boolean {
  if ((SUPPLIERS_CANVAS_TABS as readonly string[]).includes(tab)) return true;
  return tab in LEGACY_TAB_MAP;
}

export function suppliersTabToSubTab(tab: string): SuppliersCanvasTab {
  if ((SUPPLIERS_CANVAS_TABS as readonly string[]).includes(tab)) {
    return tab as SuppliersCanvasTab;
  }
  return LEGACY_TAB_MAP[tab] ?? 'supplier-data';
}

export function suppliersSubTabToErpTab(subTab: string): string {
  if ((SUPPLIERS_CANVAS_TABS as readonly string[]).includes(subTab)) return subTab;
  return 'supplier-data';
}
