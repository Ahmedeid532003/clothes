/**
 * Bridge Studio bank accounts tab ↔ Turso banking API.
 */
import { bankAccountsApi, banksApi, type BankAccountDto, type BankDto } from '@/lib/api/banking';

export type CanvasBankAccount = {
  id: string;
  apiId?: string;
  bankName: string;
  accountNumber: string;
  iban: string;
  employeeName: string;
  balance: number;
  bankId?: string;
};

export function bankAccountDtoToCanvas(a: BankAccountDto): CanvasBankAccount {
  return {
    id: a.id,
    apiId: a.id,
    bankName: a.bank_name || a.name_ar || '',
    accountNumber: a.account_number || '',
    iban: '',
    employeeName: a.notes || '',
    balance: Number(a.current_balance) || 0,
    bankId: a.bank,
  };
}

export async function loadCanvasBankAccounts(): Promise<CanvasBankAccount[]> {
  const list = await bankAccountsApi.list();
  return (Array.isArray(list) ? list : []).map(bankAccountDtoToCanvas);
}

async function ensureBankId(bankName: string, banks: BankDto[]): Promise<string> {
  const name = String(bankName || '').trim();
  if (!name) throw new Error('اسم البنك مطلوب');
  const hit = banks.find((b) => b.name_ar === name || b.name_en === name);
  if (hit) return hit.id;
  const created = await banksApi.create({ name_ar: name, name_en: name });
  return created.id;
}

export async function persistCanvasBankAccount(
  row: CanvasBankAccount,
  opts: { isNew: boolean },
): Promise<CanvasBankAccount> {
  const banks = await banksApi.list();
  const bankId = row.bankId || (await ensureBankId(row.bankName, banks));
  const payload = {
    bank: bankId,
    name_ar: String(row.bankName || row.accountNumber || 'حساب بنكي').trim(),
    name_en: String(row.bankName || row.accountNumber || 'Bank account').trim(),
    account_number: String(row.accountNumber || '').trim(),
    opening_balance: opts.isNew ? String(Number(row.balance) || 0) : undefined,
    notes: String(row.employeeName || '').trim(),
  };
  if (!payload.account_number) throw new Error('رقم الحساب مطلوب');

  if (opts.isNew || !row.apiId) {
    const created = await bankAccountsApi.create(payload);
    return bankAccountDtoToCanvas(created);
  }
  const updated = await bankAccountsApi.update(String(row.apiId), payload);
  return bankAccountDtoToCanvas(updated);
}

export async function removeCanvasBankAccount(row: CanvasBankAccount): Promise<void> {
  const id = row.apiId || (String(row.id || '').length >= 30 ? row.id : '');
  if (!id) return;
  await bankAccountsApi.remove(id);
}
