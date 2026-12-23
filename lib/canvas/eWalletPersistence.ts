/**
 * Bridge Studio e-wallets tab ↔ Turso banking e-wallet API.
 */
import {
  walletProvidersApi,
  eWalletsApi,
  type EWalletAccountDto,
  type EWalletProviderDto,
} from '@/lib/api/banking';

export type CanvasEWallet = {
  id: string;
  apiId?: string;
  /** wallet | insta — اسم مزود الدفع في الواجهة */
  providerName: string;
  walletNumber: string;
  employeeName: string;
  balance: number;
  providerId?: string;
  bankAccountId?: string | null;
  bankAccountLabel?: string;
};

function methodFromProviderName(name: string): 'wallet' | 'insta' {
  const n = String(name || '').trim().toLowerCase();
  if (n === 'insta' || n === 'instapay' || n.includes('insta') || n.includes('انستا')) {
    return 'insta';
  }
  return 'wallet';
}

export function eWalletDtoToCanvas(a: EWalletAccountDto): CanvasEWallet {
  const providerName = a.provider_name || a.name_ar || '';
  const method = methodFromProviderName(providerName);
  const bankLabel = a.bank_account_label || a.bank_account_name || '';
  return {
    id: a.id,
    apiId: a.id,
    providerName: method === 'insta' ? 'insta' : 'wallet',
    walletNumber: a.wallet_number || '',
    employeeName: a.responsible_name || '',
    balance: Number(a.current_balance) || 0,
    providerId: a.provider,
    bankAccountId: a.bank_account || null,
    bankAccountLabel: bankLabel,
  };
}

export async function loadCanvasEWallets(): Promise<CanvasEWallet[]> {
  const list = await eWalletsApi.list();
  return (Array.isArray(list) ? list : [])
    .filter((a) => a?.is_active !== false)
    .map(eWalletDtoToCanvas);
}

async function ensureProviderId(
  method: string,
  providers: EWalletProviderDto[],
): Promise<string> {
  const methodKey = methodFromProviderName(method);
  const wantAr = methodKey === 'insta' ? 'انستا' : 'محفظة الكترونية';
  const wantEn = methodKey === 'insta' ? 'InstaPay' : 'E-Wallet';
  const hit = providers.find((p) => {
    const n = `${p.name_ar || ''} ${p.name_en || ''}`.toLowerCase();
    if (methodKey === 'insta') return n.includes('insta') || (p.name_ar || '').includes('انستا');
    return (
      (p.name_ar || '').includes('محفظة') ||
      n.includes('wallet') ||
      n.includes('e-wallet') ||
      p.name_ar === wantAr
    );
  });
  if (hit) return hit.id;
  const created = await walletProvidersApi.create({
    name_ar: wantAr,
    name_en: wantEn,
    is_active: true,
  });
  return created.id;
}

export async function persistCanvasEWallet(
  row: CanvasEWallet,
  opts: { isNew: boolean },
): Promise<CanvasEWallet> {
  const providers = await walletProvidersApi.list().catch(() => [] as EWalletProviderDto[]);
  const providerId =
    row.providerId || (await ensureProviderId(row.providerName, Array.isArray(providers) ? providers : []));
  const method = methodFromProviderName(row.providerName);
  const displayName = method === 'insta' ? 'انستا' : 'محفظة الكترونية';
  const linkedBank = row.bankAccountId || null;
  const payload: Record<string, unknown> = {
    provider: providerId,
    name_ar: displayName,
    name_en: method === 'insta' ? 'InstaPay' : 'E-Wallet',
    wallet_number: String(row.walletNumber || '').trim(),
    responsible_name: linkedBank ? '' : String(row.employeeName || '').trim(),
    bank_account: linkedBank,
    notes: linkedBank
      ? ''
      : String(row.employeeName || '').trim()
        ? `employee:${String(row.employeeName).trim()}`
        : '',
    is_active: true,
  };
  if (!payload.wallet_number) throw new Error('رقم المحفظة مطلوب');

  if (opts.isNew || !row.apiId) {
    payload.opening_balance = String(Number(row.balance) || 0);
    const created = await eWalletsApi.create(payload);
    return eWalletDtoToCanvas(created);
  }
  const updated = await eWalletsApi.update(String(row.apiId), payload);
  return eWalletDtoToCanvas(updated);
}

export async function removeCanvasEWallet(row: CanvasEWallet): Promise<void> {
  const id = row.apiId || (String(row.id || '').length >= 30 ? row.id : '');
  if (!id) return;
  await eWalletsApi.remove(id);
}
