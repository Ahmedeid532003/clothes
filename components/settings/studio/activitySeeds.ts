/** Studio activity seed data — emptied for clean tenant. Keep doc-type catalog only. */
export const Co: { id: string; nameAr: string; nameEn: string }[] = [];

export const bm: {
  id: string;
  nameAr: string;
  nameEn: string;
  roleAr: string;
  roleEn: string;
  branchAr: string;
  branchEn: string;
}[] = [
  {
    id: 'all',
    nameAr: 'كل المستخدمين',
    nameEn: 'All Users',
    roleAr: 'الكل',
    roleEn: 'All',
    branchAr: 'جميع الفروع',
    branchEn: 'All Branches',
  },
];

export const Pi = [
  { id: 'purchases', nameAr: 'مشتريات', nameEn: 'Purchases', category: 'purchases', color: 'bg-blue-100 text-blue-800 border-blue-200' },
  { id: 'purchase_returns', nameAr: 'مرتد مشتريات', nameEn: 'Purchase Returns', category: 'purchases', color: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  { id: 'purchase_orders', nameAr: 'أوامر شراء', nameEn: 'Purchase Orders', category: 'purchases', color: 'bg-sky-100 text-sky-800 border-sky-200' },
  { id: 'sales', nameAr: 'مبيعات', nameEn: 'Sales', category: 'sales', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  { id: 'sales_returns', nameAr: 'مرتد مبيعات', nameEn: 'Sales Returns', category: 'sales', color: 'bg-teal-100 text-teal-800 border-teal-200' },
  { id: 'sales_quotations', nameAr: 'عروض أسعار', nameEn: 'Quotations', category: 'sales', color: 'bg-cyan-100 text-cyan-800 border-cyan-200' },
  { id: 'sales_reservations', nameAr: 'حجوزات عملاء', nameEn: 'Customer Reservations', category: 'sales', color: 'bg-emerald-50 text-emerald-700 border-emerald-300' },
  { id: 'transfer_permits', nameAr: 'إذن تحويل بين الفروع', nameEn: 'Branch Transfer Note', category: 'inventory', color: 'bg-purple-100 text-purple-800 border-purple-200' },
  { id: 'addition_permits', nameAr: 'إذن إضافة مخزني', nameEn: 'Stock Addition Voucher', category: 'inventory', color: 'bg-green-100 text-green-800 border-green-200' },
  { id: 'issue_permits', nameAr: 'إذن صرف مخزني', nameEn: 'Stock Issue Voucher', category: 'inventory', color: 'bg-amber-100 text-amber-800 border-amber-200' },
  { id: 'destruction_permits', nameAr: 'إذن إهلاك وتوالف', nameEn: 'Destruction Voucher', category: 'inventory', color: 'bg-rose-100 text-rose-800 border-rose-200' },
  { id: 'price_modification', nameAr: 'تعديل أسعار البيع', nameEn: 'Selling Price Modification', category: 'inventory', color: 'bg-violet-100 text-violet-800 border-violet-200' },
  { id: 'inventory_check', nameAr: 'جرد أصناف وتسوية جردية', nameEn: 'Inventory Check & Adjustment', category: 'inventory', color: 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200' },
  { id: 'sale_discount_note', nameAr: 'إشعار خصم أوكازيون', nameEn: 'Sale Discount Note', category: 'sales', color: 'bg-orange-100 text-orange-800 border-orange-200' },
  { id: 'supplier_discount_note', nameAr: 'إشعار خصم من مورد', nameEn: 'Supplier Discount Note', category: 'purchases', color: 'bg-pink-100 text-pink-800 border-pink-200' },
  { id: 'cash_receipts', nameAr: 'سند قبض نقدية / تحصيل', nameEn: 'Cash Receipt / Collection', category: 'finance', color: 'bg-lime-100 text-lime-800 border-lime-200' },
  { id: 'cash_payments', nameAr: 'سند صرف نقدية', nameEn: 'Cash Payment Voucher', category: 'finance', color: 'bg-red-100 text-red-800 border-red-200' },
  { id: 'supplier_payments', nameAr: 'إذن دفع موردين', nameEn: 'Supplier Payment Permit', category: 'finance', color: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  { id: 'customer_installments', nameAr: 'تحصيل أقساط عملاء', nameEn: 'Customer Installment Collection', category: 'finance', color: 'bg-blue-50 text-blue-700 border-blue-300' },
  { id: 'customer_payments', nameAr: 'تحصيل دفعات عملاء', nameEn: 'Customer Payment Collection', category: 'finance', color: 'bg-cyan-50 text-cyan-700 border-cyan-300' },
  { id: 'payroll_permits', nameAr: 'إذن صرف رواتب', nameEn: 'Payroll Disbursement Note', category: 'hr', color: 'bg-slate-100 text-slate-800 border-slate-300' },
  { id: 'attendance_records', nameAr: 'تسجيل حضور وانصراف', nameEn: 'Attendance Record', category: 'hr', color: 'bg-teal-50 text-teal-700 border-teal-200' },
  { id: 'user_login', nameAr: 'تسجيل دخول وخروج للنظام', nameEn: 'User Login / Session', category: 'system', color: 'bg-gray-100 text-gray-800 border-gray-300' },
  { id: 'master_data_edit', nameAr: 'تعديل بيانات صنف / مورد / عميل', nameEn: 'Master Data Modification', category: 'system', color: 'bg-zinc-100 text-zinc-800 border-zinc-300' },
];

export const qy: any[] = [];
