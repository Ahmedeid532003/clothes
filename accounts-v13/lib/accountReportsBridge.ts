import type { CashShiftDto, ExpenseVoucherDto } from '@/lib/api/accounting';
import { studioStatusFromDto, formatShiftDateTime, type StudioShiftStatus } from './shiftStudioBridge';

export type ShiftReportRow = {
  id: string;
  shiftNumber: string;
  user: string;
  branch: string;
  startDate: string;
  endDate: string;
  openingBalance: number;
  cashSales: number;
  visaSales: number;
  creditDownpayments: number;
  installmentCollections: number;
  expenses: number;
  supplierPayments: number;
  bookBalance: number;
  actualBalance: number;
  difference: number;
  status: StudioShiftStatus;
  notes: string;
};

export type ExpenseReportRow = {
  id: string;
  voucherNumber: string;
  date: string;
  category: string;
  branch: string;
  user: string;
  beneficiary: string;
  description: string;
  paymentMethod: 'cash' | 'bank_transfer' | 'cheque' | string;
  paymentAccount: string;
  amount: number;
  taxAmount: number;
};

function n(v: string | number | null | undefined) {
  return Number(v || 0);
}

export function mapShiftToReportRow(s: CashShiftDto, isAr: boolean): ShiftReportRow {
  const code = s.code || '';
  return {
    id: s.id,
    shiftNumber: code.replace(/^SHF-?/i, '') || code,
    user: s.employee_name || '',
    branch: s.branch_name || '',
    startDate: formatShiftDateTime(s.opened_at, isAr),
    endDate: s.closed_at ? formatShiftDateTime(s.closed_at, isAr) : '-',
    openingBalance: n(s.opening_balance),
    cashSales: n(s.sales_cash),
    visaSales: Math.max(0, n(s.sales_total) - n(s.sales_cash) - n(s.sales_credit)),
    // cash_and_down is flattened into sales_cash; keep downpayments column at 0 unless snapshot separates it
    creditDownpayments: 0,
    installmentCollections: n(s.installment_collections),
    expenses: n(s.general_expenses) + n(s.wages),
    supplierPayments: n(s.supplier_payments),
    bookBalance: n(s.expected_balance),
    actualBalance: s.actual_balance == null ? 0 : n(s.actual_balance),
    difference: n(s.difference),
    status: studioStatusFromDto(s),
    notes: s.notes || '',
  };
}

export function mapExpenseToReportRow(v: ExpenseVoucherDto): ExpenseReportRow {
  const method = String(v.payment_method || 'cash').toLowerCase();
  let paymentMethod: ExpenseReportRow['paymentMethod'] = 'cash';
  if (method.includes('bank') || method.includes('transfer') || method === 'bank_transfer') {
    paymentMethod = 'bank_transfer';
  } else if (method.includes('cheque') || method.includes('check') || method.includes('شيك')) {
    paymentMethod = 'cheque';
  } else if (method.includes('cash') || method.includes('نقد') || method === 'treasury') {
    paymentMethod = 'cash';
  } else {
    paymentMethod = method || 'cash';
  }
  return {
    id: v.id,
    voucherNumber: v.code || '',
    date: (v.voucher_date || '').slice(0, 10),
    category: v.expense_type_name || v.expense_type_code || '',
    branch: v.branch_name || '',
    user: v.responsible_name || '',
    beneficiary: v.beneficiary || v.supplier_name || '',
    description: v.notes || '',
    paymentMethod,
    paymentAccount: v.treasury_name || '',
    amount: n(v.total_amount || v.amount),
    taxAmount: n(v.tax_amount),
  };
}

export function branchLabel(b: { name_ar?: string; name_en?: string; name?: string; code?: string }) {
  return String(b.name_ar || b.name_en || b.name || b.code || '').trim();
}
