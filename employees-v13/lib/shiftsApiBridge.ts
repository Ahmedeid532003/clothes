/**
 * Studio shift presets ↔ ERP /hr/work-shifts/ (Turso).
 * Without this, إدارة الورديات lived only in React state and vanished on refresh.
 */
import {
  createWorkShift,
  deleteWorkShift,
  fetchWorkShifts,
  updateWorkShift,
  type ShiftDaySchedule,
  type WorkShiftDto,
} from '@/lib/api/work-shifts';

export type StudioShiftOt = {
  mode: 'monthly_hours' | 'custom';
  lateValue: number;
  otValue: number;
  lateAfterMinutes: number;
  otAfterMinutes: number;
};

export type StudioShiftHours = {
  p1In: string;
  p1Out: string;
  p2In: string;
  p2Out: string;
  p3In: string;
  p3Out: string;
};

export type StudioShiftPreset = {
  id: string;
  nameEn: string;
  nameAr: string;
  periodsCount: number;
  daysLocked: Record<string, boolean>;
  hours: Record<string, StudioShiftHours>;
  otSettings?: StudioShiftOt;
};

const STUDIO_DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;
const STUDIO_TO_API: Record<string, string> = {
  sun: 'sunday',
  mon: 'monday',
  tue: 'tuesday',
  wed: 'wednesday',
  thu: 'thursday',
  fri: 'friday',
  sat: 'saturday',
};
const API_TO_STUDIO: Record<string, string> = Object.fromEntries(
  Object.entries(STUDIO_TO_API).map(([studio, api]) => [api, studio]),
);

const DEFAULT_HOURS: StudioShiftHours = {
  p1In: '09:00',
  p1Out: '17:00',
  p2In: '17:00',
  p2Out: '21:00',
  p3In: '21:00',
  p3Out: '03:00',
};

const DEFAULT_OT: StudioShiftOt = {
  mode: 'monthly_hours',
  lateValue: 1,
  otValue: 1.5,
  lateAfterMinutes: 15,
  otAfterMinutes: 30,
};

const SHIFTS_CACHE_KEY = 'mahaly_hr_shifts_cache_v1';

function defaultHoursMap(): Record<string, StudioShiftHours> {
  return Object.fromEntries(STUDIO_DAYS.map((d) => [d, { ...DEFAULT_HOURS }]));
}

function defaultLocked(): Record<string, boolean> {
  return { sun: false, mon: false, tue: false, wed: false, thu: false, fri: true, sat: true };
}

function encodeMeta(ot?: StudioShiftOt): string {
  return JSON.stringify({ v: 1, otSettings: ot || DEFAULT_OT });
}

function decodeMeta(raw: string | undefined | null): StudioShiftOt {
  if (!raw) return { ...DEFAULT_OT };
  try {
    const parsed = JSON.parse(raw);
    if (parsed && parsed.v === 1 && parsed.otSettings) {
      return { ...DEFAULT_OT, ...parsed.otSettings };
    }
  } catch {
    /* plain description */
  }
  return { ...DEFAULT_OT };
}

export function shiftFromApi(dto: WorkShiftDto): StudioShiftPreset {
  const hours = defaultHoursMap();
  const daysLocked = defaultLocked();
  const schedule = Array.isArray(dto.weekly_schedule) ? dto.weekly_schedule : [];
  for (const row of schedule) {
    const studioDay = API_TO_STUDIO[String(row.day || '').toLowerCase()];
    if (!studioDay) continue;
    daysLocked[studioDay] = !!row.is_off;
    hours[studioDay] = {
      p1In: row.morning_start_time || row.start_time || DEFAULT_HOURS.p1In,
      p1Out: row.morning_end_time || row.end_time || DEFAULT_HOURS.p1Out,
      p2In: row.evening_start_time || DEFAULT_HOURS.p2In,
      p2Out: row.evening_end_time || DEFAULT_HOURS.p2Out,
      p3In: row.third_start_time || DEFAULT_HOURS.p3In,
      p3Out: row.third_end_time || DEFAULT_HOURS.p3Out,
    };
  }
  return {
    id: dto.id,
    nameEn: dto.name_en || dto.name,
    nameAr: dto.name,
    periodsCount: Math.max(1, Math.min(3, Number(dto.period_count) || 1)),
    daysLocked,
    hours,
    otSettings: decodeMeta(dto.description),
  };
}

export function shiftToWeeklySchedule(
  preset: Pick<StudioShiftPreset, 'daysLocked' | 'hours' | 'periodsCount'>,
): ShiftDaySchedule[] {
  const periods = Math.max(1, Math.min(3, Number(preset.periodsCount) || 1));
  return Object.entries(STUDIO_TO_API).map(([studioDay, apiDay]) => {
    const isOff = !!preset.daysLocked[studioDay];
    const h = preset.hours[studioDay] || DEFAULT_HOURS;
    return {
      day: apiDay,
      is_off: isOff,
      start_time: isOff ? '' : h.p1In,
      end_time: isOff ? '' : h.p1Out,
      morning_start_time: isOff ? '' : h.p1In,
      morning_end_time: isOff ? '' : h.p1Out,
      evening_enabled: !isOff && periods >= 2,
      evening_start_time: isOff || periods < 2 ? '' : h.p2In,
      evening_end_time: isOff || periods < 2 ? '' : h.p2Out,
      third_enabled: !isOff && periods >= 3,
      third_start_time: isOff || periods < 3 ? '' : h.p3In,
      third_end_time: isOff || periods < 3 ? '' : h.p3Out,
    };
  });
}

function readCache(): StudioShiftPreset[] | null {
  try {
    const raw = sessionStorage.getItem(SHIFTS_CACHE_KEY);
    return raw ? (JSON.parse(raw) as StudioShiftPreset[]) : null;
  } catch {
    return null;
  }
}

function writeCache(rows: StudioShiftPreset[]) {
  try {
    sessionStorage.setItem(SHIFTS_CACHE_KEY, JSON.stringify(rows));
  } catch {
    /* ignore */
  }
}

export function peekShiftsCache(): StudioShiftPreset[] | null {
  return readCache();
}

export async function loadShiftsFromApi(): Promise<StudioShiftPreset[]> {
  try {
    const rows = await fetchWorkShifts();
    const mapped = (rows || []).filter((r) => r.is_active !== false).map(shiftFromApi);
    writeCache(mapped);
    return mapped;
  } catch (e) {
    const cached = readCache();
    if (cached?.length) return cached;
    throw e;
  }
}

function patchCache(row: StudioShiftPreset) {
  const cur = readCache() || [];
  const idx = cur.findIndex((s) => s.id === row.id);
  if (idx >= 0) cur[idx] = row;
  else cur.push(row);
  writeCache(cur);
}

export async function saveShiftToApi(input: {
  id?: string;
  name: string;
  periodsCount: number;
  daysLocked: Record<string, boolean>;
  hours: Record<string, StudioShiftHours>;
  otSettings?: StudioShiftOt;
}): Promise<StudioShiftPreset> {
  const body = {
    name: input.name,
    name_en: input.name,
    period_count: input.periodsCount,
    weekly_schedule: shiftToWeeklySchedule(input),
    description: encodeMeta(input.otSettings),
  };
  const isUuid = !!input.id && /^[0-9a-f-]{36}$/i.test(input.id);
  const dto = isUuid
    ? await updateWorkShift(input.id!, body)
    : await createWorkShift(body);
  const row = shiftFromApi(dto);
  patchCache(row);
  return row;
}

export async function removeShiftFromApi(id: string): Promise<void> {
  if (/^[0-9a-f-]{36}$/i.test(id)) {
    await deleteWorkShift(id);
  }
  writeCache((readCache() || []).filter((s) => s.id !== id));
}
