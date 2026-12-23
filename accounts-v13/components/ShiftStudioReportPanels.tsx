/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import {
  Banknote,
  BookMarked,
  CreditCard,
  HandCoins,
  Landmark,
  RotateCcw,
  ShoppingCart,
} from 'lucide-react';
import { cn } from '../lib/utils';
import type { CashierDailyReportDto } from '@/lib/api/accounting';

function money(n: number | string | null | undefined, isAr: boolean) {
  const v = Number(n || 0);
  const formatted = v.toLocaleString(isAr ? 'ar-EG' : 'en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${formatted} ${isAr ? 'ج.م' : 'EGP'}`;
}

function num(v: string | number | null | undefined) {
  return Number(v || 0);
}

type PanelProps = {
  lang?: 'ar' | 'en';
  printSize?: 'a4' | 'a5' | 'thermal';
  report?: CashierDailyReportDto | null;
  openingBalance?: number;
  bookBalance?: number;
  actualBalance?: number;
  difference?: number;
};

function StatCard({
  title,
  value,
  icon,
  tone = 'slate',
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
  tone?: 'slate' | 'emerald' | 'amber' | 'sky' | 'rose';
}) {
  const tones: Record<string, string> = {
    slate: 'bg-slate-50 text-slate-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    sky: 'bg-sky-50 text-sky-600',
    rose: 'bg-rose-50 text-rose-600',
  };
  return (
    <div className="bg-white border border-gray-300 rounded-[8px] p-3 shadow-2xs flex flex-col justify-between">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-slate-800">{title}</span>
        <div className={cn('p-1 rounded-md', tones[tone])}>{icon}</div>
      </div>
      <div className="mt-1.5 flex justify-between items-baseline">
        <span className="text-lg font-black text-slate-900 font-mono tabular-nums">{value}</span>
      </div>
    </div>
  );
}

function LineRow({ label, amount, isAr, strong }: { label: string; amount: string | number; isAr: boolean; strong?: boolean }) {
  return (
    <div className={cn('flex items-center justify-between gap-2 py-1.5 text-[11px]', strong && 'font-black')}>
      <span className="text-slate-700">{label}</span>
      <span className="font-mono tabular-nums text-slate-900">{money(amount, isAr)}</span>
    </div>
  );
}

/** Studio-style cash movement cards — fed by cashier daily-report API. */
export function ShiftCashReportPanel({
  lang = 'ar',
  printSize = 'a4',
  report = null,
  openingBalance = 0,
  bookBalance = 0,
}: PanelProps) {
  const isAr = lang === 'ar';
  const thermal = printSize === 'thermal';
  const a5 = printSize === 'a5';
  const grid = thermal ? 'grid-cols-1' : a5 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 md:grid-cols-2';

  const salesTotal = num(report?.sales?.total);
  const salesCredit = num(report?.sales?.credit);
  const salesCash = num(report?.sales?.cash_and_down);
  const returns = num(report?.adjustments?.customer_returns);
  const refunds = num(report?.adjustments?.down_payment_refunds);
  const installments = num(report?.adjustments?.installment_collections);
  const totalCash = num(report?.total_cash_shift);
  const expenses = num(report?.general_expenses?.total);
  const suppliers = num(report?.supplier_payments?.total);
  const wages = num(report?.wages?.total);
  const netCash = num(report?.net_cash);
  const opening = num(report?.opening_balance ?? openingBalance);
  const expected = num(report?.expected_balance ?? bookBalance);

  return (
    <div
      className={cn(
        'flex flex-col gap-3.5 w-full',
        thermal ? 'max-w-[360px] mx-auto text-xs' : a5 ? 'max-w-[680px] mx-auto' : '',
      )}
    >
      <div className={cn('grid gap-3', grid)}>
        <StatCard
          title={isAr ? 'صافي مبيعات نقدية' : 'Net Cash Sales'}
          value={money(salesCash, isAr)}
          icon={<Banknote size={14} />}
          tone="emerald"
        />
        <StatCard
          title={isAr ? 'مبيعات آجلة' : 'Credit Sales'}
          value={money(salesCredit, isAr)}
          icon={<CreditCard size={14} />}
          tone="sky"
        />
        <StatCard
          title={isAr ? 'إجمالي المبيعات' : 'Total Sales'}
          value={money(salesTotal, isAr)}
          icon={<ShoppingCart size={14} />}
          tone="amber"
        />
        <StatCard
          title={isAr ? 'صافي نقدية الوردية' : 'Net Cash Shift'}
          value={money(netCash, isAr)}
          icon={<HandCoins size={14} />}
          tone="emerald"
        />
      </div>

      <div className="bg-white border border-gray-300 rounded-[8px] p-3 shadow-2xs space-y-1">
        <div className="flex items-center gap-2 mb-1">
          <BookMarked size={14} className="text-[#FF6900]" />
          <span className="text-xs font-black text-slate-800">
            {isAr ? 'حركة نقدية الوردية' : 'Shift Cash Movement'}
          </span>
        </div>
        <LineRow label={isAr ? 'رصيد افتتاحي' : 'Opening balance'} amount={opening} isAr={isAr} />
        <LineRow label={isAr ? 'مبيعات نقدية + مقدم' : 'Cash & down payments'} amount={salesCash} isAr={isAr} />
        <LineRow label={isAr ? 'تحصيل أقساط' : 'Installment collections'} amount={installments} isAr={isAr} />
        <LineRow label={isAr ? 'مردودات عملاء' : 'Customer returns'} amount={-Math.abs(returns)} isAr={isAr} />
        <LineRow label={isAr ? 'ردود مقدم' : 'Down payment refunds'} amount={-Math.abs(refunds)} isAr={isAr} />
        <LineRow label={isAr ? 'مصروفات عامة' : 'General expenses'} amount={-Math.abs(expenses)} isAr={isAr} />
        <LineRow label={isAr ? 'مدفوعات موردين' : 'Supplier payments'} amount={-Math.abs(suppliers)} isAr={isAr} />
        <LineRow label={isAr ? 'أجور / سلف' : 'Wages / advances'} amount={-Math.abs(wages)} isAr={isAr} />
        <div className="border-t border-dashed border-gray-300 pt-1.5 mt-1">
          <LineRow label={isAr ? 'إجمالي نقدية الوردية' : 'Total cash shift'} amount={totalCash} isAr={isAr} strong />
          <LineRow label={isAr ? 'الرصيد الدفتري المتوقع' : 'Expected book balance'} amount={expected} isAr={isAr} strong />
        </div>
      </div>

      {(report?.general_expenses?.items?.length ||
        report?.supplier_payments?.items?.length ||
        report?.wages?.items?.length) ? (
        <div className={cn('grid gap-3', grid)}>
          {!!report?.general_expenses?.items?.length && (
            <div className="bg-white border border-gray-300 rounded-[8px] p-3 shadow-2xs">
              <p className="text-xs font-black text-slate-800 mb-1">{isAr ? 'تفاصيل المصروفات' : 'Expense details'}</p>
              {report.general_expenses.items.map((it, i) => (
                <LineRow key={`e-${i}`} label={it.name} amount={it.amount} isAr={isAr} />
              ))}
            </div>
          )}
          {!!report?.supplier_payments?.items?.length && (
            <div className="bg-white border border-gray-300 rounded-[8px] p-3 shadow-2xs">
              <p className="text-xs font-black text-slate-800 mb-1">{isAr ? 'مدفوعات الموردين' : 'Supplier payments'}</p>
              {report.supplier_payments.items.map((it, i) => (
                <LineRow key={`s-${i}`} label={it.name} amount={it.amount} isAr={isAr} />
              ))}
            </div>
          )}
          {!!report?.wages?.items?.length && (
            <div className="bg-white border border-gray-300 rounded-[8px] p-3 shadow-2xs">
              <p className="text-xs font-black text-slate-800 mb-1">{isAr ? 'الأجور والسلف' : 'Wages'}</p>
              {report.wages.items.map((it, i) => (
                <LineRow key={`w-${i}`} label={it.name} amount={it.amount} isAr={isAr} />
              ))}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

/** Studio-style handover / treasury summary from shift + report. */
export function ShiftHandoverSummaryPanel({
  lang = 'ar',
  printSize = 'a4',
  report = null,
  openingBalance = 0,
  bookBalance = 0,
  actualBalance = 0,
  difference = 0,
}: PanelProps) {
  const isAr = lang === 'ar';
  const thermal = printSize === 'thermal';
  const opening = num(report?.opening_balance ?? openingBalance);
  const expected = num(report?.expected_balance ?? bookBalance);
  const actual = num(actualBalance);
  const diff = num(difference);
  const net = num(report?.net_cash);

  return (
    <div
      className={cn(
        'bg-white border border-gray-300 rounded-[8px] p-3 shadow-2xs space-y-2',
        thermal ? 'max-w-[360px] mx-auto text-xs' : '',
      )}
    >
      <div className="flex items-center gap-2 mb-1">
        <Landmark size={14} className="text-[#FF6900]" />
        <span className="text-xs font-black text-slate-800">
          {isAr ? 'ملخص التسليم للخزينة' : 'Treasury handover summary'}
        </span>
      </div>
      <LineRow label={isAr ? 'رصيد افتتاحي' : 'Opening'} amount={opening} isAr={isAr} />
      <LineRow label={isAr ? 'صافي حركة النقدية' : 'Net cash movement'} amount={net} isAr={isAr} />
      <LineRow label={isAr ? 'رصيد دفتري' : 'Book balance'} amount={expected} isAr={isAr} strong />
      <LineRow label={isAr ? 'رصيد فعلي' : 'Actual balance'} amount={actual} isAr={isAr} strong />
      <div
        className={cn(
          'rounded-lg px-2.5 py-2 text-[11px] font-black flex items-center justify-between',
          diff === 0
            ? 'bg-slate-50 text-slate-700'
            : diff < 0
              ? 'bg-rose-50 text-rose-700'
              : 'bg-emerald-50 text-emerald-700',
        )}
      >
        <span className="inline-flex items-center gap-1">
          <RotateCcw size={12} />
          {isAr ? 'عجز / زيادة' : 'Shortage / Surplus'}
        </span>
        <span className="font-mono">
          {diff > 0 ? '+' : ''}
          {money(diff, isAr)}
        </span>
      </div>
      {report?.treasury_name ? (
        <p className="text-[10px] text-slate-500 font-semibold">
          {isAr ? 'الخزينة:' : 'Treasury:'} {report.treasury_name}
        </p>
      ) : null}
    </div>
  );
}
