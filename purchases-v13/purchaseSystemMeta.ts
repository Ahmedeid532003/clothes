/**
 * System masters for purchase invoice creator (seasons/brands/groups/branches/orders).
 */
import { fetchBranches, type BranchDto } from '@/lib/api/branches';
import {
  fetchSeasons,
  fetchWarehouses,
  type SeasonDto,
  type WarehouseDto,
} from '@/lib/api/inventory';
import { scanOrdersApi, type ScanOrderDto } from '@/lib/api/scanOrders';
import {
  loadCanvasCatalogs,
  type CanvasCatalogBundle,
  type CanvasCatalogItem,
} from '@/lib/canvas/catalogPersistence';

export type SelectOption = { value: string; label: string };

export type PurchaseSystemMeta = {
  catalogs: CanvasCatalogBundle;
  seasons: SeasonDto[];
  branches: BranchDto[];
  warehouses: WarehouseDto[];
  scanOrders: ScanOrderDto[];
};

export const emptyCatalogs = (): CanvasCatalogBundle => ({
  divisions: [],
  groups: [],
  brands: [],
  items: [],
  sizes: [],
  colors: [],
  units: [],
});

export async function loadPurchaseSystemMeta(): Promise<PurchaseSystemMeta> {
  const [catalogs, seasons, branches, warehouses, scanOrders] = await Promise.all([
    loadCanvasCatalogs().catch(() => emptyCatalogs()),
    fetchSeasons().catch(() => [] as SeasonDto[]),
    fetchBranches().catch(() => [] as BranchDto[]),
    fetchWarehouses().catch(() => [] as WarehouseDto[]),
    scanOrdersApi.list().catch(() => [] as ScanOrderDto[]),
  ]);
  return { catalogs, seasons, branches, warehouses, scanOrders };
}

function catalogOptions(rows: CanvasCatalogItem[], isAr: boolean): SelectOption[] {
  return (rows || [])
    .filter((r) => r && (r.id || r.nameAr))
    .map((r) => ({
      value: String(r.id),
      label: String(isAr ? r.nameAr || r.nameEn || r.code || r.id : r.nameEn || r.nameAr || r.code || r.id),
    }));
}

export function seasonOptions(seasons: SeasonDto[], isAr: boolean): SelectOption[] {
  const rows = [...(seasons || [])].sort((a, b) => {
    const score = (s: SeasonDto) => (s.is_current ? 2 : 0) + (s.is_open ? 1 : 0);
    return score(b) - score(a);
  });
  return rows.map((s) => ({
    value: String(s.id),
    label: String(isAr ? s.name_ar || s.name_en || s.code : s.name_en || s.name_ar || s.code),
  }));
}

export function branchOptions(branches: BranchDto[], warehouses: WarehouseDto[], isAr: boolean): SelectOption[] {
  const fromBranches = (branches || []).map((b) => ({
    value: String(b.id),
    label: String(isAr ? b.name_ar || b.name_en || b.code : b.name_en || b.name_ar || b.code),
  }));
  if (fromBranches.length) return fromBranches;
  return (warehouses || []).map((w) => ({
    value: String(w.id),
    label: String(isAr ? w.name_ar || w.name_en || w.code : w.name_en || w.name_ar || w.code),
  }));
}

export function brandOptions(catalogs: CanvasCatalogBundle, isAr: boolean): SelectOption[] {
  return catalogOptions(catalogs?.brands || [], isAr);
}

export function groupOptions(catalogs: CanvasCatalogBundle, isAr: boolean): SelectOption[] {
  return catalogOptions(catalogs?.groups || [], isAr);
}

export function divisionOptions(catalogs: CanvasCatalogBundle, isAr: boolean): SelectOption[] {
  return catalogOptions(catalogs?.divisions || [], isAr);
}

export function scanOrderRows(orders: ScanOrderDto[]) {
  return (orders || []).map((o) => ({
    id: o.code || o.id,
    apiId: o.id,
    value: Number(o.total_sale_amount) || 0,
    user: o.employee_name || o.employee_code || '—',
    date: String(o.created_at || '').slice(0, 10),
    branch: o.branch_name || o.warehouse_name || '—',
    supplierName: o.supplier_name || '',
    items: (o.lines || []).map((ln) => ({
      productId: ln.product_id,
      barcode: ln.barcode || ln.product_code,
      description: ln.product_name || ln.product_code,
      qty: Number(ln.quantity) || 1,
      buyPrice: Number(ln.unit_sale_price) || 0,
      variantId: ln.variant_id,
    })),
  }));
}

export function buildCreatorSelects(
  meta: PurchaseSystemMeta | null | undefined,
  isAr: boolean,
): {
  seasons: SelectOption[];
  brands: SelectOption[];
  groups: SelectOption[];
  divisions: SelectOption[];
  branches: SelectOption[];
  scanOrders: ReturnType<typeof scanOrderRows>;
  catalogs: CanvasCatalogBundle;
} {
  const catalogs = meta?.catalogs || emptyCatalogs();
  return {
    seasons: seasonOptions(meta?.seasons || [], isAr),
    brands: brandOptions(catalogs, isAr),
    groups: groupOptions(catalogs, isAr),
    divisions: divisionOptions(catalogs, isAr),
    branches: branchOptions(meta?.branches || [], meta?.warehouses || [], isAr),
    scanOrders: scanOrderRows(meta?.scanOrders || []),
    catalogs,
  };
}
