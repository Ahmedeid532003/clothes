import React, { useMemo, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Download, ExternalLink, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ExportShareModal } from '@/customers-v13/components/ExportShareModal';

export type MetricInvoice = {
  date: string;
  invNo: string;
  branchAr: string;
  branchEn: string;
  amount: number;
  cashierAr: string;
  cashierEn: string;
  type: 'pos' | 'neg';
  docType?: string;
};

export type ExpenseRow = {
  date: string;
  labelEn: string;
  labelAr: string;
  branchAr: string;
  branchEn: string;
  employeeAr: string;
  employeeEn: string;
  val: number;
};

export type ExpenseType =
  | 'general'
  | 'salaries'
  | 'supplier'
  | 'supplier_cheques'
  | 'total_cash_outflows'
  | 'bank_deposit'
  | 'paid_cheques'
  | 'owner_withdrawals'
  | 'owner_deposit';

export function getMetricInvoices(titleAr: string): MetricInvoice[] {
  if (titleAr.includes('ايداعات') || titleAr.includes('إيداعات') || titleAr.includes('مسحوبات')) {
    return [
      { date: '2024-04-20', invNo: '#OWN-01', branchAr: 'الإدارة العامة', branchEn: 'Head Office', amount: 15000, cashierAr: 'المدير العام', cashierEn: 'General Manager', type: 'pos', docType: 'إيداع خزينة' },
      { date: '2024-04-21', invNo: '#OWN-02', branchAr: 'الإدارة العامة', branchEn: 'Head Office', amount: 10000, cashierAr: 'المدير العام', cashierEn: 'General Manager', type: 'pos', docType: 'إيداع بنك' },
      { date: '2024-04-22', invNo: '#OWN-03', branchAr: 'الإدارة العامة', branchEn: 'Head Office', amount: -7000, cashierAr: 'المدير العام', cashierEn: 'General Manager', type: 'neg', docType: 'مسحوبات خزينة' },
      { date: '2024-04-23', invNo: '#OWN-04', branchAr: 'الإدارة العامة', branchEn: 'Head Office', amount: -5000, cashierAr: 'المدير العام', cashierEn: 'General Manager', type: 'neg', docType: 'مسحوبات بنك' },
    ];
  }
  if (titleAr.includes('مردودات')) {
    return [
      { date: '2024-04-20', invNo: '#PRET-101', branchAr: 'فرع القاهرة', branchEn: 'Cairo Branch', amount: -1200, cashierAr: 'شركة النيل للتجارة', cashierEn: 'Nile Trading Co', type: 'neg', docType: 'مرتد أجل' },
      { date: '2024-04-20', invNo: '#PRET-102', branchAr: 'فرع الجيزة', branchEn: 'Giza Branch', amount: -800, cashierAr: 'دلتا للصناعات', cashierEn: 'Delta Industries', type: 'neg', docType: 'مرتد نقدي' },
      { date: '2024-04-21', invNo: '#PRET-103', branchAr: 'فرع الإسكندرية', branchEn: 'Alexandria Branch', amount: -1500, cashierAr: 'كايرو تكس للاستيراد', cashierEn: 'Cairo Tex Import', type: 'neg', docType: 'مرتد أجل' },
    ];
  }
  if (titleAr.includes('مشتريات')) {
    return [
      { date: '2024-04-20', invNo: '#PO-401', branchAr: 'فرع القاهرة', branchEn: 'Cairo Branch', amount: 20000, cashierAr: 'شركة الأفق للتجارة', cashierEn: 'Horizon Co', type: 'pos', docType: 'فاتورة نقدي' },
      { date: '2024-04-20', invNo: '#PO-402', branchAr: 'فرع الجيزة', branchEn: 'Giza Branch', amount: 12000, cashierAr: 'مؤسسة الأهرام', cashierEn: 'Al-Ahram Est', type: 'pos', docType: 'فاتورة نقدي' },
      { date: '2024-04-21', invNo: '#PO-403', branchAr: 'فرع الإسكندرية', branchEn: 'Alexandria Branch', amount: 20000, cashierAr: 'شركة طيبة للتوريدات', cashierEn: 'Tiba Co', type: 'pos', docType: 'فاتورة أجل' },
    ];
  }
  return [
    { date: '2024-04-20', invNo: '#INV-1020', branchAr: 'فرع القاهرة', branchEn: 'Cairo Branch', amount: 15420, cashierAr: 'أحمد محمود', cashierEn: 'Ahmed Mahmoud', type: 'pos', docType: 'أجل' },
    { date: '2024-04-20', invNo: '#INV-1021', branchAr: 'فرع الجيزة', branchEn: 'Giza Branch', amount: 8500, cashierAr: 'محمد علي', cashierEn: 'Mohamed Ali', type: 'pos', docType: 'تقسيط' },
    { date: '2024-04-20', invNo: '#RET-0041', branchAr: 'فرع القاهرة', branchEn: 'Cairo Branch', amount: -1250, cashierAr: 'أحمد محمود', cashierEn: 'Ahmed Mahmoud', type: 'neg', docType: 'مرتد أجل' },
    { date: '2024-04-20', invNo: '#RET-0042', branchAr: 'فرع الإسكندرية', branchEn: 'Alexandria Branch', amount: -650, cashierAr: 'سامح حسن', cashierEn: 'Sameh Hassan', type: 'neg', docType: 'مرتد تقسيط' },
    { date: '2024-04-21', invNo: '#INV-1035', branchAr: 'فرع القاهرة', branchEn: 'Cairo Branch', amount: 22000, cashierAr: 'أحمد محمود', cashierEn: 'Ahmed Mahmoud', type: 'pos', docType: 'أجل' },
    { date: '2024-04-21', invNo: '#INV-1036', branchAr: 'فرع الإسكندرية', branchEn: 'Alexandria Branch', amount: 12300, cashierAr: 'سامح حسن', cashierEn: 'Sameh Hassan', type: 'pos', docType: 'تقسيط' },
    { date: '2024-04-21', invNo: '#RET-0050', branchAr: 'فرع الجيزة', branchEn: 'Giza Branch', amount: -1400, cashierAr: 'محمد علي', cashierEn: 'Mohamed Ali', type: 'neg', docType: 'مرتد أجل' },
  ];
}

export function getExpenseRows(type: ExpenseType | undefined, amount: number): ExpenseRow[] {
  switch (type) {
    case 'total_cash_outflows':
      return [
        { date: '2024-04-20', labelEn: 'General Expenses', labelAr: 'المصروفات العامة', branchAr: 'كافة الفروع', branchEn: 'All Branches', employeeAr: 'سامح حسن', employeeEn: 'Sameh Hassan', val: 4200 },
        { date: '2024-04-20', labelEn: 'Salaries & Advances', labelAr: 'الرواتب والسلف', branchAr: 'كافة الفروع', branchEn: 'All Branches', employeeAr: 'أحمد محمود', employeeEn: 'Ahmed Mahmoud', val: 8500 },
        { date: '2024-04-20', labelEn: 'Supplier Payments (Cash)', labelAr: 'مدفوعات موردين - نقدي', branchAr: 'فرع القاهرة / الجيزة', branchEn: 'Cairo / Giza', employeeAr: 'محمد علي', employeeEn: 'Mohamed Ali', val: 15000 },
        { date: '2024-04-20', labelEn: 'Cheque Payments (From Treasury)', labelAr: 'سداد شيكات - من الخزينة', branchAr: 'الإدارة المالية', branchEn: 'Finance Dept', employeeAr: 'محمود السيد', employeeEn: 'Mahmoud El-Sayed', val: 28400 },
        { date: '2024-04-20', labelEn: 'Net Cash Purchases (Cash Purchases 32k - Cash Returns 1.5k)', labelAr: 'صافي مشتريات نقدي (مشتريات 32,000 - مردودات 1,500)', branchAr: 'إدارة المشتريات', branchEn: 'Procurement', employeeAr: 'قسم المشتريات', employeeEn: 'Procurement Dept', val: 30500 },
      ];
    case 'supplier':
      return [
        { date: '2024-04-20', labelEn: 'Supplier Payment - Horizon Co', labelAr: 'سداد مورد - شركة هورايزون', branchAr: 'فرع القاهرة', branchEn: 'Cairo Branch', employeeAr: 'أحمد محمود', employeeEn: 'Ahmed Mahmoud', val: 5000 },
        { date: '2024-04-21', labelEn: 'Supplier Payment - Cairo Tex', labelAr: 'سداد مورد - كايرو تكس', branchAr: 'فرع الجيزة', branchEn: 'Giza Branch', employeeAr: 'محمد علي', employeeEn: 'Mohamed Ali', val: 4500 },
        { date: '2024-04-22', labelEn: 'Supplier Payment - Nile Mills', labelAr: 'سداد مورد - مطاحن النيل', branchAr: 'فرع الإسكندرية', branchEn: 'Alexandria Branch', employeeAr: 'سامح حسن', employeeEn: 'Sameh Hassan', val: 3500 },
        { date: '2024-04-23', labelEn: 'Supplier Payment - Giza Wear', labelAr: 'سداد مورد - ملابس الجيزة', branchAr: 'فرع القاهرة', branchEn: 'Cairo Branch', employeeAr: 'محمود السيد', employeeEn: 'Mahmoud El-Sayed', val: 2000 },
      ];
    case 'salaries':
      return [
        { date: '2024-04-24', labelEn: 'April Salaries (Sales Dept)', labelAr: 'مرتبات أبريل (قسم المبيعات)', branchAr: 'فرع القاهرة', branchEn: 'Cairo Branch', employeeAr: 'أحمد محمود', employeeEn: 'Ahmed Mahmoud', val: 4000 },
        { date: '2024-04-24', labelEn: 'Factory Staff Salaries', labelAr: 'مرتبات عمال المصنع', branchAr: 'فرع الجيزة', branchEn: 'Giza Branch', employeeAr: 'عمر حسن', employeeEn: 'Omar Hassan', val: 3000 },
        { date: '2024-04-25', labelEn: 'Advance to Ahmed Aly', labelAr: 'سلفة أحمد علي', branchAr: 'فرع القاهرة', branchEn: 'Cairo Branch', employeeAr: 'أحمد علي', employeeEn: 'Ahmed Aly', val: 1000 },
        { date: '2024-04-25', labelEn: 'Advance to Omar Hassan', labelAr: 'سلفة عمر حسن', branchAr: 'فرع الجيزة', branchEn: 'Giza Branch', employeeAr: 'عمر حسن', employeeEn: 'Omar Hassan', val: 500 },
      ];
    case 'general':
      return [
        { date: '2024-04-20', labelEn: 'Electricity & Water Bills', labelAr: 'فاتورة الكهرباء والمياه', branchAr: 'فرع القاهرة', branchEn: 'Cairo Branch', employeeAr: 'سامح حسن', employeeEn: 'Sameh Hassan', val: 1200 },
        { date: '2024-04-21', labelEn: 'Internet & Communications', labelAr: 'الإنترنت والاتصالات', branchAr: 'فرع الجيزة', branchEn: 'Giza Branch', employeeAr: 'محمد علي', employeeEn: 'Mohamed Ali', val: 800 },
        { date: '2024-04-22', labelEn: 'Office Buffer Supplies', labelAr: 'مستلزمات مكتبية وبوفيه', branchAr: 'فرع الإسكندرية', branchEn: 'Alexandria Branch', employeeAr: 'أحمد محمود', employeeEn: 'Ahmed Mahmoud', val: 1500 },
        { date: '2024-04-23', labelEn: 'Facility Maintenance', labelAr: 'صيانة وتجهيزات مقر', branchAr: 'فرع القاهرة', branchEn: 'Cairo Branch', employeeAr: 'محمود السيد', employeeEn: 'Mahmoud El-Sayed', val: 700 },
      ];
    case 'supplier_cheques':
      return [
        { date: '2024-04-20', labelEn: 'Cheque #4012 - Horizon Trading', labelAr: 'شيك رقم 4012 - الأفق للتجارة', branchAr: 'فرع القاهرة', branchEn: 'Cairo Branch', employeeAr: 'أحمد محمود', employeeEn: 'Ahmed Mahmoud', val: 15400 },
        { date: '2024-04-22', labelEn: 'Cheque #9021 - Delta Cement', labelAr: 'شيك رقم 9021 - دلتا للأسمنت', branchAr: 'فرع الإسكندرية', branchEn: 'Alexandria Branch', employeeAr: 'سامح حسن', employeeEn: 'Sameh Hassan', val: 13000 },
      ];
    case 'bank_deposit':
      return [
        { date: '2024-04-20', labelEn: 'NBE Branch Wire Transfer', labelAr: 'تحويل بنكي فرع الأهلي', branchAr: 'فرع القاهرة', branchEn: 'Cairo Branch', employeeAr: 'أحمد محمود', employeeEn: 'Ahmed Mahmoud', val: 25000 },
        { date: '2024-04-22', labelEn: 'QNB Cash Deposit Permit', labelAr: 'إيداع نقدي كيو إن بي', branchAr: 'فرع الجيزة', branchEn: 'Giza Branch', employeeAr: 'محمد علي', employeeEn: 'Mohamed Ali', val: 20000 },
      ];
    case 'paid_cheques':
      return [
        { date: '2024-04-21', labelEn: 'Paid Cheque #3045 - Nile Co', labelAr: 'سداد شيك رقم 3045 - شركة النيل', branchAr: 'فرع القاهرة', branchEn: 'Cairo Branch', employeeAr: 'أحمد محمود', employeeEn: 'Ahmed Mahmoud', val: -7000 },
        { date: '2024-04-24', labelEn: 'Paid Notes Payable - Safe Cash', labelAr: 'سداد كمبيالة من الخزينة', branchAr: 'فرع الجيزة', branchEn: 'Giza Branch', employeeAr: 'محمد علي', employeeEn: 'Mohamed Ali', val: -5000 },
      ];
    case 'owner_withdrawals':
      return [
        { date: '2024-04-20', labelEn: 'Owner Personal Safe Withdrawal', labelAr: 'مسحوبات شخصية للمالك (خزينة)', branchAr: 'الإدارة العامة', branchEn: 'Head Office', employeeAr: 'المدير العام', employeeEn: 'General Manager', val: 7000 },
        { date: '2024-04-23', labelEn: 'Owner Bank Transfer Wire', labelAr: 'مسحوبات بنكية للمالك (بنك)', branchAr: 'الإدارة العامة', branchEn: 'Head Office', employeeAr: 'المدير العام', employeeEn: 'General Manager', val: 5000 },
      ];
    case 'owner_deposit':
      return [
        { date: '2024-04-21', labelEn: 'Owner Safe Cash Injection', labelAr: 'دعم سيولة بالخزينة من المالك (خزينة)', branchAr: 'الإدارة العامة', branchEn: 'Head Office', employeeAr: 'المدير العام', employeeEn: 'General Manager', val: 15000 },
        { date: '2024-04-24', labelEn: 'Owner Bank Deposit Injection', labelAr: 'إيداع بنكي من المالك (بنك)', branchAr: 'الإدارة العامة', branchEn: 'Head Office', employeeAr: 'المدير العام', employeeEn: 'General Manager', val: 10000 },
      ];
    default:
      return [
        { date: '2024-04-20', labelEn: 'Generic Logged Operation', labelAr: 'حركة مالية مسجلة', branchAr: 'فرع القاهرة', branchEn: 'Cairo Branch', employeeAr: 'الموظف المسؤول', employeeEn: 'Incharge Employee', val: amount },
      ];
  }
}

function InvoiceDocModal({
  invoice,
  onClose,
  lang,
}: {
  invoice: MetricInvoice | null;
  onClose: () => void;
  lang: string;
}) {
  if (!invoice) return null;
  const isAr = lang === 'ar';
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-[8px] border border-gray-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex h-[50px] items-center justify-between bg-[#FF6900] px-4 text-white">
          <h3 className="truncate text-sm font-bold text-white">
            {isAr ? `مستند فاتورة: ${invoice.invNo}` : `Invoice Document: ${invoice.invNo}`}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-[6px] p-1 text-white transition-colors hover:bg-white/20"
          >
            <X size={18} />
          </button>
        </div>
        <div className="space-y-3 p-5 text-xs">
          {[
            { labelAr: 'رقم الفاتورة:', labelEn: 'Invoice No:', value: invoice.invNo },
            { labelAr: 'التاريخ:', labelEn: 'Date:', value: invoice.date },
            { labelAr: 'الفرع:', labelEn: 'Branch:', value: isAr ? invoice.branchAr : invoice.branchEn },
            { labelAr: 'الكاشير:', labelEn: 'Cashier:', value: isAr ? invoice.cashierAr : invoice.cashierEn },
          ].map((row) => (
            <div key={row.labelEn} className="flex justify-between border-b pb-2">
              <span className="font-medium text-slate-500">{isAr ? row.labelAr : row.labelEn}</span>
              <span className="font-bold text-slate-800">{row.value}</span>
            </div>
          ))}
          <div className="flex justify-between pt-1">
            <span className="font-bold text-slate-700">{isAr ? 'إجمالي القيمة:' : 'Total Amount:'}</span>
            <span className={cn('text-sm font-black', invoice.amount < 0 ? 'text-rose-600' : 'text-emerald-600')}>
              {invoice.amount > 0 ? '+' : ''}
              {invoice.amount.toLocaleString()} EGP
            </span>
          </div>
        </div>
        <div className="flex justify-end border-t bg-slate-50 p-3">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-[8px] bg-slate-200 px-4 py-1.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-300"
          >
            {isAr ? 'إغلاق' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function MetricDetailModal({
  open,
  onClose,
  titleEn,
  titleAr,
  lang,
  rows,
}: {
  open: boolean;
  onClose: () => void;
  titleEn: string;
  titleAr: string;
  lang: string;
  rows: MetricInvoice[];
}) {
  const isAr = lang === 'ar';
  const [exportOpen, setExportOpen] = useState(false);
  const [selected, setSelected] = useState<MetricInvoice | null>(null);
  const dates = useMemo(() => Array.from(new Set(rows.map((r) => r.date))), [rows]);
  const posTotal = rows.filter((r) => r.amount > 0).reduce((s, r) => s + r.amount, 0);
  const negTotal = rows.filter((r) => r.amount < 0).reduce((s, r) => s + r.amount, 0);

  const exportData = rows.map((r) => ({
    [isAr ? 'التاريخ' : 'Date']: r.date,
    [isAr ? 'رقم الفاتوره' : 'Invoice No.']: r.invNo,
    [isAr ? 'الفرع' : 'Branch']: isAr ? r.branchAr : r.branchEn,
    [isAr ? 'القيمه' : 'Amount']: r.amount,
    [isAr ? 'الكاشير' : 'Cashier']: isAr ? r.cashierAr : r.cashierEn,
  }));

  return (
    <>
      <AnimatePresence>
        {open ? (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
            onClick={onClose}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-[8px] border border-gray-200 bg-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex h-[50px] min-h-[50px] shrink-0 items-center justify-between bg-[#FF6900] px-4 text-white">
                <h3 className="truncate text-sm font-bold text-white md:text-base">{isAr ? titleAr : titleEn}</h3>
                <button
                  type="button"
                  onClick={onClose}
                  className="cursor-pointer rounded-[6px] p-1 text-white transition-colors hover:bg-white/20"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="custom-scrollbar flex-1 overflow-y-auto p-4">
                <div className="hidden overflow-hidden rounded-[8px] border border-gray-200 md:block">
                  <table className="w-full text-left text-xs rtl:text-right">
                    <thead className="sticky top-0 z-10 border-b border-gray-300 bg-[#f3f4f6] font-bold text-slate-800">
                      <tr>
                        <th className="px-3 py-2.5 font-bold text-slate-800">{isAr ? 'تاريخ' : 'Date'}</th>
                        <th className="px-3 py-2.5 font-bold text-slate-800">{isAr ? 'رقم الفاتوره' : 'Invoice No.'}</th>
                        <th className="px-3 py-2.5 font-bold text-slate-800">{isAr ? 'الفرع' : 'Branch'}</th>
                        <th className="px-3 py-2.5 font-bold text-slate-800">{isAr ? 'القيمه' : 'Amount'}</th>
                        <th className="px-3 py-2.5 font-bold text-slate-800">{isAr ? 'الكاشير' : 'Cashier'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dates.map((date) => {
                        const pos = rows.filter((r) => r.date === date && r.type === 'pos');
                        const neg = rows.filter((r) => r.date === date && r.type === 'neg');
                        return (
                          <React.Fragment key={date}>
                            {pos.map((row, idx) => (
                              <tr
                                key={`pos-${date}-${idx}`}
                                className="table-row-pos border-b border-emerald-100 bg-emerald-50/40 transition-colors hover:bg-emerald-50/80"
                                style={{ color: '#047857' }}
                              >
                                <td className="px-3 py-2 font-bold text-emerald-700" style={{ color: '#047857' }}>{row.date}</td>
                                <td className="px-3 py-2">
                                  <button
                                    type="button"
                                    onClick={() => setSelected(row)}
                                    className="inline-flex cursor-pointer items-center gap-1 font-extrabold text-emerald-700 underline hover:text-emerald-900"
                                    style={{ color: '#047857' }}
                                  >
                                    <span style={{ color: '#047857' }}>{row.invNo}</span>
                                    <ExternalLink size={11} className="opacity-80" />
                                  </button>
                                </td>
                                <td className="px-3 py-2 font-bold text-emerald-700" style={{ color: '#047857' }}>
                                  {isAr ? row.branchAr : row.branchEn}
                                </td>
                                <td className="px-3 py-2 font-black text-emerald-700" style={{ color: '#047857' }}>
                                  +{row.amount.toLocaleString()} EGP
                                </td>
                                <td className="px-3 py-2 font-bold text-emerald-700" style={{ color: '#047857' }}>
                                  {isAr ? row.cashierAr : row.cashierEn}
                                </td>
                              </tr>
                            ))}
                            {neg.map((row, idx) => (
                              <tr
                                key={`neg-${date}-${idx}`}
                                className="table-row-neg border-b border-rose-100 bg-rose-50/40 transition-colors hover:bg-rose-50/80"
                                style={{ color: '#be123c' }}
                              >
                                <td className="px-3 py-2 font-bold text-rose-700" style={{ color: '#be123c' }}>{row.date}</td>
                                <td className="px-3 py-2">
                                  <button
                                    type="button"
                                    onClick={() => setSelected(row)}
                                    className="inline-flex cursor-pointer items-center gap-1 font-extrabold text-rose-700 underline hover:text-rose-900"
                                    style={{ color: '#be123c' }}
                                  >
                                    <span style={{ color: '#be123c' }}>{row.invNo}</span>
                                    <ExternalLink size={11} className="opacity-80" />
                                  </button>
                                </td>
                                <td className="px-3 py-2 font-bold text-rose-700" style={{ color: '#be123c' }}>
                                  {isAr ? row.branchAr : row.branchEn}
                                </td>
                                <td className="px-3 py-2 font-black text-rose-700" style={{ color: '#be123c' }}>
                                  {row.amount.toLocaleString()} EGP
                                </td>
                                <td className="px-3 py-2 font-bold text-rose-700" style={{ color: '#be123c' }}>
                                  {isAr ? row.cashierAr : row.cashierEn}
                                </td>
                              </tr>
                            ))}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                    <tfoot className="sticky bottom-0 z-10 border-t-2 border-slate-300 bg-[#f3f4f6] text-xs font-extrabold text-slate-800">
                      <tr>
                        <td colSpan={2} className="px-3 py-2.5 font-bold text-slate-700 rtl:text-right">
                          {isAr ? 'إجمالي حركات الفترة:' : 'Period Totals:'}
                        </td>
                        <td colSpan={3} className="px-3 py-2.5">
                          <div className="flex items-center justify-end gap-3 rtl:justify-start">
                            <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-black text-emerald-700 shadow-2xs md:text-sm">
                              <span>+</span>
                              <span>{posTotal.toLocaleString()} EGP</span>
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-black text-rose-700 shadow-2xs md:text-sm">
                              <span>{negTotal.toLocaleString()} EGP</span>
                            </span>
                          </div>
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                <div className="flex flex-col gap-3 md:hidden">
                  {dates.map((date) => {
                    const pos = rows.filter((r) => r.date === date && r.type === 'pos');
                    const neg = rows.filter((r) => r.date === date && r.type === 'neg');
                    return (
                      <React.Fragment key={date}>
                        {pos.map((row, idx) => (
                          <div key={`m-pos-${date}-${idx}`} className="flex flex-col gap-2 rounded-lg border border-emerald-200 bg-emerald-50/40 p-3">
                            <div className="flex items-center justify-between border-b border-emerald-100 pb-2">
                              <span className="text-[11px] font-bold text-emerald-700">{row.date}</span>
                              <button
                                type="button"
                                onClick={() => setSelected(row)}
                                className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-extrabold text-emerald-700 underline"
                              >
                                <span>{row.invNo}</span>
                                <ExternalLink size={11} className="opacity-80" />
                              </button>
                            </div>
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-bold text-emerald-700">{isAr ? row.branchAr : row.branchEn}</span>
                              <span className="font-bold text-emerald-700">{isAr ? row.cashierAr : row.cashierEn}</span>
                            </div>
                            <div className="flex justify-end pt-1">
                              <span className="text-sm font-black text-emerald-700">+{row.amount.toLocaleString()} EGP</span>
                            </div>
                          </div>
                        ))}
                        {neg.map((row, idx) => (
                          <div key={`m-neg-${date}-${idx}`} className="flex flex-col gap-2 rounded-lg border border-rose-200 bg-rose-50/40 p-3">
                            <div className="flex items-center justify-between border-b border-rose-100 pb-2">
                              <span className="text-[11px] font-bold text-rose-700">{row.date}</span>
                              <button
                                type="button"
                                onClick={() => setSelected(row)}
                                className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-extrabold text-rose-700 underline"
                              >
                                <span>{row.invNo}</span>
                                <ExternalLink size={11} className="opacity-80" />
                              </button>
                            </div>
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-bold text-rose-700">{isAr ? row.branchAr : row.branchEn}</span>
                              <span className="font-bold text-rose-700">{isAr ? row.cashierAr : row.cashierEn}</span>
                            </div>
                            <div className="flex justify-end pt-1">
                              <span className="text-sm font-black text-rose-700">{row.amount.toLocaleString()} EGP</span>
                            </div>
                          </div>
                        ))}
                      </React.Fragment>
                    );
                  })}
                  <div className="mt-2 flex flex-col gap-2 rounded-lg border-2 border-slate-300 bg-[#f3f4f6] p-3">
                    <div className="text-xs font-bold text-slate-700">{isAr ? 'إجمالي حركات الفترة:' : 'Period Totals:'}</div>
                    <div className="flex items-center justify-between">
                      <span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-1 text-sm font-black text-emerald-700">
                        +{posTotal.toLocaleString()} EGP
                      </span>
                      <span className="rounded border border-rose-200 bg-rose-50 px-2 py-1 text-sm font-black text-rose-700">
                        {negTotal.toLocaleString()} EGP
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center justify-between border-t border-gray-200 bg-[#f3f4f6] p-3">
                <span className="text-xs font-medium text-slate-500">
                  {isAr ? `عدد الحركات: ${rows.length}` : `Total Operations: ${rows.length}`}
                </span>
                <button
                  type="button"
                  onClick={() => setExportOpen(true)}
                  className="flex cursor-pointer items-center gap-1.5 rounded-[8px] bg-[#FF6900] px-4 py-1.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-orange-600 active:scale-95"
                >
                  <Download size={14} />
                  <span>{isAr ? 'تصدير البيانات' : 'Export Data'}</span>
                </button>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      <ExportShareModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        title={isAr ? titleAr : titleEn}
        data={exportData}
        lang={isAr ? 'ar' : 'en'}
      />
      <InvoiceDocModal invoice={selected} onClose={() => setSelected(null)} lang={lang} />
    </>
  );
}

export function ExpenseDetailModal({
  open,
  onClose,
  titleEn,
  titleAr,
  titleArText,
  lang,
  rows,
}: {
  open: boolean;
  onClose: () => void;
  titleEn: ReactNode;
  titleAr: ReactNode;
  titleArText?: string;
  lang: string;
  rows: ExpenseRow[];
}) {
  const isAr = lang === 'ar';
  const [exportOpen, setExportOpen] = useState(false);
  const total = rows.length > 0 ? rows.reduce((s, r) => s + Math.abs(r.val), 0) : 0;
  const heading = isAr
    ? titleArText || (typeof titleAr === 'string' ? titleAr : '')
    : typeof titleEn === 'string'
      ? titleEn
      : titleArText || 'Expenses';

  const exportData = rows.map((r) => ({
    [isAr ? 'التاريخ' : 'Date']: r.date,
    [isAr ? 'البيان / المستند' : 'Statement / Document']: isAr ? r.labelAr : r.labelEn,
    [isAr ? 'الفرع' : 'Branch']: isAr ? r.branchAr : r.branchEn,
    [isAr ? 'اسم الموظف' : 'Employee Name']: isAr ? r.employeeAr : r.employeeEn,
    [isAr ? 'المبلغ' : 'Amount']: r.val,
  }));

  return (
    <>
      <AnimatePresence>
        {open ? (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
            onClick={onClose}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-[8px] border border-gray-200 bg-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex h-[50px] min-h-[50px] shrink-0 items-center justify-between bg-[#FF6900] px-4 text-white">
                <h3 className="truncate text-sm font-bold text-white md:text-base">{isAr ? titleAr : titleEn}</h3>
                <button
                  type="button"
                  onClick={onClose}
                  className="cursor-pointer rounded-[6px] p-1 text-white transition-colors hover:bg-white/20"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="custom-scrollbar flex-1 overflow-y-auto p-4">
                <div className="hidden overflow-hidden rounded-[8px] border border-gray-200 md:block">
                  <table className="w-full text-left text-xs rtl:text-right">
                    <thead className="sticky top-0 z-10 border-b border-gray-300 bg-[#f3f4f6] font-bold text-slate-800">
                      <tr>
                        <th className="px-3 py-2.5 font-bold text-slate-800">{isAr ? 'التاريخ' : 'Date'}</th>
                        <th className="px-3 py-2.5 font-bold text-slate-800">{isAr ? 'البيان / المستند' : 'Statement / Document'}</th>
                        <th className="px-3 py-2.5 font-bold text-slate-800">{isAr ? 'الفرع' : 'Branch'}</th>
                        <th className="px-3 py-2.5 font-bold text-slate-800">{isAr ? 'اسم الموظف' : 'Employee Name'}</th>
                        <th className="px-3 py-2.5 font-bold text-slate-800">{isAr ? 'المبلغ' : 'Amount'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {rows.map((row, idx) => (
                        <tr
                          key={idx}
                          className="table-row-neg border-b border-rose-100 bg-rose-50/40 transition-colors hover:bg-rose-50/80"
                          style={{ color: '#be123c' }}
                        >
                          <td className="px-3 py-2 font-bold text-rose-700" style={{ color: '#be123c' }}>{row.date}</td>
                          <td className="px-3 py-2 font-bold text-rose-700" style={{ color: '#be123c' }}>
                            {isAr ? row.labelAr : row.labelEn}
                          </td>
                          <td className="px-3 py-2 font-bold text-rose-700" style={{ color: '#be123c' }}>
                            {isAr ? row.branchAr : row.branchEn}
                          </td>
                          <td className="px-3 py-2 font-bold text-rose-700" style={{ color: '#be123c' }}>
                            {isAr ? row.employeeAr : row.employeeEn}
                          </td>
                          <td className="px-3 py-2 font-black text-rose-700" style={{ color: '#be123c' }}>
                            {row.val > 0 ? '+' : ''}
                            {row.val.toLocaleString()} EGP
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="sticky bottom-0 z-10 border-t-2 border-slate-300 bg-[#f3f4f6] text-xs font-extrabold text-slate-800">
                      <tr>
                        <td colSpan={4} className="px-3 py-2.5 font-bold text-slate-700 rtl:text-right">
                          {isAr ? 'الإجمالي الكلي للمصروفات' : 'Total Expenses Outflow'}
                        </td>
                        <td className="px-3 py-2.5 text-sm font-black text-[#FF6900]">
                          {total.toLocaleString()} EGP
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                <div className="flex flex-col gap-3 md:hidden">
                  {rows.map((row, idx) => (
                    <div key={idx} className="flex flex-col gap-2 rounded-lg border border-rose-200 bg-rose-50/40 p-3">
                      <div className="flex items-center justify-between border-b border-rose-100 pb-2">
                        <span className="text-[11px] font-bold text-rose-700">{row.date}</span>
                        <span className="text-[11px] font-bold text-rose-700">{isAr ? row.labelAr : row.labelEn}</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-rose-700">{isAr ? row.branchAr : row.branchEn}</span>
                        <span className="font-bold text-rose-700">{isAr ? row.employeeAr : row.employeeEn}</span>
                      </div>
                      <div className="flex justify-end pt-1">
                        <span className="text-sm font-black text-rose-700">
                          {row.val > 0 ? '+' : ''}
                          {row.val.toLocaleString()} EGP
                        </span>
                      </div>
                    </div>
                  ))}
                  <div className="mt-2 flex items-center justify-between rounded-lg border-2 border-slate-300 bg-[#f3f4f6] p-3">
                    <span className="text-xs font-bold text-slate-700">
                      {isAr ? 'الإجمالي الكلي للمصروفات' : 'Total Expenses Outflow'}
                    </span>
                    <span className="text-sm font-black text-[#FF6900]">{total.toLocaleString()} EGP</span>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center justify-between border-t border-gray-200 bg-[#f3f4f6] p-3">
                <span className="text-xs font-medium text-slate-500">
                  {isAr ? `عدد السجلات: ${rows.length}` : `Total Records: ${rows.length}`}
                </span>
                <button
                  type="button"
                  onClick={() => setExportOpen(true)}
                  className="flex cursor-pointer items-center gap-1.5 rounded-[8px] bg-[#FF6900] px-4 py-1.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-orange-600 active:scale-95"
                >
                  <Download size={14} />
                  <span>{isAr ? 'تصدير البيانات' : 'Export Data'}</span>
                </button>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      <ExportShareModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        title={heading || (isAr ? 'المصروفات' : 'Expenses')}
        data={exportData}
        lang={isAr ? 'ar' : 'en'}
      />
    </>
  );
}
