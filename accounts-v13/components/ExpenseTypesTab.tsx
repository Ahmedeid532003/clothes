import React from 'react';
import { Tags } from 'lucide-react';
import { StudioLedgerTab, type StudioLedgerConfig } from './StudioLedgerTab';
import type { Movement } from './AccountMovementModal';
import { expenseTypesApi, type ExpenseTypeDto } from '@/lib/api/accounting';

type Lang = 'ar' | 'en';

type ExpenseType = {
  id: string;
  typeName: string;
  code: string;
  employeeName: string;
  balance: number;
  [key: string]: unknown;
};

const INITIAL: ExpenseType[] = [];

function buildMovements(_row: ExpenseType, _isAr: boolean): Movement[] {
  return [];
}

function dtoToRow(d: ExpenseTypeDto): ExpenseType {
  return {
    id: d.id,
    typeName: d.name_ar || d.name_en || d.code,
    code: d.code,
    employeeName: '',
    balance: Number((d as { balance?: string | number }).balance || 0),
  };
}

async function loadExpenseTypes(): Promise<ExpenseType[]> {
  const rows = await expenseTypesApi.list();
  return (Array.isArray(rows) ? rows : [])
    .filter((r) => r?.is_active !== false)
    .map(dtoToRow);
}

async function persistExpenseType(row: ExpenseType, isNew: boolean): Promise<ExpenseType> {
  const name = String(row.typeName || '').trim();
  if (!name) throw new Error('اسم نوع المصروف مطلوب');
  const payload = {
    name_ar: name,
    name_en: name,
    code: String(row.code || '').trim() || undefined,
    is_active: true,
  };
  const uuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(row.id);
  const saved =
    isNew || !uuid
      ? await expenseTypesApi.create(payload)
      : await expenseTypesApi.update(row.id, payload);
  return dtoToRow(saved);
}

async function deleteExpenseType(id: string): Promise<void> {
  const uuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
  if (!uuid) return;
  await expenseTypesApi.remove(id);
}

const config: StudioLedgerConfig<ExpenseType> = {
  icon: Tags,
  titleAr: 'أنواع المصروفات',
  titleEn: 'Expense Types',
  subtitleAr: 'تصنيف أنواع المصروفات العامة ومتابعة إجمالياتها',
  subtitleEn: 'Classify general expense types and track totals',
  addLabelAr: 'اضافه نوع مصروف',
  addLabelEn: 'Add Expense Type',
  editTitleAr: 'تعديل بيانات نوع المصروف',
  editTitleEn: 'Edit Expense Type',
  addTitleAr: 'إضافة نوع مصروف جديد',
  addTitleEn: 'Add New Expense Type',
  emptyAr: 'لا توجد أنواع مصروفات مسجلة',
  emptyEn: 'No expense types found',
  deleteConfirmAr: 'هل أنت متأكد من حذف نوع المصروف؟',
  deleteConfirmEn: 'Are you sure you want to delete this expense type?',
  savedAddAr: 'تم إضافة نوع مصروف جديد بنجاح',
  savedAddEn: 'New expense type added successfully',
  savedEditAr: 'تم تعديل نوع المصروف بنجاح',
  savedEditEn: 'Expense type updated successfully',
  movementLabelAr: 'عرض حركة المصروف',
  movementLabelEn: 'View Expense Movement',
  movementTitleAr: 'تفاصيل حركة نوع المصروف',
  movementTitleEn: 'Expense Type Movement Details',
  cardTitleKey: 'typeName',
  idPrefix: 'EXP',
  initialRows: INITIAL,
  buildMovements,
  loadRows: loadExpenseTypes,
  persistRow: persistExpenseType,
  deleteRow: deleteExpenseType,
  suggestCode: async () => {
    const r = await expenseTypesApi.nextCode({});
    return r?.code || '';
  },
  fields: [
    {
      key: 'code',
      labelAr: 'كود المصروف',
      labelEn: 'Expense Code',
      kind: 'text',
      mono: true,
      placeholderAr: 'يتولد تلقائياً ويمكن تعديله',
      placeholderEn: 'Auto-generated, editable',
    },
    {
      key: 'typeName',
      labelAr: 'اسم نوع المصروف',
      labelEn: 'Expense Type Name',
      kind: 'text',
      required: true,
      placeholderAr: 'مثال: مصاريف شحن بضائع',
      placeholderEn: 'e.g. Shipping Expenses',
    },
    {
      key: 'employeeName',
      labelAr: 'اسم الموظف',
      labelEn: 'Employee Name',
      kind: 'text',
      placeholderAr: 'مثال: أحمد محمود',
      placeholderEn: 'e.g. Ahmed Mahmoud',
    },
    {
      key: 'balance',
      labelAr: 'إجمالي المصروفات',
      labelEn: 'Total Spent',
      kind: 'number',
      balance: true,
      filterable: false,
      searchable: false,
      tableOnly: true,
    },
  ],
};

export function ExpenseTypesTab({ lang }: { lang: Lang }) {
  return <StudioLedgerTab lang={lang} config={config} />;
}

export function ExpenseTypesCategoryTab({ lang }: { lang: Lang }) {
  return <ExpenseTypesTab lang={lang} />;
}
