import {
  createEmployee,
  deactivateEmployee,
  fetchEmployees,
  updateEmployee,
  type EmployeeDto,
} from '@/lib/api/employees';

/** Minimal Studio staff row fields we hydrate from ERP. */
export type StudioStaffRow = {
  id: string;
  code: string;
  name: string;
  nameEn: string;
  nameAr: string;
  email: string;
  role: string;
  roleAr: string;
  departmentId: string;
  sectionId: string;
  groupId: string;
  shiftId: string;
  hireDate?: string;
  createdAt?: string;
  baseSalary: number;
  hiringSalary: number;
  clockStatus: 'Checked-In' | 'Checked-Out' | 'Absent';
  isSystemUser: boolean;
  username: string;
  phone?: string;
  allowanceValue?: number;
  bonusValue?: number;
  deductValue?: number;
  allowances?: Array<Record<string, unknown>>;
  fixedAllowances?: Array<Record<string, unknown>>;
  fixedDeductions?: Array<Record<string, unknown>>;
  extra?: Record<string, unknown>;
};

function num(v: unknown): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
}

function extraOf(e: EmployeeDto): Record<string, unknown> {
  return e.extra_data && typeof e.extra_data === 'object' ? e.extra_data : {};
}

function normalizeFixedLines(value: unknown): Array<Record<string, unknown>> {
  if (!Array.isArray(value)) return [];
  return value
    .filter((row) => row && typeof row === 'object')
    .map((row) => {
      const item = row as Record<string, unknown>;
      return { ...item, amount: num(item.amount) };
    });
}

export function sortStaffOldestFirst<T extends { createdAt?: string; hireDate?: string; code?: string }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => {
    const ak = String(a.createdAt || a.hireDate || '');
    const bk = String(b.createdAt || b.hireDate || '');
    if (ak !== bk) return ak < bk ? -1 : 1;
    return String(a.code || '').localeCompare(String(b.code || ''), 'en');
  });
}

export function mergeAssignedAllowances(
  rows: StudioStaffRow[],
  assignments: Array<{ employee_id: string; id: string; allowance_item_name: string; amount: string | number }>,
): StudioStaffRow[] {
  if (!assignments.length) return rows;
  const byEmp = new Map<string, Array<Record<string, unknown>>>();
  for (const row of assignments) {
    const list = byEmp.get(row.employee_id) || [];
    list.push({
      id: row.id,
      nameAr: row.allowance_item_name,
      nameEn: row.allowance_item_name,
      amount: num(row.amount),
    });
    byEmp.set(row.employee_id, list);
  }
  return rows.map((row) => {
    const assigned = byEmp.get(row.id) || [];
    if (!assigned.length) return row;
    const current = normalizeFixedLines(row.fixedAllowances);
    const seen = new Set(current.map((item) => `${String(item.nameAr || item.nameEn || '')}|${num(item.amount)}`));
    const extra = assigned.filter((item) => !seen.has(`${String(item.nameAr || '')}|${num(item.amount)}`));
    if (!extra.length) return row;
    return { ...row, fixedAllowances: [...current, ...extra] };
  });
}

export function staffFromApi(e: EmployeeDto): StudioStaffRow {
  const extra = extraOf(e);
  const name = String(extra.nameAr || extra.nameEn || extra.name || e.full_name || '');
  return {
    id: e.id,
    code: String(e.employee_code || extra.code || ''),
    name,
    nameEn: String(extra.nameEn || name),
    nameAr: String(extra.nameAr || name),
    email: e.email || '',
    role: String(extra.role || (e.is_owner ? 'Owner' : 'Officer Staff')),
    roleAr: String(extra.roleAr || extra.role || (e.is_owner ? 'مالك' : 'موظف')),
    departmentId: e.department || '',
    sectionId: e.hr_section || '',
    groupId: e.employee_group || String(extra.groupId || ''),
    shiftId: e.work_shift || '',
    hireDate: e.hire_date || undefined,
    createdAt: e.created_at || undefined,
    baseSalary: num(e.basic_salary ?? extra.baseSalary),
    hiringSalary: num(e.hire_salary ?? extra.hiringSalary),
    clockStatus: 'Absent',
    isSystemUser: e.uses_system,
    username: e.username || '',
    phone: e.phone || '',
    allowanceValue: num(extra.allowanceValue),
    bonusValue: num(extra.bonusValue),
    deductValue: num(extra.deductValue),
    allowances: Array.isArray(extra.allowances) ? (extra.allowances as Array<Record<string, unknown>>) : [],
    fixedAllowances: normalizeFixedLines(extra.fixedAllowances),
    fixedDeductions: normalizeFixedLines(extra.fixedDeductions),
    extra,
    workType: extra.workType,
    managerAr: extra.managerAr,
    grade: extra.grade,
    costCenterAr: extra.costCenterAr,
    address: extra.address,
    idType: extra.idType,
    idNumber: extra.idNumber,
    notes: extra.notes,
    documents: extra.documents,
    bankNameAr: extra.bankNameAr,
    bankNameEn: extra.bankNameEn,
    bankAccountNum: extra.bankAccountNum,
    bankIban: extra.bankIban,
    bankBranchAr: extra.bankBranchAr,
    bankBranchEn: extra.bankBranchEn,
    assignedBranches: extra.assignedBranches,
    commType: extra.commType,
    commRate: extra.commRate,
    insNumber: extra.insNumber,
    insSubDate: extra.insSubDate,
    insWage: extra.insWage,
    insTotalDue: extra.insTotalDue,
    insEmpAmount: extra.insEmpAmount,
    insCompAmount: extra.insCompAmount,
    permissionGroup: extra.permissionGroup,
  } as StudioStaffRow & Record<string, unknown>;
}

/** Durable across reloads/tabs — never session-only (that vanished on refresh). */
const STAFF_CACHE_KEY = 'mahaly_hr_staff_cache_v2';
const STAFF_CACHE_LEGACY_KEY = 'mahaly_hr_staff_cache_v1';

function tenantScope(): string {
  try {
    return (localStorage.getItem('tenant_slug') || 'demo').trim().toLowerCase() || 'demo';
  } catch {
    return 'demo';
  }
}

function cacheKey(): string {
  return `${STAFF_CACHE_KEY}:${tenantScope()}`;
}

function readStorage(key: string): StudioStaffRow[] | null {
  try {
    const raw = localStorage.getItem(key) ?? sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StudioStaffRow[];
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function peekStaffCache(): StudioStaffRow[] | null {
  const scoped = readStorage(cacheKey());
  if (scoped?.length) return scoped;
  // Migrate legacy unscoped session/local caches once.
  const legacy =
    readStorage(STAFF_CACHE_KEY) ||
    readStorage(STAFF_CACHE_LEGACY_KEY) ||
    (() => {
      try {
        const raw = sessionStorage.getItem(STAFF_CACHE_LEGACY_KEY);
        return raw ? (JSON.parse(raw) as StudioStaffRow[]) : null;
      } catch {
        return null;
      }
    })();
  if (legacy?.length) {
    writeStaffCache(legacy);
    return legacy;
  }
  return scoped;
}

function writeStaffCache(rows: StudioStaffRow[]) {
  if (!rows.length) return; // Never persist an empty wipe over real data.
  try {
    const payload = JSON.stringify(rows);
    localStorage.setItem(cacheKey(), payload);
    localStorage.setItem(STAFF_CACHE_KEY, payload); // unscoped mirror for older readers
    sessionStorage.setItem(STAFF_CACHE_LEGACY_KEY, payload);
  } catch {
    /* ignore quota */
  }
}

function mergeStaff(apiRows: StudioStaffRow[], cached: StudioStaffRow[] | null): StudioStaffRow[] {
  if (!cached?.length) return apiRows;
  if (!apiRows.length) return cached;
  const prevById = new Map(cached.map((r) => [r.id, r]));
  const merged = apiRows.map((row) => {
    const prev = prevById.get(row.id);
    if (!prev) return row;
    return {
      ...prev,
      ...row,
      nameEn: row.nameEn || prev.nameEn,
      nameAr: row.nameAr || prev.nameAr,
      role: row.role && row.role !== 'Officer Staff' ? row.role : prev.role,
      roleAr: row.roleAr && row.roleAr !== 'موظف' ? row.roleAr : prev.roleAr,
      groupId: row.groupId || prev.groupId,
      baseSalary: row.baseSalary ?? prev.baseSalary,
      hiringSalary: row.hiringSalary ?? prev.hiringSalary,
      createdAt: row.createdAt || prev.createdAt,
      clockStatus: prev.clockStatus || row.clockStatus,
      allowances: Array.isArray(row.allowances) ? row.allowances : prev.allowances,
      fixedAllowances: Array.isArray(row.fixedAllowances) ? row.fixedAllowances : prev.fixedAllowances,
      fixedDeductions: Array.isArray(row.fixedDeductions) ? row.fixedDeductions : prev.fixedDeductions,
    };
  });
  // Keep any cached rows the API omitted (transient filter/auth glitch) so staff never vanish.
  const apiIds = new Set(apiRows.map((r) => r.id));
  for (const prev of cached) {
    if (!apiIds.has(prev.id)) merged.push(prev);
  }
  return merged;
}

export async function loadStaffFromApi(): Promise<StudioStaffRow[]> {
  const cached = peekStaffCache();
  try {
    const rows = await fetchEmployees({ compact: true });
    // Keep every active employee, including tenant owner — HR directory must not hide them.
    const mapped = (Array.isArray(rows) ? rows : [])
      .filter((r) => r.is_active !== false)
      .map(staffFromApi);
    if (!mapped.length) {
      // Authoritative empty only if we never had staff; otherwise keep last known good.
      return cached?.length ? cached : [];
    }
    const merged = sortStaffOldestFirst(mergeStaff(mapped, cached)).map((row) => {
      const fixedAllowances = normalizeFixedLines(row.fixedAllowances);
      const fixedDeductions = normalizeFixedLines(row.fixedDeductions);
      const bonusValue = fixedAllowances.reduce((sum, line) => sum + num(line.amount), 0) || num(row.bonusValue);
      const deductValue = fixedDeductions.reduce((sum, line) => sum + num(line.amount), 0) || num(row.deductValue);
      return { ...row, fixedAllowances, fixedDeductions, bonusValue, deductValue };
    });
    writeStaffCache(merged);
    return merged;
  } catch (e) {
    if (cached?.length) return cached;
    throw e;
  }
}

function patchStaffCache(row: StudioStaffRow) {
  const cur = peekStaffCache() || [];
  const idx = cur.findIndex((r) => r.id === row.id);
  if (idx >= 0) cur[idx] = { ...cur[idx], ...row };
  else cur.push(row);
  writeStaffCache(cur);
}

/** Studio may auto-fill Arabic-local-part emails that Django EmailField rejects. */
export function sanitizeEmployeeEmail(raw?: string | null): string {
  const email = (raw || '').trim();
  if (!email) return '';
  if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email)) {
    return '';
  }
  return email;
}

export function asUuidOrNull(raw?: string | null): string | null {
  const s = (raw || '').trim();
  if (!s) return null;
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      s,
    )
  ) {
    return null;
  }
  return s;
}

export async function saveStaffToApi(input: {
  id?: string;
  full_name: string;
  email?: string;
  phone?: string;
  employee_code?: string | null;
  department_id?: string | null;
  hr_section_id?: string | null;
  work_shift_id?: string | null;
  employee_group_id?: string | null;
  hire_date?: string | null;
  hire_salary?: number | null;
  basic_salary?: number | null;
  uses_system?: boolean;
  username?: string;
  password?: string;
  extra_data?: Record<string, unknown>;
}): Promise<StudioStaffRow> {
  const email = sanitizeEmployeeEmail(input.email);
  const department_id = asUuidOrNull(input.department_id);
  const hr_section_id = asUuidOrNull(input.hr_section_id);
  const work_shift_id = asUuidOrNull(input.work_shift_id);
  const employee_group_id = asUuidOrNull(input.employee_group_id);
  const uses_system = !!input.uses_system;
  const password = (input.password || '').trim();
  const employee_code = (input.employee_code || '').trim() || undefined;

  if (uses_system && !input.id && !password) {
    throw new Error('كلمة المرور مطلوبة عند تفعيل دخول الموظف للنظام.');
  }

  const profilePatch = {
    full_name: input.full_name,
    email,
    phone: input.phone,
    employee_code,
    department_id,
    hr_section_id,
    work_shift_id,
    employee_group_id,
    hire_date: input.hire_date,
    hire_salary: input.hire_salary ?? 0,
    basic_salary: input.basic_salary ?? 0,
    extra_data: {
      ...(input.extra_data || {}),
      ...(employee_code ? { code: employee_code } : {}),
    },
  };

  if (input.id) {
    const updated = await updateEmployee(input.id, {
      ...profilePatch,
      uses_system,
      password: password || undefined,
    });
    const row = staffFromApi(updated);
    const prev = (peekStaffCache() || []).find((item) => item.id === row.id);
    const kept = { ...row, clockStatus: prev?.clockStatus || row.clockStatus };
    patchStaffCache(kept);
    return kept;
  }
  const created = await createEmployee({
    ...profilePatch,
    uses_system,
    username: uses_system ? input.username : undefined,
    password: uses_system ? password : undefined,
    grant_all_permissions: false,
  });
  const row = staffFromApi(created);
  patchStaffCache(row);
  return row;
}

export async function removeStaffFromApi(id: string): Promise<void> {
  await deactivateEmployee(id);
  const next = (peekStaffCache() || []).filter((r) => r.id !== id);
  if (next.length) writeStaffCache(next);
  else {
    try {
      localStorage.removeItem(cacheKey());
      localStorage.removeItem(STAFF_CACHE_KEY);
      sessionStorage.removeItem(STAFF_CACHE_LEGACY_KEY);
    } catch {
      /* ignore */
    }
  }
}
