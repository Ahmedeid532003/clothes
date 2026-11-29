import React from 'react';
import { CreditCard } from 'lucide-react';
import { StudioLedgerTab, type StudioLedgerConfig } from './StudioLedgerTab';
import type { Movement } from './AccountMovementModal';

type Lang = 'ar' | 'en';

type VisaMachine = {
  id: string;
  machineName: string;
  bankAccount: string;
  branch: string;
  employeeName: string;
  balance: number;
  [key: string]: unknown;
};

const BANK_OPTIONS = [
  'البنك الأهلي المصري - 1029384756101',
  'بنك مصر - 5678123499002',
  'بنك QNB الأهلي - 9988776633003',
  'بنك CIB التجاري الدولي - 4433221100004',
];

const BRANCH_OPTIONS = ['الفرع الرئيسي', 'فرع سعد زغلول', 'فرع الممر', 'فرع الإسكندرية'];

const INITIAL: VisaMachine[] = [
  {
    id: 'POS1',
    machineName: 'ماكينة البنك الأهلي - كاشير 1',
    bankAccount: BANK_OPTIONS[0],
    branch: BRANCH_OPTIONS[0],
    employeeName: 'أحمد محمود',
    balance: 45200,
  },
  {
    id: 'POS2',
    machineName: 'ماكينة بنك مصر - الإدارة',
    bankAccount: BANK_OPTIONS[1],
    branch: BRANCH_OPTIONS[1],
    employeeName: 'سارة خالد',
    balance: 28150,
  },
  {
    id: 'POS3',
    machineName: 'ماكينة QNB - الفرع الرئيسي',
    bankAccount: BANK_OPTIONS[2],
    branch: BRANCH_OPTIONS[2],
    employeeName: 'محمد عادل',
    balance: 14800,
  },
  {
    id: 'POS4',
    machineName: 'ماكينة CIB - فرع الإسكندرية',
    bankAccount: BANK_OPTIONS[3],
    branch: BRANCH_OPTIONS[3],
    employeeName: 'منى عبد الرحمن',
    balance: 9300,
  },
];

function buildMovements(machine: VisaMachine, isAr: boolean): Movement[] {
  return [
    {
      id: 'vm1',
      date: '2026-10-01',
      docNo: 'POS-2026-101',
      docType: isAr ? 'سداد فيزا كاشير' : 'POS Payment',
      statement: isAr
        ? `عملية سداد فيزا مشتريات عميل عبر ماكينة (${machine.machineName})`
        : `Customer POS payment via (${machine.machineName})`,
      party: isAr ? 'عميل كاشير - أحمد السيد' : 'Customer - Ahmed Elsayed',
      type: 'in',
      amount: 8500,
      branch: 'cairo',
    },
    {
      id: 'vm2',
      date: '2026-10-03',
      docNo: 'POS-2026-105',
      docType: isAr ? 'سداد فيزا كاشير' : 'POS Payment',
      statement: isAr
        ? 'تحصيل دفعة مبيعات أجهزة إلكترونية فيزا'
        : 'Electronic sales collection via POS',
      party: isAr ? 'شركة الأمل للتجارة' : 'Al-Amal Trading',
      type: 'in',
      amount: 14200,
      branch: 'cairo',
    },
    {
      id: 'vm3',
      date: '2026-10-05',
      docNo: 'POS-2026-201',
      docType: isAr ? 'تسوية عمولة فيزا' : 'POS Fee Settlement',
      statement: isAr
        ? 'خصم عمولات ونسب البنك عن معاملات ماكينة الفيزا'
        : 'Bank commission fees deduction for POS transactions',
      party: isAr ? machine.bankAccount : 'Bank Settlement',
      type: 'out',
      amount: 450,
      branch: 'giza',
    },
    {
      id: 'vm4',
      date: '2026-10-07',
      docNo: 'POS-2026-310',
      docType: isAr ? 'سداد فيزا كاشير' : 'POS Payment',
      statement: isAr ? 'تحصيل قيمة بضائع عبر الفيزا' : 'Goods payment collection via POS',
      party: isAr ? 'عميل نقدي - محمود علي' : 'Cash Customer - Mahmoud Ali',
      type: 'in',
      amount: 6800,
      branch: 'alex',
    },
  ];
}

const config: StudioLedgerConfig<VisaMachine> = {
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
  initialRows: INITIAL,
  buildMovements,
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
      options: BANK_OPTIONS.map((v) => ({ value: v, labelAr: v, labelEn: v })),
    },
    {
      key: 'branch',
      labelAr: 'الفرع',
      labelEn: 'Branch',
      kind: 'select',
      options: BRANCH_OPTIONS.map((v) => ({ value: v, labelAr: v, labelEn: v })),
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

export function VisaMachinesTab({ lang }: { lang: Lang }) {
  return <StudioLedgerTab lang={lang} config={config} />;
}

export function VisaMachinesCategoryTab({ lang }: { lang: Lang }) {
  return <VisaMachinesTab lang={lang} />;
}
