import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search, 
  Filter, 
  Settings, 
  List, 
  Eye, 
  Edit2, 
  Trash2, 
  Grid, 
  X,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  AlertTriangle,
  MoreVertical,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { ProductTablePagination } from './ProductTablePagination';
import { ColumnCustomizerModal } from './productStudioShared';

interface ProductsListContainerProps {
  initialViewMode?: 'table' | 'kanban';
  defaultVisibleColumns?: Record<string, boolean>;
  customColumnLabels?: Record<string, { en: string; ar: string }>;
  lang: 'ar' | 'en';
  filteredProducts: any[];
  richProducts: any[];
  brands: any[];
  groups: any[];
  colors: any[];
  sizes: any[];
  divisions: any[];
  items: any[];
  setViewingProduct: (p: any) => void;
  openEditProductModal: (p: any) => void;
  handleDeleteProduct: (id: string) => void;
  triggerToast: (msg: string) => void;
  prodSearchQuery: string;
  setProdSearchQuery: (q: string) => void;
  isColumnFiltersOpen: boolean;
  setIsColumnFiltersOpen: (open: boolean) => void;
  extraToolbarAction?: React.ReactNode;
  advCode: string;
  setAdvCode: (v: string) => void;
  advBarcode: string;
  setAdvBarcode: (v: string) => void;
  advBrandId: string;
  setAdvBrandId: (v: string) => void;
  advGroupId: string;
  setAdvGroupId: (v: string) => void;
  advColorId: string;
  setAdvColorId: (v: string) => void;
  advSizeId: string;
  setAdvSizeId: (v: string) => void;
  advDivisionId: string;
  setAdvDivisionId: (v: string) => void;
  advItemId: string;
  setAdvItemId: (v: string) => void;
  advSupplierName: string;
  setAdvSupplierName: (v: string) => void;
}

export const ProductsListContainer: React.FC<ProductsListContainerProps> = ({
  lang,
  filteredProducts,
  richProducts,
  brands,
  groups,
  colors,
  sizes,
  divisions,
  items,
  setViewingProduct,
  openEditProductModal,
  handleDeleteProduct,
  triggerToast,
  prodSearchQuery,
  setProdSearchQuery,
  isColumnFiltersOpen,
  setIsColumnFiltersOpen,
  extraToolbarAction,
  advCode,
  setAdvCode,
  advBarcode,
  setAdvBarcode,
  advBrandId,
  setAdvBrandId,
  advGroupId,
  setAdvGroupId,
  advColorId,
  setAdvColorId,
  advSizeId,
  setAdvSizeId,
  advDivisionId,
  setAdvDivisionId,
  advItemId,
  setAdvItemId,
  advSupplierName,
  setAdvSupplierName,
  defaultVisibleColumns,
  customColumnLabels,
  initialViewMode = 'table'
}) => {
  // View states
  const [dirViewMode, setDirViewMode] = useState<'table' | 'kanban'>(initialViewMode);
  const [columnSettingsOpen, setColumnSettingsOpen] = useState(false);
  
  // Pagination states
  const [prodCurrentPage, setProdCurrentPage] = useState(1);
  const [prodPageSize, setProdPageSize] = useState(10);

  // Column visibility states
  const [visibleColumns, setVisibleColumns] = useState<Record<string, boolean>>(defaultVisibleColumns || {
    code: true,
    barcode: true,
    name: true,
    brand: true,
    group: true,
    allBranchesStock: true,
    color: true,
    size: true,
    division: true,
    item: true,
    costPrice: true,
    profitMargin: true,
    sellPrice: true,
    promoPrice: true,
    supplierName: true,
    reorderPoint: true
  });

  const columnLabels = customColumnLabels || {
    code: { en: 'Product Code', ar: 'كود الصنف' },
    barcode: { en: 'Barcode', ar: 'الباركود العالمى' },
    name: { en: 'Item Description', ar: 'اسم ووصف الصنف' },
    brand: { en: 'Brand Label', ar: 'البراند / العلامة' },
    group: { en: 'Group Collection', ar: 'مجموعة الصنف' },
    allBranchesStock: { en: 'Stock (All Branches)', ar: 'رصيد بكل الفروع' },
    color: { en: 'Color Hue', ar: 'اللون والدرجة' },
    size: { en: 'Size Class', ar: 'المقاس الحالى' },
    division: { en: 'Division Dept', ar: 'القسم الرئيسى' },
    item: { en: 'Apparel Category', ar: 'نوع البند' },
    costPrice: { en: 'Purchase Price', ar: 'سعر الشراء' },
    profitMargin: { en: 'Profit Margin %', ar: 'نسبة الأرباح %' },
    sellPrice: { en: 'Selling Price', ar: 'سعر البيع للجمهور' },
    promoPrice: { en: 'Seasonal Offer / Sale', ar: 'العرض الأوكازيون' },
    supplierName: { en: 'Supplier', ar: 'اسم الشركة الموردة' },
    reorderPoint: { en: 'Reorder Buffer Limit', ar: 'حد طلب الأمان' },
  };

  // Re-sync if defaultVisibleColumns changes
  useEffect(() => {
    if (defaultVisibleColumns) {
      setVisibleColumns(defaultVisibleColumns);
    }
  }, [JSON.stringify(defaultVisibleColumns)]);

  // Reset pagination when filters or searches change
  useEffect(() => {
    setProdCurrentPage(1);
  }, [prodSearchQuery, filteredProducts.length]);

  // Pagination calculation
  const totalProdPages = Math.ceil(filteredProducts.length / prodPageSize) || 1;
  const activeProdPage = Math.min(prodCurrentPage, totalProdPages);
  const prodStartIndex = (activeProdPage - 1) * prodPageSize;
  const paginatedProducts = useMemo(() => {
    return filteredProducts.slice(prodStartIndex, prodStartIndex + prodPageSize);
  }, [filteredProducts, prodStartIndex, prodPageSize]);

  return (
    <div className="bg-white rounded-[8px] shadow-sm border border-gray-300 overflow-hidden -mx-[8px] flex flex-col justify-between">
      {/* VIEW 1: DESKTOP CONTAINER (Visible on md and larger) */}
      <div className="hidden md:block relative">
        {/* Toolbar bar */}
        <div className="hidden sm:flex h-[50px] px-3 border-b border-gray-200 items-center justify-between gap-3 bg-white shrink-0">
          
          {/* Right Actions (Visually on the Right in RTL, so First in DOM) */}
          <div className="flex items-center gap-2">
            <div className="relative">
              <button onClick={() => setColumnSettingsOpen(true)} className="w-[32px] h-[32px] flex items-center justify-center text-orange-500 bg-white border border-gray-300 hover:border-orange-400 hover:bg-orange-50 rounded-[6px] shadow-none transition-all cursor-pointer active:scale-95 shrink-0" title={lang === 'ar' ? 'تخصيص الأعمدة' : 'Columns'}>
                <Settings size={15} className="!text-orange-500 shrink-0" stroke="currentColor" />
              </button>
              <ColumnCustomizerModal
                isOpen={columnSettingsOpen}
                onClose={() => setColumnSettingsOpen(false)}
                title={lang === 'ar' ? 'شاشة تخصيص الأعمدة' : 'Customize Columns'}
                subtitle={lang === 'ar' ? 'شاشة المنتجات' : 'Products Screen'}
                columns={[
                  { key: 'name', labelAr: 'اسم ووصف الصنف', labelEn: 'Item Description' },
                  { key: 'code', labelAr: 'كود الصنف', labelEn: 'Product Code' },
                  { key: 'barcode', labelAr: 'الباركود العالمى', labelEn: 'Barcode' },
                  { key: 'brand', labelAr: 'البراند / العلامة', labelEn: 'Brand' },
                  { key: 'group', labelAr: 'مجموعة الصنف', labelEn: 'Group' },
                  { key: 'allBranchesStock', labelAr: 'رصيد بكل الفروع', labelEn: 'Stock' },
                  { key: 'color', labelAr: 'اللون والدرجة', labelEn: 'Color' },
                  { key: 'size', labelAr: 'المقاس الحالى', labelEn: 'Size' },
                  { key: 'division', labelAr: 'القسم الرئيسى', labelEn: 'Division' },
                  { key: 'item', labelAr: 'نوع البند', labelEn: 'Item' },
                  { key: 'costPrice', labelAr: 'سعر الشراء', labelEn: 'Purchase' },
                  { key: 'profitMargin', labelAr: 'نسبة الأرباح %', labelEn: 'Margin' },
                  { key: 'sellPrice', labelAr: 'سعر البيع للجمهور', labelEn: 'Sell' },
                  { key: 'promoPrice', labelAr: 'العرض الأوكازيون', labelEn: 'Offer' },
                  { key: 'supplierName', labelAr: 'اسم الشركة الموردة', labelEn: 'Supplier' },
                  { key: 'reorderPoint', labelAr: 'حد طلب الأمان', labelEn: 'Reorder' },
                ]}
                customColumnLabels={columnLabels}
                visibleColumns={visibleColumns}
                onApply={(next) => {
                  setVisibleColumns(next);
                  triggerToast(lang === 'ar' ? 'تم تطبيق تفضيلات الأعمدة' : 'Columns view applied!');
                }}
                lang={lang}
              />
            </div>

            {extraToolbarAction && (
              <div className="flex items-center">
                {extraToolbarAction}
              </div>
            )}
            <button onClick={() => setDirViewMode(dirViewMode === 'table' ? 'kanban' : 'table')} className="h-[32px] px-3 flex items-center justify-center gap-1.5 bg-white border border-slate-200 rounded-[8px] hover:border-orange-400 hover:shadow-xs transition cursor-pointer select-none font-black text-[11px] text-slate-700" title={lang === 'ar' ? 'تبديل العرض' : 'Toggle View'}>
              {dirViewMode === 'table' ? (
                <>
                  <Grid size={14} className="!text-[#f06424] shrink-0" stroke="currentColor" />
                  <span className="text-slate-700">{lang === 'ar' ? 'بطاقات' : 'Cards'}</span>
                </>
              ) : (
                <>
                  <List size={14} className="!text-[#f06424] shrink-0" stroke="currentColor" />
                  <span className="text-slate-700">{lang === 'ar' ? 'جدول' : 'Table'}</span>
                </>
              )}
            </button>
          </div>

          {/* Search / Filter Left side (Visually on the Left in RTL, so Last in DOM) */}
          <div className="flex items-center gap-2.5 w-full sm:w-auto flex-1 max-w-md justify-end">
            <button onClick={() => setIsColumnFiltersOpen(!isColumnFiltersOpen)} className={cn("w-[32px] h-[32px] flex items-center justify-center rounded-[8px] border transition cursor-pointer select-none", isColumnFiltersOpen ? "bg-[#0a1945] text-white border-[#0a1945]" : "bg-white text-orange-500 border-slate-200 hover:border-orange-400")} title={lang === 'ar' ? 'بحث متقدم' : 'Advanced Search'}>
              <Filter size={15} />
            </button>
            <div className="relative flex-1 flex items-center max-w-[300px]">
              <Search size={14} className="absolute left-3 rtl:right-3 rtl:left-auto text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={prodSearchQuery}
                onChange={(e) => {
                  setProdSearchQuery(e.target.value);
                  setProdCurrentPage(1);
                }}
                placeholder={lang === 'ar' ? "البحث بالاسم، الكود، الباركود..." : "Search by name, SKU..."}
                className="w-full text-xs p-2 pl-8 pr-8 rtl:pr-8 rtl:pl-8 bg-white border border-slate-200 rounded-[8px] outline-none focus:border-orange-400 transition h-[32px]"
              />
              {prodSearchQuery && (
                <button onClick={() => { setProdSearchQuery(''); setProdCurrentPage(1); }} className="absolute right-3 rtl:left-3 rtl:right-auto top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-orange-500 rounded-lg hover:bg-slate-100 transition cursor-pointer">
                  <X size={13} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Dynamic Display (Table or Cards) */}
        {dirViewMode === 'table' ? (
          <div className="overflow-x-auto max-h-[520px] overflow-y-auto relative bg-white">
            <table className="w-full text-left rtl:text-right border-collapse text-xs font-bold text-slate-700">
              <thead className="sticky top-0 z-30 text-xs uppercase bg-[#FF6900] text-white select-none">
                <tr className="bg-[#FF6900] text-white font-extrabold">
                  <th className="w-[36px] min-w-[36px] max-w-[36px] px-1 py-2 text-center font-bold border-e border-orange-400/50" />
                  {visibleColumns.code && <th className="px-2 py-1.5 text-center border-e border-orange-400/50 whitespace-nowrap">{(customColumnLabels?.code?.[lang]) || (lang === 'ar' ? 'الكود' : 'SKU Code')}</th>}
                  {visibleColumns.barcode && <th className="px-2 py-1.5 text-center border-e border-orange-400/50">{(customColumnLabels?.barcode?.[lang]) || (lang === 'ar' ? 'الباركود' : 'Barcode')}</th>}
                  {visibleColumns.name && <th className="px-2 py-1.5 min-w-[185px] border-e border-orange-400/50">{(customColumnLabels?.name?.[lang]) || (lang === 'ar' ? 'اسم ووصف الصنف' : 'Item Description')}</th>}
                  {visibleColumns.brand && <th className="px-2 py-1.5 text-center border-e border-orange-400/50">{(customColumnLabels?.brand?.[lang]) || (lang === 'ar' ? 'البراند' : 'Brand')}</th>}
                  {visibleColumns.group && <th className="px-2 py-1.5 text-center border-e border-orange-400/50">{(customColumnLabels?.group?.[lang]) || (lang === 'ar' ? 'المجموعة' : 'Group')}</th>}
                  {visibleColumns.allBranchesStock && (
                    <th className="px-2 py-1.5 text-center border-e border-orange-400/50 min-w-[110px]">
                      {(customColumnLabels?.allBranchesStock?.[lang]) || (lang === 'ar' ? (
                        <div className="leading-tight text-center">
                          <span className="block whitespace-nowrap">رصيد بكل</span>
                          <span className="block whitespace-nowrap">الفروع</span>
                        </div>
                      ) : (
                        <div className="leading-tight text-center">
                          <span className="block whitespace-nowrap">Stock (All</span>
                          <span className="block whitespace-nowrap">Branches)</span>
                        </div>
                      ))}
                    </th>
                  )}
                  {visibleColumns.color && <th className="px-2 py-1.5 text-center border-e border-orange-400/50">{(customColumnLabels?.color?.[lang]) || (lang === 'ar' ? 'اللون' : 'Color')}</th>}
                  {visibleColumns.size && <th className="px-2 py-1.5 text-center border-e border-orange-400/50">{(customColumnLabels?.size?.[lang]) || (lang === 'ar' ? 'المقاس' : 'Size')}</th>}
                  {visibleColumns.division && <th className="px-2 py-1.5 text-center border-e border-orange-400/50">{(customColumnLabels?.division?.[lang]) || (lang === 'ar' ? 'القسم' : 'Division')}</th>}
                  {visibleColumns.item && <th className="px-2 py-1.5 text-center border-e border-orange-400/50">{(customColumnLabels?.item?.[lang]) || (lang === 'ar' ? 'البند' : 'Item')}</th>}
                  {visibleColumns.costPrice && <th className="px-2 py-1.5 text-center border-e border-orange-400/50">{(customColumnLabels?.costPrice?.[lang]) || (lang === 'ar' ? 'سعر الشراء' : 'Purchase Cost')}</th>}
                  {visibleColumns.profitMargin && <th className="px-2 py-1.5 text-center border-e border-orange-400/50">{(customColumnLabels?.profitMargin?.[lang]) || (lang === 'ar' ? 'نسبة الأرباح %' : 'Profit Margin')}</th>}
                  {visibleColumns.sellPrice && <th className="px-2 py-1.5 text-center border-e border-orange-400/50">{(customColumnLabels?.sellPrice?.[lang]) || (lang === 'ar' ? 'سعر البيع' : 'Sell Price')}</th>}
                  {visibleColumns.promoPrice && <th className="px-2 py-1.5 text-center border-e border-orange-400/50">{(customColumnLabels?.promoPrice?.[lang]) || (lang === 'ar' ? 'الأوكازيون' : 'Promo Sale')}</th>}
                  {visibleColumns.supplierName && <th className="px-2 py-1.5 border-e border-orange-400/50">{(customColumnLabels?.supplierName?.[lang]) || (lang === 'ar' ? 'المورد' : 'Supplier')}</th>}
                  {visibleColumns.reorderPoint && <th className="px-2 py-1.5 text-center border-e border-orange-400/50">{(customColumnLabels?.reorderPoint?.[lang]) || (lang === 'ar' ? 'حد الطلب' : 'Min Alert')}</th>}
                </tr>
                {isColumnFiltersOpen && (
                  <tr className="bg-slate-100 border-b border-gray-200 text-slate-700">
                    <td className="p-[1.5px] border-e border-gray-200 h-[34px]" />
                    {visibleColumns.code && (
                      <td className="py-2 px-3">
                        <div className="relative">
                          <input
                            type="text"
                            value={advCode}
                            onChange={(e) => setAdvCode(e.target.value)}
                            placeholder={lang === 'ar' ? 'بحث بالكود...' : 'Filter...'}
                            className="w-full text-[10px] p-1.5 px-2 bg-white border border-slate-200 rounded-lg outline-none focus:border-orange-400 font-sans text-center font-bold"
                          />
                          {advCode && (
                            <button onClick={() => setAdvCode('')} className="absolute right-1.5 rtl:left-1.5 rtl:right-auto top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-500">
                              <X size={10} />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                    {visibleColumns.barcode && (
                      <td className="py-2 px-3">
                        <div className="relative">
                          <input
                            type="text"
                            value={advBarcode}
                            onChange={(e) => setAdvBarcode(e.target.value)}
                            placeholder={lang === 'ar' ? 'بحث بالباركود...' : 'Filter...'}
                            className="w-full text-[10px] p-1.5 px-2 bg-white border border-slate-200 rounded-lg outline-none focus:border-orange-400 font-sans text-center font-bold"
                          />
                          {advBarcode && (
                            <button onClick={() => setAdvBarcode('')} className="absolute right-1.5 rtl:left-1.5 rtl:right-auto top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-500">
                              <X size={10} />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                    {visibleColumns.name && (
                      <td className="py-2 px-3 text-center">
                        <div className="text-[10px] text-slate-400 font-bold truncate">
                          {lang === 'ar' ? 'البحث بالاسم مفعل' : 'Search by name'}
                        </div>
                      </td>
                    )}
                    {visibleColumns.brand && (
                      <td className="py-2 px-3">
                        <select
                          value={advBrandId}
                          onChange={(e) => setAdvBrandId(e.target.value)}
                          className="w-full text-[10px] p-1 bg-white border border-slate-200 rounded-lg outline-none focus:border-orange-400 font-sans font-bold"
                        >
                          <option value="ALL">{lang === 'ar' ? 'الكل' : 'All'}</option>
                          {brands.map((b) => (
                            <option key={b.id} value={b.id}>{lang === 'ar' ? b.nameAr : b.nameEn}</option>
                          ))}
                        </select>
                      </td>
                    )}
                    {visibleColumns.group && (
                      <td className="py-2 px-3">
                        <select
                          value={advGroupId}
                          onChange={(e) => setAdvGroupId(e.target.value)}
                          className="w-full text-[10px] p-1 bg-white border border-slate-200 rounded-lg outline-none focus:border-orange-400 font-sans font-bold"
                        >
                          <option value="ALL">{lang === 'ar' ? 'الكل' : 'All'}</option>
                          {groups.map((g) => (
                            <option key={g.id} value={g.id}>{lang === 'ar' ? g.nameAr : g.nameEn}</option>
                          ))}
                        </select>
                      </td>
                    )}
                    {visibleColumns.allBranchesStock && (
                      <td className="p-[1.5px] border-e border-gray-200 h-[34px] min-w-[110px]" />
                    )}
                    {visibleColumns.color && (
                      <td className="py-2 px-3">
                        <select
                          value={advColorId}
                          onChange={(e) => setAdvColorId(e.target.value)}
                          className="w-full text-[10px] p-1 bg-white border border-slate-200 rounded-lg outline-none focus:border-orange-400 font-sans font-bold"
                        >
                          <option value="ALL">{lang === 'ar' ? 'الكل' : 'All'}</option>
                          {colors.map((c) => (
                            <option key={c.id} value={c.id}>{lang === 'ar' ? c.nameAr : c.nameEn}</option>
                          ))}
                        </select>
                      </td>
                    )}
                    {visibleColumns.size && (
                      <td className="py-2 px-3">
                        <select
                          value={advSizeId}
                          onChange={(e) => setAdvSizeId(e.target.value)}
                          className="w-full text-[10px] p-1 bg-white border border-slate-200 rounded-lg outline-none focus:border-orange-400 font-sans font-bold"
                        >
                          <option value="ALL">{lang === 'ar' ? 'الكل' : 'All'}</option>
                          {sizes.map((s) => (
                            <option key={s.id} value={s.id}>{lang === 'ar' ? s.nameAr : s.nameEn}</option>
                          ))}
                        </select>
                      </td>
                    )}
                    {visibleColumns.division && (
                      <td className="py-2 px-3">
                        <select
                          value={advDivisionId}
                          onChange={(e) => setAdvDivisionId(e.target.value)}
                          className="w-full text-[10px] p-1 bg-white border border-slate-200 rounded-lg outline-none focus:border-orange-400 font-sans font-bold"
                        >
                          <option value="ALL">{lang === 'ar' ? 'الكل' : 'All'}</option>
                          {divisions.map((d) => (
                            <option key={d.id} value={d.id}>{lang === 'ar' ? d.nameAr : d.nameEn}</option>
                          ))}
                        </select>
                      </td>
                    )}
                    {visibleColumns.item && (
                      <td className="py-2 px-3">
                        <select
                          value={advItemId}
                          onChange={(e) => setAdvItemId(e.target.value)}
                          className="w-full text-[10px] p-1 bg-white border border-slate-200 rounded-lg outline-none focus:border-orange-400 font-sans font-bold"
                        >
                          <option value="ALL">{lang === 'ar' ? 'الكل' : 'All'}</option>
                          {items.map((i) => (
                            <option key={i.id} value={i.id}>{lang === 'ar' ? i.nameAr : i.nameEn}</option>
                          ))}
                        </select>
                      </td>
                    )}
                    {visibleColumns.costPrice && <td className="py-2 px-3"></td>}
                    {visibleColumns.profitMargin && <td className="py-2 px-3"></td>}
                    {visibleColumns.sellPrice && <td className="py-2 px-3"></td>}
                    {visibleColumns.promoPrice && <td className="py-2 px-3"></td>}
                    {visibleColumns.supplierName && (
                      <td className="py-2 px-3">
                        <div className="relative">
                          <input
                            type="text"
                            value={advSupplierName}
                            onChange={(e) => setAdvSupplierName(e.target.value)}
                            placeholder={lang === 'ar' ? 'مورد...' : 'Supplier...'}
                            className="w-full text-[10px] p-1.5 px-2 bg-white border border-slate-200 rounded-lg outline-none focus:border-orange-400 font-sans font-bold text-center"
                          />
                          {advSupplierName && (
                            <button onClick={() => setAdvSupplierName('')} className="absolute right-1.5 rtl:left-1.5 rtl:right-auto top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-500">
                              <X size={10} />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                    {visibleColumns.reorderPoint && <td className="py-2 px-3"></td>}
                    <td className="py-2 px-3 text-center">
                      <button
                        onClick={() => {
                          setAdvCode('');
                          setAdvBarcode('');
                          setAdvBrandId('ALL');
                          setAdvGroupId('ALL');
                          setAdvColorId('ALL');
                          setAdvSizeId('ALL');
                          setAdvDivisionId('ALL');
                          setAdvItemId('ALL');
                          setAdvSupplierName('');
                        }}
                        title={lang === 'ar' ? 'تصفير الفلاتر' : 'Reset Filters'}
                        className="p-1 px-2 bg-white border border-red-200 hover:border-red-400 text-red-500 rounded-lg hover:bg-red-50 transition text-[10px] font-black cursor-pointer"
                      >
                        {lang === 'ar' ? 'إعادة ضبط' : 'Reset'}
                      </button>
                    </td>
                  </tr>
                )}
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedProducts.length === 0 ? (
                  <tr>
                    <td colSpan={16} className="p-10 text-center text-slate-400">
                      <AlertTriangle className="mx-auto w-10 h-10 text-amber-500 mb-2" />
                      <p className="font-extrabold">
                        {richProducts.length === 0
                          ? lang === 'ar'
                            ? 'لا توجد منتجات في قاعدة البيانات بعد — اضغط «إنشاء صنف جديد»'
                            : 'No products in the database yet — click “Create Product”'
                          : lang === 'ar'
                            ? 'لا يوجد أية أصناف مطابقة لمعايير البحث'
                            : 'No products matched filters.'}
                      </p>
                      {richProducts.length > 0 && (
                        <p className="text-[11px] font-bold text-slate-400 mt-1">
                          {lang === 'ar'
                            ? `الإجمالي في النظام: ${richProducts.length}`
                            : `Total in system: ${richProducts.length}`}
                        </p>
                      )}
                    </td>
                  </tr>
                ) : (
                  paginatedProducts.map((p) => {
                    const brand = brands.find(b => b.id === p.brandId);
                    const group = groups.find(g => g.id === p.groupId);
                    const color = colors.find(c => c.id === p.colorId);
                    const size = sizes.find(s => s.id === p.sizeId);
                    const division = divisions.find(d => d.id === p.divisionId);
                    const item = items.find(i => i.id === p.itemId);
                    const brandLabel = brand
                      ? (lang === 'ar' ? brand.nameAr : brand.nameEn)
                      : (p.brandName || '—');
                    const groupLabel = group
                      ? (lang === 'ar' ? group.nameAr : group.nameEn)
                      : (p.groupName || '—');
                    const colorLabel = color
                      ? (lang === 'ar' ? color.nameAr : color.nameEn)
                      : (p.colorName || '—');
                    const sizeLabel = size
                      ? (lang === 'ar' ? size.nameAr : size.nameEn)
                      : (p.sizeName || '—');
                    const divisionLabel = division
                      ? (lang === 'ar' ? division.nameAr : division.nameEn)
                      : (p.divisionName || '—');
                    const itemLabel = item
                      ? (lang === 'ar' ? item.nameAr : item.nameEn)
                      : (p.itemName || '—');
                    const pInitialQty = p.initialQty !== undefined ? p.initialQty : p.qty;
                    const pReorderSalePercent = p.reorderSalePercent !== undefined ? p.reorderSalePercent : 0;
                    const soldQty =
                      p.soldQty !== undefined && p.soldQty !== null
                        ? Number(p.soldQty) || 0
                        : Math.max(0, pInitialQty - p.qty);
                    const salesPercent =
                      p.salesPercent !== undefined && p.salesPercent !== null
                        ? Number(p.salesPercent) || 0
                        : pInitialQty > 0
                          ? (soldQty / pInitialQty) * 100
                          : 0;
                    const hasReachedSalePercent = pReorderSalePercent > 0 ? (salesPercent >= pReorderSalePercent) : false;
                    const isBelowReorder = (p.reorderPoint > 0 && p.qty <= p.reorderPoint) || hasReachedSalePercent;

                    return (
                      <tr key={p.id} className={cn("hover:bg-slate-50 transition-colors border-b border-gray-200", isBelowReorder && "bg-red-50/20 hover:bg-red-50/30")}>
                        <td className="p-1 text-center border-e border-gray-200 w-[40px]">
                          <div className="relative inline-block">
                            <details className="group">
                              <summary className="list-none cursor-pointer w-8 h-8 inline-flex items-center justify-center rounded-[6px] hover:bg-slate-100 text-slate-500 select-none">
                                <MoreVertical size={16} />
                              </summary>
                              <div className="absolute z-40 mt-1 w-32 bg-white border border-gray-300 rounded-[6px] shadow-xl overflow-hidden text-right rtl:right-0 ltr:left-0">
                                <button type="button" onClick={() => setViewingProduct(p)} className="w-full px-3 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5">
                                  <Eye size={12} /> {lang === 'ar' ? 'عرض' : 'View'}
                                </button>
                                <button type="button" onClick={() => openEditProductModal(p)} className="w-full px-3 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5">
                                  <Edit2 size={12} /> {lang === 'ar' ? 'تعديل' : 'Edit'}
                                </button>
                                <button type="button" onClick={() => handleDeleteProduct(p.id)} className="w-full px-3 py-2 text-[11px] font-bold text-rose-600 hover:bg-rose-50 flex items-center gap-1.5">
                                  <Trash2 size={12} /> {lang === 'ar' ? 'حذف' : 'Delete'}
                                </button>
                              </div>
                            </details>
                          </div>
                        </td>
                        {visibleColumns.code && (
                          <td className="p-3 text-center whitespace-nowrap">
                            <span className="font-mono bg-slate-100 text-[#0a1945] px-1.5 py-0.5 rounded border border-slate-200 font-bold text-[9px] whitespace-nowrap inline-block tracking-tight">
                              {p.code}
                            </span>
                          </td>
                        )}
                        {visibleColumns.barcode && (
                          <td className="p-3 text-center">
                            <span className="font-mono text-slate-500 tracking-wider text-[11px] block">
                              {p.barcode}
                            </span>
                          </td>
                        )}
                        {visibleColumns.name && (
                          <td className="p-3">
                            <div className="text-slate-800 font-extrabold text-[12.5px]">
                              {lang === 'ar' ? p.nameAr : p.nameEn}
                            </div>
                            {p.description ? (
                              <div className="text-[10px] text-slate-500 font-bold mt-0.5 line-clamp-1">{p.description}</div>
                            ) : null}
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className={cn(
                                "text-[10px] px-1.5 py-0.2 rounded font-bold",
                                p.qty > 15 ? "bg-emerald-50 text-emerald-600 border border-emerald-100" :
                                p.qty > 0 ? "bg-amber-50 text-amber-600 border border-amber-100" :
                                "bg-rose-50 text-rose-600 border border-rose-100"
                              )}>
                                {lang === 'ar' ? `مخزون: ${p.qty} قطعة` : `Qty: ${p.qty} pcs`}
                              </span>
                              {isBelowReorder && (
                                <span className="bg-rose-100 text-rose-700 text-[9px] px-1.5 py-0.2 rounded font-black border border-rose-200 animate-pulse">
                                  {lang === 'ar' ? 'تحت حد الطلب!' : 'Refill Alert'}
                                </span>
                              )}
                              {pInitialQty > 0 && soldQty > 0 && (
                                <span className="bg-orange-50 text-orange-600 text-[9.5px] px-1.5 py-0.2 rounded font-bold border border-orange-100">
                                  {lang === 'ar' ? `مبيعات: ${Math.round(salesPercent)}%` : `Sales: ${Math.round(salesPercent)}%`}
                                </span>
                              )}
                            </div>
                          </td>
                        )}
                        {visibleColumns.brand && (
                          <td className="p-3 text-center text-slate-600">
                            {brandLabel}
                          </td>
                        )}
                        {visibleColumns.group && (
                          <td className="p-3 text-center">
                            <span className="text-[11px] font-bold text-slate-700 whitespace-nowrap">
                              {groupLabel || '—'}
                            </span>
                          </td>
                        )}
                        {visibleColumns.allBranchesStock && (
                          <td className="p-2 text-center border-e border-gray-200 min-w-[110px]">
                            {(() => {
                              const current = Number(p.qty ?? p.allBranchesStock ?? 0) || 0;
                              const sold = Number(p.soldQty) || Math.max(0, (Number(p.initialQty) || 0) - current);
                              let inbound = Number(p.initialQty);
                              if (!Number.isFinite(inbound) || inbound <= 0) inbound = current + sold;
                              if (inbound < current) inbound = current;
                              const overLimit = isBelowReorder;
                              const branches = (Array.isArray(p.branchStocks) ? p.branchStocks : []).filter(
                                (b: any) => Number(b.qty) !== 0,
                              );
                              const branchTitle = branches
                                .map((b: any) => `${b.branchName}: ${Number(b.qty) || 0}`)
                                .join(' | ');
                              return (
                                <div className="flex flex-col items-center gap-1">
                                  <div
                                    className="inline-flex items-center justify-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-slate-50 border border-slate-200 font-mono select-none"
                                    title={lang === 'ar'
                                      ? `الرصيد الحالي: ${current} | إجمالي الوارد: ${inbound}${branchTitle ? ` | ${branchTitle}` : ''}`
                                      : `Current: ${current} | Inbound: ${inbound}${branchTitle ? ` | ${branchTitle}` : ''}`}
                                  >
                                    <span className={cn("font-black text-[12.5px] min-w-[20px] text-center", overLimit ? "text-red-600" : "text-emerald-700")} title={lang === 'ar' ? 'الرصيد الحالي' : 'Current Stock'}>{current}</span>
                                    <span className={cn("w-[2px] h-[14px] rounded-full inline-block shrink-0", overLimit ? "bg-red-500 shadow-xs" : "bg-emerald-500 shadow-xs")} />
                                    <span className="font-bold text-slate-700 text-[12px] min-w-[20px] text-center" title={lang === 'ar' ? 'إجمالي الوارد' : 'Total Inbound'}>{inbound}</span>
                                  </div>
                                  {branches.length > 0 && (
                                    <div className="flex flex-col gap-0.5 w-full">
                                      {branches.map((b: any) => (
                                        <span key={b.branchId || b.branchName} className="text-[9px] font-bold text-slate-500 whitespace-nowrap">
                                          {b.branchName}: {Number(b.qty) || 0}
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              );
                            })()}
                          </td>
                        )}
                        {visibleColumns.color && (
                          <td className="p-3 text-center">
                            {color ? (
                              <div className="flex items-center gap-1 justify-center">
                                <span className="w-2.5 h-2.5 rounded-full border border-slate-300" style={{ backgroundColor: color.hex }} />
                                <span className="text-[11px] text-slate-600">{colorLabel}</span>
                              </div>
                            ) : (
                              <span className="text-[11px] text-slate-600">{colorLabel}</span>
                            )}
                          </td>
                        )}
                        {visibleColumns.size && (
                          <td className="p-3 text-center text-slate-600">
                            {sizeLabel}
                          </td>
                        )}
                        {visibleColumns.division && (
                          <td className="p-3 text-center text-slate-500">
                            {divisionLabel}
                          </td>
                        )}
                        {visibleColumns.item && (
                          <td className="p-3 text-center text-slate-600 font-black">
                            {itemLabel}
                          </td>
                        )}
                        {visibleColumns.costPrice && (
                          <td className="p-3 text-center text-slate-700 font-mono text-[12px]">
                            ${(Number(p.costPrice) || 0).toFixed(2)}
                          </td>
                        )}
                        {visibleColumns.profitMargin && (
                          <td className="p-3 text-center text-slate-500 font-mono">
                            <span className="text-emerald-600 font-black">%{p.profitMargin}</span>
                          </td>
                        )}
                        {visibleColumns.sellPrice && (
                          <td className="p-3 text-center text-slate-800 font-mono text-[12px] font-extrabold">
                            ${(Number(p.sellPrice) || 0).toFixed(2)}
                          </td>
                        )}
                        {visibleColumns.promoPrice && (
                          <td className="p-3 text-center">
                            {p.promoPrice !== null ? (
                              <div>
                                <span className="text-red-650 font-mono text-[12px] font-black block">${(Number(p.promoPrice) || 0).toFixed(2)}</span>
                                <span className="text-[9px] text-rose-500 font-extrabold bg-rose-50 px-1 py-0.1 border border-rose-100 rounded">
                                  {lang === 'ar' ? 'خصم مفعّل' : 'Sale'}
                                </span>
                              </div>
                            ) : (
                              <span className="text-slate-300">—</span>
                            )}
                          </td>
                        )}
                        {visibleColumns.supplierName && (
                          <td className="p-3 text-slate-600 font-extrabold max-w-[120px] truncate">
                            {p.supplierName}
                          </td>
                        )}
                        {visibleColumns.reorderPoint && (
                          <td className="p-3 text-center">
                            <span className="font-mono text-[11.5px] font-bold text-slate-500">
                              {p.reorderPoint} {lang === 'ar' ? 'قطعة' : 'pcs'}
                            </span>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        ) : (
          /* Cards Bento view */
          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {paginatedProducts.map((p) => {
              const brand = brands.find(b => b.id === p.brandId);
              const group = groups.find(g => g.id === p.groupId);
              const color = colors.find(c => c.id === p.colorId);
              const size = sizes.find(s => s.id === p.sizeId);
              const brandLabel = brand ? (lang === 'ar' ? brand.nameAr : brand.nameEn) : (p.brandName || '—');
              const groupLabel = group ? (lang === 'ar' ? group.nameAr : group.nameEn) : (p.groupName || '—');
              const colorLabel = color ? (lang === 'ar' ? color.nameAr : color.nameEn) : (p.colorName || '—');
              const sizeLabel = size ? (lang === 'ar' ? size.nameAr : size.nameEn) : (p.sizeName || '—');
              const pInitialQty = p.initialQty !== undefined ? p.initialQty : p.qty;
              const pReorderSalePercent = p.reorderSalePercent !== undefined ? p.reorderSalePercent : 0;
              const soldQty = Math.max(0, pInitialQty - p.qty);
              const salesPercent = pInitialQty > 0 ? (soldQty / pInitialQty) * 100 : 0;
              const hasReachedSalePercent = pReorderSalePercent > 0 ? (salesPercent >= pReorderSalePercent) : false;
              const isBelowReorder = (p.reorderPoint > 0 && p.qty <= p.reorderPoint) || hasReachedSalePercent;

              return (
                <div 
                  key={p.id} 
                  className={cn(
                    "bg-white border rounded-3xl p-5 shadow-xs flex flex-col justify-between hover:border-orange-300 transition-all text-right",
                    isBelowReorder ? "border-rose-250 bg-rose-50/5" : "border-slate-200"
                  )}
                >
                  <div className="flex justify-between items-center mb-3.5 rtl:flex-row-reverse">
                    <span className="font-mono text-[9px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded border border-slate-200 font-bold">
                      {p.code}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {isBelowReorder && (
                        <span className="bg-rose-100 text-rose-700 text-[9px] px-1.5 py-0.5 rounded font-black border border-rose-200 animate-pulse shrink-0">
                          {lang === 'ar' ? 'حد الطلب!' : 'Refill Alert'}
                        </span>
                      )}
                      {pInitialQty > 0 && soldQty > 0 && (
                        <span className="bg-orange-50 text-orange-600 text-[9px] px-1.5 py-0.5 rounded font-bold border border-orange-100 shrink-0">
                          {lang === 'ar' ? `مبيعات: ${Math.round(salesPercent)}%` : `Sales: ${Math.round(salesPercent)}%`}
                        </span>
                      )}
                      <span className={cn(
                        "text-[9.5px] font-black px-2 py-0.5 rounded-full shrink-0",
                        p.qty > 15 ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"
                      )}>
                        {lang === 'ar' ? `مخزون: ${p.qty} قطعة` : `In Stock: ${p.qty}`}
                      </span>
                    </div>
                  </div>

                  <h4 className="text-[13px] font-black text-slate-800 leading-snug">{lang === 'ar' ? p.nameAr : p.nameEn}</h4>

                  <div className="flex gap-2 justify-between items-center py-2 border-y border-slate-100 my-3 text-[10px] text-slate-500 font-bold rtl:flex-row-reverse">
                    <div>{lang === 'ar' ? 'العلامة: ' : 'Brand: '}{brandLabel}</div>
                    <div>{lang === 'ar' ? 'المقاس: ' : 'Size: '}{sizeLabel}</div>
                  </div>

                  <div className="grid grid-cols-3 gap-1 bg-slate-50 p-2 rounded-xl text-center text-[10px] font-bold border border-slate-100 mb-3.5">
                    <div>
                      <span className="text-slate-400 block text-[8px]">{lang === 'ar' ? 'شراء' : 'Cost'}</span>
                      <span className="font-mono text-slate-700">{(Number(p.costPrice) || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })} {lang === 'ar' ? 'ج.م' : 'EGP'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[8px]">{lang === 'ar' ? 'الربح' : 'Margin'}</span>
                      <span className="font-mono text-orange-500">%{p.profitMargin}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[8px]">{lang === 'ar' ? 'بيع' : 'Sell'}</span>
                      <span className="font-mono text-[#0a1945] font-extrabold">{(Number(p.sellPrice) || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })} {lang === 'ar' ? 'ج.م' : 'EGP'}</span>
                    </div>
                  </div>

                  <div className="flex justify-between items-center pt-2 border-t border-slate-100 rtl:flex-row-reverse">
                    <span className="text-[10px] text-slate-400">{p.supplierName}</span>
                    <div className="flex gap-1">
                      <button onClick={() => setViewingProduct(p)} className="p-1.5 bg-[#0a1945] text-white rounded-lg transition"><Eye size={12} /></button>
                      <button onClick={() => openEditProductModal(p)} className="p-1.5 bg-blue-50 text-blue-600 rounded-lg transition"><Edit2 size={12} /></button>
                      <button onClick={() => handleDeleteProduct(p.id)} className="p-1.5 bg-rose-50 text-rose-600 rounded-lg transition"><Trash2 size={12} /></button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <ProductTablePagination
          lang={lang}
          page={activeProdPage}
          pageCount={totalProdPages}
          pageSize={prodPageSize}
          shown={paginatedProducts.length}
          total={filteredProducts.length}
          onPageChange={setProdCurrentPage}
          onPageSizeChange={(size) => {
            setProdPageSize(size);
            setProdCurrentPage(1);
          }}
          className="mt-0 border-t-0 rounded-t-none"
        />
      </div>

      {/* VIEW 2: MOBILE CONTAINER (Visible on screens smaller than md) */}
      <div className="block md:hidden space-y-4">
        {paginatedProducts.length === 0 ? (
          <div className="p-8 text-center bg-white border border-slate-200 rounded-3xl text-slate-400">
            <AlertTriangle className="mx-auto w-10 h-10 text-amber-500 mb-2" />
            <p className="font-extrabold">
              {richProducts.length === 0
                ? lang === 'ar'
                  ? 'لا توجد منتجات في قاعدة البيانات بعد'
                  : 'No products in the database yet'
                : lang === 'ar'
                  ? 'لا يوجد أصناف مطابقة'
                  : 'No products matched.'}
            </p>
          </div>
        ) : (
          paginatedProducts.map((p) => {
            const brand = brands.find(b => b.id === p.brandId);
            const group = groups.find(g => g.id === p.groupId);
            const color = colors.find(c => c.id === p.colorId);
            const size = sizes.find(s => s.id === p.sizeId);
            const division = divisions.find(d => d.id === p.divisionId);
            const item = items.find(i => i.id === p.itemId);
            const brandLabel = brand ? (lang === 'ar' ? brand.nameAr : brand.nameEn) : (p.brandName || '—');
            const groupLabel = group ? (lang === 'ar' ? group.nameAr : group.nameEn) : (p.groupName || '—');
            const colorLabel = color ? (lang === 'ar' ? color.nameAr : color.nameEn) : (p.colorName || '—');
            const sizeLabel = size ? (lang === 'ar' ? size.nameAr : size.nameEn) : (p.sizeName || '—');
            const divisionLabel = division ? (lang === 'ar' ? division.nameAr : division.nameEn) : (p.divisionName || '—');
            const itemLabel = item ? (lang === 'ar' ? item.nameAr : item.nameEn) : '—';
            const pInitialQty = p.initialQty !== undefined ? p.initialQty : p.qty;
            const pReorderSalePercent = p.reorderSalePercent !== undefined ? p.reorderSalePercent : 0;
            const soldQty = Math.max(0, pInitialQty - p.qty);
            const salesPercent = pInitialQty > 0 ? (soldQty / pInitialQty) * 100 : 0;
            const hasReachedSalePercent = pReorderSalePercent > 0 ? (salesPercent >= pReorderSalePercent) : false;
            const isBelowReorder = (p.reorderPoint > 0 && p.qty <= p.reorderPoint) || hasReachedSalePercent;

            return (
              <div 
                key={p.id} 
                className={cn(
                  "bg-white border rounded-3xl p-5 shadow-xs flex flex-col justify-between hover:border-orange-300 transition-all text-right relative overflow-hidden",
                  isBelowReorder ? "border-rose-250 bg-rose-50/5" : "border-slate-200"
                )}
              >
                <div className="flex justify-between items-center mb-3 rtl:flex-row-reverse">
                  <span className="font-mono text-[9px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded border border-slate-200 font-bold">
                    {p.code}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {isBelowReorder && (
                      <span className="bg-rose-100 text-rose-700 text-[9px] px-1.5 py-0.5 rounded font-black border border-rose-200 animate-pulse">
                        {lang === 'ar' ? 'حد الطلب!' : 'Refill Alert'}
                      </span>
                    )}
                    {pInitialQty > 0 && soldQty > 0 && (
                      <span className="bg-orange-50 text-orange-600 text-[9px] px-1.5 py-0.5 rounded font-bold border border-orange-100">
                        {lang === 'ar' ? `مبيعات: ${Math.round(salesPercent)}%` : `Sales: ${Math.round(salesPercent)}%`}
                      </span>
                    )}
                    <span className={cn(
                      "text-[9.5px] font-black px-2 py-0.5 rounded-full",
                      p.qty > 15 ? "bg-emerald-50 text-emerald-600" :
                      p.qty > 0 ? "bg-amber-50 text-amber-600" :
                      "bg-rose-50 text-rose-600"
                    )}>
                      {lang === 'ar' ? `${p.qty} قطعة` : `${p.qty} in stock`}
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <h4 className="text-[13px] font-black text-slate-800 leading-snug">{lang === 'ar' ? p.nameAr : p.nameEn}</h4>
                  <div className="flex flex-wrap gap-1 mt-1 justify-end">
                    {brand && <span className="text-[9px] bg-slate-50 border border-slate-100 px-1.5 py-0.2 rounded text-slate-500 font-bold">{lang === 'ar' ? brand.nameAr : brand.nameEn}</span>}
                    {division && <span className="text-[9px] bg-blue-50 border border-blue-100 px-1.5 py-0.2 rounded text-blue-650 font-bold">{lang === 'ar' ? division.nameAr : division.nameEn}</span>}
                    {item && <span className="text-[9px] bg-orange-50 border border-orange-100 px-1.5 py-0.2 rounded text-orange-600 font-extrabold">{lang === 'ar' ? item.nameAr : item.nameEn}</span>}
                  </div>
                </div>

                <div className="flex justify-between items-center py-2 border-y border-slate-100 my-3 text-[10px] text-slate-500 font-bold rtl:flex-row-reverse">
                  <div className="flex items-center gap-1 rtl:flex-row-reverse">
                    <span>{lang === 'ar' ? 'اللون:' : 'Color:'}</span>
                    {color ? (
                      <div className="flex items-center gap-1 bg-slate-50 px-1.5 py-0.5 rounded-md">
                        <span className="w-2.5 h-2.5 rounded-full border border-slate-300" style={{ backgroundColor: color.hex }} />
                        <span className="text-[9px] text-slate-600">{lang === 'ar' ? color.nameAr : color.nameEn}</span>
                      </div>
                    ) : '—'}
                  </div>
                  <div className="flex items-center gap-1 rtl:flex-row-reverse">
                    <span>{lang === 'ar' ? 'المقاس:' : 'Size:'}</span>
                    <span className="bg-slate-50 px-1.5 py-0.5 rounded-md text-slate-600 text-[9px]">{sizeLabel}</span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1 bg-slate-50 p-2.5 rounded-xl text-center text-[10px] font-bold border border-slate-100 mb-3">
                  <div>
                    <span className="text-slate-400 block text-[8px]">{lang === 'ar' ? 'شراء' : 'Cost'}</span>
                    <span className="font-mono text-slate-700 text-[11px]">{(Number(p.costPrice) || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })} {lang === 'ar' ? 'ج.م' : 'EGP'}</span>
                  </div>
                  <div className="border-x border-slate-200">
                    <span className="text-slate-400 block text-[8px]">{lang === 'ar' ? 'الربح' : 'Margin'}</span>
                    <span className="font-mono text-orange-500 text-[11px]">%{p.profitMargin}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[8px]">{lang === 'ar' ? 'بيع' : 'Sell'}</span>
                    <span className="font-mono text-[#0a1945] text-[11px] font-black">{(Number(p.sellPrice) || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })} {lang === 'ar' ? 'ج.م' : 'EGP'}</span>
                  </div>
                </div>

                {p.promoPrice !== null && (
                  <div className="mb-3 bg-rose-50 border border-rose-100 p-2 rounded-xl flex items-center justify-between text-[11px] font-bold text-rose-600 rtl:flex-row-reverse">
                    <span>{lang === 'ar' ? 'أوكازيون العرض:' : 'Sale Promo:'}</span>
                    <span className="font-mono font-black text-red-650 text-[12px]">{(Number(p.promoPrice) || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })} {lang === 'ar' ? 'ج.م' : 'EGP'}</span>
                  </div>
                )}

                <div className="flex justify-between items-center pt-2 border-t border-slate-100 rtl:flex-row-reverse">
                  <div className="text-[10px] text-slate-400 text-right">
                    <span className="block">{lang === 'ar' ? 'المورد:' : 'Supplier:'}</span>
                    <span className="text-slate-600 font-extrabold truncate block max-w-[125px]">{p.supplierName}</span>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => setViewingProduct(p)} className="p-2 bg-[#0a1945] hover:bg-slate-900 text-white rounded-lg transition cursor-pointer"><Eye size={12} /></button>
                    <button onClick={() => openEditProductModal(p)} className="p-2 bg-blue-50 text-blue-650 rounded-lg transition cursor-pointer"><Edit2 size={12} /></button>
                    <button 
                      onClick={() => {
                        if (confirm(lang === 'ar' ? 'هل أنت متأكد من الحذف؟' : 'Are you sure you want to delete?')) {
                          handleDeleteProduct(p.id);
                        }
                      }} 
                      className="p-2 bg-rose-50 text-red-650 rounded-lg transition cursor-pointer"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}

        <ProductTablePagination
          lang={lang}
          page={activeProdPage}
          pageCount={totalProdPages}
          pageSize={prodPageSize}
          shown={paginatedProducts.length}
          total={filteredProducts.length}
          onPageChange={setProdCurrentPage}
          onPageSizeChange={(size) => {
            setProdPageSize(size);
            setProdCurrentPage(1);
          }}
          className="mt-4"
        />
      </div>
    </div>
  );
};
