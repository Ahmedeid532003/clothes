export type DisbursalPermit = {
  id: string;
  permitNo: string;
  date: string;
  employeeName: string;
  amount: number;
  method: 'نقدي' | 'تحويل' | 'شيك';
  status: 'paid' | 'pending';
};

export type SupplierPaymentPermit = {
  id: string;
  permitNo: string;
  date: string;
  supplierName: string;
  amount: number;
  method: 'نقدي' | 'شيك' | 'تحويل';
  status: 'paid' | 'pending' | 'cancelled';
  user: string;
};

/** Legacy stub — live screen uses Studio shape inside ChequeDisbursementsTab */
export type ChequeDisbursement = {
  id: string;
  chequeNo: string;
  account: string;
  bank: string;
  supplierName: string;
  branch: string;
  disbursementDate: string;
  chequeValue: number;
  dueDate: string;
  user: string;
  notes?: string;
};

/** Legacy stub — live screen uses Studio shape inside ExpensesTab */
export type ExpenseVoucher = {
  id: string;
  voucherNo: string;
  expenseType: string;
  amount: number;
  treasury: string;
  date: string;
  notes: string;
  status: 'posted' | 'draft' | 'cancelled';
};

/** Legacy stub — live screen uses Studio shape inside OwnerWithdrawalsTab */
export type OwnerWithdrawal = {
  id: string;
  voucherNo: string;
  date: string;
  amount: number;
  method: 'نقدي' | 'تحويل' | 'شيك';
  notes: string;
  treasury: string;
};

/** Legacy stub — live screen uses Studio shape inside OwnerDepositsTab */
export type OwnerDeposit = {
  id: string;
  voucherNo: string;
  date: string;
  amount: number;
  method: 'نقدي' | 'تحويل' | 'شيك';
  notes: string;
  treasury: string;
};

export type BankDeposit = {
  id: string;
  voucherNo: string;
  date: string;
  fromTreasury: string;
  bankAccount: string;
  amount: number;
  reference: string;
  status: 'posted' | 'pending';
};

/** Studio `wm` list row shape (kept for shared mock consumers). */
export type CustomerInstallmentCollect = {
  id: string;
  code: string;
  customerName: string;
  nameEn: string;
  phone: string;
  previousBalance: number;
  installmentValue: number;
  currentBalance: number;
  dueDate?: string;
  amount?: number;
  status?: 'late' | 'due' | 'collected';
};

export type CustomerEstablishmentPayment = {
  id: string;
  paymentNo: string;
  date: string;
  customerName: string;
  invoiceNo: string;
  balance: number;
  amount: number;
  method: 'نقدي' | 'شيك' | 'تحويل';
  status: 'posted' | 'pending';
};

export const initialDisbursals: DisbursalPermit[] = [
  { id: 'd1', permitNo: 'SAL-2401', date: '2026-03-01', employeeName: 'محمد صلاح السيد', amount: 8500, method: 'تحويل', status: 'paid' },
  { id: 'd2', permitNo: 'SAL-2402', date: '2026-03-01', employeeName: 'أحمد محمود حسن', amount: 6200, method: 'نقدي', status: 'paid' },
  { id: 'd3', permitNo: 'SAL-2403', date: '2026-03-02', employeeName: 'سارة إبراهيم علي', amount: 7100, method: 'تحويل', status: 'pending' },
  { id: 'd4', permitNo: 'SAL-2404', date: '2026-03-02', employeeName: 'خالد عبد الرحمن', amount: 5400, method: 'شيك', status: 'pending' },
  { id: 'd5', permitNo: 'SAL-2405', date: '2026-03-03', employeeName: 'نورهان مصطفى', amount: 4800, method: 'نقدي', status: 'paid' },
  { id: 'd6', permitNo: 'SAL-2406', date: '2026-03-03', employeeName: 'يوسف كمال الدين', amount: 9200, method: 'تحويل', status: 'paid' },
  { id: 'd7', permitNo: 'SAL-2407', date: '2026-03-04', employeeName: 'مريم حسن فؤاد', amount: 5600, method: 'نقدي', status: 'pending' },
  { id: 'd8', permitNo: 'SAL-2408', date: '2026-03-04', employeeName: 'عمر طارق نبيل', amount: 7800, method: 'تحويل', status: 'paid' },
  { id: 'd9', permitNo: 'SAL-2409', date: '2026-03-05', employeeName: 'هبة سمير أحمد', amount: 6100, method: 'شيك', status: 'pending' },
  { id: 'd10', permitNo: 'SAL-2410', date: '2026-03-05', employeeName: 'كريم عادل منصور', amount: 8800, method: 'تحويل', status: 'paid' },
  { id: 'd11', permitNo: 'SAL-2411', date: '2026-03-06', employeeName: 'دينا وائل شريف', amount: 5200, method: 'نقدي', status: 'pending' },
  { id: 'd12', permitNo: 'SAL-2412', date: '2026-03-06', employeeName: 'باسم فؤاد جلال', amount: 7400, method: 'تحويل', status: 'paid' },
];

export const initialSupplierPayments: SupplierPaymentPermit[] = [
  { id: 'sp1', permitNo: 'SP-5101', date: '2026-02-28', supplierName: 'شركة النيل للملابس', amount: 45000, method: 'شيك', status: 'paid', user: 'أحمد علي' },
  { id: 'sp2', permitNo: 'SP-5102', date: '2026-03-01', supplierName: 'مؤسسة الأناقة للتجارة', amount: 28500, method: 'نقدي', status: 'paid', user: 'أحمد علي' },
  { id: 'sp3', permitNo: 'SP-5103', date: '2026-03-01', supplierName: 'مصنع الشرق للمنسوجات', amount: 67200, method: 'تحويل', status: 'pending', user: 'سارة محمد' },
  { id: 'sp4', permitNo: 'SP-5104', date: '2026-03-02', supplierName: 'دار الفخامة للبضائع', amount: 19800, method: 'نقدي', status: 'paid', user: 'أحمد علي' },
  { id: 'sp5', permitNo: 'SP-5105', date: '2026-03-03', supplierName: 'توكيلات سبورتكس', amount: 53400, method: 'شيك', status: 'pending', user: 'محمود سمير' },
  { id: 'sp6', permitNo: 'SP-5106', date: '2026-03-03', supplierName: 'مجموعة يونيون ستايل', amount: 31200, method: 'تحويل', status: 'paid', user: 'سارة محمد' },
  { id: 'sp7', permitNo: 'SP-5107', date: '2026-03-04', supplierName: 'شركة مصر للخامات', amount: 15600, method: 'نقدي', status: 'cancelled', user: 'أحمد علي' },
  { id: 'sp8', permitNo: 'SP-5108', date: '2026-03-05', supplierName: 'مؤسسة القمة للاستيراد', amount: 89000, method: 'تحويل', status: 'pending', user: 'محمود سمير' },
  { id: 'sp9', permitNo: 'SP-5109', date: '2026-03-05', supplierName: 'مصنع جيزة للقطن', amount: 42100, method: 'شيك', status: 'paid', user: 'سارة محمد' },
  { id: 'sp10', permitNo: 'SP-5110', date: '2026-03-06', supplierName: 'توكيلات موضة بلس', amount: 22750, method: 'نقدي', status: 'paid', user: 'أحمد علي' },
];

export const initialChequeDisbursements: ChequeDisbursement[] = [
  {
    id: 'CD-101',
    chequeNo: '450918',
    account: 'خزينة رئيسية',
    bank: 'البنك الأهلي',
    supplierName: 'شركة الأمل للتجارة',
    branch: 'المسرح الرومانى',
    disbursementDate: '2026-08-28',
    chequeValue: 14500,
    dueDate: '2026-09-01',
    user: 'أحمد علي',
    notes: 'صرف من الخزينة',
  },
];

export const initialExpenses: ExpenseVoucher[] = [
  { id: 'ex1', voucherNo: 'EXP-301', date: '2026-03-01', expenseType: 'إيجار الفرع', amount: 18000, treasury: 'خزينة الفرع الرئيسي', notes: 'إيجار مارس 2026', status: 'posted' },
  { id: 'ex2', voucherNo: 'EXP-302', date: '2026-03-01', expenseType: 'كهرباء ومياه', amount: 2450, treasury: 'خزينة الفرع الرئيسي', notes: 'فاتورة الكهرباء', status: 'posted' },
  { id: 'ex3', voucherNo: 'EXP-303', date: '2026-03-02', expenseType: 'صيانة', amount: 1200, treasury: 'خزينة مدينة نصر', notes: 'صيانة مكيفات', status: 'posted' },
  { id: 'ex4', voucherNo: 'EXP-304', date: '2026-03-02', expenseType: 'دعاية وإعلان', amount: 3500, treasury: 'خزينة الفرع الرئيسي', notes: 'بوستات فيسبوك', status: 'draft' },
  { id: 'ex5', voucherNo: 'EXP-305', date: '2026-03-03', expenseType: 'نقل وشحن', amount: 890, treasury: 'خزينة مدينة نصر', notes: 'توصيل بضاعة', status: 'posted' },
  { id: 'ex6', voucherNo: 'EXP-306', date: '2026-03-03', expenseType: 'مستلزمات مكتبية', amount: 420, treasury: 'خزينة الفرع الرئيسي', notes: 'أوراق وأحبار', status: 'posted' },
  { id: 'ex7', voucherNo: 'EXP-307', date: '2026-03-04', expenseType: 'اتصالات وإنترنت', amount: 650, treasury: 'خزينة الفرع الرئيسي', notes: 'باقة شهرية', status: 'draft' },
  { id: 'ex8', voucherNo: 'EXP-308', date: '2026-03-04', expenseType: 'ضيافة وضيافات', amount: 380, treasury: 'خزينة المعادي', notes: 'قهوة ومياه', status: 'posted' },
  { id: 'ex9', voucherNo: 'EXP-309', date: '2026-03-05', expenseType: 'رسوم حكومية', amount: 1500, treasury: 'خزينة الفرع الرئيسي', notes: 'تجديد رخصة', status: 'cancelled' },
  { id: 'ex10', voucherNo: 'EXP-310', date: '2026-03-05', expenseType: 'نظافة', amount: 900, treasury: 'خزينة مدينة نصر', notes: 'عقد نظافة مارس', status: 'posted' },
  { id: 'ex11', voucherNo: 'EXP-311', date: '2026-03-06', expenseType: 'أمن وحراسة', amount: 4000, treasury: 'خزينة الفرع الرئيسي', notes: 'حراسة ليلية', status: 'draft' },
];

export const initialOwnerWithdrawals: OwnerWithdrawal[] = [
  { id: 'ow1', voucherNo: 'OW-101', date: '2026-02-15', amount: 25000, method: 'نقدي', notes: 'مسحوبات شخصية', treasury: 'خزينة الفرع الرئيسي' },
  { id: 'ow2', voucherNo: 'OW-102', date: '2026-02-22', amount: 15000, method: 'تحويل', notes: 'تحويل لحساب المالك', treasury: 'خزينة الفرع الرئيسي' },
  { id: 'ow3', voucherNo: 'OW-103', date: '2026-03-01', amount: 8000, method: 'نقدي', notes: 'مصروفات عائلية', treasury: 'خزينة مدينة نصر' },
  { id: 'ow4', voucherNo: 'OW-104', date: '2026-03-05', amount: 30000, method: 'شيك', notes: 'مسحوب شهري', treasury: 'خزينة الفرع الرئيسي' },
  { id: 'ow5', voucherNo: 'OW-105', date: '2026-03-08', amount: 12000, method: 'تحويل', notes: 'سداد قرض شخصي', treasury: 'خزينة المعادي' },
  { id: 'ow6', voucherNo: 'OW-106', date: '2026-03-10', amount: 5000, method: 'نقدي', notes: 'طوارئ', treasury: 'خزينة الفرع الرئيسي' },
];

export const initialOwnerDeposits: OwnerDeposit[] = [
  { id: 'od1', voucherNo: 'OD-201', date: '2026-02-10', amount: 50000, method: 'تحويل', notes: 'دعم رأس المال', treasury: 'خزينة الفرع الرئيسي' },
  { id: 'od2', voucherNo: 'OD-202', date: '2026-02-25', amount: 20000, method: 'نقدي', notes: 'إيداع لتغطية مصروفات', treasury: 'خزينة مدينة نصر' },
  { id: 'od3', voucherNo: 'OD-203', date: '2026-03-02', amount: 35000, method: 'تحويل', notes: 'تمويل موسم الربيع', treasury: 'خزينة الفرع الرئيسي' },
  { id: 'od4', voucherNo: 'OD-204', date: '2026-03-07', amount: 10000, method: 'شيك', notes: 'إيداع شيك شخصي', treasury: 'خزينة المعادي' },
  { id: 'od5', voucherNo: 'OD-205', date: '2026-03-11', amount: 15000, method: 'نقدي', notes: 'تعزيز السيولة', treasury: 'خزينة الفرع الرئيسي' },
];

export const initialBankDeposits: BankDeposit[] = [
  { id: 'bd1', voucherNo: 'BD-401', date: '2026-02-28', fromTreasury: 'خزينة الفرع الرئيسي', bankAccount: 'أهلي جاري ****4521', amount: 75000, reference: 'DEP-88421', status: 'posted' },
  { id: 'bd2', voucherNo: 'BD-402', date: '2026-03-01', fromTreasury: 'خزينة مدينة نصر', bankAccount: 'بنك مصر ****8890', amount: 32000, reference: 'DEP-88455', status: 'posted' },
  { id: 'bd3', voucherNo: 'BD-403', date: '2026-03-03', fromTreasury: 'خزينة الفرع الرئيسي', bankAccount: 'CIB ****3312', amount: 48000, reference: 'DEP-88501', status: 'pending' },
  { id: 'bd4', voucherNo: 'BD-404', date: '2026-03-04', fromTreasury: 'خزينة المعادي', bankAccount: 'QNB ****7710', amount: 18500, reference: 'DEP-88544', status: 'posted' },
  { id: 'bd5', voucherNo: 'BD-405', date: '2026-03-06', fromTreasury: 'خزينة الفرع الرئيسي', bankAccount: 'أهلي جاري ****4521', amount: 92000, reference: 'DEP-88602', status: 'pending' },
  { id: 'bd6', voucherNo: 'BD-406', date: '2026-03-08', fromTreasury: 'خزينة مدينة نصر', bankAccount: 'بنك مصر ****8890', amount: 21000, reference: 'DEP-88640', status: 'posted' },
  { id: 'bd7', voucherNo: 'BD-407', date: '2026-03-10', fromTreasury: 'خزينة الفرع الرئيسي', bankAccount: 'CIB ****3312', amount: 55000, reference: 'DEP-88711', status: 'posted' },
];

/** Studio `wm` sample list `Q` */
export const initialCustomerInstallments: CustomerInstallmentCollect[] = [
  {
    id: '1',
    code: 'CUST-001',
    customerName: 'هاني محمد',
    nameEn: 'Hany Mohamed',
    phone: '01011111111',
    previousBalance: 4000,
    installmentValue: 500,
    currentBalance: 3500,
  },
  {
    id: '2',
    code: 'CUST-002',
    customerName: 'أحمد محمود',
    nameEn: 'Ahmed Mahmoud',
    phone: '01022222222',
    previousBalance: 2000,
    installmentValue: 1000,
    currentBalance: 1000,
  },
];

export const initialCustomerPayments: CustomerEstablishmentPayment[] = [
  { id: 'cp1', paymentNo: 'CP-601', date: '2026-03-01', customerName: 'شركة الأمل للزي الموحد', invoiceNo: 'INV-S-1042', balance: 18500, amount: 10000, method: 'تحويل', status: 'posted' },
  { id: 'cp2', paymentNo: 'CP-602', date: '2026-03-02', customerName: 'مؤسسة النور التجارية', invoiceNo: 'INV-S-1055', balance: 42000, amount: 20000, method: 'شيك', status: 'posted' },
  { id: 'cp3', paymentNo: 'CP-603', date: '2026-03-03', customerName: 'مستشفى السلام — قسم المشتريات', invoiceNo: 'INV-S-1060', balance: 9500, amount: 9500, method: 'نقدي', status: 'posted' },
  { id: 'cp4', paymentNo: 'CP-604', date: '2026-03-04', customerName: 'فندق النيل بلازا', invoiceNo: 'INV-S-1068', balance: 67000, amount: 25000, method: 'تحويل', status: 'pending' },
  { id: 'cp5', paymentNo: 'CP-605', date: '2026-03-05', customerName: 'شركة فيوتشر للسياحة', invoiceNo: 'INV-S-1071', balance: 12800, amount: 5000, method: 'نقدي', status: 'posted' },
  { id: 'cp6', paymentNo: 'CP-606', date: '2026-03-06', customerName: 'مجموعة ستار للتجزئة', invoiceNo: 'INV-S-1079', balance: 33500, amount: 15000, method: 'شيك', status: 'pending' },
  { id: 'cp7', paymentNo: 'CP-607', date: '2026-03-07', customerName: 'مدرسة الأوائل الدولية', invoiceNo: 'INV-S-1084', balance: 22000, amount: 22000, method: 'تحويل', status: 'posted' },
  { id: 'cp8', paymentNo: 'CP-608', date: '2026-03-08', customerName: 'شركة الدلتا للخدمات', invoiceNo: 'INV-S-1090', balance: 14800, amount: 7000, method: 'نقدي', status: 'posted' },
];
