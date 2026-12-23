/**
 * Exact Studio parity for بيانات الموظفين (Staff Directory).
 * Source: ma7aly-erp.ai.studio / .tmp-aistudio.js o==="directory"
 */
import React, { useEffect, useMemo, useState } from 'react';
import {
  jsx,
  jsxs,
  Fragment } from 'react/jsx-runtime';
import { AnimatePresence,
  motion } from 'motion/react';
import {
  Users,
  Plus,
  X,
  Search,
  Settings,
  LayoutGrid,
  List,
  Filter,
  Check,
  Minus,
  Eye,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Grip,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { ExportDataButton } from '../ui/ExportDataButton';
import { createStudioEr } from '../leaves/studioEr.js';

const s = React;
const e = { jsx, jsxs, Fragment };
const m = cn;
const ut = AnimatePresence;
const rt = motion;
const dr = React;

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

export type DirEmployee = {
  id: string;
  name: string;
  nameAr: string;
  role: string;
  roleAr: string;
  email?: string;
  departmentId: string;
  sectionId: string;
  groupId?: string;
  baseSalary: number;
  allowanceValue?: number;
  deductValue?: number;
  clockStatus?: 'Checked-In' | 'Checked-Out' | 'Absent';
  hireDate?: string;
  bankBranchAr?: string;
  bankBranchEn?: string;
  shiftId?: string;
  allowances?: { id: string; amount: number; nameAr?: string; nameEn?: string }[];
  fixedAllowances?: { id: string; amount: number }[];
  fixedDeductions?: { id: string; amount: number }[];
  [key: string]: any;
};

type Dept = { id: string; nameAr: string; nameEn: string };
type Sect = { id: string; nameAr: string; nameEn: string; departmentId?: string };

const DEFAULT_COLS: Record<string, boolean> = {
  select: false,
  id: false,
  name: true,
  role: true,
  department: false,
  section: false,
  branch: true,
  salary: true,
  fixedIncentives: true,
  fixedDeductions: true,
  netFixedSalary: true,
  hireDate: true,
  status: true,
};

const COL_LABELS = {
  id: { en: 'Staff ID', ar: 'كود الموظف' },
  name: { en: 'Staff Name', ar: 'اسم الموظف' },
  role: { en: 'Role Title', ar: 'المسمى الوظيفي' },
  department: { en: 'Department', ar: 'الإدارة' },
  section: { en: 'Section', ar: 'القسم' },
  branch: { en: 'Assigned Branch', ar: 'الفرع التابع له' },
  salary: { en: 'Base Salary', ar: 'المرتب الأساسي' },
  fixedIncentives: { en: 'Fixed Incentives', ar: 'حوافز ثابتة' },
  fixedDeductions: { en: 'Fixed Deductions', ar: 'استقطاعات ثابتة' },
  netFixedSalary: { en: 'Net Fixed Salary', ar: 'الراتب الصافي الثابت' },
  hireDate: { en: 'Hire Date', ar: 'تاريخ التعيين' },
  status: { en: 'Attendance Sync', ar: 'حالة الحضور' },
};

function fixedLines(emp: DirEmployee, key: 'fixedAllowances' | 'fixedDeductions') {
  const direct = Array.isArray(emp[key]) ? emp[key] : [];
  if (direct.length) return direct;
  const extra = emp.extra && typeof emp.extra === 'object' ? emp.extra[key] : null;
  return Array.isArray(extra) ? extra : [];
}

function lineAmount(line: { amount?: unknown; value?: unknown }) {
  return Number(line?.amount ?? line?.value) || 0;
}

function clockLabel(status: DirEmployee['clockStatus'], isAr: boolean) {
  if (status === 'Checked-In') return isAr ? 'حاضر' : 'Clocked In';
  if (status === 'Checked-Out') return isAr ? 'منصرف' : 'Clocked Out';
  return isAr ? 'غائب' : 'Absent';
}

function clockClass(status: DirEmployee['clockStatus']) {
  if (status === 'Checked-In') return 'text-emerald-600';
  if (status === 'Checked-Out') return 'text-amber-600';
  return 'text-rose-600';
}

function getFixedIncentives(emp: DirEmployee) {
  const lines = fixedLines(emp, 'fixedAllowances');
  const sum = lines.reduce((s, a) => s + lineAmount(a), 0);
  if (sum) return sum;
  return Number(emp.bonusValue) || 0;
}

function getAssignedBranch(emp: DirEmployee, isAr: boolean) {
  const branches = Array.isArray(emp.assignedBranches)
    ? emp.assignedBranches.map((b) => String(b || '').trim()).filter(Boolean)
    : [];
  if (branches.length) return branches.join(isAr ? '، ' : ', ');
  const fallback = isAr ? emp.branchAr : emp.branchEn;
  return String(fallback || '').trim();
}

function getFixedDeductions(emp: DirEmployee) {
  const lines = fixedLines(emp, 'fixedDeductions');
  const sum = lines.reduce((s, a) => s + lineAmount(a), 0);
  if (sum) return sum;
  return Number(emp.deductValue) || 0;
}

function getNetFixedSalary(emp: DirEmployee) {
  return (Number(emp.baseSalary) || 0) + getFixedIncentives(emp) - getFixedDeductions(emp);
}

function formatStudioEgp(amount: number) {
  const value = Number(amount || 0);
  return `${value.toLocaleString()} EGP`;
}

type Props = {
  lang: 'en' | 'ar';
  staff: DirEmployee[];
  departments: Dept[];
  sections: Sect[];
  onAdd: () => void;
  onView: (emp: DirEmployee) => void;
  onEdit: (emp: DirEmployee) => void;
  onDelete: (id: string) => void;
  triggerToast?: (msg: string) => void;
};

export function StaffDirectoryPanel({
  lang,
  staff,
  departments,
  sections,
  onAdd,
  onView,
  onEdit,
  onDelete,
  triggerToast,
}: Props) {
  const isAr = lang === 'ar';
  const toast = triggerToast || (() => {});

  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [searchQuery, setSearchQuery] = useState('');
  const [columnFiltersOpen, setColumnFiltersOpen] = useState(false);
  const [columnSettingsOpen, setColumnSettingsOpen] = useState(false);
  const [visibleColumns, setVisibleColumns] = useState<Record<string, boolean>>({ ...DEFAULT_COLS });
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [rowMenuId, setRowMenuId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const [fId, setFId] = useState('');
  const [fName, setFName] = useState('');
  const [fRole, setFRole] = useState('');
  const [fDept, setFDept] = useState('');
  const [fSect, setFSect] = useState('');
  const [fBranch, setFBranch] = useState('');
  const [fSalary, setFSalary] = useState('');
  const [fInc, setFInc] = useState('');
  const [fDed, setFDed] = useState('');
  const [fNet, setFNet] = useState('');
  const [fHire, setFHire] = useState('');
  const [fStatus, setFStatus] = useState('');

  useEffect(() => {
    if (!rowMenuId) return;
    const close = () => setRowMenuId(null);
    const t = setTimeout(() => window.addEventListener('click', close), 0);
    return () => {
      clearTimeout(t);
      window.removeEventListener('click', close);
    };
  }, [rowMenuId]);

  const clearColumnFilters = () => {
    setFId(''); setFName(''); setFRole(''); setFDept(''); setFSect('');
    setFBranch(''); setFSalary(''); setFInc(''); setFDed(''); setFNet('');
    setFHire(''); setFStatus('');
    setCurrentPage(1);
  };

  const toggleSort = (key: string) => {
    if (sortKey !== key) {
      setSortKey(key);
      setSortDir('asc');
    } else if (sortDir === 'asc') {
      setSortDir('desc');
    } else {
      setSortKey(null);
      setSortDir('asc');
    }
  };

  const SortIcon = ({ col }: { col: string }) => {
    if (sortKey === col) {
      return sortDir === 'asc'
        ? <ArrowUp size={13} className="text-white stroke-[3] shrink-0" />
        : <ArrowDown size={13} className="text-white stroke-[3] shrink-0" />;
    }
    return <ArrowUpDown size={12} className="opacity-40 group-hover:opacity-100 transition-opacity shrink-0" />;
  };

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    let rows = staff.filter((emp) => {
      if (q) {
        const hay = [
          emp.id, emp.name, emp.nameAr, emp.role, emp.roleAr, emp.email,
          getAssignedBranch(emp, true), getAssignedBranch(emp, false),
        ].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (!columnFiltersOpen) return true;

      const match = (val: string, f: string) => {
        const ff = f.trim().toLowerCase();
        if (!ff) return true;
        return val.toLowerCase().includes(ff);
      };

      const dept = departments.find((d) => d.id === emp.departmentId);
      const sect = sections.find((s) => s.id === emp.sectionId);
      const branch = getAssignedBranch(emp, isAr) || (isAr ? 'الفرع الرئيسي' : 'Main Branch');
      const statusTxt = clockLabel(emp.clockStatus, isAr);

      if (!match(emp.id, fId)) return false;
      if (!match(`${emp.name} ${emp.nameAr} ${emp.email || ''}`, fName)) return false;
      if (!match(`${emp.role} ${emp.roleAr}`, fRole)) return false;
      if (!match(`${dept?.nameAr || ''} ${dept?.nameEn || ''}`, fDept)) return false;
      if (!match(`${sect?.nameAr || ''} ${sect?.nameEn || ''}`, fSect)) return false;
      if (!match(branch, fBranch)) return false;
      if (!match(String(emp.baseSalary), fSalary)) return false;
      if (!match(String(getFixedIncentives(emp)), fInc)) return false;
      if (!match(String(getFixedDeductions(emp)), fDed)) return false;
      if (!match(String(getNetFixedSalary(emp)), fNet)) return false;
      if (!match(emp.hireDate || '', fHire)) return false;
      if (fStatus && emp.clockStatus !== fStatus && !match(statusTxt, fStatus)) return false;
      return true;
    });

    if (!sortKey) {
      rows = [...rows].sort((a, b) => {
        const ak = String(a.createdAt || a.hireDate || '');
        const bk = String(b.createdAt || b.hireDate || '');
        if (ak !== bk) return ak < bk ? -1 : 1;
        return String(a.code || a.id || '').localeCompare(String(b.code || b.id || ''), 'en');
      });
    }

    if (sortKey) {
      rows = [...rows].sort((a, b) => {
        const av = (() => {
          switch (sortKey) {
            case 'id': return a.id;
            case 'name': return isAr ? a.nameAr : a.name;
            case 'role': return isAr ? a.roleAr : a.role;
            case 'department': {
              const d = departments.find((x) => x.id === a.departmentId);
              return isAr ? d?.nameAr || '' : d?.nameEn || '';
            }
            case 'section': {
              const sec = sections.find((x) => x.id === a.sectionId);
              return isAr ? sec?.nameAr || '' : sec?.nameEn || '';
            }
            case 'branch': return getAssignedBranch(a, isAr);
            case 'salary': return a.baseSalary;
            case 'fixedIncentives': return getFixedIncentives(a);
            case 'fixedDeductions': return getFixedDeductions(a);
            case 'netFixedSalary': return getNetFixedSalary(a);
            case 'hireDate': return a.hireDate || '';
            case 'status': return a.clockStatus || '';
            default: return '';
          }
        })();
        const bv = (() => {
          switch (sortKey) {
            case 'id': return b.id;
            case 'name': return isAr ? b.nameAr : b.name;
            case 'role': return isAr ? b.roleAr : b.role;
            case 'department': {
              const d = departments.find((x) => x.id === b.departmentId);
              return isAr ? d?.nameAr || '' : d?.nameEn || '';
            }
            case 'section': {
              const sec = sections.find((x) => x.id === b.sectionId);
              return isAr ? sec?.nameAr || '' : sec?.nameEn || '';
            }
            case 'branch': return getAssignedBranch(b, isAr);
            case 'salary': return b.baseSalary;
            case 'fixedIncentives': return getFixedIncentives(b);
            case 'fixedDeductions': return getFixedDeductions(b);
            case 'netFixedSalary': return getNetFixedSalary(b);
            case 'hireDate': return b.hireDate || '';
            case 'status': return b.clockStatus || '';
            default: return '';
          }
        })();
        if (typeof av === 'number' && typeof bv === 'number') {
          return sortDir === 'asc' ? av - bv : bv - av;
        }
        const as = String(av).toLowerCase();
        const bs = String(bv).toLowerCase();
        if (as < bs) return sortDir === 'asc' ? -1 : 1;
        if (as > bs) return sortDir === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return rows;
  }, [
    staff, searchQuery, columnFiltersOpen, sortKey, sortDir, isAr, departments, sections,
    fId, fName, fRole, fDept, fSect, fBranch, fSalary, fInc, fDed, fNet, fHire, fStatus,
  ]);

  const totalPages = Math.ceil(filtered.length / pageSize) || 1;
  const page = Math.min(currentPage, totalPages);
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const exportSource = selectedIds.length > 0
    ? filtered.filter((e) => selectedIds.includes(e.id))
    : filtered;

  const exportRows = exportSource.map((d, i) => {
    const dept = departments.find((x) => x.id === d.departmentId);
    const sect = sections.find((x) => x.id === d.sectionId);
    return {
      '#': i + 1,
      [isAr ? 'كود الموظف' : 'ID']: d.id,
      [isAr ? 'اسم الموظف' : 'Name']: isAr ? d.nameAr : d.name,
      [isAr ? 'المسمى الوظيفي' : 'Role']: isAr ? d.roleAr : d.role,
      [isAr ? 'الإدارة' : 'Department']: dept?.nameAr || d.departmentId,
      [isAr ? 'القسم' : 'Section']: sect?.nameAr || d.sectionId,
      [isAr ? 'الفرع' : 'Branch']: getAssignedBranch(d, isAr) || (isAr ? 'الفرع الرئيسي' : 'Main Branch'),
      [isAr ? 'المرتب الأساسي' : 'Base Salary']: d.baseSalary,
      [isAr ? 'حوافز ثابتة' : 'Fixed Incentives']: getFixedIncentives(d),
      [isAr ? 'استقطاعات ثابتة' : 'Fixed Deductions']: getFixedDeductions(d),
      [isAr ? 'الراتب الصافي الثابت' : 'Net Fixed Salary']: getNetFixedSalary(d),
      [isAr ? 'تاريخ التعيين' : 'Hire Date']: d.hireDate || '',
      [isAr ? 'حالة الحضور' : 'Clock Status']:
        clockLabel(d.clockStatus, isAr),
    };
  });

  const toggleSelect = (id: string, ev?: React.ChangeEvent | React.MouseEvent) => {
    ev?.stopPropagation?.();
    setSelectedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      if (next.length > 0 && !visibleColumns.select) {
        setVisibleColumns((c) => ({ ...c, select: true }));
      }
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === paginated.length && paginated.length > 0) {
      setSelectedIds([]);
      setVisibleColumns((c) => ({ ...c, select: false }));
    } else {
      setSelectedIds(paginated.map((e) => e.id));
      setVisibleColumns((c) => ({ ...c, select: true }));
    }
  };

  const copyExport = () => {
    const headers = Object.keys(exportRows[0] || {});
    const lines = [
      headers.join('\t'),
      ...exportRows.map((r) => headers.map((h) => (r as any)[h]).join('\t')),
    ];
    navigator.clipboard?.writeText(lines.join('\n')).then(() => {
      toast(isAr ? 'تم نسخ بيانات الموظفين إلى الحافظة' : 'Staff profiles copied to clipboard!');
    });
  };

  const RowMenu = ({ emp, align }: { emp: DirEmployee; align: 'rtl-right' | 'rtl-left' }) => (
    <div
      onClick={(ev) => ev.stopPropagation()}
      className={cn(
        'absolute z-[100] top-full mt-1 bg-white border border-gray-200 rounded-[8px] shadow-xl py-1.5 min-w-[160px] w-max text-xs font-bold text-slate-700',
        align === 'rtl-right' ? 'rtl:right-0 ltr:left-0' : 'rtl:left-0 ltr:right-0',
      )}
    >
      <button
        type="button"
        onClick={() => { setRowMenuId(null); onView(emp); }}
        className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-orange-50/70 hover:text-[#FF6900] cursor-pointer text-left rtl:text-right transition-colors"
      >
        <Eye size={14} className="text-[#FF6900]" />
        <span>{isAr ? 'عرض البيانات' : 'View Profile'}</span>
      </button>
      <button
        type="button"
        onClick={() => { setRowMenuId(null); onEdit(emp); }}
        className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-orange-50/70 hover:text-[#FF6900] cursor-pointer text-left rtl:text-right transition-colors"
      >
        <Pencil size={14} className="text-emerald-600" />
        <span>{isAr ? 'تعديل البيانات' : 'Edit Employee'}</span>
      </button>
      <div className="h-px bg-gray-100 my-1" />
      <button
        type="button"
        onClick={() => { setRowMenuId(null); onDelete(emp.id); }}
        className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-red-50 text-red-600 cursor-pointer text-left rtl:text-right transition-colors"
      >
        <Trash2 size={14} className="text-red-500" />
        <span>{isAr ? 'حذف الموظف' : 'Delete Employee'}</span>
      </button>
    </div>
  );

  const thClass = 'p-2.5 font-bold border-e border-orange-400/50 text-white cursor-pointer hover:bg-[#e65c00] transition-colors select-none group';

  const CardGrid = ({ mobile }: { mobile?: boolean }) => (
    <div className={cn(mobile ? 'sm:hidden p-3 space-y-3 bg-slate-50/50' : 'hidden sm:grid p-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 bg-slate-50/50')}>
      {paginated.map((emp) => {
        const selected = selectedIds.includes(emp.id);
        const dept = departments.find((d) => d.id === emp.departmentId);
        return (
          <div
            key={emp.id}
            onClick={() => toggleSelect(emp.id)}
            className={cn(
              'rounded-[8px] border p-3.5 shadow-xs transition-all relative flex flex-col justify-between cursor-pointer select-none',
              selected
                ? 'border-orange-300 bg-orange-100/70 hover:bg-orange-200/70 ring-1 ring-[#FF6900]'
                : 'border-gray-200 bg-white hover:bg-slate-200/80',
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 flex-1 min-w-0">
                <input
                  type="checkbox"
                  checked={selected}
                  onChange={() => toggleSelect(emp.id)}
                  onClick={(ev) => ev.stopPropagation()}
                  className="w-4 h-4 rounded-[4px] border-gray-300 text-[#FF6900] focus:ring-orange-500 cursor-pointer shrink-0 accent-[#FF6900]"
                />
                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-sm text-slate-800 truncate">{isAr ? emp.nameAr : emp.name}</h4>
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-mono mt-0.5">
                    <span className="truncate font-bold text-[#0a1945]">{emp.email || (isAr ? 'لا يوجد بريد' : 'No email')}</span>
                  </div>
                </div>
              </div>
              <div className="relative shrink-0" onClick={(ev) => ev.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => setRowMenuId(rowMenuId === emp.id ? null : emp.id)}
                  className={cn(
                    'w-[28px] h-[28px] rounded-[5px] flex items-center justify-center transition-all duration-150 cursor-pointer',
                    rowMenuId === emp.id
                      ? 'border border-[#FF6900] text-[#FF6900] bg-orange-50/40 shadow-2xs'
                      : 'border border-transparent hover:border-[#FF6900] text-slate-500 hover:text-[#FF6900] hover:bg-orange-50/20',
                  )}
                  title={isAr ? 'خيارات' : 'Options'}
                >
                  <MoreVerticalIcon />
                </button>
                {rowMenuId === emp.id && <RowMenu emp={emp} align="rtl-left" />}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px] pt-2 border-t border-gray-100">
              <div>
                <span className="text-slate-400 block text-[9px] font-bold">{isAr ? 'المسمى الوظيفي' : 'Role'}</span>
                <span className="font-bold text-slate-700 truncate block">{isAr ? emp.roleAr : emp.role}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[9px] font-bold">{isAr ? 'الإدارة' : 'Department'}</span>
                <span className="font-bold text-slate-700 truncate block">{isAr ? dept?.nameAr : dept?.nameEn}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[9px] font-bold">{isAr ? 'المرتب الأساسي' : 'Salary'}</span>
                <span className="font-bold font-mono text-slate-800">{formatStudioEgp(emp.baseSalary)}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[9px] font-bold">{isAr ? 'حوافز ثابتة' : 'Fixed Incentives'}</span>
                <span className="font-bold font-mono text-emerald-600">{formatStudioEgp(getFixedIncentives(emp))}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[9px] font-bold">{isAr ? 'استقطاعات ثابتة' : 'Fixed Deductions'}</span>
                <span className="font-bold font-mono text-rose-600">{formatStudioEgp(getFixedDeductions(emp))}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[9px] font-bold">{isAr ? 'حالة الحضور' : 'Status'}</span>
                <span className={cn('font-bold text-[10px]', clockClass(emp.clockStatus))}>
                  {clockLabel(emp.clockStatus, isAr)}
                </span>
              </div>
            </div>
          </div>
        );
      })}
      {paginated.length === 0 && (
        <div className="py-12 text-center text-slate-400 font-bold bg-white rounded-[8px] border border-gray-200 col-span-full">
          {isAr ? 'لا يوجد موظفين يطابقون شروط البحث' : 'No staff members match the search criteria'}
        </div>
      )}
    </div>
  );

  return (
    <div>
      {/* Header strip */}
      <div className="bg-white shadow-sm border border-gray-300 rounded-[8px] h-[76px] pt-[9px] pb-[9px] px-[10px] my-0 -mx-[8px] mb-5">
        <div className="flex items-center justify-between h-full gap-4">
          <div className="space-y-0.5 overflow-hidden">
            <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate">
              <Users className="w-5 h-5 text-orange-500 shrink-0" />
              <span className="truncate">{isAr ? 'بيانات الموظفين' : 'Staff Directory'}</span>
            </h2>
            <p className="text-[10px] sm:text-xs text-slate-500 truncate">
              {isAr
                ? 'إدارة ملفات طاقم العمل وتعيين الإدارات والورديات والمرتبات'
                : 'Manage employee profiles, departments, shifts and salaries'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onAdd}
              className="px-3 w-[70px] sm:w-auto sm:min-w-[190px] bg-[#FF6900] hover:bg-[#e65c00] text-white font-extrabold rounded-[5px] shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer text-xs uppercase tracking-wider h-[36px]"
              title={isAr ? 'إضافة موظف جديد' : 'Add Employee'}
            >
              <Plus size={16} />
              <span className="text-[11px] whitespace-nowrap font-black hidden sm:inline-block">
                {isAr ? 'إضافة موظف جديد' : 'Add Employee'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Main card */}
      <div className="bg-white rounded-[8px] shadow-sm border border-gray-300 overflow-hidden -mx-[8px] flex flex-col justify-between">
        {/* Desktop toolbar */}
        <div className="hidden sm:flex h-[50px] px-3 border-b border-gray-200 items-center justify-between gap-3 bg-white shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setColumnSettingsOpen(true)}
              className="w-[32px] h-[32px] flex items-center justify-center text-orange-500 bg-white border border-gray-300 hover:border-orange-400 hover:bg-orange-50 rounded-[5px] shadow-none transition-all cursor-pointer active:scale-95 shrink-0"
              title={isAr ? 'تخصيص الأعمدة' : 'Customize Columns'}
            >
              <Settings size={15} />
            </button>
            <ExportDataButton
              hideText
              lang={lang}
              onToast={toast}
              onCopy={copyExport}
              data={exportRows}
              title={isAr ? 'بيانات الموظفين' : 'Staff directory'}
              onPrint={() => toast(isAr ? 'تم فتح خيارات الطباعة للجدول' : 'Print dialog opened!')}
              className="w-[32px] h-[32px] shrink-0"
              buttonClassName="rounded-[5px] shadow-none bg-white text-orange-500 border border-gray-300 hover:border-orange-400 hover:bg-orange-50 w-[32px] h-[32px] p-0 flex items-center justify-center"
            />
            {selectedIds.length > 0 && (
              <div className="flex items-center gap-1.5 px-2 py-0.5 bg-orange-50 border border-orange-200 rounded-[5px] text-[11px] font-bold text-orange-700 animate-in fade-in duration-200 shrink-0">
                <span>{isAr ? `تم تحديد: ${selectedIds.length}` : `Selected: ${selectedIds.length}`}</span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedIds([]);
                    setVisibleColumns((c) => ({ ...c, select: false }));
                  }}
                  className="text-orange-500 hover:text-red-600 p-0.5 cursor-pointer"
                  title={isAr ? 'إلغاء التحديد' : 'Clear selection'}
                >
                  <X size={12} />
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'table' ? 'cards' : 'table')}
              className="h-[32px] px-2 flex items-center justify-center gap-1 bg-white border border-gray-300 rounded-[5px] hover:border-orange-400 hover:text-orange-500 text-slate-700 shadow-none transition-all cursor-pointer select-none font-bold text-[11px] shrink-0"
              title={isAr ? 'تبديل العرض' : 'Toggle View'}
            >
              {viewMode === 'table' ? (
                <>
                  <LayoutGrid size={14} className="text-[#FF6900]" />
                  <span>{isAr ? 'بطاقات' : 'Cards'}</span>
                </>
              ) : (
                <>
                  <List size={14} className="text-[#FF6900]" />
                  <span>{isAr ? 'جدول' : 'Table'}</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center gap-2 flex-1 max-w-md justify-end">
            {viewMode === 'table' && (
              <button
                type="button"
                onClick={() => setColumnFiltersOpen((v) => !v)}
                className={cn(
                  'w-[32px] h-[32px] flex items-center justify-center rounded-[5px] border transition-all cursor-pointer select-none shrink-0 shadow-none',
                  columnFiltersOpen
                    ? 'bg-[#0a1945] text-white border-[#0a1945]'
                    : 'bg-white text-orange-500 border-gray-300 hover:border-orange-400 hover:bg-orange-50',
                )}
                title={isAr ? 'تصفية (بحث متقدم برؤوس الأعمدة)' : 'Filter by Column Headers'}
              >
                <Filter size={15} />
              </button>
            )}
            <div className="relative flex-1 max-w-[280px]">
              <Search size={14} className="absolute left-3 rtl:right-3 rtl:left-auto top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="text"
                placeholder={isAr ? 'البحث بالاسم، الكود، البريد...' : 'Search by name, ID...'}
                value={searchQuery}
                onChange={(ev) => { setSearchQuery(ev.target.value); setCurrentPage(1); }}
                className="w-full h-[32px] text-xs pl-8 pr-8 rtl:pr-8 rtl:pl-8 bg-white border border-gray-300 rounded-[5px] outline-none focus:border-[#FF6900] transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 rtl:left-2 rtl:right-auto top-1/2 -translate-y-1/2 text-slate-400 hover:text-orange-500"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Mobile toolbar */}
        <div className="sm:hidden flex flex-col gap-2 p-2.5 bg-white border-b border-gray-200">
          <div className="flex items-center gap-2 w-full">
            <ExportDataButton
              hideText
              lang={lang}
              onToast={toast}
              onCopy={copyExport}
              data={exportRows}
              title={isAr ? 'بيانات الموظفين' : 'Staff directory'}
              className="w-[32px] h-[32px] shrink-0"
              buttonClassName="w-[32px] h-[32px] rounded-[5px] shadow-none bg-white text-orange-500 border border-gray-300 hover:border-orange-400 hover:bg-orange-50 flex items-center justify-center p-0"
            />
            <div className="relative flex-1 min-w-0">
              <Search size={14} className="absolute left-2.5 rtl:right-2.5 rtl:left-auto top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="text"
                placeholder={isAr ? 'بحث في الموظفين...' : 'Search staff...'}
                value={searchQuery}
                onChange={(ev) => { setSearchQuery(ev.target.value); setCurrentPage(1); }}
                className="w-full h-[32px] text-xs pl-8 pr-8 rtl:pr-8 rtl:pl-8 bg-white border border-gray-300 rounded-[5px] outline-none focus:border-[#FF6900]"
              />
            </div>
            <button
              type="button"
              onClick={() => setColumnSettingsOpen(true)}
              className="w-[32px] h-[32px] flex items-center justify-center text-orange-500 bg-white border border-gray-300 rounded-[5px]"
            >
              <Settings size={15} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'table' ? 'cards' : 'table')}
              className="h-[32px] px-2 flex items-center gap-1 bg-white border border-gray-300 rounded-[5px] text-[11px] font-bold"
            >
              {viewMode === 'table' ? <LayoutGrid size={14} className="text-[#FF6900]" /> : <List size={14} className="text-[#FF6900]" />}
              <span>{viewMode === 'table' ? (isAr ? 'بطاقات' : 'Cards') : (isAr ? 'جدول' : 'Table')}</span>
            </button>
          </div>
        </div>

        {/* Table / Cards */}
        {viewMode === 'table' ? (
          <div className="hidden sm:block overflow-x-auto min-h-[350px]">
            <table className="w-full text-left rtl:text-right text-xs table-auto border-collapse">
              <thead className="bg-[#FF6900] text-white select-none">
                <tr className="h-[40px]">
                  <th className="w-[36px] min-w-[36px] max-w-[36px] text-center p-1 border-e border-orange-400/50">
                    <button
                      type="button"
                      onClick={toggleSelectAll}
                      className="w-[22px] h-[22px] mx-auto rounded-[4px] bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                      title={selectedIds.length === paginated.length && paginated.length > 0 ? (isAr ? 'إلغاء تحديد الكل' : 'Deselect all') : (isAr ? 'تحديد الكل' : 'Select all')}
                    >
                      {selectedIds.length === paginated.length && paginated.length > 0
                        ? <Check size={11} className="text-white stroke-[3.5]" />
                        : <Minus size={11} className="text-white stroke-[3.5]" />}
                    </button>
                  </th>
                  {visibleColumns.select && (
                    <th className="w-[28px] min-w-[28px] max-w-[28px] border-e border-orange-400/50" />
                  )}
                  {visibleColumns.id && (
                    <th onClick={() => toggleSort('id')} className={thClass}>
                      <div className="flex items-center justify-center gap-1.5">
                        <span>{isAr ? 'كود الموظف' : 'Staff ID'}</span>
                        <SortIcon col="id" />
                      </div>
                    </th>
                  )}
                  {visibleColumns.name && (
                    <th onClick={() => toggleSort('name')} className={thClass}>
                      <div className="flex items-center justify-between gap-1.5">
                        <span>{isAr ? 'اسم الموظف' : 'Staff Name'}</span>
                        <SortIcon col="name" />
                      </div>
                    </th>
                  )}
                  {visibleColumns.role && (
                    <th onClick={() => toggleSort('role')} className={thClass}>
                      <div className="flex items-center justify-between gap-1.5">
                        <span>{isAr ? 'المسمى الوظيفي' : 'Role Title'}</span>
                        <SortIcon col="role" />
                      </div>
                    </th>
                  )}
                  {visibleColumns.department && (
                    <th onClick={() => toggleSort('department')} className={thClass}>
                      <div className="flex items-center justify-between gap-1.5">
                        <span>{isAr ? 'الإدارة' : 'Department'}</span>
                        <SortIcon col="department" />
                      </div>
                    </th>
                  )}
                  {visibleColumns.section && (
                    <th onClick={() => toggleSort('section')} className={thClass}>
                      <div className="flex items-center justify-between gap-1.5">
                        <span>{isAr ? 'القسم' : 'Section'}</span>
                        <SortIcon col="section" />
                      </div>
                    </th>
                  )}
                  {visibleColumns.branch && (
                    <th onClick={() => toggleSort('branch')} className={cn(thClass, 'text-center')}>
                      <div className="flex items-center justify-center gap-1.5">
                        <span>{isAr ? 'الفرع التابع له' : 'Assigned Branch'}</span>
                        <SortIcon col="branch" />
                      </div>
                    </th>
                  )}
                  {visibleColumns.salary && (
                    <th onClick={() => toggleSort('salary')} className={cn(thClass, 'text-center')}>
                      <div className="flex items-center justify-center gap-1.5">
                        <span>{isAr ? 'المرتب الأساسي' : 'Base Salary'}</span>
                        <SortIcon col="salary" />
                      </div>
                    </th>
                  )}
                  {visibleColumns.fixedIncentives && (
                    <th onClick={() => toggleSort('fixedIncentives')} className={cn(thClass, 'text-center')}>
                      <div className="flex items-center justify-center gap-1.5">
                        <span>{isAr ? 'حوافز ثابتة' : 'Fixed Incentives'}</span>
                        <SortIcon col="fixedIncentives" />
                      </div>
                    </th>
                  )}
                  {visibleColumns.fixedDeductions && (
                    <th onClick={() => toggleSort('fixedDeductions')} className={cn(thClass, 'text-center')}>
                      <div className="flex items-center justify-center gap-1.5">
                        <span>{isAr ? 'استقطاعات ثابتة' : 'Fixed Deductions'}</span>
                        <SortIcon col="fixedDeductions" />
                      </div>
                    </th>
                  )}
                  {visibleColumns.netFixedSalary && (
                    <th onClick={() => toggleSort('netFixedSalary')} className={cn(thClass, 'text-center')}>
                      <div className="flex items-center justify-center gap-1.5">
                        <span>{isAr ? 'الراتب الصافي الثابت' : 'Net Fixed Salary'}</span>
                        <SortIcon col="netFixedSalary" />
                      </div>
                    </th>
                  )}
                  {visibleColumns.hireDate && (
                    <th onClick={() => toggleSort('hireDate')} className={cn(thClass, 'text-center')}>
                      <div className="flex items-center justify-center gap-1.5">
                        <span>{isAr ? 'تاريخ التعيين' : 'Hire Date'}</span>
                        <SortIcon col="hireDate" />
                      </div>
                    </th>
                  )}
                  {visibleColumns.status && (
                    <th onClick={() => toggleSort('status')} className="p-2.5 font-bold text-center text-white cursor-pointer hover:bg-[#e65c00] transition-colors select-none group">
                      <div className="flex items-center justify-center gap-1.5">
                        <span>{isAr ? 'حالة الحضور' : 'Attendance'}</span>
                        <SortIcon col="status" />
                      </div>
                    </th>
                  )}
                </tr>
                {columnFiltersOpen && (
                  <tr className="bg-white border-b border-gray-200 text-slate-700 animate-in fade-in slide-in-from-top-1 duration-150">
                    <td className="w-[36px] text-center p-0.5 border-e border-gray-200">
                      <button
                        type="button"
                        onClick={clearColumnFilters}
                        className="text-red-500 hover:text-red-700 transition cursor-pointer p-1 rounded hover:bg-red-50 mx-auto block"
                        title={isAr ? 'تصفير فلاتر البحث' : 'Clear search filters'}
                      >
                        <X size={15} className="text-red-500 stroke-[2.5]" />
                      </button>
                    </td>
                    {visibleColumns.select && <td className="w-[28px] p-1 border-e border-gray-200" />}
                    {visibleColumns.id && (
                      <td className="p-1 border-e border-gray-200">
                        <input value={fId} onChange={(ev) => { setFId(ev.target.value); setCurrentPage(1); }} className="w-full h-7 text-[10px] px-2 border border-gray-300 rounded-[5px] outline-none focus:border-[#FF6900]" placeholder="..." />
                      </td>
                    )}
                    {visibleColumns.name && (
                      <td className="p-1 border-e border-gray-200">
                        <input value={fName} onChange={(ev) => { setFName(ev.target.value); setCurrentPage(1); }} className="w-full h-7 text-[10px] px-2 border border-gray-300 rounded-[5px] outline-none focus:border-[#FF6900]" placeholder="..." />
                      </td>
                    )}
                    {visibleColumns.role && (
                      <td className="p-1 border-e border-gray-200">
                        <input value={fRole} onChange={(ev) => { setFRole(ev.target.value); setCurrentPage(1); }} className="w-full h-7 text-[10px] px-2 border border-gray-300 rounded-[5px] outline-none focus:border-[#FF6900]" placeholder="..." />
                      </td>
                    )}
                    {visibleColumns.department && (
                      <td className="p-1 border-e border-gray-200">
                        <input value={fDept} onChange={(ev) => { setFDept(ev.target.value); setCurrentPage(1); }} className="w-full h-7 text-[10px] px-2 border border-gray-300 rounded-[5px] outline-none focus:border-[#FF6900]" placeholder="..." />
                      </td>
                    )}
                    {visibleColumns.section && (
                      <td className="p-1 border-e border-gray-200">
                        <input value={fSect} onChange={(ev) => { setFSect(ev.target.value); setCurrentPage(1); }} className="w-full h-7 text-[10px] px-2 border border-gray-300 rounded-[5px] outline-none focus:border-[#FF6900]" placeholder="..." />
                      </td>
                    )}
                    {visibleColumns.branch && (
                      <td className="p-1 border-e border-gray-200">
                        <input value={fBranch} onChange={(ev) => { setFBranch(ev.target.value); setCurrentPage(1); }} className="w-full h-7 text-[10px] px-2 border border-gray-300 rounded-[5px] outline-none focus:border-[#FF6900] text-center" placeholder="..." />
                      </td>
                    )}
                    {visibleColumns.salary && (
                      <td className="p-1 border-e border-gray-200">
                        <input value={fSalary} onChange={(ev) => { setFSalary(ev.target.value); setCurrentPage(1); }} className="w-full h-7 text-[10px] px-2 border border-gray-300 rounded-[5px] outline-none focus:border-[#FF6900] text-center" placeholder="..." />
                      </td>
                    )}
                    {visibleColumns.fixedIncentives && (
                      <td className="p-1 border-e border-gray-200">
                        <input value={fInc} onChange={(ev) => { setFInc(ev.target.value); setCurrentPage(1); }} className="w-full h-7 text-[10px] px-2 border border-gray-300 rounded-[5px] outline-none focus:border-[#FF6900] text-center" placeholder="..." />
                      </td>
                    )}
                    {visibleColumns.fixedDeductions && (
                      <td className="p-1 border-e border-gray-200">
                        <input value={fDed} onChange={(ev) => { setFDed(ev.target.value); setCurrentPage(1); }} className="w-full h-7 text-[10px] px-2 border border-gray-300 rounded-[5px] outline-none focus:border-[#FF6900] text-center" placeholder="..." />
                      </td>
                    )}
                    {visibleColumns.netFixedSalary && (
                      <td className="p-1 border-e border-gray-200">
                        <input value={fNet} onChange={(ev) => { setFNet(ev.target.value); setCurrentPage(1); }} className="w-full h-7 text-[10px] px-2 border border-gray-300 rounded-[5px] outline-none focus:border-[#FF6900] text-center" placeholder="..." />
                      </td>
                    )}
                    {visibleColumns.hireDate && (
                      <td className="p-1 border-e border-gray-200">
                        <input value={fHire} onChange={(ev) => { setFHire(ev.target.value); setCurrentPage(1); }} className="w-full h-7 text-[10px] px-2 border border-gray-300 rounded-[5px] outline-none focus:border-[#FF6900] text-center" placeholder="..." />
                      </td>
                    )}
                    {visibleColumns.status && (
                      <td className="p-1">
                        <select
                          value={fStatus}
                          onChange={(ev) => { setFStatus(ev.target.value); setCurrentPage(1); }}
                          className="w-full h-7 text-[10px] px-1 border border-gray-300 rounded-[5px] outline-none focus:border-[#FF6900] bg-white"
                        >
                          <option value="">{isAr ? 'الكل' : 'All'}</option>
                          <option value="Checked-In">{isAr ? 'حاضر' : 'Clocked In'}</option>
                          <option value="Checked-Out">{isAr ? 'منصرف' : 'Clocked Out'}</option>
                          <option value="Absent">{isAr ? 'غائب' : 'Absent'}</option>
                        </select>
                      </td>
                    )}
                  </tr>
                )}
              </thead>
              <tbody className="divide-y divide-gray-100 text-slate-700">
                {paginated.map((emp) => {
                  const selected = selectedIds.includes(emp.id);
                  const dept = departments.find((d) => d.id === emp.departmentId);
                  const sect = sections.find((s) => s.id === emp.sectionId);
                  return (
                    <tr
                      key={emp.id}
                      onClick={() => toggleSelect(emp.id)}
                      className={cn(
                        'h-[40px] border-b transition-colors cursor-pointer select-none',
                        selected
                          ? 'bg-orange-100/70 hover:bg-orange-200/70 border-orange-200 font-medium'
                          : 'bg-white hover:bg-slate-200/80 border-gray-200',
                      )}
                    >
                      <td className="w-[36px] min-w-[36px] max-w-[36px] text-center p-0.5 border-e border-gray-200" onClick={(ev) => ev.stopPropagation()}>
                        <div className="relative inline-block text-center">
                          <button
                            type="button"
                            onClick={() => setRowMenuId(rowMenuId === emp.id ? null : emp.id)}
                            className={cn(
                              'w-[28px] h-[28px] rounded-[4px] flex items-center justify-center transition-all duration-150 cursor-pointer mx-auto',
                              rowMenuId === emp.id
                                ? 'border border-[#FF6900] text-[#FF6900] bg-orange-50/40 shadow-2xs'
                                : 'border border-transparent hover:border-[#FF6900] text-slate-500 hover:text-[#FF6900] hover:bg-orange-50/20',
                            )}
                            title={isAr ? 'خيارات' : 'Options'}
                          >
                            <MoreVerticalIcon />
                          </button>
                          {rowMenuId === emp.id && <RowMenu emp={emp} align="rtl-right" />}
                        </div>
                      </td>
                      {visibleColumns.select && (
                        <td className="w-[28px] text-center p-1 border-e border-gray-200" onClick={(ev) => ev.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() => toggleSelect(emp.id)}
                            className="w-4 h-4 accent-[#FF6900] cursor-pointer rounded"
                          />
                        </td>
                      )}
                      {visibleColumns.id && (
                        <td className="h-[40px] px-3 py-0 align-middle border-e border-gray-200 font-mono font-bold text-slate-600 text-center text-xs whitespace-nowrap">{emp.id}</td>
                      )}
                      {visibleColumns.name && (
                        <td className="h-[40px] px-3 py-0 align-middle border-e border-gray-200 font-bold text-slate-800 text-xs whitespace-nowrap">
                          {isAr ? emp.nameAr : emp.name}
                        </td>
                      )}
                      {visibleColumns.role && (
                        <td className="h-[40px] px-3 py-0 align-middle border-e border-gray-200 font-bold text-slate-700 text-xs whitespace-nowrap">
                          {isAr ? emp.roleAr : emp.role}
                        </td>
                      )}
                      {visibleColumns.department && (
                        <td className="h-[40px] px-3 py-0 align-middle border-e border-gray-200 font-bold text-slate-700 text-xs whitespace-nowrap">
                          {isAr ? (dept?.nameAr || 'غير محدد') : (dept?.nameEn || 'Unassigned')}
                        </td>
                      )}
                      {visibleColumns.section && (
                        <td className="h-[40px] px-3 py-0 align-middle border-e border-gray-200 font-bold text-slate-700 text-xs whitespace-nowrap">
                          {isAr ? (sect?.nameAr || 'غير محدد') : (sect?.nameEn || 'Unassigned')}
                        </td>
                      )}
                      {visibleColumns.branch && (
                        <td className="h-[40px] px-3 py-0 align-middle text-center font-bold text-slate-700 text-xs whitespace-nowrap border-e border-gray-200">
                          {getAssignedBranch(emp, isAr) || (isAr ? 'الفرع الرئيسي' : 'Main Branch')}
                        </td>
                      )}
                      {visibleColumns.salary && (
                        <td className="h-[40px] px-3 py-0 align-middle text-center font-mono font-bold text-slate-800 text-xs whitespace-nowrap border-e border-gray-200">
                          {formatStudioEgp(emp.baseSalary)}
                        </td>
                      )}
                      {visibleColumns.fixedIncentives && (
                        <td className="h-[40px] px-3 py-0 align-middle text-center font-mono font-bold text-emerald-600 text-xs whitespace-nowrap border-e border-gray-200">
                          {formatStudioEgp(getFixedIncentives(emp))}
                        </td>
                      )}
                      {visibleColumns.fixedDeductions && (
                        <td className="h-[40px] px-3 py-0 align-middle text-center font-mono font-bold text-rose-600 text-xs whitespace-nowrap border-e border-gray-200">
                          {formatStudioEgp(getFixedDeductions(emp))}
                        </td>
                      )}
                      {visibleColumns.netFixedSalary && (
                        <td className="h-[40px] px-3 py-0 align-middle text-center font-mono font-bold text-slate-900 text-xs whitespace-nowrap border-e border-gray-200 bg-orange-50/20">
                          {formatStudioEgp(getNetFixedSalary(emp))}
                        </td>
                      )}
                      {visibleColumns.hireDate && (
                        <td className="h-[40px] px-3 py-0 align-middle text-center font-mono text-slate-600 font-bold text-xs whitespace-nowrap border-e border-gray-200">
                          {emp.hireDate || '—'}
                        </td>
                      )}
                      {visibleColumns.status && (
                        <td className="h-[40px] px-3 py-0 align-middle text-center font-bold text-xs whitespace-nowrap">
                          <span className={clockClass(emp.clockStatus)}>
                            {clockLabel(emp.clockStatus, isAr)}
                          </span>
                        </td>
                      )}
                    </tr>
                  );
                })}
                {paginated.length === 0 && (
                  <tr>
                    <td colSpan={14} className="py-12 text-center text-slate-400 font-bold">
                      {isAr ? 'لا يوجد موظفين يطابقون شروط البحث' : 'No staff members match the search criteria'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <CardGrid />
        )}

        {/* Mobile always shows cards-style list when table mode on small screens */}
        {viewMode === 'table' && <CardGrid mobile />}

        {/* Pagination footer */}
        <div className="h-[50px] px-3 border-t border-gray-200 flex items-center justify-between text-xs text-slate-600 bg-white shrink-0">
          <div className="flex items-center gap-1.5 font-bold">
            <span>{isAr ? 'عرض' : 'Showing'}</span>
            <span className="font-mono text-[#0a1945] font-extrabold">{paginated.length}</span>
            <span>{isAr ? 'من أصل' : 'of'}</span>
            <span className="font-mono text-orange-600 font-extrabold">{filtered.length}</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={page === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-1 border border-gray-300 hover:border-orange-400 disabled:opacity-40 disabled:pointer-events-none rounded-[5px] bg-white text-slate-700 transition cursor-pointer h-7 w-7 flex items-center justify-center"
            >
              {isAr ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
            </button>
            {Array.from({ length: Math.min(totalPages, 3) }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setCurrentPage(p)}
                className={cn(
                  'w-7 h-7 rounded-[5px] font-extrabold transition cursor-pointer text-xs flex items-center justify-center border font-mono',
                  p === page
                    ? 'bg-[#0a1945] text-white border-[#0a1945]'
                    : 'bg-white text-slate-700 border-gray-300 hover:border-orange-400 hover:text-orange-500',
                )}
              >
                {p}
              </button>
            ))}
            <button
              type="button"
              disabled={page === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-1 border border-gray-300 hover:border-orange-400 disabled:opacity-40 disabled:pointer-events-none rounded-[5px] bg-white text-slate-700 transition cursor-pointer h-7 w-7 flex items-center justify-center"
            >
              {isAr ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
            </button>
          </div>
          <div className="flex items-center gap-2 font-bold">
            <span>{isAr ? 'عرض' : 'Rows'}</span>
            <select
              value={pageSize}
              onChange={(ev) => { setPageSize(Number(ev.target.value)); setCurrentPage(1); }}
              className="bg-white border border-gray-300 text-slate-700 rounded-[5px] text-xs font-bold outline-none focus:border-[#FF6900] cursor-pointer w-[40px] h-[28px] text-center px-0 appearance-none shadow-none"
              style={{ WebkitAppearance: 'none', MozAppearance: 'none', appearance: 'none', backgroundImage: 'none' }}
            >
              {[5, 10, 15, 20, 50, 100].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
              <option value={99999}>{isAr ? 'الكل' : 'All'}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Column customizer modal (Studio er) */}
      {e.jsx(er, {
        isOpen: columnSettingsOpen,
        onClose: () => setColumnSettingsOpen(false),
        customColumnLabels: COL_LABELS,
        visibleColumns,
        onApply: (next: Record<string, boolean>) => {
          setVisibleColumns({ ...DEFAULT_COLS, ...next, select: selectedIds.length > 0 ? true : !!next.select });
          setColumnSettingsOpen(false);
        },
        lang,
        title: isAr ? 'تخصيص الأعمدة' : 'Customize Columns',
        subtitle: isAr ? 'قائمة الموظفين' : 'Employees List',
      })}

      {/* silence unused exportRows reference for lint when only copy uses it */}
      <span className="hidden" aria-hidden>{exportRows.length}</span>
    </div>
  );
}

function MoreVerticalIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden className="transition-colors">
      <circle cx="12" cy="5" r="1.6" />
      <circle cx="12" cy="12" r="1.6" />
      <circle cx="12" cy="19" r="1.6" />
    </svg>
  );
}

export default StaffDirectoryPanel;
