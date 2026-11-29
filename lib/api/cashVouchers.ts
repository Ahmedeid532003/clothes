import { apiFetch } from './client';

export type CashVoucherKind = 'owner_withdrawal' | 'owner_deposit' | 'bank_deposit';

export type CashVoucherDto = {
  id: string;
  code: string;
  kind: CashVoucherKind;
  voucher_date: string;
  party_name: string;
  amount: string;
  channel: 'vault' | 'bank';
  treasury: string | null;
  treasury_name: string;
  bank_account: string | null;
  bank_account_name: string;
  bank_name: string;
  is_wallet_transfer: boolean;
  wallet_name: string;
  is_insta: boolean;
  insta_account: string;
  notes: string;
  status: 'posted' | 'cancelled';
  location_label: string;
  created_by_name: string | null;
  created_at: string | null;
};

export type CashVoucherMeta = {
  treasuries: { id: string; code: string; name_ar: string; kind: string; balance: string }[];
  bank_accounts: { id: string; code: string; name_ar: string; bank_name: string; balance: string }[];
  owners: string[];
};

export type CashVoucherPayload = {
  voucher_date: string;
  party_name?: string;
  amount: string;
  channel?: 'vault' | 'bank';
  treasury?: string;
  bank_account?: string;
  is_wallet_transfer?: boolean;
  wallet_name?: string;
  is_insta?: boolean;
  insta_account?: string;
  notes?: string;
};

export const cashVouchersApi = {
  meta: () => apiFetch<CashVoucherMeta>('/accounting/cash-vouchers/meta/'),
  list: (kind: CashVoucherKind) =>
    apiFetch<CashVoucherDto[]>(`/accounting/cash-vouchers/${kind}/`),
  create: (kind: CashVoucherKind, payload: CashVoucherPayload) =>
    apiFetch<CashVoucherDto>(`/accounting/cash-vouchers/${kind}/`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (kind: CashVoucherKind, id: string, payload: Partial<CashVoucherPayload>) =>
    apiFetch<CashVoucherDto>(`/accounting/cash-vouchers/${kind}/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  remove: (kind: CashVoucherKind, id: string) =>
    apiFetch<void>(`/accounting/cash-vouchers/${kind}/${id}/`, { method: 'DELETE' }),
};

export type CollectionKind = 'individual' | 'establishment';

export type CollectionCustomer = {
  id: string;
  code: string;
  name_ar: string;
  name_en: string;
  phone: string;
  whatsapp: string;
  national_id: string;
  group_name: string;
  type_name: string;
  notes: string;
  previous_balance: string;
  installment_value: string;
  current_balance: string;
};

export type CollectionPaymentRow = {
  method: 'cash' | 'visa' | 'wallet_insta';
  amount: string;
  operation_number?: string;
  notes?: string;
};

export const customerCollectionApi = {
  list: (kind: CollectionKind, q?: string) =>
    apiFetch<CollectionCustomer[]>(
      `/accounting/customer-collection/${kind}/${q ? `?q=${encodeURIComponent(q)}` : ''}`,
    ),
  collect: (kind: CollectionKind, payload: { customer: string; payments: CollectionPaymentRow[] }) =>
    apiFetch<{ codes: string[]; collected: string; customer: CollectionCustomer }>(
      `/accounting/customer-collection/${kind}/`,
      { method: 'POST', body: JSON.stringify(payload) },
    ),
};
