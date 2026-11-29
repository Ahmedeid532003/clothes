/**
 * Thin host for original EmployeesTab only.
 * Does not modify EmployeesTab or any copied V13 components/CSS.
 */
import React from 'react';
import { EmployeesTab } from './components/EmployeesTab';

/** Studio sidebar order under الموظفين (ma7aly-erp.ai.studio) */
export const EMPLOYEES_SUBTABS = [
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
] as const;

export type EmployeesSubTabId = (typeof EMPLOYEES_SUBTABS)[number];

/** Bump to force a new canvas asset hash after Studio UI ports. */
export const EMPLOYEES_CANVAS_BUILD_ID = 'emp-studio-20261129-staff-reports';

type Props = {
  lang: 'en' | 'ar';
  initialSubTab: string;
  onSubTabChange: (tab: string) => void;
};

export default function EmployeesCanvasApp({
  lang,
  initialSubTab,
  onSubTabChange,
}: Props) {
  // commissions deep-link → reports (handled inside EmployeesTab)
  const tab =
    initialSubTab === 'commissions' ||
    (EMPLOYEES_SUBTABS as readonly string[]).includes(initialSubTab)
      ? initialSubTab
      : 'directory';

  return (
    <div
      data-employees-host
      data-employees-build={EMPLOYEES_CANVAS_BUILD_ID}
      className="h-full w-full max-w-full bg-slate-50 text-[#1e293b] font-sans antialiased"
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
    >
      <div data-employees-host-inner>
        <EmployeesTab
          lang={lang}
          activeSubTab={tab}
          setActiveSubTab={onSubTabChange}
        />
      </div>
    </div>
  );
}
