import type { CashShiftDto } from '@/lib/api/accounting';
import { readAuthSessionCache } from '@/lib/auth/sessionCache';

/** Studio UI statuses for إدارة الورديات والخزائن */
export type StudioShiftStatus = 'open' | 'pending_receipt' | 'received';

export type StudioShiftRow = {
  id: string;
  shiftNumber: string;
  startDate: string;
  endDate: string;
  openingBalance: number;
  bookBalance: number;
  actualBalance: number;
  difference: number;
  employee: string;
  branch: string;
  status: StudioShiftStatus;
  treasury: string;
  treasuryId: string;
  branchId: string;
  code: string;
  notes: string;
  receivedBy?: string;
  receivedDate?: string;
};

export function studioStatusFromDto(s: CashShiftDto): StudioShiftStatus {
  if (s.status === 'open') return 'open';
  if (s.handover_status === 'completed' || s.status === 'approved') return 'received';
  return 'pending_receipt';
}

export function formatShiftDateTime(iso: string | null | undefined, isAr: boolean): string {
  if (!iso) return '-';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso).slice(0, 16).replace('T', ' ');
    const date = d.toISOString().slice(0, 10);
    const time = d.toLocaleTimeString(isAr ? 'ar-EG' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
    return `${date} ${time}`;
  } catch {
    return String(iso).slice(0, 16).replace('T', ' ');
  }
}

export function mapCashShiftToStudioRow(s: CashShiftDto, isAr: boolean): StudioShiftRow {
  const code = s.code || '';
  const shiftNumber = code.replace(/^SHF-?/i, '') || code;
  const actual = s.actual_balance == null ? 0 : Number(s.actual_balance);
  return {
    id: s.id,
    shiftNumber,
    startDate: formatShiftDateTime(s.opened_at, isAr),
    endDate: s.closed_at ? formatShiftDateTime(s.closed_at, isAr) : '-',
    openingBalance: Number(s.opening_balance || 0),
    bookBalance: Number(s.expected_balance || 0),
    actualBalance: actual,
    difference: Number(s.difference || 0),
    employee: s.employee_name || '',
    branch: s.branch_name || '',
    status: studioStatusFromDto(s),
    treasury: s.treasury_name || '',
    treasuryId: s.treasury || '',
    branchId: s.branch || '',
    code,
    notes: s.notes || '',
    receivedBy: s.received_by_name || '',
    receivedDate: s.received_at ? formatShiftDateTime(s.received_at, isAr) : undefined,
  };
}

export function readCanvasUserName(): string {
  try {
    const cached = readAuthSessionCache()?.user;
    const fromCache = String(cached?.full_name || cached?.username || '').trim();
    if (fromCache) return fromCache;
  } catch {
    /* ignore */
  }
  try {
    for (const store of [sessionStorage, localStorage]) {
      for (const key of [
        'mahaly_auth_session_v1',
        'mahaly_user',
        'user',
        'auth_user',
        'mahaly-auth-session',
      ]) {
        const raw = store.getItem(key);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        const u = parsed?.user || parsed;
        const name = String(u?.full_name || u?.username || u?.name || '').trim();
        if (name) return name;
      }
    }
  } catch {
    /* ignore */
  }
  return '';
}
