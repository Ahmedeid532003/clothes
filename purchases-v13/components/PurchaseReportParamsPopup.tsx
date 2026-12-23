import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  ChevronDown,
  FileBarChart2,
  Package,
  Search,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '../lib/utils';
import type { PurchaseSystemMeta } from '../purchaseSystemMeta';
import {
  branchOptions,
  brandOptions,
  divisionOptions,
  groupOptions,
  seasonOptions,
} from '../purchaseSystemMeta';

export type ReportFilterOption = { id: string; label: string };

export type PurchaseReportUiParams = {
  fromDate: string;
  toDate: string;
  productId: string;
  productLabel: string;
  productQ: string;
  seasons: string[];
  brands: string[];
  sections: string[];
  branches: string[];
  groups: string[];
  supplierId: string;
};

type Props = {
  lang: 'ar' | 'en';
  reportTitle: string;
  onClose: () => void;
  onSubmit: (params: PurchaseReportUiParams) => void;
  products?: any[];
  suppliers?: Array<Record<string, any>>;
  systemMeta?: PurchaseSystemMeta;
};

function IdMultiSelect({
  label,
  options,
  selected,
  onChange,
  isAr,
}: {
  label: string;
  options: ReportFilterOption[];
  selected: string[];
  onChange: (next: string[]) => void;
  isAr: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, search]);

  const summary =
    selected.length === 0
      ? isAr
        ? 'الكل'
        : 'All'
      : selected.length <= 2
        ? selected
            .map((id) => options.find((o) => o.id === id)?.label || id)
            .join('، ')
        : isAr
          ? `محدد (${selected.length})`
          : `Selected (${selected.length})`;

  return (
    <div className="relative w-full space-y-1" ref={ref}>
      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block px-1">
        {label}
      </label>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full bg-slate-50 border border-gray-300 text-slate-700 text-xs rounded-[8px] p-2.5 flex justify-between items-center cursor-pointer hover:border-orange-300 transition h-[38px]"
      >
        <span className="truncate font-bold text-start">{summary}</span>
        <ChevronDown size={14} className={cn('text-slate-400 shrink-0 transition-transform', open && 'rotate-180')} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="absolute z-[120] mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden"
          >
            <div className="p-2 border-b border-gray-100">
              <div className="relative">
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={isAr ? 'بحث...' : 'Search...'}
                  className="w-full text-[12px] p-2 pl-8 rtl:pr-8 rtl:pl-2 bg-slate-50 border border-gray-200 rounded-md outline-none focus:border-orange-400 font-bold"
                />
                <Search size={14} className="absolute left-2.5 rtl:right-2.5 rtl:left-auto top-1/2 -translate-y-1/2 text-slate-400" />
              </div>
            </div>
            <div className="max-h-48 overflow-y-auto p-1">
              <button
                type="button"
                onClick={() => onChange(selected.length === options.length ? [] : options.map((o) => o.id))}
                className="w-full text-start px-3 py-2 text-[12px] rounded-md font-bold text-orange-600 hover:bg-orange-50"
              >
                {selected.length === options.length
                  ? isAr
                    ? 'إلغاء تحديد الكل'
                    : 'Clear all'
                  : isAr
                    ? 'تحديد الكل'
                    : 'Select all'}
              </button>
              {filtered.map((opt) => {
                const checked = selected.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onChange(checked ? selected.filter((x) => x !== opt.id) : [...selected, opt.id])
                    }
                    className={cn(
                      'w-full flex items-center justify-between px-3 py-2 text-[12px] rounded-md transition-colors',
                      checked ? 'bg-orange-50 text-orange-700 font-bold' : 'text-slate-700 hover:bg-slate-50',
                    )}
                  >
                    <span className="truncate">{opt.label}</span>
                    {checked && <Check size={14} className="text-orange-600 shrink-0" />}
                  </button>
                );
              })}
              {filtered.length === 0 && (
                <div className="px-3 py-4 text-center text-[11px] text-slate-400 font-bold">
                  {isAr ? 'لا توجد نتائج' : 'No results'}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function PurchaseReportParamsPopup({
  lang,
  reportTitle,
  onClose,
  onSubmit,
  products = [],
  suppliers = [],
  systemMeta,
}: Props) {
  const isAr = lang === 'ar';

  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [selectedSeason, setSelectedSeason] = useState<string[]>([]);
  const [selectedSection, setSelectedSection] = useState<string[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<string[]>([]);
  const [selectedBrand, setSelectedBrand] = useState<string[]>([]);
  const [selectedBranch, setSelectedBranch] = useState<string[]>([]);
  const [selectedSupplier, setSelectedSupplier] = useState<string[]>([]);

  const [productOpen, setProductOpen] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const productRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (productRef.current && !productRef.current.contains(e.target as Node)) setProductOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const seasonOpts: ReportFilterOption[] = useMemo(
    () => seasonOptions(systemMeta?.seasons || [], isAr).map((o) => ({ id: o.value, label: o.label })),
    [systemMeta?.seasons, isAr],
  );
  const sectionOpts: ReportFilterOption[] = useMemo(
    () =>
      (divisionOptions(systemMeta?.catalogs || ({ divisions: [] } as any), isAr) || []).map((o) => ({
        id: o.value,
        label: o.label,
      })),
    [systemMeta?.catalogs, isAr],
  );
  const groupOpts: ReportFilterOption[] = useMemo(
    () =>
      (groupOptions(systemMeta?.catalogs || ({ groups: [] } as any), isAr) || []).map((o) => ({
        id: o.value,
        label: o.label,
      })),
    [systemMeta?.catalogs, isAr],
  );
  const brandOpts: ReportFilterOption[] = useMemo(
    () =>
      (brandOptions(systemMeta?.catalogs || ({ brands: [] } as any), isAr) || []).map((o) => ({
        id: o.value,
        label: o.label,
      })),
    [systemMeta?.catalogs, isAr],
  );
  const branchOpts: ReportFilterOption[] = useMemo(
    () =>
      branchOptions(systemMeta?.branches || [], systemMeta?.warehouses || [], isAr).map((o) => ({
        id: o.value,
        label: o.label,
      })),
    [systemMeta?.branches, systemMeta?.warehouses, isAr],
  );
  const supplierOpts: ReportFilterOption[] = useMemo(() => {
    return (suppliers || [])
      .map((s) => {
        const id = String(s.id || s.supplier_id || '').trim();
        const label = String(
          isAr
            ? s.nameAr || s.name_ar || s.name || s.nameEn || s.name_en || id
            : s.nameEn || s.name_en || s.name || s.nameAr || s.name_ar || id,
        ).trim();
        if (!id || !label) return null;
        return { id, label };
      })
      .filter(Boolean) as ReportFilterOption[];
  }, [suppliers, isAr]);

  const filteredProducts = useMemo(() => {
    const list = Array.isArray(products) ? products : [];
    if (!productSearch) return list.slice(0, 50);
    const s = productSearch.toLowerCase();
    return list
      .filter(
        (p) =>
          String(p.name || p.nameAr || p.name_ar || '')
            .toLowerCase()
            .includes(s) ||
          String(p.nameEn || p.name_en || '')
            .toLowerCase()
            .includes(s) ||
          String(p.code || '')
            .toLowerCase()
            .includes(s) ||
          String(p.barcode || '')
            .toLowerCase()
            .includes(s),
      )
      .slice(0, 50);
  }, [products, productSearch]);

  const handleSubmit = () => {
    const productLabel = selectedProduct
      ? String(
          isAr
            ? selectedProduct.nameAr || selectedProduct.name_ar || selectedProduct.name || selectedProduct.code
            : selectedProduct.nameEn || selectedProduct.name_en || selectedProduct.name || selectedProduct.code,
        )
      : '';
    onSubmit({
      fromDate,
      toDate,
      productId: selectedProduct ? String(selectedProduct.id || '') : '',
      productLabel,
      productQ: productSearch.trim() && !selectedProduct ? productSearch.trim() : '',
      seasons: selectedSeason,
      brands: selectedBrand,
      sections: selectedSection,
      branches: selectedBranch,
      groups: selectedGroup,
      supplierId: selectedSupplier[0] || '',
    });
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm" dir={isAr ? 'rtl' : 'ltr'}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-white rounded-xl shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[95vh]"
      >
        <div className="px-5 py-4 bg-[#FF6900] text-white flex items-center justify-between border-b border-orange-600 rounded-t-[12px] h-[76px]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center shrink-0">
              <FileBarChart2 size={24} className="text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold">{reportTitle}</h2>
              <p className="text-sm font-medium text-white/90">
                {isAr ? 'ادخل معاملات التقرير' : 'Enter Report Parameters'}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 hover:bg-black/10 rounded-lg transition cursor-pointer">
            <X size={18} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block px-1">
                {isAr ? 'من تاريخ' : 'From Date'}
              </label>
              <div className="relative">
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="w-full bg-slate-50 border border-gray-300 rounded-lg py-2 px-3 text-xs outline-none focus:border-orange-400 font-bold"
                />
                <Calendar size={14} className="absolute top-1/2 -translate-y-1/2 left-3 rtl:left-auto rtl:right-3 text-slate-400 pointer-events-none" />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block px-1">
                {isAr ? 'إلى تاريخ' : 'To Date'}
              </label>
              <div className="relative">
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="w-full bg-slate-50 border border-gray-300 rounded-lg py-2 px-3 text-xs outline-none focus:border-orange-400 font-bold"
                />
                <Calendar size={14} className="absolute top-1/2 -translate-y-1/2 left-3 rtl:left-auto rtl:right-3 text-slate-400 pointer-events-none" />
              </div>
            </div>
          </div>

          <div className="space-y-1" ref={productRef}>
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block px-1">
              {isAr ? 'اختر صنف معين' : 'Select Specific Item'}
            </label>
            <div className="relative">
              <button
                type="button"
                onClick={() => setProductOpen(!productOpen)}
                className="w-full bg-slate-50 border border-gray-300 rounded-lg py-2 px-3 text-xs flex justify-between items-center cursor-pointer hover:border-orange-300 transition h-[38px]"
              >
                <div className="flex items-center gap-2 truncate">
                  <Package size={14} className="text-slate-400" />
                  <span className={cn('font-bold truncate', !selectedProduct ? 'text-slate-400' : 'text-slate-700')}>
                    {selectedProduct
                      ? isAr
                        ? selectedProduct.nameAr || selectedProduct.name_ar || selectedProduct.name
                        : selectedProduct.nameEn || selectedProduct.name_en || selectedProduct.name
                      : isAr
                        ? 'البحث بالاسم والموديل والباركود...'
                        : 'Search by name, model, barcode...'}
                  </span>
                </div>
                <ChevronDown size={14} className={cn('text-slate-400 transition-transform', productOpen && 'rotate-180')} />
              </button>

              <AnimatePresence>
                {productOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className="absolute z-[110] mt-1 w-full bg-white border border-gray-300 rounded-xl shadow-xl overflow-hidden flex flex-col"
                  >
                    <div className="p-2 bg-slate-50 border-b border-gray-200">
                      <div className="relative">
                        <input
                          type="text"
                          autoFocus
                          value={productSearch}
                          onChange={(e) => setProductSearch(e.target.value)}
                          placeholder={isAr ? 'ابحث بالاسم أو الكود أو الباركود...' : 'Search by name, code or barcode...'}
                          className="w-full bg-white border border-gray-300 rounded-lg py-1.5 px-8 text-xs outline-none focus:border-orange-400"
                        />
                        <Search size={14} className="absolute top-1/2 -translate-y-1/2 left-2.5 rtl:left-auto rtl:right-2.5 text-slate-400" />
                      </div>
                    </div>
                    <div className="max-h-[200px] overflow-y-auto">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedProduct(null);
                          setProductOpen(false);
                        }}
                        className="w-full p-2 text-start text-[12px] font-bold text-orange-600 hover:bg-orange-50 border-b border-gray-50"
                      >
                        {isAr ? 'كل الأصناف' : 'All items'}
                      </button>
                      {filteredProducts.length > 0 ? (
                        filteredProducts.map((p) => (
                          <button
                            key={p.id || p.code}
                            type="button"
                            onClick={() => {
                              setSelectedProduct(p);
                              setProductOpen(false);
                            }}
                            className="w-full p-2 text-start hover:bg-orange-50 cursor-pointer border-b border-gray-50 last:border-0 transition-colors"
                          >
                            <div className="text-[12px] font-bold text-slate-700">
                              {isAr ? p.nameAr || p.name_ar || p.name : p.nameEn || p.name_en || p.name}
                            </div>
                            <div className="flex items-center gap-2 text-[10px] text-slate-400 font-medium">
                              <span>{p.code}</span>
                              {p.barcode && <span>• {p.barcode}</span>}
                            </div>
                          </button>
                        ))
                      ) : (
                        <div className="p-4 text-center text-slate-400 text-xs">
                          {isAr ? 'لا توجد نتائج' : 'No results found'}
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <IdMultiSelect label={isAr ? 'اختر الموسم' : 'Select Season'} options={seasonOpts} selected={selectedSeason} onChange={setSelectedSeason} isAr={isAr} />
            <IdMultiSelect label={isAr ? 'اختر القسم' : 'Select Division'} options={sectionOpts} selected={selectedSection} onChange={setSelectedSection} isAr={isAr} />
            <IdMultiSelect label={isAr ? 'اختر مجموعة الصنف' : 'Select Group'} options={groupOpts} selected={selectedGroup} onChange={setSelectedGroup} isAr={isAr} />
            <IdMultiSelect label={isAr ? 'اختر البراند' : 'Select Brand'} options={brandOpts} selected={selectedBrand} onChange={setSelectedBrand} isAr={isAr} />
            <IdMultiSelect label={isAr ? 'اختر الفرع' : 'Select Branch'} options={branchOpts} selected={selectedBranch} onChange={setSelectedBranch} isAr={isAr} />
            <IdMultiSelect
              label={isAr ? 'اختر المورد' : 'Select Supplier'}
              options={supplierOpts}
              selected={selectedSupplier}
              onChange={(next) => setSelectedSupplier(next.slice(-1))}
              isAr={isAr}
            />
          </div>

          <p className="text-[11px] text-slate-400 font-medium text-center py-2">
            {isAr
              ? 'سيتم جلب جميع الأصناف التي تتطابق مع الفلاتر المحددة. إذا لم تقم بتحديد خيارات في فلتر معين، سيتم تجاهله.'
              : 'All items matching the selected filters will be fetched. If no options are selected in a filter, it will be ignored.'}
          </p>
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-gray-200 flex items-center justify-between" dir="ltr">
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 px-6 py-2 border border-red-100 text-red-500 bg-red-50/50 hover:bg-red-50 rounded-lg text-[12px] font-bold transition cursor-pointer shadow-sm"
          >
            {isAr ? <ArrowLeft size={14} className="opacity-70" /> : <ArrowRight size={14} className="opacity-70" />}
            <span>{isAr ? 'الغاء ورجوع' : 'Cancel & Return'}</span>
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="px-10 py-2 bg-[#FF6900] hover:bg-[#e05d00] text-white font-black rounded-[8px] text-[13px] shadow-md transition-all active:scale-95"
          >
            {isAr ? 'عرض' : 'Show'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
