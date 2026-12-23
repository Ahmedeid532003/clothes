/**
 * Bridge Studio attendance / leaves UI ↔ HR payroll API (Turso).
 */
import {
  attendanceApi,
  leavesApi,
  type AttendancePeriod,
  type AttendanceRow,
  type LeaveRow,
} from '@/lib/api/hr-payroll';

export type StudioAttendanceLog = {
  id: string;
  empId: string;
  branchId?: string;
  workDate: string;
  timeIn1: string;
  timeOut1: string;
  timeIn2: string;
  timeOut2: string;
  timeIn3: string;
  timeOut3: string;
  mode: string;
  status: string;
  lateMinutes?: number;
  overtimeMinutes?: number;
  notes?: string;
};

export type StudioLeaveRecord = {
  id: string;
  docType: 'leave' | 'permission';
  empId: string;
  date: string;
  toDate?: string;
  leaveTypeId?: string;
  leaveTypeName?: string;
  leavePayType?: string;
  leaveCustomPayRate?: number;
  leaveReason?: string;
  leaveCalculationSummary?: string;
  permissionTypeId?: string;
  permissionTypeName?: string;
  permissionPayType?: string;
  permissionCustomPayRate?: number;
  permissionReason?: string;
  permissionCalculationSummary?: string;
  permissionTime?: string;
  calculationMethod?: string;
  branch?: string;
  userName?: string;
  notes?: string;
  status?: string;
  createdAt?: string;
  daysCount?: number;
  fromDate?: string;
};

const DASH = '--';

function dash(v: string | null | undefined): string {
  const s = String(v || '').trim();
  if (!s) return DASH;
  // API returns HH:MM:SS — UI shows HH:MM
  return s.length >= 5 ? s.slice(0, 5) : s;
}

function toApiTime(v: string | null | undefined): string | null {
  const s = String(v || '').trim();
  if (!s || s === DASH) return null;
  // Accept "09:02 AM" / "09:02" / "09:02:00"
  const ampm = s.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)$/i);
  if (ampm) {
    let h = Number(ampm[1]);
    const m = ampm[2];
    const ap = ampm[3].toUpperCase();
    if (ap === 'PM' && h < 12) h += 12;
    if (ap === 'AM' && h === 12) h = 0;
    return `${String(h).padStart(2, '0')}:${m}`;
  }
  const hm = s.match(/^(\d{1,2}):(\d{2})/);
  if (hm) return `${hm[1].padStart(2, '0')}:${hm[2]}`;
  return null;
}

function periodsFromLog(log: Partial<StudioAttendanceLog>): AttendancePeriod[] {
  return [
    { check_in: toApiTime(log.timeIn1), check_out: toApiTime(log.timeOut1) },
    { check_in: toApiTime(log.timeIn2), check_out: toApiTime(log.timeOut2) },
    { check_in: toApiTime(log.timeIn3), check_out: toApiTime(log.timeOut3) },
  ];
}

function sourceFromMode(mode?: string): string {
  const m = String(mode || '').toLowerCase();
  if (m.includes('fingerprint') || m.includes('biometric') || m.includes('بصم') || m.includes('import')) {
    return 'fingerprint';
  }
  return 'manual';
}

export function attendanceRowToStudio(row: AttendanceRow): StudioAttendanceLog {
  const periods = Array.isArray(row.periods) && row.periods.length
    ? row.periods
    : [
        { check_in: row.check_in, check_out: row.check_out },
        { check_in: null, check_out: null },
        { check_in: null, check_out: null },
      ];
  while (periods.length < 3) periods.push({ check_in: null, check_out: null });
  const hasOut = periods.some((p) => p.check_out);
  const hasIn = periods.some((p) => p.check_in);
  return {
    id: row.id,
    empId: row.employee_id,
    workDate: row.work_date,
    timeIn1: dash(periods[0]?.check_in),
    timeOut1: dash(periods[0]?.check_out),
    timeIn2: dash(periods[1]?.check_in),
    timeOut2: dash(periods[1]?.check_out),
    timeIn3: dash(periods[2]?.check_in),
    timeOut3: dash(periods[2]?.check_out),
    mode: row.source === 'fingerprint' ? 'Imported Biometrics File' : 'Manual Portal Log',
    status: hasOut ? 'Completed' : hasIn ? 'Active Period' : 'Absent',
    lateMinutes: row.late_minutes,
    overtimeMinutes: row.overtime_minutes,
    notes: row.notes || '',
  };
}

export function leaveRowToStudio(row: LeaveRow): StudioLeaveRecord {
  const isHours = row.unit === 'hours';
  const start = row.start_date;
  const end = row.end_date || row.start_date;
  const dateLabel = start === end ? start : `${start} to ${end} (${row.quantity} ${isHours ? 'hrs' : 'days'})`;
  if (isHours) {
    return {
      id: row.id,
      docType: 'permission',
      empId: row.employee_id,
      date: start,
      permissionTypeId: row.leave_type_id,
      permissionTypeName: row.leave_type_name,
      permissionReason: row.leave_type_name,
      permissionTime: row.notes || `${row.quantity} hrs`,
      permissionCalculationSummary: 'Hours',
      calculationMethod: 'calculate_time',
      notes: row.notes || '',
      branch: '',
      userName: '',
      status: 'approved',
      createdAt: start,
    };
  }
  return {
    id: row.id,
    docType: 'leave',
    empId: row.employee_id,
    date: dateLabel,
    fromDate: start,
    toDate: end,
    leaveTypeId: row.leave_type_id,
    leaveTypeName: row.leave_type_name,
    leaveReason: row.leave_type_name,
    leaveCalculationSummary: 'Paid',
    leavePayType: 'paid',
    notes: row.notes || '',
    daysCount: Number(row.quantity) || 1,
    branch: '',
    userName: '',
    status: 'approved',
    createdAt: start,
  };
}

export async function loadStudioAttendance(from?: string, to?: string): Promise<StudioAttendanceLog[]> {
  const rows = await attendanceApi.list(from, to);
  return (Array.isArray(rows) ? rows : []).map(attendanceRowToStudio);
}

export function localToday(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function punched(time?: string): boolean {
  const value = String(time || '').trim();
  return Boolean(value && value !== DASH);
}

export function attendanceStatusForStaff(
  staff: { id: string; code?: string },
  logs: StudioAttendanceLog[],
  day: string,
): 'Checked-In' | 'Checked-Out' | 'Absent' {
  const log = logs.find((row) => {
    const logDay = String(row.workDate || '').slice(0, 10);
    if (logDay && logDay !== day) return false;
    return row.empId === staff.id || (!!staff.code && row.empId === staff.code);
  });
  if (!log) return 'Absent';
  const slots = [
    log.timeIn1,
    log.timeOut1,
    log.timeIn2,
    log.timeOut2,
    log.timeIn3,
    log.timeOut3,
  ];
  let last: 'in' | 'out' | null = null;
  slots.forEach((time, index) => {
    if (!punched(time)) return;
    last = index % 2 === 0 ? 'in' : 'out';
  });
  if (last === 'in') return 'Checked-In';
  if (last === 'out') return 'Checked-Out';
  return 'Absent';
}

export async function persistStudioAttendance(
  log: Partial<StudioAttendanceLog> & { empId: string; workDate: string },
): Promise<StudioAttendanceLog> {
  const saved = await attendanceApi.upsert({
    employee_id: log.empId,
    work_date: log.workDate,
    periods: periodsFromLog(log),
    source: sourceFromMode(log.mode),
    notes: log.notes || '',
  });
  return attendanceRowToStudio(saved);
}

export async function removeStudioAttendance(id: string): Promise<void> {
  if (!id || id.length < 30) return;
  await attendanceApi.remove(id);
}

export async function importStudioAttendanceFile(
  file: File,
  staff: Array<{ id: string; code?: string; employee_code?: string; nameAr?: string; name?: string }>,
): Promise<{ imported: number; errors: string[] }> {
  const text = await file.text();
  let rows: Record<string, unknown>[] = [];
  try {
    const parsed = JSON.parse(text);
    rows = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.rows) ? parsed.rows : [];
  } catch {
    // CSV: employee_code,work_date,check_in,check_out
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length > 1) {
      const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
      rows = lines.slice(1).map((line) => {
        const cols = line.split(',').map((c) => c.trim());
        const obj: Record<string, unknown> = {};
        headers.forEach((h, i) => {
          obj[h] = cols[i];
        });
        return obj;
      });
    }
  }

  // Allow empId UUID in file by mapping to employee_code when needed
  const normalized = rows.map((row) => {
    const empId = String(row.employee_id || row.empId || '').trim();
    if (empId && !row.employee_code && !row.code) {
      const hit = staff.find((s) => s.id === empId);
      if (hit) {
        return {
          ...row,
          employee_code: hit.employee_code || hit.code || empId,
          employee_id: empId,
        };
      }
    }
    return row;
  });

  const res = await attendanceApi.importRows(normalized, file.name);
  return { imported: res.imported_count || 0, errors: res.errors || [] };
}

export async function loadStudioLeaves(): Promise<StudioLeaveRecord[]> {
  const rows = await leavesApi.list();
  return (Array.isArray(rows) ? rows : []).map(leaveRowToStudio);
}

function daysBetween(from: string, to: string): number {
  const a = new Date(from);
  const b = new Date(to);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return 1;
  const diff = Math.round((b.getTime() - a.getTime()) / 86400000) + 1;
  return Math.max(1, diff);
}

export async function persistStudioLeave(input: {
  empId: string;
  leaveTypeId: string;
  startDate: string;
  endDate: string;
  notes?: string;
}): Promise<StudioLeaveRecord> {
  const qty = daysBetween(input.startDate, input.endDate);
  const saved = await leavesApi.create({
    employee_id: input.empId,
    leave_type_id: input.leaveTypeId,
    start_date: input.startDate,
    end_date: input.endDate,
    unit: 'days',
    quantity: String(qty),
    notes: input.notes || '',
  });
  return leaveRowToStudio(saved);
}

export async function persistStudioPermission(input: {
  empId: string;
  /** Prefer a leave-type UUID; fall back handled by caller */
  leaveTypeId: string;
  date: string;
  hours: string | number;
  notes?: string;
  permissionLabel?: string;
}): Promise<StudioLeaveRecord> {
  const label = input.permissionLabel || '';
  const notes = [label, input.notes].filter(Boolean).join(' — ');
  const saved = await leavesApi.create({
    employee_id: input.empId,
    leave_type_id: input.leaveTypeId,
    start_date: input.date,
    end_date: input.date,
    unit: 'hours',
    quantity: String(input.hours || 1),
    notes,
  });
  return leaveRowToStudio(saved);
}
