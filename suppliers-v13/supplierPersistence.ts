/**
 * Bridge Studio suppliers canvas ↔ inventory suppliers API.
 */
import {
  createSupplier,
  deleteSupplier,
  fetchSuppliers,
  updateSupplier,
  type SupplierDto,
} from '@/lib/api/inventory';
import {
  fetchSupplierMeta,
  type SupplierMetaGroup,
  type SupplierMetaType,
} from '@/lib/api/suppliers';

export type CanvasSupplier = Record<string, any>;
export type CanvasSupplierGroup = {
  id: string;
  nameAr: string;
  nameEn: string;
  code?: string;
  settlement_mode?: string;
};

const TYPE_LABEL_TO_KIND: Record<string, string> = {
  منشأة: 'establishment',
  منشاه: 'establishment',
  مصنع: 'establishment',
  'منشأة / مصنع': 'establishment',
  establishment: 'establishment',
  مكتب: 'office',
  office: 'office',
  'منشأة ومكتب': 'establishment_office',
  'مكتب + مصنع': 'establishment_office',
  'مكتب+مصنع': 'establishment_office',
  'establishment & office': 'establishment_office',
  محل: 'shop',
  shop: 'shop',
  'نقطة بيع': 'pos_point',
  'pos point': 'pos_point',
};

const KIND_TO_LABEL_AR: Record<string, string> = {
  establishment: 'مصنع',
  office: 'مكتب',
  establishment_office: 'مكتب + مصنع',
  shop: 'محل',
  pos_point: 'نقطة بيع',
};

const DAY_AR_TO_API: Record<string, string> = {
  السبت: 'saturday',
  الأحد: 'sunday',
  الاحد: 'sunday',
  الإثنين: 'monday',
  الاثنين: 'monday',
  الثلاثاء: 'tuesday',
  الأربعاء: 'wednesday',
  الاربعاء: 'wednesday',
  الخميس: 'thursday',
  الجمعة: 'friday',
  saturday: 'saturday',
  sunday: 'sunday',
  monday: 'monday',
  tuesday: 'tuesday',
  wednesday: 'wednesday',
  thursday: 'thursday',
  friday: 'friday',
};

const DAY_API_TO_AR: Record<string, string> = {
  saturday: 'السبت',
  sunday: 'الأحد',
  monday: 'الإثنين',
  tuesday: 'الثلاثاء',
  wednesday: 'الأربعاء',
  thursday: 'الخميس',
  friday: 'الجمعة',
};

function entityKindFromCanvasType(typeLabel: string): string {
  const raw = String(typeLabel || '').trim();
  const key = raw.toLowerCase();
  if (TYPE_LABEL_TO_KIND[raw] || TYPE_LABEL_TO_KIND[key]) {
    return TYPE_LABEL_TO_KIND[raw] || TYPE_LABEL_TO_KIND[key];
  }
  if (raw.includes('نقطة') || key.includes('pos')) return 'pos_point';
  if (raw.includes('محل') || key.includes('shop')) return 'shop';
  if ((raw.includes('منش') && raw.includes('مكتب')) || key.includes('establishment_office')) {
    return 'establishment_office';
  }
  if (raw.includes('منش') || key.includes('establish')) return 'establishment';
  if (raw.includes('مكتب') || key.includes('office')) return 'office';
  return 'office';
}

function typeLabelFromKind(kind: string): string {
  return KIND_TO_LABEL_AR[kind] || kind || 'مكتب';
}

function inventoryDayToApi(day: string): string {
  const raw = String(day || '').trim();
  return DAY_AR_TO_API[raw] || DAY_AR_TO_API[raw.toLowerCase()] || '';
}

function inventoryDayFromApi(day: string): string {
  const raw = String(day || '').trim().toLowerCase();
  return DAY_API_TO_AR[raw] || 'السبت';
}

export function groupDtoToCanvas(g: SupplierMetaGroup): CanvasSupplierGroup {
  return {
    id: g.id,
    code: g.code,
    nameAr: g.name_ar,
    nameEn: g.name_en || g.name_ar,
    settlement_mode: g.settlement_mode,
  };
}

function profileOf(s: SupplierDto): Record<string, unknown> {
  const raw = s.profile_data as unknown;
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) return raw as Record<string, unknown>;
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
    } catch {
      return {};
    }
  }
  return {};
}

function departmentNames(s: SupplierDto, profile: Record<string, unknown>): string[] {
  const raw = profile.departments;
  if (Array.isArray(raw)) {
    const names = raw
      .map((item) => {
        if (typeof item === 'string') return item.trim();
        if (item && typeof item === 'object') {
          const row = item as Record<string, unknown>;
          return String(row.nameAr || row.name || row.name_ar || '').trim();
        }
        return '';
      })
      .filter(Boolean);
    if (names.length) return names;
  }
  const single = String(s.supplier_department_name || '').trim();
  return single ? [single] : [];
}

export function supplierDtoToCanvas(s: SupplierDto): CanvasSupplier {
  const profile = profileOf(s);
  const address = String(profile.address || s.notes || '');
  const notes = profile.notes != null ? String(profile.notes) : '';
  return {
    id: s.code || s.id,
    apiId: s.id,
    code: s.code,
    name: s.name_ar || s.name_en || s.code,
    type: typeLabelFromKind(String(s.supplier_type_kind || '')),
    status: s.is_active ? 'نشط' : 'موقوف',
    groupId: s.supplier_group || '',
    phone: s.phone || '',
    whatsapp: String(profile.whatsapp || s.whatsapp || ''),
    address,
    contactPerson: s.contact_name || String(profile.contactPerson || ''),
    notes,
    shortName: String(profile.shortName || ''),
    printShortName: profile.printShortName !== false,
    checkName: String(profile.checkName || ''),
    profitMargin: Number(profile.profitMargin ?? 40) || 0,
    departments: departmentNames(s, profile),
    inventoryDay: inventoryDayFromApi(String(s.weekly_inventory_day || profile.inventoryDay || '')),
    autoSendInventory: profile.autoSendInventory != null ? Boolean(profile.autoSendInventory) : Boolean(s.weekly_inventory_day),
    sendInventoryInterval: String(profile.sendInventoryInterval || 'اسبوع'),
    showInSalesAsCustomer: Boolean(s.is_also_customer),
    balance: Number(profile.balance) || 0,
    supplierTypeId: s.supplier_type,
    supplierGroupId: s.supplier_group,
    supplierCategoryId: s.supplier_category || '',
    supplierDepartmentId: s.supplier_department || '',
  };
}

const SETTLEMENT_FROM_GROUP_LABEL: Record<string, string> = {
  امانات: 'consignment',
  أمانات: 'consignment',
  consignments: 'consignment',
  consignment: 'consignment',
  نقدى: 'cash',
  نقدي: 'cash',
  cash: 'cash',
  'اجل ومرتجعات بمواعيد': 'credit_returns',
  'أجل ومرتجعات بمواعيد': 'credit_returns',
  'اجل و مرتجعات بمواعيد': 'credit_returns',
  'أجل و مرتجعات بمواعيد': 'credit_returns',
  'اجل مرتجعات بمواعيد': 'credit_returns',
  'credit & returns with dates': 'credit_returns',
  credit_returns: 'credit_returns',
  'اجل بدون مرتجعات': 'credit_no_returns',
  'أجل بدون مرتجعات': 'credit_no_returns',
  'credit without returns': 'credit_no_returns',
  credit_no_returns: 'credit_no_returns',
};

function settlementFromGroup(
  groups: CanvasSupplierGroup[],
  groupId: string,
): string {
  const hit = groups.find((g) => g.id === groupId);
  if (hit?.settlement_mode) return hit.settlement_mode;
  const label = `${hit?.nameAr || ''} ${hit?.nameEn || ''}`.trim().toLowerCase();
  for (const [k, v] of Object.entries(SETTLEMENT_FROM_GROUP_LABEL)) {
    if (label.includes(k.toLowerCase()) || groupId === k) return v;
  }
  if (groupId && SETTLEMENT_FROM_GROUP_LABEL[groupId]) {
    return SETTLEMENT_FROM_GROUP_LABEL[groupId];
  }
  return 'cash';
}

const SUPPLIER_CACHE_KEY = 'mahaly_suppliers_list_cache_v1';

export type SupplierCanvasPayload = {
  suppliers: CanvasSupplier[];
  groups: CanvasSupplierGroup[];
  types: SupplierMetaType[];
};

export function peekSupplierCache(): SupplierCanvasPayload | null {
  try {
    const raw = sessionStorage.getItem(SUPPLIER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SupplierCanvasPayload;
    if (!Array.isArray(parsed?.suppliers)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeSupplierCache(payload: SupplierCanvasPayload) {
  try {
    sessionStorage.setItem(SUPPLIER_CACHE_KEY, JSON.stringify(payload));
  } catch {
    /* quota */
  }
}

function patchSupplierCacheRow(row: CanvasSupplier) {
  const cur = peekSupplierCache();
  const suppliers = [...(cur?.suppliers || [])];
  const key = String(row.apiId || row.id || row.code || '');
  const idx = suppliers.findIndex(
    (s) =>
      String(s.apiId || '') === key ||
      String(s.id || '') === key ||
      String(s.code || '') === String(row.code || ''),
  );
  if (idx >= 0) suppliers[idx] = { ...suppliers[idx], ...row };
  else suppliers.push(row);
  writeSupplierCache({
    suppliers,
    groups: cur?.groups || [],
    types: cur?.types || [],
  });
}

function dropSupplierCacheRow(rowOrId: CanvasSupplier | string) {
  const cur = peekSupplierCache();
  if (!cur?.suppliers?.length) return;
  const key =
    typeof rowOrId === 'string'
      ? rowOrId
      : String(rowOrId.apiId || rowOrId.id || rowOrId.code || '');
  writeSupplierCache({
    ...cur,
    suppliers: cur.suppliers.filter(
      (s) =>
        String(s.apiId || '') !== key &&
        String(s.id || '') !== key &&
        String(s.code || '') !== key,
    ),
  });
}

export async function loadSupplierCanvasData(): Promise<SupplierCanvasPayload> {
  const cached = peekSupplierCache();
  let groups: CanvasSupplierGroup[] = cached?.groups || [];
  let types: SupplierMetaType[] = cached?.types || [];
  try {
    const meta = await fetchSupplierMeta();
    groups = (meta.groups || []).map(groupDtoToCanvas);
    if (!groups.length && meta.settlement_modes?.length) {
      groups = meta.settlement_modes.map((m) => ({
        id: m.key,
        code: m.key,
        nameAr: m.label,
        nameEn: m.label,
        settlement_mode: m.key,
      }));
    }
    types = meta.types || [];
  } catch (err) {
    console.error('supplier meta load failed', err);
  }
  try {
    const list = await fetchSuppliers();
    const raw = Array.isArray(list) ? list.map(supplierDtoToCanvas) : [];
    // Never show diagnostic / QA junk suppliers in the UI.
    const suppliers = raw.filter((s) => !isJunkSupplier(s));
    for (const junk of raw.filter((s) => isJunkSupplier(s))) {
      void removeCanvasSupplier(junk).catch(() => undefined);
    }
    if (!suppliers.length && cached?.suppliers?.length) {
      return {
        ...cached,
        suppliers: (cached.suppliers || []).filter((s) => !isJunkSupplier(s)),
        groups: groups.length ? groups : cached.groups,
        types: types.length ? types : cached.types,
      };
    }
    const payload = { suppliers, groups, types };
    writeSupplierCache(payload);
    return payload;
  } catch (err) {
    if (cached?.suppliers?.length) {
      return {
        ...cached,
        suppliers: (cached.suppliers || []).filter((s) => !isJunkSupplier(s)),
      };
    }
    throw err;
  }
}

function isJunkSupplier(row: { name?: string; code?: string; nameAr?: string; nameEn?: string }): boolean {
  const blob = `${row.name || ''} ${row.nameAr || ''} ${row.nameEn || ''} ${row.code || ''}`.toLowerCase();
  return (
    blob.includes('تحقق حفظ') ||
    blob.includes('تحقق الحفظ') ||
    blob.includes('diag-nosave') ||
    blob.includes('do-not-keep') ||
    /(^|[^a-z])ding([^a-z]|$)/i.test(blob.trim())
  );
}

function isUuidLike(value: string): boolean {
  const compact = String(value || '').replace(/-/g, '');
  return compact.length >= 32 && /^[0-9a-f]+$/i.test(compact);
}

function resolveTypeId(types: SupplierMetaType[], canvasType: string): string | null {
  if (!types.length) return null;
  if (isUuidLike(canvasType) && types.some((t) => t.id === canvasType)) return canvasType;
  const kind = entityKindFromCanvasType(canvasType);
  const hit =
    types.find((t) => t.entity_kind === kind) ||
    types.find((t) => t.name_ar === canvasType || t.name_en === canvasType) ||
    types.find((t) => t.entity_kind === 'office') ||
    types[0];
  return hit?.id && isUuidLike(hit.id) ? hit.id : null;
}

function resolveGroupId(groups: CanvasSupplierGroup[], groupId: string): string | null {
  const raw = String(groupId || '').trim();
  if (raw && groups.some((g) => g.id === raw && isUuidLike(g.id))) {
    return raw;
  }
  const mode = raw ? settlementFromGroup(groups, raw) : '';
  const byMode = mode
    ? groups.find((g) => g.settlement_mode === mode && isUuidLike(g.id))
    : undefined;
  if (byMode) return byMode.id;
  const byName = groups.find((g) => {
    const ar = String(g.nameAr || '').trim();
    const en = String(g.nameEn || '').trim();
    return ar === raw || en === raw;
  });
  if (byName && isUuidLike(byName.id)) return byName.id;
  const uuidGroup = groups.find((g) => isUuidLike(g.id));
  return uuidGroup?.id || null;
}

export async function persistCanvasSupplier(
  row: CanvasSupplier,
  opts: { isNew: boolean; types: SupplierMetaType[]; groups: CanvasSupplierGroup[] },
): Promise<CanvasSupplier> {
  const name = String(row.name || '').trim();
  if (!name) throw new Error('اسم المورد مطلوب');

  const typeId = isUuidLike(String(row.type || ''))
    ? String(row.type)
    : resolveTypeId(opts.types, String(row.type || row.supplierTypeId || 'مكتب'));
  const groupId = isUuidLike(String(row.groupId || ''))
    ? String(row.groupId)
    : resolveGroupId(opts.groups, String(row.groupId || row.supplierGroupId || ''));

  const departments = Array.isArray(row.departments)
    ? row.departments.map((item: unknown) => String(item || '').trim()).filter(Boolean)
    : [];
  const profile_data = {
    address: String(row.address || '').trim(),
    notes: String(row.notes || '').trim(),
    whatsapp: String(row.whatsapp || '').trim(),
    contactPerson: String(row.contactPerson || '').trim(),
    shortName: String(row.shortName || '').trim(),
    printShortName: row.printShortName !== false,
    checkName: String(row.checkName || '').trim(),
    profitMargin: Number(row.profitMargin) || 0,
    departments,
    inventoryDay: String(row.inventoryDay || ''),
    autoSendInventory: Boolean(row.autoSendInventory),
    sendInventoryInterval: String(row.sendInventoryInterval || 'اسبوع'),
    balance: Number(row.balance) || 0,
  };

  const payload: Record<string, unknown> = {
    name_ar: name,
    name_en: name,
    phone: String(row.phone || '').trim(),
    whatsapp: String(row.whatsapp || '').trim(),
    contact_name: String(row.contactPerson || '').trim(),
    notes: String(row.address || row.notes || '').trim(),
    weekly_inventory_day: inventoryDayToApi(String(row.inventoryDay || '')),
    is_also_customer: Boolean(row.showInSalesAsCustomer),
    entity_kind: entityKindFromCanvasType(String(row.type || 'مكتب')),
    settlement_mode: settlementFromGroup(opts.groups, String(row.groupId || '')),
    profile_data,
  };
  if (typeId && isUuidLike(String(typeId))) payload.supplier_type = typeId;
  if (groupId && isUuidLike(String(groupId))) payload.supplier_group = groupId;
  if (row.supplierCategoryId) payload.supplier_category = row.supplierCategoryId;
  if (row.supplierDepartmentId) payload.supplier_department = row.supplierDepartmentId;

  if (opts.isNew || !row.apiId) {
    const created = await createSupplier(payload);
    const mapped = supplierDtoToCanvas(created as SupplierDto);
    patchSupplierCacheRow(mapped);
    return mapped;
  }
  const updated = await updateSupplier(String(row.apiId), payload);
  const mapped = supplierDtoToCanvas(updated as SupplierDto);
  patchSupplierCacheRow(mapped);
  return mapped;
}

export async function removeCanvasSupplier(rowOrId: CanvasSupplier | string): Promise<void> {
  const apiId =
    typeof rowOrId === 'string'
      ? rowOrId
      : String(rowOrId.apiId || (String(rowOrId.id || '').includes('-') ? rowOrId.id : ''));
  if (!apiId || apiId.length < 30) {
    const code = typeof rowOrId === 'string' ? rowOrId : String(rowOrId.id || rowOrId.code || '');
    const list = await fetchSuppliers();
    const hit = list.find((s) => s.id === code || s.code === code);
    if (!hit) return;
    await deleteSupplier(hit.id);
    dropSupplierCacheRow(hit.id);
    return;
  }
  await deleteSupplier(apiId);
  dropSupplierCacheRow(apiId);
}
