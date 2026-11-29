import React from 'react';
import { Tags } from 'lucide-react';
import { StudioLedgerTab, type StudioLedgerConfig } from './StudioLedgerTab';
import type { Movement } from './AccountMovementModal';

type Lang = 'ar' | 'en';

type ExpenseType = {
  id: string;
  typeName: string;
  code: string;
  employeeName: string;
  balance: number;
  [key: string]: unknown;
};

const INITIAL: ExpenseType[] = [
  { id: 'EXP1', typeName: 'مصاريف شحن بضائع', code: 'EXP-101', employeeName: 'أحمد محمود', balance: 12500 },
  { id: 'EXP2', typeName: 'فاتوره نت وهاتف', code: 'EXP-102', employeeName: 'سارة خالد', balance: 3400 },
  { id: 'EXP3', typeName: 'فاتوره الكهرباء والمياه', code: 'EXP-103', employeeName: 'محمد عادل', balance: 8900 },
  { id: 'EXP4', typeName: 'إيجار المحل والفروع', code: 'EXP-104', employeeName: 'منى عبد الرحمن', balance: 45000 },
  { id: 'EXP5', typeName: 'أدوات مكتبية ومطبوعات', code: 'EXP-105', employeeName: 'خالد عبد الله', balance: 1850 },
];

function buildMovements(row: ExpenseType, isAr: boolean): Movement[] {
  return [
    {
      id: 'em1',
      date: '2026-10-01',
      docNo: 'EXP-2026-010',
      docType: isAr ? 'إذن صرف مصروف' : 'Expense Payment Voucher',
      statement: isAr
        ? `صرف قيمة فاتورة مصروف (${row.typeName})`
        : `Payment voucher for (${row.typeName})`,
      party: isAr ? 'شركة الشحن السريع' : 'Express Shipping Co.',
      type: 'out',
      amount: 4200,
      branch: 'cairo',
    },
    {
      id: 'em2',
      date: '2026-10-04',
      docNo: 'EXP-2026-025',
      docType: isAr ? 'إذن صرف مصروف' : 'Expense Payment Voucher',
      statement: isAr ? 'سداد مصروفات تشغيلية وخدمية' : 'Operational and service expense payment',
      party: isAr ? 'مورد خدمات عامة' : 'General Service Provider',
      type: 'out',
      amount: 3100,
      branch: 'cairo',
    },
    {
      id: 'em3',
      date: '2026-10-06',
      docNo: 'REV-2026-101',
      docType: isAr ? 'استرداد / تسوية مصروف' : 'Expense Refund/Adjustment',
      statement: isAr
        ? 'إعادة تسوية وجزء مسترد من قيمة المصروف'
        : 'Expense refund adjustment',
      party: isAr ? 'الخزينة الرئيسية' : 'Main Treasury',
      type: 'in',
      amount: 800,
      branch: 'giza',
    },
    {
      id: 'em4',
      date: '2026-10-07',
      docNo: 'EXP-2026-088',
      docType: isAr ? 'إذن صرف مصروف' : 'Expense Payment Voucher',
      statement: isAr ? 'صرف مستحقات سداد مصروفات نثرية' : 'Petty cash expense payment',
      party: isAr ? 'مسؤول النثريات' : 'Petty Cash Custodian',
      type: 'out',
      amount: 6000,
      branch: 'alex',
    },
  ];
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
  fields: [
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
      key: 'code',
      labelAr: 'كود المصروف',
      labelEn: 'Expense Code',
      kind: 'text',
      mono: true,
      placeholderAr: 'مثال: EXP-101',
      placeholderEn: 'e.g. EXP-101',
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
