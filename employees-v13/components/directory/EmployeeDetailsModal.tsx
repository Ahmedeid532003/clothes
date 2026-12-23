/**
 * Studio employee view modal — تفاصيل الموظف.
 * Same tabs and field layout as add/edit, read-only.
 */
import React, { useMemo, useState } from 'react';
import { ExportShareModal } from '@/lib/studioExportShare';
import { AnimatePresence, motion } from 'motion/react';
import {
  User,
  Briefcase,
  Wallet,
  Landmark,
  ShieldCheck,
  Lock,
  Printer,
  Download,
  X,
  FileText,
  CalendarRange,
  ArrowLeft,
  ArrowRight,
  Image as ImageIcon,
} from 'lucide-react';

type Named = { id: string; nameAr?: string; nameEn?: string };
type Line = {
  id?: string;
  nameAr?: string;
  nameEn?: string;
  amount?: number;
  date?: string;
  addedBy?: string;
};
type Doc = { id: string; name: string; url: string; size?: string };

export type EmployeeDetailsModalProps = {
  employee: any | null;
  departments?: Named[];
  sections?: Named[];
  employeeGroups?: Named[];
  shifts?: Named[];
  lang?: 'en' | 'ar';
  onClose: () => void;
  onEdit?: (employee: any) => void;
};

const FIELD =
  'w-full h-[36px] border border-gray-300 rounded-[5px] px-3 text-xs bg-slate-50 text-slate-800 font-bold outline-none cursor-default select-text';

function extraOf(emp: any): Record<string, any> {
  return emp?.extra && typeof emp.extra === 'object' ? emp.extra : {};
}

function pick(emp: any, ...keys: string[]) {
  const extra = extraOf(emp);
  for (const key of keys) {
    const v = emp?.[key] ?? extra[key];
    if (v !== undefined && v !== null && v !== '') return v;
  }
  return '';
}

function money(n: unknown) {
  const v = Number(n);
  const value = Number.isFinite(v) ? v : 0;
  return value.toLocaleString();
}

function ReadField({
  label,
  value,
  mono,
  accent,
}: {
  label: string;
  value: string;
  mono?: boolean;
  accent?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-[11px] font-extrabold text-slate-800">{label}</label>
      <input
        type="text"
        readOnly
        value={value || '—'}
        className={`${FIELD} ${mono ? 'font-mono' : ''} ${accent ? 'border-orange-200 bg-orange-50/50 font-black' : ''}`}
      />
    </div>
  );
}

function SalaryMoneyField({
  label,
  value,
  hint,
  accent,
}: {
  label: string;
  value: string;
  hint?: string;
  accent?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-[11px] font-extrabold text-slate-800 flex items-center justify-between gap-2">
        <span>{label}</span>
        {hint ? (
          <span className="text-[9px] text-[#FF6900] font-bold bg-orange-50 px-1.5 py-0.5 rounded-[5px] border border-orange-200">
            {hint}
          </span>
        ) : null}
      </label>
      <div className="relative">
        <input
          type="text"
          readOnly
          value={value}
          placeholder="0"
          className={`${FIELD} font-mono text-left rtl:text-right ${accent ? 'border-orange-200 bg-white font-black' : ''}`}
        />
        <span
          className={`absolute left-3 rtl:right-auto rtl:left-3 top-1/2 -translate-y-1/2 text-[10px] font-bold ${accent ? 'text-[#FF6900]' : 'text-slate-400'}`}
        >
          EGP
        </span>
      </div>
    </div>
  );
}

export function EmployeeDetailsModal({
  employee,
  departments = [],
  sections = [],
  employeeGroups = [],
  shifts = [],
  lang = 'ar',
  onClose,
  onEdit,
}: EmployeeDetailsModalProps) {
  const isAr = lang === 'ar';
  const [tab, setTab] = useState<'job' | 'salary' | 'bank' | 'ins' | 'system'>('job');
  const [preview, setPreview] = useState<Doc | null>(null);

  const dept = departments.find((d) => d.id === employee?.departmentId);
  const sect = sections.find((d) => d.id === employee?.sectionId);
  const group = employeeGroups.find((d) => d.id === employee?.groupId);
  const shift = shifts.find((d) => d.id === employee?.shiftId);

  const hire = Number(pick(employee, 'hiringSalary', 'hire_salary')) || 0;
  const base = Number(pick(employee, 'baseSalary', 'basic_salary')) || 0;
  const increases: Line[] = Array.isArray(employee?.allowances)
    ? employee.allowances
    : Array.isArray(extraOf(employee).allowances)
      ? extraOf(employee).allowances
      : [];
  const fixedAllowances: Line[] = Array.isArray(employee?.fixedAllowances) && employee.fixedAllowances.length
    ? employee.fixedAllowances
    : Array.isArray(extraOf(employee).fixedAllowances)
      ? extraOf(employee).fixedAllowances
      : [];
  const fixedDeductions: Line[] = Array.isArray(employee?.fixedDeductions) && employee.fixedDeductions.length
    ? employee.fixedDeductions
    : Array.isArray(extraOf(employee).fixedDeductions)
      ? extraOf(employee).fixedDeductions
      : [];
  const documents: Doc[] = Array.isArray(employee?.documents)
    ? employee.documents
    : Array.isArray(extraOf(employee).documents)
      ? extraOf(employee).documents
      : [];

  const increaseLines = increases.reduce((s, row) => s + (Number(row.amount) || 0), 0);
  const salaryGap = Math.max(0, base - hire);
  const annualTotal = Math.max(increaseLines, salaryGap);
  const fixedTotal = fixedAllowances.reduce((s, row) => s + (Number(row.amount) || 0), 0);
  const deductTotal = fixedDeductions.reduce((s, row) => s + (Number(row.amount) || 0), 0);

  const workType = String(pick(employee, 'workType') || 'Full-Time');
  const workTypeLabel =
    workType === 'Part-Time'
      ? isAr
        ? 'دوام جزئي (Part-Time)'
        : 'Part-Time'
      : workType === 'Remote'
        ? isAr
          ? 'عمل عن بعد (Remote)'
          : 'Remote'
        : isAr
          ? 'دوام كامل (Full-Time)'
          : 'Full-Time';

  const tabs = useMemo(
    () =>
      [
        { id: 'job' as const, icon: Briefcase, ar: 'البيانات الوظيفية', en: 'Job Details' },
        { id: 'salary' as const, icon: Wallet, ar: 'المرتب والبدلات', en: 'Salary & Allowances' },
        { id: 'bank' as const, icon: Landmark, ar: 'الحساب البنكي', en: 'Bank Account' },
        { id: 'ins' as const, icon: ShieldCheck, ar: 'التأمينات', en: 'Insurance' },
        { id: 'system' as const, icon: Lock, ar: 'حساب النظام', en: 'System Account' },
      ] as const,
    [],
  );

  const [exportOpen, setExportOpen] = useState(false);

  if (!employee) return null;

  const exportRows = [
    {
      [isAr ? 'كود الموظف' : 'Employee ID']: pick(employee, 'code') || employee.id,
      [isAr ? 'اسم الموظف' : 'Name']: pick(employee, 'nameAr', 'name'),
      [isAr ? 'المسمى الوظيفي' : 'Job Title']: pick(employee, 'roleAr', 'role'),
      [isAr ? 'البريد الإلكتروني' : 'Email']: pick(employee, 'email'),
      [isAr ? 'راتب التعيين' : 'Hiring Salary']: hire,
      [isAr ? 'الراتب الأساسي الحالي' : 'Current Base Salary']: base,
    },
  ];

  const exportCsv = () => {
    const rows = [
      [isAr ? 'كود الموظف' : 'Employee ID', pick(employee, 'code') || employee.id],
      [isAr ? 'اسم الموظف' : 'Name', pick(employee, 'nameAr', 'name')],
      [isAr ? 'المسمى الوظيفي' : 'Job Title', pick(employee, 'roleAr', 'role')],
      [isAr ? 'البريد الإلكتروني' : 'Email', pick(employee, 'email')],
      [isAr ? 'راتب التعيين' : 'Hiring Salary', hire],
      [isAr ? 'الراتب الأساسي الحالي' : 'Current Base Salary', base],
    ];
    const csv =
      '\uFEFF' +
      rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `employee_${pick(employee, 'code') || employee.id}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadDoc = (doc: Doc, ev: React.MouseEvent) => {
    ev.stopPropagation();
    const a = document.createElement('a');
    a.href = doc.url;
    a.download = doc.name || 'employee-document.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const LineList = ({
    rows,
    empty,
    tone,
    sign,
  }: {
    rows: Line[];
    empty: string;
    tone: string;
    sign: string;
  }) =>
    rows.length === 0 ? (
      <div className="p-3 bg-white rounded-[5px] border border-gray-200 text-center text-xs text-slate-400 font-medium">
        {empty}
      </div>
    ) : (
      <div className="space-y-1.5">
        {rows.map((row, idx) => (
          <div
            key={row.id || idx}
            className="flex flex-col sm:flex-row sm:items-center justify-between p-2 px-3 bg-white rounded-[5px] border border-gray-200 text-xs gap-2"
          >
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="font-bold text-[10px] text-slate-900">{row.nameAr || row.nameEn}</span>
              {row.date ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-[5px]">
                  <CalendarRange size={11} className="text-slate-500 shrink-0" />
                  <span className="font-mono">{row.date}</span>
                </span>
              ) : null}
              {row.addedBy ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-orange-950 bg-orange-50/90 border border-orange-200/80 px-2 py-0.5 rounded-[5px]">
                  <User size={11} className="text-[#FF6900] shrink-0" />
                  <span>{row.addedBy}</span>
                </span>
              ) : null}
            </div>
            <span className={`font-mono font-extrabold text-xs ${tone}`}>
              {sign}
              {Number(row.amount || 0).toLocaleString()} EGP
            </span>
          </div>
        ))}
      </div>
    );

  return (
    <div
      className="fixed inset-0 z-[150] flex items-center justify-center p-3 sm:p-4 font-sans bg-slate-900/50 backdrop-blur-xs overflow-y-auto"
      dir={isAr ? 'rtl' : 'ltr'}
    >
      <button type="button" className="absolute inset-0 cursor-default" onClick={onClose} aria-label="close" />
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative bg-white rounded-[8px] w-full max-w-4xl border border-gray-300 shadow-2xl overflow-hidden flex flex-col h-[670px] max-h-[92vh]"
      >
        <div className="px-4 h-[46px] bg-[#FF6900] text-white flex items-center justify-between rounded-t-[8px] shrink-0 border-b border-orange-600/30 select-none">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-white/20 rounded-[5px] flex items-center justify-center shrink-0">
              <User size={16} className="text-white" />
            </div>
            <h3 className="text-[14px] font-black text-white">{isAr ? 'تفاصيل الموظف' : 'Employee Details'}</h3>
          </div>
          <div className="flex items-center shrink-0">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => window.print()}
                className="w-7 h-7 rounded-[5px] bg-white/35 hover:bg-white/50 text-white flex items-center justify-center transition-colors cursor-pointer shadow-xs"
                title={isAr ? 'طباعة' : 'Print'}
              >
                <Printer size={15} />
              </button>
              <button
                type="button"
                onClick={() => setExportOpen(true)}
                className="w-7 h-7 rounded-[5px] bg-white/35 hover:bg-white/50 text-white flex items-center justify-center transition-colors cursor-pointer shadow-xs"
                title={isAr ? 'تصدير البيانات' : 'Export Data'}
              >
                <Download size={15} />
              </button>
            </div>
            <div className="w-[35px]" />
            <button
              type="button"
              onClick={onClose}
              className="w-7 h-7 rounded-[5px] bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-colors cursor-pointer"
              title={isAr ? 'إغلاق' : 'Close'}
            >
              <X size={15} />
            </button>
          </div>
        </div>

        <div className="flex bg-slate-100 border-b border-gray-300 p-1 gap-1 shrink-0 select-none overflow-x-auto">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex-1 min-w-[110px] py-1.5 text-xs font-extrabold rounded-[5px] transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  active ? 'bg-[#FF6900] text-white shadow-xs' : 'text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Icon size={14} />
                <span>{isAr ? item.ar : item.en}</span>
              </button>
            );
          })}
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto overflow-x-hidden space-y-5 flex-1 bg-white select-text">
          {tab === 'job' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ReadField label={isAr ? 'اسم الموظف' : 'Employee Name'} value={String(pick(employee, 'nameAr', 'name'))} />
                <ReadField label={isAr ? 'كود الموظف' : 'Employee Code'} value={String(pick(employee, 'code', 'employee_code'))} mono />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ReadField label={isAr ? 'المسمى الوظيفي' : 'Job Title'} value={String(pick(employee, 'roleAr', 'role'))} />
                <ReadField label={isAr ? 'البريد الإلكتروني' : 'Email Address'} value={String(pick(employee, 'email'))} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ReadField label={isAr ? 'رقم الهاتف' : 'Phone'} value={String(pick(employee, 'phone', 'primary_mobile'))} mono />
                <ReadField label={isAr ? 'نوع الدوام' : 'Work Type'} value={workTypeLabel} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <ReadField
                  label={isAr ? 'الإدارة التابع لها' : 'Department'}
                  value={dept ? String(isAr ? dept.nameAr : dept.nameEn) : String(pick(employee, 'department') || '')}
                />
                <ReadField
                  label={isAr ? 'القسم الداخلي' : 'Section'}
                  value={sect ? String(isAr ? sect.nameAr : sect.nameEn) : String(pick(employee, 'section') || '')}
                />
                <ReadField
                  label={isAr ? 'المجموعة الوظيفية' : 'Employee Group'}
                  value={group ? String(isAr ? group.nameAr : group.nameEn) : ''}
                />
                <ReadField
                  label={isAr ? 'وردية العمل المحددة' : 'Work Shift'}
                  value={shift ? String(isAr ? shift.nameAr : shift.nameEn) : String(pick(employee, 'shift') || '')}
                />
                <ReadField
                  label={isAr ? 'الفرع المعين به' : 'Assigned Branch'}
                  value={String(
                    (Array.isArray(pick(employee, 'assignedBranches'))
                      ? (pick(employee, 'assignedBranches') as string[]).filter(Boolean).join('، ')
                      : '') ||
                      pick(employee, 'branchAr', 'bankBranchAr') ||
                      '',
                  )}
                />
                <ReadField
                  label={isAr ? 'تاريخ التعيين' : 'Hire Date'}
                  value={String(pick(employee, 'hireDate', 'hire_date') || '')}
                  mono
                />
                <ReadField label={isAr ? 'نوع الهوية' : 'ID Type'} value={String(pick(employee, 'idType'))} />
                <ReadField label={isAr ? 'رقم الهوية' : 'ID Number'} value={String(pick(employee, 'idNumber'))} mono />
                <ReadField label={isAr ? 'المدير المباشر' : 'Direct Manager'} value={String(pick(employee, 'managerAr', 'managerEn'))} />
                <ReadField label={isAr ? 'الدرجة' : 'Grade'} value={String(pick(employee, 'grade'))} />
                <ReadField label={isAr ? 'مركز التكلفة' : 'Cost Center'} value={String(pick(employee, 'costCenterAr', 'costCenterEn'))} />
              </div>
              <ReadField label={isAr ? 'عنوان الموظف' : 'Employee Address'} value={String(pick(employee, 'address'))} />
              <ReadField label={isAr ? 'ملاحظات' : 'Notes'} value={String(pick(employee, 'notes'))} />
              <div className="space-y-1.5 w-full pt-1">
                <div className="flex items-center justify-between">
                  <label className="block text-[11px] font-extrabold text-slate-800 flex items-center gap-1.5">
                    <FileText size={13} className="text-[#FF6900]" />
                    <span>{isAr ? 'مستندات الموظف المرفوعة' : 'Employee Documents'}</span>
                  </label>
                  {documents.length > 0 && (
                    <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-[5px] border border-slate-200">
                      {isAr ? `المستندات: ${documents.length}` : `Documents: ${documents.length}`}
                    </span>
                  )}
                </div>
                <div className="w-full h-[100px] min-h-[100px] border border-gray-300 rounded-[5px] bg-slate-50/80 px-3 flex items-center gap-3 overflow-x-auto overflow-y-hidden">
                  {documents.length === 0 ? (
                    <div className="text-[11px] text-slate-400 font-semibold select-none flex items-center gap-1.5">
                      <span>
                        {isAr
                          ? 'لا توجد مستندات أو صور مرفوعة لهذا الموظف.'
                          : 'No documents or images uploaded for this employee.'}
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3 h-full py-1">
                      {documents.map((doc) => (
                        <div
                          key={doc.id}
                          className="relative shrink-0 flex flex-col justify-between h-[80px] w-[80px] bg-white border border-gray-200 rounded-[5px] overflow-hidden shadow-xs hover:border-[#FF6900] transition-all"
                          onMouseEnter={() => setPreview(doc)}
                          onMouseLeave={() => setPreview(null)}
                        >
                          <div className="w-full flex-1 min-h-0 bg-slate-100 flex items-center justify-center overflow-hidden">
                            <img src={doc.url} alt={doc.name} className="w-full h-full object-cover" />
                          </div>
                          <button
                            type="button"
                            onClick={(ev) => downloadDoc(doc, ev)}
                            className="w-full h-[22px] shrink-0 bg-slate-50 hover:bg-orange-50 hover:text-[#FF6900] text-slate-700 border-t border-gray-200 flex items-center justify-center gap-1 text-[9px] font-black cursor-pointer"
                          >
                            <Download size={11} />
                            <span>{isAr ? 'تنزيل' : 'Download'}</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'salary' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                <SalaryMoneyField label={isAr ? 'راتب التعيين' : 'Hiring Salary'} value={money(hire)} />
                <SalaryMoneyField
                  label={isAr ? 'الراتب الأساسي الحالى' : 'Current Base Salary'}
                  value={money(base)}
                  hint={isAr ? 'الفرق يُحسب كحافز تلقائياً' : 'Difference auto-counted as incentive'}
                  accent
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                <div className="bg-emerald-50 border border-emerald-300 rounded-[5px] h-[58px] px-3 flex items-center justify-between shadow-xs">
                  <div className="flex flex-col justify-center min-w-0 pr-1">
                    <span className="text-[10px] font-extrabold text-emerald-800 leading-tight truncate">
                      {isAr ? 'إجمالي حوافز و بدلات ثابتة' : 'Fixed Allowances & Bonuses'}
                    </span>
                    <span className="text-[8.5px] font-semibold text-emerald-600">
                      {isAr ? 'تضاف للراتب الصافي' : 'Added to net'}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-[15px] sm:gap-[20px] font-mono shrink-0">
                    <span className="text-[15px] font-black text-emerald-700">+{fixedTotal.toLocaleString()}</span>
                    <span className="text-[9.5px] font-bold text-emerald-600">EGP</span>
                  </div>
                </div>
                <div className="bg-blue-50 border border-blue-300 rounded-[5px] h-[58px] px-3 flex items-center justify-between shadow-xs">
                  <div className="flex flex-col justify-center min-w-0 pr-1">
                    <span className="text-[10px] font-extrabold text-blue-800 leading-tight truncate">
                      {isAr ? 'إجمالي الزيادات السنوية / الخاصة' : 'Annual & Special Increases'}
                    </span>
                    <span className="text-[8.5px] font-semibold text-blue-600">
                      {isAr ? 'تضاف للراتب الأساسي' : 'Added to base'}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-[15px] sm:gap-[20px] font-mono shrink-0">
                    <span className="text-[15px] font-black text-blue-700">+{annualTotal.toLocaleString()}</span>
                    <span className="text-[9.5px] font-bold text-blue-600">EGP</span>
                  </div>
                </div>
                <div className="bg-rose-50 border border-rose-300 rounded-[5px] h-[58px] px-3 flex items-center justify-between shadow-xs">
                  <div className="flex flex-col justify-center min-w-0 pr-1">
                    <span className="text-[10px] font-extrabold text-rose-800 leading-tight truncate">
                      {isAr ? 'إجمالي استقطاعات ثابتة' : 'Fixed Deductions'}
                    </span>
                    <span className="text-[8.5px] font-semibold text-rose-600">
                      {isAr ? 'تخصم من الراتب الصافي' : 'Deducted from net'}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-[15px] sm:gap-[20px] font-mono shrink-0">
                    <span className="text-[15px] font-black text-rose-700">-{deductTotal.toLocaleString()}</span>
                    <span className="text-[9.5px] font-bold text-rose-600">EGP</span>
                  </div>
                </div>
              </div>
              <div className="bg-orange-50 border border-orange-200 rounded-[5px] h-[48px] px-3 flex items-center justify-between shadow-xs">
                <div className="flex flex-col justify-center min-w-0">
                  <span className="text-[11px] font-extrabold text-slate-800">{isAr ? 'الراتب الصافي' : 'Net Salary'}</span>
                  <span className="text-[9px] font-semibold text-slate-500">
                    {isAr ? 'الأساسي + البدلات − الاستقطاعات' : 'Base + allowances − deductions'}
                  </span>
                </div>
                <div className="flex items-baseline gap-2 font-mono shrink-0">
                  <span className="text-[16px] font-black text-[#FF6900]">
                    {Math.max(0, base + fixedTotal - deductTotal).toLocaleString()}
                  </span>
                  <span className="text-[10px] font-bold text-[#FF6900]">EGP</span>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ReadField
                  label={isAr ? 'نوع العمولة' : 'Commission Type'}
                  value={
                    pick(employee, 'commType') === 'Percentage'
                      ? isAr
                        ? 'نسبة مئوية من المبيعات'
                        : 'Percentage'
                      : pick(employee, 'commType') === 'Fixed'
                        ? isAr
                          ? 'مبلغ ثابت لكل عملية'
                          : 'Fixed Amount'
                        : isAr
                          ? 'بدون عمولة'
                          : 'None'
                  }
                />
                <ReadField
                  label={isAr ? 'نسبة / قيمة العمولة' : 'Commission Rate/Amount'}
                  value={
                    Number(pick(employee, 'commRate'))
                      ? `${pick(employee, 'commRate')} ${pick(employee, 'commType') === 'Percentage' ? '%' : 'EGP'}`
                      : isAr
                        ? 'لا توجد'
                        : 'None'
                  }
                  mono
                />
                <ReadField
                  label={isAr ? 'الحد الأدنى للمبيعات' : 'Minimum Sales'}
                  value={Number(pick(employee, 'commMinSales')) ? `${money(pick(employee, 'commMinSales'))} EGP` : ''}
                  mono
                />
              </div>
              <div className="bg-slate-50/70 p-3.5 rounded-[5px] border border-gray-200 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-[12px] font-black text-slate-800 flex items-center gap-1.5">
                    <Wallet size={14} className="text-[#FF6900]" />
                    <span>{isAr ? 'الزيادات السنوية / الخاصة المعتمدة' : 'Annual / Special Increases'}</span>
                  </h4>
                  <span className="text-[10px] font-extrabold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-[5px] border border-blue-200">
                    {isAr ? 'إجمالي الزيادات:' : 'Total Increases:'} {annualTotal.toLocaleString()} EGP
                  </span>
                </div>
                <LineList
                  rows={increases}
                  empty={isAr ? 'لا توجد زيادات سنوية أو خاصة مسجلة لهذا الموظف.' : 'No increases recorded for this employee.'}
                  tone="text-blue-600"
                  sign="+"
                />
              </div>
              <div className="bg-slate-50/70 p-3.5 rounded-[5px] border border-gray-200 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-[12px] font-black text-slate-800 flex items-center gap-1.5">
                    <Wallet size={14} className="text-emerald-600" />
                    <span>{isAr ? 'بدلات وحوافز ثابتة معتمدة' : 'Fixed Allowances & Bonuses'}</span>
                  </h4>
                  <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-[5px] border border-emerald-200">
                    {isAr ? 'إجمالي الحوافز:' : 'Total Bonuses:'} {fixedTotal.toLocaleString()} EGP
                  </span>
                </div>
                <LineList
                  rows={fixedAllowances}
                  empty={isAr ? 'لا توجد بدلات أو حوافز ثابتة مسجلة لهذا الموظف.' : 'No fixed allowances recorded for this employee.'}
                  tone="text-emerald-600"
                  sign="+"
                />
              </div>
              <div className="bg-slate-50/70 p-3.5 rounded-[5px] border border-gray-200 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-[12px] font-black text-slate-800 flex items-center gap-1.5">
                    <Wallet size={14} className="text-rose-600" />
                    <span>{isAr ? 'استقطاعات ثابتة معتمدة' : 'Fixed Deductions'}</span>
                  </h4>
                  <span className="text-[10px] font-extrabold text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-[5px] border border-rose-200">
                    {isAr ? 'إجمالي الاستقطاعات:' : 'Total Deductions:'} {deductTotal.toLocaleString()} EGP
                  </span>
                </div>
                <LineList
                  rows={fixedDeductions}
                  empty={isAr ? 'لا توجد استقطاعات ثابتة مسجلة لهذا الموظف.' : 'No fixed deductions recorded for this employee.'}
                  tone="text-rose-600"
                  sign="-"
                />
              </div>
            </div>
          )}

          {tab === 'bank' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <ReadField label={isAr ? 'اسم البنك' : 'Bank Name'} value={String(pick(employee, 'bankNameAr', 'bankNameEn'))} />
              <ReadField label={isAr ? 'فرع البنك' : 'Bank Branch'} value={String(pick(employee, 'bankBranchAr', 'bankBranchEn'))} />
              <ReadField label={isAr ? 'رقم الحساب البنكي' : 'Account Number'} value={String(pick(employee, 'bankAccountNum'))} mono />
              <ReadField label={isAr ? 'رقم الآيبان الدولي (IBAN)' : 'IBAN'} value={String(pick(employee, 'bankIban'))} mono />
            </div>
          )}

          {tab === 'ins' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <ReadField label={isAr ? 'الرقم التأميني' : 'Insurance Number'} value={String(pick(employee, 'insNumber'))} mono />
              <ReadField label={isAr ? 'تاريخ بداية التأمين' : 'Subscription Date'} value={String(pick(employee, 'insSubDate'))} mono />
              <ReadField
                label={isAr ? 'الراتب الشامل للموظف بالتامينات' : 'Comprehensive Insured Salary'}
                value={money(pick(employee, 'insWage')) ? `${money(pick(employee, 'insWage'))} EGP` : ''}
                mono
              />
              <ReadField
                label={isAr ? 'قيمه مبلغ التأمينات المستحق' : 'Due Insurance Amount'}
                value={money(pick(employee, 'insTotalDue')) ? `${money(pick(employee, 'insTotalDue'))} EGP` : ''}
                mono
              />
              <ReadField
                label={isAr ? 'قيمه ما يتحمله الموظف من مبلغ التأمينات' : 'Amount Borne by Employee'}
                value={money(pick(employee, 'insEmpAmount')) ? `${money(pick(employee, 'insEmpAmount'))} EGP` : ''}
                mono
              />
              <ReadField
                label={isAr ? 'قيمه ما تتحمله الشركه من مبلغ التأمينات' : 'Amount Borne by Company'}
                value={money(pick(employee, 'insCompAmount')) ? `${money(pick(employee, 'insCompAmount'))} EGP` : ''}
                mono
              />
            </div>
          )}

          {tab === 'system' && (
            <div className="space-y-4">
              <div className="p-3 bg-orange-50/50 rounded-[5px] border border-orange-100 flex items-center justify-between">
                <div>
                  <span className="block text-xs font-black text-slate-800">
                    {isAr ? 'تمكين حساب الدخول للنظام لهذا الموظف' : 'Enable System Access Login'}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    {isAr
                      ? 'يتيح للموظف تسجيل الدخول باليوزرنيم والباسورد المحددين أدناه'
                      : 'Allows this employee to log into the ERP'}
                  </span>
                </div>
                <input
                  type="checkbox"
                  disabled
                  checked={!!employee.isSystemUser}
                  className="w-5 h-5 accent-[#FF6900] cursor-default rounded"
                />
              </div>
              {employee.isSystemUser ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                  <ReadField label={isAr ? 'اسم المستخدم' : 'Username'} value={String(pick(employee, 'username'))} mono />
                  <ReadField label={isAr ? 'كلمة المرور' : 'Password'} value="••••••••" mono />
                  <ReadField
                    label={isAr ? 'مجموعة الصلاحيات' : 'Permission Group'}
                    value={String(pick(employee, 'permissionGroup') || (isAr ? 'مدير نظام (Admin)' : 'Admin'))}
                  />
                </div>
              ) : (
                <div className="p-4 bg-slate-50 border border-gray-200 rounded-[5px] text-center text-xs text-slate-400 font-medium">
                  {isAr ? 'الموظف ليس مستخدماً نشطاً لنظام ERP حالياً.' : 'This employee is not currently an active ERP system user.'}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-4 py-2.5 bg-[#f3f4f6] border-t border-gray-200 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="h-[36px] px-4 bg-white border border-rose-200 hover:bg-rose-50 text-rose-600 font-bold rounded-[5px] text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-xs active:scale-95"
          >
            {isAr ? <ArrowLeft size={14} className="rtl:rotate-180" /> : <ArrowRight size={14} />}
            <span>{isAr ? 'إلغاء ورجوع' : 'Cancel & Back'}</span>
          </button>
          {onEdit ? (
            <button
              type="button"
              onClick={() => onEdit(employee)}
              className="h-[36px] px-4 bg-white border border-orange-300 hover:bg-orange-50 text-[#FF6900] font-bold rounded-[5px] text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-xs active:scale-95"
            >
              <span>{isAr ? 'تعديل بيانات الموظف' : 'Edit Employee'}</span>
            </button>
          ) : null}
        </div>

        <AnimatePresence>
          {preview ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="absolute z-50 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1/2 h-1/2 bg-white/95 backdrop-blur-md rounded-xl shadow-2xl border-2 border-[#FF6900] p-3 flex flex-col pointer-events-none"
            >
              <div className="flex items-center justify-between pb-1.5 border-b border-gray-200 text-xs shrink-0">
                <span className="font-extrabold text-slate-800 truncate max-w-[70%] flex items-center gap-1.5">
                  <ImageIcon size={14} className="text-[#FF6900] shrink-0" />
                  <span className="truncate">{preview.name}</span>
                </span>
              </div>
              <div className="flex-1 min-h-0 flex items-center justify-center p-2 bg-slate-100/70 rounded-lg overflow-hidden mt-2">
                <img src={preview.url} alt={preview.name} className="max-w-full max-h-full object-contain rounded drop-shadow-md" />
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </motion.div>
      <ExportShareModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        title={isAr ? 'تفاصيل الموظف' : 'Employee details'}
        data={exportRows}
        lang={isAr ? 'ar' : 'en'}
        recordCount={1}
      />
    </div>
  );
}

export default EmployeeDetailsModal;
