/**
 * Bridge Studio customers canvas ↔ inventory customers API.
 */
import {
  customerGroupsApi,
  customersApi,
  fetchCustomerAccountStatement,
  fetchCustomerMeta,
  type CustomerDto,
  type CustomerGroupDto,
  type CustomerTypeDto,
} from '@/lib/api/customers';

export type CanvasCustomer = Record<string, any>;
export type CanvasGroup = {
  id: string;
  nameAr: string;
  nameEn: string;
  code?: string;
};

const TYPE_LABEL_TO_SLUG: Record<string, string> = {
  فرد: 'individual',
  individual: 'individual',
  منشأة: 'establishment',
  منشاه: 'establishment',
  establishment: 'establishment',
  محل: 'shop',
  shop: 'shop',
};

function slugFromCanvasType(typeLabel: string): string {
  const raw = String(typeLabel || '').trim();
  const key = raw.toLowerCase();
  if (TYPE_LABEL_TO_SLUG[raw] || TYPE_LABEL_TO_SLUG[key]) {
    return TYPE_LABEL_TO_SLUG[raw] || TYPE_LABEL_TO_SLUG[key];
  }
  if (raw.includes('منش') || key.includes('establish')) return 'establishment';
  if (raw.includes('محل') || key.includes('shop')) return 'shop';
  if (raw.includes('فرد') || key.includes('individual')) return 'individual';
  return 'individual';
}

function typeLabelFromSlug(slug: string, lang: 'ar' | 'en' = 'ar'): string {
  if (slug === 'establishment') return lang === 'ar' ? 'منشأة' : 'Establishment';
  if (slug === 'shop') return lang === 'ar' ? 'محل' : 'Shop';
  return lang === 'ar' ? 'فرد' : 'Individual';
}

export function groupDtoToCanvas(g: CustomerGroupDto): CanvasGroup {
  return {
    id: g.id,
    code: g.code,
    nameAr: g.name_ar,
    nameEn: g.name_en || g.name_ar,
  };
}

export function customerDtoToCanvas(c: CustomerDto): CanvasCustomer {
  const profile = c.profile_data || {};
  return {
    id: c.code,
    apiId: c.id,
    code: c.code,
    name: c.name_ar || c.name_en || c.code,
    type: typeLabelFromSlug(c.customer_type_slug),
    status: c.is_active ? (c.is_stopped ? 'موقوف' : 'نشط') : 'موقوف',
    group: c.customer_group_name || '',
    groupId: c.customer_group || '',
    branch: String(profile.branch_name || profile.branch || ''),
    balance: Number(c.balance_due) || 0,
    ownerName: String(profile.owner_name || profile.legal_representative || ''),
    ownerPhone: String(profile.owner_phone || ''),
    managerName: String(profile.manager_name || ''),
    managerPhone: String(profile.manager_phone || ''),
    whatsapp: c.whatsapp || '',
    googleMapLink: String(profile.google_map_link || ''),
    city: String(profile.city || c.city || ''),
    address: String(profile.address_detail || profile.address || c.address || ''),
    addressDetails: String(profile.address_detail || profile.address || c.address || ''),
    nationalId: String(c.national_id || profile.national_id || ''),
    phone: c.phone || String(profile.phone || ''),
    creditLimit: Number(c.credit_limit) || 0,
    job: String(profile.job || ''),
    spouseName: String(profile.spouse_name || c.spouse_name || ''),
    commercialRegister: String(profile.commercial_register || ''),
    taxId: String(profile.tax_id || profile.tax_card || ''),
    taxCard: String(profile.tax_id || profile.tax_card || ''),
    governorate: String(profile.governorate || c.governorate || ''),
    region: String(profile.region || c.district || ''),
    branchId: String(profile.branch_id || ''),
    prevAddress: String(profile.prev_address || ''),
    currentAddress: String(profile.current_address || profile.address_detail || c.address || ''),
    pointsBalance: Number(profile.points_balance) || 0,
    rating: Number(profile.rating ?? c.customer_rating) || 0,
    guarantors: Array.isArray(profile.guarantors) ? profile.guarantors : [],
    isPhoneVerified: Boolean(profile.is_phone_verified),
    verifiedVia: profile.verified_via ? String(profile.verified_via) : null,
    promoChannel: String(profile.promo_channel || ''),
    notes: String(c.notes || profile.notes || ''),
    email: String(c.email || profile.email || ''),
    bookNumber: String(profile.book_number || ''),
    listNumber: String(profile.list_number || ''),
    lawyerName: String(profile.lawyer_name || ''),
    receiptDate: String(profile.receipt_date || ''),
    caseNumber: String(profile.case_number || ''),
    inventoryDate: String(profile.inventory_date || ''),
    lawyerReport: String(profile.lawyer_report || ''),
    identityImages: Array.isArray(profile.identity_images) ? profile.identity_images : [],
    customFields: Array.isArray(profile.custom_fields) ? profile.custom_fields : [],
    customFieldsEnabled: Boolean(profile.custom_fields_enabled),
    createdAt: formatCustomerDay(c.created_at),
    updatedAt: formatCustomerDay(c.updated_at),
    createdByName: String(c.created_by_name || ''),
    customerTypeId: c.customer_type,
  };
}

function formatCustomerDay(value?: string | null) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  const day = raw.slice(0, 10);
  const match = day.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : raw;
}

async function withStatementBalance(row: CanvasCustomer): Promise<CanvasCustomer> {
  const id = String(row?.apiId || '').trim();
  if (!id) return row;
  try {
    const stmt = await fetchCustomerAccountStatement({ customer: id, view: 'general' });
    const closing = Number(stmt?.summary?.closing_balance);
    if (!Number.isFinite(closing)) return row;
    return { ...row, balance: closing };
  } catch {
    return row;
  }
}

async function withStatementBalances(rows: CanvasCustomer[]): Promise<CanvasCustomer[]> {
  return Promise.all(rows.map((row) => withStatementBalance(row)));
}

export async function refreshCanvasCustomer(row: CanvasCustomer): Promise<CanvasCustomer> {
  const id = String(row?.apiId || '');
  if (!id) return row;
  try {
    return withStatementBalance({ ...row, ...customerDtoToCanvas(await customersApi.get(id)) });
  } catch (err) {
    console.error(err);
    return row;
  }
}

const CUSTOMER_CACHE_KEY = 'mahaly_customers_list_cache_v2';

export type CustomerCanvasPayload = {
  customers: CanvasCustomer[];
  groups: CanvasGroup[];
  types: CustomerTypeDto[];
};

export function peekCustomerCache(): CustomerCanvasPayload | null {
  try {
    const raw = sessionStorage.getItem(CUSTOMER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CustomerCanvasPayload;
    if (!Array.isArray(parsed?.customers)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCustomerCache(payload: CustomerCanvasPayload) {
  try {
    sessionStorage.setItem(CUSTOMER_CACHE_KEY, JSON.stringify(payload));
  } catch {
    /* quota */
  }
}

export async function loadCustomerCanvasData(kind: 'individual' | 'establishment' | 'all' = 'all'): Promise<{
  customers: CanvasCustomer[];
  groups: CanvasGroup[];
  types: CustomerTypeDto[];
}> {
  const meta = await fetchCustomerMeta();
  const groups = (meta.groups || []).map(groupDtoToCanvas);
  const types = meta.types || [];
  let list = await customersApi.list();
  if (kind === 'individual') {
    list = list.filter((c) => c.customer_type_slug === 'individual' || c.customer_type_slug === 'shop');
  } else if (kind === 'establishment') {
    list = list.filter((c) => c.customer_type_slug === 'establishment');
  }
  const payload = {
    customers: await withStatementBalances(list.map(customerDtoToCanvas)),
    groups,
    types,
  };
  if (kind === 'all') writeCustomerCache(payload);
  return payload;
}

function resolveTypeId(types: CustomerTypeDto[], canvasType: string): string {
  const slug = slugFromCanvasType(canvasType);
  const hit = types.find((t) => t.slug === slug) || types.find((t) => t.slug === 'individual') || types[0];
  if (!hit) throw new Error('لا يوجد نوع عميل — أعد تحميل الصفحة');
  return hit.id;
}

function resolveGroupId(groups: CanvasGroup[], groupId: string): string {
  const raw = String(groupId || '').trim();
  if (raw && groups.some((g) => g.id === raw)) return raw;
  const byName = groups.find((g) => g.nameAr === raw || g.nameEn === raw || g.code === raw);
  if (byName) return byName.id;
  if (groups[0]) return groups[0].id;
  throw new Error('لا توجد مجموعة عملاء — أعد تحميل الصفحة');
}

export async function persistCanvasCustomer(
  row: CanvasCustomer,
  opts: { isNew: boolean; types: CustomerTypeDto[]; groups: CanvasGroup[] },
): Promise<CanvasCustomer> {
  let types = opts.types || [];
  let groups = opts.groups || [];
  if (!types.length || !groups.length) {
    const meta = await fetchCustomerMeta();
    if (!types.length) types = meta.types || [];
    if (!groups.length) groups = (meta.groups || []).map(groupDtoToCanvas);
  }
  const typeId = row.customerTypeId || resolveTypeId(types, String(row.type || 'فرد'));
  const groupId = resolveGroupId(groups, String(row.groupId || ''));
  const name = String(row.name || '').trim();
  const phone = String(row.phone || row.ownerPhone || '').trim();
  const nationalId = String(row.nationalId || '').trim();
  const slug = slugFromCanvasType(String(row.type || 'فرد'));

  const address = String(row.addressDetails || row.currentAddress || row.address || '').trim();
  const profile_data: Record<string, unknown> = {
    phone,
    national_id: nationalId,
    full_name_quad: name,
    company_name: name,
    shop_name: name,
    owner_name: String(row.ownerName || ''),
    owner_phone: String(row.ownerPhone || phone),
    manager_name: String(row.managerName || ''),
    manager_phone: String(row.managerPhone || ''),
    city: String(row.city || ''),
    address_detail: address,
    address,
    job: String(row.job || ''),
    spouse_name: String(row.spouseName || ''),
    google_map_link: String(row.googleMapLink || ''),
    commercial_register: String(row.commercialRegister || row.commercial_register || ''),
    tax_id: String(row.taxId || row.taxCard || row.tax_id || ''),
    governorate: String(row.governorate || row.city || ''),
    region: String(row.region || ''),
    branch_id: String(row.branchId || ''),
    prev_address: String(row.prevAddress || ''),
    current_address: String(row.currentAddress || address || ''),
    points_balance: Number(row.pointsBalance) || 0,
    rating: Number(row.rating) || 0,
    guarantors: Array.isArray(row.guarantors) ? row.guarantors : [],
    is_phone_verified: Boolean(row.isPhoneVerified),
    verified_via: row.verifiedVia ? String(row.verifiedVia) : '',
    promo_channel: String(row.promoChannel || ''),
    notes: String(row.notes || ''),
    email: String(row.email || ''),
    book_number: String(row.bookNumber || ''),
    list_number: String(row.listNumber || ''),
    lawyer_name: String(row.lawyerName || ''),
    receipt_date: String(row.receiptDate || ''),
    case_number: String(row.caseNumber || ''),
    inventory_date: String(row.inventoryDate || ''),
    lawyer_report: String(row.lawyerReport || ''),
    identity_images: Array.isArray(row.identityImages) ? row.identityImages : [],
    custom_fields: Array.isArray(row.customFields) ? row.customFields : [],
    custom_fields_enabled: Boolean(row.customFieldsEnabled),
  };
  // Establishment API templates require CR/tax; canvas modal may omit them.
  if (slug === 'establishment') {
    if (!profile_data.commercial_register) profile_data.commercial_register = phone || name || 'N/A';
    if (!profile_data.tax_id) profile_data.tax_id = phone || name || 'N/A';
    if (!profile_data.address) profile_data.address = address || String(row.city || 'N/A');
  }
  if (slug === 'shop') {
    if (!profile_data.governorate) profile_data.governorate = String(row.city || 'N/A');
    if (!profile_data.address_detail) profile_data.address_detail = address || String(row.city || 'N/A');
  }

  const payload: Record<string, unknown> = {
    customer_type: typeId,
    customer_group: groupId,
    name_ar: name,
    name_en: name,
    phone,
    whatsapp: String(row.whatsapp || ''),
    address: String(row.addressDetails || row.currentAddress || row.address || ''),
    national_id: nationalId,
    credit_limit: String(Number(row.creditLimit) || 0),
    notes: String(row.notes || ''),
    email: String(row.email || ''),
    profile_data,
    allow_duplicate: true,
  };

  // Individual API requires national_id in profile for system types.
  if (slug === 'individual' && nationalId) {
    profile_data.national_id = nationalId;
  }

  const saved = await withStatementBalance(
    opts.isNew || !row.apiId
      ? customerDtoToCanvas(await customersApi.create(payload))
      : customerDtoToCanvas(await customersApi.update(String(row.apiId), payload)),
  );

  // Keep session cache warm so refresh / remount does not flash empty.
  const cached = peekCustomerCache();
  if (cached) {
    const customers = [...cached.customers];
    const key = String(saved.apiId || saved.id || saved.code || '');
    const idx = customers.findIndex(
      (c) =>
        String(c.apiId || '') === key ||
        String(c.id || '') === key ||
        String(c.code || '') === String(saved.code || ''),
    );
    if (idx >= 0) customers[idx] = { ...customers[idx], ...saved };
    else customers.push(saved);
    writeCustomerCache({ ...cached, customers });
  }

  return saved;
}

export async function removeCanvasCustomer(rowOrId: CanvasCustomer | string): Promise<void> {
  const apiId =
    typeof rowOrId === 'string'
      ? rowOrId
      : String(rowOrId.apiId || (String(rowOrId.id || '').includes('-') ? rowOrId.id : ''));
  if (!apiId || apiId.length < 30) {
    // Prefer UUID; if only code given, look up
    const code = typeof rowOrId === 'string' ? rowOrId : String(rowOrId.id || '');
    const list = await customersApi.list();
    const hit = list.find((c) => c.id === code || c.code === code);
    if (!hit) return;
    await customersApi.remove(hit.id);
    return;
  }
  await customersApi.remove(apiId);
}

export async function ensureCustomerGroupsLoaded(): Promise<CanvasGroup[]> {
  try {
    const groups = await customerGroupsApi.list();
    return groups.map(groupDtoToCanvas);
  } catch {
    const meta = await fetchCustomerMeta();
    return (meta.groups || []).map(groupDtoToCanvas);
  }
}
