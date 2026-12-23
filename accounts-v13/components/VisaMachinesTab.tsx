/**
 * ماكينات الفيزا — مطابقة Studio (جدول + مودال) + ربط Turso عبر card-accounts API.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { CreditCard } from 'lucide-react';
import { StudioLedgerTab, type StudioLedgerConfig } from './StudioLedgerTab';
import type { Movement } from './AccountMovementModal';
import {
  bankAccountsApi,
  cardAccountsApi,
  cardNetworksApi,
  type CardAccountDto,
} from '@/lib/api/banking';
import { fetchBranches } from '@/lib/api/branches';
import { whenCanvasAuthReady } from '@/lib/canvas/waitAuth';

type Lang = 'ar' | 'en';

type VisaMachine = {
  id: string;
  machineName: string;
  bankAccount: string;
  branch: string;
  employeeName: string;
  balance: number;
  networkId?: string;
  [key: string]: unknown;
};

type SelectOpt = { value: string; labelAr: string; labelEn: string };

function bankLabel(a: { bank_name?: string; account_number?: string; name_ar?: string }): string {
  const bank = (a.bank_name || '').trim();
  const num = (a.account_number || a.name_ar || '').trim();
  if (bank && num) return `${bank} - ${num}`;
  return bank || num || '—';
}

function dtoToRow(d: CardAccountDto): VisaMachine {
  return {
    id: d.id,
    machineName: d.name_ar || d.name_en || d.code,
    bankAccount: d.bank_account,
    branch: d.branch_name || '',
    employeeName: d.employee_name || '',
    balance: Number(d.current_balance || d.opening_balance || 0),
    networkId: d.card_network,
  };
}

async function ensureCardNetworkId(): Promise<string> {
  const nets = await cardNetworksApi.list().catch(() => []);
  if (Array.isArray(nets) && nets[0]?.id) return nets[0].id;
  const created = await cardNetworksApi.create({
    name_ar: 'شبكة بطاقات',
    name_en: 'Card network',
    is_active: true,
  });
  return created.id;
}

async function loadVisaMachines(): Promise<VisaMachine[]> {
  const rows = await cardAccountsApi.list();
  return (Array.isArray(rows) ? rows : [])
    .filter((r) => r?.is_active !== false)
    .map(dtoToRow);
}

async function persistVisaMachine(row: VisaMachine, isNew: boolean): Promise<VisaMachine> {
  const name = String(row.machineName || '').trim();
  if (!name) throw new Error('اسم الماكينة مطلوب');
  const bankAccountId = String(row.bankAccount || '').trim();
  if (!bankAccountId) throw new Error('الحساب البنكي المرتبط مطلوب');
  const networkId = (row.networkId as string) || (await ensureCardNetworkId());
  const payload = {
    name_ar: name,
    name_en: name,
    card_network: networkId,
    bank_account: bankAccountId,
    branch_name: String(row.branch || '').trim(),
    employee_name: String(row.employeeName || '').trim(),
    is_active: true,
  };
  const uuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(row.id);
  const saved =
    isNew || !uuid
      ? await cardAccountsApi.create({ ...payload, opening_balance: '0' })
      : await cardAccountsApi.update(row.id, payload);
  return dtoToRow(saved);
}

async function deleteVisaMachine(id: string): Promise<void> {
  const uuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
  if (!uuid) return;
  await cardAccountsApi.remove(id);
}

function buildMovements(_machine: VisaMachine, _isAr: boolean): Movement[] {
  return [];
}

function buildConfig(
  bankOpts: SelectOpt[],
  branchOpts: SelectOpt[],
): StudioLedgerConfig<VisaMachine> {
  return {
    icon: CreditCard,
    titleAr: 'ماكينات الفيزا',
    titleEn: 'Visa Machines',
    subtitleAr: 'إدارة ماكينات نقاط البيع POS والحسابات البنكية المرتبطة بها',
    subtitleEn: 'Manage POS machines and linked bank accounts',
    addLabelAr: 'اضافه ماكينه فيزا',
    addLabelEn: 'Add Visa Machine',
    editTitleAr: 'تعديل بيانات ماكينة الفيزا',
    editTitleEn: 'Edit Visa Machine',
    addTitleAr: 'إضافة ماكينة فيزا جديدة',
    addTitleEn: 'Add New Visa Machine',
    emptyAr: 'لا توجد ماكينات فيزا مسجلة',
    emptyEn: 'No Visa machines found',
    deleteConfirmAr: 'هل أنت متأكد من حذف ماكينة الفيزا؟',
    deleteConfirmEn: 'Are you sure you want to delete this Visa machine?',
    savedAddAr: 'تم إضافة ماكينة فيزا جديدة بنجاح',
    savedAddEn: 'New Visa machine added successfully',
    savedEditAr: 'تم تعديل بيانات الماكينة بنجاح',
    savedEditEn: 'Visa machine updated successfully',
    movementLabelAr: 'عرض حركة الماكينة',
    movementLabelEn: 'View Machine Movement',
    movementTitleAr: 'تفاصيل حركة ماكينة الفيزا',
    movementTitleEn: 'Visa Machine Movement Details',
    cardTitleKey: 'machineName',
    idPrefix: 'POS',
    initialRows: [],
    buildMovements,
    loadRows: loadVisaMachines,
    persistRow: persistVisaMachine,
    deleteRow: deleteVisaMachine,
    fields: [
      {
        key: 'machineName',
        labelAr: 'اسم الماكينة',
        labelEn: 'Machine Name',
        kind: 'text',
        required: true,
        placeholderAr: 'مثال: ماكينة البنك الأهلي - كاشير 1',
        placeholderEn: 'e.g. NBE POS - Cashier 1',
      },
      {
        key: 'bankAccount',
        labelAr: 'الحساب البنكي المرتبط',
        labelEn: 'Linked Bank Account',
        kind: 'select',
        required: true,
        options:
          bankOpts.length > 0
            ? bankOpts
            : [{ value: '', labelAr: 'لا توجد حسابات', labelEn: 'No accounts' }],
      },
      {
        key: 'branch',
        labelAr: 'الفرع',
        labelEn: 'Branch',
        kind: 'select',
        options:
          branchOpts.length > 0
            ? branchOpts
            : [{ value: '', labelAr: 'لا توجد فروع', labelEn: 'No branches' }],
      },
      {
        key: 'employeeName',
        labelAr: 'اسم الموظف المسؤول',
        labelEn: 'Responsible Employee',
        kind: 'text',
        placeholderAr: 'مثال: أحمد محمود',
        placeholderEn: 'e.g. Ahmed Mahmoud',
      },
      {
        key: 'balance',
        labelAr: 'الرصيد الحالي',
        labelEn: 'Current Balance',
        kind: 'number',
        balance: true,
        filterable: false,
        searchable: false,
        tableOnly: true,
      },
    ],
  };
}

export function VisaMachinesTab({ lang }: { lang: Lang }) {
  const [bankOpts, setBankOpts] = useState<SelectOpt[]>([]);
  const [branchOpts, setBranchOpts] = useState<SelectOpt[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const [accounts, branches] = await Promise.all([
          bankAccountsApi.list().catch(() => []),
          fetchBranches().catch(() => []),
        ]);
        if (cancelled) return;
        setBankOpts(
          (Array.isArray(accounts) ? accounts : [])
            .filter((a) => a.is_active !== false)
            .map((a) => {
              const label = bankLabel(a);
              return { value: a.id, labelAr: label, labelEn: label };
            }),
        );
        setBranchOpts(
          (Array.isArray(branches) ? branches : [])
            .filter((b) => b.is_active !== false)
            .map((b) => ({
              value: b.name_ar || b.name_en || b.id,
              labelAr: b.name_ar || b.name_en || b.id,
              labelEn: b.name_en || b.name_ar || b.id,
            })),
        );
      } finally {
        if (!cancelled) setReady(true);
      }
    };
    const stop = whenCanvasAuthReady('mahaly-accounts-auth-ready', () => {
      void run();
    });
    return () => {
      cancelled = true;
      stop();
    };
  }, []);

  const config = useMemo(
    () => buildConfig(bankOpts, branchOpts),
    [bankOpts, branchOpts],
  );

  if (!ready) {
    return (
      <div className="p-8 text-center text-sm font-bold text-slate-500 font-[Cairo]">
        {lang === 'ar' ? 'جاري تحميل ماكينات الفيزا…' : 'Loading Visa machines…'}
      </div>
    );
  }

  return (
    <StudioLedgerTab
      key={`visa-${bankOpts.length}-${branchOpts.length}`}
      lang={lang}
      config={config}
    />
  );
}

export function VisaMachinesCategoryTab({ lang }: { lang: Lang }) {
  return <VisaMachinesTab lang={lang} />;
}
