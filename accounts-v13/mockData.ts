export type StatusTone = 'ok' | 'warn' | 'bad' | 'info';

export const accountTypes = [
  { id: 'AT1', nameAr: 'أصول', nameEn: 'Assets' },
  { id: 'AT2', nameAr: 'خصوم', nameEn: 'Liabilities' },
  { id: 'AT3', nameAr: 'إيرادات', nameEn: 'Revenue' },
  { id: 'AT4', nameAr: 'مصروفات', nameEn: 'Expenses' },
];

export const accountGroups = [
  { id: 'AG1', nameAr: 'خزائن نقدية', nameEn: 'Cash Safes' },
  { id: 'AG2', nameAr: 'بنوك', nameEn: 'Banks' },
  { id: 'AG3', nameAr: 'عملاء', nameEn: 'Customers' },
  { id: 'AG4', nameAr: 'موردين', nameEn: 'Suppliers' },
];

export const bankAccounts = [
  { id: 'BA-1001', name: 'البنك الأهلي - جاري', bank: 'الأهلي', accountNo: '1234567890', balance: 185000, status: 'active' as const },
  { id: 'BA-1002', name: 'بنك مصر - توفير', bank: 'بنك مصر', accountNo: '9988776655', balance: 42000, status: 'active' as const },
  { id: 'BA-1003', name: 'CIB - دولار', bank: 'CIB', accountNo: '5544332211', balance: 12500, status: 'inactive' as const },
];

export const visaMachines = [
  { id: 'VM-01', name: 'ماكينة فرع المعادي', terminalId: 'TID-9001', bank: 'الأهلي', status: 'active' as const },
  { id: 'VM-02', name: 'ماكينة فرع مدينة نصر', terminalId: 'TID-9002', bank: 'CIB', status: 'active' as const },
  { id: 'VM-03', name: 'ماكينة المخزن', terminalId: 'TID-9003', bank: 'بنك مصر', status: 'inactive' as const },
];

export const eWallets = [
  { id: 'EW-01', name: 'فودافون كاش', provider: 'Vodafone', phone: '01012345678', balance: 8500, status: 'active' as const },
  { id: 'EW-02', name: 'أورنج كاش', provider: 'Orange', phone: '01298765432', balance: 3200, status: 'active' as const },
  { id: 'EW-03', name: 'إتصالات كاش', provider: 'Etisalat', phone: '01155554444', balance: 0, status: 'inactive' as const },
];

export const expenseTypes = [
  { id: 'ET1', nameAr: 'إيجار', nameEn: 'Rent' },
  { id: 'ET2', nameAr: 'كهرباء ومياه', nameEn: 'Utilities' },
  { id: 'ET3', nameAr: 'صيانة', nameEn: 'Maintenance' },
  { id: 'ET4', nameAr: 'نثريات', nameEn: 'Petty cash' },
  { id: 'ET5', nameAr: 'دعاية وإعلان', nameEn: 'Marketing' },
];

export const expenses = [
  { id: 'EXP-1001', type: 'إيجار', amount: 15000, treasury: 'الخزينة الرئيسية', date: '2026-11-01', status: 'posted' as const },
  { id: 'EXP-1002', type: 'كهرباء ومياه', amount: 2800, treasury: 'خزينة الفرع', date: '2026-11-05', status: 'posted' as const },
  { id: 'EXP-1003', type: 'نثريات', amount: 450, treasury: 'الخزينة الرئيسية', date: '2026-11-10', status: 'draft' as const },
];

export const chartAccounts = [
  { id: '1000', code: '1000', nameAr: 'الأصول', nameEn: 'Assets', type: 'أصول', balance: 520000 },
  { id: '1100', code: '1100', nameAr: 'النقدية بالصندوق', nameEn: 'Cash on hand', type: 'أصول', balance: 85000 },
  { id: '1200', code: '1200', nameAr: 'النقدية بالبنوك', nameEn: 'Cash in banks', type: 'أصول', balance: 227000 },
  { id: '2000', code: '2000', nameAr: 'الخصوم', nameEn: 'Liabilities', type: 'خصوم', balance: 120000 },
  { id: '4000', code: '4000', nameAr: 'إيرادات المبيعات', nameEn: 'Sales revenue', type: 'إيرادات', balance: 890000 },
  { id: '5000', code: '5000', nameAr: 'تكلفة المبيعات', nameEn: 'COGS', type: 'مصروفات', balance: 410000 },
];

export const journalEntries = [
  { id: 'JE-1001', date: '2026-11-01', description: 'قيد افتتاحي', debit: 100000, credit: 100000, status: 'posted' as const },
  { id: 'JE-1002', date: '2026-11-08', description: 'مبيعات نقدية', debit: 25000, credit: 25000, status: 'posted' as const },
  { id: 'JE-1003', date: '2026-11-12', description: 'صرف إيجار', debit: 15000, credit: 15000, status: 'draft' as const },
];

export const ledgerLines = [
  { id: 'GL-1', date: '2026-11-01', account: 'النقدية بالصندوق', debit: 50000, credit: 0, balance: 50000 },
  { id: 'GL-2', date: '2026-11-08', account: 'النقدية بالصندوق', debit: 25000, credit: 0, balance: 75000 },
  { id: 'GL-3', date: '2026-11-12', account: 'النقدية بالصندوق', debit: 0, credit: 15000, balance: 60000 },
];

export const trialBalance = [
  { id: 'TB-1', code: '1100', nameAr: 'النقدية بالصندوق', debit: 85000, credit: 0 },
  { id: 'TB-2', code: '1200', nameAr: 'النقدية بالبنوك', debit: 227000, credit: 0 },
  { id: 'TB-3', code: '2000', nameAr: 'الخصوم', debit: 0, credit: 120000 },
  { id: 'TB-4', code: '4000', nameAr: 'إيرادات المبيعات', debit: 0, credit: 890000 },
  { id: 'TB-5', code: '5000', nameAr: 'تكلفة المبيعات', debit: 410000, credit: 0 },
];

export const incomeStatement = [
  { id: 'IS-1', itemAr: 'إجمالي المبيعات', itemEn: 'Gross sales', amount: 890000, kind: 'income' as const },
  { id: 'IS-2', itemAr: 'تكلفة المبيعات', itemEn: 'Cost of sales', amount: -410000, kind: 'expense' as const },
  { id: 'IS-3', itemAr: 'مجمل الربح', itemEn: 'Gross profit', amount: 480000, kind: 'total' as const },
  { id: 'IS-4', itemAr: 'المصروفات التشغيلية', itemEn: 'Operating expenses', amount: -95000, kind: 'expense' as const },
  { id: 'IS-5', itemAr: 'صافي الربح', itemEn: 'Net profit', amount: 385000, kind: 'total' as const },
];

export const cheques = [
  { id: 'CHQ-1001', number: '458921', beneficiary: 'شركة النور', bank: 'الأهلي', amount: 12000, dueDate: '2026-11-20', status: 'pending' as const },
  { id: 'CHQ-1002', number: '458922', beneficiary: 'مورد الأقمشة', bank: 'CIB', amount: 8500, dueDate: '2026-11-15', status: 'cleared' as const },
  { id: 'CHQ-1003', number: '458923', beneficiary: 'إيجار المعرض', bank: 'بنك مصر', amount: 15000, dueDate: '2026-12-01', status: 'cancelled' as const },
];

export const shifts = [
  { id: 'SH-1001', name: 'وردية صباحي - فرع المعادي', cashier: 'أحمد محمود', openedAt: '2026-11-22 09:00', cash: 5200, status: 'open' as const },
  { id: 'SH-1002', name: 'وردية مسائي - فرع مدينة نصر', cashier: 'سارة حسن', openedAt: '2026-11-21 16:00', cash: 0, status: 'closed' as const },
  { id: 'SH-1003', name: 'وردية صباحي - الفرع الرئيسي', cashier: 'محمد علي', openedAt: '2026-11-22 08:30', cash: 3100, status: 'open' as const },
];

export const accountReports = [
  { id: 'cash-flow', titleAr: 'تقرير التدفق النقدي', titleEn: 'Cash Flow Report', descAr: 'حركة النقدية والبنوك خلال الفترة', descEn: 'Cash and bank movement for a period' },
  { id: 'treasury', titleAr: 'تقرير أرصدة الخزائن', titleEn: 'Treasury Balances', descAr: 'أرصدة كل الخزائن والورديات', descEn: 'Balances of all safes and shifts' },
  { id: 'banks', titleAr: 'تقرير أرصدة البنوك', titleEn: 'Bank Balances', descAr: 'ملخص حسابات البنوك والحركة', descEn: 'Bank accounts summary and movement' },
  { id: 'expenses-rpt', titleAr: 'تقرير المصروفات', titleEn: 'Expenses Report', descAr: 'المصروفات حسب النوع والفترة', descEn: 'Expenses by type and period' },
  { id: 'cheques-rpt', titleAr: 'تقرير الشيكات', titleEn: 'Cheques Report', descAr: 'الشيكات الصادرة والمستحقة', descEn: 'Issued and due cheques' },
  { id: 'pl', titleAr: 'تقرير قائمة الدخل', titleEn: 'P&L Report', descAr: 'قائمة الدخل التفصيلية', descEn: 'Detailed income statement' },
];
