import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  DisbursalsTab } from '../../vouchers-v13/components/DisbursalsTab';
import { 
  Users,
  Landmark,
  ClipboardList,
  Clock,
  ShieldAlert,
  BadgePercent,
  Calendar,
  Wallet,
  FileSpreadsheet,
  Plus,
  Check,
  Trash2,
  Edit2,
  Upload,
  DollarSign,
  HelpCircle,
  ChevronRight,
  Calculator,
  CalendarDays,
  RefreshCw,
  Star,
  AlertCircle,
  Briefcase,
  Layers,
  UserPlus,
  FileText,
  FileBarChart2,
  ArrowUpRight,
  X,
  Receipt,
  Eye,
  Settings,
  GripVertical,
  Printer,
  Copy,
  Download,
  MessageCircle,
  Filter,
  Search,
  ChevronLeft,
  Gift,
  Building2,
  ChevronDown,
  ChevronUp,
  LayoutGrid,
  List,
  ArrowLeft,
  ArrowRight,
  Maximize2,
  Minimize2,
  Lock,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { confirmDelete } from '@/components/ui/confirm-dialog';
import { ApprovedPayrolls } from './payroll/ApprovedPayrolls';
import { ExportDataButton } from './ui/ExportDataButton';
import { StaffLeavesPanel } from './leaves/StaffLeavesPanel';
import { StaffDirectoryPanel } from './directory/StaffDirectoryPanel';
import { EmployeeRegistrationModal } from './directory/EmployeeRegistrationModal';
import { EmployeeDetailsModal } from './directory/EmployeeDetailsModal';
import { SearchableSelect } from './ui/SearchableSelect';
import { StaffReportsTab } from './StaffReportsTab';
import {
  loadOrgStructure,
  removeDepartment,
  removeEmployeeGroup,
  removeJobTitle,
  removeSection,
  saveDepartment,
  saveEmployeeGroup,
  saveJobTitle,
  saveSection,
  peekOrgCache,
} from '../lib/orgApiBridge';
import { loadStaffFromApi, mergeAssignedAllowances, peekStaffCache, removeStaffFromApi, saveStaffToApi, sortStaffOldestFirst } from '../lib/staffApiBridge';
import { loadShiftsFromApi, peekShiftsCache, removeShiftFromApi, saveShiftToApi } from '../lib/shiftsApiBridge';
import {
  allowanceItemsApi,
  allowancesApi,
  attendancePermitTypesApi,
  bonusesApi,
  deductionItemsApi,
  deductionsApi,
  identityDocumentTypesApi,
  leaveTypesApi,
  type CatalogRow,
} from '@/lib/api/hr-payroll';
import {
  attendanceStatusForStaff,
  importStudioAttendanceFile,
  loadStudioAttendance,
  localToday,
  persistStudioAttendance,
  removeStudioAttendance,
  type StudioAttendanceLog,
} from '../lib/attendanceLeavesBridge';
import {
  isPersistedUuid,
  loadStudioBonuses,
  loadStudioDeductions,
  monthFilterToApi,
  persistStudioBonus,
  persistStudioDeduction,
  type StudioBonusRecord,
  type StudioDeductionRecord,
} from '../lib/bonusDeductionBridge';
import { resolveDisplayUserName, useOptionalAuth } from '@/lib/auth/AuthContext';

type FinancialSettingItem = {
  id: string;
  type: 'Allowance' | 'Deduction';
  nameEn: string;
  nameAr: string;
  amount: number;
};

function catalogToFinancial(row: CatalogRow, type: 'Allowance' | 'Deduction'): FinancialSettingItem {
  const amount = Number(row.default_amount ?? 0) || 0;
  return {
    id: row.id,
    type,
    nameEn: row.name,
    nameAr: row.name,
    amount,
  };
}

function catalogToLeaveType(row: CatalogRow): {
  id: string;
  nameAr: string;
  nameEn: string;
  payType: 'full' | 'unpaid' | 'custom';
  customPayRate: number;
  code: string;
} {
  return {
    id: row.id,
    nameAr: row.name,
    nameEn: row.name,
    payType: 'full',
    customPayRate: 100,
    code: row.code || '',
  };
}

const ATTENDANCE_BRANCHES = [
  { id: 'b1', nameAr: 'الفرع الرئيسي', nameEn: 'Main Headquarters Branch' },
  { id: 'b2', nameAr: 'فرع الإسكندرية', nameEn: 'Alexandria Branch' },
  { id: 'b3', nameAr: 'فرع الجيزة', nameEn: 'Giza Branch' },
  { id: 'b4', nameAr: 'فرع المنصورة', nameEn: 'Mansoura Branch' },
  { id: 'mamar', nameAr: 'فرع الممر', nameEn: 'Al-Mamar Branch' },
  { id: 'theater', nameAr: 'فرع المسرح الروماني', nameEn: 'Roman Theater Branch' },
  { id: 'zaghloul', nameAr: 'فرع سعد زغلول', nameEn: 'Saad Zaghloul Branch' },
];

function parseAttendanceTimeToMinutes(raw: string | undefined): number | null {
  if (!raw || raw === '--') return null;
  const s = String(raw).trim();
  const ampm = s.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)$/i);
  if (ampm) {
    let h = parseInt(ampm[1], 10);
    const min = parseInt(ampm[2], 10);
    const ap = ampm[3].toUpperCase();
    if (ap === 'PM' && h !== 12) h += 12;
    if (ap === 'AM' && h === 12) h = 0;
    return h * 60 + min;
  }
  const h24 = s.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!h24) return null;
  const h = parseInt(h24[1], 10);
  const min = parseInt(h24[2], 10);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

function formatAttendanceTotalTime(log: {
  timeIn1?: string; timeOut1?: string;
  timeIn2?: string; timeOut2?: string;
  timeIn3?: string; timeOut3?: string;
  totalTimeLabel?: string;
}, isAr: boolean): string {
  // Always recompute from in/out periods — only after clock-out exists.
  const pairs: Array<[string | undefined, string | undefined]> = [
    [log.timeIn1, log.timeOut1],
    [log.timeIn2, log.timeOut2],
    [log.timeIn3, log.timeOut3],
  ];
  let total = 0;
  let completedPeriods = 0;
  for (const [tin, tout] of pairs) {
    const a = parseAttendanceTimeToMinutes(tin);
    const b = parseAttendanceTimeToMinutes(tout);
    if (a == null || b == null) continue;
    let diff = b - a;
    if (diff < 0) diff += 24 * 60;
    total += diff;
    completedPeriods += 1;
  }
  if (completedPeriods === 0) return '—';
  const hours = Math.floor(total / 60);
  const mins = total % 60;
  if (isAr) {
    if (hours > 0 && mins > 0) return `${hours} س ${mins} د`;
    if (hours > 0) return `${hours} س`;
    return `${mins} د`;
  }
  if (hours > 0 && mins > 0) return `${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h`;
  return `${mins}m`;
}

function staffDisplayCode(emp: { code?: string; id?: string } | undefined | null): string {
  const code = (emp?.code || '').trim();
  return code || '—';
}

function staffLabelWithCode(
  emp: { code?: string; name?: string; nameAr?: string } | undefined | null,
  isAr: boolean,
): string {
  if (!emp) return isAr ? 'موظف' : 'Staff';
  const name = isAr ? (emp.nameAr || emp.name || '') : (emp.name || emp.nameAr || '');
  const code = (emp.code || '').trim();
  return code ? `${name} (${code})` : name;
}

function resolveAttendanceBranchLabel(branchId: string | undefined, isAr: boolean): string {
  const found = ATTENDANCE_BRANCHES.find(b => b.id === branchId);
  if (found) return isAr ? found.nameAr : found.nameEn;
  return isAr ? 'الفرع الرئيسي' : 'Main Headquarters Branch';
}

interface EmployeeAllowance {
  id: string;
  nameAr: string;
  nameEn: string;
  amount: number;
}

interface EmployeeExt {
  id: string;
  code?: string;
  name: string;
  nameEn?: string;
  nameAr: string;
  role: string;
  roleAr: string;
  email: string;
  phone?: string;
  departmentId: string;
  sectionId: string;
  groupId: string;
  baseSalary: number;
  allowanceValue: number;
  bonusValue: number;
  deductValue: number;
  clockStatus: 'Checked-In' | 'Checked-Out' | 'Absent';
  status?: string;
  branchId?: string;
  shiftId?: string;
  allowances?: EmployeeAllowance[];

  // Rich professional folder details matching the uploaded screenshots:
  hireDate?: string;             // تاريخ التعيين
  managerEn?: string;            // المدير المباشر En
  managerAr?: string;            // المدير المباشر Ar
  grade?: string;                // درجة الموظف
  costCenterEn?: string;         // مركز التكلفة En
  costCenterAr?: string;         // مركز التكلفة Ar
  workType?: string;             // نوع الدوام (e.g., Full-Time, Part-Time, Remote)
  
  // Bank Details (بيانات البنك)
  bankNameEn?: string;
  bankNameAr?: string;
  bankHolderEn?: string;
  bankHolderAr?: string;
  bankAccountNum?: string;
  bankIban?: string;
  bankSwift?: string;
  bankBranchEn?: string;
  bankBranchAr?: string;

  // Commission Info (بيانات العمولات)
  commType?: string; // Percentage, Fixed, None
  commRate?: number;
  commAmount?: number;
  commMinSales?: number;
  commStartDate?: string;
  commEndDate?: string;

  // Insurance Info (بيانات التأمينات)
  insNumber?: string;
  insSubDate?: string;
  insWage?: number;
  insRateEmp?: number;
  insRateComp?: number;

  // System Usage Info (استخدام النظام)
  isSystemUser?: boolean;
  username?: string;
  password?: string;
  permissionGroup?: string;
  hasSubSafe?: boolean;
  customPermissions?: Record<string, { view: boolean; add: boolean; edit: boolean; export: boolean; delete: boolean }>;

  // Studio add-employee extras
  hiringSalary?: number;
  fixedAllowances?: EmployeeAllowance[];
  fixedDeductions?: EmployeeAllowance[];
  assignedBranches?: string[];
  address?: string;
  idType?: string;
  idNumber?: string;
  notes?: string;
  documents?: Array<{ id: string; name: string; url: string; date?: string; size?: string }>;
  insTotalDue?: number;
  insEmpAmount?: number;
  insCompAmount?: number;
}

interface ShiftOtSettings {
  mode: 'monthly_hours' | 'custom';
  lateValue: number;
  otValue: number;
  lateAfterMinutes: number;
  otAfterMinutes: number;
}

interface ShiftPreset {
  id: string;
  nameEn: string;
  nameAr: string;
  periodsCount: number; // 1, 2, or 3
  daysLocked: Record<string, boolean>; // e.g., { sun: false, mon: false, ... }
  hours: Record<string, { p1In: string, p1Out: string, p2In: string, p2Out: string, p3In: string, p3Out: string }>;
  otSettings?: ShiftOtSettings;
}

const DEFAULT_SHIFT_OT: ShiftOtSettings = {
  mode: 'monthly_hours',
  lateValue: 1,
  otValue: 1.5,
  lateAfterMinutes: 15,
  otAfterMinutes: 30,
};

interface Department {
  id: string;
  nameEn: string;
  nameAr: string;
  managerEn: string;
  managerAr: string;
}

interface Section {
  id: string;
  deptId: string;
  nameEn: string;
  nameAr: string;
}

interface JobTitle {
  id: string;
  titleEn: string;
  titleAr: string;
  grade: string;
}

interface EmployeeGroup {
  id: string;
  nameEn: string;
  nameAr: string;
  color: string;
}

export const EmployeesTab: React.FC<{ 
  lang: 'en' | 'ar';
  activeSubTab?: string;
  setActiveSubTab?: (id: string) => void;
}> = ({ lang, activeSubTab, setActiveSubTab }) => {
  const auth = useOptionalAuth();
  const sessionUserName = resolveDisplayUserName({
    isAr: lang === 'ar',
    fullName: auth?.user?.full_name,
    username: auth?.user?.username,
  });
  // Navigation groupings
  const hrMenus = [
    { id: 'org', labelEn: 'Organizational Structure', labelAr: 'الهيكل الوظيفي', icon: Layers, descEn: 'Depts, Sections, Titles & Groups', descAr: 'الإدارات، الأقسام، المسميات والمجموعات' },
    { id: 'shifts', labelEn: 'Shifts & Timings', labelAr: 'إدارة الورديات', icon: Clock, descEn: 'Multi-period Weekly Rosters & Days Off', descAr: 'تصميم فترات الدوام وتخصيص الإجازات الأسبوعية' },
    { id: 'directory', labelEn: 'Staff Profiles Directory', labelAr: 'بيانات الموظفين', icon: UserPlus, descEn: 'Active Employee Registry & Salaries', descAr: 'ملفات طاقم العمل وتفاصيل الرواتب الأساسية' },
    { id: 'attendance', labelEn: 'Attendance & Biometrics', labelAr: 'الحضور والبصمه', icon: ClipboardList, descEn: 'Biometric imports & Manual logs', descAr: 'تسجيل الحضور يدوي أو رفع ملفات جهاز البصمة' },
    { id: 'leaves', labelEn: 'Staff Leaves & Permissions', labelAr: 'تسجيل اجازات الموظفين', icon: CalendarDays, descEn: 'Register leaves, early departure & late arrival permits', descAr: 'اداره وتسجيل اجازات واذونات الانصراف او الحضور المتأخر للموظفين' },
    { id: 'bonus', labelEn: 'Rewards Registration', labelAr: 'تسجيل مكافأت', icon: Gift, descEn: 'Register employee bonuses and rewards', descAr: 'تسجيل وإثبات حوافز ومكافآت الموظفين' },
    { id: 'deduct', labelEn: 'Deductions Registration', labelAr: 'تسجيل خصومات', icon: AlertCircle, descEn: 'Register employee administrative deductions', descAr: 'تسجيل وإثبات خصومات الموظفين وجزاءاتهم' },
    { id: 'payroll', labelEn: 'Payroll Sheets & Loans', labelAr: 'كشوف الرواتب', icon: Wallet, descEn: 'Instalments ledger, Salaries slips & Orders', descAr: 'أقساط السلف، كشوفات المرتبات وتصنيفات الدفع' },
    { id: 'disbursals', labelEn: 'Salary Disbursals', labelAr: 'اذون صرف الرواتب', icon: Receipt, descEn: 'Salary disbursement orders & payment vouchers', descAr: 'إصدار وإثبات أذونات صرف رواتب وسلف الموظفين' },
    { id: 'reports', labelEn: 'Staff Reports', labelAr: 'تقارير الموظفين', icon: FileBarChart2, descEn: 'Staff statistics and analytical reports', descAr: 'التقارير والإحصائيات والتحليلات لملفات وحضور الموظفين' },
  ];

  const [activeMenu, setActiveMenu] = useState<string>('org');
  const [maximizedBox, setMaximizedBox] = useState<string | null>(null);
  const [catSearchOpen, setCatSearchOpen] = useState<Record<string, boolean>>({});
  const [catDataCollapsed, setCatDataCollapsed] = useState<Record<string, boolean>>({});
  const [activeReport, setActiveReport] = useState<'detailed_sales' | 'commission' | 'profile' | 'attendance_review' | 'payroll' | 'bonus_deduct' | 'attendance' | 'disbursals' | null>(null);
  const [reportsInitialReport, setReportsInitialReport] = useState<'detailed_sales' | 'commission' | 'profile' | 'attendance_review' | 'payroll' | 'bonus_deduct' | 'attendance' | 'disbursals' | null>(null);

  const handleCatMaximize = (key: string) => {
    if (maximizedBox === key) {
      setMaximizedBox(null);
      setCatSearchOpen((prev) => ({ ...prev, [key]: false }));
    } else {
      setMaximizedBox(key);
      setCatSearchOpen((prev) => ({ ...prev, [key]: true }));
    }
  };

  const toggleCatData = (key: string) =>
    setCatDataCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));

  const catCircleBtn =
    "w-7 h-7 rounded-full border-[2.5px] border-orange-500 flex items-center justify-center transition duration-150 active:scale-95 cursor-pointer shrink-0";
  const catCircleBtnFill = `${catCircleBtn} bg-orange-50 text-orange-500 hover:bg-orange-100`;
  const catCircleBtnOutline = `${catCircleBtn} bg-white text-orange-500 hover:bg-orange-50`;

  React.useEffect(() => {
    if (activeSubTab && ['org', 'directory', 'shifts', 'attendance', 'leaves', 'bonus', 'deduct', 'payroll', 'disbursals', 'reports', 'commissions'].includes(activeSubTab)) {
      if (activeSubTab === 'commissions') {
        // Studio: commissions live under تقارير الموظفين
        setActiveMenu('reports');
        setReportsInitialReport('commission');
        return;
      }
      setActiveMenu(activeSubTab);
      if (activeSubTab === 'reports') {
        setReportsInitialReport(null);
      }
    }
  }, [activeSubTab]);

  const handleMenuChange = (id: string) => {
    setActiveMenu(id);
    if (setActiveSubTab) {
      setActiveSubTab(id);
    }
    if (id === 'reports') {
      setReportsInitialReport(null);
    }
  };

  // Multi-state configuration
  // 1. Organizational Hierachy States (loaded/saved via Turso API)
  const [departments, setDepartments] = useState<Department[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [jobTitles, setJobTitles] = useState<JobTitle[]>([]);
  const [employeeGroups, setEmployeeGroups] = useState<EmployeeGroup[]>([]);
  const [shifts, setShifts] = useState<ShiftPreset[]>([]);
  const [orgHydrated, setOrgHydrated] = useState(false);
  const shiftSaveLock = useRef(false);

  // Staff state MUST be declared before hydrate effect (stable setStaff + instant cache paint).
  const [staff, setStaff] = useState<EmployeeExt[]>(() => {
    try {
      const cached = peekStaffCache?.();
      return cached?.length ? (cached as EmployeeExt[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    let cancelled = false;
    const applyOrg = (org: {
      departments: Department[];
      sections: Section[];
      jobTitles: JobTitle[];
      employeeGroups: EmployeeGroup[];
    }) => {
      const incoming =
        org.departments.length +
        org.sections.length +
        org.jobTitles.length +
        org.employeeGroups.length;
      setDepartments((prev) => (incoming === 0 && prev.length > 0 ? prev : org.departments));
      setSections((prev) => (incoming === 0 && prev.length > 0 ? prev : org.sections));
      setJobTitles((prev) => (incoming === 0 && prev.length > 0 ? prev : org.jobTitles));
      setEmployeeGroups((prev) =>
        incoming === 0 && prev.length > 0 ? prev : org.employeeGroups,
      );
    };

    // Instant paint from durable cache so navigation/refresh never flashes empty
    try {
      const cachedOrg = peekOrgCache?.();
      if (cachedOrg) applyOrg(cachedOrg);
      const cachedStaff = peekStaffCache?.();
      if (cachedStaff?.length) setStaff(cachedStaff as EmployeeExt[]);
      const cachedShifts = peekShiftsCache?.();
      if (cachedShifts?.length) setShifts(cachedShifts as ShiftPreset[]);
    } catch {
      /* ignore */
    }

    const hydrateFromApi = async () => {
      try {
        // Avoid unauthenticated empty responses wiping the directory.
        try {
          if (!localStorage.getItem('access_token')) return;
        } catch {
          return;
        }
        const [org, staffRows, allowances, deductions, leaveTypes, permitTypes, idTypes, shiftRows] =
          await Promise.all([
            loadOrgStructure(),
            loadStaffFromApi().catch((e) => {
              console.error('staff load failed', e);
              return null;
            }),
            allowanceItemsApi.list().catch((e) => {
              console.error('allowance items load failed', e);
              return null;
            }),
            deductionItemsApi.list().catch((e) => {
              console.error('deduction items load failed', e);
              return null;
            }),
            leaveTypesApi.list().catch((e) => {
              console.error('leave types load failed', e);
              return null;
            }),
            attendancePermitTypesApi.list().catch((e) => {
              console.error('permit types load failed', e);
              return null;
            }),
            identityDocumentTypesApi.list().catch((e) => {
              console.error('identity types load failed', e);
              return null;
            }),
            loadShiftsFromApi().catch((e) => {
              console.error('shifts load failed', e);
              return null;
            }),
          ]);
        if (cancelled) return;
        applyOrg(org);
        if (staffRows && staffRows.length) {
          let nextStaff = staffRows as EmployeeExt[];
          try {
            const assigned = await allowancesApi.list();
            nextStaff = mergeAssignedAllowances(nextStaff, Array.isArray(assigned) ? assigned : []) as EmployeeExt[];
          } catch (err) {
            console.error('allowance assignments load failed', err);
          }
          setStaff(sortStaffOldestFirst(nextStaff));
        }
        // Never clear staff on empty API — keep cache / previous rows.
        if (allowances && deductions) {
          setFinancialSettings([
            ...allowances.map((row) => catalogToFinancial(row, 'Allowance')),
            ...deductions.map((row) => catalogToFinancial(row, 'Deduction')),
          ]);
        }
        if (leaveTypes) setLeaveTypeCatalog(leaveTypes.map(catalogToLeaveType));
        if (permitTypes) {
          setAttendancePermits(
            permitTypes.map((row) => ({
              id: row.id,
              nameAr: row.name,
              nameEn: row.name,
              payMode: (row.pay_mode === 'unpaid' || row.pay_mode === 'custom' ? row.pay_mode : 'full') as
                | 'full'
                | 'unpaid'
                | 'custom',
              customPayLabelAr: row.custom_pay_label || undefined,
              customPayLabelEn: row.custom_pay_label || undefined,
            })),
          );
        }
        if (idTypes) {
          setIdentityTypes(
            idTypes.map((row) => ({
              id: row.id,
              nameAr: row.name,
              nameEn: row.name,
              code: row.code || 'ID',
            })),
          );
        }
        if (shiftRows) {
          const locals = (peekShiftsCache() || []).filter(
            (s) => !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(s.id),
          );
          if (shiftRows.length) {
            setShifts(shiftRows as ShiftPreset[]);
          } else if (locals.length) {
            setShifts(locals as ShiftPreset[]);
            void (async () => {
              const persisted: ShiftPreset[] = [];
              for (const s of locals) {
                try {
                  const saved = await saveShiftToApi({
                    name: s.nameAr || s.nameEn,
                    periodsCount: s.periodsCount,
                    daysLocked: s.daysLocked,
                    hours: s.hours,
                    otSettings: s.otSettings,
                  });
                  persisted.push(saved as ShiftPreset);
                } catch (err) {
                  console.error('shift migrate failed', err);
                  persisted.push(s as ShiftPreset);
                }
              }
              if (!cancelled && persisted.length) setShifts(persisted);
            })();
          } else {
            setShifts([]);
          }
        }
        try {
          const att = await loadStudioAttendance(attendanceDate, attendanceDate);
          if (!cancelled) setAttendanceLogs(att);
        } catch (err) {
          console.error('attendance load failed', err);
        }
        try {
          const [bonusRows, deductRows] = await Promise.all([
            loadStudioBonuses(),
            loadStudioDeductions(),
          ]);
          if (!cancelled) {
            setBonusesList(bonusRows);
            setDeductionsList(deductRows);
          }
        } catch (err) {
          console.error('bonus/deduction load failed', err);
        }
      } catch (e) {
        if (!cancelled) {
          console.error('org structure load failed', e);
        }
      } finally {
        if (!cancelled) setOrgHydrated(true);
      }
    };

    void hydrateFromApi();

    // Parent posts auth after iframe ready — single delayed re-fetch (avoid stampede)
    let authTimer: ReturnType<typeof setTimeout> | null = null;
    const onAuth = () => {
      if (authTimer) clearTimeout(authTimer);
      authTimer = setTimeout(() => {
        if (!cancelled) void hydrateFromApi();
      }, 250);
    };
    window.addEventListener('mahaly-hr-auth-ready', onAuth);
    return () => {
      cancelled = true;
      if (authTimer) clearTimeout(authTimer);
      window.removeEventListener('mahaly-hr-auth-ready', onAuth);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- hydrate on mount + auth
  }, []);

  // Organizational Hierarchy Search States
  const [searchDept, setSearchDept] = useState('');
  const [searchSection, setSearchSection] = useState('');
  const [searchJobTitle, setSearchJobTitle] = useState('');
  const [searchEmpGroup, setSearchEmpGroup] = useState('');
  const [searchFinItem, setSearchFinItem] = useState('');
  const [searchHoliday, setSearchHoliday] = useState('');
  const [searchFixedDeduct, setSearchFixedDeduct] = useState('');
  const [searchPermit, setSearchPermit] = useState('');
  const [searchIdentity, setSearchIdentity] = useState('');

  // Pagination states matching system requirement (default to 5 rows per page)
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  // Manual Attendance States
  const [isManualAttendanceOpen, setIsManualAttendanceOpen] = useState(false);
  const [manualAttendanceType, setManualAttendanceType] = useState<'in' | 'out'>('in');
  const [manualAttendanceEmpId, setManualAttendanceEmpId] = useState('');
  const [manualAttendanceTime, setManualAttendanceTime] = useState('09:00');
  const [manualAttendanceBranch, setManualAttendanceBranch] = useState<string>('b1');

  // Column visibility for interactive table & Kanban boards (Choose Columns)
  const [columnSettingsOpen, setColumnSettingsOpen] = useState(false);
  const [attendanceColumnSettingsOpen, setAttendanceColumnSettingsOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [tempVisibleColumns, setTempVisibleColumns] = useState<Record<string, boolean>>({
    name: true,
    role: true,
    department: false,
    branch: false,
    salary: true,
    hireDate: false,
    status: true,
  });
  const [visibleColumns, setVisibleColumns] = useState<Record<string, boolean>>({
    name: true,
    role: true,
    department: false,
    branch: false,
    salary: true,
    hireDate: false,
    status: true,
  });

  const [tempAttendanceVisibleColumns, setTempAttendanceVisibleColumns] = useState<Record<string, boolean>>({
    user: true,
    branch: true,
    totalTime: true,
    period1: true,
    period2: true,
    period3: true,
    deviceType: true,
    actions: true,
  });
  const [attendanceVisibleColumns, setAttendanceVisibleColumns] = useState<Record<string, boolean>>({
    user: true,
    branch: true,
    totalTime: true,
    period1: true,
    period2: true,
    period3: true,
    deviceType: true,
    actions: true,
  });

  const [comColumnSettingsOpen, setComColumnSettingsOpen] = useState(false);
  const [tempComVisibleColumns, setTempComVisibleColumns] = useState<Record<string, boolean>>({
    empId: true,
    name: true,
    dept: true,
    section: true,
    branch: true,
    consumerSales: true,
    purchaseSales: true,
    rate: true,
    commission: true,
  });
  const [comVisibleColumns, setComVisibleColumns] = useState<Record<string, boolean>>({
    empId: true,
    name: true,
    dept: true,
    section: true,
    branch: true,
    consumerSales: true,
    purchaseSales: true,
    rate: true,
    commission: true,
  });

  // --- Profile Report State ---
  const [profileSearch, setProfileSearch] = useState<string>('');
  const [isProfileColumnFiltersOpen, setIsProfileColumnFiltersOpen] = useState(false);
  const [profileStartDate, setProfileStartDate] = useState<string>('');
  const [profileEndDate, setProfileEndDate] = useState<string>('');
  const [profileViewMode, setProfileViewMode] = useState<'table' | 'kanban'>('table');
  const [profileCurrentPage, setProfileCurrentPage] = useState(1);
  const [profilePageSize, setProfilePageSize] = useState(5);
  const [selectedProfileBranches, setSelectedProfileBranches] = useState<string[]>(['all']);
  const [profileBranchDropdownOpen, setProfileBranchDropdownOpen] = useState(false);
  const [profileColumnSettingsOpen, setProfileColumnSettingsOpen] = useState(false);
  const [profileVisibleColumns, setProfileVisibleColumns] = useState<Record<string, boolean>>({
    empId: true,
    name: true,
    dept: true,
    section: true,
    branch: true,
    hireDate: true,
    baseSalary: true,
    status: true,
  });
  const [tempProfileVisibleColumns, setTempProfileVisibleColumns] = useState<Record<string, boolean>>({
    empId: true,
    name: true,
    dept: true,
    section: true,
    branch: true,
    hireDate: true,
    baseSalary: true,
    status: true,
  });
  const [profColSearchEmpId, setProfColSearchEmpId] = useState('');
  const [profColSearchName, setProfColSearchName] = useState('');
  const [profColSearchDept, setProfColSearchDept] = useState('');
  const [profColSearchSection, setProfColSearchSection] = useState('');
  const [profColSearchBranch, setProfColSearchBranch] = useState('');
  const [profColSearchHireDate, setProfColSearchHireDate] = useState('');
  const [profColSearchSalary, setProfColSearchSalary] = useState('');
  const [profColSearchStatus, setProfColSearchStatus] = useState('');

  // --- Attendance Report State ---
  const [attendanceSearchReport, setAttendanceSearchReport] = useState<string>('');
  const [isAttendanceColumnFiltersOpenReport, setIsAttendanceColumnFiltersOpenReport] = useState(false);
  const [attendanceStartDateReport, setAttendanceStartDateReport] = useState<string>('');
  const [attendanceEndDateReport, setAttendanceEndDateReport] = useState<string>('');
  const [attendanceViewModeReport, setAttendanceViewModeReport] = useState<'table' | 'kanban'>('table');
  const [attendanceCurrentPageReport, setAttendanceCurrentPageReport] = useState(1);
  const [attendancePageSizeReport, setAttendancePageSizeReport] = useState(5);
  const [selectedAttendanceBranchesReport, setSelectedAttendanceBranchesReport] = useState<string[]>(['all']);
  const [attendanceBranchDropdownOpenReport, setAttendanceBranchDropdownOpenReport] = useState(false);
  const [attendanceColumnSettingsOpenReport, setAttendanceColumnSettingsOpenReport] = useState(false);
  const [attendanceVisibleColumnsReport, setAttendanceVisibleColumnsReport] = useState<Record<string, boolean>>({
    empId: true,
    name: true,
    date: true,
    timeIn: true,
    timeOut: true,
    mode: true,
    status: true,
  });
  const [tempAttendanceVisibleColumnsReport, setTempAttendanceVisibleColumnsReport] = useState<Record<string, boolean>>({
    empId: true,
    name: true,
    date: true,
    timeIn: true,
    timeOut: true,
    mode: true,
    status: true,
  });
  const [attColSearchEmpId, setAttColSearchEmpId] = useState('');
  const [attColSearchName, setAttColSearchName] = useState('');
  const [attColSearchDate, setAttColSearchDate] = useState('');
  const [attColSearchTimeIn, setAttColSearchTimeIn] = useState('');
  const [attColSearchTimeOut, setAttColSearchTimeOut] = useState('');
  const [attColSearchMode, setAttColSearchMode] = useState('');
  const [attColSearchStatus, setAttColSearchStatus] = useState('');

  // --- Rewards & Deductions Report State ---
  const [bonusDeductSearchReport, setBonusDeductSearchReport] = useState<string>('');
  const [isBonusDeductColumnFiltersOpenReport, setIsBonusDeductColumnFiltersOpenReport] = useState(false);
  const [bonusDeductStartDateReport, setBonusDeductStartDateReport] = useState<string>('');
  const [bonusDeductEndDateReport, setBonusDeductEndDateReport] = useState<string>('');
  const [bonusDeductViewModeReport, setBonusDeductViewModeReport] = useState<'table' | 'kanban'>('table');
  const [bonusDeductCurrentPageReport, setBonusDeductCurrentPageReport] = useState(1);
  const [bonusDeductPageSizeReport, setBonusDeductPageSizeReport] = useState(5);
  const [selectedBonusDeductBranchesReport, setSelectedBonusDeductBranchesReport] = useState<string[]>(['all']);
  const [bonusDeductBranchDropdownOpenReport, setBonusDeductBranchDropdownOpenReport] = useState(false);
  const [bonusDeductColumnSettingsOpenReport, setBonusDeductColumnSettingsOpenReport] = useState(false);
  const [bonusDeductVisibleColumnsReport, setBonusDeductVisibleColumnsReport] = useState<Record<string, boolean>>({
    empId: true,
    name: true,
    type: true,
    amount: true,
    reasonEn: true,
    reasonAr: true,
    date: true,
  });
  const [tempBonusDeductVisibleColumnsReport, setTempBonusDeductVisibleColumnsReport] = useState<Record<string, boolean>>({
    empId: true,
    name: true,
    type: true,
    amount: true,
    reasonEn: true,
    reasonAr: true,
    date: true,
  });
  const [bdColSearchEmpId, setBdColSearchEmpId] = useState('');
  const [bdColSearchName, setBdColSearchName] = useState('');
  const [bdColSearchType, setBdColSearchType] = useState('');
  const [bdColSearchAmount, setBdColSearchAmount] = useState('');
  const [bdColSearchReason, setBdColSearchReason] = useState('');
  const [bdColSearchDate, setBdColSearchDate] = useState('');

  // --- Salary Disbursals Report State ---
  const [disbursalsSearchReport, setDisbursalsSearchReport] = useState<string>('');
  const [isDisbursalsColumnFiltersOpenReport, setIsDisbursalsColumnFiltersOpenReport] = useState(false);
  const [disbursalsStartDateReport, setDisbursalsStartDateReport] = useState<string>('');
  const [disbursalsEndDateReport, setDisbursalsEndDateReport] = useState<string>('');
  const [disbursalsViewModeReport, setDisbursalsViewModeReport] = useState<'table' | 'kanban'>('table');
  const [disbursalsCurrentPageReport, setDisbursalsCurrentPageReport] = useState(1);
  const [disbursalsPageSizeReport, setDisbursalsPageSizeReport] = useState(5);
  const [selectedDisbursalsBranchesReport, setSelectedDisbursalsBranchesReport] = useState<string[]>(['all']);
  const [disbursalsBranchDropdownOpenReport, setDisbursalsBranchDropdownOpenReport] = useState(false);
  const [disbursalsColumnSettingsOpenReport, setDisbursalsColumnSettingsOpenReport] = useState(false);
  const [reportMonthDisbursals, setReportMonthDisbursals] = useState<string>('all');
  const [disbursalsVisibleColumnsReport, setDisbursalsVisibleColumnsReport] = useState<Record<string, boolean>>({
    id: true,
    empId: true,
    name: true,
    type: true,
    amount: true,
    safeName: true,
    date: true,
    salaryMonth: true
  });
  const [tempDisbursalsVisibleColumnsReport, setTempDisbursalsVisibleColumnsReport] = useState<Record<string, boolean>>({
    id: true,
    empId: true,
    name: true,
    type: true,
    amount: true,
    safeName: true,
    date: true,
    salaryMonth: true
  });
  const [dbColSearchId, setDbColSearchId] = useState('');
  const [dbColSearchEmpId, setDbColSearchEmpId] = useState('');
  const [dbColSearchName, setDbColSearchName] = useState('');
  const [dbColSearchType, setDbColSearchType] = useState('');
  const [dbColSearchAmount, setDbColSearchAmount] = useState('');
  const [dbColSearchSafeName, setDbColSearchSafeName] = useState('');
  const [dbColSearchDate, setDbColSearchDate] = useState('');
  const [dbColSearchSalaryMonth, setDbColSearchSalaryMonth] = useState('');


  // Attendance Edit states
  const [editingAttendanceLog, setEditingAttendanceLog] = useState<any | null>(null);
  const [isEditAttendanceOpen, setIsEditAttendanceOpen] = useState(false);

  // Modals for Employee View/Edit/Add Actions
  const [isEmpModalOpen, setIsEmpModalOpen] = useState(false);
  const [editingEmpId, setEditingEmpId] = useState<string | null>(null); // if null, represent Add, else Edit
  const [viewingEmp, setViewingEmp] = useState<EmployeeExt | null>(null);
  const [activeViewTab, setActiveViewTab] = useState<'job' | 'salary' | 'bank' | 'ins' | 'system'>('job');
  const [activeEditTab, setActiveEditTab] = useState<'job' | 'salary' | 'bank' | 'ins' | 'system'>('job');
  const [searchQuery, setSearchQuery] = useState('');

  // Column-specific search states
  const [isColumnFiltersOpen, setIsColumnFiltersOpen] = useState(false);
  const [colSearchName, setColSearchName] = useState('');
  const [colSearchRole, setColSearchRole] = useState('');
  const [colSearchDept, setColSearchDept] = useState('');
  const [colSearchBranch, setColSearchBranch] = useState('');
  const [colSearchSalary, setColSearchSalary] = useState('');
  const [colSearchHireDate, setColSearchHireDate] = useState('');
  const [colSearchStatus, setColSearchStatus] = useState('');

  // Reset page of employees when any search filter is updated
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, colSearchName, colSearchRole, colSearchDept, colSearchBranch, colSearchSalary, colSearchHireDate, colSearchStatus]);

  const handleToggleColumnFilters = () => {
    if (isColumnFiltersOpen) {
      setColSearchName('');
      setColSearchRole('');
      setColSearchDept('');
      setColSearchBranch('');
      setColSearchSalary('');
      setColSearchHireDate('');
      setColSearchStatus('');
    }
    setIsColumnFiltersOpen(!isColumnFiltersOpen);
  };

  // Constants for System Usage screens and group presets
  const SCREENS_LIST = useMemo(() => [
    { id: 'dashboard', nameEn: 'Dashboard', nameAr: 'لوحة القيادة' },
    { id: 'employees', nameEn: 'Employees Tab', nameAr: 'الهيكل والوظائف وملفات الموظفين' },
    { id: 'inventory', nameEn: 'Inventory Stock', nameAr: 'رصيد السلع والمستودعات' },
    { id: 'sales', nameEn: 'Sales & POS cashier', nameAr: 'الفواتير ونظام الكاشير وعملاء المعرض' },
    { id: 'purchases', nameEn: 'Purchases & Suppliers', nameAr: 'المشتريات وطلبات التوريد والموردين' },
    { id: 'accounts', nameEn: 'Accounts & Capital Safes', nameAr: 'الخزائن والقيود والوضع المالي النقدي' },
    { id: 'reports', nameEn: 'Reports & Analytics', nameAr: 'التقارير التفصيلية والإحصائيات' },
    { id: 'settings', nameEn: 'Settings & Configurations', nameAr: 'الإعدادات العامة والتهيئات الأساسية' },
  ], []);

  const PERM_GROUPS = useMemo(() => [
    { id: 'Admin', nameEn: 'System Admin', nameAr: 'المدير العام (أدمن)' },
    { id: 'Manager', nameEn: 'Branch Manager', nameAr: 'مدير فرع / مسؤول تشغيلي' },
    { id: 'Cashier', nameEn: 'Cashier Terminal', nameAr: 'كاشير نقطة بيع' },
    { id: 'Representative', nameEn: 'Sales Representative', nameAr: 'مندوب مبيعات خارجي' },
    { id: 'HR', nameEn: 'HR / Personnel Staff', nameAr: 'مسؤول الموارد البشرية (HR)' },
  ], []);

  const getDefaultPermissions = (group: string) => {
    const defaults: Record<string, { view: boolean; add: boolean; edit: boolean; export: boolean; delete: boolean }> = {};
    SCREENS_LIST.forEach(scr => {
      defaults[scr.id] = { view: false, add: false, edit: false, export: false, delete: false };
    });

    if (group === 'Admin') {
      SCREENS_LIST.forEach(scr => {
        defaults[scr.id] = { view: true, add: true, edit: true, export: true, delete: true };
      });
    } else if (group === 'Manager') {
      SCREENS_LIST.forEach(scr => {
        defaults[scr.id] = { view: true, add: true, edit: true, export: true, delete: false };
      });
      defaults['settings'] = { view: false, add: false, edit: false, export: false, delete: false };
    } else if (group === 'Cashier') {
      defaults['sales'] = { view: true, add: true, edit: true, export: false, delete: false };
      defaults['inventory'] = { view: true, add: false, edit: false, export: false, delete: false };
    } else if (group === 'Representative') {
      defaults['sales'] = { view: true, add: true, edit: false, export: false, delete: false };
      defaults['inventory'] = { view: true, add: false, edit: false, export: false, delete: false };
    } else if (group === 'HR') {
      defaults['employees'] = { view: true, add: true, edit: true, export: true, delete: false };
      defaults['dashboard'] = { view: true, add: false, edit: false, export: false, delete: false };
    }
    return defaults;
  };

  // System usage fields states
  const [empFormIsSystemUser, setEmpFormIsSystemUser] = useState(false);
  const [empFormUsername, setEmpFormUsername] = useState('');
  const [empFormPassword, setEmpFormPassword] = useState('');
  const [empFormPermGroup, setEmpFormPermGroup] = useState('Admin');
  const [empFormIsCashierOrRep, setEmpFormIsCashierOrRep] = useState(false);
  const [empFormCustomPermissions, setEmpFormCustomPermissions] = useState<Record<string, { view: boolean; add: boolean; edit: boolean; export: boolean; delete: boolean }>>(() => {
    const init: Record<string, { view: boolean; add: boolean; edit: boolean; export: boolean; delete: boolean }> = {};
    [
      { id: 'dashboard' }, { id: 'employees' }, { id: 'inventory' }, { id: 'sales' },
      { id: 'purchases' }, { id: 'accounts' }, { id: 'reports' }, { id: 'settings' }
    ].forEach(scr => {
      init[scr.id] = { view: true, add: true, edit: true, export: true, delete: true };
    });
    return init;
  });

  // Form Field States
  const [empFormNameEn, setEmpFormNameEn] = useState('');
  const [empFormNameAr, setEmpFormNameAr] = useState('');
  const [empFormEmail, setEmpFormEmail] = useState('');
  const [empFormRoleEn, setEmpFormRoleEn] = useState('');
  const [empFormRoleAr, setEmpFormRoleAr] = useState('');
  const [empFormDept, setEmpFormDept] = useState('D1');
  const [empFormSect, setEmpFormSect] = useState('S1');
  const [empFormGroup, setEmpFormGroup] = useState('G1');
  const [empFormSalary, setEmpFormSalary] = useState(6000);
  const [empFormAllowance, setEmpFormAllowance] = useState(200);
  const [empFormAllowances, setEmpFormAllowances] = useState<EmployeeAllowance[]>([]);
  const [newAlwTypeAr, setNewAlwTypeAr] = useState('');
  const [newAlwTypeEn, setNewAlwTypeEn] = useState('');
  const [newAlwAmount, setNewAlwAmount] = useState<number>(0);
  const [empFormShift, setEmpFormShift] = useState('SFT1');
  
  const [empFormHireDate, setEmpFormHireDate] = useState('2026-05-21');
  const [empFormManagerEn, setEmpFormManagerEn] = useState('');
  const [empFormManagerAr, setEmpFormManagerAr] = useState('');
  const [empFormGrade, setEmpFormGrade] = useState('03 — أمين مخزن');
  const [empFormCostCenterEn, setEmpFormCostCenterEn] = useState('002 — Storage Desk');
  const [empFormCostCenterAr, setEmpFormCostCenterAr] = useState('002 — إدارة المخازن');
  const [empFormWorkType, setEmpFormWorkType] = useState<string>('Full-Time');

  const [empFormBankNameEn, setEmpFormBankNameEn] = useState('');
  const [empFormBankNameAr, setEmpFormBankNameAr] = useState('');
  const [empFormBankHolderEn, setEmpFormBankHolderEn] = useState('');
  const [empFormBankHolderAr, setEmpFormBankHolderAr] = useState('');
  const [empFormBankAccountNum, setEmpFormBankAccountNum] = useState('');
  const [empFormBankIban, setEmpFormBankIban] = useState('');
  const [empFormBankSwift, setEmpFormBankSwift] = useState('');
  const [empFormBankBranchEn, setEmpFormBankBranchEn] = useState('');
  const [empFormBankBranchAr, setEmpFormBankBranchAr] = useState('');

  const [empFormCommType, setEmpFormCommType] = useState<string>('None');
  const [empFormCommRate, setEmpFormCommRate] = useState(0);
  const [empFormCommAmount, setEmpFormCommAmount] = useState(0);
  const [empFormCommMinSales, setEmpFormCommMinSales] = useState(0);
  const [empFormCommStartDate, setEmpFormCommStartDate] = useState('');
  const [empFormCommEndDate, setEmpFormCommEndDate] = useState('');

  const [empFormInsNumber, setEmpFormInsNumber] = useState('');
  const [empFormInsSubDate, setEmpFormInsSubDate] = useState('');
  const [empFormInsWage, setEmpFormInsWage] = useState(0);
  const [empFormInsRateEmp, setEmpFormInsRateEmp] = useState(11);
  const [empFormInsRateComp, setEmpFormInsRateComp] = useState(18.75);

  const handleTogglePermission = (screenId: string, action: 'view' | 'add' | 'edit' | 'export' | 'delete') => {
    setEmpFormCustomPermissions(prev => {
      const current = prev?.[screenId] || { view: false, add: false, edit: false, export: false, delete: false };
      return {
        ...prev,
        [screenId]: {
          ...current,
          [action]: !current[action]
        }
      };
    });
  };

  const handlePermGroupChange = (group: string) => {
    setEmpFormPermGroup(group);
    setEmpFormCustomPermissions(getDefaultPermissions(group));
    if (group === 'Cashier' || group === 'Representative') {
      setEmpFormIsCashierOrRep(true);
    } else {
      setEmpFormIsCashierOrRep(false);
    }
  };

  const nextEmployeeCode = () => {
    let max = 100;
    for (const emp of staff) {
      const raw = String(emp.code || '');
      const match = raw.match(/(\d+)\s*$/);
      if (match) max = Math.max(max, Number(match[1]) || 0);
    }
    return `EMP-${String(max + 1).padStart(3, '0')}`;
  };

  const openAddEmployeeModal = () => {
    setEditingEmpId(null);
    setIsEmpModalOpen(true);
  };

  const openEditEmployeeModal = (emp: EmployeeExt) => {
    setEditingEmpId(emp.id);
    setIsEmpModalOpen(true);
  };

  const handleDeleteEmployee = async (id: string) => {
    const ok = await confirmDelete(
      lang === 'ar' ? 'هل أنت متأكد من رغبتك في حذف هذا الموظف؟' : 'Are you sure you want to delete this employee?',
      { isAr: lang === 'ar' },
    );
    if (!ok) return;
    try {
      await removeStaffFromApi(id);
      setStaff(prev => prev.filter(emp => emp.id !== id));
      triggerHrToast(lang === 'ar' ? 'تم الحذف بنجاح' : 'Deleted successfully');
    } catch (err) {
      triggerHrToast(err instanceof Error ? err.message : (lang === 'ar' ? 'تعذر حذف الموظف' : 'Could not delete employee'), 'err');
    }
  };

  // 3. Working Shifts configuration with customizable weekdays (single, double, or triple period)
  const daysOfWeek = [
    { id: 'sun', labelEn: 'Sunday', labelAr: 'الأحد' },
    { id: 'mon', labelEn: 'Monday', labelAr: 'الاثنين' },
    { id: 'tue', labelEn: 'Tuesday', labelAr: 'الثلاثاء' },
    { id: 'wed', labelEn: 'Wednesday', labelAr: 'الأربعاء' },
    { id: 'thu', labelEn: 'Thursday', labelAr: 'الخميس' },
    { id: 'fri', labelEn: 'Friday', labelAr: 'الجمعة' },
    { id: 'sat', labelEn: 'Saturday', labelAr: 'السبت' },
  ];

  const [selectedShiftPeriods, setSelectedShiftPeriods] = useState<number>(1); // 1, 2, or 3 periods
  const [shiftDaysLocked, setShiftDaysLocked] = useState<Record<string, boolean>>({
    sun: false, mon: false, tue: false, wed: false, thu: false, fri: true, sat: true
  });
  // Daily clock times
  const [shiftHours, setShiftHours] = useState<Record<string, { p1In: string, p1Out: string, p2In: string, p2Out: string, p3In: string, p3Out: string }>>({
    sun: { p1In: '09:00', p1Out: '17:00', p2In: '17:00', p2Out: '21:00', p3In: '21:00', p3Out: '03:00' },
    mon: { p1In: '09:00', p1Out: '17:00', p2In: '17:00', p2Out: '21:00', p3In: '21:00', p3Out: '03:00' },
    tue: { p1In: '09:00', p1Out: '17:00', p2In: '17:00', p2Out: '21:00', p3In: '21:00', p3Out: '03:00' },
    wed: { p1In: '09:00', p1Out: '17:00', p2In: '17:00', p2Out: '21:00', p3In: '21:00', p3Out: '03:00' },
    thu: { p1In: '09:00', p1Out: '17:00', p2In: '17:00', p2Out: '21:00', p3In: '21:00', p3Out: '03:00' },
    fri: { p1In: '09:00', p1Out: '17:00', p2In: '17:00', p2Out: '21:00', p3In: '21:00', p3Out: '03:00' },
    sat: { p1In: '09:00', p1Out: '17:00', p2In: '17:00', p2Out: '21:00', p3In: '21:00', p3Out: '03:00' },
  });

  // 4. Manual Attendance registry states & Biometric Imports logs Simulation
  const [attendanceDate, setAttendanceDate] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  });
  const [attendanceSearchTerm, setAttendanceSearchTerm] = useState<string>('');
  const [attendanceDirViewMode, setAttendanceDirViewMode] = useState<'table' | 'kanban'>('table');
  const [isAttendanceColumnFiltersOpen, setIsAttendanceColumnFiltersOpen] = useState(false);
  const [attendanceCurrentPage, setAttendanceCurrentPage] = useState(1);
  const [attendancePageSize, setAttendancePageSize] = useState(5);

  useEffect(() => {
    setAttendanceCurrentPage(1);
  }, [attendanceSearchTerm, attendanceDate]);
  const [attendanceLogs, setAttendanceLogs] = useState<StudioAttendanceLog[]>([]);

  useEffect(() => {
    if (activeMenu !== 'attendance' && activeMenu !== 'directory') return;
    let cancelled = false;
    void (async () => {
      try {
        const day = activeMenu === 'directory' ? localToday() : attendanceDate;
        const rows = await loadStudioAttendance(day, day);
        if (!cancelled) setAttendanceLogs(rows);
      } catch (err) {
        console.error(err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeMenu, attendanceDate]);

  useEffect(() => {
    const today = localToday();
    if (activeMenu === 'attendance' && attendanceDate !== today) return;
    setStaff((prev) => {
      let changed = false;
      const next = prev.map((row) => {
        const status = attendanceStatusForStaff(row, attendanceLogs, today);
        if (row.clockStatus === status) return row;
        changed = true;
        return { ...row, clockStatus: status };
      });
      return changed ? next : prev;
    });
  }, [attendanceLogs, attendanceDate, staff.length, activeMenu]);

  const [importDragActive, setImportDragActive] = useState<boolean>(false);
  const [importedFileText, setImportedFileText] = useState<string | null>(null);

  // 5. Earnings & Deductions ledger registers
  const [bonusesList, setBonusesList] = useState<StudioBonusRecord[]>([]);
  const [deductionsList, setDeductionsList] = useState<StudioDeductionRecord[]>([]);
  const [allowancesList, setAllowancesList] = useState([]);
  const [commissions, setCommissions] = useState([]);

  // Extra config states
  const [newBonusEmp, setNewBonusEmp] = useState('');
  const [newBonusAmount, setNewBonusAmount] = useState<number>(250);
  const [newBonusReason, setNewBonusReason] = useState('');

  const [newDeductEmp, setNewDeductEmp] = useState('');
  const [newDeductAmount, setNewDeductAmount] = useState<number>(100);
  const [newDeductReason, setNewDeductReason] = useState('');

  const [showRewardModal, setShowRewardModal] = useState<boolean>(false);
  const [showDeductionModal, setShowDeductionModal] = useState<boolean>(false);
  const [selectedRewardType, setSelectedRewardType] = useState<string>('custom');
  const [selectedDeductType, setSelectedDeductType] = useState<string>('custom');
  const [editingBonusId, setEditingBonusId] = useState<string | null>(null);
  const [editingDeductId, setEditingDeductId] = useState<string | null>(null);
  const [viewingDisbursal, setViewingDisbursal] = useState<any | null>(null);
  const [disbursalPaperSize, setDisbursalPaperSize] = useState<string>('A4');

  const [bonusSearchQuery, setBonusSearchQuery] = useState('');
  const [bonusFilterMonth, setBonusFilterMonth] = useState('all');
  const [deductSearchQuery, setDeductSearchQuery] = useState('');
  const [deductFilterMonth, setDeductFilterMonth] = useState('all');
  const [reportMonthAttendance, setReportMonthAttendance] = useState('all');
  const [reportMonthCommission, setReportMonthCommission] = useState('all');
  const [reportMonthBonusDeduct, setReportMonthBonusDeduct] = useState('all');

  // Pagination states for bonuses & deductions
  const [bonusPageSize, setBonusPageSize] = useState<number>(10);
  const [bonusCurrentPage, setBonusCurrentPage] = useState<number>(1);
  const [bonusDirViewMode, setBonusDirViewMode] = useState<'table' | 'kanban'>('table');
  const [isBonusColumnFiltersOpen, setIsBonusColumnFiltersOpen] = useState(false);
  const [bonusDate, setBonusDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [bonusColumnSettingsOpen, setBonusColumnSettingsOpen] = useState(false);
  const [bonusVisibleColumns, setBonusVisibleColumns] = useState<Record<string, boolean>>({
    empId: true,
    name: true,
    amount: true,
    reason: true,
    date: true,
    actions: true
  });
  const [tempBonusVisibleColumns, setTempBonusVisibleColumns] = useState<Record<string, boolean>>({
    empId: true,
    name: true,
    amount: true,
    reason: true,
    date: true,
    actions: true
  });
  const [deductPageSize, setDeductPageSize] = useState<number>(10);
  const [deductCurrentPage, setDeductCurrentPage] = useState<number>(1);
  const [deductDirViewMode, setDeductDirViewMode] = useState<'table' | 'kanban'>('table');
  const [isDeductColumnFiltersOpen, setIsDeductColumnFiltersOpen] = useState(false);
  const [deductDate, setDeductDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [deductColumnSettingsOpen, setDeductColumnSettingsOpen] = useState(false);
  const [deductVisibleColumns, setDeductVisibleColumns] = useState<Record<string, boolean>>({
    empId: true,
    name: true,
    amount: true,
    reason: true,
    date: true,
    actions: true
  });
  const [tempDeductVisibleColumns, setTempDeductVisibleColumns] = useState<Record<string, boolean>>({
    empId: true,
    name: true,
    amount: true,
    reason: true,
    date: true,
    actions: true
  });

  const filteredBonuses = bonusesList.filter(b => {
    const emp = staff.find(s => s.id === b.empId);
    const empName = emp ? (lang === 'ar' ? emp.nameAr : emp.name) : '';
    const query = bonusSearchQuery.toLowerCase();
    
    const code = (b.employeeCode || '').toLowerCase();
    const matchesSearch = !query || 
      empName.toLowerCase().includes(query) ||
      code.includes(query) ||
      b.empId.toLowerCase().includes(query) ||
      (b.reasonAr || '').toLowerCase().includes(query) ||
      (b.reasonEn || '').toLowerCase().includes(query);

    const matchesMonth = bonusFilterMonth === 'all' || b.date.startsWith(bonusFilterMonth);
    return matchesSearch && matchesMonth;
  });

  const filteredDeductions = deductionsList.filter(d => {
    const emp = staff.find(s => s.id === d.empId);
    const empName = emp ? (lang === 'ar' ? emp.nameAr : emp.name) : '';
    const query = deductSearchQuery.toLowerCase();
    
    const code = (d.employeeCode || '').toLowerCase();
    const matchesSearch = !query || 
      empName.toLowerCase().includes(query) ||
      code.includes(query) ||
      d.empId.toLowerCase().includes(query) ||
      (d.reasonAr || '').toLowerCase().includes(query) ||
      (d.reasonEn || '').toLowerCase().includes(query);

    const matchesMonth = deductFilterMonth === 'all' || d.date.startsWith(deductFilterMonth);
    return matchesSearch && matchesMonth;
  });

  // Paginated collections
  const totalBonusPages = Math.ceil(filteredBonuses.length / bonusPageSize) || 1;
  const activeBonusPage = Math.min(bonusCurrentPage, totalBonusPages);
  const bonusStartIndex = (activeBonusPage - 1) * bonusPageSize;
  const paginatedBonuses = filteredBonuses.slice(bonusStartIndex, bonusStartIndex + bonusPageSize);

  const totalDeductPages = Math.ceil(filteredDeductions.length / deductPageSize) || 1;
  const activeDeductPage = Math.min(deductCurrentPage, totalDeductPages);
  const deductStartIndex = (activeDeductPage - 1) * deductPageSize;
  const paginatedDeductions = filteredDeductions.slice(deductStartIndex, deductStartIndex + deductPageSize);

  // Disbursals states
  type DisbursalRecord = {
    id: string;
    empId: string;
    type: string;
    safeName: string;
    amount: number;
    date: string;
    salaryMonth?: string;
    notes?: string;
    walletTransfer?: boolean;
    installments?: Array<{ month: string; amount: number }>;
  };
  const [disbursalsList, setDisbursalsList] = useState<DisbursalRecord[]>([]);

  const [newDisbursalEmp, setNewDisbursalEmp] = useState('');
  const [newDisbursalType, setNewDisbursalType] = useState<'advance' | 'advance_carried' | 'salary'>('salary');
  const [newDisbursalSafe, setNewDisbursalSafe] = useState<string>('الخزينة الرئيسية');
  const [newDisbursalAmount, setNewDisbursalAmount] = useState<number | ''>('');
  const [newDisbursalDate, setNewDisbursalDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [newDisbursalSalaryMonth, setNewDisbursalSalaryMonth] = useState<string>('2026-11');
  const [newDisbursalNotes, setNewDisbursalNotes] = useState<string>('');
  const [newDisbursalWalletTransfer, setNewDisbursalWalletTransfer] = useState<boolean>(false);
  const [showDisbursalModal, setShowDisbursalModal] = useState<boolean>(false);
  const [editingDisbursalId, setEditingDisbursalId] = useState<string | null>(null);

  // Installments splits for carried advances
  const [showInstallmentsModal, setShowInstallmentsModal] = useState<boolean>(false);
  const [installmentMonths, setInstallmentMonths] = useState<number>(3);
  const [installmentsDistribution, setInstallmentsDistribution] = useState<Array<{ month: string, amount: number }>>([]);
  
  const [disbursalSearchQuery, setDisbursalSearchQuery] = useState('');
  const [isDisbursalColumnFiltersOpen, setIsDisbursalColumnFiltersOpen] = useState(false);
  const [disbursalFilterMonth, setDisbursalFilterMonth] = useState('all');
  const [disbursalFilterBranches, setDisbursalFilterBranches] = useState<string[]>(['all']);
  const [disbursalBranchDropdownOpen, setDisbursalBranchDropdownOpen] = useState(false);

  const handleDisbursalBranchToggle = (branchId: string) => {
    if (branchId === 'all') {
      setDisbursalFilterBranches(['all']);
    } else {
      let updated = [...disbursalFilterBranches];
      if (updated.includes('all')) {
        updated = updated.filter(id => id !== 'all');
      }
      if (updated.includes(branchId)) {
        updated = updated.filter(id => id !== branchId);
      } else {
        updated.push(branchId);
      }
      if (updated.length === 0) {
        updated = ['all'];
      }
      setDisbursalFilterBranches(updated);
    }
    setDisbursalCurrentPage(1);
  };

  const [disbursalViewMode, setDisbursalViewMode] = useState<'table' | 'cards'>('table');
  const [disbursalVisibleColumns, setDisbursalVisibleColumns] = useState({
    id: true,
    emp: true,
    type: true,
    safeName: true,
    date: true,
    amount: true,
    actions: true,
  });
  const [tempDisbursalVisibleColumns, setTempDisbursalVisibleColumns] = useState({...disbursalVisibleColumns});
  const [disbursalColumnDropdownOpen, setDisbursalColumnDropdownOpen] = useState(false);
  const [disbursalPageSize, setDisbursalPageSize] = useState<number>(5);
  const [disbursalCurrentPage, setDisbursalCurrentPage] = useState<number>(1);

  const filteredDisbursals = disbursalsList.filter(d => {
    const emp = staff.find(s => s.id === d.empId);
    
    // Calculate branchId dynamically using the same logic as profile and report filters
    const empNum = emp ? (parseInt(emp.id.replace(/\D/g, '')) || 1) : 1;
    const branchId = empNum % 3 === 0 ? 'mamar' : empNum % 3 === 1 ? 'theater' : 'zaghloul';

    if (!disbursalFilterBranches.includes('all') && !disbursalFilterBranches.includes(branchId)) {
      return false;
    }

    const empName = emp ? (lang === 'ar' ? emp.nameAr : emp.name) : '';
    const query = disbursalSearchQuery.toLowerCase();
    
    const matchesSearch = !query || 
      empName.toLowerCase().includes(query) ||
      d.empId.toLowerCase().includes(query) ||
      d.safeName.toLowerCase().includes(query) ||
      d.id.toLowerCase().includes(query);

    const matchesMonth = disbursalFilterMonth === 'all' || d.date.startsWith(disbursalFilterMonth);
    return matchesSearch && matchesMonth;
  });

  const totalDisbursalPages = Math.ceil(filteredDisbursals.length / disbursalPageSize) || 1;
  const activeDisbursalPage = Math.min(disbursalCurrentPage, totalDisbursalPages);
  const disbursalStartIndex = (activeDisbursalPage - 1) * disbursalPageSize;
  const paginatedDisbursals = filteredDisbursals.slice(disbursalStartIndex, disbursalStartIndex + disbursalPageSize);

  // 6. Holidays & Leaves Tracker
  type LeaveTypeCatalog = {
    id: string;
    nameAr: string;
    nameEn: string;
    payType: 'full' | 'unpaid' | 'custom';
    customPayRate: number;
    code: string;
  };
  const [leaveTypeCatalog, setLeaveTypeCatalog] = useState<LeaveTypeCatalog[]>([]);
  const [activeHolidayModal, setActiveHolidayModal] = useState<boolean>(false);
  const [editingHolidayItem, setEditingHolidayItem] = useState<{ id: string } | null>(null);
  const [holidayNameEn, setHolidayNameEn] = useState('');
  const [holidayNameAr, setHolidayNameAr] = useState('');
  const [holidayPayType, setHolidayPayType] = useState<'full' | 'unpaid' | 'custom'>('full');
  const [holidayCustomPayRate, setHolidayCustomPayRate] = useState(50);
  const [holidayCode, setHolidayCode] = useState('');
  const [leaves, setLeaves] = useState([]);

  // 7. Salary Advance, Dividends, Payments & Slips
  const [advanceOrders, setAdvanceOrders] = useState([]);

  // New Advance Issuing calculator
  const [newLoanEmp, setNewLoanEmp] = useState('EMP3');
  const [newLoanAmount, setNewLoanAmount] = useState<number>(3000);
  const [newLoanMonths, setNewLoanMonths] = useState<number>(6);
  const [newLoanType, setNewLoanType] = useState('Amortized Advance');

  // Input bindings for adding data models
  // Modal tracking state for org hierarchy
  const [activeOrgModal, setActiveOrgModal] = useState<'dept' | 'section' | 'title' | 'group' | null>(null);
  const [comShowDept, setComShowDept] = useState<boolean>(false);
  const [comShowSection, setComShowSection] = useState<boolean>(false);
  const [commissionSearch, setCommissionSearch] = useState<string>('');
  const [isComColumnFiltersOpen, setIsComColumnFiltersOpen] = useState(false);
  const [comColSearchEmpId, setComColSearchEmpId] = useState('');
  const [comColSearchName, setComColSearchName] = useState('');
  const [comColSearchDept, setComColSearchDept] = useState('');
  const [comColSearchSection, setComColSearchSection] = useState('');
  const [comColSearchBranch, setComColSearchBranch] = useState('');
  const [comColSearchConsumerSales, setComColSearchConsumerSales] = useState('');
  const [comColSearchPurchaseSales, setComColSearchPurchaseSales] = useState('');
  const [comColSearchRate, setComColSearchRate] = useState('');
  const [comColSearchCommission, setComColSearchCommission] = useState('');
  const [comStartDate, setComStartDate] = useState<string>('');
  const [comEndDate, setComEndDate] = useState<string>('');
  const [comViewMode, setComViewMode] = useState<'table' | 'kanban'>('table');
  const [comCurrentPage, setComCurrentPage] = useState(1);
  const [comPageSize, setComPageSize] = useState(5);
  const [dirViewMode, setDirViewMode] = useState<'table' | 'kanban'>('table');
  const [selectedComBranches, setSelectedComBranches] = useState<string[]>(['all']);
  const [comBranchDropdownOpen, setComBranchDropdownOpen] = useState(false);
  const [reportDropdownOpen, setReportDropdownOpen] = useState(false);

  useEffect(() => {
    setComCurrentPage(1);
  }, [
    commissionSearch,
    comStartDate,
    comEndDate,
    comColSearchEmpId,
    comColSearchName,
    comColSearchDept,
    comColSearchSection,
    comColSearchBranch,
    comColSearchConsumerSales,
    comColSearchPurchaseSales,
    comColSearchRate,
    comColSearchCommission,
    selectedComBranches
  ]);
  const comBranches = [
    { id: 'all', labelEn: 'All Branches', labelAr: 'كل الفروع' },
    { id: 'mamar', labelEn: 'Al-Mamar Branch', labelAr: 'فرع الممر' },
    { id: 'theater', labelEn: 'Roman Theater Branch', labelAr: 'فرع المسرح الروماني' },
    { id: 'zaghloul', labelEn: 'Saad Zaghloul Branch', labelAr: 'فرع سعد زغلول' },
  ];
  const handleComBranchToggle = (branchId: string) => {
    if (branchId === 'all') {
      setSelectedComBranches(['all']);
    } else {
      let updated = [...selectedComBranches];
      if (updated.includes('all')) {
        updated = updated.filter(id => id !== 'all');
      }
      if (updated.includes(branchId)) {
        updated = updated.filter(id => id !== branchId);
      } else {
        updated.push(branchId);
      }
      if (updated.length === 0) {
        updated = ['all'];
      }
      setSelectedComBranches(updated);
    }
  };
  const [editingItem, setEditingItem] = useState<{
    type: 'dept' | 'section' | 'title' | 'group';
    id: string;
  } | null>(null);

  // 1. Adding Dept
  const [addDeptEn, setAddDeptEn] = useState('');
  const [addDeptAr, setAddDeptAr] = useState('');
  const [addDeptMgr, setAddDeptMgr] = useState('');
  // 2. Adding Section
  const [addSectDept, setAddSectDept] = useState('D1');
  const [addSectEn, setAddSectEn] = useState('');
  const [addSectAr, setAddSectAr] = useState('');
  // 3. Adding Title
  const [addTitleEn, setAddTitleEn] = useState('');
  const [addTitleAr, setAddTitleAr] = useState('');
  const [addTitleGrade, setAddTitleGrade] = useState('A');
  // 4. Adding Group
  const [addGroupEn, setAddGroupEn] = useState('');
  const [addGroupAr, setAddGroupAr] = useState('');
  const [addGroupColor, setAddGroupColor] = useState('bg-blue-500');
  // 5. Adding Profile
  const [addEmpNameEn, setAddEmpNameEn] = useState('');
  const [addEmpNameAr, setAddEmpNameAr] = useState('');
  const [addEmpEmail, setAddEmpEmail] = useState('');
  const [addEmpSalary, setAddEmpSalary] = useState<number>(5000);
  const [addEmpDept, setAddEmpDept] = useState('D1');
  const [addEmpSect, setAddEmpSect] = useState('S1');
  const [addEmpGroup, setAddEmpGroup] = useState('G1');
  const [addEmpRoleAr, setAddEmpRoleAr] = useState('');
  const [addEmpRoleEn, setAddEmpRoleEn] = useState('');
  const [addEmpShift, setAddEmpShift] = useState('SFT1');

  // Shifts presets form and interaction states
  const [activeShiftModal, setActiveShiftModal] = useState<boolean>(false);
  const [editingShiftPreset, setEditingShiftPreset] = useState<ShiftPreset | null>(null);
  const [shiftPresetName, setShiftPresetName] = useState('');
  const [shiftOtMode, setShiftOtMode] = useState<ShiftOtSettings['mode']>('monthly_hours');
  const [shiftLateValue, setShiftLateValue] = useState(1);
  const [shiftOtValue, setShiftOtValue] = useState(1.5);
  const [shiftLateAfterMinutes, setShiftLateAfterMinutes] = useState(15);
  const [shiftOtAfterMinutes, setShiftOtAfterMinutes] = useState(30);
  const [shiftPresetPeriodsCount, setShiftPresetPeriodsCount] = useState<number>(1);
  const [shiftPresetDaysLocked, setShiftPresetDaysLocked] = useState<Record<string, boolean>>({
    sun: false, mon: false, tue: false, wed: false, thu: false, fri: true, sat: true
  });
  const [shiftPresetHours, setShiftPresetHours] = useState<Record<string, { p1In: string, p1Out: string, p2In: string, p2Out: string, p3In: string, p3Out: string }>>({
    sun: { p1In: '09:00', p1Out: '17:00', p2In: '17:00', p2Out: '21:00', p3In: '21:00', p3Out: '03:00' },
    mon: { p1In: '09:00', p1Out: '17:00', p2In: '17:00', p2Out: '21:00', p3In: '21:00', p3Out: '03:00' },
    tue: { p1In: '09:00', p1Out: '17:00', p2In: '17:00', p2Out: '21:00', p3In: '21:00', p3Out: '03:00' },
    wed: { p1In: '09:00', p1Out: '17:00', p2In: '17:00', p2Out: '21:00', p3In: '21:00', p3Out: '03:00' },
    thu: { p1In: '09:00', p1Out: '17:00', p2In: '17:00', p2Out: '21:00', p3In: '21:00', p3Out: '03:00' },
    fri: { p1In: '09:00', p1Out: '17:00', p2In: '17:00', p2Out: '21:00', p3In: '21:00', p3Out: '03:00' },
    sat: { p1In: '09:00', p1Out: '17:00', p2In: '17:00', p2Out: '21:00', p3In: '21:00', p3Out: '03:00' },
  });

  // Financial allowances/deductions settings state (Turso via /hr/allowance-items & deduction-items)
  const [financialSettings, setFinancialSettings] = useState<FinancialSettingItem[]>([]);
  const [finSaving, setFinSaving] = useState(false);
  const [orgSaving, setOrgSaving] = useState(false);
  const [leaveSaving, setLeaveSaving] = useState(false);

  const [activeFinModal, setActiveFinModal] = useState<boolean>(false);
  const [editingFinItem, setEditingFinItem] = useState<{ id: string } | null>(null);
  const [finModalMode, setFinModalMode] = useState<'all' | 'fixedDeduction'>('all');

  const [finType, setFinType] = useState<'Allowance' | 'Deduction'>('Allowance');
  const [finNameAr, setFinNameAr] = useState('');
  const [finAmount, setFinAmount] = useState<number>(150);

  type AttendancePermit = {
    id: string;
    nameAr: string;
    nameEn: string;
    payMode: 'full' | 'unpaid' | 'custom';
    customPayLabelAr?: string;
    customPayLabelEn?: string;
  };
  type IdentityType = { id: string; nameAr: string; nameEn: string; code: string };

  const [attendancePermits, setAttendancePermits] = useState<AttendancePermit[]>([]);
  const [identityTypes, setIdentityTypes] = useState<IdentityType[]>([]);

  const [activePermitModal, setActivePermitModal] = useState(false);
  const [editingPermitId, setEditingPermitId] = useState<string | null>(null);
  const [permitNameAr, setPermitNameAr] = useState('');
  const [permitNameEn, setPermitNameEn] = useState('');
  const [permitPayMode, setPermitPayMode] = useState<'full' | 'unpaid' | 'custom'>('full');
  const [permitCustomAr, setPermitCustomAr] = useState('');
  const [permitCustomEn, setPermitCustomEn] = useState('');

  const [activeIdentityModal, setActiveIdentityModal] = useState(false);
  const [editingIdentityId, setEditingIdentityId] = useState<string | null>(null);
  const [identityNameAr, setIdentityNameAr] = useState('');
  const [identityNameEn, setIdentityNameEn] = useState('');
  const [identityCode, setIdentityCode] = useState('');

  // Toast feedback (must sit above EmployeeRegistrationModal z-[150])
  const [hrToast, setHrToast] = useState<string | null>(null);
  const [hrToastTone, setHrToastTone] = useState<'ok' | 'err'>('ok');
  const hrToastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const empSaveLock = useRef(false);
  const bonusSaveLock = useRef(false);
  const deductSaveLock = useRef(false);
  const triggerHrToast = useCallback((msg: string, tone: 'ok' | 'err' = 'ok') => {
    setHrToastTone(tone);
    setHrToast(msg);
    if (hrToastTimer.current) clearTimeout(hrToastTimer.current);
    hrToastTimer.current = setTimeout(() => setHrToast(null), tone === 'err' ? 6000 : 3500);
  }, []);

  useEffect(() => {
    if (activeMenu !== 'bonus') return;
    let cancelled = false;
    const { year, month } = monthFilterToApi(bonusFilterMonth);
    void (async () => {
      try {
        const rows = await loadStudioBonuses(year, month);
        if (!cancelled) setBonusesList(rows);
      } catch (err) {
        console.error(err);
        if (!cancelled) {
          triggerHrToast(
            lang === 'ar' ? 'تعذر تحميل سجل المكافآت' : 'Could not load bonuses',
            'err',
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeMenu, bonusFilterMonth, lang]);

  useEffect(() => {
    if (activeMenu !== 'deduct') return;
    let cancelled = false;
    const { year, month } = monthFilterToApi(deductFilterMonth);
    void (async () => {
      try {
        const rows = await loadStudioDeductions(year, month);
        if (!cancelled) setDeductionsList(rows);
      } catch (err) {
        console.error(err);
        if (!cancelled) {
          triggerHrToast(
            lang === 'ar' ? 'تعذر تحميل سجل الخصومات' : 'Could not load deductions',
            'err',
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeMenu, deductFilterMonth, lang]);

  useEffect(() => {
    if (!staff.length) return;
    setNewBonusEmp((prev) => (prev && staff.some((s) => s.id === prev) ? prev : staff[0].id));
    setNewDeductEmp((prev) => (prev && staff.some((s) => s.id === prev) ? prev : staff[0].id));
  }, [staff]);

  // Start Edit Operations
  const startEditDept = (dept: Department) => {
    setAddDeptEn(dept.nameEn);
    setAddDeptAr(dept.nameAr);
    setAddDeptMgr(dept.managerEn === 'Undecided' || dept.managerEn === 'غير معين' ? '' : dept.managerEn);
    setEditingItem({ type: 'dept', id: dept.id });
    setActiveOrgModal('dept');
  };

  const startEditSection = (sect: Section) => {
    setAddSectDept(sect.deptId);
    setAddSectEn(sect.nameEn);
    setAddSectAr(sect.nameAr);
    setEditingItem({ type: 'section', id: sect.id });
    setActiveOrgModal('section');
  };

  const startEditTitle = (jt: JobTitle) => {
    setAddTitleEn(jt.titleEn);
    setAddTitleAr(jt.titleAr);
    setAddTitleGrade(jt.grade);
    setEditingItem({ type: 'title', id: jt.id });
    setActiveOrgModal('title');
  };

  const startEditGroup = (grp: EmployeeGroup) => {
    setAddGroupEn(grp.nameEn);
    setAddGroupAr(grp.nameAr);
    setAddGroupColor(grp.color);
    setEditingItem({ type: 'group', id: grp.id });
    setActiveOrgModal('group');
  };

  // Delete Operations (persist to Turso API)
  const handleDeleteDept = async (id: string) => {
    const isLinkedToStaff = staff.some(s => s.departmentId === id);
    const isLinkedToSection = sections.some(sec => sec.deptId === id);
    if (isLinkedToStaff || isLinkedToSection) {
      triggerHrToast(
        lang === 'ar' 
          ? 'لا يمكن حذف الإدارة لوجود أقسام فرعية أو موظفين مرتبطين بها!' 
          : 'Cannot delete Department: section dependencies or registered employees exist!'
      );
      return;
    }
    const ok = await confirmDelete(
      lang === 'ar' ? 'هل أنت متأكد من حذف هذه الإدارة؟' : 'Are you sure you want to delete this department?',
      { isAr: lang === 'ar' },
    );
    if (!ok) return;
    try {
      await removeDepartment(id);
      setDepartments(departments.filter(d => d.id !== id));
      triggerHrToast(lang === 'ar' ? 'تم الحذف بنجاح' : 'Deleted successfully');
    } catch (e) {
      triggerHrToast(e instanceof Error ? e.message : 'Delete failed');
    }
  };

  const handleDeleteSection = async (id: string) => {
    const isLinked = staff.some(s => s.sectionId === id);
    if (isLinked) {
      triggerHrToast(
        lang === 'ar' 
          ? 'لا يمكن حذف القسم لوجود موظفين مرتبطين به!' 
          : 'Cannot delete Section: associated staff members exist!'
      );
      return;
    }
    const ok = await confirmDelete(
      lang === 'ar' ? 'هل أنت متأكد من حذف هذا القسم؟' : 'Are you sure you want to delete this section?',
      { isAr: lang === 'ar' },
    );
    if (!ok) return;
    try {
      await removeSection(id);
      setSections(sections.filter(s => s.id !== id));
      triggerHrToast(lang === 'ar' ? 'تم الحذف بنجاح' : 'Deleted successfully');
    } catch (e) {
      triggerHrToast(e instanceof Error ? e.message : 'Delete failed');
    }
  };

  const handleDeleteJobTitle = async (id: string) => {
    const jt = jobTitles.find(j => j.id === id);
    if (jt) {
      const isLinked = staff.some(s => s.role === jt.titleEn || s.roleAr === jt.titleAr);
      if (isLinked) {
        triggerHrToast(
          lang === 'ar' 
            ? 'لا يمكن حذف المسمى الوظيفي لوجود موظف يشغل هذه الوظيفة!' 
            : 'Cannot delete Job Title: active staff members hold this title!'
        );
        return;
      }
    }
    const ok = await confirmDelete(
      lang === 'ar' ? 'هل أنت متأكد من حذف هذا المسمى الوظيفي؟' : 'Are you sure you want to delete this job title?',
      { isAr: lang === 'ar' },
    );
    if (!ok) return;
    try {
      await removeJobTitle(id);
      setJobTitles(jobTitles.filter(j => j.id !== id));
      triggerHrToast(lang === 'ar' ? 'تم الحذف بنجاح' : 'Deleted successfully');
    } catch (e) {
      triggerHrToast(e instanceof Error ? e.message : 'Delete failed');
    }
  };

  const handleDeleteGroup = async (id: string) => {
    const isLinked = staff.some(s => s.groupId === id);
    if (isLinked) {
      triggerHrToast(
        lang === 'ar' 
          ? 'لا يمكن حذف فئة الموظفين لوجود موظفين مسجلين بها!' 
          : 'Cannot delete group: registered employees exist in this segment!'
      );
      return;
    }
    const ok = await confirmDelete(
      lang === 'ar' ? 'هل أنت متأكد من حذف مجموعة الموظفين؟' : 'Are you sure you want to delete this employee group?',
      { isAr: lang === 'ar' },
    );
    if (!ok) return;
    try {
      await removeEmployeeGroup(id);
      setEmployeeGroups(employeeGroups.filter(g => g.id !== id));
      triggerHrToast(lang === 'ar' ? 'تم الحذف بنجاح' : 'Deleted successfully');
    } catch (e) {
      triggerHrToast(e instanceof Error ? e.message : 'Delete failed');
    }
  };
  // Financial system configuration handlers — persist to Turso
  const handleSaveFinItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!finNameAr.trim() || finSaving) return;
    const resolvedType = finModalMode === 'fixedDeduction' ? 'Deduction' : finType;
    const name = finNameAr.trim();
    const body = { name, default_amount: finAmount };
    const api = resolvedType === 'Allowance' ? allowanceItemsApi : deductionItemsApi;
    setFinSaving(true);
    try {
      const saved = editingFinItem
        ? await api.update(editingFinItem.id, body)
        : await api.create(body);
      const mapped = catalogToFinancial(saved, resolvedType);
      setFinancialSettings((prev) => {
        const without = prev.filter((item) => item.id !== mapped.id);
        if (editingFinItem) {
          return prev.map((item) => (item.id === editingFinItem.id ? mapped : item));
        }
        return [mapped, ...without];
      });
      triggerHrToast(
        finModalMode === 'fixedDeduction'
          ? (lang === 'ar'
              ? editingFinItem
                ? 'تم تعديل الاستقطاع الثابت وحفظه'
                : 'تم الاضافة بنجاح'
              : editingFinItem
                ? 'Saved successfully'
                : 'Added successfully')
          : (lang === 'ar'
              ? editingFinItem
                ? 'تم تعديل البند المالي وحفظه'
                : 'تم الاضافة بنجاح'
              : editingFinItem
                ? 'Saved successfully'
                : 'Added successfully'),
      );
      setFinNameAr('');
      setFinAmount(150);
      setEditingFinItem(null);
      setFinModalMode('all');
      setActiveFinModal(false);
    } catch (err) {
      triggerHrToast(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setFinSaving(false);
    }
  };

  const startEditFin = (item: FinancialSettingItem) => {
    setFinModalMode('all');
    setFinType(item.type);
    setFinNameAr(item.nameAr || item.nameEn);
    setFinAmount(item.amount);
    setEditingFinItem({ id: item.id });
    setActiveFinModal(true);
  };

  const handleDeleteFin = async (id: string) => {
    const row = financialSettings.find((item) => item.id === id);
    if (!row) return;
    const ok = await confirmDelete(
      lang === 'ar' ? 'هل أنت متأكد من حذف هذا البند المالي؟' : 'Are you sure you want to delete this financial item?',
      { isAr: lang === 'ar' },
    );
    if (!ok) return;
    const api = row.type === 'Allowance' ? allowanceItemsApi : deductionItemsApi;
    try {
      await api.remove(id);
      setFinancialSettings((prev) => prev.filter((item) => item.id !== id));
      triggerHrToast(lang === 'ar' ? 'تم الحذف بنجاح' : 'Deleted successfully');
    } catch (err) {
      triggerHrToast(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const openFixedDeductionModal = (item?: { id: string; nameEn: string; nameAr: string; amount: number }) => {
    setFinModalMode('fixedDeduction');
    setFinType('Deduction');
    if (item) {
      setFinNameAr(item.nameAr || item.nameEn);
      setFinAmount(item.amount);
      setEditingFinItem({ id: item.id });
    } else {
      setFinNameAr('');
      setFinAmount(150);
      setEditingFinItem(null);
    }
    setActiveFinModal(true);
  };

  const permitPayLabel = (row: AttendancePermit) => {
    if (row.payMode === 'full') return lang === 'ar' ? 'بأجر كامل' : 'Full pay';
    if (row.payMode === 'unpaid') return lang === 'ar' ? 'بدون أجر' : 'Unpaid';
    return lang === 'ar'
      ? (row.customPayLabelAr || 'بأجر مخصص')
      : (row.customPayLabelEn || 'Custom pay');
  };

  const permitDotClass = (mode: AttendancePermit['payMode']) =>
    mode === 'full' ? 'bg-emerald-500' : mode === 'unpaid' ? 'bg-rose-500' : 'bg-amber-500';

  const handleSavePermit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!permitNameAr.trim() || orgSaving) return;
    const name = permitNameAr.trim();
    const customLabel =
      permitPayMode === 'custom'
        ? permitCustomAr.trim() || permitCustomEn.trim() || 'بأجر مخصص'
        : '';
    setOrgSaving(true);
    try {
      const saved = editingPermitId
        ? await attendancePermitTypesApi.update(editingPermitId, {
            name,
            pay_mode: permitPayMode,
            custom_pay_label: customLabel,
          })
        : await attendancePermitTypesApi.create({
            name,
            pay_mode: permitPayMode,
            custom_pay_label: customLabel,
          });
      const mapped: AttendancePermit = {
        id: saved.id,
        nameAr: saved.name,
        nameEn: saved.name,
        payMode: (saved.pay_mode === 'unpaid' || saved.pay_mode === 'custom'
          ? saved.pay_mode
          : 'full') as 'full' | 'unpaid' | 'custom',
        customPayLabelAr: saved.custom_pay_label || undefined,
        customPayLabelEn: saved.custom_pay_label || undefined,
      };
      setAttendancePermits((prev) =>
        editingPermitId
          ? prev.map((row) => (row.id === editingPermitId ? mapped : row))
          : [mapped, ...prev.filter((row) => row.id !== mapped.id)],
      );
      triggerHrToast(
        lang === 'ar' ? 'تم الاضافة بنجاح' : 'Added successfully',
      );
      setActivePermitModal(false);
      setEditingPermitId(null);
      setPermitNameAr('');
      setPermitNameEn('');
      setPermitPayMode('full');
      setPermitCustomAr('');
      setPermitCustomEn('');
    } catch (err) {
      triggerHrToast(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setOrgSaving(false);
    }
  };

  const startEditPermit = (row: AttendancePermit) => {
    setEditingPermitId(row.id);
    setPermitNameAr(row.nameAr);
    setPermitNameEn(row.nameEn);
    setPermitPayMode(row.payMode);
    setPermitCustomAr(row.customPayLabelAr || '');
    setPermitCustomEn(row.customPayLabelEn || '');
    setActivePermitModal(true);
  };

  const handleDeletePermit = async (id: string) => {
    const ok = await confirmDelete(
      lang === 'ar' ? 'هل أنت متأكد من حذف إذن الانصراف؟' : 'Are you sure you want to delete this attendance permit?',
      { isAr: lang === 'ar' },
    );
    if (!ok) return;
    try {
      await attendancePermitTypesApi.remove(id);
      setAttendancePermits((prev) => prev.filter((row) => row.id !== id));
      triggerHrToast(
        lang === 'ar' ? 'تم الحذف بنجاح' : 'Deleted successfully',
      );
    } catch (err) {
      triggerHrToast(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const handleSaveIdentity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identityNameAr.trim() || orgSaving) return;
    const name = identityNameAr.trim();
    const code = (identityCode.trim() || 'ID').toUpperCase();
    setOrgSaving(true);
    try {
      const saved = editingIdentityId
        ? await identityDocumentTypesApi.update(editingIdentityId, { name })
        : await identityDocumentTypesApi.create({ name, code });
      const mapped: IdentityType = {
        id: saved.id,
        nameAr: saved.name,
        nameEn: saved.name,
        code: saved.code || code,
      };
      setIdentityTypes((prev) =>
        editingIdentityId
          ? prev.map((row) => (row.id === editingIdentityId ? mapped : row))
          : [mapped, ...prev.filter((row) => row.id !== mapped.id)],
      );
      triggerHrToast(
        lang === 'ar' ? 'تم الاضافة بنجاح' : 'Added successfully',
      );
      setActiveIdentityModal(false);
      setEditingIdentityId(null);
      setIdentityNameAr('');
      setIdentityNameEn('');
      setIdentityCode('');
    } catch (err) {
      triggerHrToast(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setOrgSaving(false);
    }
  };

  const startEditIdentity = (row: IdentityType) => {
    setEditingIdentityId(row.id);
    setIdentityNameAr(row.nameAr);
    setIdentityNameEn(row.nameEn);
    setIdentityCode(row.code);
    setActiveIdentityModal(true);
  };

  const handleDeleteIdentity = async (id: string) => {
    const ok = await confirmDelete(
      lang === 'ar' ? 'هل أنت متأكد من حذف نوع الهوية؟' : 'Are you sure you want to delete this identity type?',
      { isAr: lang === 'ar' },
    );
    if (!ok) return;
    try {
      await identityDocumentTypesApi.remove(id);
      setIdentityTypes((prev) => prev.filter((row) => row.id !== id));
      triggerHrToast(
        lang === 'ar' ? 'تم الحذف بنجاح' : 'Deleted successfully',
      );
    } catch (err) {
      triggerHrToast(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  // Holidays system configuration handlers
  const leavePayLabel = (row: LeaveTypeCatalog) => {
    if (row.payType === 'unpaid') return lang === 'ar' ? 'بدون أجر' : 'Unpaid';
    if (row.payType === 'custom') {
      return lang === 'ar'
        ? `بأجر مخصص (${row.customPayRate}% من الأجر الطبيعي)`
        : `Custom Pay (${row.customPayRate}% of normal pay)`;
    }
    return lang === 'ar' ? 'بأجر كامل' : 'Full Pay';
  };
  const leaveDotClass = (payType: LeaveTypeCatalog['payType']) =>
    payType === 'unpaid' ? 'bg-rose-500' : payType === 'custom' ? 'bg-amber-500' : 'bg-emerald-500';

  const handleSaveHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!holidayNameAr.trim() || leaveSaving) return;
    const name = holidayNameAr.trim();
    const code = holidayCode.trim() || undefined;
    setLeaveSaving(true);
    try {
      const saved = editingHolidayItem
        ? await leaveTypesApi.update(editingHolidayItem.id, { name })
        : await leaveTypesApi.create({ name, code });
      const mapped: LeaveTypeCatalog = {
        ...catalogToLeaveType(saved),
        payType: holidayPayType,
        customPayRate:
          holidayPayType === 'custom' ? holidayCustomPayRate : holidayPayType === 'full' ? 100 : 0,
        code: saved.code || holidayCode.trim(),
        nameAr: name,
        nameEn: (holidayNameEn || name).trim(),
      };
      setLeaveTypeCatalog((prev) =>
        editingHolidayItem
          ? prev.map((item) => (item.id === editingHolidayItem.id ? mapped : item))
          : [mapped, ...prev.filter((item) => item.id !== mapped.id)],
      );
      triggerHrToast(
        lang === 'ar'
          ? editingHolidayItem
            ? 'تم تعديل نوع الإجازة وحفظه'
            : 'تم الاضافة بنجاح'
          : editingHolidayItem
            ? 'Saved successfully'
            : 'Added successfully',
      );
      setHolidayNameAr('');
      setHolidayNameEn('');
      setHolidayPayType('full');
      setHolidayCustomPayRate(50);
      setHolidayCode('');
      setEditingHolidayItem(null);
      setActiveHolidayModal(false);
    } catch (err) {
      triggerHrToast(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setLeaveSaving(false);
    }
  };

  const startEditHoliday = (item: LeaveTypeCatalog) => {
    setHolidayNameEn(item.nameEn);
    setHolidayNameAr(item.nameAr);
    setHolidayPayType(item.payType);
    setHolidayCustomPayRate(item.customPayRate || 50);
    setHolidayCode(item.code || '');
    setEditingHolidayItem({ id: item.id });
    setActiveHolidayModal(true);
  };

  const handleDeleteHoliday = async (id: string) => {
    const ok = await confirmDelete(
      lang === 'ar' ? 'هل أنت متأكد من حذف نوع الإجازة؟' : 'Are you sure you want to delete this leave type?',
      { isAr: lang === 'ar' },
    );
    if (!ok) return;
    try {
      await leaveTypesApi.remove(id);
      setLeaveTypeCatalog((prev) => prev.filter((item) => item.id !== id));
      triggerHrToast(lang === 'ar' ? 'تم الحذف بنجاح' : 'Deleted successfully');
    } catch (err) {
      triggerHrToast(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  // Shift presets system configuration handlers
  const handleSaveShiftPreset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shiftPresetName.trim() || shiftSaveLock.current) return;
    const name = shiftPresetName.trim();
    const otSettings: ShiftOtSettings = {
      mode: shiftOtMode,
      lateValue: shiftLateValue,
      otValue: shiftOtValue,
      lateAfterMinutes: shiftLateAfterMinutes,
      otAfterMinutes: shiftOtAfterMinutes,
    };
    shiftSaveLock.current = true;
    try {
      const saved = await saveShiftToApi({
        id: editingShiftPreset?.id,
        name,
        periodsCount: shiftPresetPeriodsCount,
        daysLocked: { ...shiftPresetDaysLocked },
        hours: JSON.parse(JSON.stringify(shiftPresetHours)),
        otSettings,
      });
      setShifts((prev) => {
        if (editingShiftPreset) {
          return prev.map((item) => (item.id === editingShiftPreset.id ? { ...item, ...saved } : item));
        }
        return [...prev.filter((s) => s.id !== saved.id), saved as ShiftPreset];
      });
      triggerHrToast(
        editingShiftPreset
          ? (lang === 'ar' ? 'تم الحفظ بنجاح' : 'Saved successfully')
          : (lang === 'ar' ? 'تم الاضافة بنجاح' : 'Added successfully'),
      );
      setShiftPresetName('');
      setShiftOtMode('monthly_hours');
      setShiftLateValue(1);
      setShiftOtValue(1.5);
      setShiftLateAfterMinutes(15);
      setShiftOtAfterMinutes(30);
      setShiftPresetPeriodsCount(1);
      setShiftPresetDaysLocked({ sun: false, mon: false, tue: false, wed: false, thu: false, fri: true, sat: true });
      setEditingShiftPreset(null);
      setActiveShiftModal(false);
    } catch (err) {
      triggerHrToast(err instanceof Error ? err.message : (lang === 'ar' ? 'تعذر حفظ الوردية' : 'Could not save shift'), 'err');
    } finally {
      shiftSaveLock.current = false;
    }
  };

  const startEditShiftPreset = (item: ShiftPreset) => {
    setShiftPresetName(lang === 'ar' ? item.nameAr : item.nameEn);
    setShiftPresetPeriodsCount(item.periodsCount);
    setShiftPresetDaysLocked({ ...item.daysLocked });
    setShiftPresetHours(JSON.parse(JSON.stringify(item.hours)));
    const ot = item.otSettings || DEFAULT_SHIFT_OT;
    setShiftOtMode(ot.mode);
    setShiftLateValue(ot.lateValue);
    setShiftOtValue(ot.otValue);
    setShiftLateAfterMinutes(ot.lateAfterMinutes);
    setShiftOtAfterMinutes(ot.otAfterMinutes);
    setEditingShiftPreset(item);
    setActiveShiftModal(true);
  };

  const handleDeleteShiftPreset = async (id: string) => {
    if (shifts.length <= 1) {
      triggerHrToast(lang === 'ar' ? 'يجب الإبقاء على وردية واحدة على الأقل بالمنشأة' : 'At least one active shift must be maintained.', 'err');
      return;
    }
    const ok = await confirmDelete(
      lang === 'ar' ? 'هل أنت متأكد من حذف هذه الوردية؟' : 'Are you sure you want to delete this shift?',
      { isAr: lang === 'ar' },
    );
    if (!ok) return;
    try {
      await removeShiftFromApi(id);
      const remShifts = shifts.filter(item => item.id !== id);
      setShifts(remShifts);
      const firstRemainingShift = remShifts[0];
      if (firstRemainingShift) {
        setStaff(prev => prev.map(emp => {
          if (emp.shiftId === id) {
            return { ...emp, shiftId: firstRemainingShift.id };
          }
          return emp;
        }));
      }
      triggerHrToast(lang === 'ar' ? 'تم الحذف بنجاح' : 'Deleted successfully');
    } catch (err) {
      triggerHrToast(err instanceof Error ? err.message : (lang === 'ar' ? 'تعذر حذف الوردية' : 'Could not delete shift'), 'err');
    }
  };

  // Submit Operations — persist org hierarchy to Turso via API
  const handleCreateDept = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = (addDeptAr || addDeptEn || '').trim();
    if (!name || orgSaving) return;
    const manager = addDeptMgr || (lang === 'ar' ? 'غير معين' : 'Undecided');
    setOrgSaving(true);
    try {
      const saved = await saveDepartment({
        id: editingItem?.type === 'dept' ? editingItem.id : undefined,
        name,
        manager_name: manager,
      });
      // Optimistic local update — full org reload after save caused 504 storms on Fly.
      setDepartments((prev) =>
        editingItem?.type === 'dept'
          ? prev.map((d) => (d.id === saved.id ? saved : d))
          : [saved, ...prev.filter((d) => d.id !== saved.id)],
      );
      triggerHrToast(
        lang === 'ar'
          ? 'تم الاضافة بنجاح'
          : 'Added successfully',
      );
      setAddDeptEn('');
      setAddDeptAr('');
      setAddDeptMgr('');
      setEditingItem(null);
      setActiveOrgModal(null);
    } catch (err) {
      triggerHrToast(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setOrgSaving(false);
    }
  };
  const handleCreateSection = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = (addSectAr || addSectEn || '').trim();
    if (!name || !addSectDept || orgSaving) return;
    setOrgSaving(true);
    try {
      const saved = await saveSection({
        id: editingItem?.type === 'section' ? editingItem.id : undefined,
        department_id: addSectDept,
        name,
      });
      setSections((prev) => {
        const row = { ...saved, deptId: addSectDept };
        if (editingItem?.type === 'section') {
          return prev.map((s) => (s.id === saved.id ? row : s));
        }
        return [row, ...prev.filter((s) => s.id !== saved.id)];
      });
      triggerHrToast(
        lang === 'ar'
          ? editingItem?.type === 'section'
            ? 'تم تعديل القسم بنجاح'
            : 'تم إضافة القسم الفرعي بنجاح'
          : editingItem?.type === 'section'
            ? 'Section updated successfully!'
            : 'New sub-department section added!',
      );
      setAddSectEn('');
      setAddSectAr('');
      setEditingItem(null);
      setActiveOrgModal(null);
    } catch (err) {
      triggerHrToast(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setOrgSaving(false);
    }
  };

  const handleCreateTitle = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = (addTitleAr || addTitleEn || '').trim();
    if (!name || orgSaving) return;
    setOrgSaving(true);
    try {
      const saved = await saveJobTitle({
        id: editingItem?.type === 'title' ? editingItem.id : undefined,
        name,
        job_level: addTitleGrade || 'B',
      });
      setJobTitles((prev) =>
        editingItem?.type === 'title'
          ? prev.map((j) => (j.id === saved.id ? saved : j))
          : [saved, ...prev.filter((j) => j.id !== saved.id)],
      );
      triggerHrToast(
        lang === 'ar'
          ? editingItem?.type === 'title'
            ? 'تم تعديل المسمى الوظيفي بنجاح'
            : 'تم حفظ المسمى الوظيفي الجديد'
          : editingItem?.type === 'title'
            ? 'Job Title updated successfully!'
            : 'New Job Title registered successfully!',
      );
      setAddTitleEn('');
      setAddTitleAr('');
      setEditingItem(null);
      setActiveOrgModal(null);
    } catch (err) {
      triggerHrToast(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setOrgSaving(false);
    }
  };
  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = (addGroupAr || addGroupEn || '').trim();
    if (!name || orgSaving) return;
    setOrgSaving(true);
    try {
      const saved = await saveEmployeeGroup({
        id: editingItem?.type === 'group' ? editingItem.id : undefined,
        name,
        color: addGroupColor || 'bg-blue-500',
      });
      setEmployeeGroups((prev) => {
        if (editingItem?.type === 'group') {
          return prev.map((g) => (g.id === saved.id ? saved : g));
        }
        return [saved, ...prev.filter((g) => g.id !== saved.id)];
      });
      triggerHrToast(
        lang === 'ar'
          ? editingItem?.type === 'group'
            ? 'تم تعديل مجموعة الموظفين وحفظها'
            : 'تم الاضافة بنجاح'
          : editingItem?.type === 'group'
            ? 'Saved successfully'
            : 'Added successfully',
      );
      setAddGroupEn('');
      setAddGroupAr('');
      setAddGroupColor('bg-blue-500');
      setEditingItem(null);
      setActiveOrgModal(null);
    } catch (err) {
      triggerHrToast(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setOrgSaving(false);
    }
  };
  const handleAddAllowanceToForm = () => {
    if (!newAlwTypeAr && !newAlwTypeEn) return;
    const amount = Number(newAlwAmount) || 0;
    if (amount <= 0) return;
    const newAlw: EmployeeAllowance = {
      id: `alw_${Date.now()}`,
      nameAr: newAlwTypeAr || newAlwTypeEn,
      nameEn: newAlwTypeEn || newAlwTypeAr,
      amount
    };
    setEmpFormAllowances([newAlw, ...empFormAllowances]);
    setNewAlwTypeAr('');
    setNewAlwTypeEn('');
    setNewAlwAmount(0);
  };

  const handleRemoveAllowanceFromForm = (id: string) => {
    setEmpFormAllowances(empFormAllowances.filter(a => a.id !== id));
  };

  /** Studio onSave → Turso ERP employees API */
  const handleSaveEmployee = async (payload: any) => {
    if (!payload || empSaveLock.current) return;
    const nameAr = payload.nameAr || payload.name || '';
    const nameEn = payload.nameEn || payload.name || nameAr;
    const fullName = (nameAr || nameEn || '').trim();
    if (!fullName) {
      triggerHrToast(lang === 'ar' ? 'الاسم مطلوب' : 'Name is required', 'err');
      return;
    }

    empSaveLock.current = true;
    try {
      const empCode = String(payload.code || payload.employee_code || payload.employeeCode || '').trim() || nextEmployeeCode();
      const saved = await saveStaffToApi({
        id: editingEmpId || undefined,
        full_name: fullName,
        email: payload.email || '',
        phone: payload.phone || payload.primary_mobile || '',
        employee_code: empCode || null,
        department_id: payload.departmentId || null,
        hr_section_id: payload.sectionId || null,
        work_shift_id: payload.shiftId || null,
        employee_group_id: payload.groupId || null,
        hire_date: payload.hireDate || null,
        hire_salary: Number(payload.hiringSalary) || 0,
        basic_salary: Number(payload.baseSalary ?? payload.hiringSalary) || 0,
        uses_system: !!payload.isSystemUser,
        username: payload.isSystemUser ? payload.username : undefined,
        password: payload.isSystemUser ? payload.password : undefined,
        extra_data: {
          nameAr,
          nameEn,
          code: empCode,
          role: payload.role || payload.roleAr || '',
          roleAr: payload.roleAr || payload.role || '',
          groupId: payload.groupId || '',
          allowanceValue: payload.allowanceValue ?? payload.bonusValue ?? 0,
          bonusValue: payload.bonusValue ?? 0,
          deductValue: payload.deductValue ?? 0,
          allowances: payload.allowances || [],
          fixedAllowances: payload.fixedAllowances || [],
          fixedDeductions: payload.fixedDeductions || [],
          managerAr: payload.managerAr || '',
          grade: payload.grade || '',
          costCenterAr: payload.costCenterAr || '',
          workType: payload.workType || '',
          address: payload.address || '',
          idType: payload.idType || '',
          idNumber: payload.idNumber || '',
          notes: payload.notes || '',
          phone: payload.phone || payload.primary_mobile || '',
          bankNameAr: payload.bankNameAr || '',
          bankNameEn: payload.bankNameEn || payload.bankNameAr || '',
          bankAccountNum: payload.bankAccountNum || '',
          bankIban: payload.bankIban || '',
          bankBranchAr: payload.bankBranchAr || '',
          bankBranchEn: payload.bankBranchEn || payload.bankBranchAr || '',
          assignedBranches: payload.assignedBranches || [],
          commType: payload.commType || 'None',
          commRate: Number(payload.commRate) || 0,
          commMinSales: Number(payload.commMinSales) || 0,
          insNumber: payload.insNumber || '',
          insSubDate: payload.insSubDate || '',
          insWage: Number(payload.insWage) || 0,
          insTotalDue: Number(payload.insTotalDue) || 0,
          insEmpAmount: Number(payload.insEmpAmount) || 0,
          insCompAmount: Number(payload.insCompAmount) || 0,
          insRateEmp: Number(payload.insRateEmp) || 0,
          insRateComp: Number(payload.insRateComp) || 0,
          permissionGroup: payload.permissionGroup || '',
          documents: payload.documents || [],
          hiringSalary: Number(payload.hiringSalary) || 0,
          baseSalary: Number(payload.baseSalary ?? payload.hiringSalary) || 0,
        },
      });

      const mapped: EmployeeExt = {
        ...(staff.find((s) => s.id === saved.id) || {}),
        ...saved,
        code: empCode || saved.code || '',
        name: fullName,
        nameEn: nameEn || fullName,
        nameAr: nameAr || fullName,
        role: payload.role || payload.roleAr || saved.role || 'Officer Staff',
        roleAr: payload.roleAr || payload.role || saved.roleAr || 'موظف',
        departmentId: payload.departmentId || saved.departmentId || '',
        sectionId: payload.sectionId || saved.sectionId || '',
        groupId: payload.groupId || '',
        shiftId: payload.shiftId || saved.shiftId || '',
        baseSalary: payload.baseSalary ?? payload.hiringSalary ?? saved.baseSalary ?? 0,
        hiringSalary: payload.hiringSalary ?? saved.hiringSalary ?? 0,
        allowanceValue: payload.allowanceValue ?? payload.bonusValue ?? 0,
        bonusValue: payload.bonusValue ?? 0,
        deductValue: payload.deductValue ?? 0,
        allowances: payload.allowances || [],
        fixedAllowances: payload.fixedAllowances || [],
        fixedDeductions: payload.fixedDeductions || [],
        clockStatus: staff.find((s) => s.id === saved.id)?.clockStatus || saved.clockStatus || 'Absent',
        email: saved.email || payload.email || '',
        phone: payload.phone || payload.primary_mobile || saved.phone || '',
        hireDate: payload.hireDate || saved.hireDate || '',
        managerAr: payload.managerAr || '',
        grade: payload.grade || '',
        costCenterAr: payload.costCenterAr || '',
        workType: payload.workType || '',
        address: payload.address || '',
        idType: payload.idType || '',
        idNumber: payload.idNumber || '',
        notes: payload.notes || '',
        bankNameAr: payload.bankNameAr || '',
        bankNameEn: payload.bankNameEn || payload.bankNameAr || '',
        bankAccountNum: payload.bankAccountNum || '',
        bankIban: payload.bankIban || '',
        bankBranchAr: payload.bankBranchAr || '',
        bankBranchEn: payload.bankBranchEn || payload.bankBranchAr || '',
        assignedBranches: payload.assignedBranches || [],
        commType: payload.commType || 'None',
        commRate: Number(payload.commRate) || 0,
        commMinSales: Number(payload.commMinSales) || 0,
        insNumber: payload.insNumber || '',
        insSubDate: payload.insSubDate || '',
        insWage: Number(payload.insWage) || 0,
        insTotalDue: Number(payload.insTotalDue) || 0,
        insEmpAmount: Number(payload.insEmpAmount) || 0,
        insCompAmount: Number(payload.insCompAmount) || 0,
        permissionGroup: payload.permissionGroup || '',
        documents: payload.documents || [],
        isSystemUser: !!payload.isSystemUser,
        username: payload.username || saved.username || '',
        extra: {
          ...(saved.extra || {}),
          ...(payload || {}),
        },
      } as EmployeeExt;

      if (editingEmpId) {
        setStaff((prev) => prev.map((emp) => (emp.id === editingEmpId ? mapped : emp)));
        triggerHrToast(lang === 'ar' ? 'تم الحفظ بنجاح' : 'Saved successfully');
      } else {
        setStaff((prev) => sortStaffOldestFirst([...prev.filter((s) => s.id !== mapped.id), mapped]));
        triggerHrToast(lang === 'ar' ? 'تم الاضافة بنجاح' : 'Added successfully');
      }
      setIsEmpModalOpen(false);
      setEditingEmpId(null);
    } catch (err) {
      const raw = err instanceof Error ? err.message : '';
      const friendly =
        /email|بريد/i.test(raw)
          ? lang === 'ar'
            ? 'البريد الإلكتروني غير صالح — اتركه فارغاً أو أدخل بريداً إنجليزياً صحيحاً.'
            : 'Invalid email — leave blank or use a valid ASCII email.'
          : raw || (lang === 'ar' ? 'تعذر حفظ الموظف' : 'Could not save employee');
      triggerHrToast(friendly, 'err');
    } finally {
      empSaveLock.current = false;
    }
  };
  const handleRewardTypeChange = (val: string) => {
    setSelectedRewardType(val);
    if (val !== 'custom') {
      const finAlw = financialSettings.find(f => f.id === val);
      if (finAlw) {
        setNewBonusAmount(finAlw.amount);
      } else {
        setNewBonusAmount(250);
      }
    }
  };

  const handleDeductTypeChange = (val: string) => {
    setSelectedDeductType(val);
    if (val !== 'custom') {
      const finDed = financialSettings.find(f => f.id === val);
      if (finDed) {
        setNewDeductAmount(finDed.amount);
      }
    }
  };

  const startEditBonus = (bonus: any) => {
    setEditingBonusId(bonus.id);
    setNewBonusEmp(bonus.empId);
    setNewBonusAmount(bonus.amount);
    setNewBonusReason(bonus.reasonAr === 'حافز أداء استثنائي مسجل' ? '' : bonus.reasonAr);
    setSelectedRewardType('custom');
    setShowRewardModal(true);
  };

  const startEditDeduction = (deduct: any) => {
    setEditingDeductId(deduct.id);
    setNewDeductEmp(deduct.empId);
    setNewDeductAmount(deduct.amount);
    setNewDeductReason(deduct.reasonAr === 'خصم مخالفة إجرائية مسجلة' ? '' : deduct.reasonAr);
    setSelectedDeductType('custom');
    setShowDeductionModal(true);
  };

  const handleAddBonus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newBonusAmount <= 0) return;
    if (!newBonusEmp || !staff.some((s) => s.id === newBonusEmp)) {
      triggerHrToast(lang === 'ar' ? 'برجاء اختيار موظف صالح' : 'Please select a valid employee', 'err');
      return;
    }

    if (editingBonusId) {
      triggerHrToast(
        lang === 'ar'
          ? 'تعديل المكافأة المحفوظة غير متاح حالياً — أضف معاملة جديدة'
          : 'Editing saved bonuses is not available yet — add a new entry',
        'err',
      );
      return;
    }

    let finalReasonEn = '';
    let finalReasonAr = '';

    if (selectedRewardType === 'custom') {
      finalReasonEn = newBonusReason || 'Performance Reward Credit';
      finalReasonAr = newBonusReason || 'حافز أداء استثنائي مسجل';
    } else {
      const finAlw = financialSettings.find((f) => f.id === selectedRewardType);
      if (finAlw) {
        finalReasonEn = finAlw.nameEn + (newBonusReason ? ` (${newBonusReason})` : '');
        finalReasonAr = finAlw.nameAr + (newBonusReason ? ` (${newBonusReason})` : '');
      } else {
        const titleItem = jobTitles.find((t) => t.id === selectedRewardType);
        if (titleItem) {
          finalReasonEn = `Incentive: ${titleItem.titleEn}` + (newBonusReason ? ` (${newBonusReason})` : '');
          finalReasonAr = `حافز أداء: ${titleItem.titleAr}` + (newBonusReason ? ` (${newBonusReason})` : '');
        } else {
          finalReasonEn = newBonusReason || 'Performance Reward Credit';
          finalReasonAr = newBonusReason || 'حافز أداء استثنائي مسجل';
        }
      }
    }

    if (bonusSaveLock.current) return;
    bonusSaveLock.current = true;
    try {
      await persistStudioBonus({
        empId: newBonusEmp,
        amount: newBonusAmount,
        bonusDate,
        selectedRewardType,
        financialSettings,
        reasonEn: finalReasonEn,
        reasonAr: finalReasonAr,
        notes: newBonusReason,
      });
      const { year, month } = monthFilterToApi(bonusFilterMonth);
      const rows = await loadStudioBonuses(year, month);
      setBonusesList(rows);
      setStaff((prev) =>
        prev.map((s) =>
          s.id === newBonusEmp ? { ...s, bonusValue: s.bonusValue + newBonusAmount } : s,
        ),
      );
      setNewBonusAmount(250);
      setNewBonusReason('');
      setSelectedRewardType('custom');
      setEditingBonusId(null);
      setShowRewardModal(false);
      triggerHrToast(lang === 'ar' ? 'تم الاضافة بنجاح' : 'Added successfully');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : lang === 'ar'
            ? 'تعذر حفظ المكافأة'
            : 'Could not save bonus';
      triggerHrToast(msg, 'err');
    } finally {
      bonusSaveLock.current = false;
    }
  };

  const handleAddDeduction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newDeductAmount <= 0) return;
    if (!newDeductEmp || !staff.some((s) => s.id === newDeductEmp)) {
      triggerHrToast(lang === 'ar' ? 'برجاء اختيار موظف صالح' : 'Please select a valid employee', 'err');
      return;
    }

    if (editingDeductId) {
      triggerHrToast(
        lang === 'ar'
          ? 'تعديل الخصم المحفوظ غير متاح حالياً — أضف معاملة جديدة'
          : 'Editing saved deductions is not available yet — add a new entry',
        'err',
      );
      return;
    }

    let finalReasonEn = '';
    let finalReasonAr = '';

    if (selectedDeductType === 'custom') {
      finalReasonEn = newDeductReason || 'Policy Infringement Offence';
      finalReasonAr = newDeductReason || 'خصم مخالفة إجرائية مسجلة';
    } else {
      const finDed = financialSettings.find((f) => f.id === selectedDeductType);
      if (finDed) {
        finalReasonEn = finDed.nameEn + (newDeductReason ? ` (${newDeductReason})` : '');
        finalReasonAr = finDed.nameAr + (newDeductReason ? ` (${newDeductReason})` : '');
      } else {
        finalReasonEn = newDeductReason || 'Policy Infringement Offence';
        finalReasonAr = newDeductReason || 'خصم مخالفة إجرائية مسجلة';
      }
    }

    if (deductSaveLock.current) return;
    deductSaveLock.current = true;
    try {
      await persistStudioDeduction({
        empId: newDeductEmp,
        amount: newDeductAmount,
        deductionDate: deductDate,
        selectedDeductType,
        financialSettings,
        reasonEn: finalReasonEn,
        reasonAr: finalReasonAr,
        notes: newDeductReason,
      });
      const { year, month } = monthFilterToApi(deductFilterMonth);
      const rows = await loadStudioDeductions(year, month);
      setDeductionsList(rows);
      setStaff((prev) =>
        prev.map((s) =>
          s.id === newDeductEmp ? { ...s, deductValue: s.deductValue + newDeductAmount } : s,
        ),
      );
      setNewDeductAmount(100);
      setNewDeductReason('');
      setSelectedDeductType('custom');
      setEditingDeductId(null);
      setShowDeductionModal(false);
      triggerHrToast(lang === 'ar' ? 'تم الاضافة بنجاح' : 'Added successfully');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : lang === 'ar'
            ? 'تعذر حفظ الخصم'
            : 'Could not save deduction';
      triggerHrToast(msg, 'err');
    } finally {
      deductSaveLock.current = false;
    }
  };

  const handleDeleteBonus = async (id: string, empId: string, amount: number) => {
    const ok = await confirmDelete(
      lang === 'ar' ? 'هل أنت متأكد من حذف المكافأة؟' : 'Are you sure you want to delete this bonus?',
      { isAr: lang === 'ar' },
    );
    if (!ok) return;
    try {
      if (isPersistedUuid(id)) {
        await bonusesApi.remove(id);
      }
      setBonusesList((prev) => prev.filter((b) => b.id !== id));
      setStaff((prev) =>
        prev.map((s) =>
          s.id === empId ? { ...s, bonusValue: Math.max(0, s.bonusValue - amount) } : s,
        ),
      );
      triggerHrToast(lang === 'ar' ? 'تم الحذف بنجاح' : 'Deleted successfully');
    } catch (err: unknown) {
      console.error(err);
      triggerHrToast(
        err instanceof Error ? err.message : (lang === 'ar' ? 'تعذر حذف المكافأة' : 'Could not delete bonus'),
        'err',
      );
    }
  };

  const handleDeleteDeduction = async (id: string, empId: string, amount: number) => {
    const ok = await confirmDelete(
      lang === 'ar' ? 'هل أنت متأكد من حذف الخصم؟' : 'Are you sure you want to delete this deduction?',
      { isAr: lang === 'ar' },
    );
    if (!ok) return;
    try {
      if (isPersistedUuid(id)) {
        await deductionsApi.remove(id);
      }
      setDeductionsList((prev) => prev.filter((d) => d.id !== id));
      setStaff((prev) =>
        prev.map((s) =>
          s.id === empId ? { ...s, deductValue: Math.max(0, s.deductValue - amount) } : s,
        ),
      );
      triggerHrToast(lang === 'ar' ? 'تم الحذف بنجاح' : 'Deleted successfully');
    } catch (err: unknown) {
      console.error(err);
      triggerHrToast(
        err instanceof Error ? err.message : (lang === 'ar' ? 'تعذر حذف الخصم' : 'Could not delete deduction'),
        'err',
      );
    }
  };

  const handleAddDisbursal = (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = Number(newDisbursalAmount) || 0;
    if (!newDisbursalEmp) {
      triggerHrToast(lang === 'ar' ? 'برجاء اختيار الموظف أولاً' : 'Please select an employee first!');
      return;
    }
    if (amountNum <= 0) {
      triggerHrToast(lang === 'ar' ? 'برجاء إدخال المبلغ المنصرف' : 'Please enter the disbursal amount!');
      return;
    }

    if (newDisbursalType === 'advance_carried' && !showInstallmentsModal) {
      const sum = installmentsDistribution?.reduce((s, x) => s + x.amount, 0) || 0;
      if (installmentsDistribution && installmentsDistribution.length > 0 && sum === amountNum) {
        setShowInstallmentsModal(true);
        return;
      }

      // Prepare default split of 3 months following current date
      const dist = [];
      const today = new Date(newDisbursalDate || '2026-11-29');
      for (let i = 1; i <= 3; i++) {
        const nextMonth = new Date(today.getFullYear(), today.getMonth() + i, 1);
        const monthStr = nextMonth.toISOString().substring(0, 7); // YYYY-MM
        dist.push({
          month: monthStr,
          amount: Math.round(amountNum / 3)
        });
      }
      setInstallmentsDistribution(dist);
      setInstallmentMonths(3);
      setShowInstallmentsModal(true);
      return;
    }

    saveDisbursalData();
  };

  const saveDisbursalData = (customInstallments?: any[]) => {
    const amountNum = Number(newDisbursalAmount) || 0;
    if (editingDisbursalId) {
      setDisbursalsList(prev => prev.map(d => {
        if (d.id === editingDisbursalId) {
          return {
            ...d,
            empId: newDisbursalEmp,
            type: newDisbursalType,
            safeName: newDisbursalSafe,
            amount: amountNum,
            date: newDisbursalDate,
            notes: newDisbursalNotes || undefined,
            walletTransfer: newDisbursalWalletTransfer,
            salaryMonth: newDisbursalType === 'salary' ? newDisbursalSalaryMonth : undefined,
            installments: newDisbursalType === 'advance_carried' ? (customInstallments || installmentsDistribution) : undefined
          };
        }
        return d;
      }));
      triggerHrToast(lang === 'ar' ? 'تم تعديل إذن الصرف بنجاح' : 'Disbursal order updated successfully!');
    } else {
      const nextId = `DSB${disbursalsList.length + 1}`;
      setDisbursalsList([{
        id: nextId,
        empId: newDisbursalEmp,
        type: newDisbursalType,
        safeName: newDisbursalSafe,
        amount: amountNum,
        date: newDisbursalDate,
        notes: newDisbursalNotes || undefined,
        walletTransfer: newDisbursalWalletTransfer,
        salaryMonth: newDisbursalType === 'salary' ? newDisbursalSalaryMonth : undefined,
        installments: newDisbursalType === 'advance_carried' ? (customInstallments || installmentsDistribution) : undefined
      }, ...disbursalsList]);
      triggerHrToast(lang === 'ar' ? 'تم إضافة إذن الصرف بنجاح' : 'Disbursal order added successfully!');
    }

    setShowDisbursalModal(false);
    setShowInstallmentsModal(false);
    setEditingDisbursalId(null);
    setNewDisbursalAmount('');
    setNewDisbursalNotes('');
    setNewDisbursalWalletTransfer(false);
    setNewDisbursalEmp('');
    setNewDisbursalType('salary');
  };

  const startEditDisbursal = (dsb: any) => {
    setEditingDisbursalId(dsb.id);
    setNewDisbursalEmp(dsb.empId);
    setNewDisbursalType(dsb.type);
    setNewDisbursalSafe(dsb.safeName || 'الخزينة الرئيسية');
    setNewDisbursalAmount(dsb.amount);
    setNewDisbursalDate(dsb.date);
    setNewDisbursalNotes(dsb.notes || '');
    setNewDisbursalWalletTransfer(!!dsb.walletTransfer);
    if (dsb.salaryMonth) {
      setNewDisbursalSalaryMonth(dsb.salaryMonth);
    }
    if (dsb.installments) {
      setInstallmentsDistribution(dsb.installments);
      setInstallmentMonths(dsb.installments.length);
    }
    setShowDisbursalModal(true);
  };

  const handleDeleteDisbursal = async (id: string) => {
    const ok = await confirmDelete(
      lang === 'ar' ? 'هل أنت متأكد من حذف إذن الصرف؟' : 'Are you sure you want to delete this disbursal?',
      { isAr: lang === 'ar' },
    );
    if (!ok) return;
    setDisbursalsList(prev => prev.filter(d => d.id !== id));
    triggerHrToast(lang === 'ar' ? 'تم الحذف بنجاح' : 'Deleted successfully');
  };

  // Add Dynamic advance / installments order split over multiple months
  const handleIssueAdvanceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (newLoanAmount <= 0) return;
    const monthlyAmt = Math.round(newLoanAmount / newLoanMonths);
    const nextId = `AO${advanceOrders.length + 1}`;
    const targetStaff = staff.find(s => s.id === newLoanEmp);
    const nameStr = targetStaff ? (lang === 'ar' ? targetStaff.nameAr : targetStaff.name) : 'Staff';

    setAdvanceOrders([{
      id: nextId,
      empId: newLoanEmp,
      loanAmount: newLoanAmount,
      monthlyDeduction: monthlyAmt,
      monthsTerm: newLoanMonths,
      paidMonths: 0,
      totalRepaid: 0,
      remMonths: newLoanMonths,
      type: newLoanType
    }, ...advanceOrders]);

    triggerHrToast(
      lang === 'ar' 
        ? `تم إصدار سلفة (${newLoanType}) لـ ${nameStr} بقيمة ${newLoanAmount.toLocaleString()} ج.م مقسمة على ${newLoanMonths} أشهر بقسط شهري ${monthlyAmt} ج.م.`
        : `Advance order issued: split ${newLoanAmount.toLocaleString()} EGP over ${newLoanMonths} months (${monthlyAmt} EGP/mo).`
    );
  };

  // Drag and drop parser biometrics file
  const handleImportDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setImportDragActive(true);
  };
  const handleImportDragLeave = () => {
    setImportDragActive(false);
  };
  const handleImportDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setImportDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    setImportedFileText(`${file.name} (${(file.size / 1024).toFixed(1)} KB)`);
    try {
      const res = await importStudioAttendanceFile(file, staff as any[]);
      const rows = await loadStudioAttendance(attendanceDate, attendanceDate);
      setAttendanceLogs(rows);
      triggerHrToast(
        lang === 'ar'
          ? `تم استيراد ${res.imported} سجل بصمة${res.errors.length ? ` — ${res.errors.length} أخطاء` : ''}`
          : `Imported ${res.imported} biometric row(s)${res.errors.length ? ` — ${res.errors.length} error(s)` : ''}`,
      );
    } catch (err: any) {
      console.error(err);
      triggerHrToast(err?.message || (lang === 'ar' ? 'فشل استيراد ملف البصمة' : 'Biometric import failed'));
    }
  };

  const applyPunchToLog = (
    existing: StudioAttendanceLog | undefined,
    empId: string,
    kind: 'in' | 'out',
    timeHHMM: string,
  ): StudioAttendanceLog => {
    const base: StudioAttendanceLog = existing
      ? { ...existing }
      : {
          id: '',
          empId,
          workDate: attendanceDate,
          branchId: manualAttendanceBranch || 'b1',
          timeIn1: '--',
          timeOut1: '--',
          timeIn2: '--',
          timeOut2: '--',
          timeIn3: '--',
          timeOut3: '--',
          mode: 'Manual Portal Log',
          status: 'Active Period',
        };
    base.workDate = attendanceDate;
    if (kind === 'in') {
      if (!base.timeIn1 || base.timeIn1 === '--') base.timeIn1 = timeHHMM;
      else if (!base.timeIn2 || base.timeIn2 === '--') base.timeIn2 = timeHHMM;
      else base.timeIn3 = timeHHMM;
      base.status = lang === 'ar' ? 'فترة نشطة' : 'Active Period';
    } else {
      if (base.timeIn1 && base.timeIn1 !== '--' && (!base.timeOut1 || base.timeOut1 === '--')) base.timeOut1 = timeHHMM;
      else if (base.timeIn2 && base.timeIn2 !== '--' && (!base.timeOut2 || base.timeOut2 === '--')) base.timeOut2 = timeHHMM;
      else base.timeOut3 = timeHHMM;
      base.status = lang === 'ar' ? 'مكتمل الدوام' : 'Completed';
    }
    return base;
  };

  const handleSimulateClockIn = async (empId: string, type: 'Checked-In' | 'Absent') => {
    const now = new Date();
    const timeHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const existing = attendanceLogs.find((log) => log.empId === empId && log.workDate === attendanceDate);
    const draft = applyPunchToLog(existing, empId, type === 'Checked-In' ? 'in' : 'out', timeHHMM);
    try {
      const saved = await persistStudioAttendance(draft);
      setAttendanceLogs((prev) => {
        const idx = prev.findIndex((l) => l.empId === empId && l.workDate === attendanceDate);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = saved;
          return next;
        }
        return [...prev, saved];
      });
      setStaff((prev) => prev.map((s) => (s.id === empId ? { ...s, clockStatus: type === 'Checked-In' ? 'Checked-In' : 'Checked-Out' } : s)));
      triggerHrToast(
        type === 'Checked-In'
          ? lang === 'ar'
            ? 'تم تسجيل حضور الموظف وحفظه'
            : 'Attendance saved'
          : lang === 'ar'
            ? 'تم تسجيل انصراف الموظف وحفظه'
            : 'Clock-out saved',
      );
    } catch (err: any) {
      console.error(err);
      triggerHrToast(err?.message || (lang === 'ar' ? 'فشل حفظ الحضور' : 'Failed to save attendance'));
    }
  };

  const handleSaveManualAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualAttendanceEmpId) {
      triggerHrToast(lang === 'ar' ? 'برجاء اختيار موظف أولاً' : 'Please select an employee first!');
      return;
    }
    if (!manualAttendanceBranch) {
      triggerHrToast(lang === 'ar' ? 'برجاء اختيار الفرع' : 'Please select a branch!');
      return;
    }
    const timeHHMM = manualAttendanceTime || '09:00';
    const existing = attendanceLogs.find(
      (log) => log.empId === manualAttendanceEmpId && log.workDate === attendanceDate,
    );
    const draft = applyPunchToLog(
      existing,
      manualAttendanceEmpId,
      manualAttendanceType === 'in' ? 'in' : 'out',
      timeHHMM,
    );
    draft.branchId = manualAttendanceBranch;
    try {
      const saved = await persistStudioAttendance(draft);
      setAttendanceLogs((prev) => {
        const idx = prev.findIndex(
          (l) => l.empId === manualAttendanceEmpId && l.workDate === attendanceDate,
        );
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = saved;
          return next;
        }
        return [...prev, saved];
      });
      setStaff((prev) =>
        prev.map((s) =>
          s.id === manualAttendanceEmpId
            ? { ...s, clockStatus: manualAttendanceType === 'in' ? 'Checked-In' : 'Checked-Out' }
            : s,
        ),
      );
      triggerHrToast(
        manualAttendanceType === 'in'
          ? lang === 'ar'
            ? 'تم الاضافة بنجاح'
            : 'Added successfully'
          : lang === 'ar'
            ? 'تم الاضافة بنجاح'
            : 'Added successfully',
      );
      setIsManualAttendanceOpen(false);
    } catch (err: any) {
      console.error(err);
      triggerHrToast(err?.message || (lang === 'ar' ? 'فشل حفظ الحضور' : 'Failed to save attendance'));
    }
  };

  // Dynamic Real-time search query filter for Staff Profile Directory & Directory Cards
  const filteredStaff = staff.filter(emp => {
    // 1. General search query
    const q = searchQuery.toLowerCase().trim();
    if (q) {
      const matchGeneral = (
        emp.id.toLowerCase().includes(q) ||
        emp.name.toLowerCase().includes(q) ||
        (emp.nameAr && emp.nameAr.toLowerCase().includes(q)) ||
        emp.role.toLowerCase().includes(q) ||
        (emp.roleAr && emp.roleAr.toLowerCase().includes(q)) ||
        (emp.email && emp.email.toLowerCase().includes(q))
      );
      if (!matchGeneral) return false;
    }

    // 2. Name / ID column filter
    if (colSearchName) {
      const cnQuery = colSearchName.toLowerCase().trim();
      const matchName = (
        emp.id.toLowerCase().includes(cnQuery) ||
        emp.name.toLowerCase().includes(cnQuery) ||
        (emp.nameAr && emp.nameAr.toLowerCase().includes(cnQuery)) ||
        (emp.email && emp.email.toLowerCase().includes(cnQuery))
      );
      if (!matchName) return false;
    }

    // 3. Role Title column filter
    if (colSearchRole) {
      const crQuery = colSearchRole.toLowerCase().trim();
      const matchRole = (
        emp.role.toLowerCase().includes(crQuery) ||
        (emp.roleAr && emp.roleAr.toLowerCase().includes(crQuery))
      );
      if (!matchRole) return false;
    }

    // 4. Department column filter
    if (colSearchDept) {
      const cdQuery = colSearchDept.toLowerCase().trim();
      const dept = departments.find(d => d.id === emp.departmentId);
      const sect = sections.find(s => s.id === emp.sectionId);
      const grp = employeeGroups.find(g => g.id === emp.groupId);
      const matchDept = (
        (dept && (dept.nameEn.toLowerCase().includes(cdQuery) || dept.nameAr.toLowerCase().includes(cdQuery))) ||
        (sect && (sect.nameEn.toLowerCase().includes(cdQuery) || sect.nameAr.toLowerCase().includes(cdQuery))) ||
        (grp && (grp.nameEn.toLowerCase().includes(cdQuery) || grp.nameAr.toLowerCase().includes(cdQuery)))
      );
      if (!matchDept) return false;
    }

    // 4.5 Branch column filter
    if (colSearchBranch) {
      const cbQuery = colSearchBranch.toLowerCase().trim();
      const matchBranch = (
        (emp.bankBranchEn && emp.bankBranchEn.toLowerCase().includes(cbQuery)) ||
        (emp.bankBranchAr && emp.bankBranchAr.toLowerCase().includes(cbQuery))
      );
      if (!matchBranch) return false;
    }

    // 5. Salary column filter
    if (colSearchSalary) {
      const csQuery = colSearchSalary.toLowerCase().trim();
      const salText = String(emp.baseSalary);
      const totalSalText = String(emp.baseSalary + (emp.allowanceValue || 0));
      if (!salText.includes(csQuery) && !totalSalText.includes(csQuery)) return false;
    }

    // 6. Hire Date column filter
    if (colSearchHireDate) {
      const chQuery = colSearchHireDate.toLowerCase().trim();
      const hireDateText = emp.hireDate || '';
      if (!hireDateText.toLowerCase().includes(chQuery)) return false;
    }

    // 7. Status column filter
    if (colSearchStatus) {
      const cstQuery = colSearchStatus.toLowerCase().trim();
      const statusText = emp.clockStatus === 'Checked-In' ? (lang === 'ar' ? 'حاضر بالعمل' : 'clocked in') : (lang === 'ar' ? 'خارج الدوام' : 'absent');
      if (!statusText.toLowerCase().includes(cstQuery)) return false;
    }

    return true;
  });

  // Derive total pages and slice staff based on page configuration
  const totalPages = Math.ceil(filteredStaff.length / pageSize) || 1;
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedStaff = filteredStaff.slice(startIndex, startIndex + pageSize);

  // Derive total pages and slice attendance logs based on page configuration
  const filteredAttendanceLogs = attendanceLogs.filter(log => {
    const emp = staff.find(s => s.id === log.empId);
    const nameToSearch = emp ? (lang === 'ar' ? emp.nameAr : emp.name) : '';
    return nameToSearch.toLowerCase().includes(attendanceSearchTerm.toLowerCase());
  });
  const totalAttendancePages = Math.ceil(filteredAttendanceLogs.length / attendancePageSize) || 1;
  const attendanceStartIndex = (attendanceCurrentPage - 1) * attendancePageSize;
  const paginatedAttendanceLogs = filteredAttendanceLogs.slice(attendanceStartIndex, attendanceStartIndex + attendancePageSize);

  // Filtered organizational hierarchy lists
  const filteredDepts = departments.filter(d => {
    const term = searchDept.toLowerCase().trim();
    if (!term) return true;
    return d.nameAr.toLowerCase().includes(term) || d.nameEn.toLowerCase().includes(term) || d.managerAr.toLowerCase().includes(term) || d.managerEn.toLowerCase().includes(term) || d.id.toLowerCase().includes(term);
  });

  const filteredSections = sections.filter(s => {
    const term = searchSection.toLowerCase().trim();
    if (!term) return true;
    const parent = departments.find(d => d.id === s.deptId);
    const parentLabel = parent ? (lang === 'ar' ? parent.nameAr : parent.nameEn) : '';
    return s.nameAr.toLowerCase().includes(term) || s.nameEn.toLowerCase().includes(term) || s.id.toLowerCase().includes(term) || parentLabel.toLowerCase().includes(term);
  });

  const filteredJobTitles = jobTitles.filter(j => {
    const term = searchJobTitle.toLowerCase().trim();
    if (!term) return true;
    return j.titleAr.toLowerCase().includes(term) || j.titleEn.toLowerCase().includes(term) || j.grade.toLowerCase().includes(term) || j.id.toLowerCase().includes(term);
  });

  const filteredEmployeeGroups = employeeGroups.filter(g => {
    const term = searchEmpGroup.toLowerCase().trim();
    if (!term) return true;
    return g.nameAr.toLowerCase().includes(term) || g.nameEn.toLowerCase().includes(term) || g.id.toLowerCase().includes(term);
  });

  return (
    <div className="flex flex-col min-h-[500px]">
      
      {/* Toast Alert Feedback */}
      <AnimatePresence>
        {hrToast && (
          <motion.div 
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={cn(
              'fixed top-6 left-1/2 -translate-x-1/2 z-[200] text-white p-3.5 px-6 rounded-2xl shadow-xl flex items-center gap-3 text-xs md:text-sm font-semibold max-w-[min(92vw,420px)]',
              hrToastTone === 'err'
                ? 'bg-red-700 border border-red-400'
                : 'bg-[#0a1945] border border-orange-500',
            )}
          >
            {hrToastTone === 'err' ? (
              <AlertCircle className="text-white shrink-0" size={18} strokeWidth={3} />
            ) : (
              <Check className="text-orange-500 animate-bounce shrink-0" size={18} strokeWidth={3} />
            )}
            <span>{hrToast}</span>
          </motion.div>
        )}
      </AnimatePresence>



      {/* Primary HR layout active tab viewport */}
      <div className="w-full min-h-[500px]">
        
        {/* Dynamic Viewport View column */}
        <div className="w-full">
          
          {/* TAB 1: Org Hierarchy Setup */}
          {activeMenu === 'org' && (
            <div className={cn("space-y-6 min-w-0 max-w-full", lang === "ar" && "rtl font-[Cairo] text-right")}>
              {/* Same shell as product classifications */}
              <div
                className={cn(
                  "bg-white border border-[#eaeff2] rounded-3xl p-4 sm:p-6 shadow-xs min-w-0 max-w-full",
                  lang === "ar" && "rtl font-[Cairo]",
                )}
              >
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-[#eaeff2] pb-6">
                  <div>
                    <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                      <Layers className="text-orange-500 w-5 h-5 shrink-0" />
                      <span>{lang === 'ar' ? 'الهيكل الإداري والمجموعات' : 'Administrative Structures & Positions'}</span>
                    </h3>
                    <p className="text-slate-400 text-xs mt-0.5">
                      {lang === 'ar' ? 'المستويات التنظيمية، الإدارات الرئيسية، الأقسام الفرعية والمسميات الإدارية لسهولة توزيع الصلاحيات ومسميات المرتبات.' : 'Structural hierarchy defining departments, sub-level units, administrative job titles and billing workgroups.'}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <span className="bg-orange-50 text-orange-600 text-xs font-black px-3 py-1.5 rounded-xl border border-orange-100" style={{ textAlign: 'center' }}>
                      {lang === "ar" ? "9 تصنيفات" : "9 Categories"}
                    </span>
                  </div>
                </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 mt-4 sm:mt-6 min-w-0">
                
                {/* 1A. Departments */}
                {(!maximizedBox || maximizedBox === 'dept') && (
                <div className={`bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-4 flex flex-col justify-between hover:border-slate-300 transition-all ${maximizedBox === 'dept' ? 'col-span-1 md:col-span-2' : ''}`}>
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5" dir="ltr">
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCatMaximize('dept')}
                          className={maximizedBox === 'dept' ? catCircleBtnFill : catCircleBtnOutline}
                          title={maximizedBox === 'dept' ? (lang === 'ar' ? 'تصغير' : 'Minimize') : (lang === 'ar' ? 'تكبير' : 'Maximize')}
                        >
                          {maximizedBox === 'dept' ? <Minimize2 className="w-3.5 h-3.5" strokeWidth={2.5} /> : <Maximize2 className="w-3.5 h-3.5" strokeWidth={2.5} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleCatData('dept')}
                          className={catCircleBtnFill}
                          title={catDataCollapsed.dept ? (lang === 'ar' ? 'عرض البيانات' : 'Show data') : (lang === 'ar' ? 'إخفاء البيانات' : 'Hide data')}
                        >
                          {catDataCollapsed.dept ? <ChevronDown className="w-3.5 h-3.5" strokeWidth={2.75} /> : <ChevronUp className="w-3.5 h-3.5" strokeWidth={2.75} />}
                        </button>
                        <button 
                          type="button"
                          onClick={() => { setEditingItem(null); setAddDeptEn(''); setAddDeptAr(''); setAddDeptMgr(''); setActiveOrgModal('dept'); }}
                          className="text-[11.5px] font-extrabold bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded-lg flex items-center gap-1 transition shadow-xs cursor-pointer"
                        >
                          <Plus size={12} strokeWidth={3} />
                          <span>{lang === 'ar' ? 'إضافة' : 'Add'}</span>
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-[13.8px] font-black text-slate-700">{lang === 'ar' ? 'الإدارات الرئيسية' : 'Departments'}</h4>
                        <span className="bg-blue-50 text-[#0a1945] text-[11.5px] font-bold px-2 py-0.5 rounded border border-blue-100">{departments.length}</span>
                      </div>
                    </div>

                    {catSearchOpen.dept && (
                    <div className="pt-2">
                      <div className="relative w-full" dir="ltr">
                        <Search className="absolute top-2.5 left-2.5 text-slate-400 pointer-events-none" size={12} />
                        <input 
                          type="text" 
                          value={searchDept} 
                          onChange={e => setSearchDept(e.target.value)} 
                          placeholder={lang === 'ar' ? 'البحث والتصفية...' : 'Search and filter...'} 
                          className="w-full h-8 pl-8 pr-3 text-[11.5px] bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:border-orange-500 transition-all font-sans text-right"
                          autoFocus
                        />
                        {searchDept && (
                          <button type="button" onClick={() => setSearchDept('')} className="absolute top-2 right-2.5 text-slate-400 hover:text-slate-600 cursor-pointer">
                            <X size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                    )}

                    {!catDataCollapsed.dept && (
                    <div className="max-h-[480px] overflow-y-auto space-y-1.5 pt-3">
                      {filteredDepts.map(dept => (
                        <div key={dept.id} dir="ltr" className="p-2.5 border border-slate-100 bg-slate-50/60 rounded-xl text-[12.7px] flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1 bg-white border border-slate-150 shadow-xs rounded-lg p-0.5 shrink-0">
                            <button type="button" onClick={() => startEditDept(dept)} className="p-1 hover:bg-slate-50 text-sky-600 rounded-lg transition cursor-pointer" title={lang === 'ar' ? 'تعديل' : 'Edit'}>
                              <Edit2 size={11} strokeWidth={3} />
                            </button>
                            <button type="button" onClick={() => handleDeleteDept(dept.id)} className="p-1 hover:bg-slate-50 text-rose-600 rounded-lg transition cursor-pointer" title={lang === 'ar' ? 'حذف' : 'Delete'}>
                              <Trash2 size={11} strokeWidth={3} />
                            </button>
                          </div>
                          <div className="flex-1 text-right min-w-0">
                            <p className="font-bold text-slate-800">{lang === 'ar' ? dept.nameAr : dept.nameEn}</p>
                            <p className="text-[10px] text-slate-400 font-medium">Mgr: {lang === 'ar' ? dept.managerAr : dept.managerEn}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                    )}
                  </div>
                </div>
                )}

                {/* 1B. Sections */}
                {(!maximizedBox || maximizedBox === 'section') && (
                <div className={`bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-4 flex flex-col justify-between hover:border-slate-300 transition-all ${maximizedBox === 'section' ? 'col-span-1 md:col-span-2' : ''}`}>
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5" dir="ltr">
                      <div className="flex items-center gap-2 shrink-0">
                        <button type="button" onClick={() => handleCatMaximize('section')} className={maximizedBox === 'section' ? catCircleBtnFill : catCircleBtnOutline} title={maximizedBox === 'section' ? (lang === 'ar' ? 'تصغير' : 'Minimize') : (lang === 'ar' ? 'تكبير' : 'Maximize')}>
                          {maximizedBox === 'section' ? <Minimize2 className="w-3.5 h-3.5" strokeWidth={2.5} /> : <Maximize2 className="w-3.5 h-3.5" strokeWidth={2.5} />}
                        </button>
                        <button type="button" onClick={() => toggleCatData('section')} className={catCircleBtnFill} title={catDataCollapsed.section ? (lang === 'ar' ? 'عرض البيانات' : 'Show data') : (lang === 'ar' ? 'إخفاء البيانات' : 'Hide data')}>
                          {catDataCollapsed.section ? <ChevronDown className="w-3.5 h-3.5" strokeWidth={2.75} /> : <ChevronUp className="w-3.5 h-3.5" strokeWidth={2.75} />}
                        </button>
                        <button type="button" onClick={() => { setEditingItem(null); setAddSectEn(''); setAddSectAr(''); setAddSectDept(departments[0]?.id || 'D1'); setActiveOrgModal('section'); }} className="text-[11.5px] font-extrabold bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded-lg flex items-center gap-1 transition shadow-xs cursor-pointer">
                          <Plus size={12} strokeWidth={3} />
                          <span>{lang === 'ar' ? 'إضافة' : 'Add'}</span>
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-[13.8px] font-black text-slate-700">{lang === 'ar' ? 'الاقسام' : 'Sections (Sub-Depts)'}</h4>
                        <span className="bg-[#0a1945]/5 text-[#0a1945] text-[11.5px] font-bold px-2 py-0.5 rounded border border-[#0a1945]/10">{sections.length}</span>
                      </div>
                    </div>

                    {catSearchOpen.section && (
                    <div className="pt-2">
                      <div className="relative w-full" dir="ltr">
                        <Search className="absolute top-2.5 left-2.5 text-slate-400 pointer-events-none" size={12} />
                        <input type="text" value={searchSection} onChange={e => setSearchSection(e.target.value)} placeholder={lang === 'ar' ? 'البحث والتصفية...' : 'Search and filter...'} className="w-full h-8 pl-8 pr-3 text-[11.5px] bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:border-orange-500 transition-all font-sans text-right" autoFocus />
                        {searchSection && (
                          <button type="button" onClick={() => setSearchSection('')} className="absolute top-2 right-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"><X size={12} /></button>
                        )}
                      </div>
                    </div>
                    )}

                    {!catDataCollapsed.section && (
                    <div className="max-h-[480px] overflow-y-auto space-y-1.5 pt-3">
                      {filteredSections.map(sect => {
                        const parent = departments.find(d => d.id === sect.deptId);
                        return (
                          <div key={sect.id} dir="ltr" className="p-2.5 border border-slate-100 bg-slate-50/60 rounded-xl text-[12.7px] flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1 bg-white border border-slate-150 shadow-xs rounded-lg p-0.5 shrink-0">
                              <button type="button" onClick={() => startEditSection(sect)} className="p-1 hover:bg-slate-50 text-sky-600 rounded-lg transition cursor-pointer" title={lang === 'ar' ? 'تعديل' : 'Edit'}>
                                <Edit2 size={11} strokeWidth={3} />
                              </button>
                              <button type="button" onClick={() => handleDeleteSection(sect.id)} className="p-1 hover:bg-slate-50 text-rose-600 rounded-lg transition cursor-pointer" title={lang === 'ar' ? 'حذف' : 'Delete'}>
                                <Trash2 size={11} strokeWidth={3} />
                              </button>
                            </div>
                            <div className="flex-1 text-right min-w-0">
                              <p className="font-bold text-slate-800">{lang === 'ar' ? sect.nameAr : sect.nameEn}</p>
                              <p className="text-[10px] text-orange-500 font-semibold">{lang === 'ar' ? `تابع لـ: ${parent?.nameAr}` : `Under: ${parent?.nameEn}`}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    )}
                  </div>
                </div>
                )}

                {/* 1C. Job Titles */}
                {(!maximizedBox || maximizedBox === 'title') && (
                <div className={`bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-4 flex flex-col justify-between hover:border-slate-300 transition-all ${maximizedBox === 'title' ? 'col-span-1 md:col-span-2' : ''}`}>
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5" dir="ltr">
                      <div className="flex items-center gap-2 shrink-0">
                        <button type="button" onClick={() => handleCatMaximize('title')} className={maximizedBox === 'title' ? catCircleBtnFill : catCircleBtnOutline} title={maximizedBox === 'title' ? (lang === 'ar' ? 'تصغير' : 'Minimize') : (lang === 'ar' ? 'تكبير' : 'Maximize')}>
                          {maximizedBox === 'title' ? <Minimize2 className="w-3.5 h-3.5" strokeWidth={2.5} /> : <Maximize2 className="w-3.5 h-3.5" strokeWidth={2.5} />}
                        </button>
                        <button type="button" onClick={() => toggleCatData('title')} className={catCircleBtnFill} title={catDataCollapsed.title ? (lang === 'ar' ? 'عرض البيانات' : 'Show data') : (lang === 'ar' ? 'إخفاء البيانات' : 'Hide data')}>
                          {catDataCollapsed.title ? <ChevronDown className="w-3.5 h-3.5" strokeWidth={2.75} /> : <ChevronUp className="w-3.5 h-3.5" strokeWidth={2.75} />}
                        </button>
                        <button type="button" onClick={() => { setEditingItem(null); setAddTitleEn(''); setAddTitleAr(''); setAddTitleGrade('A'); setActiveOrgModal('title'); }} className="text-[11.5px] font-extrabold bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded-lg flex items-center gap-1 transition shadow-xs cursor-pointer">
                          <Plus size={12} strokeWidth={3} />
                          <span>{lang === 'ar' ? 'إضافة' : 'Add'}</span>
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-[13.8px] font-black text-slate-700">{lang === 'ar' ? 'المسميات الوظيفيه' : 'Job Titles'}</h4>
                        <span className="bg-orange-50 text-orange-600 text-[11.5px] font-bold px-2 py-0.5 rounded border border-orange-100">{jobTitles.length}</span>
                      </div>
                    </div>

                    {catSearchOpen.title && (
                    <div className="pt-2">
                      <div className="relative w-full" dir="ltr">
                        <Search className="absolute top-2.5 left-2.5 text-slate-400 pointer-events-none" size={12} />
                        <input type="text" value={searchJobTitle} onChange={e => setSearchJobTitle(e.target.value)} placeholder={lang === 'ar' ? 'البحث والتصفية...' : 'Search and filter...'} className="w-full h-8 pl-8 pr-3 text-[11.5px] bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:border-orange-500 transition-all font-sans text-right" autoFocus />
                        {searchJobTitle && (
                          <button type="button" onClick={() => setSearchJobTitle('')} className="absolute top-2 right-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"><X size={12} /></button>
                        )}
                      </div>
                    </div>
                    )}

                    {!catDataCollapsed.title && (
                    <div className="max-h-[480px] overflow-y-auto space-y-1.5 pt-3">
                      {filteredJobTitles.map(jt => (
                        <div key={jt.id} dir="ltr" className="p-2.5 border border-slate-100 bg-slate-50/60 rounded-xl text-[12.7px] flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1 bg-white border border-slate-150 shadow-xs rounded-lg p-0.5 shrink-0">
                            <button type="button" onClick={() => startEditTitle(jt)} className="p-1 hover:bg-slate-50 text-sky-600 rounded-lg transition cursor-pointer" title={lang === 'ar' ? 'تعديل' : 'Edit'}>
                              <Edit2 size={11} strokeWidth={3} />
                            </button>
                            <button type="button" onClick={() => handleDeleteJobTitle(jt.id)} className="p-1 hover:bg-slate-50 text-rose-600 rounded-lg transition cursor-pointer" title={lang === 'ar' ? 'حذف' : 'Delete'}>
                              <Trash2 size={11} strokeWidth={3} />
                            </button>
                          </div>
                          <div className="flex-1 text-right min-w-0">
                            <p className="font-bold text-slate-800">{lang === 'ar' ? jt.titleAr : jt.titleEn}</p>
                            <p className="text-[10px] text-slate-400 font-semibold">{lang === 'ar' ? 'المستوى الوظيفي' : 'Grade Rank'}: <strong className="text-orange-500">{jt.grade}</strong></p>
                          </div>
                        </div>
                      ))}
                    </div>
                    )}
                  </div>
                </div>
                )}

                {/* 1D. Employee Groups */}
                {(!maximizedBox || maximizedBox === 'group') && (
                <div className={`bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-4 flex flex-col justify-between hover:border-slate-300 transition-all ${maximizedBox === 'group' ? 'col-span-1 md:col-span-2' : ''}`}>
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5" dir="ltr">
                      <div className="flex items-center gap-2 shrink-0">
                        <button type="button" onClick={() => handleCatMaximize('group')} className={maximizedBox === 'group' ? catCircleBtnFill : catCircleBtnOutline} title={maximizedBox === 'group' ? (lang === 'ar' ? 'تصغير' : 'Minimize') : (lang === 'ar' ? 'تكبير' : 'Maximize')}>
                          {maximizedBox === 'group' ? <Minimize2 className="w-3.5 h-3.5" strokeWidth={2.5} /> : <Maximize2 className="w-3.5 h-3.5" strokeWidth={2.5} />}
                        </button>
                        <button type="button" onClick={() => toggleCatData('group')} className={catCircleBtnFill} title={catDataCollapsed.group ? (lang === 'ar' ? 'عرض البيانات' : 'Show data') : (lang === 'ar' ? 'إخفاء البيانات' : 'Hide data')}>
                          {catDataCollapsed.group ? <ChevronDown className="w-3.5 h-3.5" strokeWidth={2.75} /> : <ChevronUp className="w-3.5 h-3.5" strokeWidth={2.75} />}
                        </button>
                        <button type="button" onClick={() => { setEditingItem(null); setAddGroupEn(''); setAddGroupAr(''); setAddGroupColor('bg-blue-500'); setActiveOrgModal('group'); }} className="text-[11.5px] font-extrabold bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded-lg flex items-center gap-1 transition shadow-xs cursor-pointer">
                          <Plus size={12} strokeWidth={3} />
                          <span>{lang === 'ar' ? 'إضافة' : 'Add'}</span>
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-[13.8px] font-black text-slate-700">{lang === 'ar' ? 'مجموعات الموظفين' : 'Employee Groups'}</h4>
                        <span className="bg-indigo-50 text-indigo-600 text-[11.5px] font-bold px-2 py-0.5 rounded border border-indigo-100">{employeeGroups.length}</span>
                      </div>
                    </div>

                    {catSearchOpen.group && (
                    <div className="pt-2">
                      <div className="relative w-full" dir="ltr">
                        <Search className="absolute top-2.5 left-2.5 text-slate-400 pointer-events-none" size={12} />
                        <input type="text" value={searchEmpGroup} onChange={e => setSearchEmpGroup(e.target.value)} placeholder={lang === 'ar' ? 'البحث والتصفية...' : 'Search and filter...'} className="w-full h-8 pl-8 pr-3 text-[11.5px] bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:border-orange-500 transition-all font-sans text-right" autoFocus />
                        {searchEmpGroup && (
                          <button type="button" onClick={() => setSearchEmpGroup('')} className="absolute top-2 right-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"><X size={12} /></button>
                        )}
                      </div>
                    </div>
                    )}

                    {!catDataCollapsed.group && (
                    <div className="max-h-[480px] overflow-y-auto space-y-1.5 pt-3">
                      {filteredEmployeeGroups.map(grp => (
                        <div key={grp.id} dir="ltr" className="p-2.5 border border-slate-100 bg-slate-50/60 rounded-xl text-[12.7px] flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1 bg-white border border-slate-150 shadow-xs rounded-lg p-0.5 shrink-0">
                            <button type="button" onClick={() => startEditGroup(grp)} className="p-1 hover:bg-slate-50 text-sky-600 rounded-lg transition cursor-pointer" title={lang === 'ar' ? 'تعديل' : 'Edit'}>
                              <Edit2 size={11} strokeWidth={3} />
                            </button>
                            <button type="button" onClick={() => handleDeleteGroup(grp.id)} className="p-1 hover:bg-slate-50 text-rose-600 rounded-lg transition cursor-pointer" title={lang === 'ar' ? 'حذف' : 'Delete'}>
                              <Trash2 size={11} strokeWidth={3} />
                            </button>
                          </div>
                          <div className="flex-1 text-right min-w-0 flex items-center justify-end gap-2">
                            <div className="min-w-0">
                              <p className="font-bold text-slate-800">{lang === 'ar' ? grp.nameAr : grp.nameEn}</p>
                              <p className="text-[10px] text-slate-400 font-mono">ID: {grp.id}</p>
                            </div>
                            <span className={cn("w-3 h-3 rounded-full shrink-0", grp.color)} />
                          </div>
                        </div>
                      ))}
                    </div>
                    )}
                  </div>
                </div>
                )}

                  {/* 5C. Allowances & Deductions — same card chrome as Employee Groups */}
                {(!maximizedBox || maximizedBox === 'fin') && (
                <div className={`bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-4 flex flex-col justify-between hover:border-slate-300 transition-all ${maximizedBox === 'fin' ? 'col-span-1 md:col-span-2' : ''}`}>
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5" dir="ltr">
                      <div className="flex items-center gap-2 shrink-0">
                        <button type="button" onClick={() => handleCatMaximize('fin')} className={maximizedBox === 'fin' ? catCircleBtnFill : catCircleBtnOutline} title={maximizedBox === 'fin' ? (lang === 'ar' ? 'تصغير' : 'Minimize') : (lang === 'ar' ? 'تكبير' : 'Maximize')}>
                          {maximizedBox === 'fin' ? <Minimize2 className="w-3.5 h-3.5" strokeWidth={2.5} /> : <Maximize2 className="w-3.5 h-3.5" strokeWidth={2.5} />}
                        </button>
                        <button type="button" onClick={() => toggleCatData('fin')} className={catCircleBtnFill} title={catDataCollapsed.fin ? (lang === 'ar' ? 'عرض البيانات' : 'Show data') : (lang === 'ar' ? 'إخفاء البيانات' : 'Hide data')}>
                          {catDataCollapsed.fin ? <ChevronDown className="w-3.5 h-3.5" strokeWidth={2.75} /> : <ChevronUp className="w-3.5 h-3.5" strokeWidth={2.75} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => { setFinModalMode('all'); setEditingFinItem(null); setFinType('Allowance'); setFinNameAr(''); setFinAmount(150); setActiveFinModal(true); }}
                          className="text-[11.5px] font-extrabold bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded-lg flex items-center gap-1 transition shadow-xs cursor-pointer"
                        >
                          <Plus size={12} strokeWidth={3} />
                          <span>{lang === 'ar' ? 'إضافة' : 'Add'}</span>
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-[13.8px] font-black text-slate-700">{lang === 'ar' ? 'بدلات وحوافز ثابتة' : 'Fixed Allowances & Bonuses'}</h4>
                        <span className="bg-emerald-50 text-emerald-700 text-[11.5px] font-bold px-2 py-0.5 rounded border border-emerald-200">{financialSettings.filter((x) => x.type === 'Allowance' || x.type === 'Bonus').length}</span>
                      </div>
                    </div>

                    <div className="pt-2">
                      <div className="relative w-full" dir="ltr">
                        <Search className="absolute top-2.5 left-2.5 text-slate-400 pointer-events-none" size={12} />
                        <input
                          type="text"
                          value={searchFinItem}
                          onChange={(e) => setSearchFinItem(e.target.value)}
                          placeholder={lang === 'ar' ? 'بحث في البدلات والحوافز...' : 'Search allowances & bonuses...'}
                          className="w-full h-8 pl-8 pr-3 text-[11.5px] bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:border-orange-500 transition-all font-sans text-right"
                        />
                        {searchFinItem && (
                          <button type="button" onClick={() => setSearchFinItem('')} className="absolute top-2 right-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"><X size={12} /></button>
                        )}
                      </div>
                    </div>

                    {!catDataCollapsed.fin && (
                    <div className="max-h-[480px] overflow-y-auto space-y-1.5 pt-3">
                      {financialSettings.filter(item => {
                        if (!(item.type === 'Allowance' || item.type === 'Bonus')) return false;
                        const q = searchFinItem.toLowerCase();
                        return item.nameAr.toLowerCase().includes(q) || item.nameEn.toLowerCase().includes(q);
                      }).map(item => (
                        <div key={item.id} dir="ltr" className="p-2.5 border border-slate-100 bg-slate-50/60 rounded-xl text-[12.7px] flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1 bg-white border border-slate-150 shadow-xs rounded-lg p-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEditFin(item)}
                              className="p-1 hover:bg-slate-50 text-sky-600 rounded-lg transition cursor-pointer"
                              title={lang === 'ar' ? 'تعديل' : 'Edit'}
                            >
                              <Edit2 size={11} strokeWidth={3} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteFin(item.id)}
                              className="p-1 hover:bg-slate-50 text-rose-600 rounded-lg transition cursor-pointer"
                              title={lang === 'ar' ? 'حذف' : 'Delete'}
                            >
                              <Trash2 size={11} strokeWidth={3} />
                            </button>
                          </div>
                          <div className="flex-1 text-right min-w-0 flex items-center justify-end gap-2">
                            <div className="min-w-0">
                              <p className="font-bold text-slate-800">{lang === 'ar' ? item.nameAr : item.nameEn}</p>
                              <div className="flex items-center justify-end gap-1.5 mt-1 text-[10px] font-semibold">
                                <span className="text-emerald-600 font-mono font-bold">
                                  EGP {item.amount.toLocaleString()}
                                </span>
                                <span className={cn(
                                  "px-1.5 py-0.5 rounded border font-bold text-[9px]",
                                  item.type === 'Allowance'
                                    ? "bg-emerald-50 text-emerald-600 border-emerald-200"
                                    : "bg-rose-50 text-rose-600 border-rose-200"
                                )}>
                                  {item.type === 'Bonus'
                                    ? (lang === 'ar' ? 'حوافز ثابتة' : 'Fixed bonus')
                                    : (lang === 'ar' ? 'بدلات إضافية' : 'Extra allowance')}
                                </span>
                              </div>
                            </div>
                            <span className="w-3 h-3 rounded-full shrink-0 bg-emerald-500" />
                          </div>
                        </div>
                      ))}
                    </div>
                    )}
                  </div>
                </div>
                )}

                {/* Fixed deductions */}
                {(!maximizedBox || maximizedBox === 'fixedDeduct') && (
                <div className={`bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-4 flex flex-col justify-between hover:border-slate-300 transition-all ${maximizedBox === 'fixedDeduct' ? 'col-span-1 md:col-span-2' : ''}`}>
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5" dir="ltr">
                      <div className="flex items-center gap-2 shrink-0">
                        <button type="button" onClick={() => handleCatMaximize('fixedDeduct')} className={maximizedBox === 'fixedDeduct' ? catCircleBtnFill : catCircleBtnOutline} title={maximizedBox === 'fixedDeduct' ? (lang === 'ar' ? 'تصغير' : 'Minimize') : (lang === 'ar' ? 'تكبير' : 'Maximize')}>
                          {maximizedBox === 'fixedDeduct' ? <Minimize2 className="w-3.5 h-3.5" strokeWidth={2.5} /> : <Maximize2 className="w-3.5 h-3.5" strokeWidth={2.5} />}
                        </button>
                        <button type="button" onClick={() => toggleCatData('fixedDeduct')} className={catCircleBtnFill} title={catDataCollapsed.fixedDeduct ? (lang === 'ar' ? 'عرض البيانات' : 'Show data') : (lang === 'ar' ? 'إخفاء البيانات' : 'Hide data')}>
                          {catDataCollapsed.fixedDeduct ? <ChevronDown className="w-3.5 h-3.5" strokeWidth={2.75} /> : <ChevronUp className="w-3.5 h-3.5" strokeWidth={2.75} />}
                        </button>
                        <button type="button" onClick={() => openFixedDeductionModal()} className="text-[11.5px] font-extrabold bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded-lg flex items-center gap-1 transition shadow-xs cursor-pointer">
                          <Plus size={12} strokeWidth={3} />
                          <span>{lang === 'ar' ? 'إضافة' : 'Add'}</span>
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-[13.8px] font-black text-slate-700">{lang === 'ar' ? 'استقطاعات ثابتة' : 'Fixed Deductions'}</h4>
                        <span className="bg-rose-50 text-rose-600 text-[11.5px] font-bold px-2 py-0.5 rounded border border-rose-100">{financialSettings.filter((x) => x.type === 'Deduction').length}</span>
                      </div>
                    </div>

                    <div className="pt-2">
                      <div className="relative w-full" dir="ltr">
                        <Search className="absolute top-2.5 left-2.5 text-slate-400 pointer-events-none" size={12} />
                        <input type="text" value={searchFixedDeduct} onChange={(e) => setSearchFixedDeduct(e.target.value)} placeholder={lang === 'ar' ? 'بحث في الاستقطاعات الثابتة...' : 'Search fixed deductions...'} className="w-full h-8 pl-8 pr-3 text-[11.5px] bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:border-orange-500 transition-all font-sans text-right" />
                        {searchFixedDeduct && (
                          <button type="button" onClick={() => setSearchFixedDeduct('')} className="absolute top-2 right-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"><X size={12} /></button>
                        )}
                      </div>
                    </div>

                    {!catDataCollapsed.fixedDeduct && (
                    <div className="max-h-[480px] overflow-y-auto space-y-1.5 pt-3">
                      {financialSettings.filter((item) => {
                        if (item.type !== 'Deduction') return false;
                        const q = searchFixedDeduct.toLowerCase();
                        return !q || item.nameAr.toLowerCase().includes(q) || item.nameEn.toLowerCase().includes(q);
                      }).map((item) => (
                        <div key={item.id} dir="ltr" className="p-2.5 border border-slate-100 bg-slate-50/60 rounded-xl text-[12.7px] flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1 bg-white border border-slate-150 shadow-xs rounded-lg p-0.5 shrink-0">
                            <button type="button" onClick={() => openFixedDeductionModal(item)} className="p-1 hover:bg-slate-50 text-sky-600 rounded-lg transition cursor-pointer" title={lang === 'ar' ? 'تعديل' : 'Edit'}>
                              <Edit2 size={11} strokeWidth={3} />
                            </button>
                            <button type="button" onClick={() => handleDeleteFin(item.id)} className="p-1 hover:bg-slate-50 text-rose-600 rounded-lg transition cursor-pointer" title={lang === 'ar' ? 'حذف' : 'Delete'}>
                              <Trash2 size={11} strokeWidth={3} />
                            </button>
                          </div>
                          <div className="flex-1 text-right min-w-0 flex items-center justify-end gap-2">
                            <div className="min-w-0">
                              <p className="font-bold text-slate-800">{lang === 'ar' ? item.nameAr : item.nameEn}</p>
                              <div className="flex items-center justify-end gap-1.5 mt-1 text-[10px] font-semibold">
                                <span className="text-rose-600 font-mono font-bold">EGP {item.amount.toLocaleString()}</span>
                                <span className="px-1.5 py-0.5 rounded border font-bold text-[9px] bg-rose-50 text-rose-600 border-rose-200">
                                  {lang === 'ar' ? '(-) استقطاعات ثابتة' : 'Fixed deduction (-)'}
                                </span>
                              </div>
                            </div>
                            <span className="w-3 h-3 rounded-full shrink-0 bg-rose-500" />
                          </div>
                        </div>
                      ))}
                    </div>
                    )}
                  </div>
                </div>
                )}

                {/* 1E. Public Holidays — same card chrome as Employee Groups */}
                {(!maximizedBox || maximizedBox === 'holiday') && (
                <div className={`bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-4 flex flex-col justify-between hover:border-slate-300 transition-all ${maximizedBox === 'holiday' ? 'col-span-1 md:col-span-2' : ''}`}>
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5" dir="ltr">
                      <div className="flex items-center gap-2 shrink-0">
                        <button type="button" onClick={() => handleCatMaximize('holiday')} className={maximizedBox === 'holiday' ? catCircleBtnFill : catCircleBtnOutline} title={maximizedBox === 'holiday' ? (lang === 'ar' ? 'تصغير' : 'Minimize') : (lang === 'ar' ? 'تكبير' : 'Maximize')}>
                          {maximizedBox === 'holiday' ? <Minimize2 className="w-3.5 h-3.5" strokeWidth={2.5} /> : <Maximize2 className="w-3.5 h-3.5" strokeWidth={2.5} />}
                        </button>
                        <button type="button" onClick={() => toggleCatData('holiday')} className={catCircleBtnFill} title={catDataCollapsed.holiday ? (lang === 'ar' ? 'عرض البيانات' : 'Show data') : (lang === 'ar' ? 'إخفاء البيانات' : 'Hide data')}>
                          {catDataCollapsed.holiday ? <ChevronDown className="w-3.5 h-3.5" strokeWidth={2.75} /> : <ChevronUp className="w-3.5 h-3.5" strokeWidth={2.75} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => { setEditingHolidayItem(null); setHolidayNameEn(''); setHolidayNameAr(''); setHolidayPayType('full'); setHolidayCustomPayRate(50); setHolidayCode(''); setActiveHolidayModal(true); }}
                          className="text-[11.5px] font-extrabold bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded-lg flex items-center gap-1 transition shadow-xs cursor-pointer"
                        >
                          <Plus size={12} strokeWidth={3} />
                          <span>{lang === 'ar' ? 'إضافة' : 'Add'}</span>
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-[13.8px] font-black text-slate-700">{lang === 'ar' ? 'الاجازات' : 'Leaves & Holidays'}</h4>
                        <span className="bg-orange-50 text-orange-600 text-[11.5px] font-bold px-2 py-0.5 rounded border border-orange-100">{leaveTypeCatalog.length}</span>
                      </div>
                    </div>

                    <div className="pt-2">
                      <div className="relative w-full" dir="ltr">
                        <Search className="absolute top-2.5 left-2.5 text-slate-400 pointer-events-none" size={12} />
                        <input
                          type="text"
                          value={searchHoliday}
                          onChange={(e) => setSearchHoliday(e.target.value)}
                          placeholder={lang === 'ar' ? 'بحث في الإجازات...' : 'Search leaves...'}
                          className="w-full h-8 pl-8 pr-3 text-[11.5px] bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:border-orange-500 transition-all font-sans text-right"
                        />
                        {searchHoliday && (
                          <button type="button" onClick={() => setSearchHoliday('')} className="absolute top-2 right-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"><X size={12} /></button>
                        )}
                      </div>
                    </div>

                    {!catDataCollapsed.holiday && (
                    <div className="max-h-[480px] overflow-y-auto space-y-1.5 pt-3">
                      {leaveTypeCatalog.filter(item => {
                        const q = searchHoliday.toLowerCase();
                        return !q || item.nameAr.toLowerCase().includes(q) || item.nameEn.toLowerCase().includes(q) || (item.code || '').toLowerCase().includes(q);
                      }).map(item => (
                        <div key={item.id} dir="ltr" className="p-2.5 border border-slate-100 bg-slate-50/60 rounded-xl text-[12.7px] flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1 bg-white border border-slate-150 shadow-xs rounded-lg p-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEditHoliday(item)}
                              className="p-1 hover:bg-slate-50 text-sky-600 rounded-lg transition cursor-pointer"
                              title={lang === 'ar' ? 'تعديل' : 'Edit'}
                            >
                              <Edit2 size={11} strokeWidth={3} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteHoliday(item.id)}
                              className="p-1 hover:bg-slate-50 text-rose-600 rounded-lg transition cursor-pointer"
                              title={lang === 'ar' ? 'حذف' : 'Delete'}
                            >
                              <Trash2 size={11} strokeWidth={3} />
                            </button>
                          </div>
                          <div className="flex-1 text-right min-w-0 flex items-center justify-end gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center justify-end gap-2">
                                {item.code ? (
                                  <span className="bg-orange-100 text-[#FF6900] border border-orange-200 text-[10px] font-black px-1.5 py-0.5 rounded font-mono">{item.code}</span>
                                ) : null}
                                <p className="font-extrabold text-slate-800">{lang === 'ar' ? item.nameAr : item.nameEn}</p>
                              </div>
                              <p className="text-[10px] text-slate-500 font-bold mt-0.5">{leavePayLabel(item)}</p>
                            </div>
                            <span className={cn('w-2.5 h-2.5 rounded-full shrink-0', leaveDotClass(item.payType))} />
                          </div>
                        </div>
                      ))}
                    </div>
                    )}
                  </div>
                </div>
                )}

                {/* Attendance / lateness permits */}
                {(!maximizedBox || maximizedBox === 'permit') && (
                <div className={`bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-4 flex flex-col justify-between hover:border-slate-300 transition-all ${maximizedBox === 'permit' ? 'col-span-1 md:col-span-2' : ''}`}>
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5" dir="ltr">
                      <div className="flex items-center gap-2 shrink-0">
                        <button type="button" onClick={() => handleCatMaximize('permit')} className={maximizedBox === 'permit' ? catCircleBtnFill : catCircleBtnOutline} title={maximizedBox === 'permit' ? (lang === 'ar' ? 'تصغير' : 'Minimize') : (lang === 'ar' ? 'تكبير' : 'Maximize')}>
                          {maximizedBox === 'permit' ? <Minimize2 className="w-3.5 h-3.5" strokeWidth={2.5} /> : <Maximize2 className="w-3.5 h-3.5" strokeWidth={2.5} />}
                        </button>
                        <button type="button" onClick={() => toggleCatData('permit')} className={catCircleBtnFill} title={catDataCollapsed.permit ? (lang === 'ar' ? 'عرض البيانات' : 'Show data') : (lang === 'ar' ? 'إخفاء البيانات' : 'Hide data')}>
                          {catDataCollapsed.permit ? <ChevronDown className="w-3.5 h-3.5" strokeWidth={2.75} /> : <ChevronUp className="w-3.5 h-3.5" strokeWidth={2.75} />}
                        </button>
                        <button type="button" onClick={() => { setEditingPermitId(null); setPermitNameAr(''); setPermitNameEn(''); setPermitPayMode('full'); setPermitCustomAr(''); setPermitCustomEn(''); setActivePermitModal(true); }} className="text-[11.5px] font-extrabold bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded-lg flex items-center gap-1 transition shadow-xs cursor-pointer">
                          <Plus size={12} strokeWidth={3} />
                          <span>{lang === 'ar' ? 'إضافة' : 'Add'}</span>
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-[13.8px] font-black text-slate-700">{lang === 'ar' ? 'اذون انصراف / تأخير' : 'Exit / Delay Permits'}</h4>
                        <span className="bg-orange-50 text-orange-600 text-[11.5px] font-bold px-2 py-0.5 rounded border border-orange-100">{attendancePermits.length}</span>
                      </div>
                    </div>

                    <div className="pt-2">
                      <div className="relative w-full" dir="ltr">
                        <Search className="absolute top-2.5 left-2.5 text-slate-400 pointer-events-none" size={12} />
                        <input type="text" value={searchPermit} onChange={(e) => setSearchPermit(e.target.value)} placeholder={lang === 'ar' ? 'بحث في أذون الانصراف والتأخير...' : 'Search departure / lateness permits...'} className="w-full h-8 pl-8 pr-3 text-[11.5px] bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:border-orange-500 transition-all font-sans text-right" />
                        {searchPermit && (
                          <button type="button" onClick={() => setSearchPermit('')} className="absolute top-2 right-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"><X size={12} /></button>
                        )}
                      </div>
                    </div>

                    {!catDataCollapsed.permit && (
                    <div className="max-h-[480px] overflow-y-auto space-y-1.5 pt-3">
                      {attendancePermits.filter((item) => {
                        const q = searchPermit.toLowerCase();
                        return !q || item.nameAr.toLowerCase().includes(q) || item.nameEn.toLowerCase().includes(q);
                      }).map((item) => (
                        <div key={item.id} dir="ltr" className="p-2.5 border border-slate-100 bg-slate-50/60 rounded-xl text-[12.7px] flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1 bg-white border border-slate-150 shadow-xs rounded-lg p-0.5 shrink-0">
                            <button type="button" onClick={() => startEditPermit(item)} className="p-1 hover:bg-slate-50 text-sky-600 rounded-lg transition cursor-pointer" title={lang === 'ar' ? 'تعديل' : 'Edit'}>
                              <Edit2 size={11} strokeWidth={3} />
                            </button>
                            <button type="button" onClick={() => handleDeletePermit(item.id)} className="p-1 hover:bg-slate-50 text-rose-600 rounded-lg transition cursor-pointer" title={lang === 'ar' ? 'حذف' : 'Delete'}>
                              <Trash2 size={11} strokeWidth={3} />
                            </button>
                          </div>
                          <div className="flex-1 text-right min-w-0 flex items-center justify-end gap-2">
                            <div className="min-w-0">
                              <p className="font-bold text-slate-800">{lang === 'ar' ? item.nameAr : item.nameEn}</p>
                              <p className="text-[10px] text-slate-500 font-semibold mt-0.5">{permitPayLabel(item)}</p>
                            </div>
                            <span className={cn('w-3 h-3 rounded-full shrink-0', permitDotClass(item.payMode))} />
                          </div>
                        </div>
                      ))}
                    </div>
                    )}
                  </div>
                </div>
                )}

                {/* Identity types */}
                {(!maximizedBox || maximizedBox === 'identity') && (
                <div className={`bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-4 flex flex-col justify-between hover:border-slate-300 transition-all ${maximizedBox === 'identity' ? 'col-span-1 md:col-span-2' : ''}`}>
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5" dir="ltr">
                      <div className="flex items-center gap-2 shrink-0">
                        <button type="button" onClick={() => handleCatMaximize('identity')} className={maximizedBox === 'identity' ? catCircleBtnFill : catCircleBtnOutline} title={maximizedBox === 'identity' ? (lang === 'ar' ? 'تصغير' : 'Minimize') : (lang === 'ar' ? 'تكبير' : 'Maximize')}>
                          {maximizedBox === 'identity' ? <Minimize2 className="w-3.5 h-3.5" strokeWidth={2.5} /> : <Maximize2 className="w-3.5 h-3.5" strokeWidth={2.5} />}
                        </button>
                        <button type="button" onClick={() => toggleCatData('identity')} className={catCircleBtnFill} title={catDataCollapsed.identity ? (lang === 'ar' ? 'عرض البيانات' : 'Show data') : (lang === 'ar' ? 'إخفاء البيانات' : 'Hide data')}>
                          {catDataCollapsed.identity ? <ChevronDown className="w-3.5 h-3.5" strokeWidth={2.75} /> : <ChevronUp className="w-3.5 h-3.5" strokeWidth={2.75} />}
                        </button>
                        <button type="button" onClick={() => { setEditingIdentityId(null); setIdentityNameAr(''); setIdentityNameEn(''); setIdentityCode(''); setActiveIdentityModal(true); }} className="text-[11.5px] font-extrabold bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded-lg flex items-center gap-1 transition shadow-xs cursor-pointer">
                          <Plus size={12} strokeWidth={3} />
                          <span>{lang === 'ar' ? 'إضافة' : 'Add'}</span>
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-[13.8px] font-black text-slate-700">{lang === 'ar' ? 'انواع الهويه' : 'Identity Types'}</h4>
                        <span className="bg-orange-50 text-orange-600 text-[11.5px] font-bold px-2 py-0.5 rounded border border-orange-100">{identityTypes.length}</span>
                      </div>
                    </div>

                    <div className="pt-2">
                      <div className="relative w-full" dir="ltr">
                        <Search className="absolute top-2.5 left-2.5 text-slate-400 pointer-events-none" size={12} />
                        <input type="text" value={searchIdentity} onChange={(e) => setSearchIdentity(e.target.value)} placeholder={lang === 'ar' ? 'بحث في أنواع الهوية...' : 'Search identity types...'} className="w-full h-8 pl-8 pr-3 text-[11.5px] bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:border-orange-500 transition-all font-sans text-right" />
                        {searchIdentity && (
                          <button type="button" onClick={() => setSearchIdentity('')} className="absolute top-2 right-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"><X size={12} /></button>
                        )}
                      </div>
                    </div>

                    {!catDataCollapsed.identity && (
                    <div className="max-h-[480px] overflow-y-auto space-y-1.5 pt-3">
                      {identityTypes.filter((item) => {
                        const q = searchIdentity.toLowerCase();
                        return !q || item.nameAr.toLowerCase().includes(q) || item.nameEn.toLowerCase().includes(q) || item.code.toLowerCase().includes(q);
                      }).map((item) => (
                        <div key={item.id} dir="ltr" className="p-2.5 border border-slate-100 bg-slate-50/60 rounded-xl text-[12.7px] flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1 bg-white border border-slate-150 shadow-xs rounded-lg p-0.5 shrink-0">
                            <button type="button" onClick={() => startEditIdentity(item)} className="p-1 hover:bg-slate-50 text-sky-600 rounded-lg transition cursor-pointer" title={lang === 'ar' ? 'تعديل' : 'Edit'}>
                              <Edit2 size={11} strokeWidth={3} />
                            </button>
                            <button type="button" onClick={() => handleDeleteIdentity(item.id)} className="p-1 hover:bg-slate-50 text-rose-600 rounded-lg transition cursor-pointer" title={lang === 'ar' ? 'حذف' : 'Delete'}>
                              <Trash2 size={11} strokeWidth={3} />
                            </button>
                          </div>
                          <div className="flex-1 text-right min-w-0 flex items-center justify-end gap-2">
                            <div className="min-w-0">
                              <p className="font-bold text-slate-800">{lang === 'ar' ? item.nameAr : item.nameEn}</p>
                              <p className="text-[10px] text-slate-400 font-mono font-bold uppercase tracking-wide mt-0.5">{item.code}</p>
                            </div>
                            <span className="w-3 h-3 rounded-full shrink-0 bg-orange-500" />
                          </div>
                        </div>
                      ))}
                    </div>
                    )}
                  </div>
                </div>
                )}

              </div>
              </div>

              {/* Dynamic Pop-up Modal for Holidays Settings */}
              <AnimatePresence>
                {activeHolidayModal && (
                  <div className="fixed inset-0 bg-[#0a1945]/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
                    <motion.div 
                      initial={{ scale: 0.95, opacity: 0, y: -40 }}
                      animate={{ scale: 1, opacity: 1, y: 0 }}
                      exit={{ scale: 0.95, opacity: 0, y: -40 }}
                      className="bg-white border border-gray-300 rounded-3xl overflow-hidden shadow-2xl max-w-sm w-full text-xs select-none"
                    >
                      {/* Modal header */}
                      <div className="flex items-center justify-between bg-orange-500 text-white px-5" style={{ height: '56px' }}>
                        <h3 className="text-xs font-black text-white flex items-center gap-2">
                          <Calendar className="w-5 h-5 text-white" />
                          <span>
                            {editingHolidayItem 
                              ? (lang === 'ar' ? 'تعديل نوع إجازة' : 'Edit Leave Type') 
                              : (lang === 'ar' ? 'إضافة نوع إجازة جديد' : 'Add New Leave Type')}
                          </span>
                        </h3>
                        <button 
                          type="button"
                          onClick={() => { setEditingHolidayItem(null); setActiveHolidayModal(false); }}
                          className="text-white hover:text-orange-100 p-1.5 rounded-lg hover:bg-orange-600 transition cursor-pointer"
                        >
                          <X size={14} strokeWidth={2.5} />
                        </button>
                      </div>

                      <div className="p-6 space-y-4">
                      <form onSubmit={handleSaveHoliday} className="space-y-4 text-left rtl:text-right">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 mb-1 rtl:text-right text-left">
                            {lang === 'ar' ? 'مسمى الإجازة' : 'Leave name'}
                          </label>
                          <input 
                            type="text" 
                            value={holidayNameAr} 
                            onChange={e => {
                              setHolidayNameAr(e.target.value);
                              setHolidayNameEn(e.target.value);
                            }} 
                            placeholder={lang === 'ar' ? 'مثال: إجازة مرضية' : 'e.g. Sick Leave'} 
                            className="w-full p-2.5 bg-slate-50 border border-gray-300 rounded-xl outline-none focus:border-orange-500/50 focus:bg-white transition text-xs font-semibold text-slate-800" 
                            required 
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 mb-1 rtl:text-right text-left">
                            {lang === 'ar' ? 'كود مختصر (اختياري)' : 'Short code (optional)'}
                          </label>
                          <input 
                            type="text" 
                            value={holidayCode} 
                            onChange={e => setHolidayCode(e.target.value)} 
                            placeholder={lang === 'ar' ? 'مثال: م' : 'e.g. S'} 
                            className="w-full p-2.5 bg-slate-50 border border-gray-300 rounded-xl outline-none focus:border-orange-500/50 focus:bg-white transition text-xs font-bold font-mono text-slate-800"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 mb-1 rtl:text-right text-left">
                            {lang === 'ar' ? 'طريقة احتساب الأجر' : 'Pay calculation'}
                          </label>
                          <select
                            value={holidayPayType}
                            onChange={(e) => setHolidayPayType(e.target.value as 'full' | 'unpaid' | 'custom')}
                            className="w-full p-2.5 bg-slate-50 border border-gray-300 rounded-xl outline-none focus:border-orange-500/50 focus:bg-white transition text-xs font-semibold text-slate-800"
                          >
                            <option value="full">{lang === 'ar' ? 'بأجر كامل' : 'Full pay'}</option>
                            <option value="unpaid">{lang === 'ar' ? 'بدون أجر' : 'Unpaid'}</option>
                            <option value="custom">{lang === 'ar' ? 'بأجر مخصص' : 'Custom pay %'}</option>
                          </select>
                        </div>
                        {holidayPayType === 'custom' && (
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 mb-1 rtl:text-right text-left">
                              {lang === 'ar' ? 'نسبة الأجر المخصص %' : 'Custom pay rate %'}
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={holidayCustomPayRate}
                              onChange={(e) => setHolidayCustomPayRate(Number(e.target.value) || 0)}
                              className="w-full p-2.5 bg-slate-50 border border-gray-300 rounded-xl outline-none focus:border-orange-500/50 focus:bg-white transition text-xs font-bold font-mono text-slate-800"
                            />
                          </div>
                        )}
                        <div className="flex items-center gap-2 pt-2 rtl:flex-row-reverse">
                          <button
                            type="submit"
                            disabled={leaveSaving}
                            className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-extrabold rounded-lg text-xs transition cursor-pointer"
                          >
                            {leaveSaving
                              ? (lang === 'ar' ? 'جاري الحفظ…' : 'Saving…')
                              : lang === 'ar'
                                ? (editingHolidayItem ? 'تعديل وحفظ' : 'حفظ نوع الإجازة')
                                : (editingHolidayItem ? 'Update Leave Type' : 'Save Leave Type')}
                          </button>
                          <button 
                            type="button"
                            disabled={leaveSaving}
                            onClick={() => { setEditingHolidayItem(null); setActiveHolidayModal(false); }} 
                            className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-extrabold rounded-lg text-xs transition cursor-pointer"
                          >
                            {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                          </button>
                        </div>
                      </form>
                      </div>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>

              {/* Dynamic Pop-up Modal for Financial Settings */}
              <AnimatePresence>
                {activeFinModal && (
                  <div className="fixed inset-0 bg-[#0a1945]/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
                    <motion.div 
                      initial={{ scale: 0.95, opacity: 0, y: -40 }}
                      animate={{ scale: 1, opacity: 1, y: 0 }}
                      exit={{ scale: 0.95, opacity: 0, y: -40 }}
                      className="bg-white border border-gray-300 rounded-3xl overflow-hidden shadow-2xl max-w-sm w-full text-xs select-none"
                    >
                      {/* Modal header */}
                      <div className="flex items-center justify-between bg-orange-500 text-white px-5" style={{ height: '56px' }}>
                        <h3 className="text-xs font-black text-white flex items-center gap-2">
                          <Calendar className="w-5 h-5 text-white" />
                          <span>
                            {finModalMode === 'fixedDeduction'
                              ? (editingFinItem
                                  ? (lang === 'ar' ? 'تعديل استقطاع ثابت' : 'Edit Fixed Deduction')
                                  : (lang === 'ar' ? 'إضافة استقطاع ثابت جديد' : 'Add New Fixed Deduction'))
                              : (editingFinItem
                                  ? (lang === 'ar' ? 'تعديل البند المالي' : 'Edit Financial Setup Item')
                                  : (lang === 'ar' ? 'إضافة بند مالي جديد' : 'Add Financial Setup Item'))}
                          </span>
                        </h3>
                        <button 
                          type="button"
                          onClick={() => { setEditingFinItem(null); setFinModalMode('all'); setActiveFinModal(false); }}
                          className="text-white hover:text-orange-100 p-1.5 rounded-lg hover:bg-orange-600 transition cursor-pointer"
                        >
                          <X size={14} strokeWidth={2.5} />
                        </button>
                      </div>

                      <div className="p-6 space-y-4">
                      {/* Modal Body Form */}
                      <form onSubmit={handleSaveFinItem} className="space-y-4 text-left rtl:text-right">
                        
                        {finModalMode === 'fixedDeduction' ? (
                          <div>
                            <label className="block text-[10px] font-extrabold text-slate-400 mb-2 rtl:text-right text-left">
                              {lang === 'ar' ? 'نوع البند المالي' : 'Financial Item Category'}
                            </label>
                            <div className="w-full py-2.5 px-3 rounded-lg border border-rose-300 bg-rose-50 text-rose-700 font-extrabold text-center">
                              <span className="text-xs font-black block">{lang === 'ar' ? 'استقطاعات ثابتة' : 'Fixed Deductions'}</span>
                              <span className="text-[9px] opacity-80">Deduction (-)</span>
                            </div>
                          </div>
                        ) : (
                        <div>
                          <label className="block text-[10px] font-extrabold text-slate-400 mb-2 rtl:text-right text-left">
                            {lang === 'ar' ? 'نوع البند المالي' : 'Financial Item Category'}
                          </label>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => setFinType('Allowance')}
                              className={cn(
                                "py-2.5 px-3 rounded-lg border font-bold text-center transition-all flex flex-col items-center justify-center gap-1 cursor-pointer",
                                finType === 'Allowance'
                                  ? "border-emerald-500 bg-emerald-50 text-emerald-700 font-extrabold"
                                  : "border-gray-300 hover:bg-slate-50 text-slate-500"
                              )}
                            >
                              <span className="text-xs font-black">
                                {lang === 'ar' ? 'بدلات (تضاف للراتب)' : 'Allowance (Add)'}
                              </span>
                              <span className="text-[9px] opacity-75">
                                {lang === 'ar' ? 'تُصرف مع المرتب' : 'Allowance'}
                              </span>
                            </button>
                            
                            <button
                              type="button"
                              onClick={() => setFinType('Deduction')}
                              className={cn(
                                "py-2.5 px-3 rounded-lg border font-bold text-center transition-all flex flex-col items-center justify-center gap-1 cursor-pointer",
                                finType === 'Deduction'
                                  ? "border-rose-500 bg-rose-50 text-rose-700 font-extrabold"
                                  : "border-gray-300 hover:bg-slate-50 text-slate-500"
                              )}
                            >
                              <span className="text-xs font-black">
                                {lang === 'ar' ? 'خصومات (تخصم من الراتب)' : 'Deduction (Deduct)'}
                              </span>
                              <span className="text-[9px] opacity-75">
                                {lang === 'ar' ? 'تُستقطع جزائياً' : 'Deduction'}
                              </span>
                            </button>
                          </div>
                        </div>
                        )}

                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 mb-1 rtl:text-right text-left">
                            {lang === 'ar' ? 'المسمى' : 'Name'}
                          </label>
                          <input 
                            type="text" 
                            value={finNameAr} 
                            onChange={e => setFinNameAr(e.target.value)} 
                            placeholder={lang === 'ar' ? 'مثلاً: بدل انتقال / خصم التأمين الطبي' : 'e.g. Transit allowance / medical deduction'} 
                            className="w-full p-2.5 bg-slate-50 border border-gray-300 rounded-xl outline-none focus:border-orange-500/50 focus:bg-white transition text-xs font-semibold text-slate-800" 
                            required 
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 mb-1 rtl:text-right text-left">
                            {lang === 'ar' ? 'القيمة المالية (ج.م)' : 'Value (EGP)'}
                          </label>
                          <input 
                            type="number" 
                            value={finAmount || ''} 
                            onChange={e => setFinAmount(parseFloat(e.target.value) || 0)} 
                            placeholder="e.g. 200" 
                            className="w-full p-2.5 bg-slate-50 border border-gray-300 rounded-xl outline-none focus:border-orange-500/50 focus:bg-white transition text-xs font-bold font-mono text-slate-800"
                            required 
                          />
                        </div>

                        <div className="flex items-center gap-2 pt-2 rtl:flex-row-reverse">
                          <button
                            type="submit"
                            disabled={finSaving}
                            className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-extrabold rounded-lg text-xs transition cursor-pointer"
                          >
                            {finSaving
                              ? (lang === 'ar' ? 'جاري الحفظ…' : 'Saving…')
                              : lang === 'ar'
                                ? (editingFinItem ? 'تعديل وحفظ' : 'حفظ البند المالي')
                                : (editingFinItem ? 'Update Financial Item' : 'Save Item')}
                          </button>
                          <button 
                            type="button" 
                            disabled={finSaving}
                            onClick={() => { setEditingFinItem(null); setFinModalMode('all'); setActiveFinModal(false); }} 
                            className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-extrabold rounded-lg text-xs transition cursor-pointer"
                          >
                            {lang === 'ar' ? 'إلغاء ورجوع' : 'Cancel'}
                          </button>
                        </div>

                      </form>
                      </div>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>

              {/* Permit modal */}
              <AnimatePresence>
                {activePermitModal && (
                  <div className="fixed inset-0 bg-[#0a1945]/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
                    <motion.div
                      initial={{ scale: 0.95, opacity: 0, y: -40 }}
                      animate={{ scale: 1, opacity: 1, y: 0 }}
                      exit={{ scale: 0.95, opacity: 0, y: -40 }}
                      className="bg-white border border-gray-300 rounded-3xl overflow-hidden shadow-2xl max-w-sm w-full text-xs select-none"
                    >
                      <div className="flex items-center justify-between bg-orange-500 text-white px-5" style={{ height: '56px' }}>
                        <h3 className="text-xs font-black text-white flex items-center gap-2">
                          <Clock className="w-5 h-5 text-white" />
                          <span>{editingPermitId ? (lang === 'ar' ? 'تعديل إذن' : 'Edit Permit') : (lang === 'ar' ? 'إضافة إذن جديد' : 'Add New Permit')}</span>
                        </h3>
                        <button type="button" onClick={() => setActivePermitModal(false)} className="text-white hover:text-orange-100 p-1.5 rounded-lg hover:bg-orange-600 transition cursor-pointer">
                          <X size={14} strokeWidth={2.5} />
                        </button>
                      </div>
                      <div className="p-6 space-y-4">
                        <form onSubmit={handleSavePermit} className="space-y-4 text-left rtl:text-right">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 mb-1 rtl:text-right text-left">{lang === 'ar' ? 'مسمى الإذن' : 'Permit name'}</label>
                            <input type="text" value={permitNameAr} onChange={(e) => setPermitNameAr(e.target.value)} placeholder={lang === 'ar' ? 'مثال: إذن انصراف مبكر / إذن تأخير صباحي / إذن مأمورية' : 'e.g. Early leave / morning delay / mission'} className="w-full p-2.5 bg-slate-50 border border-gray-300 rounded-xl outline-none focus:border-orange-500/50 focus:bg-white transition text-xs font-semibold text-slate-800" required />
                          </div>
                          <div>
                            <label className="block text-[10px] font-extrabold text-slate-400 mb-2 rtl:text-right text-left">{lang === 'ar' ? 'طريقة احتساب الإذن' : 'Permit pay calculation'}</label>
                            <div className="grid grid-cols-1 gap-2">
                              {([
                                { id: 'full' as const, ar: 'بأجر كامل', en: 'Full pay' },
                                { id: 'unpaid' as const, ar: 'بدون أجر', en: 'Unpaid' },
                                { id: 'custom' as const, ar: 'بأجر مخصص', en: 'Custom pay' },
                              ]).map((opt) => (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => setPermitPayMode(opt.id)}
                                  className={cn(
                                    'py-2.5 px-3 rounded-lg border font-bold text-right transition-all flex items-center justify-between gap-2 cursor-pointer',
                                    permitPayMode === opt.id
                                      ? 'border-orange-500 bg-orange-50 text-orange-700'
                                      : 'border-gray-300 hover:bg-slate-50 text-slate-500',
                                  )}
                                >
                                  <span className={cn('w-2.5 h-2.5 rounded-full', permitPayMode === opt.id ? 'bg-orange-500' : 'bg-sky-300')} />
                                  <span className="flex-1 text-xs font-black">{lang === 'ar' ? opt.ar : opt.en}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                          {permitPayMode === 'custom' ? (
                            <div>
                              <label className="block text-[10px] font-bold text-slate-400 mb-1 rtl:text-right text-left">{lang === 'ar' ? 'وصف الأجر المخصص' : 'Custom pay description'}</label>
                              <input type="text" value={permitCustomAr} onChange={(e) => setPermitCustomAr(e.target.value)} placeholder={lang === 'ar' ? 'مثلاً: بأجر مخصوم (50% من الأجر الطبيعي)' : 'e.g. Deducted pay (50%)'} className="w-full p-2.5 bg-slate-50 border border-gray-300 rounded-xl outline-none focus:border-orange-500/50 focus:bg-white transition text-xs font-semibold text-slate-800" />
                            </div>
                          ) : null}
                          <div className="flex items-center gap-2 pt-2 rtl:flex-row-reverse">
                            <button type="submit" disabled={orgSaving} className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-extrabold rounded-lg text-xs transition cursor-pointer">
                              {orgSaving ? (lang === 'ar' ? 'جاري الحفظ…' : 'Saving…') : (lang === 'ar' ? 'حفظ الإذن' : 'Save Permit')}
                            </button>
                            <button type="button" disabled={orgSaving} onClick={() => setActivePermitModal(false)} className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-extrabold rounded-lg text-xs transition cursor-pointer">
                              {lang === 'ar' ? 'إلغاء ورجوع' : 'Cancel'}
                            </button>
                          </div>
                        </form>
                      </div>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>

              {/* Identity type modal */}
              <AnimatePresence>
                {activeIdentityModal && (
                  <div className="fixed inset-0 bg-[#0a1945]/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
                    <motion.div
                      initial={{ scale: 0.95, opacity: 0, y: -40 }}
                      animate={{ scale: 1, opacity: 1, y: 0 }}
                      exit={{ scale: 0.95, opacity: 0, y: -40 }}
                      className="bg-white border border-gray-300 rounded-3xl overflow-hidden shadow-2xl max-w-sm w-full text-xs select-none"
                    >
                      <div className="flex items-center justify-between bg-orange-500 text-white px-5" style={{ height: '56px' }}>
                        <h3 className="text-xs font-black text-white flex items-center gap-2">
                          <FileText className="w-5 h-5 text-white" />
                          <span>{editingIdentityId ? (lang === 'ar' ? 'تعديل نوع هوية' : 'Edit Identity Type') : (lang === 'ar' ? 'إضافة نوع هوية جديد' : 'Add New Identity Type')}</span>
                        </h3>
                        <button type="button" onClick={() => setActiveIdentityModal(false)} className="text-white hover:text-orange-100 p-1.5 rounded-lg hover:bg-orange-600 transition cursor-pointer">
                          <X size={14} strokeWidth={2.5} />
                        </button>
                      </div>
                      <div className="p-6 space-y-4">
                        <form onSubmit={handleSaveIdentity} className="space-y-4 text-left rtl:text-right">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 mb-1 rtl:text-right text-left">
                              {lang === 'ar' ? 'مسمى نوع الهوية' : 'Identity type name'} <span className="text-rose-500">*</span>
                            </label>
                            <input type="text" value={identityNameAr} onChange={(e) => setIdentityNameAr(e.target.value)} placeholder={lang === 'ar' ? 'أدخل مسمى نوع الهوية (مثال: بطاقة شخصية، جواز سفر)...' : 'Enter identity type name...'} className="w-full p-2.5 bg-slate-50 border border-gray-300 rounded-xl outline-none focus:border-orange-500/50 focus:bg-white transition text-xs font-semibold text-slate-800" required />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 mb-1 rtl:text-right text-left">{lang === 'ar' ? 'رمز أو كود الهوية (اختياري)' : 'Identity code (optional)'}</label>
                            <input type="text" value={identityCode} onChange={(e) => setIdentityCode(e.target.value)} placeholder={lang === 'ar' ? 'مثال: NID / PASS / DRV' : 'e.g. NID / PASS / DRV'} className="w-full p-2.5 bg-slate-50 border border-gray-300 rounded-xl outline-none focus:border-orange-500/50 focus:bg-white transition text-xs font-semibold text-slate-800 uppercase" />
                          </div>
                          <div className="flex items-center gap-2 pt-2 rtl:flex-row-reverse">
                            <button type="submit" disabled={orgSaving} className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-extrabold rounded-lg text-xs transition cursor-pointer">
                              {orgSaving ? (lang === 'ar' ? 'جاري الحفظ…' : 'Saving…') : (lang === 'ar' ? 'حفظ نوع الهوية' : 'Save Identity Type')}
                            </button>
                            <button type="button" disabled={orgSaving} onClick={() => setActiveIdentityModal(false)} className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-extrabold rounded-lg text-xs transition cursor-pointer">
                              {lang === 'ar' ? 'إلغاء ورجوع' : 'Cancel'}
                            </button>
                          </div>
                        </form>
                      </div>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>

              {/* Dynamic Pop-up Modal for Organization Hierarchy */}
              <AnimatePresence>
                {activeOrgModal && (
                  <div className="fixed inset-0 bg-[#0a1945]/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
                    <motion.div 
                      initial={{ scale: 0.95, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.95, opacity: 0 }}
                      className="bg-white border border-gray-300 rounded-3xl overflow-hidden shadow-2xl max-w-sm w-full text-xs select-none"
                    >
                      {/* Modal header */}
                      <div className="flex items-center justify-between bg-orange-500 text-white px-5" style={{ height: '56px' }}>
                        <h3 className="text-xs font-black text-white flex items-center gap-2">
                          <Layers className="w-5 h-5" />
                          <span>
                            {activeOrgModal === 'dept' && (
                              editingItem 
                                ? (lang === 'ar' ? 'تعديل الإدارة الرئيسية' : 'Edit Department') 
                                : (lang === 'ar' ? 'إضافة إدارة جديدة' : 'Add New Department')
                            )}
                            {activeOrgModal === 'section' && (
                              editingItem 
                                ? (lang === 'ar' ? 'تعديل القسم الفرعي' : 'Edit Section (Sub-Dept)') 
                                : (lang === 'ar' ? 'إضافة قسم فرعي جديد' : 'Add New Section')
                            )}
                            {activeOrgModal === 'title' && (
                              editingItem 
                                ? (lang === 'ar' ? 'تعديل المسمى الوظيفي' : 'Edit Job Title') 
                                : (lang === 'ar' ? 'إضافة مسمى وظيفي جديد' : 'Add Job Title')
                            )}
                            {activeOrgModal === 'group' && (
                              editingItem 
                                ? (lang === 'ar' ? 'تعديل مجموعة الموظفين' : 'Edit Employee Group') 
                                : (lang === 'ar' ? 'إضافة مجموعة موظفين جديدة' : 'Add Employee Group')
                            )}
                          </span>
                        </h3>
                        <button 
                          type="button"
                          onClick={() => { setEditingItem(null); setActiveOrgModal(null); }}
                          className="text-white hover:text-orange-100 p-1.5 rounded-lg hover:bg-orange-600 transition cursor-pointer"
                        >
                          <X size={14} strokeWidth={2.5} />
                        </button>
                      </div>

                      <div className="p-6 space-y-4">
                        {/* Modal Body Forms */}
                        {activeOrgModal === 'dept' && (
                          <form onSubmit={handleCreateDept} className="space-y-3">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 mb-1 rtl:text-right text-left">{lang === 'ar' ? 'الاسم' : 'Name'}</label>
                            <input type="text" value={addDeptAr} onChange={e=>{setAddDeptAr(e.target.value); setAddDeptEn(e.target.value);}} placeholder={lang === 'ar' ? 'مثال: المبيعات' : 'e.g. Sales'} className="w-full p-2.5 bg-slate-50 border border-gray-300 rounded-xl outline-none focus:border-orange-500/50 focus:bg-white transition text-xs" required />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 mb-1 rtl:text-right text-left">{lang === 'ar' ? 'مدير الإدارة المسئول' : 'Department Manager'}</label>
                            <input type="text" value={addDeptMgr} onChange={e=>setAddDeptMgr(e.target.value)} placeholder={lang === 'ar' ? 'مثال: حازم سليمان' : 'Manager Name'} className="w-full p-2.5 bg-slate-50 border border-gray-300 rounded-xl outline-none focus:border-orange-500/50 focus:bg-white transition text-xs" />
                          </div>
                          
                          {/* Footer buttons */}
                          <div className="flex items-center gap-2 pt-2 rtl:flex-row-reverse">
                            <button type="submit" className="flex-1 py-2 bg-orange-500 hover:bg-orange-600 text-white font-extrabold rounded-lg text-xs transition cursor-pointer">
                              {lang === 'ar' 
                                ? (editingItem ? 'تعديل وحفظ' : 'حفظ البيانات') 
                                : (editingItem ? 'Update Department' : 'Save Department')}
                            </button>
                            <button type="button" onClick={() => { setEditingItem(null); setActiveOrgModal(null); }} className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 font-extrabold rounded-lg text-xs transition cursor-pointer">
                              {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                            </button>
                          </div>
                        </form>
                      )}

                      {activeOrgModal === 'section' && (
                        <form onSubmit={handleCreateSection} className="space-y-3">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 mb-1 rtl:text-right text-left">{lang === 'ar' ? 'الاسم' : 'Name'}</label>
                            <input type="text" value={addSectAr} onChange={e=>{setAddSectAr(e.target.value); setAddSectEn(e.target.value);}} placeholder={lang === 'ar' ? 'مثال: الخدمة السريعة' : 'e.g. Retail Branches'} className="w-full p-2.5 bg-slate-50 border border-gray-300 rounded-xl outline-none focus:border-orange-500/50 focus:bg-white transition text-xs" required />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 mb-1 rtl:text-right text-left">{lang === 'ar' ? 'الإدارة التابع لها' : 'Parent Department'}</label>
                            <select value={addSectDept} onChange={e=>setAddSectDept(e.target.value)} className="w-full p-2.5 bg-slate-50 border border-gray-300 rounded-xl outline-none focus:border-orange-500/50 focus:bg-white transition text-xs">
                              {departments.map(d=>(
                                <option key={d.id} value={d.id}>{lang === 'ar' ? d.nameAr : d.nameEn}</option>
                              ))}
                            </select>
                          </div>

                          {/* Footer buttons */}
                          <div className="flex items-center gap-2 pt-2 rtl:flex-row-reverse">
                            <button type="submit" className="flex-1 py-2 bg-orange-500 hover:bg-orange-600 text-white font-extrabold rounded-lg text-xs transition cursor-pointer">
                              {lang === 'ar' 
                                ? (editingItem ? 'تعديل وحفظ' : 'حفظ البيانات') 
                                : (editingItem ? 'Update Section' : 'Save Section')}
                            </button>
                            <button type="button" onClick={() => { setEditingItem(null); setActiveOrgModal(null); }} className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 font-extrabold rounded-lg text-xs transition cursor-pointer">
                              {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                            </button>
                          </div>
                        </form>
                      )}

                      {activeOrgModal === 'title' && (
                        <form onSubmit={handleCreateTitle} className="space-y-3">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 mb-1 rtl:text-right text-left">{lang === 'ar' ? 'الاسم' : 'Title'}</label>
                            <input type="text" value={addTitleAr} onChange={e=>{setAddTitleAr(e.target.value); setAddTitleEn(e.target.value);}} placeholder={lang === 'ar' ? 'مثال: مشرف فرع' : 'e.g. Branch Supervisor'} className="w-full p-2.5 bg-slate-50 border border-gray-300 rounded-xl outline-none focus:border-orange-500/50 focus:bg-white transition text-xs" required />
                          </div>

                          {/* Footer buttons */}
                          <div className="flex items-center gap-2 pt-2 rtl:flex-row-reverse">
                            <button type="submit" className="flex-1 py-2 bg-orange-500 hover:bg-orange-600 text-white font-extrabold rounded-lg text-xs transition cursor-pointer">
                              {lang === 'ar' 
                                ? (editingItem ? 'تعديل وحفظ' : 'حفظ البيانات') 
                                : (editingItem ? 'Update Job Title' : 'Save Title')}
                            </button>
                            <button type="button" onClick={() => { setEditingItem(null); setActiveOrgModal(null); }} className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 font-extrabold rounded-lg text-xs transition cursor-pointer">
                              {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                            </button>
                          </div>
                        </form>
                      )}

                      {activeOrgModal === 'group' && (
                        <form onSubmit={handleCreateGroup} className="space-y-3">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 mb-1 rtl:text-right text-left">{lang === 'ar' ? 'الاسم' : 'Group Name'}</label>
                            <input type="text" value={addGroupAr} onChange={e=>{setAddGroupAr(e.target.value); setAddGroupEn(e.target.value);}} placeholder={lang === 'ar' ? 'مثال: موظفي التسويق' : 'e.g. Sales Staff'} className="w-full p-2.5 bg-slate-50 border border-gray-300 rounded-xl outline-none focus:border-orange-500/50 focus:bg-white transition text-xs" required />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 mb-1 rtl:text-right text-left">{lang === 'ar' ? 'اللون المميز' : 'Highlight Color'}</label>
                            <div className="grid grid-cols-4 gap-2 pt-1">
                              {[
                                { class: 'bg-blue-500', name: lang === 'ar' ? 'أزرق' : 'Blue' },
                                { class: 'bg-orange-500', name: lang === 'ar' ? 'برتقالي' : 'Orange' },
                                { class: 'bg-indigo-500', name: lang === 'ar' ? 'بنفسجي' : 'Indigo' },
                                { class: 'bg-rose-500', name: lang === 'ar' ? 'وردي' : 'Rose' },
                              ].map(colorOpt => (
                                <button
                                  key={colorOpt.class}
                                  type="button"
                                  onClick={() => setAddGroupColor(colorOpt.class)}
                                  className={cn(
                                    "p-2 rounded-lg border flex flex-col items-center gap-1 transition-all text-[9px] font-black cursor-pointer",
                                    addGroupColor === colorOpt.class ? "border-[#0a1945] bg-[#0a1945]/5" : "border-gray-300 hover:bg-slate-50 text-slate-400"
                                  )}
                                >
                                  <span className={cn("w-3 h-3 rounded-full", colorOpt.class)} />
                                  <span>{colorOpt.name}</span>
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Footer buttons */}
                          <div className="flex items-center gap-2 pt-2 rtl:flex-row-reverse">
                            <button
                              type="submit"
                              disabled={orgSaving}
                              className="flex-1 py-2 bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-extrabold rounded-lg text-xs transition cursor-pointer"
                            >
                              {orgSaving
                                ? (lang === 'ar' ? 'جاري الحفظ…' : 'Saving…')
                                : lang === 'ar'
                                  ? (editingItem ? 'تعديل وحفظ' : 'حفظ البيانات')
                                  : (editingItem ? 'Update Group' : 'Save Group')}
                            </button>
                            <button type="button" disabled={orgSaving} onClick={() => { setEditingItem(null); setActiveOrgModal(null); }} className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 font-extrabold rounded-lg text-xs transition cursor-pointer">
                              {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                            </button>
                          </div>
                        </form>
                      )}
                      </div>

                    </motion.div>
                  </div>
                )}
              </AnimatePresence>
            </div>
          )}

          {activeMenu === 'directory' && (
            <StaffDirectoryPanel
              lang={lang}
              staff={staff}
              departments={departments}
              sections={sections}
              onAdd={openAddEmployeeModal}
              onView={(emp) => { setActiveViewTab('job'); setViewingEmp(emp); }}
              onEdit={openEditEmployeeModal}
              onDelete={handleDeleteEmployee}
              triggerToast={triggerHrToast}
            />
          )}

          {/* TAB 3: Shifts config & weekly template periods with holidays toggle */}
          {activeMenu === 'shifts' && (
            <div className={cn("space-y-6", lang === 'ar' && "font-[Cairo]")} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
              
              {/* Header — matches Studio: white card, title+clock, orange add button */}
              <div className="bg-white shadow-sm border border-gray-300 rounded-[8px] h-auto min-h-[76px] px-4 py-3 sm:px-[14px] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0 overflow-hidden">
                  <Clock className="w-5 h-5 text-[#FF6900] shrink-0" strokeWidth={2.25} />
                  <div className="min-w-0 space-y-0.5">
                    <h2 className="text-base sm:text-lg font-bold text-slate-800 truncate leading-tight">
                      {lang === 'ar' ? 'إدارة الورديات' : 'Shift Management'}
                    </h2>
                    <p className="text-[10px] sm:text-xs text-slate-500 truncate leading-tight">
                      {lang === 'ar'
                        ? 'صمم عدد غير محدود من الورديات اليومية متعددة الفترات'
                        : 'Design unlimited daily multi-period work shifts'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditingShiftPreset(null);
                    setShiftPresetName('');
                    setShiftOtMode('monthly_hours');
                    setShiftLateValue(1);
                    setShiftOtValue(1.5);
                    setShiftLateAfterMinutes(15);
                    setShiftOtAfterMinutes(30);
                    setShiftPresetPeriodsCount(1);
                    setShiftPresetDaysLocked({ sun: false, mon: false, tue: false, wed: false, thu: false, fri: true, sat: true });
                    setShiftPresetHours({
                      sun: { p1In: '09:00', p1Out: '17:00', p2In: '17:00', p2Out: '21:00', p3In: '21:00', p3Out: '03:00' },
                      mon: { p1In: '09:00', p1Out: '17:00', p2In: '17:00', p2Out: '21:00', p3In: '21:00', p3Out: '03:00' },
                      tue: { p1In: '09:00', p1Out: '17:00', p2In: '17:00', p2Out: '21:00', p3In: '21:00', p3Out: '03:00' },
                      wed: { p1In: '09:00', p1Out: '17:00', p2In: '17:00', p2Out: '21:00', p3In: '21:00', p3Out: '03:00' },
                      thu: { p1In: '09:00', p1Out: '17:00', p2In: '17:00', p2Out: '21:00', p3In: '21:00', p3Out: '03:00' },
                      fri: { p1In: '09:00', p1Out: '17:00', p2In: '17:00', p2Out: '21:00', p3In: '21:00', p3Out: '03:00' },
                      sat: { p1In: '09:00', p1Out: '17:00', p2In: '17:00', p2Out: '21:00', p3In: '21:00', p3Out: '03:00' },
                    });
                    setActiveShiftModal(true);
                  }}
                  className="h-[36px] min-h-[36px] max-h-[36px] px-4 bg-[#FF6900] hover:bg-[#e65c00] text-white font-black text-[11px] leading-none rounded-[8px] shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0 active:scale-[0.98]"
                >
                  <Plus size={14} strokeWidth={3} className="shrink-0 text-white" />
                  <span className="whitespace-nowrap leading-none">{lang === 'ar' ? 'إضافة وردية جديدة' : 'Add New Shift'}</span>
                </button>
              </div>

              {/* Kanban Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {shifts.filter(shift => !maximizedBox || maximizedBox === shift.id).map(shift => {
                  const shiftWorkers = staff.filter(emp => emp.shiftId === shift.id);
                  return (
                    <motion.div
                      key={shift.id}
                      layoutId={`shift-${shift.id}`}
                      className={`bg-white border border-gray-300 hover:border-orange-500/30 rounded-3xl p-5 shadow-xs transition-all duration-300 relative flex flex-col justify-between space-y-4 ${maximizedBox === shift.id ? 'col-span-1 md:col-span-2 lg:col-span-3' : ''}`}
                    >
                      {/* Top: title RIGHT, badge/expand LEFT (native RTL flex) */}
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-xs font-black text-[#0a1945] flex items-center gap-1.5 text-start no-underline">
                            <span className="w-2.5 h-2.5 rounded-full bg-orange-500 shrink-0" />
                            <span className="no-underline">{lang === 'ar' ? shift.nameAr : shift.nameEn}</span>
                          </h4>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="px-2 py-0.5 bg-slate-50 border border-gray-300 text-slate-500 text-[9px] font-extrabold rounded-md font-mono shrink-0 no-underline">
                              {shift.periodsCount === 1 
                                ? (lang === 'ar' ? 'فترة واحدة' : '1 Period') 
                                : shift.periodsCount === 2 
                                ? (lang === 'ar' ? 'فترتين' : '2 Periods') 
                                : (lang === 'ar' ? '٣ فترات/يوم' : '3 Periods')}
                            </span>
                            <button
                              type="button"
                              onClick={() => setMaximizedBox(maximizedBox === shift.id ? null : shift.id)}
                              className="w-7 h-7 rounded-full border-[2.5px] border-orange-500 bg-white text-orange-500 hover:bg-orange-50 flex items-center justify-center transition duration-150 active:scale-95 cursor-pointer shrink-0 shadow-xs"
                              title="Maximize"
                            >
                              {maximizedBox === shift.id ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 text-[9.5px] font-bold text-slate-400 justify-start no-underline">
                          <Users size={11} className="text-slate-400 shrink-0" />
                          <span className="no-underline">
                            {lang === 'ar' 
                              ? `طاقم العمل: ${shiftWorkers.length} موظف` 
                              : `Assigned: ${shiftWorkers.length} personnel`}
                          </span>
                        </div>
                      </div>

                      <div className="bg-slate-50/50 border border-gray-300 rounded-2xl p-3 space-y-2 text-[10.5px]">
                        <p className="text-[9px] font-black uppercase text-slate-400 select-none border-b pb-1 text-start no-underline">
                          {lang === 'ar' ? 'جدول الدوام وتوقيتات الفترات' : 'Roster Sheet & Hours Map'}
                        </p>
                        
                        <div className="space-y-1.5 max-h-36 overflow-y-auto">
                          {daysOfWeek.map(day => {
                            const isHoliday = !!shift.daysLocked[day.id];
                            const times = shift.hours[day.id] || { p1In: '09:00', p1Out: '17:00', p2In: '17:00', p2Out: '21:00', p3In: '21:00', p3Out: '03:00' };
                            return (
                              <div key={day.id} className="flex items-center justify-between gap-2 border-b border-gray-300/40 pb-1 text-[10px]">
                                <span className={`font-extrabold text-slate-600 shrink-0 text-start no-underline ${maximizedBox === shift.id ? 'text-[13px]' : ''}`}>
                                  {lang === 'ar' ? day.labelAr : day.labelEn}
                                </span>

                                {isHoliday ? (
                                  <span className={`font-bold text-rose-500 px-1 py-0.2 bg-rose-50 border border-rose-100/40 rounded no-underline ${maximizedBox === shift.id ? 'text-[13px]' : 'text-[9px]'}`}>
                                    {lang === 'ar' ? 'عطلة رسمية' : 'Holiday OFF'}
                                  </span>
                                ) : (
                                  <div className={`font-mono text-slate-500 space-y-0.5 text-end ${maximizedBox === shift.id ? 'text-[13px]' : 'text-[9px]'}`}>
                                    <div className="font-semibold text-slate-800 no-underline">
                                      {times.p1In} {times.p1In && '»'} {times.p1Out}
                                    </div>
                                    {shift.periodsCount >= 2 && times.p2In && (
                                      <div className="text-orange-500 font-semibold no-underline">
                                        {times.p2In} » {times.p2Out}
                                      </div>
                                    )}
                                    {shift.periodsCount >= 3 && times.p3In && (
                                      <div className="text-violet-500 font-semibold no-underline">
                                        {times.p3In} » {times.p3Out}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 justify-end text-[9px] text-slate-400 select-none pb-1 border-b border-gray-300">
                        {daysOfWeek.map(day => {
                          const isH = !!shift.daysLocked[day.id];
                          return (
                            <div 
                              key={day.id} 
                              className={cn(
                                "w-4 h-4 rounded-full flex items-center justify-center font-bold font-mono text-[8.5px] uppercase",
                                isH ? "bg-rose-50 text-rose-500 border border-rose-250" : "bg-emerald-50 text-emerald-600 border border-emerald-250"
                              )}
                              title={`${lang === 'ar' ? day.labelAr : day.labelEn}: ${isH ? (lang === 'ar' ? 'إجازة' : 'OFF') : (lang === 'ar' ? 'عمل' : 'ON')}`}
                            >
                              {day.id.slice(0,1)}
                            </div>
                          );
                        })}
                      </div>

                      {/* Actions pushed to the LEFT in RTL (end side) */}
                      <div className="flex items-center gap-2 pt-1 justify-end">
                        <button
                          type="button"
                          onClick={() => handleDeleteShiftPreset(shift.id)}
                          className="px-3.5 py-2 bg-slate-50 hover:bg-rose-50 hover:border-rose-100 text-slate-400 hover:text-rose-500 border border-gray-300 rounded-lg text-xs transition-all cursor-pointer order-2"
                          title={lang === 'ar' ? 'حذف الوردية' : 'Remove Shift Template'}
                        >
                          <Trash2 size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => startEditShiftPreset(shift)}
                          className="flex-1 py-2 bg-slate-50 hover:bg-orange-50 text-slate-600 hover:text-orange-500 border border-gray-300 rounded-lg text-[10.5px] font-extrabold transition-all duration-200 flex items-center justify-center gap-1 cursor-pointer order-1 no-underline"
                        >
                          <Edit2 size={11} />
                          <span className="no-underline">{lang === 'ar' ? 'تعديل التوقيتات' : 'Configuration'}</span>
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {/* Dynamic Shift Presets Pop-up Modal Panel */}
              <AnimatePresence>
                {activeShiftModal && (
                  <div className="fixed inset-0 bg-[#0a1945]/40 backdrop-blur-sm flex items-center justify-center z-50 p-4" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
                    <motion.div
                      initial={{ scale: 0.95, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.95, opacity: 0 }}
                      className={cn(
                        "bg-white border border-gray-300 rounded-3xl p-6 shadow-2xl max-w-2xl w-full space-y-5 text-xs select-none",
                        lang === 'ar' ? "text-right font-[Cairo]" : "text-left"
                      )}
                    >
                      {/* Header: title RIGHT, X LEFT in RTL */}
                      <div className="-mt-6 -mx-6 px-6 py-3 bg-orange-500 rounded-t-3xl flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-3 h-3 rounded-full bg-blue-500 shadow-sm shrink-0" />
                          <h3 className="text-sm font-black text-white drop-shadow-sm no-underline truncate">
                            {editingShiftPreset 
                              ? (lang === 'ar' ? 'تعديل وحفظ إعدادات الوردية' : 'Edit Shift preset parameters') 
                              : (lang === 'ar' ? 'إضافة وتصنيف وردية جديدة' : 'Add Custom Corporate Shift')}
                          </h3>
                        </div>
                        <button 
                          type="button"
                          onClick={() => { setEditingShiftPreset(null); setActiveShiftModal(false); }}
                          className="text-white hover:text-orange-100 p-1.5 rounded-lg hover:bg-orange-600 transition cursor-pointer shrink-0"
                          aria-label="Close"
                        >
                          <X size={15} strokeWidth={2.5} />
                        </button>
                      </div>

                      <form onSubmit={handleSaveShiftPreset} className="space-y-5 max-h-[75vh] overflow-y-auto pe-1">
                        
                        <div>
                          <label className="block text-[10px] font-black text-slate-400 mb-1 text-start no-underline">
                            {lang === 'ar' ? 'اسم الوردية' : 'Shift Name'}
                          </label>
                          <input
                            type="text"
                            value={shiftPresetName}
                            onChange={(e) => setShiftPresetName(e.target.value)}
                            placeholder={lang === 'ar' ? 'مثال: وردية منافذ ومبيعات فترتين' : 'e.g. Double-Period Retail Shift'}
                            className="w-full p-2.5 bg-slate-50 border border-gray-300 rounded-xl outline-none focus:bg-white focus:border-orange-500/50 transition font-extrabold text-slate-700 font-sans text-start"
                            required
                          />
                        </div>

                        <div className="bg-slate-50 p-3.5 rounded-2xl border border-gray-300 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                          <div className="text-start">
                            <h4 className="text-[11px] font-black text-[#0a1945] no-underline">{lang === 'ar' ? 'تقسيم فترات الوردية اليومية' : 'Daily Shift Period System'}</h4>
                            <p className="text-[9.5px] text-slate-450 mt-0.5 no-underline">{lang === 'ar' ? 'اختر عدد فترات العمل المنفصلة التي تسري للوردية خلال اليوم الواحد' : 'Set the concurrent active work shifts/periods occurring daily'}</p>
                          </div>

                          <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                            {[1, 2, 3].map(num => (
                              <button
                                key={num}
                                type="button"
                                onClick={() => setShiftPresetPeriodsCount(num)}
                                className={cn(
                                  "px-3.5 py-1.5 rounded-lg font-black transition-all cursor-pointer text-xs no-underline",
                                  shiftPresetPeriodsCount === num 
                                    ? "bg-[#0a1945] text-white" 
                                    : "bg-white text-slate-600 border border-gray-300 hover:bg-slate-100"
                                )}
                              >
                                {num} {lang === 'ar' ? 'فترات' : 'Periods'}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-3">
                          <h4 className="text-[10px] font-black uppercase tracking-wider text-slate-400 border-b pb-1 text-start no-underline">
                            {lang === 'ar' ? 'تعيين الجدول الزمني وتوقيتات الأسبوع' : 'Daily timing bounds & weekdays templates'}
                          </h4>

                          <div className="grid grid-cols-1 gap-2.5 max-h-[220px] overflow-y-auto overflow-x-auto pb-2 sidebar-scrollbar">
                            {daysOfWeek.map(day => {
                              const isLocked = !!shiftPresetDaysLocked[day.id];
                              const dayHours = shiftPresetHours[day.id] || { p1In: '09:00', p1Out: '17:00', p2In: '17:00', p2Out: '21:00', p3In: '21:05', p3Out: '03:00' };
                              return (
                                <div key={day.id} className="p-2.5 border border-gray-300 rounded-2xl bg-white hover:border-gray-300 transition-all flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs" style={{ minWidth: shiftPresetPeriodsCount === 3 ? '850px' : 'auto' }}>
                                  
                                  {/* Day name + work-day checkbox on the RIGHT in RTL */}
                                  <div className="flex items-center gap-2.5 w-full sm:w-1/4 justify-start shrink-0">
                                    <label htmlFor={`daylock-${day.id}`} className="cursor-pointer text-start min-w-0">
                                      <p className="font-extrabold text-slate-800 no-underline">{lang === 'ar' ? day.labelAr : day.labelEn}</p>
                                      <p className={cn(
                                        "text-[8.5px] font-extrabold uppercase mt-0.2 no-underline",
                                        isLocked ? "text-rose-500" : "text-emerald-600"
                                      )}>
                                        {isLocked ? (lang === 'ar' ? 'إجازة' : 'Holiday') : (lang === 'ar' ? 'يوم عمل' : 'Duty Day')}
                                      </p>
                                    </label>
                                    <input 
                                      type="checkbox"
                                      id={`daylock-${day.id}`}
                                      checked={!isLocked}
                                      onChange={() => {
                                        setShiftPresetDaysLocked(prev => ({ ...prev, [day.id]: !prev[day.id] }));
                                      }}
                                      className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-450 w-4 h-4 cursor-pointer shrink-0"
                                    />
                                  </div>

                                  <div className="flex-1">
                                    {isLocked ? (
                                      <div className="p-2 bg-rose-50/55 border border-dashed border-rose-100/50 rounded-xl text-center text-[9px] font-black text-rose-500 uppercase no-underline">
                                        ❌ {lang === 'ar' ? 'معطل - إجازة أسبوعية رسمية' : 'OFF - HOLIDAY SPECIFIED'}
                                      </div>
                                    ) : (
                                      <div className={`grid grid-cols-2 ${shiftPresetPeriodsCount === 1 ? 'sm:grid-cols-2' : shiftPresetPeriodsCount === 2 ? 'sm:grid-cols-4' : 'sm:grid-cols-6'} gap-2.5`}>
                                        
                                        {shiftPresetPeriodsCount >= 1 && (
                                          <>
                                            <div className="p-2 px-3 bg-slate-50/70 border border-gray-300 rounded-xl">
                                              <p className="text-[9.5px] font-black uppercase text-slate-400 mb-1.5 text-start no-underline">{lang === 'ar' ? 'ف1 - حضور' : 'P1 - In'}</p>
                                              <input 
                                                type="time" 
                                                value={dayHours.p1In} 
                                                onChange={e => {
                                                  setShiftPresetHours(prev => ({
                                                    ...prev,
                                                    [day.id]: { ...(prev[day.id] || dayHours), p1In: e.target.value }
                                                  }));
                                                }}
                                                className="bg-white border-2 border-gray-300 rounded-xl p-2 md:p-2.5 w-full text-center font-black text-[#0a1945] focus:border-orange-500/50 outline-none transition-all font-mono text-base md:text-[18px]"
                                              />
                                            </div>
                                            <div className="p-2 px-3 bg-slate-50/70 border border-gray-300 rounded-xl">
                                              <p className="text-[9.5px] font-black uppercase text-slate-400 mb-1.5 text-start no-underline">{lang === 'ar' ? 'ف1 - انصراف' : 'P1 - Out'}</p>
                                              <input 
                                                type="time" 
                                                value={dayHours.p1Out} 
                                                onChange={e => {
                                                  setShiftPresetHours(prev => ({
                                                    ...prev,
                                                    [day.id]: { ...(prev[day.id] || dayHours), p1Out: e.target.value }
                                                  }));
                                                }}
                                                className="bg-white border-2 border-gray-300 rounded-xl p-2 md:p-2.5 w-full text-center font-black text-[#0a1945] focus:border-orange-500/50 outline-none transition-all font-mono text-base md:text-[18px]"
                                              />
                                            </div>
                                          </>
                                        )}

                                        {shiftPresetPeriodsCount >= 2 && (
                                          <>
                                            <div className="p-2 px-3 bg-slate-50/70 border border-gray-300 rounded-xl">
                                              <p className="text-[9.5px] font-black uppercase text-orange-400 mb-1.5 text-start no-underline">{lang === 'ar' ? 'ف2 - حضور' : 'P2 - In'}</p>
                                              <input 
                                                type="time" 
                                                value={dayHours.p2In} 
                                                onChange={e => {
                                                  setShiftPresetHours(prev => ({
                                                    ...prev,
                                                    [day.id]: { ...(prev[day.id] || dayHours), p2In: e.target.value }
                                                  }));
                                                }}
                                                className="bg-white border-2 border-gray-300 rounded-xl p-2 md:p-2.5 w-full text-center font-black text-orange-600 focus:border-orange-500/50 outline-none transition-all font-mono text-base md:text-[18px]"
                                              />
                                            </div>
                                            <div className="p-2 px-3 bg-slate-50/70 border border-gray-300 rounded-xl">
                                              <p className="text-[9.5px] font-black uppercase text-orange-400 mb-1.5 text-start no-underline">{lang === 'ar' ? 'ف2 - انصراف' : 'P2 - Out'}</p>
                                              <input 
                                                type="time" 
                                                value={dayHours.p2Out} 
                                                onChange={e => {
                                                  setShiftPresetHours(prev => ({
                                                    ...prev,
                                                    [day.id]: { ...(prev[day.id] || dayHours), p2Out: e.target.value }
                                                  }));
                                                }}
                                                className="bg-white border-2 border-gray-300 rounded-xl p-2 md:p-2.5 w-full text-center font-black text-orange-600 focus:border-orange-500/50 outline-none transition-all font-mono text-base md:text-[18px]"
                                              />
                                            </div>
                                          </>
                                        )}

                                        {shiftPresetPeriodsCount >= 3 && (
                                          <>
                                            <div className="p-2 px-3 bg-[#fbf5ff] border border-violet-100 rounded-xl">
                                              <p className="text-[9.5px] font-black uppercase text-violet-500 mb-1.5 text-start no-underline">{lang === 'ar' ? 'ف3 - حضور' : 'P3 - In'}</p>
                                              <input 
                                                type="time" 
                                                value={dayHours.p3In} 
                                                onChange={e => {
                                                  setShiftPresetHours(prev => ({
                                                    ...prev,
                                                    [day.id]: { ...(prev[day.id] || dayHours), p3In: e.target.value }
                                                  }));
                                                }}
                                                className="bg-white border-2 border-gray-300 rounded-xl p-2 md:p-2.5 w-full text-center font-black text-violet-600 focus:border-orange-500/50 outline-none transition-all font-mono text-base md:text-[18px]"
                                              />
                                            </div>
                                            <div className="p-2 px-3 bg-[#fbf5ff] border border-violet-100 rounded-xl">
                                              <p className="text-[9.5px] font-black uppercase text-violet-500 mb-1.5 text-start no-underline">{lang === 'ar' ? 'ف3 - انصراف' : 'P3 - Out'}</p>
                                              <input 
                                                type="time" 
                                                value={dayHours.p3Out} 
                                                onChange={e => {
                                                  setShiftPresetHours(prev => ({
                                                    ...prev,
                                                    [day.id]: { ...(prev[day.id] || dayHours), p3Out: e.target.value }
                                                  }));
                                                }}
                                                className="bg-white border-2 border-gray-300 rounded-xl p-2 md:p-2.5 w-full text-center font-black text-violet-600 focus:border-orange-500/50 outline-none transition-all font-mono text-base md:text-[18px]"
                                              />
                                            </div>
                                          </>
                                        )}

                                      </div>
                                    )}
                                  </div>

                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Overtime / lateness calculation for this shift */}
                        <div className="space-y-3 border-t border-orange-200 pt-4">
                          <h4 className="text-[12px] font-black text-[#0a1945] text-start no-underline">
                            {lang === 'ar' ? 'طريقة احتساب الإضافي / التأخير للوردية' : 'Overtime / lateness calculation method'}
                          </h4>

                          <button
                            type="button"
                            onClick={() => setShiftOtMode('monthly_hours')}
                            className={cn(
                              'w-full text-start rounded-2xl border-2 p-3.5 space-y-3 transition cursor-pointer',
                              shiftOtMode === 'monthly_hours'
                                ? 'border-orange-500 bg-orange-50/40'
                                : 'border-gray-200 bg-white hover:border-gray-300',
                            )}
                          >
                            <div className="flex items-start gap-2">
                              <span className={cn(
                                'mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0',
                                shiftOtMode === 'monthly_hours' ? 'bg-orange-500 border-orange-500 text-white' : 'border-slate-300 bg-white',
                              )}>
                                {shiftOtMode === 'monthly_hours' ? <Check size={10} strokeWidth={3} /> : null}
                              </span>
                              <p className="text-[11px] font-extrabold text-slate-700 leading-snug">
                                {lang === 'ar'
                                  ? 'احتساب العمل بالساعة والتأخير / الإضافي على إجمالي الساعات خلال الشهر'
                                  : 'Calculate work by the hour; lateness/overtime against total monthly hours'}
                              </p>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" onClick={(e) => e.stopPropagation()}>
                              <label className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold text-slate-600">
                                <span>{lang === 'ar' ? 'يتم حساب ساعة التأخير بقيمة' : 'Lateness hour equals'}</span>
                                <input
                                  type="number"
                                  step="0.1"
                                  min="0"
                                  value={shiftLateValue}
                                  onChange={(e) => { setShiftOtMode('monthly_hours'); setShiftLateValue(parseFloat(e.target.value) || 0); }}
                                  className="w-14 px-2 py-1.5 rounded-lg border border-gray-300 bg-white text-center font-black text-[#0a1945]"
                                />
                                <span>{lang === 'ar' ? 'ساعة من الوقت العادي' : 'of normal hour'}</span>
                              </label>
                              <label className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold text-slate-600">
                                <span>{lang === 'ar' ? 'يتم حساب ساعة الإضافي بقيمة' : 'Overtime hour equals'}</span>
                                <input
                                  type="number"
                                  step="0.1"
                                  min="0"
                                  value={shiftOtValue}
                                  onChange={(e) => { setShiftOtMode('monthly_hours'); setShiftOtValue(parseFloat(e.target.value) || 0); }}
                                  className="w-14 px-2 py-1.5 rounded-lg border border-gray-300 bg-white text-center font-black text-[#0a1945]"
                                />
                                <span>{lang === 'ar' ? 'ساعة من الوقت العادي' : 'of normal hour'}</span>
                              </label>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => setShiftOtMode('custom')}
                            className={cn(
                              'w-full text-start rounded-2xl border-2 p-3.5 space-y-3 transition cursor-pointer',
                              shiftOtMode === 'custom'
                                ? 'border-orange-500 bg-orange-50/40'
                                : 'border-gray-200 bg-slate-50/80 hover:border-gray-300',
                            )}
                          >
                            <div className="flex items-start gap-2">
                              <span className={cn(
                                'mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0',
                                shiftOtMode === 'custom' ? 'bg-orange-500 border-orange-500 text-white' : 'border-slate-300 bg-white',
                              )}>
                                {shiftOtMode === 'custom' ? <Check size={10} strokeWidth={3} /> : null}
                              </span>
                              <p className="text-[11px] font-extrabold text-slate-700 leading-snug">
                                {lang === 'ar' ? 'حساب تأخير / إضافي مخصص' : 'Custom lateness / overtime calculation'}
                              </p>
                            </div>
                            <div className="space-y-2.5" onClick={(e) => e.stopPropagation()}>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <label className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold text-slate-600">
                                  <span>{lang === 'ar' ? 'يتم احتساب التأخير بعد الحضور متأخر ب' : 'Count lateness after arriving late by'}</span>
                                  <input
                                    type="number"
                                    min="0"
                                    value={shiftLateAfterMinutes}
                                    onChange={(e) => { setShiftOtMode('custom'); setShiftLateAfterMinutes(parseInt(e.target.value, 10) || 0); }}
                                    className="w-14 px-2 py-1.5 rounded-lg border border-gray-300 bg-white text-center font-black text-[#0a1945]"
                                  />
                                  <span>{lang === 'ar' ? 'دقيقة' : 'min'}</span>
                                </label>
                                <label className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold text-slate-600">
                                  <span>{lang === 'ar' ? 'يتم احتساب الإضافي بعد' : 'Count overtime after'}</span>
                                  <input
                                    type="number"
                                    min="0"
                                    value={shiftOtAfterMinutes}
                                    onChange={(e) => { setShiftOtMode('custom'); setShiftOtAfterMinutes(parseInt(e.target.value, 10) || 0); }}
                                    className="w-14 px-2 py-1.5 rounded-lg border border-gray-300 bg-white text-center font-black text-[#0a1945]"
                                  />
                                  <span>{lang === 'ar' ? 'دقيقة' : 'min'}</span>
                                </label>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <label className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold text-slate-600">
                                  <span>{lang === 'ar' ? 'يتم حساب ساعة التأخير بقيمة' : 'Lateness hour equals'}</span>
                                  <input
                                    type="number"
                                    step="0.1"
                                    min="0"
                                    value={shiftLateValue}
                                    onChange={(e) => { setShiftOtMode('custom'); setShiftLateValue(parseFloat(e.target.value) || 0); }}
                                    className="w-14 px-2 py-1.5 rounded-lg border border-gray-300 bg-white text-center font-black text-[#0a1945]"
                                  />
                                  <span>{lang === 'ar' ? 'ساعة من الوقت العادي' : 'of normal hour'}</span>
                                </label>
                                <label className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold text-slate-600">
                                  <span>{lang === 'ar' ? 'يتم حساب ساعة الإضافي بقيمة' : 'Overtime hour equals'}</span>
                                  <input
                                    type="number"
                                    step="0.1"
                                    min="0"
                                    value={shiftOtValue}
                                    onChange={(e) => { setShiftOtMode('custom'); setShiftOtValue(parseFloat(e.target.value) || 0); }}
                                    className="w-14 px-2 py-1.5 rounded-lg border border-gray-300 bg-white text-center font-black text-[#0a1945]"
                                  />
                                  <span>{lang === 'ar' ? 'ساعة من الوقت العادي' : 'of normal hour'}</span>
                                </label>
                              </div>
                            </div>
                          </button>
                        </div>

                        {/* Primary save on the RIGHT in RTL */}
                        <div className="flex items-center gap-3 pt-3 border-t">
                          <button
                            type="submit"
                            className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-extrabold rounded-lg transition cursor-pointer text-xs no-underline flex items-center justify-center gap-1.5"
                          >
                            <Check size={14} strokeWidth={3} />
                            <span>
                              {lang === 'ar'
                                ? (editingShiftPreset ? 'حفظ لجميع التوقيتات' : 'إضافة وحفظ الوردية')
                                : (editingShiftPreset ? 'Confirm Timings Update' : 'Add & save shift')}
                            </span>
                          </button>
                          
                          <button
                            type="button"
                            onClick={() => { setEditingShiftPreset(null); setActiveShiftModal(false); }}
                            className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-550 font-black rounded-lg transition cursor-pointer text-xs no-underline flex items-center justify-center gap-1.5"
                          >
                            <ArrowLeft size={14} strokeWidth={2.5} />
                            <span>{lang === 'ar' ? 'إلغاء ورجوع' : 'Cancel'}</span>
                          </button>
                        </div>

                      </form>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* TAB 4: Attendance & Biometric Data Import */}
          {activeMenu === 'attendance' && (
            <div className="space-y-4">
              
              {/* Studio header bar */}
              <div className="bg-white shadow-sm border border-gray-300 rounded-[8px] h-[76px] pt-[9px] pb-[9px] px-[10px] my-0 -mx-[8px] mb-5">
                <div className="flex items-center justify-between h-full gap-4">
                  <div className="space-y-0.5 overflow-hidden">
                    <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate">
                      <ClipboardList className="w-5 h-5 text-orange-500 shrink-0" />
                      <span className="truncate">{lang === 'ar' ? 'إدارة الحضور والانصراف والبصمة' : 'Attendance & Biometrics Management'}</span>
                    </h2>
                    <p className="text-[10px] sm:text-xs text-slate-500 truncate">
                      {lang === 'ar'
                        ? 'سجل حضور وانصراف الموظفين يدوياً أو قم باستيراد ملفات الدوام والخصائص الحيوية لجهاز البصمة'
                        : 'Record staff attendance manually or import biometric logs from file'}
                    </p>
                  </div>
                  <div className="flex flex-col justify-center gap-1 shrink-0">
                    <button
                      onClick={() => {
                        setManualAttendanceType('in');
                        setManualAttendanceEmpId(staff[0]?.id || '');
                        setManualAttendanceBranch('b1');
                        const now = new Date();
                        const hours = String(now.getHours()).padStart(2, '0');
                        const mins = String(now.getMinutes()).padStart(2, '0');
                        setManualAttendanceTime(`${hours}:${mins}`);
                        setIsManualAttendanceOpen(true);
                      }}
                      className="w-[110px] sm:w-[130px] h-[26px] sm:h-[28px] px-2 text-[10px] sm:text-[11px] font-black text-white bg-emerald-600 hover:bg-emerald-700 rounded-[5px] shadow-xs cursor-pointer flex items-center justify-center gap-1.5 transition-all outline-none active:scale-95"
                    >
                      <Check size={13} className="shrink-0 stroke-[3]" />
                      <span className="whitespace-nowrap">{lang === 'ar' ? 'تسجيل حضور' : 'Clock In'}</span>
                    </button>
                    <button
                      onClick={() => {
                        setManualAttendanceType('out');
                        setManualAttendanceEmpId(staff[0]?.id || '');
                        setManualAttendanceBranch('b1');
                        const now = new Date();
                        const hours = String(now.getHours()).padStart(2, '0');
                        const mins = String(now.getMinutes()).padStart(2, '0');
                        setManualAttendanceTime(`${hours}:${mins}`);
                        setIsManualAttendanceOpen(true);
                      }}
                      className="w-[110px] sm:w-[130px] h-[26px] sm:h-[28px] px-2 text-[10px] sm:text-[11px] font-black text-white bg-rose-600 hover:bg-rose-700 rounded-[5px] shadow-xs cursor-pointer flex items-center justify-center gap-1.5 transition-all outline-none active:scale-95"
                    >
                      <X size={13} className="shrink-0 stroke-[3]" />
                      <span className="whitespace-nowrap">{lang === 'ar' ? 'تسجيل انصراف' : 'Clock Out'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Attendance logs table full width layout */}
              <div className="space-y-4">
                  <div className="bg-white border-4 border-white rounded-2xl overflow-visible shadow-md relative hidden md:block">
                    <div className="p-3.5 border-b border-gray-300 bg-slate-50/50 hidden md:flex flex-col sm:flex-row justify-between items-start sm:items-center rtl:flex-row-reverse gap-3.5 min-h-[48px] h-auto">
                      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2.5 w-full sm:w-auto flex-1 max-w-md" style={{ direction: 'ltr' }}>
                        <div className="relative flex-1 flex items-center min-w-0">
                          <Search size={14} className="absolute left-3 rtl:right-3 rtl:left-auto text-slate-400 pointer-events-none" />
                          <input 
                            type="text"
                            value={attendanceSearchTerm}
                            onChange={e => setAttendanceSearchTerm(e.target.value)}
                            placeholder={lang === 'ar' ? 'البحث باسم الموظف...' : 'Search employee...'}
                            style={{ height: '36px' }}
                            className="w-full text-xs p-2 pl-8 pr-8 rtl:pr-8 rtl:pl-8 bg-white border border-gray-300 rounded-xl outline-none focus:border-orange-400 transition h-[36px]"
                          />
                          {attendanceSearchTerm && (
                            <button
                              onClick={() => setAttendanceSearchTerm('')}
                              className="absolute right-3 rtl:left-3 rtl:right-auto top-1/2 -translate-y-1/2 p-0.5 text-slate-450 hover:text-orange-500 rounded-lg hover:bg-slate-100 transition cursor-pointer"
                              title={lang === 'ar' ? 'مسح البحث' : 'Clear search'}
                            >
                              <X size={13} />
                            </button>
                          )}
                        </div>

                        {attendanceDirViewMode === 'table' && (
                          <div className="relative group/filter shrink-0">
                            <button
                              onClick={() => setIsAttendanceColumnFiltersOpen(!isAttendanceColumnFiltersOpen)}
                              style={{ height: '36px' }}
                              className={cn(
                                "p-2 px-3 text-xs font-black rounded-lg border transition flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap min-h-[36px]",
                                isAttendanceColumnFiltersOpen 
                                  ? "bg-[#0a1945] text-white border-[#0a1945]" 
                                  : "bg-white text-black border-gray-300 hover:border-orange-400 hover:text-orange-500"
                              )}
                            >
                              <Filter size={13} className="text-orange-500" />
                            </button>
                            
                            <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover/filter:block bg-slate-800 text-white text-[10px] py-1 px-2 rounded shadow-lg whitespace-nowrap z-50 font-bold font-sans pointer-events-none">
                              {lang === 'ar' ? 'بحث متقدم' : 'Advanced Search'}
                            </div>
                          </div>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-2 w-full justify-between sm:w-auto sm:justify-start" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
                    <div className="relative group/settings">
                          <button 
                            onClick={() => {
                              setTempAttendanceVisibleColumns({ ...attendanceVisibleColumns });
                              setAttendanceColumnSettingsOpen(!attendanceColumnSettingsOpen);
                            }}
                            style={{ height: '36px' }}
                            className="p-2 text-black hover:text-orange-500 bg-white border border-gray-300 hover:border-orange-400 rounded-lg hover:shadow-xs transition cursor-pointer flex items-center justify-center font-black text-[11px] min-h-[36px] w-[36px]"
                          >
                            <Settings size={14} className="text-orange-500 animate-spin-hover" />
                          </button>
                          
                          <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover/settings:block bg-slate-800 text-white text-[10px] py-1 px-2 rounded shadow-lg whitespace-nowrap z-50 font-bold font-sans pointer-events-none">
                            {lang === 'ar' ? 'تخصيص الأعمدة' : 'Customize Columns'}
                          </div>
                        
                          <AnimatePresence>
                            {attendanceColumnSettingsOpen && (
                              <div className="absolute right-0 left-auto mt-2 w-64 bg-white rounded-2xl border border-gray-300 shadow-2xl z-50 p-3.5 text-xs text-right">
                                <div className="pb-2 border-b border-gray-300 mb-2.5">
                                  <h4 className="font-extrabold text-slate-800 text-[12px] text-left rtl:text-right">{lang === 'ar' ? 'اختر الأعمدة' : 'Choose Columns'}</h4>
                                </div>
                                
                                <div className="space-y-2.5 max-h-68 overflow-y-auto">
                                  {Object.entries({
                                    user: { en: 'User', ar: 'المستخدم' },
                                    branch: { en: 'Branch', ar: 'الفرع' },
                                    totalTime: { en: 'Total Time', ar: 'إجمالي الوقت' },
                                    period1: { en: 'Period 1 Duty', ar: 'الفترة الأولى (1)' },
                                    period2: { en: 'Period 2 Duty', ar: 'الفترة الثانية (2)' },
                                    period3: { en: 'Period 3 Duty', ar: 'الفترة الثالثة (3)' },
                                    deviceType: { en: 'Device / Type', ar: 'الحال والوسيلة' },
                                    actions: { en: 'Actions Column', ar: 'خيارات الإجراءات' }
                                  }).map(([key, label]) => (
                                    <div key={key} className="flex items-center gap-2 py-0.5 select-none rtl:flex-row-reverse">
                                      <GripVertical size={12} className="text-slate-400 shrink-0" />
                                      
                                      <label className="flex items-center gap-2 w-full cursor-pointer select-none font-bold text-slate-700 text-left rtl:text-right flex-row rtl:flex-row-reverse">
                                        <input 
                                          type="checkbox" 
                                          checked={tempAttendanceVisibleColumns[key]} 
                                          onChange={(e) => setTempAttendanceVisibleColumns(prev => ({ ...prev, [key]: e.target.checked }))}
                                          className="w-4 h-4 rounded border border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer transition shrink-0"
                                        />
                                        <span className="text-[10px] font-semibold text-slate-700 truncate">{lang === 'ar' ? label.ar : label.en}</span>
                                      </label>
                                    </div>
                                  ))}
                                </div>
                                
                                <div className="mt-3.5 pt-2.5 border-t border-black flex items-center justify-between gap-1">
                                  <button 
                                    onClick={() => setTempAttendanceVisibleColumns({ user: true, branch: true, totalTime: true, period1: true, period2: true, period3: true, deviceType: true, actions: true })}
                                    className="px-1.5 py-1 border border-gray-300 text-slate-700 hover:text-[#0a1945] bg-white rounded-lg text-[8.5px] font-bold transition cursor-pointer uppercase tracking-tight"
                                  >
                                    {lang === 'ar' ? 'إعادة' : 'RESET'}
                                  </button>
                                  <div className="flex items-center gap-1">
                                    <button 
                                      onClick={() => setAttendanceColumnSettingsOpen(false)}
                                      className="px-1.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-650 rounded-lg text-[8.5px] font-bold transition cursor-pointer uppercase tracking-tight"
                                    >
                                      {lang === 'ar' ? 'إلغاء' : 'CANCEL'}
                                    </button>
                                    <button 
                                      onClick={() => {
                                        setAttendanceVisibleColumns({ ...tempAttendanceVisibleColumns });
                                        setAttendanceColumnSettingsOpen(false);
                                        triggerHrToast(lang === 'ar' ? 'تم تطبيق تفضيلات أرشيف الحضور' : 'Attendance table layout applied!');
                                      }}
                                      className="px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[8.5px] font-bold hover:shadow-xs transition cursor-pointer uppercase tracking-tight"
                                    >
                                      {lang === 'ar' ? 'تطبيق' : 'APPLY'}
                                    </button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </AnimatePresence>
                        </div>
                    <div className="relative shrink-0" style={{ height: '36px', width: '36px' }} title={lang === 'ar' ? 'تحميل / تصدير' : 'Download / Export'}>
                      <ExportDataButton
                        lang={lang}
                        hideText
                        onToast={triggerHrToast}
                        onCopy={() => triggerHrToast(lang === 'ar' ? 'تم نسخ سجل الحضور' : 'Attendance copied!')}
                        onPrint={() => triggerHrToast(lang === 'ar' ? 'تم فتح خيارات الطباعة للحضور' : 'Print attendance!')}
                        className="w-full h-full block"
                        buttonClassName="!w-[36px] !h-[36px] !min-h-[36px]"
                      />
                    </div>
                    <div className="relative group/toggle">
                          <button
                            onClick={() => setAttendanceDirViewMode(attendanceDirViewMode === 'table' ? 'kanban' : 'table')}
                            style={{ height: '36px' }}
                            className="flex items-center justify-center gap-1.5 p-2 px-3 bg-white border border-gray-300 rounded-lg hover:border-orange-400 hover:text-orange-500 text-slate-650 hover:shadow-xs transition cursor-pointer select-none min-h-[36px] text-[11px] font-black"
                          >
                            {attendanceDirViewMode === 'table' ? (
                              <>
                                <LayoutGrid size={14} className="text-orange-500" />
                                <span className="font-sans">
                                  {lang === 'ar' ? 'بطاقات' : 'Cards'}
                                </span>
                              </>
                            ) : (
                              <>
                                <List size={14} className="text-orange-500" />
                                <span className="font-sans">
                                  {lang === 'ar' ? 'جدول' : 'Table'}
                                </span>
                              </>
                            )}
                          </button>
                          
                          <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover/toggle:block bg-slate-800 text-white text-[10px] py-1 px-2 rounded shadow-lg whitespace-nowrap z-50 font-bold font-sans pointer-events-none">
                            {attendanceDirViewMode === 'table' 
                              ? (lang === 'ar' ? 'تحويل لعرض البطاقات' : 'Switch to Cards view')
                              : (lang === 'ar' ? 'تحويل للجدول الكلاسيكي' : 'Switch to Classic Table view')
                            }
                          </div>
                        </div>
                    <button
                      type="button"
                      onClick={() => {
                        triggerHrToast(
                          lang === 'ar'
                            ? 'استيراد البصمة يتم عبر الربط الفعلي بجهاز الحضور — لا توجد بيانات تجريبية'
                            : 'Biometric import requires a live device connection — no demo rows are injected',
                        );
                      }}
                      className="h-[32px] px-3 text-xs font-black text-orange-600 bg-orange-50 hover:bg-orange-100 border border-orange-200 rounded-[5px] shadow-none cursor-pointer flex items-center justify-center gap-1.5 transition-all outline-none shrink-0"
                    >
                      <Upload size={14} className="text-orange-500 shrink-0" />
                      <span>{lang === 'ar' ? 'استيراد بيانات البصمة' : 'Import Biometrics'}</span>
                    </button>
                    <div className="relative group/date">
                           <input 
                             type="date" 
                             value={attendanceDate} 
                             onChange={e=>setAttendanceDate(e.target.value)} 
                             style={{ height: '36px' }}
                             className="p-1 px-2 bg-white border border-gray-300 rounded-[5px] text-[11px] font-bold font-mono outline-none w-full sm:w-auto min-h-[36px] hover:border-[#FF6900] focus:border-[#FF6900] transition-colors shadow-none text-slate-700" 
                           />
                        </div>
                  </div>
                    </div>
                  </div>

                  <div className="bg-white border border-gray-300 rounded-3xl overflow-hidden shadow-sm flex flex-col">
                    {/* Desktop table layout: visible only on medium screens and up */}
                    <div className="hidden md:block overflow-x-auto max-h-[480px] overflow-y-auto relative">
                      <table className="w-full text-left rlt:text-right text-xs table-auto">
                        <thead className="bg-[#fa5a15] text-white uppercase font-sans tracking-wide border-b border-orange-600 sticky top-0 z-30 select-none">
                          <tr>
                            {attendanceVisibleColumns.user !== false && (
                              <th className="py-2.5 px-3 bg-[#fa5a15] text-white text-xs font-black text-center border-l border-r border-orange-400/30" rowSpan={2}>{lang==='ar'?'المستخدم':'User'}</th>
                            )}
                            {attendanceVisibleColumns.branch !== false && (
                              <th className="py-2.5 px-3 bg-[#fa5a15] text-white text-xs font-black text-center border-l border-r border-orange-400/30" rowSpan={2}>{lang==='ar'?'الفرع':'Branch'}</th>
                            )}
                            {attendanceVisibleColumns.period1 && (
                              <th className="py-1 px-3 bg-[#fa5a15] text-white text-[11px] font-black text-center border-l border-r border-orange-400/40" colSpan={2}>{lang==='ar'?'الفترة الأولى (1)':'Period 1'}</th>
                            )}
                            {attendanceVisibleColumns.period2 && (
                              <th className="py-1 px-3 bg-[#fa5a15] text-white text-[11px] font-black text-center border-l border-r border-orange-400/40" colSpan={2}>{lang==='ar'?'الفترة الثانية (2)':'Period 2'}</th>
                            )}
                            {attendanceVisibleColumns.period3 && (
                              <th className="py-1 px-3 bg-[#fa5a15] text-white text-[11px] font-black text-center border-l border-r border-orange-400/40" colSpan={2}>{lang==='ar'?'الفترة الثالثة (3)':'Period 3'}</th>
                            )}
                            {attendanceVisibleColumns.totalTime !== false && (
                              <th className="py-2.5 px-3 bg-[#fa5a15] text-white text-xs font-black text-center border-l border-r border-orange-400/30" rowSpan={2}>{lang==='ar'?'إجمالي الوقت':'Total Time'}</th>
                            )}
                            {attendanceVisibleColumns.deviceType && (
                              <th className="py-2 px-3 bg-[#fa5a15] text-white text-xs font-black text-center border-l border-r border-orange-400/30" rowSpan={2}>{lang==='ar'?'الحال والوسيلة':'Device / Type'}</th>
                            )}
                            {attendanceVisibleColumns.actions && (
                              <th className="py-2 px-3 bg-[#fa5a15] text-white text-xs font-black text-center border-l border-r border-orange-400/30" rowSpan={2}>{lang==='ar'?'الإجراءات':'Actions'}</th>
                            )}
                          </tr>
                          <tr className="bg-orange-600 text-white text-[10px]">
                            {attendanceVisibleColumns.period1 && (
                              <>
                                <th className="py-1 px-2 text-center font-bold border-l border-orange-400/30 bg-orange-600">{lang==='ar'?'حضور':'In'}</th>
                                <th className="py-1 px-2 text-center font-bold border-r border-orange-400/30 bg-orange-600">{lang==='ar'?'انصراف':'Out'}</th>
                              </>
                            )}
                            {attendanceVisibleColumns.period2 && (
                              <>
                                <th className="py-1 px-2 text-center font-bold border-l border-orange-400/30 bg-orange-600">{lang==='ar'?'حضور':'In'}</th>
                                <th className="py-1 px-2 text-center font-bold border-r border-orange-400/30 bg-orange-600">{lang==='ar'?'انصراف':'Out'}</th>
                              </>
                            )}
                            {attendanceVisibleColumns.period3 && (
                              <>
                                <th className="py-1 px-2 text-center font-bold border-l border-orange-400/30 bg-orange-600">{lang==='ar'?'حضور':'In'}</th>
                                <th className="py-1 px-2 text-center font-bold border-r border-orange-400/30 bg-orange-600">{lang==='ar'?'انصراف':'Out'}</th>
                              </>
                            )}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-300 text-slate-705 font-sans">
                          {paginatedAttendanceLogs.map(log => {
                            const emp = staff.find(s => s.id === log.empId);
                            return (
                              <tr key={log.id} className="hover:bg-slate-50/20 text-xs">
                                {attendanceVisibleColumns.user !== false && (
                                  <td className="py-3 px-4 font-bold text-slate-800 text-center border-r border-gray-300">
                                    <div className="flex flex-col items-center gap-0.5">
                                      <span>{emp ? (lang === 'ar' ? emp.nameAr : emp.name) : 'Staff'}</span>
                                      <span className="text-[10px] font-mono font-black text-[#FF6900] bg-orange-50 border border-orange-100 px-1.5 py-0.5 rounded">
                                        {staffDisplayCode(emp)}
                                      </span>
                                    </div>
                                  </td>
                                )}
                                {attendanceVisibleColumns.branch !== false && (
                                  <td className="py-3 px-4 font-bold text-slate-700 text-center border-r border-gray-300">
                                    {resolveAttendanceBranchLabel((log as any).branchId, lang === 'ar')}
                                  </td>
                                )}
                                {attendanceVisibleColumns.period1 && (
                                  <>
                                    <td className="py-3 px-2 text-center font-mono font-bold text-blue-600 border-r border-gray-300 bg-sky-50/20">{log.timeIn1 || '--'}</td>
                                    <td className="py-3 px-2 text-center font-mono font-bold text-slate-500 border-r border-gray-300">{log.timeOut1 || '--'}</td>
                                  </>
                                )}
                                {attendanceVisibleColumns.period2 && (
                                  <>
                                    <td className="py-3 px-2 text-center font-mono font-bold text-blue-600 border-r border-gray-300 bg-sky-50/20">{log.timeIn2 || '--'}</td>
                                    <td className="py-3 px-2 text-center font-mono font-bold text-slate-500 border-r border-gray-300">{log.timeOut2 || '--'}</td>
                                  </>
                                )}
                                {attendanceVisibleColumns.period3 && (
                                  <>
                                    <td className="py-3 px-2 text-center font-mono font-bold text-blue-600 border-r border-gray-300 bg-sky-50/20">{log.timeIn3 || '--'}</td>
                                    <td className="py-3 px-2 text-center font-mono font-bold text-slate-500 border-r border-gray-300">{log.timeOut3 || '--'}</td>
                                  </>
                                )}
                                {attendanceVisibleColumns.totalTime !== false && (
                                  <td className="py-3 px-4 font-black text-slate-800 text-center border-r border-gray-300 font-mono">
                                    {formatAttendanceTotalTime(log, lang === 'ar')}
                                  </td>
                                )}
                                {attendanceVisibleColumns.deviceType && (
                                  <td className="py-3 px-4 text-center">
                                    <div className="flex flex-col items-center">
                                      <span className="text-[9px] font-bold text-slate-450">{log.mode}</span>
                                      <span className="text-[8px] bg-blue-50 text-blue-600 font-semibold px-1 rounded border border-blue-100 mt-0.5">{log.status}</span>
                                    </div>
                                  </td>
                                )}
                                {attendanceVisibleColumns.actions && (
                                  <td className="py-3 px-4 text-center">
                                    <div className="flex items-center justify-center gap-2">
                                      <button
                                        onClick={() => {
                                          setEditingAttendanceLog({ ...log });
                                          setIsEditAttendanceOpen(true);
                                        }}
                                        className="p-1.5 text-blue-650 hover:text-blue-800 hover:bg-blue-50 border border-blue-200 hover:border-blue-300 rounded-lg cursor-pointer transition-all flex items-center justify-center shadow-2xs"
                                        title={lang === 'ar' ? 'تعديل السجل' : 'Edit Log'}
                                      >
                                        <Edit2 size={13} className="text-blue-550 shrink-0" />
                                      </button>
                                      <button
                                        onClick={async () => {
                                          const ok = await confirmDelete(
                                            lang === 'ar' ? 'هل أنت متأكد من حذف سجل الحضور هذا؟' : 'Are you sure you want to delete this attendance log?',
                                            { isAr: lang === 'ar' },
                                          );
                                          if (!ok) return;
                                          try {
                                            await removeStudioAttendance(log.id);
                                            setAttendanceLogs((prev) => prev.filter((l) => l.id !== log.id));
                                            triggerHrToast(lang === 'ar' ? 'تم الحذف بنجاح' : 'Deleted successfully');
                                          } catch (err: any) {
                                            console.error(err);
                                            triggerHrToast(err?.message || (lang === 'ar' ? 'فشل الحذف' : 'Delete failed'));
                                          }
                                        }}
                                        className="p-1.5 text-red-650 hover:text-red-800 hover:bg-red-50 border border-red-200 hover:border-red-300 rounded-lg cursor-pointer transition-all flex items-center justify-center shadow-2xs"
                                        title={lang === 'ar' ? 'حذف السجل' : 'Delete Log'}
                                      >
                                        <Trash2 size={13} className="text-red-550 shrink-0" />
                                      </button>
                                    </div>
                                  </td>
                                )}
                              </tr>
                            );
                          })}
                          {paginatedAttendanceLogs.length === 0 && (
                            <tr>
                              <td colSpan={10} className="py-8 text-center text-slate-400 font-semibold text-xs bg-white">
                                {lang === 'ar' ? 'لا يوجد نتائج تطابق بحثك' : 'No matching attendance logs found'}
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile Kanban Card Layout: rendered as cards instead of a table on small screens */}
                    <div className="block md:hidden p-4 space-y-3 bg-slate-50/40">
                      {paginatedAttendanceLogs.length === 0 ? (
                        <div className="text-center py-8 text-slate-400 font-semibold text-xs bg-white rounded-2xl border border-gray-300">
                          {lang === 'ar' ? 'لا يوجد نتائج تطابق بحثك' : 'No matching attendance logs found'}
                        </div>
                      ) : (
                        paginatedAttendanceLogs.map(log => {
                          const emp = staff.find(s => s.id === log.empId);
                          const empName = emp ? (lang === 'ar' ? emp.nameAr : emp.name) : 'Staff';
                          return (
                            <div key={log.id} className="bg-white border border-gray-300 rounded-2xl p-4 shadow-sm relative overflow-hidden transition-all hover:border-gray-300">
                              {/* Card Header with Employee Name */}
                              <div className="flex justify-between items-center border-b border-gray-300 pb-2 mb-3">
                                <div className="text-right w-full min-w-0">
                                  <span className="font-extrabold text-slate-800 text-xs block truncate">{empName}</span>
                                  <div className="flex items-center justify-end gap-2 mt-1 flex-wrap">
                                    <span className="text-[10px] font-mono font-black text-[#FF6900] bg-orange-50 border border-orange-100 px-1.5 py-0.5 rounded">
                                      {staffDisplayCode(emp)}
                                    </span>
                                    <span className="text-[10px] font-bold text-slate-600 bg-slate-50 border border-slate-200 px-1.5 py-0.5 rounded">
                                      {resolveAttendanceBranchLabel((log as any).branchId, lang === 'ar')}
                                    </span>
                                    <span className="text-[10px] font-black font-mono text-slate-700 bg-orange-50/70 border border-orange-100 px-1.5 py-0.5 rounded">
                                      {formatAttendanceTotalTime(log, lang === 'ar')}
                                    </span>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1 shrink-0 ml-2">
                                  {attendanceVisibleColumns.actions && (
                                    <>
                                      <button
                                        onClick={() => {
                                          setEditingAttendanceLog({ ...log });
                                          setIsEditAttendanceOpen(true);
                                        }}
                                        className="p-1 text-blue-600 hover:bg-blue-50 rounded-lg transition cursor-pointer"
                                        title={lang === 'ar' ? 'تعديل السجل' : 'Edit Log'}
                                      >
                                        <Edit2 size={12} />
                                      </button>
                                      <button
                                        onClick={async () => {
                                          const ok = await confirmDelete(
                                            lang === 'ar' ? 'هل أنت متأكد من حذف سجل الحضور هذا؟' : 'Are you sure you want to delete this attendance log?',
                                            { isAr: lang === 'ar' },
                                          );
                                          if (!ok) return;
                                          try {
                                            await removeStudioAttendance(log.id);
                                            setAttendanceLogs((prev) => prev.filter((l) => l.id !== log.id));
                                            triggerHrToast(lang === 'ar' ? 'تم الحذف بنجاح' : 'Deleted successfully');
                                          } catch (err: any) {
                                            console.error(err);
                                            triggerHrToast(err?.message || (lang === 'ar' ? 'فشل الحذف' : 'Delete failed'));
                                          }
                                        }}
                                        className="p-1 text-red-650 hover:bg-red-55 rounded-lg transition cursor-pointer"
                                        title={lang === 'ar' ? 'حذف السجل' : 'Delete Log'}
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                    </>
                                  )}
                                </div>
                                <span className="text-[9px] font-mono text-slate-450 bg-slate-100 px-1.5 py-0.5 rounded ml-2 shrink-0">{log.id}</span>
                              </div>

                              {/* Card Body with Attendance Periods */}
                              <div className="grid grid-cols-3 gap-2 text-center text-[13px] mb-3">
                                {/* Period 1 */}
                                <div className="bg-slate-50/80 p-1.5 rounded-xl border border-gray-300">
                                  <span className="text-[10.5px] font-black text-orange-600 block mb-1">{lang === 'ar' ? 'الفترة ١' : 'Period 1'}</span>
                                  <div className="flex flex-col gap-0.5 text-[11.7px]">
                                    <div className="flex justify-between items-center gap-1 font-mono">
                                      <span className="text-slate-400 text-[10.5px]">{lang === 'ar' ? 'حضور' : 'In'}</span>
                                      <span className="text-blue-600 font-bold">{log.timeIn1 || '--'}</span>
                                    </div>
                                    <div className="flex justify-between items-center gap-1 font-mono border-t border-black pt-0.5">
                                      <span className="text-slate-400 text-[10.5px]">{lang === 'ar' ? 'انصراف' : 'Out'}</span>
                                      <span className="text-slate-500 font-bold">{log.timeOut1 || '--'}</span>
                                    </div>
                                  </div>
                                </div>

                                {/* Period 2 */}
                                <div className="bg-slate-50/80 p-1.5 rounded-xl border border-gray-300">
                                  <span className="text-[10.5px] font-black text-orange-600 block mb-1">{lang === 'ar' ? 'الفترة ٢' : 'Period 2'}</span>
                                  <div className="flex flex-col gap-0.5 text-[11.7px]">
                                    <div className="flex justify-between items-center gap-1 font-mono">
                                      <span className="text-slate-400 text-[10.5px]">{lang === 'ar' ? 'حضور' : 'In'}</span>
                                      <span className="text-blue-600 font-bold">{log.timeIn2 || '--'}</span>
                                    </div>
                                    <div className="flex justify-between items-center gap-1 font-mono border-t border-black pt-0.5">
                                      <span className="text-slate-400 text-[10.5px]">{lang === 'ar' ? 'انصراف' : 'Out'}</span>
                                      <span className="text-slate-500 font-bold">{log.timeOut2 || '--'}</span>
                                    </div>
                                  </div>
                                </div>

                                {/* Period 3 */}
                                <div className="bg-slate-50/80 p-1.5 rounded-xl border border-gray-300">
                                  <span className="text-[10.5px] font-black text-orange-600 block mb-1">{lang === 'ar' ? 'الفترة ٣' : 'Period 3'}</span>
                                  <div className="flex flex-col gap-0.5 text-[11.7px]">
                                    <div className="flex justify-between items-center gap-1 font-mono">
                                      <span className="text-slate-400 text-[10.5px]">{lang === 'ar' ? 'حضور' : 'In'}</span>
                                      <span className="text-blue-600 font-bold">{log.timeIn3 || '--'}</span>
                                    </div>
                                    <div className="flex justify-between items-center gap-1 font-mono border-t border-black pt-0.5">
                                      <span className="text-slate-400 text-[10.5px]">{lang === 'ar' ? 'انصراف' : 'Out'}</span>
                                      <span className="text-slate-500 font-bold">{log.timeOut3 || '--'}</span>
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* Card Footer with Device / Status */}
                              <div className="flex justify-between items-center pt-2.5 border-t border-black text-[10px] w-full">
                                <span className="text-[8.5px] font-bold text-slate-450">{log.mode}</span>
                                <span className="text-[8px] bg-blue-50 text-blue-600 font-semibold px-2 py-0.5 rounded border border-blue-100">{log.status}</span>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Dynamic Attendance Pagination Controls with orange/navy theme details */}
                    <div className="p-4 border-t border-black bg-[#fbfbfb] flex flex-col md:flex-row items-center justify-between gap-4 font-sans text-xs text-slate-650">
                      {/* 1. Showing elements counter range */}
                      <div className="flex items-center gap-1.5 font-bold shrink-0">
                        <span>{lang === 'ar' ? 'عرض' : 'Showing'}</span>
                        {filteredAttendanceLogs.length === 0 ? (
                          <span className="font-extrabold text-[#0a1945] font-mono bg-slate-100 px-2.5 py-0.5 rounded-lg text-[10.5px]">0</span>
                        ) : (
                          <>
                            <span className="font-extrabold text-[#0a1945] font-mono bg-slate-50 border border-gray-300 px-2.5 py-0.5 rounded-lg text-[10.5px]">
                              {attendanceStartIndex + 1}
                            </span>
                            <span>-</span>
                            <span className="font-extrabold text-[#0a1945] font-mono bg-slate-50 border border-gray-300 px-2.5 py-0.5 rounded-lg text-[10.5px]">
                              {Math.min(attendanceStartIndex + attendancePageSize, filteredAttendanceLogs.length)}
                            </span>
                            <span>{lang === 'ar' ? 'من أصل' : 'of'}</span>
                            <span className="font-extrabold text-orange-650 font-mono bg-orange-50 border border-orange-100 px-2.5 py-0.5 rounded-lg text-[10.5px]">
                              {filteredAttendanceLogs.length}
                            </span>
                          </>
                        )}
                      </div>

                      {/* 2. Numerical Pagination Items */}
                      <div className="flex items-center gap-1 shrink-0 select-none" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
                        {/* Previous Page arrow */}
                        <button
                          disabled={attendanceCurrentPage === 1}
                          onClick={() => setAttendanceCurrentPage(prev => Math.max(1, prev - 1))}
                          className="p-2 border border-gray-300 hover:border-orange-400 disabled:opacity-40 disabled:pointer-events-none rounded-lg bg-white border border-gray-300 text-slate-650 hover:text-orange-500 hover:border-orange-400 hover:bg-orange-50/20 transition cursor-pointer h-[36px] w-[36px] flex items-center justify-center shadow-xs"
                          title={lang === 'ar' ? 'الصفحة السابقة' : 'Previous page'}
                        >
                          {lang === 'ar' ? <ChevronRight size={13} strokeWidth={2.5} /> : <ChevronLeft size={13} strokeWidth={2.5} />}
                        </button>

                        {/* Calculated dynamic pages range */}
                        <div className="flex items-center gap-1">
                          {Array.from({ length: Math.min(totalAttendancePages, 3) }, (_, i) => i + 1).map(page => {
                            const isActive = page === attendanceCurrentPage;
                            return (
                              <button
                                key={page}
                                onClick={() => setAttendanceCurrentPage(page)}
                                className={cn(
                                  "h-[36px] min-w-[36px] px-2.5 rounded-lg font-extrabold transition cursor-pointer text-xs flex items-center justify-center border border-gray-300 font-mono bg-white hover:border-orange-400 hover:text-orange-500 shadow-xs",
                                  isActive
                                    ? "bg-orange-500 text-white border-orange-500"
                                    : "bg-white text-slate-700 border-gray-300 hover:border-orange-400 hover:text-orange-500"
                                )}
                              >
                                {page}
                              </button>
                            );
                          })}
                        </div>

                        {/* Next Page arrow */}
                        <button
                          disabled={attendanceCurrentPage === totalAttendancePages}
                          onClick={() => setAttendanceCurrentPage(prev => Math.min(totalAttendancePages, prev + 1))}
                          className="p-2 border border-gray-300 hover:border-orange-400 disabled:opacity-40 disabled:pointer-events-none rounded-lg bg-white border border-gray-300 text-slate-650 hover:text-orange-500 hover:border-orange-400 hover:bg-orange-50/20 transition cursor-pointer h-[36px] w-[36px] flex items-center justify-center shadow-xs"
                          title={lang === 'ar' ? 'الصفحة التالية' : 'Next page'}
                        >
                          {lang === 'ar' ? <ChevronLeft size={13} strokeWidth={2.5} /> : <ChevronRight size={13} strokeWidth={2.5} />}
                        </button>
                      </div>

                      {/* 3. Page Size Dropdown Select Menu */}
                      <div className="flex items-center gap-2 text-slate-500 font-bold shrink-0">
                        <span>{lang === 'ar' ? 'عرض' : 'Show'}</span>
                        <select
                          value={attendancePageSize}
                          onChange={(e) => {
                            setAttendancePageSize(Number(e.target.value));
                            setAttendanceCurrentPage(1); // Reset back to first page safely
                          }}
                          className="bg-white border border-gray-300 text-[#0a1945] rounded-xl text-xs font-black shadow-xs outline-none focus:border-orange-400 cursor-pointer h-[27px] w-[37px] pt-0 pb-0 pr-[7px] pl-0 text-center"
                        >
                          {[5, 6, 10, 20, 50].map(sz => (
                            <option key={sz} value={sz} className="font-bold">
                              {sz}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                  </div>
                </div>
              </div>
          )}

          {/* TAB 5: Staff Leaves & Permissions (Studio Jj) */}
          {activeMenu === 'leaves' && (
            <StaffLeavesPanel
              lang={lang}
              staff={staff}
              leaveTypes={leaveTypeCatalog}
              permitTypes={attendancePermits.map((p) => ({
                id: p.id,
                nameAr: p.nameAr,
                nameEn: p.nameEn,
                payType: p.payMode === 'custom' ? 'custom' : p.payMode === 'unpaid' ? 'unpaid' : 'paid',
                customPayRate: p.payMode === 'custom' ? 50 : p.payMode === 'full' ? 100 : 0,
              }))}
              triggerToast={triggerHrToast}
            />
          )}

          {/* TAB 6A: Employee Rewards Registrar */}
          {activeMenu === 'bonus' && (
            <div className="space-y-4 animate-fadeIn font-sans">
              
              {/* Studio header bar */}
              <div className="bg-white shadow-sm border border-gray-300 rounded-[8px] h-[76px] pt-[9px] pb-[9px] px-[10px] my-0 -mx-[8px] mb-5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-[10px] bg-orange-50 border border-orange-200 text-[#FF6900] flex items-center justify-center font-bold shrink-0">
                    <Gift size={22} className="text-[#FF6900]" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-black text-slate-800 flex items-center gap-1.5">
                      {lang === 'ar' ? 'تسجيل مكافآت الموظفين' : 'Employee Rewards Registrar'}
                    </h3>
                    <p className="text-[11px] font-medium text-slate-500 hidden sm:block">
                      {lang === 'ar'
                        ? 'إثبات الحوافز والبدلات والمكافآت وإدراجها بمسيرات الرواتب تلقائياً'
                        : 'Record performance incentives & rewards synced with payroll slips'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col justify-center gap-1 shrink-0">
                  <div
                    className="w-[125px] sm:w-[145px] h-[26px] sm:h-[28px] px-2 text-[10px] sm:text-[11px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-[5px] flex items-center justify-between shadow-none"
                    title={lang === 'ar' ? 'إجمالي المكافآت المسجلة' : 'Total Issued Rewards'}
                  >
                    <span className="text-[10px] font-bold text-emerald-600">{lang === 'ar' ? 'الإجمالي:' : 'Total:'}</span>
                    <span className="font-mono font-black text-xs">
                      {bonusesList.filter(b => bonusFilterMonth === 'all' || b.date.startsWith(bonusFilterMonth)).reduce((sum, b) => sum + b.amount, 0).toLocaleString()}{' '}
                      <span className="text-[9px] font-sans font-bold">{lang === 'ar' ? 'ج.م' : 'EGP'}</span>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBonusId(null);
                      setNewBonusEmp(staff[0]?.id || newBonusEmp);
                      setNewBonusAmount(250);
                      setNewBonusReason('');
                      setSelectedRewardType('custom');
                      setShowRewardModal(true);
                    }}
                    className="w-[125px] sm:w-[145px] h-[26px] sm:h-[28px] px-2 text-[10px] sm:text-[11px] font-black text-white bg-emerald-600 hover:bg-emerald-700 rounded-[5px] shadow-xs cursor-pointer flex items-center justify-center gap-1.5 transition-all outline-none active:scale-95"
                    title={lang === 'ar' ? 'إضافة مكافأة جديدة' : 'Add New Reward'}
                  >
                    <Plus size={13} className="shrink-0 stroke-[3]" />
                    <span className="whitespace-nowrap">{lang === 'ar' ? 'إضافة مكافأة' : 'Add Reward'}</span>
                  </button>
                </div>
              </div>

              {/* Reward Modal Popup */}
              <AnimatePresence>
                {showRewardModal && (
                  <div className="fixed inset-0 bg-[#0a1945]/45 backdrop-blur-xs flex items-center justify-center z-50 p-4">
                    <motion.div 
                      initial={{ scale: 0.95, opacity: 0, y: -20 }}
                      animate={{ scale: 1, opacity: 1, y: 0 }}
                      exit={{ scale: 0.95, opacity: 0, y: -20 }}
                      className="bg-white border border-gray-300 rounded-3xl overflow-hidden shadow-2xl max-w-md w-full text-xs select-none"
                    >
                      {/* Header */}
                      <div className="flex items-center justify-between bg-orange-500 text-white px-5" style={{ height: '66px' }}>
                        <span className="flex items-center gap-2">
                          <span className="w-8 h-8 rounded-xl bg-orange-600/30 text-white flex items-center justify-center font-bold">🏆</span>
                          <div className="text-left rtl:text-right">
                            <h3 className="text-sm font-black text-white">
                              {editingBonusId 
                                ? (lang === 'ar' ? 'تعديل مكافأة / حافز أداء الموظف' : 'Edit Performance Reward')
                                : (lang === 'ar' ? 'إثبات مكافأة / حافز أداء' : 'Issue Performance Reward')
                              }
                            </h3>
                            <p className="text-[10px] text-white/80 font-bold mt-0.5">
                              {lang === 'ar' ? 'إضافة مبالغ إضافية على راتب الشهر المفتوح' : 'Add cash increments to the active payroll cycle'}
                            </p>
                          </div>
                        </span>
                        <button 
                          type="button"
                          onClick={() => setShowRewardModal(false)}
                          className="text-white hover:text-orange-100 p-1.5 rounded-lg hover:bg-orange-600 transition cursor-pointer"
                        >
                          <X size={16} strokeWidth={2.5} />
                        </button>
                      </div>

                      <div className="p-6 space-y-4">
                      {/* Form */}
                      <form onSubmit={handleAddBonus} className="space-y-4 text-left rtl:text-right">
                        {/* Select Employee */}
                        <div>
                          <label className="block text-[11px] font-extrabold text-slate-500 mb-1.5">
                            {lang === 'ar' ? 'اختر الموظف المستفيد' : 'Select Staff Member'}
                          </label>
                          <select
                            value={newBonusEmp}
                            onChange={e => setNewBonusEmp(e.target.value)}
                            className="w-full text-xs p-2.5 bg-slate-50 border border-slate-250 rounded-xl outline-none focus:border-emerald-500 font-bold text-slate-800 transition"
                          >
                            {staff.map(emp => (
                              <option key={emp.id} value={emp.id}>
                                {staffLabelWithCode(emp, lang === 'ar')} ({lang === 'ar' ? emp.roleAr : emp.role})
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Select Reward Category Dropdown */}
                        <div>
                          <label className="block text-[11px] font-extrabold text-slate-505 mb-1.5">
                            {lang === 'ar' ? 'تصنيف المكافأة أو البدل أو الحافز' : 'Reward / Allowance / Bonus Category'}
                          </label>
                          <select
                            value={selectedRewardType}
                            onChange={e => handleRewardTypeChange(e.target.value)}
                            className="w-full text-xs p-2.5 bg-slate-50 border border-slate-250 rounded-xl outline-none focus:border-emerald-500 font-bold text-slate-800 transition"
                          >
                            <option value="custom">
                              {lang === 'ar' ? '✨ مكافأة / بدل مخصص (تحديد يدوي)' : '✨ Custom Reward / Allowance (Manual)'}
                            </option>
                            <optgroup label={lang === 'ar' ? '💡 البدلات المالية من المسميات المالية' : '💡 Allowances from Financial Namings'}>
                              {financialSettings.filter(f => f.type === 'Allowance').map(alw => (
                                <option key={alw.id} value={alw.id}>
                                  {lang === 'ar' ? alw.nameAr : alw.nameEn} ({alw.amount} EGP)
                                </option>
                              ))}
                            </optgroup>
                            <optgroup label={lang === 'ar' ? '💼 حوافز الهيكل الوظيفي' : '💼 Job Position Incentives'}>
                              {jobTitles.map(title => (
                                <option key={title.id} value={title.id}>
                                  {lang === 'ar' ? `حافز أداء - ${title.titleAr}` : `Incentive - ${title.titleEn}`}
                                </option>
                              ))}
                            </optgroup>
                          </select>
                        </div>

                        {/* Amount Input with Quick Selection Buttons */}
                        <div>
                          <div className="flex justify-between items-center mb-1.5">
                            <label className="block text-[11px] font-extrabold text-slate-505">
                              {lang === 'ar' ? 'قيمة المكافأة المستحقة' : 'Reward amount (EGP)'}
                            </label>
                            <span className="text-[10px] font-mono text-emerald-500 bg-emerald-50 px-2 py-0.5 rounded font-black">+{newBonusAmount} EGP</span>
                          </div>
                          <input
                            type="number"
                            min="1"
                            value={newBonusAmount}
                            onChange={e => setNewBonusAmount(Number(e.target.value))}
                            className="w-full text-xs p-2.5 bg-slate-50 border border-slate-250 rounded-xl outline-none focus:border-emerald-500 font-bold text-slate-800 font-mono transition"
                            placeholder="250"
                            required
                          />
                          
                          {/* Quick click presets */}
                          <div className="flex gap-1.5 mt-2 flex-wrap">
                            {[100, 250, 500, 1000, 2000].map(amt => (
                              <button
                                type="button"
                                key={amt}
                                onClick={() => setNewBonusAmount(amt)}
                                className={cn(
                                  "text-[10px] font-extrabold px-3 py-1 rounded-lg border transition cursor-pointer select-none",
                                  newBonusAmount === amt 
                                    ? "bg-emerald-500 text-white border-emerald-500" 
                                    : "bg-white text-slate-600 border-gray-300 hover:border-emerald-300 hover:text-emerald-600"
                                )}
                              >
                                +{amt}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Reward Reason Notes */}
                        <div>
                          <label className="block text-[11px] font-extrabold text-slate-505 mb-1.5 font-sans">
                            {lang === 'ar' ? 'سبب ومسوّغات المكافأة' : 'Reason / Performance Notes'}
                          </label>
                          <input
                            type="text"
                            value={newBonusReason}
                            onChange={e => setNewBonusReason(e.target.value)}
                            placeholder={lang === 'ar' ? 'مثال: تميز في تنظيم مخزون فرع التجمع والالتزام بالدوام' : 'e.g. Exceptional customer service leadership & weekend support'}
                            className="w-full text-xs p-2.5 bg-slate-50 border border-slate-250 rounded-xl outline-none focus:border-emerald-500 font-bold text-slate-800 transition"
                          />
                        </div>

                        {/* Submit Actions */}
                        <div className="flex items-center gap-2 pt-2">
                          <button
                            type="button"
                            onClick={() => setShowRewardModal(false)}
                            className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold rounded-lg cursor-pointer transition text-xs uppercase"
                          >
                            {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                          </button>
                          <button
                            type="submit"
                            className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-lg shadow-md cursor-pointer transition text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 active:scale-[0.98]"
                          >
                            <Plus size={15} />
                            <span>{editingBonusId 
                              ? (lang === 'ar' ? 'حفظ التعديلات' : 'Save Changes')
                              : (lang === 'ar' ? 'إعتماد ومكافأة' : 'Approve & Post')
                            }</span>
                          </button>
                        </div>
                      </form>
                      </div>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>

              {/* Bonus Toolbar */}
              <div className="bg-white border-4 border-white rounded-2xl overflow-visible shadow-md relative hidden md:block mb-4">
                <div className="p-3.5 border-b border-gray-300 bg-slate-50/50 hidden md:flex flex-col sm:flex-row justify-between items-start sm:items-center rtl:flex-row-reverse gap-3.5 min-h-[48px] h-auto">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2.5 w-full sm:w-auto flex-1 max-w-md" style={{ direction: 'ltr' }}>
                    <div className="relative flex-1 flex items-center min-w-0">
                      <Search size={14} className="absolute left-3 rtl:right-3 rtl:left-auto text-slate-400 pointer-events-none" />
                      <input 
                        type="text"
                        value={bonusSearchQuery}
                        onChange={e => setBonusSearchQuery(e.target.value)}
                        placeholder={lang === 'ar' ? 'البحث باسم أو كود الموظف أو السبب...' : 'Search name, employee code or reason...'}
                        style={{ height: '36px' }}
                        className="w-full text-xs p-2 pl-8 pr-8 rtl:pr-8 rtl:pl-8 bg-white border border-gray-300 rounded-xl outline-none focus:border-orange-400 transition h-[36px]"
                      />
                      {bonusSearchQuery && (
                        <button
                          onClick={() => setBonusSearchQuery('')}
                          className="absolute right-3 rtl:left-3 rtl:right-auto top-1/2 -translate-y-1/2 p-0.5 text-slate-450 hover:text-orange-500 rounded-lg hover:bg-slate-100 transition cursor-pointer"
                          title={lang === 'ar' ? 'مسح البحث' : 'Clear search'}
                        >
                          <X size={13} />
                        </button>
                      )}
                    </div>

                    {bonusDirViewMode === 'table' && (
                      <div className="relative group/filter shrink-0">
                        <button
                          onClick={() => setIsBonusColumnFiltersOpen(!isBonusColumnFiltersOpen)}
                          style={{ height: '36px' }}
                          className={cn(
                            "p-2 px-3 text-xs font-black rounded-lg border transition flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap min-h-[36px]",
                            isBonusColumnFiltersOpen 
                              ? "bg-[#0a1945] text-white border-[#0a1945]" 
                              : "bg-white text-black border-gray-300 hover:border-orange-400 hover:text-orange-500"
                          )}
                        >
                          <Filter size={13} className="text-orange-500" />
                        </button>
                        
                        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover/filter:block bg-slate-800 text-white text-[10px] py-1 px-2 rounded shadow-lg whitespace-nowrap z-50 font-bold font-sans pointer-events-none">
                          {lang === 'ar' ? 'بحث متقدم' : 'Advanced Search'}
                        </div>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-2 w-full justify-between sm:w-auto sm:justify-start" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
                    <div className="relative group/settings">
                      <button 
                        onClick={() => {
                          setTempBonusVisibleColumns({ ...bonusVisibleColumns });
                          setBonusColumnSettingsOpen(!bonusColumnSettingsOpen);
                        }}
                        style={{ height: '36px' }}
                        className="p-2 text-black hover:text-orange-500 bg-white border border-gray-300 hover:border-orange-400 rounded-lg hover:shadow-xs transition cursor-pointer flex items-center justify-center font-black text-[11px] min-h-[36px] w-[36px]"
                      >
                        <Settings size={14} className="text-orange-500 animate-spin-hover" />
                      </button>
                      
                      <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover/settings:block bg-slate-800 text-white text-[10px] py-1 px-2 rounded shadow-lg whitespace-nowrap z-50 font-bold font-sans pointer-events-none">
                        {lang === 'ar' ? 'تخصيص الأعمدة' : 'Customize Columns'}
                      </div>
                    
                      <AnimatePresence>
                        {bonusColumnSettingsOpen && (
                          <div className="absolute right-0 left-auto mt-2 w-64 bg-white rounded-2xl border border-gray-300 shadow-2xl z-50 p-3.5 text-xs text-right">
                            <div className="pb-2 border-b border-gray-300 mb-2.5">
                              <h4 className="font-extrabold text-slate-800 text-[12px] text-left rtl:text-right">{lang === 'ar' ? 'اختر الأعمدة' : 'Choose Columns'}</h4>
                            </div>
                            
                            <div className="space-y-2.5 max-h-68 overflow-y-auto">
                              {Object.entries({
                                name: { en: 'Employee & Code', ar: 'الموظف والكود' },
                                empId: { en: 'Employee Code', ar: 'كود الموظف' },
                                amount: { en: 'Bonus Amount', ar: 'قيمة المكافأة' },
                                reason: { en: 'Reason / Justification', ar: 'السبب والمسوغات' },
                                date: { en: 'Date', ar: 'التاريخ' },
                                actions: { en: 'Actions', ar: 'خيارات' }
                              }).map(([key, label]) => (
                                <div key={key} className="flex items-center gap-2 py-0.5 select-none rtl:flex-row-reverse">
                                  <GripVertical size={12} className="text-slate-400 shrink-0" />
                                  
                                  <label className="flex items-center gap-2 w-full cursor-pointer select-none font-bold text-slate-700 text-left rtl:text-right flex-row rtl:flex-row-reverse">
                                    <input 
                                      type="checkbox" 
                                      checked={tempBonusVisibleColumns[key]} 
                                      onChange={(e) => setTempBonusVisibleColumns(prev => ({ ...prev, [key]: e.target.checked }))}
                                      className="w-4 h-4 rounded border border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer transition shrink-0"
                                    />
                                    <span className="text-[10px] font-semibold text-slate-700 truncate">{lang === 'ar' ? label.ar : label.en}</span>
                                  </label>
                                </div>
                              ))}
                            </div>
                            
                            <div className="mt-3.5 pt-2.5 border-t border-black flex items-center justify-between gap-1">
                              <button 
                                onClick={() => setTempBonusVisibleColumns({ empId: true, name: true, amount: true, reason: true, date: true, actions: true })}
                                className="px-1.5 py-1 border border-gray-300 text-slate-700 hover:text-[#0a1945] bg-white rounded-lg text-[8.5px] font-bold transition cursor-pointer uppercase tracking-tight"
                              >
                                {lang === 'ar' ? 'إعادة' : 'RESET'}
                              </button>
                              <div className="flex items-center gap-1">
                                <button 
                                  onClick={() => setBonusColumnSettingsOpen(false)}
                                  className="px-1.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-650 rounded-lg text-[8.5px] font-bold transition cursor-pointer uppercase tracking-tight"
                                >
                                  {lang === 'ar' ? 'إلغاء' : 'CANCEL'}
                                </button>
                                <button 
                                  onClick={() => {
                                    setBonusVisibleColumns({ ...tempBonusVisibleColumns });
                                    setBonusColumnSettingsOpen(false);
                                    triggerHrToast(lang === 'ar' ? 'تم تطبيق تفضيلات أرشيف المكافآت' : 'Bonus table layout applied!');
                                  }}
                                  className="px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[8.5px] font-bold hover:shadow-xs transition cursor-pointer uppercase tracking-tight"
                                >
                                  {lang === 'ar' ? 'تطبيق' : 'APPLY'}
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </AnimatePresence>
                    </div>
                    <div className="relative shrink-0" style={{ height: '36px', width: '36px' }} title={lang === 'ar' ? 'تحميل / تصدير' : 'Download / Export'}>
                      <ExportDataButton
                        lang={lang}
                        hideText
                        onToast={triggerHrToast}
                        onCopy={() => triggerHrToast(lang === 'ar' ? 'تم نسخ سجل المكافآت' : 'Rewards registry copied!')}
                        onPrint={() => triggerHrToast(lang === 'ar' ? 'تم فتح خيارات الطباعة لسجل المكافآت' : 'Print options opened for rewards!')}
                        className="w-full h-full block"
                        buttonClassName="!w-[36px] !h-[36px] !min-h-[36px]"
                      />
                    </div>
                    <div className="relative group/toggle">
                      <button
                        onClick={() => setBonusDirViewMode(bonusDirViewMode === 'table' ? 'kanban' : 'table')}
                        style={{ height: '36px' }}
                        className="flex items-center justify-center gap-1.5 p-2 px-3 bg-white border border-gray-300 rounded-lg hover:border-orange-400 hover:text-orange-500 text-slate-650 hover:shadow-xs transition cursor-pointer select-none min-h-[36px] text-[11px] font-black"
                      >
                        {bonusDirViewMode === 'table' ? (
                          <>
                            <LayoutGrid size={14} className="text-orange-500" />
                            <span className="font-sans">
                              {lang === 'ar' ? 'بطاقات' : 'Cards'}
                            </span>
                          </>
                        ) : (
                          <>
                            <List size={14} className="text-orange-500" />
                            <span className="font-sans">
                              {lang === 'ar' ? 'جدول' : 'Table'}
                            </span>
                          </>
                        )}
                      </button>
                      
                      <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover/toggle:block bg-slate-800 text-white text-[10px] py-1 px-2 rounded shadow-lg whitespace-nowrap z-50 font-bold font-sans pointer-events-none">
                        {bonusDirViewMode === 'table' 
                          ? (lang === 'ar' ? 'تحويل لعرض البطاقات' : 'Switch to Cards view')
                          : (lang === 'ar' ? 'تحويل للجدول الكلاسيكي' : 'Switch to Classic Table view')
                        }
                      </div>
                    </div>
                    <div className="relative group/date">
                      <select
                        value={bonusFilterMonth}
                        onChange={(e) => {
                          setBonusFilterMonth(e.target.value);
                          setBonusCurrentPage(1);
                        }}
                        style={{ height: '36px' }}
                        className="p-1 px-3 pr-7 rtl:pl-7 rtl:pr-3 bg-white border border-gray-300 rounded-xl text-[11px] font-bold font-sans outline-none w-full sm:w-auto min-h-[36px] hover:border-orange-400 focus:border-orange-400 transition cursor-pointer appearance-none text-[#0a1945]"
                      >
                        <option value="all">{lang === 'ar' ? 'كل الأشهر' : 'All Months'}</option>
                        <option value="2026-05">{lang === 'ar' ? 'مايو - 2026' : 'May - 2026'}</option>
                        <option value="2026-06">{lang === 'ar' ? 'يونيو - 2026' : 'June - 2026'}</option>
                        <option value="2026-07">{lang === 'ar' ? 'يوليو - 2026' : 'July - 2026'}</option>
                        <option value="2026-08">{lang === 'ar' ? 'أغسطس - 2026' : 'August - 2026'}</option>
                      </select>
                      <div className="absolute top-1/2 right-2.5 rtl:left-2.5 rtl:right-auto -translate-y-1/2 pointer-events-none text-slate-500">
                        <ChevronDown size={13} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Live Interactive Ledgers Section */}
              <div className="bg-white border border-slate-205 rounded-3xl p-5 shadow-sm">

                <div className="space-y-3">
                  {bonusDirViewMode === 'table' ? (
                  <>
                  {/* Web Tables view */}
                  <div className="hidden sm:block overflow-x-auto border border-gray-300 rounded-2xl max-h-[320px] overflow-y-auto">
                    <table className="w-full text-left rtl:text-right text-xs table-auto">
                      <thead className="bg-orange-500 text-white sticky top-0 z-10 font-bold select-none rounded-t-2xl">
                        <tr className="border-b border-orange-600/20 text-white">
                          {bonusVisibleColumns.name && <th className="py-3 px-3 text-white font-extrabold">{lang === 'ar' ? 'الموظف والكود' : 'Employee & Code'}</th>}
                          {bonusVisibleColumns.empId && <th className="py-3 px-3 text-center text-white font-extrabold">{lang === 'ar' ? 'كود الموظف' : 'Employee Code'}</th>}
                          {bonusVisibleColumns.amount && <th className="py-3 px-3 text-center text-white font-extrabold">{lang === 'ar' ? 'قيمة المكافأة' : 'Bonus Amount'}</th>}
                          {bonusVisibleColumns.reason && <th className="py-3 px-3 text-white font-extrabold">{lang === 'ar' ? 'السبب والمسوغات' : 'Reason / Justification'}</th>}
                          {bonusVisibleColumns.date && <th className="py-3 px-3 text-center text-white font-extrabold">{lang === 'ar' ? 'التاريخ' : 'Date'}</th>}
                          {bonusVisibleColumns.actions && <th className="py-3 px-3 text-center"></th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-300 text-slate-705">
                        {filteredBonuses.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-8 text-center text-slate-400 font-bold">
                              {lang === 'ar' ? 'لا توجد مكافآت تطابق شروط البحث في هذا الشهر' : 'No bonuses match the search filters for this month.'}
                            </td>
                          </tr>
                        ) : (
                          paginatedBonuses.map(b => {
                            const emp = staff.find(s => s.id === b.empId);
                            const code = b.employeeCode || emp?.code || b.empId.slice(0, 8);
                            return (
                              <tr key={b.id} className="hover:bg-slate-55/40 transition">
                                {bonusVisibleColumns.name && (
                                <td className="py-2.5 px-3">
                                  <div>
                                    <p className="font-extrabold text-slate-800 text-[11px] font-sans">{emp ? (lang === 'ar' ? emp.nameAr : emp.name) : 'Unknown'}</p>
                                    <p className="text-[9px] text-slate-400 font-mono tracking-tight">{code}</p>
                                  </div>
                                </td>
                                )}
                                {bonusVisibleColumns.empId && (
                                <td className="py-2.5 px-3 text-center font-mono text-[10px] text-slate-600 font-bold">
                                  {code}
                                </td>
                                )}
                                {bonusVisibleColumns.amount && (
                                <td className="py-2.5 px-3 text-center font-mono font-black text-emerald-600">
                                  +{b.amount.toLocaleString()} {lang === 'ar' ? 'ج.م' : 'EGP'}
                                </td>
                                )}
                                {bonusVisibleColumns.reason && (
                                <td className="py-2.5 px-3 text-slate-500 text-[11px] font-medium leading-tight max-w-[250px] truncate" title={lang === 'ar' ? b.reasonAr : b.reasonEn}>
                                  {lang === 'ar' ? b.reasonAr : b.reasonEn}
                                </td>
                                )}
                                {bonusVisibleColumns.date && (
                                <td className="py-2.5 px-3 text-center font-mono text-[10px] text-slate-400">
                                  {b.date}
                                </td>
                                )}
                                {bonusVisibleColumns.actions && (
                                <td className="py-2.5 px-3 text-center">
                                  <div className="flex items-center justify-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => startEditBonus(b)}
                                      className="p-1 text-slate-450 hover:text-[#0a1945] hover:bg-slate-100 rounded-lg transition cursor-pointer"
                                      title={lang === 'ar' ? 'تعديل المعاملة' : 'Edit transaction'}
                                    >
                                      <Edit2 size={12} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteBonus(b.id, b.empId, b.amount)}
                                      className="p-1 text-slate-450 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                                      title={lang === 'ar' ? 'حذف المعاملة' : 'Delete transaction'}
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  </div>
                                </td>
                                )}
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                  </>
                  ) : (
                    <div className="hidden sm:grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {filteredBonuses.length === 0 ? (
                        <div className="col-span-full py-8 text-center text-slate-400 font-bold border-2 border-dashed border-gray-300 rounded-2xl">
                          {lang === 'ar' ? 'لا توجد بيانات للعرض' : 'No data to display'}
                        </div>
                      ) : (
                        paginatedBonuses.map(b => {
                          const emp = staff.find(s => s.id === b.empId);
                          return (
                            <div key={b.id} className="bg-white border border-gray-300 rounded-2xl p-4 shadow-sm hover:shadow-md transition">
                              <div className="flex justify-between items-start mb-3">
                                <div>
                                  <h4 className="font-extrabold text-[#0a1945] text-xs font-sans">{emp ? (lang === 'ar' ? emp.nameAr : emp.name) : 'Unknown'}</h4>
                                  <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                                    {b.employeeCode || b.empId.slice(0, 8)}
                                  </p>
                                </div>
                                <span className="bg-emerald-50 text-emerald-600 px-2 py-1 rounded text-[11px] font-black font-mono">
                                  +{b.amount.toLocaleString()}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 mb-3">{lang === 'ar' ? b.reasonAr : b.reasonEn}</p>
                              <div className="flex justify-between items-center pt-3 border-t border-black">
                                <span className="text-[10px] text-slate-400 font-mono">{b.date}</span>
                                <div className="flex gap-1.5">
                                  <button onClick={() => startEditBonus(b)} className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-500 rounded-lg transition cursor-pointer">
                                    <Edit2 size={12} />
                                  </button>
                                  <button onClick={() => handleDeleteBonus(b.id, b.empId, b.amount)} className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-500 rounded-lg transition cursor-pointer">
                                    <Trash2 size={12} />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}


                  {/* Mobile Kanban Cards View */}
                  <div className="block sm:hidden space-y-4">
                    {filteredBonuses.length === 0 ? (
                      <div className="py-10 text-center text-slate-400 font-bold bg-slate-50/50 rounded-2xl border border-dashed border-gray-300">
                        {lang === 'ar' ? 'لا توجد مكافآت مسجلة حالياً' : 'No rewards registered yet.'}
                      </div>
                    ) : (
                      paginatedBonuses.map(b => {
                        const emp = staff.find(s => s.id === b.empId);
                        return (
                          <div key={b.id} className="bg-white border border-gray-300/95 rounded-3xl p-5 shadow-xs hover:border-emerald-300 transition flex flex-col gap-4 relative">
                            <div className="flex justify-between items-start">
                              <div className="text-left rtl:text-right">
                                <p className="font-extrabold text-slate-800 text-xs">
                                  {emp ? (lang === 'ar' ? emp.nameAr : emp.name) : 'Unknown'}
                                </p>
                                <p className="text-[10px] text-slate-400 font-mono tracking-tight">
                                  {b.employeeCode || b.empId.slice(0, 8)}
                                </p>
                              </div>
                              <span className="text-xs font-mono font-black text-emerald-600 bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-lg">
                                +{b.amount.toLocaleString()} EGP
                              </span>
                            </div>

                            <div className="text-[11px] text-slate-705 bg-white/70 border border-gray-300 rounded-xl p-2.5 text-left rtl:text-right">
                              <span className="text-slate-400 text-[9px] font-extrabold uppercase tracking-widest block mb-0.5">
                                {lang === 'ar' ? 'السبب والتفاصيل' : 'Reason & Details'}
                              </span>
                              {lang === 'ar' ? b.reasonAr : b.reasonEn}
                            </div>

                            <div className="flex justify-between items-center pt-2.5 border-t border-black">
                              <span className="text-slate-400 text-[10px] font-mono font-bold">{b.date}</span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => startEditBonus(b)}
                                  className="p-1.5 text-slate-550 hover:text-[#0a1945] hover:bg-slate-100 rounded-lg transition cursor-pointer"
                                  title={lang === 'ar' ? 'تعديل المعاملة' : 'Edit transaction'}
                                >
                                  <Edit2 size={13} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteBonus(b.id, b.empId, b.amount)}
                                  className="p-1.5 text-slate-550 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                                  title={lang === 'ar' ? 'حذف المعاملة' : 'Delete transaction'}
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Dynamic Bonus Pagination Controls with orange/navy theme details */}
                  <div className="p-4 border border-gray-300 rounded-2xl bg-[#fbfbfb] flex flex-col md:flex-row items-center justify-between gap-4 font-sans text-xs text-slate-650 mt-4">
                    {/* 1. Showing elements counter range */}
                    <div className="flex items-center gap-1.5 font-bold shrink-0">
                      <span>{lang === 'ar' ? 'عرض' : 'Showing'}</span>
                      {filteredBonuses.length === 0 ? (
                        <span className="font-extrabold text-[#0a1945] font-mono bg-slate-100 px-2.5 py-0.5 rounded-lg text-[10.5px]">0</span>
                      ) : (
                        <>
                          <span className="font-extrabold text-[#0a1945] font-mono bg-slate-50 border border-gray-300 px-2.5 py-0.5 rounded-lg text-[10.5px]">
                            {bonusStartIndex + 1}
                          </span>
                          <span>-</span>
                          <span className="font-extrabold text-[#0a1945] font-mono bg-slate-50 border border-gray-300 px-2.5 py-0.5 rounded-lg text-[10.5px]">
                            {Math.min(bonusStartIndex + bonusPageSize, filteredBonuses.length)}
                          </span>
                          <span>{lang === 'ar' ? 'من أصل' : 'of'}</span>
                          <span className="font-extrabold text-orange-650 font-mono bg-orange-50 border border-orange-100 px-2.5 py-0.5 rounded-lg text-[10.5px]">
                            {filteredBonuses.length}
                          </span>
                        </>
                      )}
                    </div>

                    {/* 2. Numerical Pagination Items */}
                    <div className="flex items-center gap-1 shrink-0 select-none" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
                      {/* Previous Page arrow */}
                      <button
                        type="button"
                        disabled={activeBonusPage === 1}
                        onClick={() => setBonusCurrentPage(prev => Math.max(1, prev - 1))}
                        className="p-2 border border-gray-300 hover:border-orange-400 disabled:opacity-40 disabled:pointer-events-none rounded-lg bg-white border border-gray-300 text-slate-650 hover:text-orange-500 hover:border-orange-400 hover:bg-orange-50/20 transition cursor-pointer h-[36px] w-[36px] flex items-center justify-center shadow-xs"
                        title={lang === 'ar' ? 'الصفحة السابقة' : 'Previous page'}
                      >
                        {lang === 'ar' ? <ChevronRight size={13} strokeWidth={2.5} /> : <ChevronLeft size={13} strokeWidth={2.5} />}
                      </button>

                      {/* Calculated dynamic pages range */}
                      <div className="flex items-center gap-1">
                        {Array.from({ length: Math.min(totalBonusPages, 3) }, (_, i) => i + 1).map(page => {
                          const isActive = page === activeBonusPage;
                          return (
                            <button
                              type="button"
                              key={page}
                              onClick={() => setBonusCurrentPage(page)}
                              className={cn(
                                "h-[36px] min-w-[36px] px-2.5 rounded-lg font-extrabold transition cursor-pointer text-xs flex items-center justify-center border border-gray-300 font-mono bg-white hover:border-orange-400 hover:text-orange-500 shadow-xs",
                                isActive
                                  ? "bg-orange-500 text-white border-orange-500"
                                  : "bg-white text-slate-700 border-gray-300 hover:border-orange-400 hover:text-orange-500"
                              )}
                            >
                              {page}
                            </button>
                          );
                        })}
                      </div>

                      {/* Next Page arrow */}
                      <button
                        type="button"
                        disabled={activeBonusPage === totalBonusPages}
                        onClick={() => setBonusCurrentPage(prev => Math.min(totalBonusPages, prev + 1))}
                        className="p-2 border border-gray-300 hover:border-orange-400 disabled:opacity-40 disabled:pointer-events-none rounded-lg bg-white border border-gray-300 text-slate-650 hover:text-orange-500 hover:border-orange-400 hover:bg-orange-50/20 transition cursor-pointer h-[36px] w-[36px] flex items-center justify-center shadow-xs"
                        title={lang === 'ar' ? 'الصفحة التالية' : 'Next page'}
                      >
                        {lang === 'ar' ? <ChevronLeft size={13} strokeWidth={2.5} /> : <ChevronRight size={13} strokeWidth={2.5} />}
                      </button>
                    </div>

                    {/* 3. Page Size Dropdown Select Menu */}
                    <div className="flex items-center gap-2 text-slate-500 font-bold shrink-0">
                      <span>{lang === 'ar' ? 'عرض' : 'Show'}</span>
                      <select
                        value={bonusPageSize}
                        onChange={(e) => {
                          setBonusPageSize(Number(e.target.value));
                          setBonusCurrentPage(1); // Reset back to first page safely
                        }}
                        className="bg-white border border-gray-300 text-[#0a1945] rounded-xl text-xs font-black shadow-xs outline-none focus:border-orange-400 cursor-pointer h-[27px] w-[37px] pt-0 pb-0 pr-[7px] pl-0 text-center"
                      >
                        {[5, 10, 20, 50].map(sz => (
                          <option key={sz} value={sz} className="font-bold">
                            {sz}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* TAB 6B: Employee Deductions Registrar */}
          {activeMenu === 'deduct' && (
            <div className="space-y-4 animate-fadeIn font-sans">
              
              {/* Studio header bar */}
              <div className="bg-white shadow-sm border border-gray-300 rounded-[8px] h-[76px] pt-[9px] pb-[9px] px-[10px] my-0 -mx-[8px] mb-5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-[10px] bg-red-50 border border-red-200 text-red-600 flex items-center justify-center font-bold shrink-0">
                    <AlertCircle size={22} className="text-red-600" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-black text-slate-800 flex items-center gap-1.5">
                      {lang === 'ar' ? 'تسجيل خصومات الموظفين' : 'Employee Deductions Registrar'}
                    </h3>
                    <p className="text-[11px] font-medium text-slate-500 hidden sm:block">
                      {lang === 'ar'
                        ? 'إثبات الجزاءات والاستقطاعات والخصومات وإدراجها بمسيرات الرواتب تلقائياً'
                        : 'Record disciplinary deductions & penalties synced with payroll slips'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col justify-center gap-1 shrink-0">
                  <div
                    className="w-[125px] sm:w-[145px] h-[26px] sm:h-[28px] px-2 text-[10px] sm:text-[11px] font-black text-red-700 bg-red-50 border border-red-200 rounded-[5px] flex items-center justify-between shadow-none"
                    title={lang === 'ar' ? 'إجمالي الخصومات المسجلة' : 'Total Issued Deductions'}
                  >
                    <span className="text-[10px] font-bold text-red-600">{lang === 'ar' ? 'الإجمالي:' : 'Total:'}</span>
                    <span className="font-mono font-black text-xs text-red-700">
                      {deductionsList.filter(d => deductFilterMonth === 'all' || d.date.startsWith(deductFilterMonth)).reduce((sum, d) => sum + d.amount, 0).toLocaleString()}{' '}
                      <span className="text-[9px] font-sans font-bold">{lang === 'ar' ? 'ج.م' : 'EGP'}</span>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingDeductId(null);
                      setNewDeductEmp(staff[0]?.id || newDeductEmp);
                      setNewDeductAmount(100);
                      setNewDeductReason('');
                      setSelectedDeductType('custom');
                      setShowDeductionModal(true);
                    }}
                    className="w-[125px] sm:w-[145px] h-[26px] sm:h-[28px] px-2 text-[10px] sm:text-[11px] font-black text-white bg-red-600 hover:bg-red-700 rounded-[5px] shadow-xs cursor-pointer flex items-center justify-center gap-1.5 transition-all outline-none active:scale-95"
                    title={lang === 'ar' ? 'إضافة خصم جديد' : 'Add New Deduction'}
                  >
                    <Plus size={13} className="shrink-0 stroke-[3]" />
                    <span className="whitespace-nowrap">{lang === 'ar' ? 'إضافة خصم' : 'Add Deduction'}</span>
                  </button>
                </div>
              </div>

              {/* Deduct Toolbar */}
              <div className="bg-white border-4 border-white rounded-2xl overflow-visible shadow-md relative hidden md:block mb-4">
                <div className="p-3.5 border-b border-gray-300 bg-slate-50/50 hidden md:flex flex-col sm:flex-row justify-between items-start sm:items-center rtl:flex-row-reverse gap-3.5 min-h-[48px] h-auto">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2.5 w-full sm:w-auto flex-1 max-w-md" style={{ direction: 'ltr' }}>
                    <div className="relative flex-1 flex items-center min-w-0">
                      <Search size={14} className="absolute left-3 rtl:right-3 rtl:left-auto text-slate-400 pointer-events-none" />
                      <input 
                        type="text"
                        value={deductSearchQuery}
                        onChange={e => setDeductSearchQuery(e.target.value)}
                        placeholder={lang === 'ar' ? 'البحث باسم أو كود الموظف أو السبب...' : 'Search name, employee code or reason...'}
                        style={{ height: '36px' }}
                        className="w-full text-xs p-2 pl-8 pr-8 rtl:pr-8 rtl:pl-8 bg-white border border-gray-300 rounded-xl outline-none focus:border-orange-400 transition h-[36px]"
                      />
                      {deductSearchQuery && (
                        <button
                          onClick={() => setDeductSearchQuery('')}
                          className="absolute right-3 rtl:left-3 rtl:right-auto top-1/2 -translate-y-1/2 p-0.5 text-slate-450 hover:text-orange-500 rounded-lg hover:bg-slate-100 transition cursor-pointer"
                          title={lang === 'ar' ? 'مسح البحث' : 'Clear search'}
                        >
                          <X size={13} />
                        </button>
                      )}
                    </div>

                    {deductDirViewMode === 'table' && (
                      <div className="relative group/filter shrink-0">
                        <button
                          onClick={() => setIsDeductColumnFiltersOpen(!isDeductColumnFiltersOpen)}
                          style={{ height: '36px' }}
                          className={cn(
                            "p-2 px-3 text-xs font-black rounded-lg border transition flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap min-h-[36px]",
                            isDeductColumnFiltersOpen 
                              ? "bg-[#0a1945] text-white border-[#0a1945]" 
                              : "bg-white text-black border-gray-300 hover:border-orange-400 hover:text-orange-500"
                          )}
                        >
                          <Filter size={13} className="text-orange-500" />
                        </button>
                        
                        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover/filter:block bg-slate-800 text-white text-[10px] py-1 px-2 rounded shadow-lg whitespace-nowrap z-50 font-bold font-sans pointer-events-none">
                          {lang === 'ar' ? 'بحث متقدم' : 'Advanced Search'}
                        </div>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-2 w-full justify-between sm:w-auto sm:justify-start" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
                    <div className="relative group/settings">
                      <button 
                        onClick={() => {
                          setTempDeductVisibleColumns({ ...deductVisibleColumns });
                          setDeductColumnSettingsOpen(!deductColumnSettingsOpen);
                        }}
                        style={{ height: '36px' }}
                        className="p-2 text-black hover:text-orange-500 bg-white border border-gray-300 hover:border-orange-400 rounded-lg hover:shadow-xs transition cursor-pointer flex items-center justify-center font-black text-[11px] min-h-[36px] w-[36px]"
                      >
                        <Settings size={14} className="text-orange-500 animate-spin-hover" />
                      </button>
                      
                      <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover/settings:block bg-slate-800 text-white text-[10px] py-1 px-2 rounded shadow-lg whitespace-nowrap z-50 font-bold font-sans pointer-events-none">
                        {lang === 'ar' ? 'تخصيص الأعمدة' : 'Customize Columns'}
                      </div>
                    
                      <AnimatePresence>
                        {deductColumnSettingsOpen && (
                          <div className="absolute right-0 left-auto mt-2 w-64 bg-white rounded-2xl border border-gray-300 shadow-2xl z-50 p-3.5 text-xs text-right">
                            <div className="pb-2 border-b border-gray-300 mb-2.5">
                              <h4 className="font-extrabold text-slate-800 text-[12px] text-left rtl:text-right">{lang === 'ar' ? 'اختر الأعمدة' : 'Choose Columns'}</h4>
                            </div>
                            
                            <div className="space-y-2.5 max-h-68 overflow-y-auto">
                              {Object.entries({
                                name: { en: 'Employee & Code', ar: 'الموظف والكود' },
                                empId: { en: 'Employee Code', ar: 'كود الموظف' },
                                amount: { en: 'Deduction Amount', ar: 'قيمة الخصم' },
                                reason: { en: 'Reason / Justification', ar: 'السبب والمسوغات' },
                                date: { en: 'Date', ar: 'التاريخ' },
                                actions: { en: 'Actions', ar: 'خيارات' }
                              }).map(([key, label]) => (
                                <div key={key} className="flex items-center gap-2 py-0.5 select-none rtl:flex-row-reverse">
                                  <GripVertical size={12} className="text-slate-400 shrink-0" />
                                  
                                  <label className="flex items-center gap-2 w-full cursor-pointer select-none font-bold text-slate-700 text-left rtl:text-right flex-row rtl:flex-row-reverse">
                                    <input 
                                      type="checkbox" 
                                      checked={tempDeductVisibleColumns[key]} 
                                      onChange={(e) => setTempDeductVisibleColumns(prev => ({ ...prev, [key]: e.target.checked }))}
                                      className="w-4 h-4 rounded border border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer transition shrink-0"
                                    />
                                    <span className="text-[10px] font-semibold text-slate-700 truncate">{lang === 'ar' ? label.ar : label.en}</span>
                                  </label>
                                </div>
                              ))}
                            </div>
                            
                            <div className="mt-3.5 pt-2.5 border-t border-black flex items-center justify-between gap-1">
                              <button 
                                onClick={() => setTempDeductVisibleColumns({ empId: true, name: true, amount: true, reason: true, date: true, actions: true })}
                                className="px-1.5 py-1 border border-gray-300 text-slate-700 hover:text-[#0a1945] bg-white rounded-lg text-[8.5px] font-bold transition cursor-pointer uppercase tracking-tight"
                              >
                                {lang === 'ar' ? 'إعادة' : 'RESET'}
                              </button>
                              <div className="flex items-center gap-1">
                                <button 
                                  onClick={() => setDeductColumnSettingsOpen(false)}
                                  className="px-1.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-650 rounded-lg text-[8.5px] font-bold transition cursor-pointer uppercase tracking-tight"
                                >
                                  {lang === 'ar' ? 'إلغاء' : 'CANCEL'}
                                </button>
                                <button 
                                  onClick={() => {
                                    setDeductVisibleColumns({ ...tempDeductVisibleColumns });
                                    setDeductColumnSettingsOpen(false);
                                    triggerHrToast(lang === 'ar' ? 'تم تطبيق تفضيلات جدول الخصومات' : 'Deduction table layout applied!');
                                  }}
                                  className="px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[8.5px] font-bold hover:shadow-xs transition cursor-pointer uppercase tracking-tight"
                                >
                                  {lang === 'ar' ? 'تطبيق' : 'APPLY'}
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </AnimatePresence>
                    </div>
                    <div className="relative shrink-0" style={{ height: '36px', width: '36px' }} title={lang === 'ar' ? 'تحميل / تصدير' : 'Download / Export'}>
                      <ExportDataButton
                        lang={lang}
                        hideText
                        onToast={triggerHrToast}
                        onCopy={() => triggerHrToast(lang === 'ar' ? 'تم نسخ سجل الخصومات' : 'Deductions registry copied!')}
                        onPrint={() => triggerHrToast(lang === 'ar' ? 'تم فتح خيارات الطباعة لسجل الخصومات' : 'Print options opened for deductions!')}
                        className="w-full h-full block"
                        buttonClassName="!w-[36px] !h-[36px] !min-h-[36px]"
                      />
                    </div>
                    <div className="relative group/toggle">
                      <button
                        onClick={() => setDeductDirViewMode(deductDirViewMode === 'table' ? 'kanban' : 'table')}
                        style={{ height: '36px' }}
                        className="flex items-center justify-center gap-1.5 p-2 px-3 bg-white border border-gray-300 rounded-lg hover:border-orange-400 hover:text-orange-500 text-slate-650 hover:shadow-xs transition cursor-pointer select-none min-h-[36px] text-[11px] font-black"
                      >
                        {deductDirViewMode === 'table' ? (
                          <>
                            <LayoutGrid size={14} className="text-orange-500" />
                            <span className="font-sans">
                              {lang === 'ar' ? 'بطاقات' : 'Cards'}
                            </span>
                          </>
                        ) : (
                          <>
                            <List size={14} className="text-orange-500" />
                            <span className="font-sans">
                              {lang === 'ar' ? 'جدول' : 'Table'}
                            </span>
                          </>
                        )}
                      </button>
                      
                      <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover/toggle:block bg-slate-800 text-white text-[10px] py-1 px-2 rounded shadow-lg whitespace-nowrap z-50 font-bold font-sans pointer-events-none">
                        {deductDirViewMode === 'table' 
                          ? (lang === 'ar' ? 'تحويل لعرض البطاقات' : 'Switch to Cards view')
                          : (lang === 'ar' ? 'تحويل للجدول الكلاسيكي' : 'Switch to Classic Table view')
                        }
                      </div>
                    </div>
                    <div className="relative group/date">
                      <select
                        value={deductFilterMonth}
                        onChange={(e) => {
                          setDeductFilterMonth(e.target.value);
                          setDeductCurrentPage(1);
                        }}
                        style={{ height: '36px' }}
                        className="p-1 px-3 pr-7 rtl:pl-7 rtl:pr-3 bg-white border border-gray-300 rounded-xl text-[11px] font-bold font-sans outline-none w-full sm:w-auto min-h-[36px] hover:border-orange-400 focus:border-orange-400 transition cursor-pointer appearance-none text-[#0a1945]"
                      >
                        <option value="all">{lang === 'ar' ? 'كل الأشهر' : 'All Months'}</option>
                        <option value="2026-05">{lang === 'ar' ? 'مايو - 2026' : 'May - 2026'}</option>
                        <option value="2026-06">{lang === 'ar' ? 'يونيو - 2026' : 'June - 2026'}</option>
                        <option value="2026-07">{lang === 'ar' ? 'يوليو - 2026' : 'July - 2026'}</option>
                        <option value="2026-08">{lang === 'ar' ? 'أغسطس - 2026' : 'August - 2026'}</option>
                      </select>
                      <div className="absolute top-1/2 right-2.5 rtl:left-2.5 rtl:right-auto -translate-y-1/2 pointer-events-none text-slate-500">
                        <ChevronDown size={13} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Ledger Card */}
              <div className="bg-white border border-gray-300 rounded-3xl p-6 shadow-xs space-y-4">

                <div className="space-y-3">
                  {deductDirViewMode === 'table' ? (
                  <>
                  {/* Web Tables view */}
                  <div className="hidden sm:block overflow-x-auto border border-gray-300 rounded-2xl max-h-[320px] overflow-y-auto">
                    <table className="w-full text-left rtl:text-right text-xs table-auto">
                      <thead className="bg-orange-500 text-white sticky top-0 z-10 font-bold select-none rounded-t-2xl">
                        <tr className="border-b border-orange-600/20 text-white">
                          {deductVisibleColumns.name && <th className="py-3 px-3 text-white font-extrabold">{lang === 'ar' ? 'الموظف والكود' : 'Employee & Code'}</th>}
                          {deductVisibleColumns.empId && <th className="py-3 px-3 text-center text-white font-extrabold">{lang === 'ar' ? 'كود الموظف' : 'Employee Code'}</th>}
                          {deductVisibleColumns.amount && <th className="py-3 px-3 text-center text-white font-extrabold">{lang === 'ar' ? 'قيمة الخصم' : 'Deduction Amount'}</th>}
                          {deductVisibleColumns.reason && <th className="py-3 px-3 text-white font-extrabold">{lang === 'ar' ? 'السبب والمسوغات' : 'Reason / Justification'}</th>}
                          {deductVisibleColumns.date && <th className="py-3 px-3 text-center text-white font-extrabold">{lang === 'ar' ? 'التاريخ' : 'Date'}</th>}
                          {deductVisibleColumns.actions && <th className="py-3 px-3 text-center"></th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-300 text-slate-755">
                        {filteredDeductions.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-8 text-center text-slate-400 font-bold">
                              {lang === 'ar' ? 'لا توجد خصومات تطابق شروط البحث في هذا الشهر' : 'No deductions match the search filters for this month.'}
                            </td>
                          </tr>
                        ) : (
                          paginatedDeductions.map(d => {
                            const emp = staff.find(s => s.id === d.empId);
                            const code = d.employeeCode || emp?.code || d.empId.slice(0, 8);
                            return (
                              <tr key={d.id} className="hover:bg-slate-50/50 transition">
                                {deductVisibleColumns.name && (
                                <td className="py-2.5 px-3">
                                  <div>
                                    <p className="font-extrabold text-slate-800 text-[11px] font-sans">{emp ? (lang === 'ar' ? emp.nameAr : emp.name) : 'Unknown'}</p>
                                    <p className="text-[9px] text-slate-400 font-mono tracking-tight">{code}</p>
                                  </div>
                                </td>
                                )}
                                {deductVisibleColumns.empId && (
                                <td className="py-2.5 px-3 text-center font-mono text-[10px] text-slate-600 font-bold">
                                  {code}
                                </td>
                                )}
                                {deductVisibleColumns.amount && (
                                <td className="py-2.5 px-3 text-center font-mono font-black text-rose-600">
                                  -{d.amount.toLocaleString()} {lang === 'ar' ? 'ج.م' : 'EGP'}
                                </td>
                                )}
                                {deductVisibleColumns.reason && (
                                <td className="py-2.5 px-3 text-slate-500 text-[11px] font-medium leading-tight max-w-[250px] truncate" title={lang === 'ar' ? d.reasonAr : d.reasonEn}>
                                  {lang === 'ar' ? d.reasonAr : d.reasonEn}
                                </td>
                                )}
                                {deductVisibleColumns.date && (
                                <td className="py-2.5 px-3 text-center font-mono text-[10px] text-slate-400">
                                  {d.date}
                                </td>
                                )}
                                {deductVisibleColumns.actions && (
                                <td className="py-2.5 px-3 text-center">
                                  <div className="flex items-center justify-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => startEditDeduction(d)}
                                      className="p-1 text-slate-450 hover:text-[#0a1945] hover:bg-slate-100 rounded-lg transition cursor-pointer"
                                      title={lang === 'ar' ? 'تعديل المعاملة' : 'Edit transaction'}
                                    >
                                      <Edit2 size={12} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteDeduction(d.id, d.empId, d.amount)}
                                      className="p-1 text-slate-450 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                                      title={lang === 'ar' ? 'حذف المعاملة' : 'Delete transaction'}
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  </div>
                                </td>
                                )}
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                  </>
                  ) : (
                    <div className="hidden sm:grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {filteredDeductions.length === 0 ? (
                        <div className="col-span-full py-8 text-center text-slate-400 font-bold border-2 border-dashed border-gray-300 rounded-2xl">
                          {lang === 'ar' ? 'لا توجد بيانات للعرض' : 'No data to display'}
                        </div>
                      ) : (
                        paginatedDeductions.map(d => {
                          const emp = staff.find(s => s.id === d.empId);
                          return (
                            <div key={d.id} className="bg-white border border-gray-300 rounded-2xl p-4 shadow-sm hover:shadow-md transition">
                              <div className="flex justify-between items-start mb-3">
                                <div>
                                  <h4 className="font-extrabold text-[#0a1945] text-xs font-sans">{emp ? (lang === 'ar' ? emp.nameAr : emp.name) : 'Unknown'}</h4>
                                  <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                                    {d.employeeCode || d.empId.slice(0, 8)}
                                  </p>
                                </div>
                                <span className="bg-rose-50 text-rose-600 px-2 py-1 rounded text-[11px] font-black font-mono">
                                  -{d.amount.toLocaleString()}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 mb-3">{lang === 'ar' ? d.reasonAr : d.reasonEn}</p>
                              <div className="flex justify-between items-center pt-3 border-t border-black">
                                <span className="text-[10px] text-slate-400 font-mono">{d.date}</span>
                                <div className="flex gap-1.5">
                                  <button onClick={() => startEditDeduction(d)} className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-500 rounded-lg transition cursor-pointer">
                                    <Edit2 size={12} />
                                  </button>
                                  <button onClick={() => handleDeleteDeduction(d.id, d.empId, d.amount)} className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-500 rounded-lg transition cursor-pointer">
                                    <Trash2 size={12} />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}

                  {/* Mobile Kanban Cards View */}
                  <div className="block sm:hidden space-y-4">
                    {filteredDeductions.length === 0 ? (
                      <div className="py-10 text-center text-slate-400 font-bold bg-slate-50/50 rounded-2xl border border-dashed border-gray-300">
                        {lang === 'ar' ? 'لا توجد خصومات مقيدة حالياً' : 'No deductions applied yet.'}
                      </div>
                    ) : (
                      paginatedDeductions.map(d => {
                        const emp = staff.find(s => s.id === d.empId);
                        return (
                          <div key={d.id} className="bg-white border border-gray-300/95 rounded-3xl p-5 shadow-xs hover:border-rose-300 transition flex flex-col gap-4 relative">
                            <div className="flex justify-between items-start">
                              <div className="text-left rtl:text-right">
                                <p className="font-extrabold text-slate-800 text-xs">
                                  {emp ? (lang === 'ar' ? emp.nameAr : emp.name) : 'Unknown'}
                                </p>
                                <p className="text-[10px] text-slate-400 font-mono tracking-tight">
                                  {d.employeeCode || d.empId.slice(0, 8)}
                                </p>
                              </div>
                              <span className="text-xs font-mono font-black text-rose-600 bg-rose-50 border border-rose-100 px-2.5 py-1 rounded-lg">
                                -{d.amount.toLocaleString()} EGP
                              </span>
                            </div>

                            <div className="text-[11px] text-slate-705 bg-white/70 border border-gray-300 rounded-xl p-2.5 text-left rtl:text-right">
                              <span className="text-slate-400 text-[9px] font-extrabold uppercase tracking-widest block mb-0.5">
                                {lang === 'ar' ? 'السبب والتفاصيل' : 'Reason & Details'}
                              </span>
                              {lang === 'ar' ? d.reasonAr : d.reasonEn}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Dynamic Deductions Pagination Controls with orange/navy theme details */}
                  <div className="p-4 border border-gray-300 rounded-2xl bg-[#fbfbfb] flex flex-col md:flex-row items-center justify-between gap-4 font-sans text-xs text-slate-650 mt-4 font-bold">
                    {/* 1. Showing elements counter range */}
                    <div className="flex items-center gap-1.5 font-bold shrink-0">
                      <span>{lang === 'ar' ? 'عرض' : 'Showing'}</span>
                      {filteredDeductions.length === 0 ? (
                        <span className="font-extrabold text-[#0a1945] font-mono bg-slate-100 px-2.5 py-0.5 rounded-lg text-[10.5px]">0</span>
                      ) : (
                        <>
                          <span className="font-extrabold text-[#0a1945] font-mono bg-slate-50 border border-gray-300 px-2.5 py-0.5 rounded-lg text-[10.5px]">
                            {deductStartIndex + 1}
                          </span>
                          <span>-</span>
                          <span className="font-extrabold text-[#0a1945] font-mono bg-slate-50 border border-gray-300 px-2.5 py-0.5 rounded-lg text-[10.5px]">
                            {Math.min(deductStartIndex + deductPageSize, filteredDeductions.length)}
                          </span>
                          <span>{lang === 'ar' ? 'من أصل' : 'of'}</span>
                          <span className="font-extrabold text-orange-650 font-mono bg-orange-50 border border-orange-100 px-2.5 py-0.5 rounded-lg text-[10.5px]">
                            {filteredDeductions.length}
                          </span>
                        </>
                      )}
                    </div>

                    {/* 2. Numerical Pagination Items */}
                    <div className="flex items-center gap-1 shrink-0 select-none" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
                      {/* Previous Page arrow */}
                      <button
                        type="button"
                        disabled={activeDeductPage === 1}
                        onClick={() => setDeductCurrentPage(prev => Math.max(1, prev - 1))}
                        className="p-2 border border-gray-300 hover:border-orange-400 disabled:opacity-40 disabled:pointer-events-none rounded-lg bg-white border border-gray-300 text-slate-650 hover:text-orange-500 hover:border-orange-400 hover:bg-orange-50/20 transition cursor-pointer h-[36px] w-[36px] flex items-center justify-center shadow-xs"
                        title={lang === 'ar' ? 'الصفحة السابقة' : 'Previous page'}
                      >
                        {lang === 'ar' ? <ChevronRight size={13} strokeWidth={2.5} /> : <ChevronLeft size={13} strokeWidth={2.5} />}
                      </button>

                      {/* Calculated dynamic pages range */}
                      <div className="flex items-center gap-1">
                        {Array.from({ length: Math.min(totalDeductPages, 3) }, (_, i) => i + 1).map(page => {
                          const isActive = page === activeDeductPage;
                          return (
                            <button
                              type="button"
                              key={page}
                              onClick={() => setDeductCurrentPage(page)}
                              className={cn(
                                "h-[36px] min-w-[36px] px-2.5 rounded-lg font-extrabold transition cursor-pointer text-xs flex items-center justify-center border border-gray-300 font-mono bg-white hover:border-orange-400 hover:text-orange-500 shadow-xs",
                                isActive
                                  ? "bg-orange-500 text-white border-orange-500"
                                  : "bg-white text-slate-700 border-gray-300 hover:border-orange-400 hover:text-orange-500"
                              )}
                            >
                              {page}
                            </button>
                          );
                        })}
                      </div>

                      {/* Next Page arrow */}
                      <button
                        type="button"
                        disabled={activeDeductPage === totalDeductPages}
                        onClick={() => setDeductCurrentPage(prev => Math.min(totalDeductPages, prev + 1))}
                        className="p-2 border border-gray-300 hover:border-orange-400 disabled:opacity-40 disabled:pointer-events-none rounded-lg bg-white border border-gray-300 text-slate-650 hover:text-orange-500 hover:border-orange-400 hover:bg-orange-50/20 transition cursor-pointer h-[36px] w-[36px] flex items-center justify-center shadow-xs"
                        title={lang === 'ar' ? 'الصفحة التالية' : 'Next page'}
                      >
                        {lang === 'ar' ? <ChevronLeft size={13} strokeWidth={2.5} /> : <ChevronRight size={13} strokeWidth={2.5} />}
                      </button>
                    </div>

                    {/* 3. Page Size Dropdown Select Menu */}
                    <div className="flex items-center gap-2 text-slate-500 font-bold shrink-0">
                      <span>{lang === 'ar' ? 'عرض' : 'Show'}</span>
                      <select
                        value={deductPageSize}
                        onChange={(e) => {
                          setDeductPageSize(Number(e.target.value));
                          setDeductCurrentPage(1); // Reset back to first page safely
                        }}
                        className="bg-white border border-gray-300 text-[#0a1945] rounded-xl text-xs font-black shadow-xs outline-none focus:border-orange-400 cursor-pointer h-[27px] w-[37px] pt-0 pb-0 pr-[7px] pl-0 text-center"
                      >
                        {[5, 10, 20, 50].map(sz => (
                          <option key={sz} value={sz} className="font-bold">
                            {sz}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Deduction Modal Popup */}
              <AnimatePresence>
                {showDeductionModal && (
                  <div className="fixed inset-0 bg-[#0a1945]/45 backdrop-blur-xs flex items-center justify-center z-50 p-4">
                    <motion.div 
                      initial={{ scale: 0.95, opacity: 0, y: -20 }}
                      animate={{ scale: 1, opacity: 1, y: 0 }}
                      exit={{ scale: 0.95, opacity: 0, y: -20 }}
                      className="bg-white border border-gray-300 rounded-3xl overflow-hidden shadow-2xl max-w-md w-full text-xs select-none"
                    >
                      {/* Header */}
                      <div className="flex items-center justify-between bg-orange-500 text-white px-5" style={{ height: '66px' }}>
                        <span className="flex items-center gap-2">
                          <span className="w-8 h-8 rounded-xl bg-orange-600/30 text-white flex items-center justify-center font-bold">⚠️</span>
                          <div className="text-left rtl:text-right">
                            <h3 className="text-sm font-black text-white">
                              {editingDeductId 
                                ? (lang === 'ar' ? 'تعديل جزاء أو خصم إداري للموظف' : 'Edit Employee Deduction')
                                : (lang === 'ar' ? 'تسجيل جزاء أو خصم إداري' : 'Apply Employee Deduction')
                              }
                            </h3>
                            <p className="text-[10px] text-white/80 font-bold mt-0.5">
                              {lang === 'ar' ? 'استقطاع مالي من استحقاقات الشهر الجاري لسبب تأديبي' : 'Debit amount from current ledger for infractions'}
                            </p>
                          </div>
                        </span>
                        <button 
                          type="button"
                          onClick={() => setShowDeductionModal(false)}
                          className="text-white hover:text-orange-100 p-1.5 rounded-lg hover:bg-orange-600 transition cursor-pointer"
                        >
                          <X size={16} strokeWidth={2.5} />
                        </button>
                      </div>

                      <div className="p-6 space-y-4">
                      {/* Form */}
                      <form onSubmit={handleAddDeduction} className="space-y-4 text-left rtl:text-right">
                        {/* Select Employee */}
                        <div>
                          <label className="block text-[11px] font-extrabold text-slate-505 mb-1.5">
                            {lang === 'ar' ? 'اختر الموظف الخاضع للخصم' : 'Select Staff Member'}
                          </label>
                          <select
                            value={newDeductEmp}
                            onChange={e => setNewDeductEmp(e.target.value)}
                            className="w-full text-xs p-2.5 bg-slate-50 border border-slate-250 rounded-xl outline-none focus:border-red-500 font-bold text-slate-800 transition"
                          >
                            {staff.map(emp => (
                              <option key={emp.id} value={emp.id}>
                                {staffLabelWithCode(emp, lang === 'ar')} ({lang === 'ar' ? emp.roleAr : emp.role})
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Select Deduction Category Selector */}
                        <div>
                          <label className="block text-[11px] font-extrabold text-slate-505 mb-1.5">
                            {lang === 'ar' ? 'تصنيف الخصم أو الجزاء الإداري' : 'Deduction / Offence Category'}
                          </label>
                          <select
                            value={selectedDeductType}
                            onChange={e => handleDeductTypeChange(e.target.value)}
                            className="w-full text-xs p-2.5 bg-slate-50 border border-slate-250 rounded-xl outline-none focus:border-red-500 font-bold text-slate-800 transition"
                          >
                            <option value="custom">
                              {lang === 'ar' ? '⚙️ خصم / جزاء مخصص (تحديد يدوي)' : '⚙️ Custom Penalty / Deduction (Manual)'}
                            </option>
                            <optgroup label={lang === 'ar' ? '⚠️ المخالفات والخصومات المالية المسجلة' : '⚠️ Registered Penalties & Offenses'}>
                              {financialSettings.filter(f => f.type === 'Deduction').map(ded => (
                                <option key={ded.id} value={ded.id}>
                                  {lang === 'ar' ? ded.nameAr : ded.nameEn} ({ded.amount} EGP)
                                </option>
                              ))}
                            </optgroup>
                          </select>
                        </div>

                        {/* Amount Input with Presets */}
                        <div>
                          <div className="flex justify-between items-center mb-1.5">
                            <label className="block text-[11px] font-extrabold text-slate-550">
                              {lang === 'ar' ? 'قيمة الجزاء المالي' : 'Deduction amount (EGP)'}
                            </label>
                            <span className="text-[10px] font-mono text-red-550 bg-red-50 px-2 py-0.5 rounded font-black">-{newDeductAmount} EGP</span>
                          </div>
                          <input
                            type="number"
                            min="1"
                            value={newDeductAmount}
                            onChange={e => setNewDeductAmount(Number(e.target.value))}
                            className="w-full text-xs p-2.5 bg-slate-50 border border-slate-250 rounded-xl outline-none focus:border-red-500 font-bold text-slate-800 font-mono transition"
                            placeholder="100"
                            required
                          />
                          
                          {/* Presets */}
                          <div className="flex gap-1.5 mt-2 flex-wrap">
                            {[50, 100, 150, 250, 500].map(amt => (
                              <button
                                type="button"
                                key={amt}
                                onClick={() => setNewDeductAmount(amt)}
                                className={cn(
                                  "text-[10px] font-extrabold px-3 py-1 rounded-lg border transition cursor-pointer select-none",
                                  newDeductAmount === amt 
                                    ? "bg-red-500 text-white border-red-500" 
                                    : "bg-white text-slate-600 border-gray-300 hover:border-red-300 hover:text-red-450"
                                )}
                              >
                                -{amt}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Deduction notes/reason */}
                        <div>
                          <label className="block text-[11px] font-extrabold text-slate-505 mb-1.5 font-sans">
                            {lang === 'ar' ? 'سبب المخالفة / ملخص الجزاء' : 'Deduction Reason / Infraction Details'}
                          </label>
                          <input
                            type="text"
                            value={newDeductReason}
                            onChange={e => setNewDeductReason(e.target.value)}
                            placeholder={lang === 'ar' ? 'مثال: غياب يوم كامل دون عذر أو تأخير متكرر بدون موافقة' : 'e.g. Excessive unexcused store shift delay or missing key balancing'}
                            className="w-full text-xs p-2.5 bg-slate-50 border border-slate-250 rounded-xl outline-none focus:border-red-500 font-bold text-slate-800 transition"
                          />
                        </div>

                        {/* Submit Actions */}
                        <div className="flex items-center gap-2 pt-2">
                          <button
                            type="button"
                            onClick={() => setShowDeductionModal(false)}
                            className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold rounded-lg cursor-pointer transition text-xs"
                          >
                            {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                          </button>
                          <button
                            type="submit"
                            className="flex-1 py-2.5 bg-red-650 hover:bg-red-700 text-white font-extrabold rounded-lg shadow-md cursor-pointer transition text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 active:scale-[0.98]"
                          >
                            <Plus size={15} />
                            <span>{editingDeductId 
                              ? (lang === 'ar' ? 'حفظ التعديلات' : 'Save Changes')
                              : (lang === 'ar' ? 'إقرار وتطبيق' : 'Apply Ledger')
                            }</span>
                          </button>
                        </div>
                      </form>
                      </div>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>



            </div>
          )}

          {/* TAB: Employee Commissions Report Menu View */}
          {activeMenu === 'commissions' && (
            <div className="space-y-6 animate-fadeIn">
              {/* Header Box */}
              <div className="border-b border-gray-300 pb-4 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
                <div className="rtl:text-right text-left flex items-center gap-2.5 shrink-0">
                  <h3 className="text-md font-bold text-[#0a1945] flex items-center gap-1.5 font-sans">
                    <BadgePercent className="text-orange-500 animate-pulse" size={18} />
                    <span>{lang === 'ar' ? 'تقرير عمولات ومبيعات طاقم العمل' : 'Employee Sales Commissions Ledger'}</span>
                  </h3>
                  <span className="text-[12px] leading-[16px] text-center bg-slate-100 text-slate-600 font-bold px-2 py-0.5 rounded-full border border-gray-300 font-mono">
                    {lang === 'ar' ? `${staff.length} موظف` : `${staff.length} staff`}
                  </span>
                </div>
              </div>

              {/* Advanced Controls Toolbar */}
              <div className="bg-white border-4 border-white rounded-2xl overflow-visible shadow-md relative mb-4">
                <div className="p-3.5 bg-slate-50/50 flex flex-col sm:flex-row justify-between items-start sm:items-center rtl:flex-row-reverse gap-3.5 min-h-[48px] h-auto">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2.5 w-full sm:w-auto flex-1 max-w-md" style={{ direction: 'ltr' }}>
                    <div className="relative flex-1 flex items-center min-w-0">
                      <Search size={14} className="absolute left-3 rtl:right-3 rtl:left-auto text-slate-400 pointer-events-none" />
                      <input
                        type="text"
                        value={commissionSearch}
                        onChange={e => setCommissionSearch(e.target.value)}
                        placeholder={lang === 'ar' ? 'البحث بالاسم أو كود الموظف...' : 'Search by name or code...'}
                        style={{ height: '36px' }}
                        className="w-full text-xs p-2 pl-8 pr-8 rtl:pr-8 rtl:pl-8 bg-white border border-gray-300 rounded-xl outline-none focus:border-orange-400 transition h-[36px]"
                      />
                      {commissionSearch && (
                        <button
                          onClick={() => setCommissionSearch('')}
                          className="absolute right-3 rtl:left-3 rtl:right-auto top-1/2 -translate-y-1/2 p-0.5 text-slate-450 hover:text-orange-500 rounded-lg hover:bg-slate-100 transition cursor-pointer"
                          title={lang === 'ar' ? 'مسح البحث' : 'Clear search'}
                        >
                          <X size={13} />
                        </button>
                      )}
                    </div>
                    <div className="relative group/filter shrink-0">
                      <button
                        onClick={() => setIsComColumnFiltersOpen(!isComColumnFiltersOpen)}
                        style={{ height: '36px' }}
                        className={cn(
                          "p-2 px-3 text-xs font-black rounded-lg border transition flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap min-h-[36px]",
                          isComColumnFiltersOpen
                            ? "bg-[#0a1945] text-white border-[#0a1945]"
                            : "bg-white text-black border-gray-300 hover:border-orange-400 hover:text-orange-500"
                        )}
                      >
                        <Filter size={13} className="text-orange-500" />
                      </button>
                      <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover/filter:block bg-slate-800 text-white text-[10px] py-1 px-2 rounded shadow-lg whitespace-nowrap z-50 font-bold font-sans pointer-events-none">
                        {lang === 'ar' ? 'بحث متقدم' : 'Advanced Search'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full justify-between sm:w-auto sm:justify-start flex-wrap" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
                    <div className="relative group/settings shrink-0">
                                          <button
                                                style={{ height: '36px' }} 
                                            onClick={() => {
                                              setTempComVisibleColumns({ ...comVisibleColumns });
                                              setComColumnSettingsOpen(!comColumnSettingsOpen);
                                            }}
                                            className="flex items-center justify-center p-2 bg-white border border-gray-300 rounded-lg hover:border-orange-400 hover:text-orange-500 text-slate-650 transition cursor-pointer select-none min-h-[36px] w-[36px]"
                                          >
                                            <Settings size={14} className="text-orange-500 animate-spin-hover" />
                                          </button>
                                          
                                          {/* Choose Columns Popover - EXACT MATCH with other screens */}
                                          <AnimatePresence>
                                            {comColumnSettingsOpen && (
                                              <div className="absolute right-0 rtl:left-0 rtl:right-auto mt-2 w-56 bg-white rounded-2xl border border-gray-300 shadow-2xl p-3.5 text-xs z-50 animate-fadeIn">
                                                {/* Title */}
                                                <div className="pb-2 border-b border-slate-100 mb-2.5">
                                                  <h5 className="font-extrabold text-slate-800 text-[12px] text-left rtl:text-right">{lang === 'ar' ? 'اختر الأعمدة' : 'Choose Columns'}</h5>
                                                </div>
                                                
                                                {/* Columns List with Drag Indicators & Checkboxes */}
                                                <div className="space-y-2.5 max-h-72 overflow-y-auto">
                                                  {Object.entries({
                                                    empId: { en: 'Emp ID', ar: 'كود الموظف' },
                                                    name: { en: 'Staff & Role', ar: 'اسم الموظف' },
                                                    dept: { en: 'Department', ar: 'الإدارة' },
                                                    section: { en: 'Section', ar: 'القسم' },
                                                    branch: { en: 'Bank Branch', ar: 'الفرع البنكي' },
                                                    consumerSales: { en: 'Sales (Consumer)', ar: 'مبيعات بسعر المستهلك' },
                                                    purchaseSales: { en: 'Sales (Purchase)', ar: 'مبيعات بسعر الشراء' },
                                                    rate: { en: 'Sales Rate', ar: 'نسبة المبيعات' },
                                                    commission: { en: 'Net Commission', ar: 'صافي العمولة' }
                                                  }).map(([key, label]) => (
                                                    <div key={key} className="flex items-center gap-2 py-0.5 select-none text-left rtl:text-right">
                                                      {/* Grip Drag indicator */}
                                                      <GripVertical size={13} className="text-slate-400 shrink-0" />
                                                      <label className="flex items-center gap-2 w-full cursor-pointer select-none font-bold text-slate-700">
                                                        <input 
                                                          type="checkbox" 
                                                          checked={tempComVisibleColumns[key]} 
                                                          onChange={(e) => setTempComVisibleColumns(prev => ({ ...prev, [key]: e.target.checked }))}
                                                          className="w-4 h-4 rounded border border-slate-300 text-orange-500 focus:ring-orange-500 cursor-pointer transition shrink-0"
                                                        />
                                                        <span className="text-[11px] font-medium text-slate-700 truncate">{lang === 'ar' ? label.ar : label.en}</span>
                                                      </label>
                                                    </div>
                                                  ))}
                                                </div>
                                                
                                                {/* Actions */}
                                                <div className="mt-3.5 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-1">
                                                  <button 
                                                    onClick={() => setTempComVisibleColumns({
                                                      empId: true,
                                                      name: true,
                                                      dept: true,
                                                      section: true,
                                                      branch: true,
                                                      consumerSales: true,
                                                      purchaseSales: true,
                                                      rate: true,
                                                      commission: true,
                                                    })}
                                                    className="px-1.5 py-1 border border-gray-300 text-slate-700 hover:text-[#0a1945] bg-white rounded-lg text-[9px] font-bold transition cursor-pointer uppercase tracking-tight"
                                                  >
                                                    {lang === 'ar' ? 'إعادة' : 'RESET'}
                                                  </button>
                                                  <div className="flex items-center gap-1">
                                                    <button 
                                                      onClick={() => setComColumnSettingsOpen(false)}
                                                      className="px-1.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-[9px] font-bold transition cursor-pointer uppercase tracking-tight"
                                                    >
                                                      {lang === 'ar' ? 'إلغاء' : 'CANCEL'}
                                                    </button>
                                                    <button 
                                                      onClick={() => {
                                                        setComVisibleColumns({ ...tempComVisibleColumns });
                                                        setComColumnSettingsOpen(false);
                                                        triggerHrToast(lang === 'ar' ? 'تم تطبيق تفضيلات أعمدة جدول العمولات' : 'Commissions layout filter applied!');
                                                      }}
                                                      className="px-2 py-1 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-[9px] font-bold hover:shadow-xs transition cursor-pointer uppercase tracking-tight"
                                                    >
                                                      {lang === 'ar' ? 'تطبيق' : 'APPLY'}
                                                    </button>
                                                  </div>
                                                </div>
                                              </div>
                                            )}
                                          </AnimatePresence>
                                        </div>
                    <div className="relative shrink-0" style={{ height: '36px', width: '36px' }} title={lang === 'ar' ? 'تحميل / تصدير' : 'Download / Export'}>
                      <ExportDataButton
                        lang={lang}
                        hideText
                        onToast={triggerHrToast}
                        onCopy={() => triggerHrToast(lang === 'ar' ? 'تم نسخ بيانات العمولات إلى الحافظة' : 'Commissions report copied to clipboard!')}
                        onPrint={() => triggerHrToast(lang === 'ar' ? 'تم فتح خيارات الطباعة لجدول العمولات' : 'Print dialog opened for commissions!')}
                        className="w-full h-full block"
                        buttonClassName="!w-[36px] !h-[36px] !min-h-[36px]"
                      />
                    </div>
                    <div className="relative group/toggle shrink-0">
                                          <button
                                                style={{ height: '36px' }}
                                            onClick={() => setComViewMode(comViewMode === 'table' ? 'kanban' : 'table')}
                                            className="flex items-center justify-center gap-1.5 p-2 px-3 bg-white border border-gray-300 rounded-lg hover:border-orange-400 hover:text-orange-500 text-slate-650 transition cursor-pointer select-none min-h-[36px] text-[11px] font-black"
                                          >
                                            {comViewMode === 'table' ? (
                                              <>
                                                <LayoutGrid size={14} className="text-orange-500" />
                                                <span className="text-[11px] font-bold font-sans">
                                                  {lang === 'ar' ? 'بطاقات' : 'Cards'}
                                                </span>
                                              </>
                                            ) : (
                                              <>
                                                <List size={14} className="text-orange-500" />
                                                <span className="text-[11px] font-bold font-sans">
                                                  {lang === 'ar' ? 'جدول' : 'Table'}
                                                </span>
                                              </>
                                            )}
                                          </button>
                                          
                                          {/* Tooltip on Hover */}
                                          <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover/toggle:block bg-slate-800 text-white text-[10px] py-1 px-2 rounded shadow-lg whitespace-nowrap z-50 font-bold font-sans">
                                            {comViewMode === 'table' 
                                              ? (lang === 'ar' ? 'تحويل لجدول بطاقات كانبان' : 'Switch to Kanban Card layout')
                                              : (lang === 'ar' ? 'تحويل للجدول الكلاسيكي' : 'Switch to Classic Table view')
                                            }
                                          </div>
                                        </div>
                    <div className="flex items-center gap-1 bg-white border border-gray-300 rounded-xl px-2.5 shadow-xs select-none h-[36px] w-auto max-w-[220px] font-bold leading-6 text-base shrink-0">
                      <Calendar size={13} className="text-orange-500 shrink-0" />
                      <div className="flex items-center gap-0.5 min-w-0 flex-1">
                        <span className="text-[9px] font-extrabold text-slate-400 uppercase shrink-0">{lang === 'ar' ? 'من' : 'From'}</span>
                        <input type="date" value={comStartDate} onChange={e => setComStartDate(e.target.value)} className="text-[10px] font-sans font-bold text-slate-700 bg-transparent outline-none border-none w-full cursor-pointer focus:text-orange-600 p-0" />
                      </div>
                      <div className="w-[1px] h-3.5 bg-slate-200 shrink-0 mx-1" />
                      <div className="flex items-center gap-0.5 min-w-0 flex-1">
                        <span className="text-[9px] font-extrabold text-slate-400 uppercase shrink-0">{lang === 'ar' ? 'إلى' : 'To'}</span>
                        <input type="date" value={comEndDate} onChange={e => setComEndDate(e.target.value)} className="text-[10px] font-sans font-bold text-slate-700 bg-transparent outline-none border-none w-full cursor-pointer focus:text-orange-600 p-0" />
                      </div>
                      {(comStartDate || comEndDate) && (
                        <button onClick={() => { setComStartDate(''); setComEndDate('');  }} className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-red-500 transition cursor-pointer shrink-0" title={lang === 'ar' ? 'مسح التاريخ' : 'Clear dates'}>
                          <X size={11} />
                        </button>
                      )}
                    </div>
                    <div className="relative shrink-0">
                                        <div className="relative w-full">
                                          <button
                                            onClick={() => setComBranchDropdownOpen(!comBranchDropdownOpen)}
                                            className="flex items-center justify-between gap-2 px-3 py-2 max-w-[160px] bg-white border border-gray-300/90 hover:border-slate-300 text-slate-700 rounded-lg shadow-xs transition duration-150 cursor-pointer text-xs font-semibold select-none h-[36px] min-h-[36px]"
                                          >
                                            <div className="flex items-center gap-2">
                                              <Building2 className="w-4 h-4 text-orange-500 hover:scale-110 transition" />
                                              <span className={lang === 'ar' ? 'font-sans text-[12px]' : ''}>
                                                {selectedComBranches.includes('all')
                                                  ? (lang === 'ar' ? 'كل الفروع' : 'All Branches')
                                                  : selectedComBranches.length === 1
                                                  ? (lang === 'ar'
                                                      ? comBranches.find(b => b.id === selectedComBranches[0])?.labelAr
                                                      : comBranches.find(b => b.id === selectedComBranches[0])?.labelEn)
                                                  : (lang === 'ar'
                                                      ? `محدّد (${selectedComBranches.length}) فروع`
                                                      : `Selected (${selectedComBranches.length}) branches`
                                                    )
                                                }
                                              </span>
                                            </div>
                                            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${comBranchDropdownOpen ? 'rotate-180' : ''}`} />
                                          </button>
                    
                                          {comBranchDropdownOpen && (
                                            <>
                                              <div 
                                                className="fixed inset-0 z-10" 
                                                onClick={() => setComBranchDropdownOpen(false)} 
                                              />
                                              
                                              <div className="absolute end-0 mt-2 w-56 bg-white border border-gray-300/90 rounded-2xl shadow-xl z-20 overflow-hidden divide-y divide-slate-100 p-1.5 animate-in fade-in slide-in-from-top-2 duration-150 text-xs text-left rtl:text-right">
                                                <div className="px-3 py-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                                                  {lang === 'ar' ? 'تصفية حسب الفرع' : 'Filter by Branch'}
                                                </div>
                                                <div className="space-y-0.5 pt-1.5">
                                                  {comBranches.map((branch) => {
                                                    const isSelected = selectedComBranches.includes(branch.id);
                                                    return (
                                                      <button
                                                        key={branch.id}
                                                        onClick={() => handleComBranchToggle(branch.id)}
                                                        className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-lg transition-colors duration-150 cursor-pointer ${
                                                          isSelected
                                                            ? 'bg-slate-50 text-orange-600 font-bold'
                                                            : 'text-slate-600 hover:bg-slate-50/60 hover:text-slate-900'
                                                        } flex-row rtl:flex-row-reverse`}
                                                      >
                                                        <span className={lang === 'ar' ? 'font-sans' : ''}>
                                                          {lang === 'ar' ? branch.labelAr : branch.labelEn}
                                                        </span>
                                                        {isSelected ? (
                                                          <Check className="w-4 h-4 text-orange-500 shrink-0" />
                                                        ) : (
                                                          <div className="w-4 h-4 border border-slate-300 rounded-md shrink-0" />
                                                        )}
                                                      </button>
                                                    );
                                                  })}
                                                </div>
                                              </div>
                                            </>
                                          )}
                                        </div>
                                      </div>
                  </div>
                </div>
              </div>

{/* KPI Summaries and Data Table */}
              {(() => {
                const filteredEmps = staff.filter(emp => {
                  const query = commissionSearch.toLowerCase().trim();
                  let matchesQuery = true;
                  if (query) {
                    matchesQuery = emp.id.toLowerCase().includes(query) || 
                                   emp.name.toLowerCase().includes(query) || 
                                   (emp.nameAr && emp.nameAr.toLowerCase().includes(query));
                  }
                  if (!matchesQuery) return false;

                  if (comStartDate || comEndDate) {
                    const itemDateStr = emp.hireDate || '2025-01-01';
                    if (comStartDate && itemDateStr < comStartDate) return false;
                    if (comEndDate && itemDateStr > comEndDate) return false;
                  }
                  return true;
                });

                const computedDataAllMapped = filteredEmps.map(emp => {
                  const empNum = parseInt(emp.id.replace(/\D/g, '')) || 1;
                  
                  // Map employees to dashboard branches dynamically
                  let branchId = empNum % 3 === 0 ? 'mamar' : empNum % 3 === 1 ? 'theater' : 'zaghloul';
                  if (emp.bankBranchEn === 'Al-Mamar Branch') branchId = 'mamar';
                  else if (emp.bankBranchEn === 'Roman Theater Branch') branchId = 'theater';
                  else if (emp.bankBranchEn === 'Saad Zaghloul Branch') branchId = 'zaghloul';

                  const branchLabelEn = branchId === 'mamar' ? 'Al-Mamar Branch' : branchId === 'theater' ? 'Roman Theater Branch' : 'Saad Zaghloul Branch';
                  const branchLabelAr = branchId === 'mamar' ? 'فرع الممر' : branchId === 'theater' ? 'فرع المسرح الروماني' : 'فرع سعد زغلول';

                  // Deterministic sales calculation
                  const finalSales = emp.baseSalary * (emp.departmentId === 'D2' ? 15 : emp.departmentId === 'D1' ? 6 : 3) + (empNum * 4500) % 35000;
                  const purchaseSales = finalSales * 0.75;
                  const rate = emp.commRate || 0;
                  const commission = (finalSales * rate) / 100;
                  return { emp, finalSales, purchaseSales, rate, commission, branchId, branchLabelEn, branchLabelAr };
                });

                const computedData = computedDataAllMapped.filter(row => {
                  if (!selectedComBranches.includes('all') && !selectedComBranches.includes(row.branchId)) {
                    return false;
                  }

                  // Column filter - Employee ID
                  if (comColSearchEmpId) {
                    const val = row.emp.id.toLowerCase();
                    const q = comColSearchEmpId.toLowerCase().trim();
                    if (!val.includes(q)) return false;
                  }

                  // Column filter - Staff Name
                  if (comColSearchName) {
                    const q = comColSearchName.toLowerCase().trim();
                    const nameEn = row.emp.name.toLowerCase();
                    const nameAr = (row.emp.nameAr || '').toLowerCase();
                    const roleEn = (row.emp.role || '').toLowerCase();
                    const roleAr = (row.emp.roleAr || '').toLowerCase();
                    if (!nameEn.includes(q) && !nameAr.includes(q) && !roleEn.includes(q) && !roleAr.includes(q)) {
                      return false;
                    }
                  }

                  // Column filter - Department
                  if (comColSearchDept) {
                    const q = comColSearchDept.toLowerCase().trim();
                    const dept = departments.find(d => d.id === row.emp.departmentId);
                    const deptEn = dept ? dept.nameEn.toLowerCase() : '';
                    const deptAr = dept ? dept.nameAr.toLowerCase() : '';
                    if (!deptEn.includes(q) && !deptAr.includes(q)) {
                      return false;
                    }
                  }

                  // Column filter - Section
                  if (comColSearchSection) {
                    const q = comColSearchSection.toLowerCase().trim();
                    const sect = sections.find(s => s.id === row.emp.sectionId);
                    const sectEn = sect ? sect.nameEn.toLowerCase() : '';
                    const sectAr = sect ? sect.nameAr.toLowerCase() : '';
                    if (!sectEn.includes(q) && !sectAr.includes(q)) {
                      return false;
                    }
                  }

                  // Column filter - Branch
                  if (comColSearchBranch) {
                    const q = comColSearchBranch.toLowerCase().trim();
                    const bEn = row.branchLabelEn.toLowerCase();
                    const bAr = row.branchLabelAr.toLowerCase();
                    if (!bEn.includes(q) && !bAr.includes(q)) {
                      return false;
                    }
                  }

                  // Column filter - Consumer Sales
                  if (comColSearchConsumerSales) {
                    const q = comColSearchConsumerSales.toLowerCase().trim();
                    const salesStr = row.finalSales.toString().toLowerCase();
                    const formattedSalesStr = row.finalSales.toLocaleString(undefined, { minimumFractionDigits: 1 }).toLowerCase();
                    if (!salesStr.includes(q) && !formattedSalesStr.includes(q)) return false;
                  }

                  // Column filter - Purchase Sales
                  if (comColSearchPurchaseSales) {
                    const q = comColSearchPurchaseSales.toLowerCase().trim();
                    const purchaseStr = row.purchaseSales.toString().toLowerCase();
                    const formattedPurchaseStr = row.purchaseSales.toLocaleString(undefined, { minimumFractionDigits: 1 }).toLowerCase();
                    if (!purchaseStr.includes(q) && !formattedPurchaseStr.includes(q)) return false;
                  }

                  // Column filter - Sales Rate
                  if (comColSearchRate) {
                    const q = comColSearchRate.toLowerCase().trim();
                    const rateStr = row.rate.toString().toLowerCase();
                    if (!rateStr.includes(q)) return false;
                  }

                  // Column filter - Net Commission
                  if (comColSearchCommission) {
                    const q = comColSearchCommission.toLowerCase().trim();
                    const commStr = row.commission.toString().toLowerCase();
                    const formattedCommStr = row.commission.toLocaleString(undefined, { minimumFractionDigits: 1 }).toLowerCase();
                    if (!commStr.includes(q) && !formattedCommStr.includes(q)) return false;
                  }

                  return true;
                });

                const totalSales = computedData.reduce((acc, d) => acc + d.finalSales, 0);
                const totalPurchaseSales = computedData.reduce((acc, d) => acc + d.purchaseSales, 0);
                const totalCommission = computedData.reduce((acc, d) => acc + d.commission, 0);
                const avgRate = computedData.length > 0 ? (computedData.reduce((acc, d) => acc + d.rate, 0) / computedData.length) : 0;

                const totalComPages = Math.ceil(computedData.length / comPageSize);
                const comStartIndex = (comCurrentPage - 1) * comPageSize;
                const paginatedComData = computedData.slice(comStartIndex, comStartIndex + comPageSize);

                return (
                  <>
                    {/* Bento Grid Analytics Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {/* Card 1: Net Sales (Consumer) */}
                      <div className="p-4 bg-[#0a1945] rounded-2xl text-white shadow-sm border border-[#0a1945]/60 flex items-center justify-between min-h-[96px]">
                        <div>
                          <span className="text-[10px] text-slate-300 font-extrabold uppercase tracking-wider block mb-1">
                            {lang === 'ar' ? 'صافي المبيعات بسعر المستهلك' : 'Net Sales at Consumer Price'}
                          </span>
                          <span className="text-lg font-black font-mono tracking-tight text-white font-sans">
                            {totalSales.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} EGP
                          </span>
                        </div>
                        <div className="h-9 w-9 bg-white/10 rounded-xl flex items-center justify-center text-orange-400">
                          <DollarSign size={18} />
                        </div>
                      </div>

                      {/* Card 2: Net Sales (Purchase) */}
                      <div className="p-4 bg-orange-500 rounded-2xl text-white shadow-sm border border-orange-400 flex items-center justify-between min-h-[96px]">
                        <div>
                          <span className="text-[10px] text-orange-100 font-extrabold uppercase tracking-wider block mb-1">
                            {lang === 'ar' ? 'صافي المبيعات بسعر الشراء الحالي' : 'Net Sales at Current Purchase Price'}
                          </span>
                          <span className="text-lg font-black font-mono tracking-tight text-white">
                             {totalPurchaseSales.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} EGP
                          </span>
                        </div>
                        <div className="h-9 w-9 bg-white/15 rounded-xl flex items-center justify-center text-white">
                          <ArrowUpRight size={18} />
                        </div>
                      </div>

                      {/* Card 3: Total Commission Payable */}
                      <div className="p-4 bg-emerald-600 rounded-2xl text-white shadow-sm border border-emerald-500 flex items-center justify-between min-h-[96px]">
                        <div>
                          <span className="text-[10px] text-emerald-100 font-extrabold uppercase tracking-wider block mb-1">
                            {lang === 'ar' ? 'إجمالي صافي العمولات المستحقة' : 'Total Payable Commissions'}
                          </span>
                          <span className="text-lg font-black font-mono tracking-tight text-white">
                             {totalCommission.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} EGP
                          </span>
                        </div>
                        <div className="h-9 w-9 bg-white/15 rounded-xl flex items-center justify-center text-emerald-100">
                          <DollarSign size={18} />
                        </div>
                      </div>
                    </div>

                    {comViewMode === 'table' ? (
                      <>
                        {/* Report Table - Web View */}
                        <div className="relative hidden sm:block border border-gray-300 rounded-2xl bg-white shadow-sm overflow-hidden">
                          <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
                            <table className="w-full text-left rtl:text-right text-xs table-auto">
                              <thead className="bg-[#f97316] text-white sticky top-0 z-10 font-bold select-none border-b border-orange-600">
                              <tr>
                                {comVisibleColumns.empId && <th className="py-3 px-4 text-center w-20 text-white">{lang === 'ar' ? 'كود الموظف' : 'Emp ID'}</th>}
                                {comVisibleColumns.name && <th className="py-3 px-4 text-white">{lang === 'ar' ? 'اسم الموظف' : 'Staff Member'}</th>}
                                {comVisibleColumns.dept && <th className="py-3 px-4 text-white">{lang === 'ar' ? 'الإدارة' : 'Department'}</th>}
                                {comVisibleColumns.section && <th className="py-3 px-4 text-white">{lang === 'ar' ? 'القسم' : 'Section'}</th>}
                                {comVisibleColumns.branch && <th className="py-3 px-4 text-white">{lang === 'ar' ? 'الفرع البنكي' : 'Registered Branch'}</th>}
                                {comVisibleColumns.consumerSales && <th className="py-3 px-4 text-right font-mono text-white">{lang === 'ar' ? 'صافي المبيعات (سعر المستهلك)' : 'Net Sales (Consumer)'}</th>}
                                {comVisibleColumns.purchaseSales && <th className="py-3 px-4 text-right font-mono text-white">{lang === 'ar' ? 'صافي المبيعات (سعر الشراء)' : 'Net Sales (Purchase)'}</th>}
                                {comVisibleColumns.rate && <th className="py-3 px-4 text-center text-white">{lang === 'ar' ? 'نسبة المبيعات' : 'Sales Rate'}</th>}
                                {comVisibleColumns.commission && <th className="py-3 px-4 text-right font-mono text-white bg-[#ea580c]">{lang === 'ar' ? 'صافي العمولة' : 'Net Commission'}</th>}
                              </tr>
                              {isComColumnFiltersOpen && (
                                <tr className="bg-slate-100 border-b border-gray-300">
                                  {comVisibleColumns.empId && (
                                    <td className="py-1.5 px-2">
                                      <div className="relative">
                                        <input
                                          type="text"
                                          value={comColSearchEmpId}
                                          onChange={(e) => setComColSearchEmpId(e.target.value)}
                                          placeholder={lang === 'ar' ? 'تصفية...' : 'Filter...'}
                                          className="w-full text-[10px] p-1.5 px-2 bg-white border border-gray-300 rounded-lg outline-none focus:border-orange-400 font-sans text-slate-850"
                                        />
                                        {comColSearchEmpId && (
                                          <button onClick={() => setComColSearchEmpId('')} className="absolute right-1.5 rtl:left-1.5 rtl:right-auto top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-500">
                                            <X size={10} />
                                          </button>
                                        )}
                                      </div>
                                    </td>
                                  )}
                                  {comVisibleColumns.name && (
                                    <td className="py-1.5 px-2">
                                      <div className="relative">
                                        <input
                                          type="text"
                                          value={comColSearchName}
                                          onChange={(e) => setComColSearchName(e.target.value)}
                                          placeholder={lang === 'ar' ? 'تصفية...' : 'Filter...'}
                                          className="w-full text-[10px] p-1.5 px-2 bg-white border border-gray-300 rounded-lg outline-none focus:border-orange-400 font-sans text-slate-850"
                                        />
                                        {comColSearchName && (
                                          <button onClick={() => setComColSearchName('')} className="absolute right-1.5 rtl:left-1.5 rtl:right-auto top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-500">
                                            <X size={10} />
                                          </button>
                                        )}
                                      </div>
                                    </td>
                                  )}
                                  {comVisibleColumns.dept && (
                                    <td className="py-1.5 px-2">
                                      <div className="relative">
                                        <input
                                          type="text"
                                          value={comColSearchDept}
                                          onChange={(e) => setComColSearchDept(e.target.value)}
                                          placeholder={lang === 'ar' ? 'تصفية...' : 'Filter...'}
                                          className="w-full text-[10px] p-1.5 px-2 bg-white border border-gray-300 rounded-lg outline-none focus:border-orange-400 font-sans text-slate-850"
                                        />
                                        {comColSearchDept && (
                                          <button onClick={() => setComColSearchDept('')} className="absolute right-1.5 rtl:left-1.5 rtl:right-auto top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-500">
                                            <X size={10} />
                                          </button>
                                        )}
                                      </div>
                                    </td>
                                  )}
                                  {comVisibleColumns.section && (
                                    <td className="py-1.5 px-2">
                                      <div className="relative">
                                        <input
                                          type="text"
                                          value={comColSearchSection}
                                          onChange={(e) => setComColSearchSection(e.target.value)}
                                          placeholder={lang === 'ar' ? 'تصفية...' : 'Filter...'}
                                          className="w-full text-[10px] p-1.5 px-2 bg-white border border-gray-300 rounded-lg outline-none focus:border-orange-400 font-sans text-slate-850"
                                        />
                                        {comColSearchSection && (
                                          <button onClick={() => setComColSearchSection('')} className="absolute right-1.5 rtl:left-1.5 rtl:right-auto top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-500">
                                            <X size={10} />
                                          </button>
                                        )}
                                      </div>
                                    </td>
                                  )}
                                  {comVisibleColumns.branch && (
                                    <td className="py-1.5 px-2">
                                      <div className="relative">
                                        <input
                                          type="text"
                                          value={comColSearchBranch}
                                          onChange={(e) => setComColSearchBranch(e.target.value)}
                                          placeholder={lang === 'ar' ? 'تصفية...' : 'Filter...'}
                                          className="w-full text-[10px] p-1.5 px-2 bg-white border border-gray-300 rounded-lg outline-none focus:border-orange-400 font-sans text-slate-850"
                                        />
                                        {comColSearchBranch && (
                                          <button onClick={() => setComColSearchBranch('')} className="absolute right-1.5 rtl:left-1.5 rtl:right-auto top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-500">
                                            <X size={10} />
                                          </button>
                                        )}
                                      </div>
                                    </td>
                                  )}
                                  {comVisibleColumns.consumerSales && (
                                    <td className="py-1.5 px-2">
                                      <div className="relative">
                                        <input
                                          type="text"
                                          value={comColSearchConsumerSales}
                                          onChange={(e) => setComColSearchConsumerSales(e.target.value)}
                                          placeholder={lang === 'ar' ? 'تصفية...' : 'Filter...'}
                                          className="w-full text-[10px] p-1.5 px-2 bg-white border border-gray-300 rounded-lg outline-none focus:border-orange-400 font-sans text-slate-850 text-right font-mono"
                                        />
                                        {comColSearchConsumerSales && (
                                          <button onClick={() => setComColSearchConsumerSales('')} className="absolute right-1.5 rtl:left-1.5 rtl:right-auto top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-500">
                                            <X size={10} />
                                          </button>
                                        )}
                                      </div>
                                    </td>
                                  )}
                                  {comVisibleColumns.purchaseSales && (
                                    <td className="py-1.5 px-2">
                                      <div className="relative">
                                        <input
                                          type="text"
                                          value={comColSearchPurchaseSales}
                                          onChange={(e) => setComColSearchPurchaseSales(e.target.value)}
                                          placeholder={lang === 'ar' ? 'تصفية...' : 'Filter...'}
                                          className="w-full text-[10px] p-1.5 px-2 bg-white border border-gray-300 rounded-lg outline-none focus:border-orange-400 font-sans text-slate-850 text-right font-mono"
                                        />
                                        {comColSearchPurchaseSales && (
                                          <button onClick={() => setComColSearchPurchaseSales('')} className="absolute right-1.5 rtl:left-1.5 rtl:right-auto top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-500">
                                            <X size={10} />
                                          </button>
                                        )}
                                      </div>
                                    </td>
                                  )}
                                  {comVisibleColumns.rate && (
                                    <td className="py-1.5 px-2">
                                      <div className="relative">
                                        <input
                                          type="text"
                                          value={comColSearchRate}
                                          onChange={(e) => setComColSearchRate(e.target.value)}
                                          placeholder={lang === 'ar' ? 'تصفية...' : 'Filter...'}
                                          className="w-full text-[10px] p-1.5 px-2 bg-white border border-gray-300 rounded-lg outline-none focus:border-orange-400 font-sans text-slate-850 text-center font-mono"
                                        />
                                        {comColSearchRate && (
                                          <button onClick={() => setComColSearchRate('')} className="absolute right-1.5 rtl:left-1.5 rtl:right-auto top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-500">
                                            <X size={10} />
                                          </button>
                                        )}
                                      </div>
                                    </td>
                                  )}
                                  {comVisibleColumns.commission && (
                                    <td className="py-1.5 px-2">
                                      <div className="relative">
                                        <input
                                          type="text"
                                          value={comColSearchCommission}
                                          onChange={(e) => setComColSearchCommission(e.target.value)}
                                          placeholder={lang === 'ar' ? 'تصفية...' : 'Filter...'}
                                          className="w-full text-[10px] p-1.5 px-2 bg-white border border-gray-300 rounded-lg outline-none focus:border-orange-400 font-sans text-slate-850 text-right font-mono bg-orange-50/50"
                                        />
                                        {comColSearchCommission && (
                                          <button onClick={() => setComColSearchCommission('')} className="absolute right-1.5 rtl:left-1.5 rtl:right-auto top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-500">
                                            <X size={10} />
                                          </button>
                                        )}
                                      </div>
                                    </td>
                                  )}
                                </tr>
                              )}
                            </thead>
                            <tbody className="divide-y divide-gray-300">
                              {paginatedComData.length === 0 ? (
                                <tr>
                                  <td colSpan={9} className="py-12 text-center text-slate-400 font-bold italic bg-slate-50/50">
                                    {lang === 'ar' ? 'لا توجد نتائج مطابقة لبحثك' : 'No staff profiles match this filter.'}
                                  </td>
                                </tr>
                              ) : (
                                paginatedComData.map(row => {
                                  const dept = departments.find(d => d.id === row.emp.departmentId);
                                  const sect = sections.find(s => s.id === row.emp.sectionId);
                                  return (
                                    <tr key={row.emp.id} className="hover:bg-slate-50/60 transition-colors">
                                      {comVisibleColumns.empId && <td className="py-3 px-4 text-center font-mono font-bold text-slate-500 bg-slate-50/40">{row.emp.id}</td>}
                                      {comVisibleColumns.name && (
                                        <td className="py-3 px-4">
                                          <div className="text-left rtl:text-right">
                                            <p className="font-extrabold text-slate-800">{lang === 'ar' ? row.emp.nameAr : row.emp.name}</p>
                                            <p className="text-[10px] text-white/80 font-bold mt-0.5">{lang === 'ar' ? row.emp.roleAr : row.emp.role}</p>
                                          </div>
                                        </td>
                                      )}
                                      {comVisibleColumns.dept && (
                                        <td className="py-3 px-4 font-bold text-slate-600">
                                          {dept ? (lang === 'ar' ? dept.nameAr : dept.nameEn) : '--'}
                                        </td>
                                      )}
                                      {comVisibleColumns.section && (
                                        <td className="py-3 px-4 font-semibold text-slate-500">
                                          {sect ? (lang === 'ar' ? sect.nameAr : sect.nameEn) : '--'}
                                        </td>
                                      )}
                                      {comVisibleColumns.branch && (
                                        <td className="py-3 px-4 font-semibold text-slate-600">
                                          {lang === 'ar' ? (row.emp.bankBranchAr || 'الفرع الرئيسي') : (row.emp.bankBranchEn || 'HQ Main Branch')}
                                        </td>
                                      )}
                                      {comVisibleColumns.consumerSales && (
                                        <td className="py-3 px-4 text-right font-mono font-bold text-[#0a1945]">
                                          {row.finalSales.toLocaleString(undefined, { minimumFractionDigits: 1 })} EGP
                                        </td>
                                      )}
                                      {comVisibleColumns.purchaseSales && (
                                        <td className="py-3 px-4 text-right font-mono font-bold text-orange-600">
                                          {row.purchaseSales.toLocaleString(undefined, { minimumFractionDigits: 1 })} EGP
                                        </td>
                                      )}
                                      {comVisibleColumns.rate && (
                                        <td className="py-3 px-4 text-center">
                                          <span className="inline-flex items-center gap-1 bg-orange-50 text-orange-650 font-black font-mono text-[10.5px] px-2.5 py-1 rounded-lg border border-orange-100">
                                            {row.rate}%
                                          </span>
                                        </td>
                                      )}
                                      {comVisibleColumns.commission && (
                                        <td className="py-3 px-4 text-right font-mono font-extrabold text-emerald-700 bg-emerald-50/20">
                                          {row.commission.toLocaleString(undefined, { minimumFractionDigits: 1 })} EGP
                                        </td>
                                      )}
                                    </tr>
                                  );
                                })
                              )}
                            </tbody>
                          </table>
                        </div>
                        {/* Scrollbar header corner cover to force scrollbar to start below table header */}
                        <div className={cn(
                          "absolute top-[1px] right-[1px] rtl:left-[1px] rtl:right-auto w-[12px] bg-[#ea580c] z-20 pointer-events-none rounded-tr-xl rtl:rounded-tl-xl rtl:rounded-tr-none",
                          isComColumnFiltersOpen ? "h-[85px]" : "h-[44px]"
                        )} />
                      </div>

                      {/* Mobile Kanban View */}
                      <div className="block sm:hidden space-y-3.5 max-h-[550px] overflow-y-auto pr-1">
                        {paginatedComData.length === 0 ? (
                          <div className="py-12 text-center text-slate-400 font-bold italic bg-slate-50/50 rounded-2xl border border-dashed border-gray-300">
                            {lang === 'ar' ? 'لا توجد نتائج مطابقة لبحثك' : 'No staff profiles match this filter.'}
                          </div>
                        ) : (
                          paginatedComData.map(row => {
                            const dept = departments.find(d => d.id === row.emp.departmentId);
                            const sect = sections.find(s => s.id === row.emp.sectionId);
                            return (
                              <div key={row.emp.id} className="p-4 bg-white border border-gray-300 rounded-2xl hover:border-orange-300 transition-colors shadow-sm space-y-3">
                                <div className="flex justify-between items-start">
                                  <div className="text-left rtl:text-right">
                                    {comVisibleColumns.empId && <span className="text-[9px] font-bold text-slate-440 font-mono tracking-wider block">{row.emp.id}</span>}
                                    {comVisibleColumns.name && (
                                      <>
                                        <h4 className="font-black text-slate-800 text-xs">{lang === 'ar' ? row.emp.nameAr : row.emp.name}</h4>
                                        <p className="text-[10px] text-slate-400 font-bold leading-tight">{lang === 'ar' ? row.emp.roleAr : row.emp.role}</p>
                                      </>
                                    )}
                                  </div>
                                  {comVisibleColumns.rate && (
                                    <span className="text-xs font-mono font-black text-orange-650 bg-orange-50 border border-orange-100 px-2.5 py-1 rounded-lg">
                                      {row.rate}%
                                    </span>
                                  )}
                                </div>

                                {/* Flexible Hidden Columns Details on Demand */}
                                {(comVisibleColumns.dept || comVisibleColumns.section) && (
                                  <div className="bg-slate-50 border border-gray-300 rounded-xl p-2.5 grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                                    {comVisibleColumns.dept && (
                                      <div>
                                        <span className="text-[9px] text-slate-400 font-extrabold block">{lang === 'ar' ? 'الإدارة' : 'Department'}</span>
                                        <span className="font-bold">{dept ? (lang === 'ar' ? dept.nameAr : dept.nameEn) : '--'}</span>
                                      </div>
                                    )}
                                    {comVisibleColumns.section && (
                                      <div>
                                        <span className="text-[9px] text-slate-400 font-extrabold block">{lang === 'ar' ? 'القسم' : 'Section'}</span>
                                        <span className="font-semibold">{sect ? (lang === 'ar' ? sect.nameAr : sect.nameEn) : '--'}</span>
                                      </div>
                                    )}
                                  </div>
                                )}

                                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-black text-[11px]">
                                  {comVisibleColumns.branch && (
                                    <div>
                                      <span className="text-slate-400 text-[9px] font-bold block mb-0.5">{lang === 'ar' ? 'الفرع البنكي' : 'Bank Branch'}</span>
                                      <span className="font-bold text-slate-700">{lang === 'ar' ? (row.emp.bankBranchAr || 'الفرع الرئيسي') : (row.emp.bankBranchEn || 'HQ Branch')}</span>
                                    </div>
                                  )}
                                  {comVisibleColumns.consumerSales && (
                                    <div>
                                      <span className="text-slate-400 text-[9px] font-bold block mb-0.5">{lang === 'ar' ? 'صافي المبيعات (المستهلك)' : 'Net Sales (Consumer)'}</span>
                                      <span className="font-extrabold text-[#0a1945] font-mono">{row.finalSales.toLocaleString(undefined, { minimumFractionDigits: 1 })} EGP</span>
                                    </div>
                                  )}
                                  {comVisibleColumns.purchaseSales && (
                                    <div className="col-span-2 sm:col-span-1">
                                      <span className="text-slate-400 text-[9px] font-bold block mb-0.5">{lang === 'ar' ? 'صافي المبيعات (الشراء)' : 'Net Sales (Purchase)'}</span>
                                      <span className="font-extrabold text-orange-650 font-mono">{row.purchaseSales.toLocaleString(undefined, { maximumFractionDigits: 1 })} EGP</span>
                                    </div>
                                  )}
                                </div>

                                {comVisibleColumns.commission && (
                                  <div className="bg-emerald-500/10 border border-emerald-500/20 p-2.5 rounded-xl flex justify-between items-center text-xs">
                                    <span className="font-extrabold text-emerald-800">{lang === 'ar' ? 'صافي العمولة المستحقة' : 'Net Earned Commission'}</span>
                                    <span className="font-black text-emerald-700 font-mono">{row.commission.toLocaleString(undefined, { minimumFractionDigits: 1 })} EGP</span>
                                  </div>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>

                      {/* Dynamic Pagination Controls with orange/navy theme details */}
                      <div className="mt-6 pt-5 border-t border-black flex flex-col md:flex-row items-center justify-between gap-4 font-sans text-xs text-slate-650">
                        {/* 1. Showing elements counter range */}
                        <div className="flex items-center gap-1.5 text-slate-500 font-bold">
                          {lang === 'ar' ? (
                            <>
                              <span>عرض</span>
                              <span className="font-extrabold text-[#0a1945] font-mono bg-slate-50 border border-gray-300 px-2.5 py-0.5 rounded-lg text-[10.5px]">
                                {paginatedComData.length}
                              </span>
                              <span>من أصل</span>
                              <span className="font-extrabold text-orange-650 font-mono bg-orange-50 border border-orange-100 px-2.5 py-0.5 rounded-lg text-[10.5px]">
                                {computedData.length}
                              </span>
                            </>
                          ) : (
                            <>
                              <span>Show</span>
                              <span className="font-extrabold text-[#0a1945] font-mono bg-slate-50 border border-gray-300 px-2.5 py-0.5 rounded-lg text-[10.5px]">
                                {paginatedComData.length}
                              </span>
                              <span>of</span>
                              <span className="font-extrabold text-orange-650 font-mono bg-orange-50 border border-orange-100 px-2.5 py-0.5 rounded-lg text-[10.5px]">
                                {computedData.length}
                              </span>
                            </>
                          )}
                        </div>

                        {/* 2. Numerical Pagination Items */}
                        <div className="flex items-center gap-1 shrink-0 select-none" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
                          {/* Previous Page arrow */}
                          <button
                            disabled={comCurrentPage === 1}
                            onClick={() => setComCurrentPage(prev => Math.max(1, prev - 1))}
                            className="p-2 border border-gray-300 hover:border-orange-400 disabled:opacity-40 disabled:pointer-events-none rounded-lg bg-white border border-gray-300 text-slate-650 hover:text-orange-500 hover:border-orange-400 hover:bg-orange-50/20 transition cursor-pointer h-[36px] w-[36px] flex items-center justify-center shadow-xs"
                            title={lang === 'ar' ? 'الصفحة السابقة' : 'Previous page'}
                          >
                            {lang === 'ar' ? <ChevronRight size={13} strokeWidth={2.5} /> : <ChevronLeft size={13} strokeWidth={2.5} />}
                          </button>

                          {/* Pages links */}
                          <div className="flex items-center gap-1">
                            {Array.from({ length: Math.min(totalComPages, 3) }, (_, i) => i + 1).map(page => {
                              const isActive = page === comCurrentPage;
                              return (
                                <button
                                  key={page}
                                  onClick={() => setComCurrentPage(page)}
                                  className={cn(
                                    "h-[36px] min-w-[36px] px-2.5 rounded-lg font-extrabold transition cursor-pointer text-xs flex items-center justify-center border border-gray-300 font-mono bg-white hover:border-orange-400 hover:text-orange-500 shadow-xs",
                                    isActive
                                      ? "bg-orange-500 text-white border-orange-500"
                                      : "bg-white text-slate-700 border-gray-300 hover:border-orange-400 hover:text-orange-500"
                                  )}
                                >
                                  {page}
                                </button>
                              );
                            })}
                          </div>

                          {/* Next Page arrow */}
                          <button
                            disabled={comCurrentPage === totalComPages}
                            onClick={() => setComCurrentPage(prev => Math.min(totalComPages, prev + 1))}
                            className="p-2 border border-gray-300 hover:border-orange-400 disabled:opacity-40 disabled:pointer-events-none rounded-lg bg-white border border-gray-300 text-slate-650 hover:text-orange-500 hover:border-orange-400 hover:bg-orange-50/20 transition cursor-pointer h-[36px] w-[36px] flex items-center justify-center shadow-xs"
                            title={lang === 'ar' ? 'الصفحة التالية' : 'Next page'}
                          >
                            {lang === 'ar' ? <ChevronLeft size={13} strokeWidth={2.5} /> : <ChevronRight size={13} strokeWidth={2.5} />}
                          </button>
                        </div>

                        {/* 3. Page Size Dropdown */}
                        <div className="flex items-center gap-2 text-slate-500 font-bold shrink-0">
                          <span>{lang === 'ar' ? 'عرض' : 'Show'}</span>
                          <select
                            value={comPageSize}
                            onChange={(e) => {
                              setComPageSize(Number(e.target.value));
                              setComCurrentPage(1);
                            }}
                            className="bg-white border border-gray-300 text-[#0a1945] rounded-xl text-xs font-black shadow-xs outline-none focus:border-orange-400 cursor-pointer h-[27px] w-[37px] pt-0 pb-0 pr-[7px] pl-0 text-center"
                          >
                            {[5, 10, 20, 50, 100].map(sz => (
                              <option key={sz} value={sz} className="font-bold">
                                {sz}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </>
                  ) : (
                    /* Kanban View Mode: Grouped by Branch */
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                      {comBranches.filter(b => b.id !== 'all').map(branch => {
                        const branchRows = computedData.filter(row => row.branchId === branch.id);
                        const isFilteredOut = !selectedComBranches.includes('all') && !selectedComBranches.includes(branch.id);
                        
                        if (isFilteredOut) return null;

                        const branchSales = branchRows.reduce((acc, d) => acc + d.finalSales, 0);
                        const branchCom = branchRows.reduce((acc, d) => acc + d.commission, 0);

                        return (
                          <div key={branch.id} className="bg-slate-50 border border-gray-300/85 rounded-2xl p-4 flex flex-col gap-4 shadow-xs transition-all duration-200">
                            {/* Branch Header block with status stats */}
                            <div className="flex justify-between items-center bg-white p-3.5 rounded-xl border border-gray-300/70 shadow-xs">
                              <div className="text-left rtl:text-right">
                                <h4 className="font-black text-[#0a1945] text-xs flex items-center gap-1.5 leading-tight font-sans">
                                  <Building2 className="w-4 h-4 text-orange-500 shrink-0" />
                                  <span>{lang === 'ar' ? branch.labelAr : branch.labelEn}</span>
                                </h4>
                                <span className="text-[10px] text-slate-400 font-bold block mt-1 font-sans">
                                  {branchRows.length} {lang === 'ar' ? 'موظفين' : 'employees'}
                                </span>
                              </div>
                              <div className="text-right rtl:text-left">
                                <span className="text-[11px] text-emerald-650 font-black block leading-none font-mono">
                                  +{branchCom.toLocaleString(undefined, { maximumFractionDigits: 1 })} EGP
                                </span>
                                <span className="text-[9px] text-slate-400 font-extrabold block mt-1 uppercase tracking-wider font-sans">
                                  {lang === 'ar' ? 'عمولات' : 'COMMS'}
                                </span>
                              </div>
                            </div>

                            {/* Cards List with scrolling */}
                            <div className="space-y-3.5 max-h-[500px] overflow-y-auto pr-1 text-right">
                              {branchRows.length === 0 ? (
                                <div className="py-12 text-center text-slate-400 font-bold bg-white/40 border border-dashed border-gray-300 rounded-2xl text-xs font-sans">
                                  {lang === 'ar' ? 'لا يوجد موظفون في هذا الفرع' : 'No employees in this branch'}
                                </div>
                              ) : (
                                branchRows.map(row => {
                                  const dept = departments.find(d => d.id === row.emp.departmentId);
                                  const sect = sections.find(s => s.id === row.emp.sectionId);
                                  const initials = row.emp.name.split(' ').slice(0, 2).map(n => n[0]).join('');

                                  return (
                                    <motion.div
                                      key={row.emp.id}
                                      layout
                                      initial={{ opacity: 0, scale: 0.95 }}
                                      animate={{ opacity: 1, scale: 1 }}
                                      className="bg-white border border-gray-300/95 hover:border-orange-300 rounded-2xl p-4 shadow-xs hover:shadow-md transition-all flex flex-col gap-3.5 group relative text-right"
                                    >
                                      {/* Avatar, Name & Code ID */}
                                      <div className="flex items-center gap-3 rtl:flex-row-reverse text-left rtl:text-right border-b border-dashed border-gray-300 pb-3">
                                        <div className="w-9 h-9 rounded-xl bg-[#0a1945] text-white font-mono font-bold flex items-center justify-center text-xs shrink-0 select-none border-2 border-orange-100">
                                          {initials}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                          <h4 className="font-extrabold text-[#0a1945] text-[12px] leading-tight group-hover:text-orange-500 transition truncate font-sans">
                                            {lang === 'ar' ? row.emp.nameAr : row.emp.name}
                                          </h4>
                                          <p className="text-[10px] text-slate-400 font-medium truncate mt-0.5 font-sans">
                                            {lang === 'ar' ? row.emp.roleAr : row.emp.role} • <span className="font-mono text-[9px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">{row.emp.id}</span>
                                          </p>
                                        </div>
                                      </div>

                                      {/* Org unit badges */}
                                      <div className="flex flex-wrap gap-1 justify-end">
                                        {dept && (
                                          <span className="text-[10px] font-bold text-slate-600 bg-slate-100/70 border border-gray-300/20 px-2 py-0.5 rounded-lg font-sans">
                                            {lang === 'ar' ? dept.nameAr : dept.nameEn}
                                          </span>
                                        )}
                                        {sect && (
                                          <span className="text-[9.5px] font-semibold text-slate-500 bg-slate-50 border border-gray-300/10 px-2 py-0.5 rounded-lg font-sans">
                                            {lang === 'ar' ? sect.nameAr : sect.nameEn}
                                          </span>
                                        )}
                                      </div>

                                      {/* Sales details (Consumer vs Purchase) */}
                                      <div className="grid grid-cols-2 gap-2 bg-slate-50/50 p-2.5 rounded-xl text-[10.5px] border border-gray-300">
                                        <div className="text-left rtl:text-right">
                                          <span className="text-slate-400 font-bold block mb-0.5 font-sans">{lang === 'ar' ? 'سعر المستهلك' : 'Consumer Price'}</span>
                                          <span className="font-black font-sans text-slate-800 text-[11px] font-mono">{row.finalSales.toLocaleString(undefined, { maximumFractionDigits: 0 })} EGP</span>
                                        </div>
                                        <div className="text-right rtl:text-left border-l rtl:border-l-0 rtl:border-r border-gray-300 pl-2 rtl:pl-0 rtl:pr-2">
                                          <span className="text-slate-400 font-bold block mb-0.5 font-sans">{lang === 'ar' ? 'سعر الشراء' : 'Purchase Price'}</span>
                                          <span className="font-bold text-orange-500 font-sans text-[11px] font-mono">{row.purchaseSales.toLocaleString(undefined, { maximumFractionDigits: 0 })} EGP</span>
                                        </div>
                                      </div>

                                      {/* Bottom section: Rate Badge and calculated commission */}
                                      <div className="flex justify-between items-center bg-emerald-500/5 hover:bg-emerald-500/10 border border-emerald-500/10 px-3 py-2.5 rounded-xl transition-colors text-[11px] font-bold">
                                        <div className="flex items-center gap-1.5">
                                          <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse shrink-0" />
                                          <span className="text-emerald-800 text-[11px] font-sans">{lang === 'ar' ? 'العمولة المستحقة' : 'Net Commission'}</span>
                                        </div>
                                        <div className="text-right flex items-center gap-1 flex-row rtl:flex-row-reverse">
                                          <span className="text-[9.5px] font-extrabold text-slate-440 font-mono bg-white border border-gray-300 px-1.5 py-0.5 rounded-md">
                                            {row.rate}%
                                          </span>
                                          <span className="font-black text-emerald-600 font-mono text-[12.5px]">
                                            {row.commission.toLocaleString(undefined, { maximumFractionDigits: 1 })} EGP
                                          </span>
                                        </div>
                                      </div>
                                    </motion.div>
                                  );
                                })
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        )}

        {/* TAB 7: Certified & Approved Payroll Spreadsheet tracker */}
        {activeMenu === 'payroll' && (
          <div className="space-y-6">
            <ApprovedPayrolls 
              staffList={staff} 
              advanceOrders={advanceOrders} 
              lang={lang} 
            />
          </div>
        )}

        {/* TAB: Salary Disbursals — same live module as vouchers */}
        {activeMenu === 'disbursals' && (
          <DisbursalsTab lang={lang} />
        )}

          {/* TAB 8: Staff Reports — Studio-exact StaffReportsTab */}
          {activeMenu === 'reports' && (
            <StaffReportsTab
              lang={lang}
              staff={staff}
              departments={departments}
              sections={sections}
              initialReport={reportsInitialReport}
            />
          )}

          {/* DEPRECATED BLOCK FOR ACCURATE MERGING */}

        </div>
      
      <EmployeeDetailsModal
        employee={viewingEmp}
        departments={departments}
        sections={sections}
        employeeGroups={employeeGroups}
        shifts={shifts}
        lang={lang}
        onClose={() => setViewingEmp(null)}
        onEdit={(emp) => {
          setViewingEmp(null);
          openEditEmployeeModal(emp);
        }}
      />

      {/* ========================================================== */}
      {/* EDIT ATTENDANCE LOG MODAL (isEditAttendanceOpen)          */}
      {/* ========================================================== */}
      <AnimatePresence>
        {isEditAttendanceOpen && editingAttendanceLog && (
          <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsEditAttendanceOpen(false)}
              className="fixed inset-0 bg-slate-900/65 backdrop-blur-xs"
            />
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="bg-white rounded-[32px] shadow-2xl max-w-lg w-full z-50 overflow-hidden border border-gray-300 flex flex-col"
            >
              <div className="p-6 bg-gradient-to-r from-[#0a1945] to-orange-500 text-white relative flex justify-between items-center shrink-0">
                <div className="rtl:text-right text-left pb-1">
                  <h3 className="text-md md:text-lg font-black font-sans">
                    {lang === 'ar' ? 'تعديل سجل حضور وانصراف الموظف' : 'Edit Employee Attendance Times'}
                  </h3>
                  <p className="text-white/80 text-[11px] mt-0.5 font-medium font-sans">
                    {lang === 'ar' ? 'تحديث أوقات حضور وانصراف الموظف المحددة وعرض تفاصيل السجل.' : 'Update exact attendance clock-in & out times for the chosen daily ledger.'}
                  </p>
                </div>
                <button 
                  type="button"
                  onClick={() => setIsEditAttendanceOpen(false)}
                  className="absolute top-6 left-6 rtl:left-auto rtl:right-6 text-white/70 hover:text-white transition duration-200 cursor-pointer"
                >
                  <X size={18} strokeWidth={2.5} />
                </button>
              </div>

              <div className="p-6 space-y-4 overflow-y-auto max-h-[70vh] font-sans text-right rtl:text-right">
                {/* Employee Name & Date details */}
                <div className="bg-slate-50 border border-gray-300/60 rounded-2xl p-4 space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-extrabold text-[#0a1945]">
                      {(() => {
                        const emp = staff.find(s => s.id === editingAttendanceLog.empId);
                        return emp ? (lang === 'ar' ? emp.nameAr : emp.name) : 'Staff';
                      })()}
                    </span>
                    <span className="text-slate-400 font-bold">{lang === 'ar' ? 'اسم الموظف' : 'Employee Name'}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs border-t border-black/40 pt-2">
                    <span className="font-bold text-orange-650 font-mono bg-orange-50 px-2 py-0.5 rounded-lg">
                      {attendanceDate}
                    </span>
                    <span className="text-slate-400 font-bold">{lang === 'ar' ? 'التاريخ' : 'Date'}</span>
                  </div>
                </div>

                {/* Period Times Input Fields */}
                <div className="space-y-4 pt-1">
                  <h4 className="text-xs font-black text-slate-700 pb-1 border-b border-gray-300">
                    {lang === 'ar' ? 'تسجيل وساعات الفترات' : 'Configure Period Shifts'}
                  </h4>

                  {/* Period 1 */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5 text-right">
                      <label className="text-[10px] font-black text-slate-500 block">
                        {lang === 'ar' ? 'الفترة ١: انصراف' : 'Period 1: Out'}
                      </label>
                      <input 
                        type="text"
                        value={editingAttendanceLog.timeOut1}
                        onChange={e => setEditingAttendanceLog(prev => ({ ...prev, timeOut1: e.target.value }))}
                        className="p-2 bg-white border border-gray-300 rounded-xl text-xs font-bold font-mono outline-none w-full text-center focus:border-orange-500/50"
                        placeholder="e.g. 12:30 PM"
                      />
                    </div>
                    <div className="space-y-1.5 text-right">
                      <label className="text-[10px] font-black text-slate-500 block">
                        {lang === 'ar' ? 'الفترة ١: حضور' : 'Period 1: In'}
                      </label>
                      <input 
                        type="text"
                        value={editingAttendanceLog.timeIn1}
                        onChange={e => setEditingAttendanceLog(prev => ({ ...prev, timeIn1: e.target.value }))}
                        className="p-2 bg-white border border-gray-300 rounded-xl text-xs font-bold font-mono outline-none w-full text-center focus:border-orange-500/50"
                        placeholder="e.g. 08:55 AM"
                      />
                    </div>
                  </div>

                  {/* Period 2 */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5 text-right">
                      <label className="text-[10px] font-black text-slate-500 block">
                        {lang === 'ar' ? 'الفترة ٢: انصراف' : 'Period 2: Out'}
                      </label>
                      <input 
                        type="text"
                        value={editingAttendanceLog.timeOut2}
                        onChange={e => setEditingAttendanceLog(prev => ({ ...prev, timeOut2: e.target.value }))}
                        className="p-2 bg-white border border-gray-300 rounded-xl text-xs font-bold font-mono outline-none w-full text-center focus:border-orange-500/50"
                        placeholder="e.g. 05:00 PM"
                      />
                    </div>
                    <div className="space-y-1.5 text-right">
                      <label className="text-[10px] font-black text-slate-500 block">
                        {lang === 'ar' ? 'الفترة ٢: حضور' : 'Period 2: In'}
                      </label>
                      <input 
                        type="text"
                        value={editingAttendanceLog.timeIn2}
                        onChange={e => setEditingAttendanceLog(prev => ({ ...prev, timeIn2: e.target.value }))}
                        className="p-2 bg-white border border-gray-300 rounded-xl text-xs font-bold font-mono outline-none w-full text-center focus:border-orange-500/50"
                        placeholder="e.g. 01:30 PM"
                      />
                    </div>
                  </div>

                  {/* Period 3 */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5 text-right">
                      <label className="text-[10px] font-black text-slate-500 block">
                        {lang === 'ar' ? 'الفترة ٣: انصراف' : 'Period 3: Out'}
                      </label>
                      <input 
                        type="text"
                        value={editingAttendanceLog.timeOut3}
                        onChange={e => setEditingAttendanceLog(prev => ({ ...prev, timeOut3: e.target.value }))}
                        className="p-2 bg-white border border-gray-300 rounded-xl text-xs font-bold font-mono outline-none w-full text-center focus:border-orange-500/50"
                        placeholder="e.g. 07:30 PM"
                      />
                    </div>
                    <div className="space-y-1.5 text-right">
                      <label className="text-[10px] font-black text-slate-500 block">
                        {lang === 'ar' ? 'الفترة ٣: حضور' : 'Period 3: In'}
                      </label>
                      <input 
                        type="text"
                        value={editingAttendanceLog.timeIn3}
                        onChange={e => setEditingAttendanceLog(prev => ({ ...prev, timeIn3: e.target.value }))}
                        className="p-2 bg-white border border-gray-300 rounded-xl text-xs font-bold font-mono outline-none w-full text-center focus:border-orange-500/50"
                        placeholder="e.g. 05:00 PM"
                      />
                    </div>
                  </div>

                  {/* Device / Status */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5 text-right">
                      <label className="text-[10px] font-black text-slate-500 block">
                        {lang === 'ar' ? 'الحالة' : 'Status'}
                      </label>
                      <input 
                        type="text"
                        value={editingAttendanceLog.status}
                        onChange={e => setEditingAttendanceLog(prev => ({ ...prev, status: e.target.value }))}
                        className="p-2 bg-white border border-gray-300 rounded-xl text-xs font-bold outline-none w-full text-center focus:border-orange-500/50"
                        placeholder="On-Time, Late..."
                      />
                    </div>
                    <div className="space-y-1.5 text-right">
                      <label className="text-[10px] font-black text-slate-500 block">
                        {lang === 'ar' ? 'الوسيلة والمنفذ' : 'Mode / Device'}
                      </label>
                      <input 
                        type="text"
                        value={editingAttendanceLog.mode}
                        onChange={e => setEditingAttendanceLog(prev => ({ ...prev, mode: e.target.value }))}
                        className="p-2 bg-white border border-gray-300 rounded-xl text-xs font-bold outline-none w-full text-center focus:border-orange-500/50"
                        placeholder="Biometric, Manual..."
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Save / Cancel action buttons */}
              <div className="p-4 bg-slate-50 border-t border-black flex items-center justify-end gap-2.5 rounded-b-[32px]">
                <button
                  type="button"
                  onClick={() => setIsEditAttendanceOpen(false)}
                  className="px-4 py-2 border border-gray-300 text-slate-650 hover:bg-slate-100 rounded-lg text-xs font-bold transition cursor-pointer"
                >
                  {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const saved = await persistStudioAttendance({
                        ...editingAttendanceLog,
                        empId: editingAttendanceLog.empId,
                        workDate: editingAttendanceLog.workDate || attendanceDate,
                      });
                      setAttendanceLogs((prev) =>
                        prev.map((l) => (l.id === editingAttendanceLog.id || l.empId === saved.empId ? saved : l)),
                      );
                      setIsEditAttendanceOpen(false);
                      triggerHrToast(
                        lang === 'ar' ? 'تم الحفظ بنجاح' : 'Attendance record saved',
                      );
                    } catch (err: any) {
                      console.error(err);
                      triggerHrToast(err?.message || (lang === 'ar' ? 'فشل الحفظ' : 'Save failed'));
                    }
                  }}
                  className="px-5 py-2 bg-[#0a1945] hover:bg-orange-600 text-white rounded-lg text-xs font-black transition cursor-pointer shadow-xs"
                >
                  {lang === 'ar' ? 'حفظ التغييرات' : 'Save Changes'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>


      {/* ========================================================== */}
      {/* STUDIO ADD / EDIT EMPLOYEE MODAL (إضافة موظف جديد) */}
      {/* ========================================================== */}
      <EmployeeRegistrationModal
        isOpen={isEmpModalOpen}
        onClose={() => { setIsEmpModalOpen(false); setEditingEmpId(null); }}
        onSave={handleSaveEmployee}
        editingEmployee={editingEmpId ? staff.find(emp => emp.id === editingEmpId) || null : null}
        departments={departments}
        sections={sections}
        employeeGroups={employeeGroups}
        shifts={shifts}
        jobTitles={jobTitles}
        identityTypes={identityTypes}
        financialSettings={financialSettings}
        lang={lang}
        suggestedCode={editingEmpId ? '' : nextEmployeeCode()}
        currentUserName={sessionUserName}
      />

      {/* ========================================================== */}
      {/* BEAUTIFUL MANUAL ATTENDANCE POPUP REGISTER MODAL */}
      {/* ========================================================== */}
      <AnimatePresence>
        {isManualAttendanceOpen && (
          <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsManualAttendanceOpen(false)}
              className="fixed inset-0 bg-slate-900/65 backdrop-blur-xs"
            />
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="relative bg-white w-full max-w-md rounded-[32px] shadow-2xl overflow-hidden border border-gray-300 z-50 flex flex-col font-sans text-xs"
            >
              {/* Header section with theme style */}
              <div className="px-5 flex items-center justify-between bg-orange-500" style={{ height: '66px' }}>
                <div className="text-left rtl:text-right">
                  <span className="text-[10px] font-black uppercase tracking-widest text-white/80 block mb-1">
                    {lang === 'ar' ? 'تسجيل يدوي موثق' : 'MANUAL ATTENDANCE LOG'}
                  </span>
                  <h3 className="text-sm font-black text-white flex items-center gap-2">
                    {manualAttendanceType === 'in' ? (
                      <>
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        <span>{lang === 'ar' ? 'سجل حضور الموظف الجديد' : 'Clock In Employee'}</span>
                      </>
                    ) : (
                      <>
                        <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                        <span>{lang === 'ar' ? 'سجل انصراف الموظف الجديد' : 'Clock Out Employee'}</span>
                      </>
                    )}
                  </h3>
                </div>
                <button 
                  type="button"
                  onClick={() => setIsManualAttendanceOpen(false)}
                  className="p-2 text-slate-400 hover:text-orange-500 hover:bg-slate-100/80 rounded-lg transition cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleSaveManualAttendance} className="p-6 space-y-5">
                {/* 1. Today's date displayed beautifully at the top */}
                <div className="p-3.5 bg-orange-50/60 border border-orange-100/80 rounded-2xl text-center">
                  <span className="block text-[9px] font-bold text-orange-500 uppercase tracking-widest mb-0.5">
                    {lang === 'ar' ? 'تاريخ اليوم' : 'TODAY\'S REGISTERED DATE'}
                  </span>
                  <span className="text-xs font-black text-[#0a1945] font-sans">
                    {new Date().toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', { 
                      weekday: 'long', 
                      year: 'numeric', 
                      month: 'long', 
                      day: 'numeric' 
                    })}
                  </span>
                </div>

                {/* 2. Employee Dropdown */}
                <div className="space-y-1.5 text-left rtl:text-right">
                  <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400">
                    {lang === 'ar' ? 'اختر اسم الموظف من الطاقم' : 'Select Employee Name'}
                  </label>
                  <select
                    value={manualAttendanceEmpId}
                    onChange={(e) => setManualAttendanceEmpId(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-205 rounded-xl text-xs font-bold text-[#0a1945] outline-none focus:border-orange-400 cursor-pointer text-center"
                    required
                  >
                    <option value="" disabled>
                      {lang === 'ar' ? '-- حدد الموظف --' : '-- Select employee --'}
                    </option>
                    {staff.map((emp) => (
                      <option key={emp.id} value={emp.id} className="font-bold">
                        {staffLabelWithCode(emp, lang === 'ar')}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 3. Branch Dropdown */}
                <div className="space-y-1.5 text-left rtl:text-right">
                  <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400">
                    {lang === 'ar' ? 'الفرع' : 'Branch'}
                  </label>
                  <select
                    value={manualAttendanceBranch}
                    onChange={(e) => setManualAttendanceBranch(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-205 rounded-xl text-xs font-bold text-[#0a1945] outline-none focus:border-orange-400 cursor-pointer text-center"
                    required
                  >
                    <option value="" disabled>
                      {lang === 'ar' ? '-- حدد الفرع --' : '-- Select branch --'}
                    </option>
                    {ATTENDANCE_BRANCHES.map((br) => (
                      <option key={br.id} value={br.id} className="font-bold">
                        {lang === 'ar' ? br.nameAr : br.nameEn}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 4. Record Time manually */}
                <div className="space-y-1.5 text-left rtl:text-right">
                  <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400">
                    {lang === 'ar' ? 'تسجيل الوقت' : 'Record Time'}
                  </label>
                  <input
                    type="time"
                    value={manualAttendanceTime}
                    onChange={(e) => setManualAttendanceTime(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-205 rounded-xl text-xs font-black text-[#0a1945] font-mono outline-none focus:border-orange-400 text-center"
                    required
                  />
                </div>

                {/* Footer Submit Buttons */}
                <div className="pt-3 flex gap-3">
                  <button 
                    type="button"
                    onClick={() => setIsManualAttendanceOpen(false)}
                    className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-xs font-black transition cursor-pointer"
                  >
                    {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-extrabold rounded-lg transition cursor-pointer text-xs shadow-md"
                  >
                    {lang === 'ar' ? 'تسجيل الآن' : 'Save Attendance'}
                  </button>
                </div>
              </form>
                    </motion.div>
                  </div>
        )}
      </AnimatePresence>

        </div>
      </div>
  );
};
