import { showPremiumToast } from '@/components/ui/premium-toast';

export type RequiredField = {
  label: string;
  value: unknown;
  /** treat 0 / empty string / null / undefined / whitespace as missing */
  allowZero?: boolean;
};

function isBlank(value: unknown, allowZero = false): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') return !value.trim();
  if (typeof value === 'number') {
    if (Number.isNaN(value)) return true;
    return allowZero ? false : value <= 0;
  }
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

/** Show a distinctive blocked-save toast (Arabic-first). */
export function showSaveBlocked(reason: string, isAr = true) {
  showPremiumToast({
    title: isAr ? 'تعذر الحفظ' : 'Cannot save',
    description: reason,
    tone: 'error',
  });
}

/**
 * Validate required fields before save.
 * Returns the first missing reason, or null when valid.
 * Also fires showSaveBlocked when invalid.
 */
export function blockIfMissing(
  fields: RequiredField[],
  opts?: { isAr?: boolean; prefix?: string },
): string | null {
  const isAr = opts?.isAr !== false;
  const missing = fields.find((f) => isBlank(f.value, f.allowZero));
  if (!missing) return null;
  const reason = isAr
    ? `${opts?.prefix || 'لا يمكن الحفظ'}: ${missing.label} مطلوب.`
    : `${opts?.prefix || 'Cannot save'}: ${missing.label} is required.`;
  showSaveBlocked(reason, isAr);
  return reason;
}

export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}
