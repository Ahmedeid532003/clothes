/**
 * Host shell for customers-v13 canvas (iframe embed pattern — mirrors sales-v13 / suppliers-v13).
 * Kipu customers module design (owned — see docs/UI-DESIGN-OWNERSHIP.md).
 * List/create/update/delete wired to inventory customers API.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { Users } from 'lucide-react';
import { type CustomerItem } from './initialCustomers';
import {
  loadCustomerCanvasData,
  peekCustomerCache,
  type CanvasGroup,
} from './customerPersistence';
import type { CustomerTypeDto } from '@/lib/api/customers';
import { CustomerCategoriesTab } from './components/CustomerCategoriesTab';
import { CustomerDataTab } from './components/CustomerDataTab';
import { CustomerDataCorporateTab } from './components/CustomerDataCorporateTab';
import { CustomerInstallmentsTab } from '@/vouchers-v13/components/CustomerInstallmentsTab';
import { CustomerPaymentSystemsApiTab as CustomerPaymentSystemsTab } from './components/CustomerPaymentSystemsApiTab';
import { CustomerPaymentsTab } from '@/vouchers-v13/components/CustomerPaymentsTab';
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
  const cached = peekCustomerCache();
  const [individualCustomers, setIndividualCustomers] = useState<CustomerItem[]>(() =>
    (cached?.customers || []).filter(
      (c) => c.type === 'فرد' || c.type === 'Individual' || c.type === 'محل' || c.type === 'Shop',
    ),
  );
  const [corporateCustomers, setCorporateCustomers] = useState<CustomerItem[]>(() =>
    (cached?.customers || []).filter(
      (c) => c.type === 'منشأة' || c.type === 'Establishment' || c.type === 'منشاه',
    ),
  );
  const [customerGroups, setCustomerGroups] = useState<CanvasGroup[]>(() => cached?.groups || []);
  const [customerTypes, setCustomerTypes] = useState<CustomerTypeDto[]>(() => cached?.types || []);
  const [actionCustomer, setActionCustomer] = useState<any>(null);
  const [inventoryCustomer, setInventoryCustomer] = useState<any>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (valid.has(initialSubTab) && initialSubTab !== activeSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab, valid, activeSubTab]);

  useEffect(() => {
    let cancelled = false;
    const apply = (data: Awaited<ReturnType<typeof loadCustomerCanvasData>>) => {
      if (cancelled) return;
      setCustomerGroups(data.groups);
      setCustomerTypes(data.types);
      setIndividualCustomers(
        data.customers.filter(
          (c) => c.type === 'فرد' || c.type === 'Individual' || c.type === 'محل' || c.type === 'Shop',
        ),
      );
      setCorporateCustomers(
        data.customers.filter(
          (c) => c.type === 'منشأة' || c.type === 'Establishment' || c.type === 'منشاه',
        ),
      );
      setLoadError(null);
    };
    const run = async () => {
      try {
        apply(await loadCustomerCanvasData('all'));
      } catch (err) {
        if (!cancelled) {
          console.error(err);
          setLoadError(lang === 'ar' ? 'تعذر تحميل العملاء من الخادم' : 'Failed to load customers');
        }
      }
    };
    const onAuth = () => {
      void run();
    };
    window.addEventListener('mahaly-customers-auth-ready', onAuth);
    if (typeof localStorage !== 'undefined' && localStorage.getItem('access_token')) {
      void run();
    }
    return () => {
      cancelled = true;
      window.removeEventListener('mahaly-customers-auth-ready', onAuth);
    };
  }, [lang]);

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
        return (
          <CustomerCategoriesTab
            lang={lang}
            onChanged={() => {
              void loadCustomerCanvasData('all')
                .then((data) => {
                  setCustomerGroups(data.groups);
                  setCustomerTypes(data.types);
                  setIndividualCustomers(
                    data.customers.filter(
                      (c) =>
                        c.type === 'فرد' ||
                        c.type === 'Individual' ||
                        c.type === 'محل' ||
                        c.type === 'Shop',
                    ),
                  );
                  setCorporateCustomers(
                    data.customers.filter(
                      (c) =>
                        c.type === 'منشأة' ||
                        c.type === 'Establishment' ||
                        c.type === 'منشاه',
                    ),
                  );
                })
                .catch((err) => console.error(err));
            }}
          />
        );
      case 'customer-data':
        return (
          <CustomerDataTab
            lang={lang}
            customers={individualCustomers}
            setCustomers={setIndividualCustomers}
            groups={customerGroups}
            customerTypes={customerTypes}
            onRestructureInstallments={(row: any) => {
              setActionCustomer({
                id: row.apiId || row.id,
                code: row.code || row.id,
                name: row.name,
                nameAr: row.name,
                nameEn: row.name,
                balance: row.balance || 0,
                restructure: true,
              });
              goSubTab('customer-installments');
            }}
            onCustomerItems={(row: any) => {
              setInventoryCustomer(row);
              goSubTab('customer-inventory');
            }}
          />
        );
      case 'customer-data-corporate':
        return (
          <CustomerDataCorporateTab
            lang={lang}
            customers={corporateCustomers}
            setCustomers={setCorporateCustomers}
            groups={customerGroups}
            customerTypes={customerTypes}
            onAddPayment={(dt: any) => {
              setActionCustomer({
                id: dt.apiId || dt.id,
                code: dt.code || dt.id,
                name: dt.name,
                nameAr: dt.name,
                phone: dt.ownerPhone || dt.phone,
                balance: dt.balance || 0,
                type: dt.type,
              });
              goSubTab('customer-payments');
            }}
            onCustomerItems={(row: any) => {
              setInventoryCustomer(row);
              goSubTab('customer-inventory');
            }}
          />
        );
      case 'customer-payment-systems':
        return <CustomerPaymentSystemsTab key="customer-payment-systems-once" lang={lang} />;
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
          <CustomerInventoryTab
            lang={lang}
            customers={allCustomers.filter(
              (c) => c.type === 'منشأة' || c.type === 'Establishment' || c.type === 'منشاه' || c.type === 'محل' || c.type === 'Shop',
            )}
            products={[]}
            focusCustomer={inventoryCustomer}
          />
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

  const body = (
    <div className="p-3 sm:p-5 space-y-6 max-w-7xl w-full mx-auto">
      {loadError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {loadError}
        </div>
      )}
      {content}
    </div>
  );

  if (hideChrome) {
    return (
      <div
        className="h-full min-h-0 overflow-y-auto bg-slate-50 transition-all duration-300"
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
      >
        {body}
      </div>
    );
  }

  return (
    <div className="h-full min-h-0 overflow-y-auto bg-slate-50" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      {body}
    </div>
  );
}
