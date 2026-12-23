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

export const initialDisbursals: DisbursalPermit[]  = [];

export const initialSupplierPayments: SupplierPaymentPermit[]  = [];

export const initialChequeDisbursements: ChequeDisbursement[]  = [];

export const initialExpenses: ExpenseVoucher[]  = [];

export const initialOwnerWithdrawals: OwnerWithdrawal[]  = [];

export const initialOwnerDeposits: OwnerDeposit[]  = [];

export const initialBankDeposits: BankDeposit[]  = [];

/** Studio `wm` sample list `Q` */
export const initialCustomerInstallments: CustomerInstallmentCollect[]  = [];

export const initialCustomerPayments: CustomerEstablishmentPayment[]  = [];
