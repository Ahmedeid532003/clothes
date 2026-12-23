export type ProductModuleSubTabId =
  | 'product-categories'
  | 'products-list'
  | 'composite-items'
  | 'bundled-items'
  | 'item-transfer'
  | 'item-issue'
  | 'item-addition'
  | 'item-destruction'
  | 'price-modification'
  | 'product-offers'
  | 'inventory-check'
  | 'barcode-printing'
  | 'product-reports-shortcut';

export const PRODUCT_MODULE_SUBMENUS: {
  id: ProductModuleSubTabId;
  labelEn: string;
  labelAr: string;
}[] = [
  { id: 'products-list', labelEn: 'Products Registry', labelAr: 'المنتجات' },
  { id: 'product-categories', labelEn: 'Product Classifications', labelAr: 'تصنيفات المنتجات' },
  { id: 'composite-items', labelEn: 'Composite Items', labelAr: 'أصناف مركبة' },
  { id: 'bundled-items', labelEn: 'Bundled Items', labelAr: 'صنف مجمع' },
  { id: 'item-transfer', labelEn: 'Item Transfer Orders', labelAr: 'اذون تحويل اصناف' },
  { id: 'item-issue', labelEn: 'Item Issue Vouchers', labelAr: 'اذون صرف' },
  { id: 'item-addition', labelEn: 'Item Addition Vouchers', labelAr: 'اذون اضافه' },
  { id: 'item-destruction', labelEn: 'Destruction Vouchers', labelAr: 'اذون اهلاك' },
  { id: 'price-modification', labelEn: 'Modify Selling Prices', labelAr: 'تعديل اسعار البيع' },
  { id: 'product-offers', labelEn: 'Product Offers', labelAr: 'عروض على المنتجات' },
  { id: 'inventory-check', labelEn: 'Inventory Check', labelAr: 'جرد اصناف' },
  { id: 'barcode-printing', labelEn: 'Print Barcode', labelAr: 'طباعه الباركود' },
  { id: 'product-reports-shortcut', labelEn: 'Product Reports', labelAr: 'تقارير المنتجات' },
];

/** Old ERP inventory tabs → Studio product canvas (no CoreUI blue pages). */
const LEGACY_PRODUCT_TAB_MAP: Record<string, ProductModuleSubTabId> = {
  products: 'products-list',
  'price-adjustments': 'product-offers',
  'composite-products': 'composite-items',
  'barcode-print': 'barcode-printing',
};

const PRODUCT_MODULE_ROUTE_IDS = new Set<string>([
  'product',
  'product-management',
  ...PRODUCT_MODULE_SUBMENUS.map((m) => m.id),
  ...Object.keys(LEGACY_PRODUCT_TAB_MAP),
]);

export function isProductModuleRoute(tab: string): boolean {
  return PRODUCT_MODULE_ROUTE_IDS.has(tab);
}

export function isProductModuleNavOnly(tab: string): boolean {
  return tab === 'product' || tab === 'product-management';
}

export function tabToProductModuleSubTab(tab: string): ProductModuleSubTabId {
  if (PRODUCT_MODULE_SUBMENUS.some((m) => m.id === tab)) {
    return tab as ProductModuleSubTabId;
  }
  return LEGACY_PRODUCT_TAB_MAP[tab] ?? 'products-list';
}
