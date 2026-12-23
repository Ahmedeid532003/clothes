/**
 * Bridge Studio bonus/deduction registrar UI ↔ HR payroll API (Turso).
 */
import {
  bonusesApi,
  deductionsApi,
  bonusItemsApi,
  type BonusRow,
  type DeductionRow,
} from '@/lib/api/hr-payroll';

export type StudioBonusRecord = {
  id: string;
  empId: string;
  employeeCode: string;
  amount: number;
  reasonEn: string;
  reasonAr: string;
  date: string;
  bonusItemId?: string | null;
  notes?: string;
};

export type StudioDeductionRecord = {
  id: string;
  empId: string;
  employeeCode: string;
  amount: number;
  reasonEn: string;
  reasonAr: string;
  date: string;
  deductionItemId?: string | null;
  notes?: string;
};

export type FinancialPick = { id: string; type: 'Allowance' | 'Deduction' };

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isPersistedUuid(id: string | null | undefined): boolean {
  return Boolean(id && UUID_RE.test(id));
}

function detailText(row: { description?: string; notes?: string }, itemName?: string): {
  en: string;
  ar: string;
} {
  const base = String(row.description || itemName || row.notes || '').trim();
  const en = base || 'Recorded entry';
  const ar = base || 'معاملة مسجلة';
  return { en, ar };
}

export function bonusRowToStudio(row: BonusRow): StudioBonusRecord {
  const amount = Number(row.amount) || 0;
  const { en, ar } = detailText(row, row.bonus_item_name);
  return {
    id: row.id,
    empId: row.employee_id,
    employeeCode: row.employee_code || '',
    amount,
    reasonEn: en,
    reasonAr: ar,
    date: row.bonus_date,
    bonusItemId: row.bonus_item_id,
    notes: row.notes || '',
  };
}

export function deductionRowToStudio(row: DeductionRow): StudioDeductionRecord {
  const amount = Number(row.amount) || 0;
  const { en, ar } = detailText(row, row.deduction_item_name);
  return {
    id: row.id,
    empId: row.employee_id,
    employeeCode: row.employee_code || '',
    amount,
    reasonEn: en,
    reasonAr: ar,
    date: row.deduction_date,
    deductionItemId: row.deduction_item_id,
    notes: row.notes || '',
  };
}

export async function loadStudioBonuses(year?: number, month?: number): Promise<StudioBonusRecord[]> {
  const rows = await bonusesApi.list(year, month);
  return (Array.isArray(rows) ? rows : []).map(bonusRowToStudio);
}

export async function loadStudioDeductions(
  year?: number,
  month?: number,
): Promise<StudioDeductionRecord[]> {
  const rows = await deductionsApi.list(year, month);
  return (Array.isArray(rows) ? rows : []).map(deductionRowToStudio);
}

let cachedBonusItemIds: Set<string> | null = null;

async function bonusItemIdSet(): Promise<Set<string>> {
  if (cachedBonusItemIds) return cachedBonusItemIds;
  try {
    const items = await bonusItemsApi.list();
    cachedBonusItemIds = new Set(
      (Array.isArray(items) ? items : []).filter((x) => x.is_active).map((x) => x.id),
    );
  } catch {
    cachedBonusItemIds = new Set();
  }
  return cachedBonusItemIds;
}

export function resolveDeductionItemId(
  selectedType: string,
  financialSettings: FinancialPick[],
): string | null {
  if (selectedType === 'custom' || !UUID_RE.test(selectedType)) return null;
  const fin = financialSettings.find((f) => f.id === selectedType && f.type === 'Deduction');
  return fin ? fin.id : null;
}

export async function resolveBonusItemId(
  selectedType: string,
  financialSettings: FinancialPick[],
): Promise<string | null> {
  if (selectedType === 'custom' || !UUID_RE.test(selectedType)) return null;
  const bonusIds = await bonusItemIdSet();
  if (bonusIds.has(selectedType)) return selectedType;
  const fin = financialSettings.find((f) => f.id === selectedType && f.type === 'Allowance');
  // Allowance catalog UUIDs are not BonusItem FKs — use description/notes instead.
  if (fin) return null;
  return null;
}

export type PersistBonusInput = {
  empId: string;
  amount: number;
  bonusDate: string;
  selectedRewardType: string;
  financialSettings: FinancialPick[];
  reasonEn: string;
  reasonAr: string;
  notes?: string;
};

export type PersistDeductionInput = {
  empId: string;
  amount: number;
  deductionDate: string;
  selectedDeductType: string;
  financialSettings: FinancialPick[];
  reasonEn: string;
  reasonAr: string;
  notes?: string;
};

export async function persistStudioBonus(input: PersistBonusInput): Promise<StudioBonusRecord> {
  const bonusItemId = await resolveBonusItemId(input.selectedRewardType, input.financialSettings);
  const description = input.reasonAr || input.reasonEn;
  const notes = [input.notes, input.reasonEn].filter(Boolean).join(' — ') || description;
  const saved = await bonusesApi.create({
    employee_id: input.empId,
    bonus_item_id: bonusItemId,
    description,
    amount: String(input.amount),
    bonus_date: input.bonusDate,
    notes,
  });
  return bonusRowToStudio(saved);
}

export async function persistStudioDeduction(input: PersistDeductionInput): Promise<StudioDeductionRecord> {
  const deductionItemId = resolveDeductionItemId(input.selectedDeductType, input.financialSettings);
  const description = input.reasonAr || input.reasonEn;
  const notes = [input.notes, input.reasonEn].filter(Boolean).join(' — ') || description;
  const saved = await deductionsApi.create({
    employee_id: input.empId,
    deduction_item_id: deductionItemId,
    description,
    amount: String(input.amount),
    deduction_date: input.deductionDate,
    notes,
  });
  return deductionRowToStudio(saved);
}

export function monthFilterToApi(
  filterMonth: string,
): { year?: number; month?: number } {
  if (filterMonth === 'all' || !filterMonth) return {};
  const [y, m] = filterMonth.split('-').map((x) => Number(x));
  if (!y || !m) return {};
  return { year: y, month: m };
}