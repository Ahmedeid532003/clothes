/** Studio seed suppliers (yc from .tmp-aistudio.js) — exact parity. */
const NAMES = [
  'مؤسسة النساجون الراقية',
  'شركة الدلتا للأقمشة والمفروشات',
  'مصنع الأهرام للغزل والنسيج',
  'مكتب السلام للملابس الجاهزة',
  'مصنع تبارك فاشون للملابس',
  'مؤسسة الأمل للتوريدات التجارية',
  'شركة النور العالمية للمنسوجات',
  'مصنع الصفا كيدز للأطفال',
  'مكتب الرضا للتوكيلات التجارية',
  'مؤسسة التوفيق للملابس الرجالية',
  'مصنع الفجر تكستايل للقطنيات',
  'شركة الأندلس للأزياء العصرية',
  'مكتب الشروق للمستلزمات',
  'مصنع الوفاء كلاسيك',
  'مؤسسة الياسمين للتجارة والتوزيع',
  'شركة الحمد للمستوردات',
  'مصنع بركة تكس للملابس',
  'مكتب الإيمان للمصنوعات الجلدية',
  'شركة طيبة للأقمشة الفاخرة',
  'مؤسسة القدس للتوريدات العامة',
];

const DAYS = [
  'السبت',
  'الأحد',
  'الاثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
];

export type SupplierItem = {
  id: string;
  name: string;
  type: string;
  phone: string;
  whatsapp: string;
  inventoryDay: string;
  address: string;
  contactPerson: string;
  checkName: string;
  departments: string[];
  groupId: string;
  profitMargin?: number;
  balance: number;
  autoSendInventory: boolean;
  status: string;
  shortName?: string;
  printShortName?: boolean;
  notes?: string;
};

export const initialSuppliers: SupplierItem[] = Array.from({ length: 20 }, (_, a) => {
  const types = ['مكتب', 'مصنع', 'مكتب + مصنع'];
  const discountValues = ['5000', '25850', '15000', '12000'];
  const statuses = ['نشط', 'نشط', 'نشط', 'نشط', 'غير نشط', 'عليه مديونيه'];
  const status = statuses[a % statuses.length];
  const isActive = status === 'نشط';
  const inventoryDay = DAYS[a % DAYS.length];
  return {
    id: `supp-${a + 1}`,
    name: NAMES[a] || `المورد ${a + 1}`,
    type: types[a % types.length],
    phone: `01${Math.floor(1e8 + ((a * 47321) % 9e8))}`,
    whatsapp: `01${Math.floor(1e8 + ((a * 47321) % 9e8))}`,
    inventoryDay,
    address: `المنطقة الصناعية، بلوك ${a + 1}، القاهرة`,
    contactPerson: `أ / محمد السعيد (مندوب ${a + 1})`,
    checkName: discountValues[a % discountValues.length],
    departments: a % 3 === 0 ? ['حريمى', 'رجالى'] : ['اطفال'],
    groupId: ['grp-1', 'grp-2', 'grp-3', 'grp-4'][a % 4],
    profitMargin: [35, 40, 45, 50, 30][a % 5],
    balance: Math.floor(15e3 + ((a * 4200) % 85e3)),
    autoSendInventory: isActive,
    status,
  };
});
