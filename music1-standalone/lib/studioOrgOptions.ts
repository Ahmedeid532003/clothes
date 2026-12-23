import { fetchBranches, type BranchDto } from '@/lib/api/branches';
import { fetchWarehouses } from '@/lib/api/inventory';
import { fetchSuppliers } from '@/lib/api/inventory';
import { whenCanvasAuthReady } from '@/lib/canvas/waitAuth';

export type StudioBranchOption = {
  id: string;
  nameAr: string;
  nameEn: string;
  kind: 'all' | 'branch' | 'warehouse';
};

let cachedBranches: StudioBranchOption[] | null = null;

export async function loadStudioBranchOptions(): Promise<StudioBranchOption[]> {
  if (cachedBranches) return cachedBranches;
  const [branches, warehouses] = await Promise.all([
    fetchBranches().catch(() => [] as BranchDto[]),
    fetchWarehouses().catch(() => [] as Array<{ id: string; name_ar?: string; name_en?: string; code?: string }>),
  ]);
  const opts: StudioBranchOption[] = [
    { id: 'all', nameAr: 'كل الفروع والمخازن', nameEn: 'All Branches & Warehouses', kind: 'all' },
  ];
  for (const b of branches || []) {
    if (!b?.id || b.is_active === false) continue;
    opts.push({
      id: String(b.id),
      nameAr: b.name_ar || b.code || b.id,
      nameEn: b.name_en || b.name_ar || b.code || b.id,
      kind: 'branch',
    });
  }
  for (const w of warehouses || []) {
    if (!w?.id) continue;
    opts.push({
      id: String(w.id),
      nameAr: w.name_ar || w.code || w.id,
      nameEn: w.name_en || w.name_ar || w.code || w.id,
      kind: 'warehouse',
    });
  }
  cachedBranches = opts;
  return opts;
}

export function subscribeStudioOrgReady(run: () => void): () => void {
  return whenCanvasAuthReady('mahaly-product-auth-ready', run);
}

export async function loadStudioSupplierNames(): Promise<string[]> {
  const rows = await fetchSuppliers().catch(() => []);
  return (rows || [])
    .map((s: { name_ar?: string; name_en?: string }) => s.name_ar || s.name_en || '')
    .filter(Boolean);
}
