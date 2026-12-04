/**
 * Host shell for accounts-v13 canvas (iframe embed — mirrors vouchers-v13 / sales-v13).
 */
import React, { useEffect, useMemo, useState } from 'react';
import { Landmark } from 'lucide-react';
import { AccountCategoriesApiTab as AccountCategoriesTab } from './components/AccountCategoriesApiTab';
import { BankAccountsCategoryTab } from './components/BankAccountsTab';
import { EWalletsApiTab } from './components/EWalletsApiTab';
import {
  ExpenseTypesCategoryTab,
  AccountsExpensesTab,
  ChartOfAccountsTab,
  JournalEntriesTab,
  GeneralLedgerTab,
  TrialBalanceTab,
  IncomeStatementTab,
  AccountChequesTab,
  ShiftManagementTab,
} from './components/AccountsTabs';
import { ShiftManagementApiActions } from './components/ShiftManagementApiActions';
import { ChequeCreateApiPanel } from './components/ChequeCreateApiPanel';
import { VisaMachinesApiTab } from './components/VisaMachinesApiTab';
import { AccountReportsApiTab } from './components/AccountReportsApiTab';

export const ACCOUNTS_SUBMENUS = [
  {
    id: 'account-categories',
    labelEn: 'Account Categories',
    labelAr: 'تصنيفات الحسابات',
  },
  {
    id: 'bank-accounts-category',
    labelEn: 'Bank Accounts',
    labelAr: 'حسابات البنوك',
  },
  {
    id: 'visa-machines-category',
    labelEn: 'Visa Machines',
    labelAr: 'ماكينات الفيزا',
  },
  {
    id: 'sales-payment-methods',
    labelEn: 'E-Wallets',
    labelAr: 'المحافظ الالكترونيه',
  },
  {
    id: 'expense-types-category',
    labelEn: 'Expense Types Classification',
    labelAr: 'أنواع المصروفات',
  },
  {
    id: 'expenses',
    labelEn: 'Expenses',
    labelAr: 'المصروفات',
  },
  {
    id: 'chart-of-accounts',
    labelEn: 'Chart of Accounts',
    labelAr: 'شجرة الحسابات',
  },
  {
    id: 'journal-entries',
    labelEn: 'Journal Entries',
    labelAr: 'القيود اليوميه',
  },
  {
    id: 'general-ledger',
    labelEn: 'General Ledger',
    labelAr: 'دفتر الاستاذ',
  },
  {
    id: 'trial-balance',
    labelEn: 'Trial Balance',
    labelAr: 'ميزان المراجعه',
  },
  {
    id: 'income-statement',
    labelEn: 'Income Statement',
    labelAr: 'قائمه الدخل',
  },
  {
    id: 'cheque-disbursements',
    labelEn: 'Cheque Disbursements',
    labelAr: 'صرف شيكات',
  },
  {
    id: 'shift-management',
    labelEn: 'Shifts & Wallets Management',
    labelAr: 'اداره الورديات والخزائن',
  },
  {
    id: 'account-reports',
    labelEn: 'Account Reports',
    labelAr: 'تقارير الحسابات',
  },
] as const;

export type AccountsSubTabId = (typeof ACCOUNTS_SUBMENUS)[number]['id'];

type Props = {
  lang: 'en' | 'ar';
  initialSubTab: string;
  onSubTabChange: (tab: string) => void;
  hideChrome?: boolean;
};

export default function AccountsCanvasApp({
  lang,
  initialSubTab,
  onSubTabChange: _onSubTabChange,
  hideChrome = true,
}: Props) {
  const valid = useMemo(() => new Set<string>(ACCOUNTS_SUBMENUS.map((s) => s.id)), []);
  const [activeSubTab, setActiveSubTab] = useState<string>(
    valid.has(initialSubTab) ? initialSubTab : 'account-categories',
  );

  useEffect(() => {
    if (valid.has(initialSubTab) && initialSubTab !== activeSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab, valid, activeSubTab]);

  const content = (() => {
    switch (activeSubTab) {
      case 'account-categories':
        return <AccountCategoriesTab lang={lang} />;
      case 'bank-accounts-category':
        return <BankAccountsCategoryTab lang={lang} />;
      case 'visa-machines-category':
        return <VisaMachinesApiTab lang={lang} />;
      case 'sales-payment-methods':
        return <EWalletsApiTab lang={lang} />;
      case 'expense-types-category':
        return <ExpenseTypesCategoryTab lang={lang} />;
      case 'expenses':
        return <AccountsExpensesTab lang={lang} />;
      case 'chart-of-accounts':
        return <ChartOfAccountsTab lang={lang} />;
      case 'journal-entries':
        return <JournalEntriesTab lang={lang} />;
      case 'general-ledger':
        return <GeneralLedgerTab lang={lang} />;
      case 'trial-balance':
        return <TrialBalanceTab lang={lang} />;
      case 'income-statement':
        return <IncomeStatementTab lang={lang} />;
      case 'cheque-disbursements':
        return (
          <div>
            <ChequeCreateApiPanel lang={lang} />
            <AccountChequesTab lang={lang} />
          </div>
        );
      case 'shift-management':
        return (
          <div>
            <ShiftManagementApiActions lang={lang} />
            <ShiftManagementTab lang={lang} />
          </div>
        );
      case 'account-reports':
        return <AccountReportsApiTab lang={lang} />;
      default:
        return (
          <div className="bg-white border border-slate-100 rounded-3xl p-12 shadow-xs flex flex-col items-center justify-center text-center min-h-[400px]">
            <div className="w-16 h-16 bg-orange-50 text-orange-500 rounded-2xl flex items-center justify-center mb-6">
              <Landmark size={32} />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">
              {lang === 'ar' ? 'الحسابات' : 'Accounts'}
            </h3>
          </div>
        );
    }
  })();

  if (hideChrome) {
    return (
      <div
        className="accounts-v13-root h-full min-h-0 overflow-y-auto bg-slate-50 transition-all duration-300"
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
      >
        <div className="p-3 sm:p-5 space-y-6 max-w-7xl w-full mx-auto">{content}</div>
      </div>
    );
  }

  return (
    <div className="accounts-v13-root h-full min-h-0 overflow-y-auto bg-slate-50" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <div className="p-3 sm:p-5 space-y-6 max-w-7xl w-full mx-auto">{content}</div>
    </div>
  );
}
