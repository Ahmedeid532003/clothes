/**
 * Studio Staff Leaves & Permissions panel — Turso-backed via leaves API.
 */
import React, { useCallback, useEffect, useState } from 'react';
import {
  jsx,
  jsxs,
  Fragment } from 'react/jsx-runtime';
import { AnimatePresence,
  motion } from 'motion/react';
import {
  Plus,
  X,
  Search,
  Download,
  Settings,
  LayoutGrid,
  List,
  Calendar,
  Check,
  Minus,
  Filter,
  CalendarRange,
  ChevronDown,
  Eye,
  Pencil,
  Trash2,
  ChevronLeft,
  ArrowLeft,
  ArrowRight,
  Calculator,
  Building2,
  Save,
  Printer,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  CalendarDays,
  ClipboardSignature,
  Grip,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { ExportDataButton } from '../ui/ExportDataButton';
import { SearchableSelect } from '../ui/SearchableSelect';
import { createStudioEr } from './studioEr.js';
import { createStudioJj } from './studioJj.js';
import {
  loadStudioLeaves,
  persistStudioLeave,
  persistStudioPermission,
  type StudioLeaveRecord,
} from '../../lib/attendanceLeavesBridge';

const s = React;
const e = { jsx, jsxs, Fragment };
const m = cn;
const ut = AnimatePresence;
const rt = motion;
const dr = React;

function StudioHs(props: any) {
  const { lang = 'ar', hideText = false, onToast } = props;
  return e.jsx(ExportDataButton, {
    lang,
    hideText,
    onToast: onToast || (() => {}),
    onCopy: () => onToast && onToast(lang === 'ar' ? 'تم النسخ' : 'Copied'),
    onPrint: () => onToast && onToast(lang === 'ar' ? 'تم فتح الطباعة' : 'Print opened'),
  });
}

function StudioNs(props: any) {
  return e.jsx(SearchableSelect, {
    label: props.label,
    placeholder: props.placeholder,
    options: props.options || [],
    value: props.value || '',
    onChange: props.onChange,
    isAr: !!props.isAr,
    triggerClassName: props.triggerClassName,
    containerClassName: props.containerClassName,
    valueClassName: props.valueClassName,
  });
}

const er = createStudioEr({
  s, e, m, ut, rt, dr,
  je: X,
  Rt: Check,
  Yt: ArrowLeft,
  Gt: ArrowRight,
  Vh: Settings,
  yg: Grip,
  nj: [],
});

const Jj = createStudioJj({
  s, e, m, ut, rt, dr,
  Dt: Plus,
  je: X,
  Ee: Search,
  Ts: Download,
  ds: Settings,
  Ia: LayoutGrid,
  Ks: List,
  Rs: Calendar,
  Rt: Check,
  Po: Minus,
  gc: Filter,
  Xs: CalendarRange,
  ls: ChevronDown,
  as: Eye,
  id: Pencil,
  vt: Trash2,
  ts: ChevronLeft,
  Yt: ArrowLeft,
  Gt: ArrowRight,
  od: Calculator,
  Za: Building2,
  Dn: Save,
  ns: Printer,
  cr: ArrowUpDown,
  os: ArrowUp,
  is: ArrowDown,
  Sh: CalendarDays,
  Ra: ClipboardSignature,
  hs: StudioHs,
  Ns: StudioNs,
  er,
});

/** No mock catalogs — only DB/API-backed types from parent. */
export const DEFAULT_LEAVE_TYPES: any[] = [];
export const DEFAULT_PERMIT_TYPES: any[] = [];

type Props = {
  lang: 'en' | 'ar';
  staff?: any[];
  leaveTypes?: any[];
  permitTypes?: any[];
  triggerToast?: (msg: string) => void;
};

function resolveLeaveTypeId(
  leaveTypes: any[],
  preferredId?: string,
  preferredName?: string,
): string {
  if (preferredId && leaveTypes.some((t) => t.id === preferredId)) return preferredId;
  if (preferredName) {
    const hit = leaveTypes.find(
      (t) => t.nameAr === preferredName || t.nameEn === preferredName || t.name === preferredName,
    );
    if (hit?.id) return hit.id;
  }
  return leaveTypes[0]?.id || '';
}

export function StaffLeavesPanel({
  lang,
  staff = [],
  leaveTypes,
  permitTypes,
  triggerToast,
}: Props) {
  const types = leaveTypes ?? DEFAULT_LEAVE_TYPES;
  const permits = permitTypes ?? DEFAULT_PERMIT_TYPES;
  // Show UI immediately; hydrate rows in the background (no blocking loader).
  const [initialRecords, setInitialRecords] = useState<StudioLeaveRecord[]>([]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const rows = await loadStudioLeaves();
        if (!cancelled) setInitialRecords(rows);
      } catch (err) {
        console.error(err);
        if (!cancelled) {
          triggerToast?.(
            lang === 'ar' ? 'تعذر تحميل الإجازات من قاعدة البيانات' : 'Failed to load leaves',
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // Load once on mount — do not depend on unstable triggerToast identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onPersistLeave = useCallback(
    async (payload: {
      empId: string;
      leaveTypeId: string;
      startDate: string;
      endDate: string;
      notes?: string;
    }) => {
      const leaveTypeId = resolveLeaveTypeId(types, payload.leaveTypeId);
      if (!leaveTypeId) {
        throw new Error(
          lang === 'ar'
            ? 'عرّف نوع إجازة أولاً من إعدادات الموظفين'
            : 'Define a leave type first in HR settings',
        );
      }
      return persistStudioLeave({
        empId: payload.empId,
        leaveTypeId,
        startDate: payload.startDate,
        endDate: payload.endDate,
        notes: payload.notes,
      });
    },
    [types, lang],
  );

  const onPersistPermission = useCallback(
    async (payload: {
      empId: string;
      permissionTypeId?: string;
      permissionLabel?: string;
      date: string;
      hours: string | number;
      notes?: string;
    }) => {
      // Permissions persist as hourly leave rows (same Turso leave table).
      const leaveTypeId =
        resolveLeaveTypeId(types, payload.permissionTypeId, payload.permissionLabel) ||
        resolveLeaveTypeId(types);
      if (!leaveTypeId) {
        throw new Error(
          lang === 'ar'
            ? 'عرّف نوع إجازة أولاً لحفظ الأذونات'
            : 'Define a leave type first to save permissions',
        );
      }
      return persistStudioPermission({
        empId: payload.empId,
        leaveTypeId,
        date: payload.date,
        hours: payload.hours,
        notes: payload.notes,
        permissionLabel: payload.permissionLabel,
      });
    },
    [types, lang],
  );

  return e.jsx(Jj, {
    lang,
    staff,
    leaveTypes: types,
    permitTypes: permits,
    triggerToast,
    initialRecords,
    onPersistLeave,
    onPersistPermission,
  });
}

export default StaffLeavesPanel;
