/**
 * Host shell for Studio-parity suppliers module (suppliers-v13).
 * When embed/hideChrome: content only (ERP icon rail stays outside).
 */
import React, { useEffect, useMemo, useState } from 'react';
import { Building2 } from 'lucide-react';
import { initialSuppliers, type SupplierItem } from './initialSuppliers';
import {
  loadSupplierCanvasData,
  peekSupplierCache,
  type CanvasSupplierGroup,
} from './supplierPersistence';
import { loadCanvasProducts, type CanvasProduct } from '@/lib/canvas/productPersistence';
import type { SupplierMetaType } from '@/lib/api/suppliers';
import { SupplierCategoriesTab } from './components/SupplierCategoriesTab';
import { SupplierDataTab } from './components/SupplierDataTab';
import { SaleDiscountNoteTab } from './components/SaleDiscountNoteTab';
import { SupplierDiscountNoteTab } from './components/SupplierDiscountNoteTab';
import { SupplierReportsTab } from './components/SupplierReportsTab';
import { SupplierPaymentsTab } from '@/vouchers-v13/components/SupplierPaymentsTab';
import { whenCanvasAuthReady } from '@/lib/canvas/waitAuth';

export const SUPPLIERS_SUBMENUS = [
  {
    id: 'supplier-categories',
    labelEn: 'Supplier Classifications',
    labelAr: 'تصنيفات الموردين',
  },
  { id: 'supplier-data', labelEn: 'Supplier Data', labelAr: 'بيانات الموردين' },
  {
    id: 'sale-discount-note',
    labelEn: 'Sale Discount Note',
    labelAr: 'اشعار خصم اوكازيون',
  },
  {
    id: 'supplier-discount-note',
    labelEn: 'Discount Note from Supplier',
    labelAr: 'اشعار خصم من مورد',
  },
  {
    id: 'supplier-payments',
    labelEn: 'Supplier Payment Permits',
    labelAr: 'اذون دفع موردين',
  },
  {
    id: 'supplier-reports',
    labelEn: 'Supplier Reports',
    labelAr: 'تقارير الموردين',
  },
] as const;

export type SuppliersSubTabId = (typeof SUPPLIERS_SUBMENUS)[number]['id'];

/** Bump to force a new canvas asset hash after Studio UI ports. */
export const SUPPLIERS_CANVAS_BUILD_ID = 'sup-reports-statement-ui-20261206c';

type Props = {
  lang: 'en' | 'ar';
  initialSubTab: string;
  onSubTabChange: (tab: string) => void;
  /** When true: no original App sidebar/header — ERP rail handles navigation. */
  hideChrome?: boolean;
};

export default function SuppliersCanvasApp({
  lang,
  initialSubTab,
  onSubTabChange: _onSubTabChange,
  hideChrome = true,
}: Props) {
  const valid = useMemo(
    () => new Set<string>(SUPPLIERS_SUBMENUS.map((s) => s.id)),
    [],
  );
  const [activeSubTab, setActiveSubTab] = useState<string>(
    valid.has(initialSubTab) ? initialSubTab : 'supplier-data',
  );
  const cachedBoot = useMemo(() => peekSupplierCache(), []);
  const [suppliers, setSuppliers] = useState<SupplierItem[]>(
    (cachedBoot?.suppliers as SupplierItem[] | undefined)?.length
      ? (cachedBoot!.suppliers as SupplierItem[])
      : initialSuppliers,
  );
  const [products, setProducts] = useState<CanvasProduct[]>([]);
  const [groups, setGroups] = useState<CanvasSupplierGroup[]>(cachedBoot?.groups || []);
  const [supplierTypes, setSupplierTypes] = useState<SupplierMetaType[]>(cachedBoot?.types || []);
  const [, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (valid.has(initialSubTab) && initialSubTab !== activeSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab, valid, activeSubTab]);

  useEffect(() => {
    let cancelled = false;
    let authTimer: ReturnType<typeof setTimeout> | null = null;
    let seq = 0;

    const hydrate = async () => {
      if (!localStorage.getItem('access_token')) return;
      const mySeq = ++seq;
      try {
        const [data, liveProducts] = await Promise.all([
          loadSupplierCanvasData(),
          loadCanvasProducts().catch(() => [] as CanvasProduct[]),
        ]);
        if (cancelled || mySeq !== seq) return;
        setSuppliers((prev) => {
          const next = data.suppliers as SupplierItem[];
          if (!next.length && prev.length) return prev;
          return next;
        });
        if (data.groups.length) setGroups(data.groups);
        if (data.types.length) setSupplierTypes(data.types);
        if (liveProducts.length) setProducts(liveProducts);
        setLoadError(null);
      } catch (err) {
        if (!cancelled) {
          console.error(err);
          setLoadError(lang === 'ar' ? 'تعذر تحميل الموردين من الخادم' : 'Failed to load suppliers');
        }
      }
    };

    const stopAuth = whenCanvasAuthReady('mahaly-suppliers-auth-ready', () => {
      if (authTimer) clearTimeout(authTimer);
      authTimer = setTimeout(() => {
        if (!cancelled) void hydrate();
      }, 250);
    });
    return () => {
      cancelled = true;
      if (authTimer) clearTimeout(authTimer);
      stopAuth();
    };
    // Hydrate once per canvas lifetime — language changes must not remount-fetch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const content = (() => {
    switch (activeSubTab) {
      case 'supplier-categories':
        return <SupplierCategoriesTab lang={lang} />;
      case 'supplier-data':
        return (
          <SupplierDataTab
            lang={lang}
            suppliers={suppliers}
            setSuppliers={setSuppliers}
            groups={groups}
            supplierTypes={supplierTypes}
          />
        );
      case 'sale-discount-note':
        return (
          <SaleDiscountNoteTab
            lang={lang}
            suppliers={suppliers}
            setSuppliers={setSuppliers}
            products={products}
            groups={groups}
          />
        );
      case 'supplier-discount-note':
        return (
          <SupplierDiscountNoteTab
            lang={lang}
            suppliers={suppliers}
            setSuppliers={setSuppliers}
            groups={groups}
          />
        );
      case 'supplier-payments':
        return <SupplierPaymentsTab lang={lang} />;
      case 'supplier-reports':
        return (
          <SupplierReportsTab lang={lang} suppliers={suppliers} products={products} />
        );
      default:
        return (
          <div className="bg-white border border-slate-100 rounded-3xl p-12 shadow-xs flex flex-col items-center justify-center text-center min-h-[400px]">
            <div className="w-16 h-16 bg-orange-50 text-orange-500 rounded-2xl flex items-center justify-center mb-6">
              <Building2 size={32} />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">
              {lang === 'ar' ? 'وحدة إدارة الموردين' : 'Supplier Management Module'}
            </h3>
          </div>
        );
    }
  })();

  if (hideChrome) {
    return (
      <div
        data-suppliers-host
        data-suppliers-build={SUPPLIERS_CANVAS_BUILD_ID}
        className="h-full min-h-0 overflow-y-auto bg-slate-50 transition-all duration-300"
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
      >
        <div className="p-3 sm:p-5 space-y-6 max-w-7xl w-full mx-auto">
          {content}
        </div>
      </div>
    );
  }

  return (
    <div
      data-suppliers-host
      data-suppliers-build={SUPPLIERS_CANVAS_BUILD_ID}
      className="h-full min-h-0 overflow-y-auto bg-slate-50"
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
    >
      <div className="p-3 sm:p-5 space-y-6 max-w-7xl w-full mx-auto">{content}</div>
    </div>
  );
}
