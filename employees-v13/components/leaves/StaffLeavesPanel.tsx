/**
 * Studio Staff Leaves & Permissions panel host (CSP-safe, no eval).
 */
import React from 'react';
import { jsx, jsxs, Fragment } from 'react/jsx-runtime';
import { AnimatePresence, motion } from 'motion/react';
import {
  Plus, X, Search, Download, Settings2, LayoutGrid, List, Calendar, Check, Minus,
  Filter, CalendarRange, ChevronDown, Eye, Pencil, Trash2, ChevronLeft,
  ArrowLeft, ArrowRight, Calculator, Building2, Save, Printer, ArrowUpDown, ArrowUp,
  ArrowDown, CalendarDays, ClipboardSignature, Columns3, Grip,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { ExportDataButton } from '../ui/ExportDataButton';
import { SearchableSelect } from '../ui/SearchableSelect';
import { createStudioEr } from './studioEr.js';
import { createStudioJj } from './studioJj.js';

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
  Vh: Columns3,
  yg: Grip,
  nj: [],
});

const Jj = createStudioJj({
  s, e, m, ut, rt, dr,
  Dt: Plus,
  je: X,
  Ee: Search,
  Ts: Download,
  ds: Settings2,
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

export const DEFAULT_LEAVE_TYPES = [
  { id: 'H1', nameAr: 'عطلة رسمية / أعياد', nameEn: 'Official Holiday', payType: 'full', customPayRate: 100, code: 'ع' },
  { id: 'H2', nameAr: 'إجازة اعتيادية سنوية', nameEn: 'Annual Leave', payType: 'full', customPayRate: 100, code: 'س' },
  { id: 'H3', nameAr: 'إجازة مرضية', nameEn: 'Sick Leave', payType: 'custom', customPayRate: 75, code: 'م' },
  { id: 'H4', nameAr: 'إجازة عارضة', nameEn: 'Casual Leave', payType: 'unpaid', customPayRate: 0, code: 'ض' },
];

export const DEFAULT_PERMIT_TYPES = [
  { id: 'P1', nameAr: 'إذن انصراف مبكر شخصي', nameEn: 'Early Departure (Personal)', payType: 'unpaid', customPayRate: 0 },
  { id: 'P2', nameAr: 'إذن حضور متأخر', nameEn: 'Late Arrival Permit', payType: 'unpaid', customPayRate: 0 },
  { id: 'P3', nameAr: 'إذن مأمورية عمل', nameEn: 'Work Errand Permit', payType: 'paid', customPayRate: 100 },
];

type Props = {
  lang: 'en' | 'ar';
  staff?: any[];
  leaveTypes?: any[];
  permitTypes?: any[];
  triggerToast?: (msg: string) => void;
};

export function StaffLeavesPanel({ lang, staff = [], leaveTypes, permitTypes, triggerToast }: Props) {
  return e.jsx(Jj, {
    lang,
    staff,
    leaveTypes: leaveTypes && leaveTypes.length ? leaveTypes : DEFAULT_LEAVE_TYPES,
    permitTypes: permitTypes && permitTypes.length ? permitTypes : DEFAULT_PERMIT_TYPES,
    triggerToast,
  });
}

export default StaffLeavesPanel;
