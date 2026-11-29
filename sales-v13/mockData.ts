export type Seller = {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  branchAr: string;
  branchEn: string;
};

export type SalesProduct = {
  id: string;
  code: string;
  barcode: string;
  model: string;
  nameAr: string;
  nameEn: string;
  size: string;
  colorAr: string;
  colorEn: string;
  sellPrice: number;
  stock: number;
};

export type SalesInvoice = {
  id: string;
  invoiceNo: string;
  date: string;
  customerName: string;
  sellerName: string;
  total: number;
  paid: number;
  remaining: number;
  status: 'paid' | 'partial' | 'credit';
  branch: string;
};

export type SalesReturn = {
  id: string;
  returnNo: string;
  invoiceRef: string;
  date: string;
  customerName: string;
  amount: number;
  status: 'completed' | 'pending' | 'cancelled';
};

export type SalesQuotation = {
  id: string;
  quotationNo: string;
  date: string;
  customerName: string;
  total: number;
  validUntil: string;
  status: 'draft' | 'sent' | 'accepted';
};

export type SalesReservation = {
  id: string;
  reservationNo: string;
  date: string;
  customerName: string;
  itemsCount: number;
  deposit: number;
  status: 'reserved' | 'fulfilled' | 'cancelled';
};

export type TaxInvoice = {
  id: string;
  taxInvoiceNo: string;
  date: string;
  customerName: string;
  taxNumber: string;
  total: number;
  taxAmount: number;
  status: 'submitted' | 'accepted' | 'rejected' | 'draft';
};

export type CustomerOption = {
  id: string;
  nameAr: string;
  nameEn: string;
  phone: string;
};

export const SELLERS: Seller[] = [
  {
    id: 's1',
    code: 'EMP001',
    nameAr: 'محمد صلاح السيد',
    nameEn: 'Mohamed Salah Elsayed',
    branchAr: 'الفرع الرئيسي',
    branchEn: 'Main Branch',
  },
  {
    id: 's2',
    code: 'EMP002',
    nameAr: 'أحمد محمود',
    nameEn: 'Ahmed Mahmoud',
    branchAr: 'فرع مدينة نصر',
    branchEn: 'Nasr City',
  },
  {
    id: 's3',
    code: 'EMP003',
    nameAr: 'سارة علي حسن',
    nameEn: 'Sara Ali Hassan',
    branchAr: 'فرع المعادي',
    branchEn: 'Maadi',
  },
  {
    id: 's4',
    code: 'EMP004',
    nameAr: 'خالد إبراهيم',
    nameEn: 'Khaled Ibrahim',
    branchAr: 'الفرع الرئيسي',
    branchEn: 'Main Branch',
  },
  {
    id: 's5',
    code: 'EMP005',
    nameAr: 'نورهان فؤاد',
    nameEn: 'Norhan Fouad',
    branchAr: 'فرع الزمالك',
    branchEn: 'Zamalek',
  },
];

export const SALES_PRODUCTS: SalesProduct[] = [
  {
    id: 'p1',
    code: 'TS-1001',
    barcode: '6221001001001',
    model: 'SUMMER-TEE',
    nameAr: 'تيشيرت صيفي كلاسيك',
    nameEn: 'Classic Summer T-Shirt',
    size: 'L',
    colorAr: 'أبيض',
    colorEn: 'White',
    sellPrice: 250,
    stock: 42,
  },
  {
    id: 'p2',
    code: 'JN-2044',
    barcode: '6221001002044',
    model: 'SLIM-DENIM',
    nameAr: 'بنطلون جينز سليم',
    nameEn: 'Slim Fit Denim Jeans',
    size: '32',
    colorAr: 'أزرق',
    colorEn: 'Blue',
    sellPrice: 480,
    stock: 28,
  },
  {
    id: 'p3',
    code: 'DR-3301',
    barcode: '6221001003301',
    model: 'EVENING',
    nameAr: 'فستان سهرة أنيق',
    nameEn: 'Elegant Evening Dress',
    size: 'M',
    colorAr: 'أسود',
    colorEn: 'Black',
    sellPrice: 950,
    stock: 12,
  },
  {
    id: 'p4',
    code: 'SN-4410',
    barcode: '6221001004410',
    model: 'CASUAL-SNK',
    nameAr: 'حذاء رياضي كاجوال',
    nameEn: 'Casual Sneakers',
    size: '42',
    colorAr: 'رمادي',
    colorEn: 'Gray',
    sellPrice: 720,
    stock: 19,
  },
  {
    id: 'p5',
    code: 'HT-5502',
    barcode: '6221001005502',
    model: 'CAP-BASIC',
    nameAr: 'كاب قطن أساسي',
    nameEn: 'Basic Cotton Cap',
    size: 'ONE',
    colorAr: 'كحلي',
    colorEn: 'Navy',
    sellPrice: 120,
    stock: 55,
  },
  {
    id: 'p6',
    code: 'JK-6611',
    barcode: '6221001006611',
    model: 'BOMBER',
    nameAr: 'جاكيت بومبر',
    nameEn: 'Bomber Jacket',
    size: 'XL',
    colorAr: 'زيتي',
    colorEn: 'Olive',
    sellPrice: 1100,
    stock: 8,
  },
];

export const CUSTOMERS: CustomerOption[] = [
  { id: 'c1', nameAr: 'عميل نقدي', nameEn: 'Cash Customer', phone: '01000000000' },
  { id: 'c2', nameAr: 'محمود حسن', nameEn: 'Mahmoud Hassan', phone: '01011112222' },
  { id: 'c3', nameAr: 'فاطمة أحمد', nameEn: 'Fatma Ahmed', phone: '01122223333' },
  { id: 'c4', nameAr: 'شركة النور للتجارة', nameEn: 'Al-Nour Trading Co.', phone: '0223456789' },
  { id: 'c5', nameAr: 'يوسف كمال', nameEn: 'Youssef Kamal', phone: '01233334444' },
];

export const BRANCHES = [
  { id: 'b1', nameAr: 'الفرع الرئيسي', nameEn: 'Main Branch' },
  { id: 'b2', nameAr: 'فرع مدينة نصر', nameEn: 'Nasr City' },
  { id: 'b3', nameAr: 'فرع المعادي', nameEn: 'Maadi' },
  { id: 'b4', nameAr: 'فرع الزمالك', nameEn: 'Zamalek' },
];

export const initialSalesInvoices: SalesInvoice[] = [
  {
    id: 'si1',
    invoiceNo: 'INV-S-1001',
    date: '2026-11-18',
    customerName: 'محمود حسن',
    sellerName: 'محمد صلاح السيد',
    total: 1450,
    paid: 1450,
    remaining: 0,
    status: 'paid',
    branch: 'الفرع الرئيسي',
  },
  {
    id: 'si2',
    invoiceNo: 'INV-S-1002',
    date: '2026-11-17',
    customerName: 'فاطمة أحمد',
    sellerName: 'أحمد محمود',
    total: 3200,
    paid: 1500,
    remaining: 1700,
    status: 'partial',
    branch: 'فرع مدينة نصر',
  },
  {
    id: 'si3',
    invoiceNo: 'INV-S-1003',
    date: '2026-11-16',
    customerName: 'شركة النور للتجارة',
    sellerName: 'سارة علي حسن',
    total: 8750,
    paid: 0,
    remaining: 8750,
    status: 'credit',
    branch: 'فرع المعادي',
  },
  {
    id: 'si4',
    invoiceNo: 'INV-S-1004',
    date: '2026-11-15',
    customerName: 'يوسف كمال',
    sellerName: 'خالد إبراهيم',
    total: 980,
    paid: 980,
    remaining: 0,
    status: 'paid',
    branch: 'الفرع الرئيسي',
  },
  {
    id: 'si5',
    invoiceNo: 'INV-S-1005',
    date: '2026-11-14',
    customerName: 'عميل نقدي',
    sellerName: 'نورهان فؤاد',
    total: 2100,
    paid: 1000,
    remaining: 1100,
    status: 'partial',
    branch: 'فرع الزمالك',
  },
  {
    id: 'si6',
    invoiceNo: 'INV-S-1006',
    date: '2026-11-13',
    customerName: 'محمود حسن',
    sellerName: 'محمد صلاح السيد',
    total: 560,
    paid: 0,
    remaining: 560,
    status: 'credit',
    branch: 'الفرع الرئيسي',
  },
  {
    id: 'si7',
    invoiceNo: 'INV-S-1007',
    date: '2026-11-12',
    customerName: 'فاطمة أحمد',
    sellerName: 'أحمد محمود',
    total: 4300,
    paid: 4300,
    remaining: 0,
    status: 'paid',
    branch: 'فرع مدينة نصر',
  },
  {
    id: 'si8',
    invoiceNo: 'INV-S-1008',
    date: '2026-11-11',
    customerName: 'يوسف كمال',
    sellerName: 'سارة علي حسن',
    total: 1750,
    paid: 750,
    remaining: 1000,
    status: 'partial',
    branch: 'فرع المعادي',
  },
  {
    id: 'si9',
    invoiceNo: 'INV-S-1009',
    date: '2026-11-10',
    customerName: 'شركة النور للتجارة',
    sellerName: 'خالد إبراهيم',
    total: 12500,
    paid: 12500,
    remaining: 0,
    status: 'paid',
    branch: 'الفرع الرئيسي',
  },
  {
    id: 'si10',
    invoiceNo: 'INV-S-1010',
    date: '2026-11-09',
    customerName: 'عميل نقدي',
    sellerName: 'نورهان فؤاد',
    total: 340,
    paid: 340,
    remaining: 0,
    status: 'paid',
    branch: 'فرع الزمالك',
  },
  {
    id: 'si11',
    invoiceNo: 'INV-S-1011',
    date: '2026-11-08',
    customerName: 'محمود حسن',
    sellerName: 'محمد صلاح السيد',
    total: 2890,
    paid: 0,
    remaining: 2890,
    status: 'credit',
    branch: 'الفرع الرئيسي',
  },
  {
    id: 'si12',
    invoiceNo: 'INV-S-1012',
    date: '2026-11-07',
    customerName: 'فاطمة أحمد',
    sellerName: 'أحمد محمود',
    total: 670,
    paid: 300,
    remaining: 370,
    status: 'partial',
    branch: 'فرع مدينة نصر',
  },
];

export const initialSalesReturns: SalesReturn[] = [
  {
    id: 'sr1',
    returnNo: 'SR-2001',
    invoiceRef: 'INV-S-1001',
    date: '2026-11-19',
    customerName: 'محمود حسن',
    amount: 250,
    status: 'completed',
  },
  {
    id: 'sr2',
    returnNo: 'SR-2002',
    invoiceRef: 'INV-S-1002',
    date: '2026-11-18',
    customerName: 'فاطمة أحمد',
    amount: 480,
    status: 'pending',
  },
  {
    id: 'sr3',
    returnNo: 'SR-2003',
    invoiceRef: 'INV-S-1004',
    date: '2026-11-16',
    customerName: 'يوسف كمال',
    amount: 120,
    status: 'completed',
  },
  {
    id: 'sr4',
    returnNo: 'SR-2004',
    invoiceRef: 'INV-S-1007',
    date: '2026-11-14',
    customerName: 'فاطمة أحمد',
    amount: 950,
    status: 'cancelled',
  },
  {
    id: 'sr5',
    returnNo: 'SR-2005',
    invoiceRef: 'INV-S-1009',
    date: '2026-11-12',
    customerName: 'شركة النور للتجارة',
    amount: 1100,
    status: 'completed',
  },
];

export const initialQuotations: SalesQuotation[] = [
  {
    id: 'q1',
    quotationNo: 'Q-1001',
    date: '2026-11-18',
    customerName: 'شركة النور للتجارة',
    total: 15000,
    validUntil: '2026-11-30',
    status: 'sent',
  },
  {
    id: 'q2',
    quotationNo: 'Q-1002',
    date: '2026-11-17',
    customerName: 'محمود حسن',
    total: 3200,
    validUntil: '2026-11-25',
    status: 'draft',
  },
  {
    id: 'q3',
    quotationNo: 'Q-1003',
    date: '2026-11-15',
    customerName: 'فاطمة أحمد',
    total: 5400,
    validUntil: '2026-11-28',
    status: 'accepted',
  },
  {
    id: 'q4',
    quotationNo: 'Q-1004',
    date: '2026-11-12',
    customerName: 'يوسف كمال',
    total: 2100,
    validUntil: '2026-11-22',
    status: 'sent',
  },
  {
    id: 'q5',
    quotationNo: 'Q-1005',
    date: '2026-11-10',
    customerName: 'شركة النور للتجارة',
    total: 8900,
    validUntil: '2026-11-20',
    status: 'draft',
  },
];

export const initialReservations: SalesReservation[] = [
  {
    id: 'r1',
    reservationNo: 'RES-3001',
    date: '2026-11-18',
    customerName: 'فاطمة أحمد',
    itemsCount: 3,
    deposit: 500,
    status: 'reserved',
  },
  {
    id: 'r2',
    reservationNo: 'RES-3002',
    date: '2026-11-16',
    customerName: 'محمود حسن',
    itemsCount: 1,
    deposit: 200,
    status: 'fulfilled',
  },
  {
    id: 'r3',
    reservationNo: 'RES-3003',
    date: '2026-11-14',
    customerName: 'يوسف كمال',
    itemsCount: 5,
    deposit: 1500,
    status: 'reserved',
  },
  {
    id: 'r4',
    reservationNo: 'RES-3004',
    date: '2026-11-11',
    customerName: 'شركة النور للتجارة',
    itemsCount: 12,
    deposit: 4000,
    status: 'cancelled',
  },
  {
    id: 'r5',
    reservationNo: 'RES-3005',
    date: '2026-11-09',
    customerName: 'عميل نقدي',
    itemsCount: 2,
    deposit: 300,
    status: 'fulfilled',
  },
];

export const initialTaxInvoices: TaxInvoice[] = [
  {
    id: 't1',
    taxInvoiceNo: 'ETA-4001',
    date: '2026-11-18',
    customerName: 'شركة النور للتجارة',
    taxNumber: '123-456-789',
    total: 12500,
    taxAmount: 1750,
    status: 'accepted',
  },
  {
    id: 't2',
    taxInvoiceNo: 'ETA-4002',
    date: '2026-11-17',
    customerName: 'محمود حسن',
    taxNumber: '987-654-321',
    total: 3200,
    taxAmount: 448,
    status: 'submitted',
  },
  {
    id: 't3',
    taxInvoiceNo: 'ETA-4003',
    date: '2026-11-15',
    customerName: 'فاطمة أحمد',
    taxNumber: '555-111-222',
    total: 1450,
    taxAmount: 203,
    status: 'draft',
  },
  {
    id: 't4',
    taxInvoiceNo: 'ETA-4004',
    date: '2026-11-12',
    customerName: 'يوسف كمال',
    taxNumber: '333-888-999',
    total: 8750,
    taxAmount: 1225,
    status: 'rejected',
  },
  {
    id: 't5',
    taxInvoiceNo: 'ETA-4005',
    date: '2026-11-10',
    customerName: 'شركة النور للتجارة',
    taxNumber: '123-456-789',
    total: 5600,
    taxAmount: 784,
    status: 'accepted',
  },
];
