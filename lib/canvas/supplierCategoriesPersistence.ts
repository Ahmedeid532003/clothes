/**
 * Bridge Studio supplier classifications ↔ Turso supplier types/groups/departments APIs.
 */
import {
  supplierDepartmentsApi,
  supplierGroupsApi,
  supplierTypesApi,
} from '@/lib/api/inventory';
import type {
  SupplierMetaDepartment,
  SupplierMetaGroup,
  SupplierMetaType,
} from '@/lib/api/suppliers';

export type CanvasCategoryRow = {
  id: string;
  apiId?: string;
  nameAr: string;
  nameEn: string;
  code?: string;
};

export function typeDtoToCanvas(t: SupplierMetaType): CanvasCategoryRow {
  return {
    id: t.id,
    apiId: t.id,
    nameAr: t.name_ar,
    nameEn: t.name_en || t.name_ar,
    code: t.code,
  };
}

export function groupDtoToCanvas(g: SupplierMetaGroup): CanvasCategoryRow {
  return {
    id: g.id,
    apiId: g.id,
    nameAr: g.name_ar,
    nameEn: g.name_en || g.name_ar,
    code: g.code,
  };
}

export function departmentDtoToCanvas(d: SupplierMetaDepartment): CanvasCategoryRow {
  return {
    id: d.id,
    apiId: d.id,
    nameAr: d.name_ar,
    nameEn: d.name_en || d.name_ar,
    code: d.code,
  };
}

export async function loadSupplierCategories(): Promise<{
  types: CanvasCategoryRow[];
  groups: CanvasCategoryRow[];
  departments: CanvasCategoryRow[];
}> {
  const [types, groups, departments] = await Promise.all([
    supplierTypesApi.list(),
    supplierGroupsApi.list(),
    supplierDepartmentsApi.list(),
  ]);
  return {
    types: (Array.isArray(types) ? types : []).map((t) =>
      typeDtoToCanvas(t as SupplierMetaType),
    ),
    groups: (Array.isArray(groups) ? groups : []).map((g) =>
      groupDtoToCanvas(g as SupplierMetaGroup),
    ),
    departments: (Array.isArray(departments) ? departments : []).map((d) =>
      departmentDtoToCanvas(d as SupplierMetaDepartment),
    ),
  };
}

export async function persistSupplierType(
  row: CanvasCategoryRow,
  opts: { isNew: boolean },
): Promise<CanvasCategoryRow> {
  const payload = {
    name_ar: String(row.nameAr || '').trim(),
    name_en: String(row.nameEn || row.nameAr || '').trim(),
  };
  if (!payload.name_ar) throw new Error('اسم النوع مطلوب');
  if (opts.isNew || !row.apiId) {
    const created = await supplierTypesApi.create(payload);
    return typeDtoToCanvas(created as SupplierMetaType);
  }
  const updated = await supplierTypesApi.update(String(row.apiId), payload);
  return typeDtoToCanvas(updated as SupplierMetaType);
}

function resolveCatalogId(row: CanvasCategoryRow): string {
  const id = String(row.apiId || row.id || '').trim();
  if (!id) throw new Error('معرّف التصنيف غير موجود');
  return id;
}

export async function removeSupplierType(row: CanvasCategoryRow): Promise<void> {
  await supplierTypesApi.remove(resolveCatalogId(row));
}

export async function persistSupplierGroup(
  row: CanvasCategoryRow,
  opts: { isNew: boolean },
): Promise<CanvasCategoryRow> {
  const payload = {
    name_ar: String(row.nameAr || '').trim(),
    name_en: String(row.nameEn || row.nameAr || '').trim(),
  };
  if (!payload.name_ar) throw new Error('اسم المجموعة مطلوب');
  if (opts.isNew || !row.apiId) {
    const created = await supplierGroupsApi.create(payload);
    return groupDtoToCanvas(created as SupplierMetaGroup);
  }
  const updated = await supplierGroupsApi.update(String(row.apiId), payload);
  return groupDtoToCanvas(updated as SupplierMetaGroup);
}

export async function removeSupplierGroup(row: CanvasCategoryRow): Promise<void> {
  await supplierGroupsApi.remove(resolveCatalogId(row));
}

export async function persistSupplierDepartment(
  row: CanvasCategoryRow,
  opts: { isNew: boolean },
): Promise<CanvasCategoryRow> {
  const payload = {
    name_ar: String(row.nameAr || '').trim(),
    name_en: String(row.nameEn || row.nameAr || '').trim(),
  };
  if (!payload.name_ar) throw new Error('اسم القسم مطلوب');
  if (opts.isNew || !row.apiId) {
    const created = await supplierDepartmentsApi.create(payload);
    return departmentDtoToCanvas(created as SupplierMetaDepartment);
  }
  const updated = await supplierDepartmentsApi.update(String(row.apiId), payload);
  return departmentDtoToCanvas(updated as SupplierMetaDepartment);
}

export async function removeSupplierDepartment(row: CanvasCategoryRow): Promise<void> {
  await supplierDepartmentsApi.remove(resolveCatalogId(row));
}