/**
 * Studio Add/Edit Employee modal host (CSP-safe, no eval).
 * Exact port of Studio Yj — إضافة موظف جديد / تعديل بيانات الموظف.
 */
import React from 'react';
import { jsx, jsxs, Fragment } from 'react/jsx-runtime';
import { AnimatePresence, motion } from 'motion/react';
import {
  Plus, X, Check, Trash2, Download, CalendarRange, User, UserPlus,
  Briefcase, Wallet, Landmark, ShieldCheck, Lock, Building2, MapPin,
  ChevronDown, FileText, Upload, Save, ArrowLeft, ArrowRight,
  Image as ImageIcon, FileUp,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { SearchableSelect } from '../ui/SearchableSelect';
import { createStudioYj } from './studioYj.js';

const s = React;
const e = { jsx, jsxs, Fragment };
const m = cn;
const ut = AnimatePresence;
const rt = motion;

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
    labelClassName: props.labelClassName,
  });
}

/** Studio branch + warehouse list used by assigned-branch multi-select */
const STUDIO_BRANCHES = [
  { id: 'b1', nameAr: 'الفرع الرئيسي', nameEn: 'Main Headquarters Branch' },
  { id: 'b2', nameAr: 'فرع الإسكندرية', nameEn: 'Alexandria Branch' },
  { id: 'b3', nameAr: 'فرع الجيزة', nameEn: 'Giza Branch' },
  { id: 'b4', nameAr: 'فرع المنصورة', nameEn: 'Mansoura Branch' },
  { id: 'b5', nameAr: 'مخزن القاهرة المركزي', nameEn: 'Cairo Central Warehouse' },
  { id: 'b6', nameAr: 'مخزن الإسكندرية الساحلي', nameEn: 'Alexandria Coastal Warehouse' },
  { id: 'b7', nameAr: 'مخزن الجيزة الوسيط', nameEn: 'Giza Buffer Warehouse' },
];

const Yj = createStudioYj({
  s, e, m, ut, rt,
  xd: UserPlus,
  je: X,
  Gh: Briefcase,
  Us: Wallet,
  xa: Landmark,
  Al: ShieldCheck,
  Dn: Lock,
  Za: Building2,
  di: MapPin,
  Is: ChevronDown,
  Rt: Check,
  Fg: FileUp,
  yx: Upload,
  vt: Trash2,
  Ts: Download,
  Xs: CalendarRange,
  ur: User,
  Dt: Plus,
  us: FileText,
  Yt: ArrowLeft,
  Gt: ArrowRight,
  ya: Save,
  pd: ImageIcon,
  Ns: StudioNs,
  mm: STUDIO_BRANCHES,
});

export type EmployeeRegistrationModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSave: (payload: any) => void;
  editingEmployee?: any | null;
  departments?: any[];
  sections?: any[];
  employeeGroups?: any[];
  shifts?: any[];
  jobTitles?: any[];
  identityTypes?: any[];
  financialSettings?: any[];
  lang?: 'en' | 'ar';
  suggestedCode?: string;
  currentUserName?: string;
};

export function EmployeeRegistrationModal({
  isOpen,
  onClose,
  onSave,
  editingEmployee = null,
  departments = [],
  sections = [],
  employeeGroups = [],
  shifts = [],
  jobTitles = [],
  identityTypes = [],
  financialSettings = [],
  lang = 'ar',
  suggestedCode = '',
  currentUserName = '',
}: EmployeeRegistrationModalProps) {
  return e.jsx(Yj, {
    isOpen,
    onClose,
    onSave,
    editingEmployee,
    departments,
    sections,
    employeeGroups,
    shifts,
    jobTitles,
    identityTypes,
    financialSettings,
    lang,
    suggestedCode,
    currentUserName,
  });
}

export default EmployeeRegistrationModal;
