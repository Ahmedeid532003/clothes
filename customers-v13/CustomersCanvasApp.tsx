/**
 * Host shell for customers-v13 canvas (iframe embed pattern — mirrors sales-v13 / suppliers-v13).
 * Submenus match ma7aly-erp.ai.studio customers module exactly.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { Users } from 'lucide-react';
import {
  CUSTOMER_GROUPS,
  initialCorporateCustomers,
  initialIndividualCustomers,
  type CustomerItem,
} from './initialCustomers';
import { CustomerCategoriesTab } from './components/CustomerCategoriesTab';
import { CustomerDataTab } from './components/CustomerDataTab';
import { CustomerDataCorporateTab } from './components/CustomerDataCorporateTab';
import { CustomerPaymentSystemsTab } from './components/CustomerPaymentSystemsTab';
import { CustomerInstallmentsTab } from './components/CustomerInstallmentsTab';
import { CustomerPaymentsTab } from './components/CustomerPaymentsTab';
import { CustomerInventoryTab } from './components/CustomerInventoryTab';
import { CustomerReportsTab } from './components/CustomerReportsTab';

export const CUSTOMERS_SUBMENUS = [
  {
    id: 'customer-categories',
    labelEn: 'Customer Classifications',
    labelAr: 'تصنيفات العملاء',
  },
  {
    id: 'section-individual',
    isSectionHeader: true,
    labelEn: 'Individual Customers',
    labelAr: 'عملاء افراد',
  },
  {
    id: 'customer-data',
    labelEn: 'Customer Data - Individual',
    labelAr: 'بيانات العملاء - فرد',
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
    id: 'section-corporate',
    isSectionHeader: true,
    labelEn: 'Establishment Customers',
    labelAr: 'عملاء منشأت',
  },
  {
    id: 'customer-data-corporate',
    labelEn: 'Customer Data - Establishment',
    labelAr: 'بيانات عملاء - منشأه',
  },
  {
    id: 'customer-payments',
    labelEn: 'Payment Collection - Establishment',
    labelAr: 'تحصيل دفعات عملاء - منشأه',
  },
  {
    id: 'customer-inventory',
    labelEn: 'Customer Products Inventory - Establishment',
    labelAr: 'جرد منتجات عملاء - منشأه',
  },
  {
    id: 'customer-reports',
    labelEn: 'Customer Reports',
    labelAr: 'تقارير العملاء',
  },
] as const;

export type CustomersSubTabId = (typeof CUSTOMERS_SUBMENUS)[number]['id'];

const ROUTABLE_TABS = CUSTOMERS_SUBMENUS.filter((s) => !(s as { isSectionHeader?: boolean }).isSectionHeader).map(
  (s) => s.id,
);

type Props = {
  lang: 'en' | 'ar';
  initialSubTab: string;
  onSubTabChange: (tab: string) => void;
  hideChrome?: boolean;
};

export default function CustomersCanvasApp({
  lang,
  initialSubTab,
  onSubTabChange,
  hideChrome = true,
}: Props) {
  const valid = useMemo(() => new Set<string>(ROUTABLE_TABS), []);
  const [activeSubTab, setActiveSubTab] = useState<string>(
    valid.has(initialSubTab) ? initialSubTab : 'customer-data',
  );
  const [individualCustomers, setIndividualCustomers] = useState<CustomerItem[]>([
    ...initialIndividualCustomers,
  ]);
  const [corporateCustomers, setCorporateCustomers] = useState<CustomerItem[]>([
    ...initialCorporateCustomers,
  ]);
  const [actionCustomer, setActionCustomer] = useState<any>(null);

  useEffect(() => {
    if (valid.has(initialSubTab) && initialSubTab !== activeSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab, valid, activeSubTab]);

  const goSubTab = (tab: string) => {
    setActiveSubTab(tab);
    onSubTabChange(tab);
  };

  const allCustomers = useMemo(
    () => [...individualCustomers, ...corporateCustomers],
    [individualCustomers, corporateCustomers],
  );

  const content = (() => {
    switch (activeSubTab) {
      case 'customer-categories':
        return <CustomerCategoriesTab lang={lang} />;
      case 'customer-data':
        return (
          <CustomerDataTab
            lang={lang}
            customers={individualCustomers}
            setCustomers={setIndividualCustomers}
            groups={CUSTOMER_GROUPS}
          />
        );
      case 'customer-data-corporate':
        return (
          <CustomerDataCorporateTab
            lang={lang}
            customers={corporateCustomers}
            setCustomers={setCorporateCustomers}
            groups={CUSTOMER_GROUPS}
            onAddPayment={(dt: any) => {
              setActionCustomer({
                id: dt.id,
                name: dt.name,
                phone: dt.ownerPhone || dt.phone,
                balance: dt.balance || 0,
                type: dt.type,
              });
              goSubTab('customer-payments');
            }}
          />
        );
      case 'customer-payment-systems':
        return <CustomerPaymentSystemsTab lang={lang} />;
      case 'customer-installments':
        return (
          <CustomerInstallmentsTab
            lang={lang}
            customers={individualCustomers}
            actionCustomer={actionCustomer}
            setActionCustomer={setActionCustomer}
          />
        );
      case 'customer-payments':
        return (
          <CustomerPaymentsTab
            lang={lang}
            customers={allCustomers}
            actionCustomer={actionCustomer}
            setActionCustomer={setActionCustomer}
          />
        );
      case 'customer-inventory':
        return (
          <CustomerInventoryTab lang={lang} customers={corporateCustomers} products={[]} />
        );
      case 'customer-reports':
        return <CustomerReportsTab lang={lang} customers={allCustomers} />;
      default:
        return (
          <div className="bg-white border border-slate-100 rounded-3xl p-12 shadow-xs flex flex-col items-center justify-center text-center min-h-[400px]">
            <div className="w-16 h-16 bg-orange-50 text-orange-500 rounded-2xl flex items-center justify-center mb-6">
              <Users size={32} />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">
              {lang === 'ar' ? 'وحدة إدارة العملاء' : 'Customer Management'}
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
