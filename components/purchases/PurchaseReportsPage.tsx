import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Download,
  FileBarChart2,
  FileText,
  Loader2,
  Printer,
  RotateCcw,
  Search,
  ShoppingCart,
  TrendingUp,
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { ApiRequestError } from '@/lib/api/errors';
import { fetchBranches, type BranchDto } from '@/lib/api/branches';
import {
  brandsApi,
  fetchProducts,
  fetchSeasons,
  fetchSuppliers,
  productSectionsApi,
  type CatalogItem,
  type ProductDto,
  type SeasonDto,
} from '@/lib/api/inventory';
import {
  purchaseReportsApi,
  type PriceMovementItem,
  type PurchaseMovementRow,
  type PurchaseReportQuery,
  type TopPurchasedItem,
} from '@/lib/api/purchaseReports';
import { cn } from '@/lib/utils';

type ReportId =
  | 'price-movement'
  | 'purchase-movement'
  | 'purchase-returns-movement'
  | 'top-purchased-items';

type ReportParams = {
  fromDate: string;
  toDate: string;
  productId: string;
  productLabel: string;
  seasons: string[];
  brands: string[];
  sections: string[];
  branches: string[];
  supplierId: string;
  productQ: string;
};

const REPORTS: Array<{
  id: ReportId;
  icon: typeof TrendingUp;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
}> = [
  {
    id: 'price-movement',
    icon: TrendingUp,
    titleAr: 'تقرير حركه سعر الاصناف',
    titleEn: 'Item Price Movement Report',
    descAr: 'تقرير لمعرفه مدى التغير فى اسعار شراء الاصناف',
    descEn: 'Report to see changes in item purchase prices',
  },
  {
    id: 'purchase-movement',
    icon: ShoppingCart,
    titleAr: 'تقرير حركه المشتريات',
    titleEn: 'Purchase Movement Report',
    descAr: 'تقرير يعرض حركه المشتريات لفرع/ كل الفروع',
    descEn: 'Report showing purchase movement for a branch or all branches',
  },
  {
    id: 'purchase-returns-movement',
    icon: RotateCcw,
    titleAr: 'تقرير حركه مرتد مشتريات',
    titleEn: 'Purchase Returns Movement Report',
    descAr: 'تقرير يعرض حركه مرتد مشتريات فرع / مورد معين',
    descEn: 'Report showing purchase returns movement for a specific branch or supplier',
  },
  {
    id: 'top-purchased-items',
    icon: FileText,
    titleAr: 'تقرير الاصناف الاكثر شراء',
    titleEn: 'Top Purchased Items Report',
    descAr: 'تقرير يعرض الاصناف الأكثر شراءً وتحليلاً لمعدلات الشراء',
    descEn: 'Report showing the most purchased items and analysis of purchase rates',
  },
];

function emptyParams(): ReportParams {
  return {
    fromDate: '',
    toDate: '',
    productId: '',
    productLabel: '',
    seasons: [],
    brands: [],
    sections: [],
    branches: [],
    supplierId: '',
    productQ: '',
  };
}

function toApiQuery(p: ReportParams): PurchaseReportQuery {
  return {
    date_from: p.fromDate || undefined,
    date_to: p.toDate || undefined,
    product: p.productId || undefined,
    product_q: p.productQ || undefined,
    seasons: p.seasons.length ? p.seasons.join(',') : undefined,
    brands: p.brands.length ? p.brands.join(',') : undefined,
    sections: p.sections.length ? p.sections.join(',') : undefined,
    branches: p.branches.length ? p.branches.join(',') : undefined,
    supplier: p.supplierId || undefined,
  };
}

function downloadCsv(filename: string, headers: string[], rows: string[][]) {
  const esc = (v: string) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const body = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
  const blob = new Blob(['\ufeff' + body], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function MultiCheck({
  label,
  options,
  values,
  onChange,
  isAr,
}: {
  label: string;
  options: Array<{ id: string; label: string }>;
  values: string[];
  onChange: (next: string[]) => void;
  isAr: boolean;
}) {
  return (
    <div className="space-y-1">
      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block px-1">
        {label}
      </label>
      <div className="max-h-28 overflow-auto rounded-lg border border-gray-300 bg-slate-50 p-2 space-y-1">
        {options.length === 0 ? (
          <p className="text-[11px] text-slate-400 font-bold px-1">
            {isAr ? 'لا توجد خيارات' : 'No options'}
          </p>
        ) : (
          options.map((opt) => {
            const checked = values.includes(opt.id);
            return (
              <label
                key={opt.id}
                className="flex items-center gap-2 text-[11px] font-bold text-slate-700 cursor-pointer hover:bg-white rounded px-1 py-0.5"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() =>
                    onChange(checked ? values.filter((v) => v !== opt.id) : [...values, opt.id])
                  }
                  className="accent-orange-500"
                />
                <span className="truncate">{opt.label}</span>
              </label>
            );
          })
        )}
      </div>
    </div>
  );
}

function ParamsModal({
  isAr,
  title,
  params,
  setParams,
  products,
  seasons,
  brands,
  sections,
  branches,
  suppliers,
  onClose,
  onSubmit,
}: {
  isAr: boolean;
  title: string;
  params: ReportParams;
  setParams: React.Dispatch<React.SetStateAction<ReportParams>>;
  products: ProductDto[];
  seasons: SeasonDto[];
  brands: CatalogItem[];
  sections: CatalogItem[];
  branches: BranchDto[];
  suppliers: CatalogItem[];
  onClose: () => void;
  onSubmit: () => void;
}) {
  const [productSearch, setProductSearch] = useState('');
  const filteredProducts = useMemo(() => {
    const s = productSearch.trim().toLowerCase();
    const list = products.filter((p) => {
      if (!s) return true;
      return (
        p.name_ar?.toLowerCase().includes(s) ||
        p.name_en?.toLowerCase().includes(s) ||
        p.code?.toLowerCase().includes(s) ||
        p.barcode?.toLowerCase().includes(s)
      );
    });
    return list.slice(0, 80);
  }, [products, productSearch]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
      dir={isAr ? 'rtl' : 'ltr'}
    >
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[95vh]">
        <div className="px-5 py-4 bg-[#FF6900] text-white flex items-center justify-between border-b border-orange-600 h-[76px]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center shrink-0">
              <FileBarChart2 size={24} className="text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold">{title}</h2>
              <p className="text-sm font-medium text-white/90">
                {isAr ? 'ادخل معاملات التقرير' : 'Enter Report Parameters'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 hover:bg-black/10 rounded-lg transition cursor-pointer text-xl leading-none"
          >
            ×
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block px-1">
                {isAr ? 'من تاريخ' : 'From Date'}
              </label>
              <input
                type="date"
                value={params.fromDate}
                onChange={(e) => setParams((p) => ({ ...p, fromDate: e.target.value }))}
                className="w-full bg-slate-50 border border-gray-300 rounded-lg py-2 px-3 text-xs outline-none focus:border-orange-400 font-bold"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block px-1">
                {isAr ? 'إلى تاريخ' : 'To Date'}
              </label>
              <input
                type="date"
                value={params.toDate}
                onChange={(e) => setParams((p) => ({ ...p, toDate: e.target.value }))}
                className="w-full bg-slate-50 border border-gray-300 rounded-lg py-2 px-3 text-xs outline-none focus:border-orange-400 font-bold"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block px-1">
              {isAr ? 'بحث سريع عن صنف' : 'Quick product search'}
            </label>
            <input
              value={params.productQ}
              onChange={(e) => setParams((p) => ({ ...p, productQ: e.target.value }))}
              placeholder={isAr ? 'اسم / كود / باركود' : 'Name / code / barcode'}
              className="w-full bg-slate-50 border border-gray-300 rounded-lg py-2 px-3 text-xs outline-none focus:border-orange-400 font-bold"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block px-1">
              {isAr ? 'اختر صنف معين' : 'Select Specific Item'}
            </label>
            <input
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              placeholder={isAr ? 'ابحث...' : 'Search...'}
              className="w-full bg-slate-50 border border-gray-300 rounded-lg py-2 px-3 text-xs outline-none focus:border-orange-400 font-bold mb-2"
            />
            <select
              value={params.productId}
              onChange={(e) => {
                const id = e.target.value;
                const prod = products.find((p) => p.id === id);
                setParams((p) => ({
                  ...p,
                  productId: id,
                  productLabel: prod
                    ? `${prod.name_ar || prod.name_en} (${prod.code || prod.barcode || ''})`
                    : '',
                }));
              }}
              className="w-full bg-slate-50 border border-gray-300 rounded-lg py-2 px-3 text-xs outline-none focus:border-orange-400 font-bold"
            >
              <option value="">{isAr ? '— كل الأصناف —' : '— All items —'}</option>
              {filteredProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name_ar || p.name_en} — {p.code || p.barcode}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <MultiCheck
              isAr={isAr}
              label={isAr ? 'الموسم' : 'Season'}
              options={seasons.map((s) => ({ id: s.id, label: s.name_ar || s.name_en || s.code }))}
              values={params.seasons}
              onChange={(seasons) => setParams((p) => ({ ...p, seasons }))}
            />
            <MultiCheck
              isAr={isAr}
              label={isAr ? 'البراند' : 'Brand'}
              options={brands.map((b) => ({ id: b.id, label: b.name_ar || b.name_en || b.code }))}
              values={params.brands}
              onChange={(brands) => setParams((p) => ({ ...p, brands }))}
            />
            <MultiCheck
              isAr={isAr}
              label={isAr ? 'القسم' : 'Section'}
              options={sections.map((s) => ({ id: s.id, label: s.name_ar || s.name_en || s.code }))}
              values={params.sections}
              onChange={(sections) => setParams((p) => ({ ...p, sections }))}
            />
            <MultiCheck
              isAr={isAr}
              label={isAr ? 'الفرع' : 'Branch'}
              options={branches.map((b) => ({ id: b.id, label: b.name_ar || b.name_en || b.code }))}
              values={params.branches}
              onChange={(branches) => setParams((p) => ({ ...p, branches }))}
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block px-1">
              {isAr ? 'المورد' : 'Supplier'}
            </label>
            <select
              value={params.supplierId}
              onChange={(e) => setParams((p) => ({ ...p, supplierId: e.target.value }))}
              className="w-full bg-slate-50 border border-gray-300 rounded-lg py-2 px-3 text-xs outline-none focus:border-orange-400 font-bold"
            >
              <option value="">{isAr ? '— كل الموردين —' : '— All suppliers —'}</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name_ar || s.name_en || s.code}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="px-5 py-4 border-t border-gray-200 bg-slate-50 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-5 h-10 rounded-lg border border-gray-300 bg-white text-slate-600 text-xs font-black hover:bg-slate-100"
          >
            {isAr ? 'إلغاء' : 'Cancel'}
          </button>
          <button
            type="button"
            onClick={onSubmit}
            className="px-6 h-10 rounded-lg bg-[#FF6900] text-white text-xs font-black hover:bg-[#e05d00] shadow-sm"
          >
            {isAr ? 'عرض التقرير' : 'Show Report'}
          </button>
        </div>
      </div>
    </div>
  );
}

function PriceMovementView({
  isAr,
  items,
}: {
  isAr: boolean;
  items: PriceMovementItem[];
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const filtered = items.filter(
    (item) =>
      item.name_ar.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.name_en.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.barcode.includes(searchTerm) ||
      item.code.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  return (
    <div className="h-full flex flex-col space-y-4">
      <div className="bg-white px-4 rounded-xl border border-gray-200 shadow-sm h-[45px] -mx-[8px] flex items-center">
        <div className="relative w-full md:w-[392px]">
          <Search className="absolute left-3 rtl:right-3 rtl:left-auto top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder={isAr ? 'بحث بالباركود أو اسم الصنف...' : 'Search by barcode or name...'}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full h-[32px] bg-slate-50 border border-gray-300 focus:border-orange-500 rounded-lg pl-10 rtl:pl-4 rtl:pr-10 pr-4 text-sm outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState isAr={isAr} />
      ) : (
        <div className="flex flex-col gap-6 -mx-[8px] pb-10">
          {filtered.map((item) => (
            <div
              key={item.product_id}
              className="bg-white border border-orange-200 rounded-xl overflow-hidden shadow-sm"
            >
              <div className="bg-slate-50 border-b border-orange-200 p-3 sm:p-4 flex flex-row items-center justify-between gap-4 overflow-x-auto">
                <div className="flex flex-row items-center gap-3 shrink-0">
                  <div className="bg-white px-3 py-1.5 border border-gray-300 rounded-lg text-slate-700 text-xs font-bold shadow-sm whitespace-nowrap">
                    {isAr ? 'الباركود' : 'Barcode'}:{' '}
                    <span className="font-mono font-black ml-1 text-slate-500">{item.barcode || '—'}</span>
                  </div>
                  <div className="flex items-center gap-2 px-2">
                    <span className="font-black text-slate-600 text-[14px]">{item.model || item.code}</span>
                    <span className="text-gray-300">|</span>
                    <h3 className="text-[14px] sm:text-[15px] font-black text-[#0a1945] whitespace-nowrap">
                      {isAr ? item.name_ar : item.name_en || item.name_ar}
                    </h3>
                    {(isAr ? item.brand_ar : item.brand_en || item.brand_ar) && (
                      <>
                        <span className="text-gray-300">|</span>
                        <span className="font-black text-slate-600 text-[14px]">
                          {isAr ? item.brand_ar : item.brand_en || item.brand_ar}
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <div className="bg-white px-4 py-1.5 border border-orange-300 rounded-lg text-slate-700 text-xs font-bold shadow-sm shrink-0 whitespace-nowrap">
                  {isAr ? 'اجمالى التغير' : 'Total Change'}:{' '}
                  <span className="text-orange-600 ml-2 font-black text-[14px]">{item.total_change}</span>
                </div>
              </div>

              <div className="hidden lg:block overflow-x-auto">
                <table className="w-full text-left rtl:text-right border-collapse text-xs font-bold text-slate-700">
                  <thead className="sticky top-0 z-10 bg-orange-500 text-white">
                    <tr>
                      <th className="p-1.5 text-center whitespace-nowrap">{isAr ? 'التاريخ' : 'Date'}</th>
                      <th className="p-1.5 text-center whitespace-nowrap">{isAr ? 'رقم المستند' : 'Doc Number'}</th>
                      <th className="p-1.5 text-center whitespace-nowrap">{isAr ? 'الكميه' : 'Qty'}</th>
                      <th className="p-1.5 text-center whitespace-nowrap">{isAr ? 'سعر الشراء' : 'Purchase Price'}</th>
                      <th className="p-1.5 text-center whitespace-nowrap">{isAr ? 'الفرق ف السعر' : 'Price Diff'}</th>
                      <th className="p-1.5 text-center whitespace-nowrap">{isAr ? 'المستخدم' : 'User'}</th>
                      <th className="p-1.5 text-center whitespace-nowrap">{isAr ? 'الفرع' : 'Branch'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-300 text-[#040466]">
                    {item.details.map((d, idx) => (
                      <tr
                        key={`${d.doc_id}-${idx}`}
                        className={cn(
                          'transition-colors hover:bg-orange-50/70 border-b border-gray-200',
                          idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50',
                        )}
                      >
                        <td className="p-1.5 text-center whitespace-nowrap">{d.date_display}</td>
                        <td className="p-1.5 text-center whitespace-nowrap text-blue-600 font-black">{d.doc_number}</td>
                        <td className="p-1.5 text-center whitespace-nowrap">{d.quantity}</td>
                        <td className="p-1.5 text-center whitespace-nowrap">{d.purchase_price}</td>
                        <td className="p-1.5 text-center whitespace-nowrap text-orange-600 font-black">
                          {d.price_difference}
                        </td>
                        <td className="p-1.5 text-center whitespace-nowrap">{isAr ? d.user_ar : d.user_en}</td>
                        <td className="p-1.5 text-center whitespace-nowrap">{isAr ? d.branch_ar : d.branch_en}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="lg:hidden flex flex-col gap-3 p-3 bg-slate-50">
                {item.details.map((d, idx) => (
                  <div key={`${d.doc_id}-m-${idx}`} className="bg-white border border-gray-200 rounded-xl p-3 shadow-sm">
                    <div className="flex justify-between items-center pb-2 border-b border-gray-100">
                      <span className="text-blue-600 font-black text-[13px]">{d.doc_number}</span>
                      <span className="text-[11px] font-mono text-slate-500 bg-slate-100 px-2 py-1 rounded">
                        {d.date_display}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[11px] mt-2">
                      <div className="flex justify-between"><span className="text-slate-500">{isAr ? 'الكمية' : 'Qty'}</span><span className="font-bold">{d.quantity}</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">{isAr ? 'السعر' : 'Price'}</span><span className="font-bold">{d.purchase_price}</span></div>
                      <div className="col-span-2 flex justify-between bg-orange-50 px-2 py-1.5 rounded">
                        <span className="font-bold text-slate-600">{isAr ? 'فرق السعر' : 'Diff'}</span>
                        <span className="font-black text-orange-600">{d.price_difference}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function MovementTable({
  isAr,
  rows,
  totals,
}: {
  isAr: boolean;
  rows: PurchaseMovementRow[];
  totals?: { quantity: string; amount: string; lines: number };
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const filtered = rows.filter((r) => {
    const s = searchTerm.toLowerCase();
    if (!s) return true;
    return (
      r.name_ar.toLowerCase().includes(s) ||
      r.name_en.toLowerCase().includes(s) ||
      r.barcode.toLowerCase().includes(s) ||
      r.doc_number.toLowerCase().includes(s) ||
      r.supplier_ar.toLowerCase().includes(s)
    );
  });

  return (
    <div className="space-y-4">
      <div className="bg-white px-4 rounded-xl border border-gray-200 shadow-sm h-[45px] -mx-[8px] flex items-center justify-between gap-3">
        <div className="relative w-full md:w-[392px]">
          <Search className="absolute left-3 rtl:right-3 rtl:left-auto top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={isAr ? 'بحث...' : 'Search...'}
            className="w-full h-[32px] bg-slate-50 border border-gray-300 focus:border-orange-500 rounded-lg pl-10 rtl:pl-4 rtl:pr-10 pr-4 text-sm outline-none"
          />
        </div>
        {totals && (
          <div className="hidden sm:flex items-center gap-3 text-[11px] font-black text-slate-600 shrink-0">
            <span className="bg-orange-50 border border-orange-200 px-3 py-1 rounded-lg">
              {isAr ? 'البنود' : 'Lines'}: {totals.lines}
            </span>
            <span className="bg-orange-50 border border-orange-200 px-3 py-1 rounded-lg">
              {isAr ? 'الكمية' : 'Qty'}: {totals.quantity}
            </span>
            <span className="bg-orange-50 border border-orange-200 px-3 py-1 rounded-lg">
              {isAr ? 'الإجمالي' : 'Total'}: {totals.amount}
            </span>
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState isAr={isAr} />
      ) : (
        <div className="bg-white border border-orange-200 rounded-xl overflow-hidden shadow-sm -mx-[8px]">
          <div className="overflow-x-auto">
            <table className="w-full text-xs font-bold text-slate-700 min-w-[980px]">
              <thead className="bg-orange-500 text-white">
                <tr>
                  <th className="p-2 text-center whitespace-nowrap">{isAr ? 'التاريخ' : 'Date'}</th>
                  <th className="p-2 text-center whitespace-nowrap">{isAr ? 'المستند' : 'Doc'}</th>
                  <th className="p-2 text-center whitespace-nowrap">{isAr ? 'الصنف' : 'Item'}</th>
                  <th className="p-2 text-center whitespace-nowrap">{isAr ? 'المورد' : 'Supplier'}</th>
                  <th className="p-2 text-center whitespace-nowrap">{isAr ? 'الكمية' : 'Qty'}</th>
                  <th className="p-2 text-center whitespace-nowrap">{isAr ? 'سعر الوحدة' : 'Unit'}</th>
                  <th className="p-2 text-center whitespace-nowrap">{isAr ? 'الإجمالي' : 'Total'}</th>
                  <th className="p-2 text-center whitespace-nowrap">{isAr ? 'الفرع' : 'Branch'}</th>
                  <th className="p-2 text-center whitespace-nowrap">{isAr ? 'المستخدم' : 'User'}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r, idx) => (
                  <tr
                    key={r.line_id || `${r.doc_id}-${idx}`}
                    className={cn(
                      'border-b border-gray-200 hover:bg-orange-50/70',
                      idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50',
                    )}
                  >
                    <td className="p-2 text-center whitespace-nowrap">{r.date_display}</td>
                    <td className="p-2 text-center whitespace-nowrap text-blue-600 font-black">{r.doc_number}</td>
                    <td className="p-2 text-center">
                      <div className="font-black text-[#0a1945]">{isAr ? r.name_ar : r.name_en || r.name_ar}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{r.barcode || r.code}</div>
                    </td>
                    <td className="p-2 text-center whitespace-nowrap">{isAr ? r.supplier_ar : r.supplier_en || r.supplier_ar}</td>
                    <td className="p-2 text-center whitespace-nowrap">{r.quantity}</td>
                    <td className="p-2 text-center whitespace-nowrap">{r.unit_cost}</td>
                    <td className="p-2 text-center whitespace-nowrap text-orange-600 font-black">{r.line_total}</td>
                    <td className="p-2 text-center whitespace-nowrap">{isAr ? r.branch_ar : r.branch_en}</td>
                    <td className="p-2 text-center whitespace-nowrap">{isAr ? r.user_ar : r.user_en}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function TopItemsView({ isAr, items, totals }: { isAr: boolean; items: TopPurchasedItem[]; totals?: { quantity: string; amount: string } }) {
  const [searchTerm, setSearchTerm] = useState('');
  const filtered = items.filter((r) => {
    const s = searchTerm.toLowerCase();
    if (!s) return true;
    return (
      r.name_ar.toLowerCase().includes(s) ||
      r.name_en.toLowerCase().includes(s) ||
      r.barcode.toLowerCase().includes(s) ||
      r.code.toLowerCase().includes(s)
    );
  });

  return (
    <div className="space-y-4">
      <div className="bg-white px-4 rounded-xl border border-gray-200 shadow-sm h-[45px] -mx-[8px] flex items-center justify-between gap-3">
        <div className="relative w-full md:w-[392px]">
          <Search className="absolute left-3 rtl:right-3 rtl:left-auto top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={isAr ? 'بحث...' : 'Search...'}
            className="w-full h-[32px] bg-slate-50 border border-gray-300 focus:border-orange-500 rounded-lg pl-10 rtl:pl-4 rtl:pr-10 pr-4 text-sm outline-none"
          />
        </div>
        {totals && (
          <div className="hidden sm:flex gap-3 text-[11px] font-black text-slate-600">
            <span className="bg-orange-50 border border-orange-200 px-3 py-1 rounded-lg">
              {isAr ? 'الكمية' : 'Qty'}: {totals.quantity}
            </span>
            <span className="bg-orange-50 border border-orange-200 px-3 py-1 rounded-lg">
              {isAr ? 'القيمة' : 'Value'}: {totals.amount}
            </span>
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState isAr={isAr} />
      ) : (
        <div className="bg-white border border-orange-200 rounded-xl overflow-hidden shadow-sm -mx-[8px]">
          <div className="overflow-x-auto">
            <table className="w-full text-xs font-bold text-slate-700 min-w-[900px]">
              <thead className="bg-orange-500 text-white">
                <tr>
                  <th className="p-2 text-center">#</th>
                  <th className="p-2 text-center">{isAr ? 'الصنف' : 'Item'}</th>
                  <th className="p-2 text-center">{isAr ? 'البراند' : 'Brand'}</th>
                  <th className="p-2 text-center">{isAr ? 'الكمية' : 'Qty'}</th>
                  <th className="p-2 text-center">{isAr ? 'القيمة' : 'Amount'}</th>
                  <th className="p-2 text-center">{isAr ? 'متوسط التكلفة' : 'Avg Cost'}</th>
                  <th className="p-2 text-center">{isAr ? 'آخر سعر' : 'Last Price'}</th>
                  <th className="p-2 text-center">{isAr ? 'عدد الفواتير' : 'Invoices'}</th>
                  <th className="p-2 text-center">{isAr ? 'آخر شراء' : 'Last Buy'}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r, idx) => (
                  <tr
                    key={r.product_id}
                    className={cn(
                      'border-b border-gray-200 hover:bg-orange-50/70',
                      idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50',
                    )}
                  >
                    <td className="p-2 text-center text-orange-600 font-black">{r.rank}</td>
                    <td className="p-2 text-center">
                      <div className="font-black text-[#0a1945]">{isAr ? r.name_ar : r.name_en || r.name_ar}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{r.barcode || r.code}</div>
                    </td>
                    <td className="p-2 text-center whitespace-nowrap">{isAr ? r.brand_ar : r.brand_en || r.brand_ar || '—'}</td>
                    <td className="p-2 text-center font-black">{r.quantity}</td>
                    <td className="p-2 text-center text-orange-600 font-black">{r.amount}</td>
                    <td className="p-2 text-center">{r.avg_cost}</td>
                    <td className="p-2 text-center">{r.last_price}</td>
                    <td className="p-2 text-center">{r.invoice_count}</td>
                    <td className="p-2 text-center whitespace-nowrap">{r.last_date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function EmptyState({ isAr }: { isAr: boolean }) {
  return (
    <div className="bg-white border border-gray-300 rounded-3xl p-12 shadow-sm min-h-[280px] flex flex-col items-center justify-center text-center -mx-[8px]">
      <div className="p-6 bg-slate-50 rounded-full mb-4">
        <FileBarChart2 className="w-12 h-12 text-slate-300" />
      </div>
      <h3 className="text-base font-bold text-slate-800 mb-1">
        {isAr ? 'لا توجد نتائج' : 'No results'}
      </h3>
      <p className="text-slate-400 text-xs max-w-md">
        {isAr
          ? 'لا توجد حركات مطابقة للمعاملات المحددة. جرّب توسيع الفترة أو إزالة بعض الفلاتر.'
          : 'No movements match the selected parameters. Try widening the date range or clearing filters.'}
      </p>
    </div>
  );
}

export function PurchaseReportsPage() {
  const { locale } = useLanguage();
  const isAr = locale !== 'en';

  const [activeReport, setActiveReport] = useState<ReportId | null>(null);
  const [paramsOpen, setParamsOpen] = useState(false);
  const [showContent, setShowContent] = useState(false);
  const [params, setParams] = useState<ReportParams>(emptyParams);

  const [products, setProducts] = useState<ProductDto[]>([]);
  const [seasons, setSeasons] = useState<SeasonDto[]>([]);
  const [brands, setBrands] = useState<CatalogItem[]>([]);
  const [sections, setSections] = useState<CatalogItem[]>([]);
  const [branches, setBranches] = useState<BranchDto[]>([]);
  const [suppliers, setSuppliers] = useState<CatalogItem[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [priceItems, setPriceItems] = useState<PriceMovementItem[]>([]);
  const [movementRows, setMovementRows] = useState<PurchaseMovementRow[]>([]);
  const [movementTotals, setMovementTotals] = useState<{ quantity: string; amount: string; lines: number } | null>(null);
  const [topItems, setTopItems] = useState<TopPurchasedItem[]>([]);
  const [topTotals, setTopTotals] = useState<{ quantity: string; amount: string } | null>(null);

  useEffect(() => {
    Promise.all([
      fetchProducts().catch(() => [] as ProductDto[]),
      fetchSeasons().catch(() => [] as SeasonDto[]),
      brandsApi.list().catch(() => [] as CatalogItem[]),
      productSectionsApi.list().catch(() => [] as CatalogItem[]),
      fetchBranches().catch(() => [] as BranchDto[]),
      fetchSuppliers().catch(() => [] as CatalogItem[]),
    ]).then(([prod, sn, br, sec, branchList, sup]) => {
      setProducts(prod);
      setSeasons(sn);
      setBrands(br);
      setSections(sec);
      setBranches(branchList.filter((b) => b.is_active !== false));
      setSuppliers(sup);
    });
  }, []);

  const activeMeta = REPORTS.find((r) => r.id === activeReport) || null;

  const loadReport = useCallback(async (reportId: ReportId, p: ReportParams) => {
    setLoading(true);
    setError(null);
    const q = toApiQuery(p);
    try {
      if (reportId === 'price-movement') {
        const data = await purchaseReportsApi.priceMovement(q);
        setPriceItems(data.items);
        setMovementRows([]);
        setTopItems([]);
        setMovementTotals(null);
        setTopTotals(null);
      } else if (reportId === 'purchase-movement') {
        const data = await purchaseReportsApi.purchaseMovement(q);
        setMovementRows(data.rows);
        setMovementTotals(data.totals);
        setPriceItems([]);
        setTopItems([]);
        setTopTotals(null);
      } else if (reportId === 'purchase-returns-movement') {
        const data = await purchaseReportsApi.purchaseReturnsMovement(q);
        setMovementRows(data.rows);
        setMovementTotals(data.totals);
        setPriceItems([]);
        setTopItems([]);
        setTopTotals(null);
      } else {
        const data = await purchaseReportsApi.topPurchasedItems(q);
        setTopItems(data.items);
        setTopTotals(data.totals);
        setPriceItems([]);
        setMovementRows([]);
        setMovementTotals(null);
      }
      setShowContent(true);
    } catch (e) {
      setError(e instanceof ApiRequestError ? e.message : e instanceof Error ? e.message : 'Error');
      setShowContent(true);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleCardClick = (id: ReportId) => {
    setActiveReport(id);
    setParams(emptyParams());
    setParamsOpen(true);
    setShowContent(false);
    setError(null);
  };

  const handleExport = () => {
    if (!activeReport) return;
    if (activeReport === 'price-movement') {
      const rows: string[][] = [];
      priceItems.forEach((item) => {
        item.details.forEach((d) => {
          rows.push([
            item.barcode,
            isAr ? item.name_ar : item.name_en,
            d.date_display,
            d.doc_number,
            d.quantity,
            d.purchase_price,
            d.price_difference,
            isAr ? d.user_ar : d.user_en,
            isAr ? d.branch_ar : d.branch_en,
          ]);
        });
      });
      downloadCsv(
        'price-movement.csv',
        isAr
          ? ['باركود', 'الصنف', 'التاريخ', 'المستند', 'الكمية', 'السعر', 'الفرق', 'المستخدم', 'الفرع']
          : ['Barcode', 'Item', 'Date', 'Doc', 'Qty', 'Price', 'Diff', 'User', 'Branch'],
        rows,
      );
      return;
    }
    if (activeReport === 'top-purchased-items') {
      downloadCsv(
        'top-purchased-items.csv',
        isAr
          ? ['الترتيب', 'الصنف', 'الباركود', 'الكمية', 'القيمة', 'متوسط التكلفة', 'آخر سعر', 'فواتير']
          : ['Rank', 'Item', 'Barcode', 'Qty', 'Amount', 'Avg', 'Last', 'Invoices'],
        topItems.map((r) => [
          String(r.rank),
          isAr ? r.name_ar : r.name_en,
          r.barcode,
          r.quantity,
          r.amount,
          r.avg_cost,
          r.last_price,
          String(r.invoice_count),
        ]),
      );
      return;
    }
    downloadCsv(
      `${activeReport}.csv`,
      isAr
        ? ['التاريخ', 'المستند', 'الصنف', 'المورد', 'الكمية', 'السعر', 'الإجمالي', 'الفرع']
        : ['Date', 'Doc', 'Item', 'Supplier', 'Qty', 'Unit', 'Total', 'Branch'],
      movementRows.map((r) => [
        r.date_display,
        r.doc_number,
        isAr ? r.name_ar : r.name_en,
        isAr ? r.supplier_ar : r.supplier_en,
        r.quantity,
        r.unit_cost,
        r.line_total,
        isAr ? r.branch_ar : r.branch_en,
      ]),
    );
  };

  const handlePrint = () => window.print();

  return (
    <div className={cn('space-y-6 flex-1 p-2 sm:p-4', isAr ? 'rtl font-[Cairo]' : 'ltr')} dir={isAr ? 'rtl' : 'ltr'}>
      {paramsOpen && activeMeta && (
        <ParamsModal
          isAr={isAr}
          title={isAr ? activeMeta.titleAr : activeMeta.titleEn}
          params={params}
          setParams={setParams}
          products={products}
          seasons={seasons}
          brands={brands}
          sections={sections}
          branches={branches}
          suppliers={suppliers}
          onClose={() => {
            setParamsOpen(false);
            if (!showContent) setActiveReport(null);
          }}
          onSubmit={() => {
            setParamsOpen(false);
            if (activeReport) void loadReport(activeReport, params);
          }}
        />
      )}

      <div className="bg-white shadow-sm border border-gray-300 rounded-[12px] h-[76px] pt-[9px] pb-[9px] px-[10px] -mx-[8px]">
        <div className="flex items-center justify-between h-full gap-4">
          <div className="space-y-0.5 overflow-hidden text-left rtl:text-right">
            <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate">
              <FileBarChart2 className="w-5 h-5 text-orange-500 shrink-0" />
              <span className="truncate">
                {showContent && activeMeta
                  ? isAr
                    ? activeMeta.titleAr
                    : activeMeta.titleEn
                  : isAr
                    ? 'تقارير المشتريات'
                    : 'Purchase Reports'}
              </span>
            </h2>
            <p className="text-[10px] sm:text-xs text-slate-500 truncate">
              {showContent && activeMeta
                ? isAr
                  ? activeMeta.descAr
                  : activeMeta.descEn
                : isAr
                  ? 'التقارير والإحصائيات والتحليلات لعمليات المشتريات'
                  : 'Reports, statistics and analysis for purchase operations'}
            </p>
          </div>

          {activeReport && (
            <div className="flex flex-col items-stretch gap-1.5 shrink-0 min-w-[150px]">
              <button
                type="button"
                onClick={() => {
                  setActiveReport(null);
                  setShowContent(false);
                  setError(null);
                }}
                className="px-4 h-[32px] flex items-center justify-center gap-2 border border-red-200 text-red-500 bg-red-50/50 hover:bg-red-50 rounded-[8px] text-[12px] font-black transition"
              >
                <ArrowLeft size={14} strokeWidth={2.5} />
                <span>{isAr ? 'الغاء ورجوع' : 'Cancel & Return'}</span>
              </button>
              {showContent && (
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setParamsOpen(true)}
                    className="flex-1 px-2 h-[32px] bg-[#FF6900] text-white hover:bg-[#e05d00] rounded-[8px] text-[11px] font-black shadow-sm"
                  >
                    {isAr ? 'المعاملات' : 'Params'}
                  </button>
                  <button
                    type="button"
                    onClick={handleExport}
                    className="h-[32px] w-[32px] flex items-center justify-center border border-gray-300 rounded-[8px] bg-white hover:bg-slate-50"
                    title="Excel/CSV"
                  >
                    <Download size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={handlePrint}
                    className="h-[32px] w-[32px] flex items-center justify-center border border-gray-300 rounded-[8px] bg-white hover:bg-slate-50"
                    title="Print"
                  >
                    <Printer size={14} />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-bold px-4 py-3 -mx-[8px]">
          {error}
        </div>
      )}

      <div className="mt-4 flex-1">
        {!showContent ? (
          <div className="-mx-[8px]">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {REPORTS.map((report) => (
                <button
                  key={report.id}
                  type="button"
                  onClick={() => handleCardClick(report.id)}
                  className="bg-white border border-gray-300 hover:border-orange-300 rounded-[8px] p-5 text-left rtl:text-right flex items-start gap-4 transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md hover:-translate-y-0.5 group"
                >
                  <div className="p-3 bg-orange-50 text-orange-500 rounded-[8px] shrink-0 group-hover:bg-orange-500 group-hover:text-white transition-colors">
                    <report.icon size={24} />
                  </div>
                  <div className="space-y-1 flex-1 min-w-0">
                    <h4 className="text-sm font-black text-[#0a1945] truncate">
                      {isAr ? report.titleAr : report.titleEn}
                    </h4>
                    <p className="text-[11px] text-slate-500 leading-relaxed font-medium line-clamp-2">
                      {isAr ? report.descAr : report.descEn}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : loading ? (
          <div className="min-h-[280px] flex flex-col items-center justify-center gap-3 text-slate-500">
            <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
            <p className="text-xs font-bold">{isAr ? 'جاري تحميل التقرير...' : 'Loading report...'}</p>
          </div>
        ) : activeReport === 'price-movement' ? (
          <PriceMovementView isAr={isAr} items={priceItems} />
        ) : activeReport === 'top-purchased-items' ? (
          <TopItemsView isAr={isAr} items={topItems} totals={topTotals || undefined} />
        ) : (
          <MovementTable isAr={isAr} rows={movementRows} totals={movementTotals || undefined} />
        )}
      </div>
    </div>
  );
}
