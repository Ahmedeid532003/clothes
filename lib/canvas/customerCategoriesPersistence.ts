/**
 * Bridge Studio customer categories ↔ Turso customer types/groups/lookups APIs.
 */
import {
  customerGroupsApi,
  customerLookupsApi,
  customerTypesApi,
  type CustomerGroupDto,
  type CustomerLookupDto,
  type CustomerLookupKind,
  type CustomerTypeDto,
} from '@/lib/api/customers';

export type CanvasCategoryRow = {
  id: string;
  apiId?: string;
  nameAr: string;
  nameEn: string;
  color?: string;
  code?: string;
};

export type CategoryExtras = {
  cities: CanvasCategoryRow[];
  regions: CanvasCategoryRow[];
  lawyers: CanvasCategoryRow[];
};

export function typeDtoToCanvas(t: CustomerTypeDto): CanvasCategoryRow {
  return {
    id: t.id,
    apiId: t.id,
    nameAr: t.name_ar,
    nameEn: t.name_en || t.name_ar,
    code: t.code,
  };
}

export function groupDtoToCanvas(g: CustomerGroupDto): CanvasCategoryRow {
  return {
    id: g.id,
    apiId: g.id,
    nameAr: g.name_ar,
    nameEn: g.name_en || g.name_ar,
    code: g.code,
    color: g.display_color || 'bg-white',
  };
}

function lookupDtoToCanvas(row: CustomerLookupDto): CanvasCategoryRow {
  return {
    id: row.id,
    apiId: row.id,
    nameAr: row.name_ar,
    nameEn: row.name_en || row.name_ar,
    code: row.code,
  };
}

export async function loadCustomerCategories(): Promise<{
  types: CanvasCategoryRow[];
  groups: CanvasCategoryRow[];
  extras: CategoryExtras;
}> {
  const [types, groups, cities, regions, lawyers] = await Promise.all([
    customerTypesApi.list(),
    customerGroupsApi.list(),
    customerLookupsApi.list('city').catch(() => [] as CustomerLookupDto[]),
    customerLookupsApi.list('region').catch(() => [] as CustomerLookupDto[]),
    customerLookupsApi.list('lawyer').catch(() => [] as CustomerLookupDto[]),
  ]);
  return {
    types: (Array.isArray(types) ? types : []).map(typeDtoToCanvas),
    groups: (Array.isArray(groups) ? groups : []).map(groupDtoToCanvas),
    extras: {
      cities: (Array.isArray(cities) ? cities : []).map(lookupDtoToCanvas),
      regions: (Array.isArray(regions) ? regions : []).map(lookupDtoToCanvas),
      lawyers: (Array.isArray(lawyers) ? lawyers : []).map(lookupDtoToCanvas),
    },
  };
}

export async function persistCustomerType(
  row: CanvasCategoryRow,
  opts: { isNew: boolean },
): Promise<CanvasCategoryRow> {
  const payload = {
    name_ar: String(row.nameAr || '').trim(),
    name_en: String(row.nameEn || row.nameAr || '').trim(),
  };
  if (!payload.name_ar) throw new Error('اسم النوع مطلوب');
  if (opts.isNew || !row.apiId) {
    const created = await customerTypesApi.create(payload);
    return typeDtoToCanvas(created);
  }
  const updated = await customerTypesApi.update(String(row.apiId), payload);
  return typeDtoToCanvas(updated);
}

function resolveCatalogId(row: CanvasCategoryRow): string {
  const id = String(row.apiId || row.id || '').trim();
  if (!id) throw new Error('معرّف التصنيف غير موجود');
  return id;
}

export async function removeCustomerType(row: CanvasCategoryRow): Promise<void> {
  await customerTypesApi.remove(resolveCatalogId(row));
}

export async function persistCustomerGroup(
  row: CanvasCategoryRow,
  opts: { isNew: boolean },
): Promise<CanvasCategoryRow> {
  const payload = {
    name_ar: String(row.nameAr || '').trim(),
    name_en: String(row.nameEn || row.nameAr || '').trim(),
    display_color: String(row.color || 'bg-white'),
  };
  if (!payload.name_ar) throw new Error('اسم المجموعة مطلوب');
  if (opts.isNew || !row.apiId) {
    const created = await customerGroupsApi.create(payload);
    return groupDtoToCanvas(created);
  }
  const updated = await customerGroupsApi.update(String(row.apiId), payload);
  return groupDtoToCanvas(updated);
}

export async function removeCustomerGroup(row: CanvasCategoryRow): Promise<void> {
  await customerGroupsApi.remove(resolveCatalogId(row));
}

async function persistLookup(
  kind: CustomerLookupKind,
  row: CanvasCategoryRow,
  opts: { isNew: boolean },
): Promise<CanvasCategoryRow> {
  const payload = {
    kind,
    name_ar: String(row.nameAr || '').trim(),
    name_en: String(row.nameEn || row.nameAr || '').trim(),
  };
  if (!payload.name_ar) throw new Error('الاسم مطلوب');
  if (opts.isNew || !row.apiId || String(row.apiId).length < 30) {
    const created = await customerLookupsApi.create(payload);
    return lookupDtoToCanvas(created);
  }
  const updated = await customerLookupsApi.update(String(row.apiId), payload);
  return lookupDtoToCanvas(updated);
}

export async function persistCustomerCity(
  row: CanvasCategoryRow,
  opts: { isNew: boolean },
): Promise<CanvasCategoryRow> {
  return persistLookup('city', row, opts);
}

export async function persistCustomerRegion(
  row: CanvasCategoryRow,
  opts: { isNew: boolean },
): Promise<CanvasCategoryRow> {
  return persistLookup('region', row, opts);
}

export async function persistCustomerLawyer(
  row: CanvasCategoryRow,
  opts: { isNew: boolean },
): Promise<CanvasCategoryRow> {
  return persistLookup('lawyer', row, opts);
}

export async function removeCustomerCity(row: CanvasCategoryRow): Promise<void> {
  await customerLookupsApi.remove(resolveCatalogId(row));
}

export async function removeCustomerRegion(row: CanvasCategoryRow): Promise<void> {
  await customerLookupsApi.remove(resolveCatalogId(row));
}

export async function removeCustomerLawyer(row: CanvasCategoryRow): Promise<void> {
  await customerLookupsApi.remove(resolveCatalogId(row));
}

/** @deprecated extras now load/save via API — kept for old call sites */
export function peekCategoryExtras(): CategoryExtras {
  return { cities: [], regions: [], lawyers: [] };
}

/** @deprecated */
export function writeCategoryExtras(_extras: CategoryExtras) {
  /* no-op: use persistCustomerCity/Region/Lawyer */
}
