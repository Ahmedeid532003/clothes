/**
 * Bridge Studio accounts/vouchers canvases ↔ accounting API.
 */
import {
  chartOfAccountsApi,
  journalEntriesApi,
  financialReportsApi,
  expenseVouchersApi,
  expenseTypesApi,
  treasuriesApi,
  type ChartAccountDto,
  type JournalEntryDto,
  type ExpenseVoucherDto,
  type ExpenseVoucherPayload,
} from '@/lib/api/accounting';
import {
  createSupplierPayment,
  fetchSupplierPayments,
  type SupplierPaymentDto,
} from '@/lib/api/suppliers';
import { fetchSuppliers } from '@/lib/api/inventory';

export type CanvasCoaAccount = {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  parentId: string | null;
  type: string;
  nature: string;
  level: number;
  isLeaf: boolean;
  balance: number;
  currency: string;
  costCenterAllowed: boolean;
  status: 'active' | 'inactive';
  description: string;
  debitTurnover: number;
  creditTurnover: number;
};

export function chartDtoToCanvas(a: ChartAccountDto): CanvasCoaAccount {
  return {
    id: a.id,
    code: a.code,
    nameAr: a.name_ar,
    nameEn: a.name_en || a.name_ar,
    parentId: a.parent,
    type: a.account_type || 'asset',
    nature: a.account_type === 'liability' || a.account_type === 'equity' || a.account_type === 'revenue'
      ? 'credit'
      : 'debit',
    level: a.level || 1,
    isLeaf: (a.children_count || 0) === 0,
    balance: 0,
    currency: 'EGP',
    costCenterAllowed: Boolean(a.cost_center),
    status: a.is_active ? 'active' : 'inactive',
    description: '',
    debitTurnover: 0,
    creditTurnover: 0,
  };
}

export async function loadChartOfAccounts(): Promise<CanvasCoaAccount[]> {
  const rows = await chartOfAccountsApi.list();
  return rows.map(chartDtoToCanvas);
}

export async function persistChartAccount(
  row: CanvasCoaAccount,
  isNew: boolean,
): Promise<CanvasCoaAccount> {
  const payload: Record<string, unknown> = {
    code: row.code,
    name_ar: row.nameAr,
    name_en: row.nameEn || row.nameAr,
    account_type: row.type,
    parent: row.parentId || null,
    is_active: row.status !== 'inactive',
  };
  if (isNew || !row.id || String(row.id).startsWith('ACC-')) {
    const created = await chartOfAccountsApi.create(payload);
    return chartDtoToCanvas(created);
  }
  const updated = await chartOfAccountsApi.update(String(row.id), payload);
  return chartDtoToCanvas(updated);
}

export async function removeChartAccount(id: string): Promise<void> {
  if (!id || String(id).startsWith('ACC-')) return;
  await chartOfAccountsApi.remove(id);
}

export type CanvasJournalEntry = {
  id: string;
  entryNumber: string;
  date: string;
  branch: string;
  entryType: string;
  referenceNo: string;
  description: string;
  createdBy: string;
  status: 'posted' | 'draft';
  totalAmount: number;
  lines: Array<{
    id: string;
    accountCode: string;
    accountName: string;
    lineMemo: string;
    debit: number;
    credit: number;
    glAccountId?: string;
  }>;
};

export function journalDtoToCanvas(j: JournalEntryDto): CanvasJournalEntry {
  return {
    id: j.id,
    entryNumber: j.code,
    date: j.entry_date,
    branch: '',
    entryType: j.entry_kind || 'manual',
    referenceNo: '',
    description: j.description || '',
    createdBy: '',
    status: j.status === 'posted' ? 'posted' : 'draft',
    totalAmount: Math.max(Number(j.total_debit) || 0, Number(j.total_credit) || 0),
    lines: (j.lines || []).map((l) => ({
      id: l.id,
      accountCode: l.gl_account_code,
      accountName: l.gl_account_name,
      lineMemo: l.memo || '',
      debit: Number(l.debit) || 0,
      credit: Number(l.credit) || 0,
      glAccountId: l.gl_account,
    })),
  };
}

export async function loadJournalEntries(): Promise<CanvasJournalEntry[]> {
  const rows = await journalEntriesApi.list();
  return rows.map(journalDtoToCanvas);
}

export async function persistJournalEntry(
  entry: CanvasJournalEntry,
  status: 'draft' | 'posted',
): Promise<CanvasJournalEntry> {
  const accounts = await chartOfAccountsApi.list();
  const lines = entry.lines
    .filter((l) => (Number(l.debit) || 0) > 0 || (Number(l.credit) || 0) > 0)
    .map((l) => {
      const hit =
        accounts.find((a) => a.id === l.glAccountId) ||
        accounts.find((a) => a.code === l.accountCode);
      if (!hit) throw new Error(`حساب غير معروف: ${l.accountCode || l.accountName}`);
      return {
        gl_account: hit.id,
        debit: String(Number(l.debit) || 0),
        credit: String(Number(l.credit) || 0),
        memo: l.lineMemo || '',
      };
    });
  if (lines.length < 2) throw new Error('القيد يحتاج سطرين على الأقل');

  const payload = {
    entry_date: entry.date,
    description: entry.description,
    lines,
  };
  const persisted =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      String(entry.id || '').trim(),
    );
  let saved = persisted
    ? await journalEntriesApi.update(entry.id, payload)
    : await journalEntriesApi.create(payload);
  if (status === 'posted' && saved.status !== 'posted') {
    saved = await journalEntriesApi.post(saved.id);
  }
  return journalDtoToCanvas(saved);
}

export async function postJournalEntry(id: string): Promise<CanvasJournalEntry> {
  const posted = await journalEntriesApi.post(id);
  return journalDtoToCanvas(posted);
}

export async function removeJournalEntry(id: string): Promise<void> {
  if (!id || String(id).startsWith('JE-')) return;
  await journalEntriesApi.remove(id);
}

export async function fetchTrialBalanceReport(params?: {
  as_of?: string;
  from_date?: string;
  to_date?: string;
}) {
  return financialReportsApi.trialBalance(params || {});
}

export async function fetchIncomeStatementReport(params: {
  from_date: string;
  to_date: string;
}) {
  return financialReportsApi.incomeStatement(params);
}

export async function fetchGeneralLedgerReport(params: {
  account: string;
  from_date: string;
  to_date: string;
}) {
  return financialReportsApi.generalLedger(params);
}

export function expenseVoucherToCanvas(v: ExpenseVoucherDto) {
  return {
    id: v.id,
    apiId: v.id,
    docNo: v.code,
    type: v.expense_type_name,
    expenseTypeId: v.expense_type,
    amount: Number(v.amount) || 0,
    date: v.voucher_date,
    user: (v as { created_by_name?: string }).created_by_name || v.responsible_name || '',
    notes: v.notes || '',
    status: v.status,
    treasuryId: v.treasury,
    branchId: v.branch,
    branchName: v.branch_name || '',
  };
}

export async function loadExpenseVouchers() {
  const rows = await expenseVouchersApi.list();
  return rows.map(expenseVoucherToCanvas);
}

export async function persistExpenseVoucher(row: Record<string, any>): Promise<Record<string, any>> {
  let types = await expenseTypesApi.list().catch(() => [] as Awaited<ReturnType<typeof expenseTypesApi.list>>);
  if (!Array.isArray(types) || types.length === 0) {
    // يعيد الـ GET البذور الافتراضية إن كانت القائمة فارغة
    types = await expenseTypesApi.list().catch(() => [] as Awaited<ReturnType<typeof expenseTypesApi.list>>);
  }
  const treasuries = await treasuriesApi.list();
  const wanted = String(row.type || '').trim();
  let typeId =
    row.expenseTypeId ||
    types.find((t) => t.name_ar === wanted || t.name_en === wanted)?.id ||
    '';
  if (!typeId && wanted) {
    try {
      const createdType = await expenseTypesApi.create({
        name_ar: wanted,
        name_en: wanted,
      });
      typeId = createdType.id;
      types = [...types, createdType];
    } catch {
      typeId = types[0]?.id || '';
    }
  }
  if (!typeId) typeId = types[0]?.id || '';
  const treasuryId = row.treasuryId || treasuries[0]?.id;
  if (!typeId) throw new Error('لا يوجد نوع مصروف — أضف أنواعاً من تصنيفات الحسابات أولاً');
  if (!treasuryId) throw new Error('لا توجد خزينة');
  const branchId =
    row.branchId ||
    (typeof localStorage !== 'undefined' ? localStorage.getItem('active_branch_id') : null) ||
    undefined;
  const payload: ExpenseVoucherPayload = {
    expense_type: typeId,
    amount: String(Number(row.amount) || 0),
    voucher_date: row.date || new Date().toISOString().slice(0, 10),
    treasury: treasuryId,
    branch: branchId || null,
    notes: String(row.notes || ''),
    approve: true,
    post: true,
  };
  const created = await expenseVouchersApi.create(payload);
  return expenseVoucherToCanvas(created);
}

export async function removeCanvasExpenseVoucher(id: string): Promise<void> {
  if (!id || id.startsWith('tmp-')) return;
  await expenseVouchersApi.cancel(id);
}

export function supplierPaymentToCanvas(p: SupplierPaymentDto) {
  return {
    id: p.id,
    apiId: p.id,
    code: p.code,
    supplierId: p.supplier,
    supplierName: p.supplier_name,
    amount: Number(p.amount) || 0,
    paymentDate: p.payment_date,
    paymentMethod: p.payment_method,
    status: p.status,
    notes: p.notes || '',
    createdByName: p.created_by_name || '',
  };
}

export async function loadSupplierPaymentNotes() {
  const rows = await fetchSupplierPayments();
  return rows
    .filter((p) => !String(p.notes || '').startsWith('[SUPPLIER_DISCOUNT]'))
    .map(supplierPaymentToCanvas);
}

const DN_PREFIX = '[SUPPLIER_DISCOUNT]';

export async function persistSupplierPaymentNote(row: Record<string, any>) {
  let supplierId = String(row.supplierId || row.supplier || '').trim();
  if (!supplierId || supplierId.length < 30) {
    const suppliers = await fetchSuppliers();
    const name = String(row.supplierName || '').trim();
    const hit = suppliers.find((s) => s.name_ar === name || s.name_en === name || s.code === supplierId);
    if (!hit) throw new Error('حدد مورداً صالحاً');
    supplierId = hit.id;
  }
  const created = await createSupplierPayment({
    supplier: supplierId,
    amount: Number(row.amount) || 0,
    payment_date: row.paymentDate || new Date().toISOString().slice(0, 10),
    payment_method: (row.paymentMethod as any) || 'cash',
    notes: String(row.notes || ''),
    approve: true,
  });
  return supplierPaymentToCanvas(created);
}

function parseDiscountNotes(raw: string) {
  const text = String(raw || '');
  if (!text.startsWith(DN_PREFIX)) return null;
  const rest = text.slice(DN_PREFIX.length).trim();
  const seasonMatch = rest.match(/season=([^|]*)/);
  const notesMatch = rest.match(/notes=([\s\S]*)/);
  return {
    season: (seasonMatch?.[1] || '').trim(),
    notes: (notesMatch?.[1] || '').trim(),
  };
}

export async function loadSupplierDiscountNotes() {
  const rows = await fetchSupplierPayments();
  return rows
    .map((p) => {
      const parsed = parseDiscountNotes(p.notes || '');
      if (!parsed) return null;
      return {
        id: p.id,
        documentNo: p.code,
        supplierName: p.supplier_name,
        supplierId: p.supplier,
        discountValue: Number(p.amount) || 0,
        season: parsed.season,
        date: p.payment_date,
        notes: parsed.notes,
      };
    })
    .filter(Boolean) as Array<{
    id: string;
    documentNo: string;
    supplierName: string;
    supplierId: string;
    discountValue: number;
    season: string;
    date: string;
    notes: string;
  }>;
}

export async function persistSupplierDiscountNote(row: Record<string, any>) {
  let supplierId = String(row.supplierId || row.supplier || '').trim();
  if (!supplierId || supplierId.length < 30) {
    const suppliers = await fetchSuppliers();
    const name = String(row.supplierName || '').trim();
    const hit = suppliers.find((s) => s.name_ar === name || s.name_en === name || s.code === supplierId);
    if (!hit) throw new Error('حدد مورداً صالحاً');
    supplierId = hit.id;
  }
  const season = String(row.season || '').trim();
  const notes = String(row.notes || '').trim();
  const paymentDate =
    String(row.date || row.paymentDate || new Date().toISOString().slice(0, 10)).slice(0, 10);

  // Discount notes are stored as supplier payments with other_papers (no treasury cash out).
  // Paper sync requires cheque number + bank account + due date — fill defaults for testing/ops.
  const { bankAccountsApi } = await import('@/lib/api/banking');
  const accounts = await bankAccountsApi.list().catch(() => []);
  const bankAccountId = String(
    row.paperBankAccount || row.paper_bank_account || accounts[0]?.id || '',
  ).trim();
  if (!bankAccountId) {
    throw new Error('لا يوجد حساب بنكي في النظام — أضف حساباً بنكيّاً أولاً من الحسابات');
  }
  const paperNumber = String(
    row.paperChequeNumber ||
      row.paper_cheque_number ||
      row.documentNo ||
      `DN-${Date.now().toString().slice(-8)}`,
  ).trim();

  const created = await createSupplierPayment({
    supplier: supplierId,
    amount: Number(row.discountValue ?? row.amount) || 0,
    payment_date: paymentDate,
    payment_method: 'other_papers',
    notes: `${DN_PREFIX} season=${season}|notes=${notes}`,
    paper_cheque_number: paperNumber,
    paper_bank_account: bankAccountId,
    paper_due_date: String(row.paperDueDate || row.paper_due_date || paymentDate).slice(0, 10),
    approve: true,
  });
  return {
    id: created.id,
    documentNo: created.code,
    supplierName: created.supplier_name,
    supplierId: created.supplier,
    discountValue: Number(created.amount) || 0,
    season,
    date: created.payment_date,
    notes,
  };
}
