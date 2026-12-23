/** ERP HR tabs ↔ employees-v13 sub-menus (Kipu الموظفين module). */

export const EMPLOYEES_CANVAS_SUBTABS = [
  'org',
  'shifts',
  'directory',
  'attendance',
  'leaves',
  'bonus',
  'deduct',
  'payroll',
  'disbursals',
  'reports',
  'commissions',
] as const;

export type EmployeesCanvasSubTab = (typeof EMPLOYEES_CANVAS_SUBTABS)[number];

const ERP_TO_SUB: Record<string, EmployeesCanvasSubTab> = {
  'hr-job-structure': 'org',
  departments: 'org',
  'hr-sections': 'org',
  'job-titles': 'org',
  'employee-groups': 'org',
  'official-holidays': 'org',
  'work-shifts': 'shifts',
  'employee-data': 'directory',
  'create-users': 'directory',
  attendance: 'attendance',
  'attendance-import': 'attendance',
  leaves: 'leaves',
  'leave-types': 'leaves',
  bonuses: 'bonus',
  deductions: 'deduct',
  'deduction-items': 'deduct',
  'allowance-items': 'bonus',
  /** Commissions live under reports in Studio — canvas opens reports → commission card */
  'employee-commissions': 'commissions',
  payroll: 'payroll',
  'payroll-payments': 'payroll',
  'payment-auth-types': 'disbursals',
  'employee-reports': 'reports',
};

export function isEmployeesCanvasRoute(tab: string): boolean {
  return tab in ERP_TO_SUB;
}

export function employeesTabToSubTab(tab: string): EmployeesCanvasSubTab {
  return ERP_TO_SUB[tab] ?? 'directory';
}

export function employeesSubTabToErpTab(sub: string): string {
  switch (sub) {
    case 'org':
      return 'hr-job-structure';
    case 'shifts':
      return 'work-shifts';
    case 'directory':
      return 'employee-data';
    case 'attendance':
      return 'attendance';
    case 'leaves':
      return 'leaves';
    case 'bonus':
      return 'bonuses';
    case 'deduct':
      return 'deductions';
    case 'payroll':
      return 'payroll';
    case 'disbursals':
      return 'payment-auth-types';
    case 'reports':
      return 'employee-reports';
    case 'commissions':
      return 'employee-commissions';
    default:
      return 'employee-data';
  }
}
