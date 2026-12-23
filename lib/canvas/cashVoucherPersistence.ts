/**
 * Bridge Studio owner/bank cash voucher tabs ↔ Turso cash vouchers API.
 */
import {
  cashVouchersApi,
  type CashVoucherDto,
  type CashVoucherKind,
  type CashVoucherMeta,
  type CashVoucherPayload,
} from '@/lib/api/cashVouchers';

export type CanvasCashVoucherRow = {
  id: string;
  apiId?: string;
  documentNo: string;
  ownerName: string;
  date: string;
  amount: number;
  depositedTo?: string;
  withdrawnFrom?: string;
  depositType?: 'vault' | 'bank';
  withdrawType?: 'vault' | 'bank';
  bankName?: string;
  treasuryId?: string;
  bankAccountId?: string;
  isWalletTransfer?: boolean;
  selectedWallet?: string;
  isInstaTransfer?: boolean;
  selectedInsta?: string;
  notes?: string;
  source?: string;
};

function channelOf(row: CanvasCashVoucherRow): 'vault' | 'bank' {
  const t = row.depositType || row.withdrawType || row.source;
  return t === 'bank' ? 'bank' : 'vault';
}

export function cashVoucherDtoToCanvas(v: CashVoucherDto): CanvasCashVoucherRow {
  return {
    id: v.id,
    apiId: v.id,
    documentNo: v.code,
    ownerName: v.party_name || '',
    date: v.voucher_date,
    amount: Number(v.amount) || 0,
    depositedTo: v.location_label,
    withdrawnFrom: v.location_label,
    depositType: v.channel,
    withdrawType: v.channel,
    bankName: v.bank_name || v.bank_account_name || '',
    treasuryId: v.treasury || undefined,
    bankAccountId: v.bank_account || undefined,
    isWalletTransfer: v.is_wallet_transfer,
    selectedWallet: v.wallet_name || '',
    isInstaTransfer: v.is_insta,
    selectedInsta: v.insta_account || '',
    notes: v.notes || '',
    source: v.channel,
  };
}

export async function loadCanvasCashVouchers(kind: CashVoucherKind): Promise<CanvasCashVoucherRow[]> {
  const list = await cashVouchersApi.list(kind);
  return (Array.isArray(list) ? list : []).map(cashVoucherDtoToCanvas);
}

export async function loadCashVoucherMeta(): Promise<CashVoucherMeta> {
  return cashVouchersApi.meta();
}

function resolveTreasuryId(meta: CashVoucherMeta, row: CanvasCashVoucherRow): string | undefined {
  if (channelOf(row) !== 'vault') return undefined;
  if (row.treasuryId && meta.treasuries.some((t) => t.id === row.treasuryId)) {
    return row.treasuryId;
  }
  const label = String(row.withdrawnFrom || row.depositedTo || '').trim();
  const byName = meta.treasuries.find((t) => t.name_ar === label || t.code === label);
  return byName?.id || meta.treasuries[0]?.id;
}

function resolveBankAccountId(meta: CashVoucherMeta, row: CanvasCashVoucherRow): string | undefined {
  if (channelOf(row) !== 'bank') return undefined;
  if (row.bankAccountId && meta.bank_accounts.some((b) => b.id === row.bankAccountId)) {
    return row.bankAccountId;
  }
  const name = String(row.bankName || '').trim();
  const hit =
    meta.bank_accounts.find(
      (b) =>
        b.id === name ||
        b.name_ar === name ||
        b.bank_name === name ||
        `${b.bank_name} — ${b.name_ar}` === name ||
        b.name_ar.includes(name),
    ) || meta.bank_accounts[0];
  return hit?.id;
}

export async function persistCanvasCashVoucher(
  kind: CashVoucherKind,
  row: CanvasCashVoucherRow,
  opts: { isNew: boolean },
): Promise<CanvasCashVoucherRow> {
  const meta = await cashVouchersApi.meta();
  const channel = channelOf(row);
  const payload: CashVoucherPayload = {
    voucher_date: row.date || new Date().toISOString().slice(0, 10),
    party_name: String(row.ownerName || row.bankName || '').trim(),
    amount: String(Number(row.amount) || 0),
    channel,
    treasury: resolveTreasuryId(meta, row),
    bank_account: resolveBankAccountId(meta, row),
    is_wallet_transfer: Boolean(row.isWalletTransfer),
    wallet_name: String(row.selectedWallet || ''),
    is_insta: Boolean(row.isInstaTransfer),
    insta_account: String(row.selectedInsta || ''),
    notes: String(row.notes || ''),
  };
  if (!payload.party_name) {
    throw new Error(kind === 'bank_deposit' ? 'اسم البنك مطلوب' : 'اسم المالك مطلوب');
  }
  if (!Number(payload.amount)) throw new Error('المبلغ مطلوب');

  if (opts.isNew || !row.apiId) {
    const created = await cashVouchersApi.create(kind, payload);
    return cashVoucherDtoToCanvas(created);
  }
  const updated = await cashVouchersApi.update(kind, String(row.apiId), payload);
  return cashVoucherDtoToCanvas(updated);
}

export async function removeCanvasCashVoucher(kind: CashVoucherKind, row: CanvasCashVoucherRow): Promise<void> {
  const id = row.apiId || (String(row.id || '').length >= 30 ? row.id : '');
  if (!id) return;
  await cashVouchersApi.remove(kind, id);
}
