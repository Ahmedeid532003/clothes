/**
 * Host shell for vouchers-v13 canvas (iframe embed — mirrors sales-v13 / customers-v13).
 */
import React, { useEffect, useMemo, useState } from 'react';
import { Wallet } from 'lucide-react';
import { DisbursalsTab } from './components/DisbursalsTab';
import { SupplierPaymentsTab } from './components/SupplierPaymentsTab';
import { AccountChequesTab as ChequeDisbursementsTab } from '../accounts-v13/components/ChequeDisbursementsTab';
import { ExpensesTab } from './components/ExpensesTab';
import { OwnerWithdrawalsTab } from './components/OwnerWithdrawalsTab';
import { OwnerDepositsTab } from './components/OwnerDepositsTab';
import { BankDepositsTab } from './components/BankDepositsTab';
import { CustomerInstallmentsTab } from './components/CustomerInstallmentsTab';
import { CustomerPaymentsTab } from './components/CustomerPaymentsTab';
import { CustomerPaymentSystemsApiTab } from '../customers-v13/components/CustomerPaymentSystemsApiTab';

export const VOUCHERS_SUBMENUS = [
  {
    id: 'disbursals',
    labelEn: 'Salary Disbursals',
    labelAr: 'اذون صرف الرواتب',
  },
  {
    id: 'supplier-payments',
    labelEn: 'Supplier Payment Permits',
    labelAr: 'اذون دفع موردين',
  },
  {
    id: 'cheque-disbursements',
    labelEn: 'Cheque Disbursements',
    labelAr: 'صرف شيكات',
  },
  {
    id: 'expenses',
    labelEn: 'Expenses',
    labelAr: 'المصروفات',
  },
  {
    id: 'owner-withdrawals',
    labelEn: 'Owner Withdrawals',
    labelAr: 'مسحوبات مالك المنشأه',
  },
  {
    id: 'owner-deposits',
    labelEn: 'Owner Deposits',
    labelAr: 'ايداعات من مالك المنشأه',
  },
  {
    id: 'bank-deposits',
    labelEn: 'Bank Deposits',
    labelAr: 'ايداع بنكى',
  },
  {
    id: 'customer-payment-systems',
    labelEn: 'Customer Payment Systems - Individual',
    labelAr: 'انظمه سداد عملاء - فرد',
  },
  {
    id: 'customer-installments',
    labelEn: 'Installment Collection - Individual',
    labelAr: 'تحصيل اقساط عملاء - فرد',
  },
  {
    id: 'customer-payments',
    labelEn: 'Payment Collection - Establishment',
    labelAr: 'تحصيل دفعات عملاء- منشأه',
  },
] as const;

export type VouchersSubTabId = (typeof VOUCHERS_SUBMENUS)[number]['id'];

type Props = {
  lang: 'en' | 'ar';
  initialSubTab: string;
  onSubTabChange: (tab: string) => void;
  hideChrome?: boolean;
};

export default function VouchersCanvasApp({
  lang,
  initialSubTab,
  onSubTabChange: _onSubTabChange,
  hideChrome = true,
}: Props) {
  const valid = useMemo(() => new Set<string>(VOUCHERS_SUBMENUS.map((s) => s.id)), []);
  const [activeSubTab, setActiveSubTab] = useState<string>(
    valid.has(initialSubTab) ? initialSubTab : 'disbursals',
  );

  useEffect(() => {
    if (valid.has(initialSubTab) && initialSubTab !== activeSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab, valid, activeSubTab]);

  const content = (() => {
    switch (activeSubTab) {
      case 'disbursals':
        return <DisbursalsTab lang={lang} />;
      case 'supplier-payments':
        return <SupplierPaymentsTab lang={lang} />;
      case 'cheque-disbursements':
        return <ChequeDisbursementsTab lang={lang} />;
      case 'expenses':
        return <ExpensesTab lang={lang} />;
      case 'owner-withdrawals':
        return <OwnerWithdrawalsTab lang={lang} />;
      case 'owner-deposits':
        return <OwnerDepositsTab lang={lang} />;
      case 'bank-deposits':
        return <BankDepositsTab lang={lang} />;
      case 'customer-payment-systems':
        return <CustomerPaymentSystemsApiTab lang={lang} />;
      case 'customer-installments':
        return <CustomerInstallmentsTab lang={lang} />;
      case 'customer-payments':
        return <CustomerPaymentsTab lang={lang} />;
      default:
        return (
          <div className="bg-white border border-slate-100 rounded-3xl p-12 shadow-xs flex flex-col items-center justify-center text-center min-h-[400px]">
            <div className="w-16 h-16 bg-orange-50 text-orange-500 rounded-2xl flex items-center justify-center mb-6">
              <Wallet size={32} />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">
              {lang === 'ar' ? 'سندات دفع / قبض' : 'Payment / Receipt Vouchers'}
            </h3>
          </div>
        );
    }
  })();

  if (hideChrome) {
    return (
      <div
        className="h-full min-h-0 overflow-y-auto bg-slate-50 transition-all duration-300"
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
      >
        <div className="p-3 sm:p-5 space-y-6 max-w-7xl w-full mx-auto">{content}</div>
      </div>
    );
  }

  return (
    <div className="h-full min-h-0 overflow-y-auto bg-slate-50" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <div className="p-3 sm:p-5 space-y-6 max-w-7xl w-full mx-auto">{content}</div>
    </div>
  );
}
