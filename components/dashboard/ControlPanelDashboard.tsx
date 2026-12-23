import React, { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Bell,
  Bookmark,
  Check,
  CreditCard,
  DollarSign,
  Landmark,
  RotateCcw,
  ShoppingBag,
  Users,
  ArrowLeftRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import {
  fetchControlPanelDashboard,
  type ControlPanelDashboardDto,
} from '@/lib/api/dashboard';
import {
  ExpenseDetailModal,
  type ExpenseType,
  getExpenseRows,
  getMetricInvoices,
  MetricDetailModal,
} from './controlPanelStudioDetails';

type Period = 'today' | 'yesterday' | 'week';
type Split = { labelAr: string; labelEn: string; amount: number; color: 'green' | 'red' | 'amber' | 'sky' | 'white' };

function fmt(n: number) {
  return n.toLocaleString('en-US');
}

function money(raw: string | number | null | undefined): number {
  if (raw == null) return 0;
  const n = Number(String(raw).replace(/,/g, ''));
  return Number.isFinite(n) ? n : 0;
}

function MetricCard({
  titleEn,
  titleAr,
  lang,
  value,
  splits,
  icon,
  valueColor = 'white',
  textColorCustom,
  borderCustom,
}: {
  titleEn: string;
  titleAr: string;
  lang: string;
  value: number;
  splits: Split[];
  icon: ReactNode;
  valueColor?: 'white' | 'green' | 'red';
  textColorCustom?: string;
  borderCustom?: string;
}) {
  const isAr = lang === 'ar';
  const [open, setOpen] = useState(false);
  const rows = getMetricInvoices(titleAr);
  return (
    <>
    <motion.div
      whileHover={{ y: -2 }}
      onClick={() => setOpen(true)}
      style={borderCustom ? { borderColor: borderCustom } : undefined}
      className={cn(
        'p-3.5 py-3 rounded-[8px] border shadow-sm transition-all relative group h-full flex flex-col justify-between min-h-[140px] cursor-pointer shadow-black/10',
        borderCustom ? 'bg-[#0a1945]' : 'bg-[#0a1945] border-[#0e2759] hover:border-blue-800',
      )}
    >
      <div className="pointer-events-none absolute top-0 right-0 h-16 w-16 translate-x-8 -translate-y-8 rounded-bl-full bg-white/5 transition-all group-hover:translate-x-6 group-hover:-translate-y-6" />
      <div className="relative z-10 flex shrink-0 items-start justify-between gap-2.5 sm:gap-3 rtl:flex-row-reverse">
        <p
          style={textColorCustom ? { color: textColorCustom } : undefined}
          className={cn(
            'min-w-0 flex-1 text-[11px] font-black uppercase leading-tight tracking-wider transition-colors group-hover:opacity-90 md:text-xs rtl:ml-2 ltr:mr-2',
            textColorCustom ? '' : 'text-blue-200 group-hover:text-white',
          )}
        >
          {isAr ? titleAr : titleEn}
        </p>
        <div className="shrink-0 rounded-[8px] bg-white/10 p-1.5 transition-colors group-hover:bg-white/20">{icon}</div>
      </div>
      <div className="relative z-10 my-2 flex shrink-0 justify-end rtl:justify-start">
        <div className="text-right rtl:text-left">
          <h4
            style={textColorCustom ? { color: textColorCustom } : undefined}
            className={cn(
              'text-2xl font-black tracking-tighter drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]',
              textColorCustom
                ? ''
                : valueColor === 'green'
                  ? 'text-emerald-400'
                  : valueColor === 'red'
                    ? 'text-rose-500'
                    : 'text-white',
            )}
          >
            {value > 0 && valueColor === 'green' ? `+${fmt(value)}` : fmt(value)}{' '}
            <span
              style={textColorCustom ? { color: textColorCustom } : undefined}
              className={cn(
                'whitespace-nowrap text-[10px] font-medium opacity-70',
                !textColorCustom &&
                  (valueColor === 'green' ? 'text-emerald-300' : valueColor === 'red' ? 'text-rose-300' : 'text-blue-300'),
              )}
            >
              EGP
            </span>
          </h4>
          <p
            style={textColorCustom ? { color: textColorCustom, opacity: 0.8 } : undefined}
            className={cn(
              'mt-0.5 text-[8px] font-bold uppercase tracking-widest md:text-[9px] rtl:text-left',
              textColorCustom ? '' : 'text-slate-400',
            )}
          >
            {isAr ? 'الصافي' : 'Net Total'}
          </p>
        </div>
      </div>
      {splits.length > 0 ? (
        <div
          style={{ borderColor: borderCustom || '#1c57b8' }}
          className={cn(
            'relative z-10 mt-auto grid w-full shrink-0 border-t pt-2 rtl:flex-row-reverse',
            splits.length === 3 ? 'grid-cols-3' : 'grid-cols-2',
          )}
        >
          {splits.map((split, idx) => {
            const tone =
              split.color === 'white'
                ? 'text-white'
                : split.color === 'red' || split.amount < 0
                  ? 'text-rose-400'
                  : split.color === 'green'
                    ? 'text-emerald-400'
                    : split.color === 'amber'
                      ? 'text-amber-400'
                      : split.color === 'sky'
                        ? 'text-sky-400'
                        : 'text-blue-400';
            return (
              <div
                key={`${split.labelEn}-${idx}`}
                style={{ borderColor: borderCustom || '#1c57b8' }}
                className={cn(
                  'px-1 text-center',
                  idx < splits.length - 1 ? 'border-r rtl:border-r-0 rtl:border-l' : '',
                )}
              >
                <span
                  style={textColorCustom ? { color: textColorCustom } : undefined}
                  className={cn('block truncate text-xs font-black md:text-sm', !textColorCustom && tone)}
                >
                  {split.color === 'red' && split.amount > 0
                    ? fmt(split.amount)
                    : split.amount > 0
                      ? `+${fmt(split.amount)}`
                      : fmt(split.amount)}
                </span>
                <span
                  title={isAr ? split.labelAr : split.labelEn}
                  className="block truncate text-[9px] font-bold tracking-normal text-slate-300 opacity-95 sm:text-[10px]"
                >
                  {isAr ? split.labelAr : split.labelEn}
                </span>
              </div>
            );
          })}
        </div>
      ) : null}
    </motion.div>
    <MetricDetailModal
      open={open}
      onClose={() => setOpen(false)}
      titleEn={titleEn}
      titleAr={titleAr}
      lang={lang}
      rows={rows}
    />
    </>
  );
}

function ExpenseCard({
  titleEn,
  titleAr,
  titleArText,
  lang,
  amount,
  amountColor = 'default',
  borderCustom,
  isThreeCardRow,
  type,
}: {
  titleEn: ReactNode;
  titleAr: ReactNode;
  titleArText?: string;
  lang: string;
  amount: number;
  amountColor?: 'default' | 'green' | 'red';
  borderCustom?: string;
  isThreeCardRow?: boolean;
  type?: ExpenseType;
}) {
  const isAr = lang === 'ar';
  const [open, setOpen] = useState(false);
  const rows = getExpenseRows(type, amount);
  const amountCls =
    amountColor === 'green' ? 'text-emerald-400' : amountColor === 'red' ? 'text-rose-500' : 'text-white group-hover:text-orange-400 transition-colors';
  const unitCls =
    amountColor === 'green' ? 'text-emerald-300' : amountColor === 'red' ? 'text-rose-300' : 'text-slate-500';

  return (
    <>
    <motion.div
      whileHover={{ scale: 1.01, y: -2 }}
      onClick={() => setOpen(true)}
      style={borderCustom ? { borderColor: borderCustom } : undefined}
      className={cn(
        'group w-full cursor-pointer rounded-[8px] bg-[#0a1945] shadow-lg transition-all duration-200',
        borderCustom ? 'border' : 'border border-[#0e2759] hover:border-[#FF6900]',
        isThreeCardRow
          ? 'flex h-[46px] min-h-[46px] flex-row items-center justify-between px-3.5 py-1.5 md:flex md:h-full md:min-h-[85px] md:flex-col md:justify-between md:p-3.5'
          : 'flex h-full min-h-[85px] flex-col justify-between p-3 sm:p-3.5',
      )}
    >
      {isThreeCardRow ? (
        <>
          <div className="flex w-full items-center justify-between md:hidden">
            <p className="text-xs font-black uppercase leading-tight tracking-wider text-blue-200 rtl:text-right">
              {isAr ? titleAr : titleEn}
            </p>
            <div className="flex items-center gap-2 rtl:flex-row-reverse">
              <div className={cn('text-sm font-black tracking-tight', amountCls)}>
                {fmt(amount)} <span className={cn('text-[9px] font-normal', unitCls)}>EGP</span>
              </div>
              <div className="flex items-center justify-center rounded-[4px] border border-white/10 bg-white/5 p-1 text-slate-400 transition-all group-hover:border-[#FF6900] group-hover:text-[#FF6900]">
                <CreditCard size={12} />
              </div>
            </div>
          </div>
          <div className="hidden w-full md:block">
            <p className="mb-2 text-[11px] font-black uppercase leading-tight tracking-wider text-blue-200 md:text-xs rtl:text-right">
              {isAr ? titleAr : titleEn}
            </p>
            <div className="flex items-center justify-between rtl:flex-row-reverse">
              <div className={cn('text-base font-black tracking-tight md:text-lg', amountCls)}>
                {fmt(amount)} <span className={cn('text-[10px] font-normal', unitCls)}>EGP</span>
              </div>
              <div className="flex items-center justify-center rounded-[6px] border border-white/10 bg-white/5 p-1.5 text-slate-400 transition-all group-hover:border-[#FF6900] group-hover:text-[#FF6900]">
                <CreditCard size={14} />
              </div>
            </div>
          </div>
        </>
      ) : (
        <>
          <p className="mb-1.5 text-[10px] font-black uppercase leading-tight tracking-wider text-blue-200 md:text-[11px] rtl:text-right">
            {isAr ? titleAr : titleEn}
          </p>
          <div className="flex items-center justify-between rtl:flex-row-reverse">
            <div className={cn('text-sm font-black tracking-tight md:text-lg', amountCls)}>
              {fmt(amount)} <span className={cn('text-[10px] font-normal', unitCls)}>EGP</span>
            </div>
            <div className="flex items-center justify-center rounded-[6px] border border-white/10 bg-white/5 p-1 text-slate-400 transition-all group-hover:border-[#FF6900] group-hover:text-[#FF6900] md:p-1.5">
              <CreditCard size={14} />
            </div>
          </div>
        </>
      )}
    </motion.div>
    <ExpenseDetailModal
      open={open}
      onClose={() => setOpen(false)}
      titleEn={titleEn}
      titleAr={titleAr}
      titleArText={titleArText}
      lang={lang}
      rows={rows}
    />
    </>
  );
}

function FundCard({
  lang,
  revenueTotal = 0,
  visaAmt = 0,
  walletsAmt = 0,
  cashAmt = 0,
}: {
  lang: string;
  revenueTotal?: number;
  visaAmt?: number;
  walletsAmt?: number;
  cashAmt?: number;
}) {
  const isAr = lang === 'ar';
  return (
    <div className="relative overflow-hidden rounded-[8px] border border-[#FF6900] bg-[#0a1945] p-3.5 shadow-xl sm:p-4 md:p-5">
      <div className="pointer-events-none absolute top-0 right-0 -mt-40 -mr-40 h-80 w-80 rounded-full bg-orange-500/10 blur-3xl" />
      <div className="relative z-10 hidden flex-col justify-between gap-4 sm:flex md:flex-row md:items-center lg:gap-6">
        <div className="min-w-[190px] shrink-0 space-y-0.5 sm:space-y-1 ltr:text-left rtl:text-right lg:min-w-[220px]">
          <h2 className="text-base font-black text-white sm:text-lg md:text-xl">{isAr ? 'إجمالي الإيرادات' : 'Total Revenue'}</h2>
          <p className="text-[11px] font-bold text-[#FF6900] opacity-90 sm:text-xs">
            {isAr ? 'النقدية قبل المصروفات' : 'Shift Cash Net Before Expenses'}
          </p>
          <div className="flex items-baseline gap-2 pt-1 ltr:flex-row ltr:justify-start rtl:flex-row-reverse rtl:justify-end">
            <span className="text-2xl font-black tracking-tight text-white sm:text-3xl">{fmt(revenueTotal)}</span>
            <span className="text-xs font-medium text-slate-300">EGP</span>
          </div>
        </div>
        <div className="grid min-w-0 w-full flex-1 grid-cols-3 gap-2.5 sm:gap-3 md:gap-4">
          {[
            { labelAr: 'فيزا', labelEn: 'Visa', amount: visaAmt, bar: 'bg-blue-500', valueCls: 'text-white', border: 'border-white/10 hover:border-white/25' },
            { labelAr: 'محافظ إلكترونية', labelEn: 'E-Wallets', amount: walletsAmt, bar: 'bg-purple-500', valueCls: 'text-white', border: 'border-white/10 hover:border-white/25' },
            { labelAr: 'نقد كاش فعلى', labelEn: 'Actual Cash', amount: cashAmt, bar: 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]', valueCls: 'text-emerald-400', border: 'border-[#FF6900]/40 hover:border-[#FF6900]' },
          ].map((tile) => (
            <div
              key={tile.labelEn}
              className={cn(
                'flex h-[77px] min-w-0 flex-col justify-between gap-2 rounded-[8px] border bg-[#03091e]/85 p-2.5 shadow-inner transition-all sm:p-3 md:p-3.5',
                tile.border,
              )}
              style={{ borderRadius: 8 }}
            >
              <p
                className="h-[22px] truncate text-[11px] font-bold text-white/90 sm:text-xs md:text-sm ltr:text-left rtl:text-right"
                style={{ marginTop: -7, height: 22 }}
              >
                {isAr ? tile.labelAr : tile.labelEn}
              </p>
              <div
                className="flex h-[27px] items-center gap-2 ltr:flex-row ltr:justify-start rtl:flex-row-reverse rtl:justify-start"
                style={{ height: 27, marginBottom: -10 }}
              >
                <div className={cn('h-4 w-1.5 shrink-0 rounded-full sm:h-5', tile.bar)} />
                <div className="flex min-w-0 items-baseline gap-1 truncate">
                  <span className={cn('whitespace-nowrap text-sm font-black sm:text-base md:text-lg', tile.valueCls)}>
                    {fmt(tile.amount)}
                  </span>
                  <span className="text-[10px] font-medium text-slate-400">EGP</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="relative z-10 flex w-full flex-col gap-2.5 sm:hidden">
        <div className="flex w-full items-center justify-between gap-2 rounded-[8px] border border-white/15 bg-[#03091e]/85 p-3 shadow-inner rtl:flex-row-reverse">
          <div className="ltr:text-left rtl:text-right">
            <h3 className="text-sm font-black text-white">{isAr ? 'إجمالي الإيرادات' : 'Total Revenue'}</h3>
            <p className="text-[11px] font-bold text-[#FF6900]">{isAr ? 'النقدية قبل المصروفات' : 'Shift Cash Net Before Expenses'}</p>
          </div>
          <div className="flex shrink-0 items-baseline gap-1.5 rtl:flex-row-reverse">
            <span className="text-lg font-black text-white">{fmt(revenueTotal)}</span>
            <span className="text-[10px] font-medium text-slate-300">EGP</span>
          </div>
        </div>
        {[
          { labelAr: 'فيزا', labelEn: 'Visa', amount: visaAmt, bar: 'bg-blue-500', valueCls: 'text-white' },
          { labelAr: 'محافظ إلكترونية', labelEn: 'E-Wallets', amount: walletsAmt, bar: 'bg-purple-500', valueCls: 'text-white' },
          { labelAr: 'نقد كاش فعلى', labelEn: 'Actual Cash', amount: cashAmt, bar: 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]', valueCls: 'text-emerald-400', border: 'border-[#FF6900]/40' },
        ].map((tile) => (
          <div
            key={tile.labelEn}
            className={cn(
              'flex w-full items-center justify-between gap-2 rounded-[8px] border bg-[#03091e]/85 p-3 shadow-inner rtl:flex-row-reverse',
              tile.border ?? 'border-white/10',
            )}
          >
            <div className="flex items-center gap-2 rtl:flex-row-reverse">
              <div className={cn('h-4 w-1.5 shrink-0 rounded-full', tile.bar)} />
              <span className="text-xs font-bold text-white/90">{isAr ? tile.labelAr : tile.labelEn}</span>
            </div>
            <div className="flex shrink-0 items-baseline gap-1.5 rtl:flex-row-reverse">
              <span className={cn('text-base font-black', tile.valueCls)}>{fmt(tile.amount)}</span>
              <span className="text-[10px] font-medium text-slate-400">EGP</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function TreasuryNetCard({
  lang,
  treasuryNet = 0,
  openingBal = 0,
  walletsAmt = 0,
  cashAmt = 0,
}: {
  lang: string;
  treasuryNet?: number;
  openingBal?: number;
  walletsAmt?: number;
  cashAmt?: number;
}) {
  const isAr = lang === 'ar';
  return (
    <motion.div
      whileHover={{ scale: 1.01, y: -2 }}
      style={{ height: '168.76px', backgroundColor: '#08388E', borderColor: '#1c57b8' }}
      className="flex h-[168.76px] cursor-pointer flex-col gap-4 rounded-[8px] border border-[#1c57b8] px-6 py-4.5 text-white shadow-xl shadow-blue-950/40 transition-all hover:opacity-95"
    >
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div className="flex items-center gap-4 rtl:flex-row-reverse">
          <div className="flex-shrink-0 rounded-[8px] bg-white/5 p-2.5 backdrop-blur-md">
            <DollarSign size={32} />
          </div>
          <div className="rtl:text-right">
            <h2 className="text-base font-black leading-tight text-white md:text-lg">
              {isAr ? 'صافى رصيد الخزنه الرئيسيه' : 'Main Treasury Net Balance'}
            </h2>
            <p className="text-[10px] font-bold uppercase tracking-wider text-white/80 md:text-[11px]">
              {isAr ? 'النقدية بعد خصم المصروفات' : 'Net Cash After Expenses'}
            </p>
            <p className="mt-0.5 text-[12px] font-bold uppercase tracking-wider text-[#FF6900]" style={{ fontSize: 12, color: '#FF6900' }}>
              {isAr ? 'رصيد اول المده :' : 'Opening Balance:'}{' '}
              <span className="font-mono text-[17px] font-black text-[#FF6900]" style={{ fontSize: 17, color: '#FF6900' }}>
                {fmt(openingBal)} {isAr ? 'ج.م' : 'EGP'}
              </span>
            </p>
          </div>
        </div>
        <div className="self-end text-3xl font-black text-white md:self-auto md:text-left md:text-4xl rtl:md:text-right" style={{ color: '#ffffff' }}>
          {fmt(treasuryNet)} <span className="text-lg text-white">EGP</span>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 border-t border-white/20 pt-4" style={{ marginTop: -11 }}>
        <div className="flex h-[58.83px] flex-col justify-center rounded-[8px] border border-white/15 bg-white/10 p-3 backdrop-blur-md" style={{ height: '58.8333px' }}>
          <p className="mb-1 text-[10px] font-black uppercase tracking-widest text-white/90 md:text-[11px] rtl:text-right">
            {isAr ? 'محافظ الكترونيه' : 'E-Wallets'}
          </p>
          <div className="border-l-4 border-white/40 pl-2.5 text-[18.75px] font-bold text-white rtl:border-r-4 rtl:border-l-0 rtl:pr-2.5 rtl:pl-0" style={{ fontSize: '18.75px' }}>
            {fmt(walletsAmt)} <span className="text-[10px] font-medium text-white/80">EGP</span>
          </div>
        </div>
        <div className="flex h-[58.83px] flex-col justify-center rounded-[8px] border border-white/15 bg-white/10 p-3 backdrop-blur-md" style={{ height: '58.8333px' }}>
          <p className="mb-1 text-[10px] font-black uppercase tracking-widest text-white/90 md:text-[11px] rtl:text-right">
            {isAr ? 'نقد كاش' : 'Cash (Hand)'}
          </p>
          <div className="border-l-4 border-emerald-400/60 pl-2.5 text-[18.75px] font-bold text-emerald-400 rtl:border-r-4 rtl:border-l-0 rtl:pr-2.5 rtl:pl-0" style={{ fontSize: '18.75px' }}>
            {fmt(cashAmt)} <span className="text-[10px] font-medium text-emerald-300">EGP</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function BranchSalesCard({ lang }: { lang: string }) {
  const branches = [] as { nameEn: string; nameAr: string; sales: number; target: number; color: string }[];
  return (
    <div className="rounded-[8px] border border-gray-300 bg-white p-6 shadow-sm">
      <div className="mb-8 flex items-center justify-between rtl:flex-row-reverse">
        <h2 className="text-lg font-bold text-[#0a1945]">{lang === 'ar' ? 'مبيعات الفروع' : 'Total Branch Sales'}</h2>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-bold text-slate-600 md:text-xs">
          {lang === 'ar' ? 'إجمالي المبيعات' : 'Total Sales'}
        </span>
      </div>
      <div className="space-y-6">
        {branches.map((branch) => (
          <div key={branch.nameEn} className="space-y-2 rtl:text-right">
            <div className="flex justify-between text-sm rtl:flex-row-reverse">
              <span className="font-bold text-slate-700">{lang === 'ar' ? branch.nameAr : branch.nameEn}</span>
              <span className="font-black text-slate-900">
                {fmt(branch.sales)} EGP
              </span>
            </div>
            <div className="flex h-3 w-full items-center overflow-hidden rounded-full bg-slate-100 rtl:justify-end">
              <motion.div
                initial={{ width: 0 }}
                whileInView={{ width: `${(branch.sales / branch.target) * 100}%` }}
                className={cn('h-full rounded-full shadow-sm', branch.color)}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function AlertsRow({
  lang,
  bankTotal = 0,
  checksDue = 0,
  pendingShifts = [],
}: {
  lang: string;
  bankTotal?: number;
  checksDue?: number;
  pendingShifts?: Array<{ cashier: string; close_label: string; amount: string; tag: string; live: boolean }>;
}) {
  const isAr = lang === 'ar';
  const [shifts, setShifts] = useState(
    [] as { id: number; cashierAr: string; cashierEn: string; dateAr: string; dateEn: string; amount: number; timeAgoAr: string; timeAgoEn: string }[],
  );
  useEffect(() => {
    setShifts(
      pendingShifts.map((s, i) => ({
        id: i + 1,
        cashierAr: s.cashier,
        cashierEn: s.cashier,
        dateAr: s.close_label,
        dateEn: s.close_label,
        amount: money(s.amount),
        timeAgoAr: s.live ? 'مباشر' : s.tag,
        timeAgoEn: s.live ? 'Live' : s.tag,
      })),
    );
  }, [pendingShifts]);
  const [toast, setToast] = useState<string | null>(null);
  const due = checksDue;
  const total = bankTotal;
  const covered = total >= due;
  const delta = Math.abs(total - due);

  const receive = (id: number, name: string, amount: number) => {
    setShifts((prev) => prev.filter((s) => s.id !== id));
    const msg = isAr
      ? `تم استلام وردية الكاشير (${name}) بقيمة ${fmt(amount)} ج.م بنجاح وتحويلها للخزينة الرئيسية!`
      : `Shift for Cashier (${name}) of ${fmt(amount)} EGP received and transferred to Treasury!`;
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const resetShifts = () => {
    setShifts([]);
  };

  return (
    <div className="space-y-4">
      <AnimatePresence>
        {toast ? (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="flex items-center justify-between gap-3 rounded-[8px] border border-blue-500 bg-[#0a1945] p-3 px-4 text-xs text-white shadow-lg md:text-sm"
          >
            <div className="flex items-center gap-2 rtl:flex-row-reverse">
              <Check className="flex-shrink-0 animate-bounce text-emerald-400" size={18} />
              <span className="font-semibold">{toast}</span>
            </div>
            <button type="button" onClick={() => setToast(null)} className="ml-1 font-bold text-blue-300 hover:text-white">
              {isAr ? 'إغلاق' : 'Close'}
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="flex flex-col justify-between rounded-[8px] border border-gray-300 bg-white p-5 shadow-sm transition-all hover:shadow-md">
          <div>
            <div className="mb-5 flex items-center justify-between rtl:flex-row-reverse">
              <div className="rtl:text-right">
                <h3 className="text-base font-bold text-[#0a1945]">{isAr ? 'حالة البنوك' : 'Bank Status'}</h3>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 md:text-xs">
                  {isAr ? 'مواءمة أرصدة البنوك مع الشيكات الصادرة والمسحوبة' : 'Bank balances & cheques cashing cover'}
                </p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-blue-100 text-[#0a1945] shadow-inner">
                <Landmark size={20} />
              </div>
            </div>
            <div className="mb-5 space-y-2.5">
              <div className="rounded-[8px] border border-dashed border-gray-300 bg-slate-50 p-3 text-center text-xs font-semibold text-slate-400 md:text-sm">
                {isAr ? 'لا توجد حسابات بنكية مسجلة' : 'No bank accounts registered'}
              </div>
              <div className="flex items-center justify-between rounded-[8px] border border-[#FF6900] bg-orange-50/50 p-2.5 transition-all hover:bg-orange-50 rtl:flex-row-reverse">
                <span className="text-xs font-bold text-[#FF6900] md:text-sm">{isAr ? 'مجموع أرصدة البنوك' : 'Total Bank Balances'}</span>
                <span className="text-sm font-black text-[#FF6900] md:text-base">
                  {fmt(total)} <span className="text-[10px] font-bold text-[#FF6900]/80">EGP</span>
                </span>
              </div>
            </div>
            <div className="space-y-3 rounded-[8px] border border-gray-300 bg-slate-50/50 p-3.5">
              <div className="flex items-center justify-between text-xs md:text-sm rtl:flex-row-reverse">
                <div className="rtl:text-right">
                  <p className="font-extrabold text-slate-600">{isAr ? 'شيكات مستحقة خلال الشهر' : 'Cheques Due This Month'}</p>
                  <p className="text-[9px] font-bold text-slate-400">{isAr ? 'إجمالي الدفعات الآجلة والكمبيالات' : 'All deferred non-cash payments'}</p>
                </div>
                <span className="font-black text-rose-600">
                  {fmt(due)} <span className="text-[9px] font-semibold text-slate-400">EGP</span>
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-black/65 pt-2.5 rtl:flex-row-reverse">
                <div className="flex items-center gap-2.5 rtl:flex-row-reverse">
                  {covered ? (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500 text-white shadow-[0_0_8px_rgba(16,185,129,0.4)]">
                      <Check size={18} strokeWidth={3} />
                    </div>
                  ) : (
                    <div className="relative flex h-8 w-8 animate-pulse items-center justify-center rounded-full bg-rose-500 text-white shadow-[0_0_12px_rgba(244,63,94,0.6)]">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
                      <AlertTriangle size={16} className="relative z-10" />
                    </div>
                  )}
                  <div className="text-left rtl:text-right">
                    <p className={cn('text-xs font-black leading-none', covered ? 'text-emerald-600' : 'text-rose-600')}>
                      {covered
                        ? isAr
                          ? 'الأرصدة مغطاة بالكامل'
                          : 'Fund Covered Perfectly'
                        : isAr
                          ? 'عجز في تغطية الشيكات'
                          : 'Insufficient Balance Alert'}
                    </p>
                  </div>
                </div>
                <div className="text-right rtl:text-left">
                  <span className={cn('text-sm font-black md:text-base', covered ? 'text-emerald-600' : 'text-rose-600')}>
                    {covered ? `+${fmt(delta)}` : `-${fmt(delta)}`}{' '}
                    <span className="text-[10px] font-bold text-slate-400">EGP</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-[8px] border border-gray-300 bg-white p-5 shadow-sm transition-all hover:shadow-md">
          <div>
            <div className="mb-5 flex items-center justify-between rtl:flex-row-reverse">
              <div className="rtl:text-right">
                <div className="flex items-center justify-end gap-1.5 lg:justify-start rtl:flex-row-reverse">
                  <h3 className="text-base font-bold text-[#0a1945]">{isAr ? 'ورديات معلقة' : 'Pending Shifts'}</h3>
                  {shifts.length > 0 ? (
                    <span className="animate-pulse rounded-full bg-orange-100 px-1.5 py-0.5 text-[10px] font-black text-orange-600">
                      {shifts.length}
                    </span>
                  ) : null}
                </div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 md:text-xs">
                  {isAr ? 'ورديات مغلقة لم يتم استلامها من طرف أمين الخزنة رئيسياً' : 'Closed shifts awaiting main treasury approval'}
                </p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-orange-100 text-orange-600 shadow-inner">
                <Bell size={20} />
              </div>
            </div>
            <div className="space-y-2.5">
              <AnimatePresence mode="popLayout">
                {shifts.length > 0 ? (
                  shifts.map((shift) => (
                    <motion.div
                      key={shift.id}
                      layout
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20, scale: 0.95 }}
                      transition={{ duration: 0.2 }}
                      className="flex items-center justify-between gap-2 rounded-[8px] border border-gray-300 bg-slate-50/50 p-2.5 transition-all hover:border-orange-500/30 hover:bg-slate-50 hover:shadow-sm rtl:flex-row-reverse"
                    >
                      <div className="flex items-center gap-2.5 rtl:flex-row-reverse">
                        <div className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-orange-50 text-[10px] font-black text-orange-600">
                          {shift.timeAgoAr === 'منذ 10 د' ? 'Live' : isAr ? shift.timeAgoAr : shift.timeAgoEn}
                        </div>
                        <div className="text-left rtl:text-right">
                          <p className="text-xs font-extrabold text-slate-800 md:text-sm">
                            {isAr ? `الكاشير: ${shift.cashierAr}` : `Cashier: ${shift.cashierEn}`}
                          </p>
                          <p className="mt-0.5 text-[9px] font-bold text-slate-400 md:text-[10px]">
                            {isAr ? `الإغلاق: ${shift.dateAr}` : `Closed: ${shift.dateEn}`}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 rtl:flex-row-reverse">
                        <span className="whitespace-nowrap text-xs font-black text-[#0a1945] md:text-sm">
                          {fmt(shift.amount)} <span className="text-[9px] font-medium text-slate-400">EGP</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => receive(shift.id, isAr ? shift.cashierAr : shift.cashierEn, shift.amount)}
                          className="flex items-center justify-center gap-0.5 whitespace-nowrap rounded-[8px] bg-emerald-500 px-2.5 py-1 text-[9px] font-extrabold text-white shadow-sm transition-all hover:bg-emerald-600 hover:shadow md:text-[10px]"
                          style={{ width: 80, height: 30 }}
                        >
                          <Check size={10} strokeWidth={3} />
                          <span>{isAr ? 'استلام' : 'Receive'}</span>
                        </button>
                      </div>
                    </motion.div>
                  ))
                ) : (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex flex-col items-center justify-center space-y-2 rounded-[8px] border-2 border-dashed border-gray-300 p-6 text-center"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 shadow-inner">
                      <Check size={20} strokeWidth={2.5} />
                    </div>
                    <div className="text-center">
                      <p className="text-xs font-extrabold text-slate-700 md:text-sm">
                        {isAr ? 'جميع الورديات مستلمة بانتظام!' : 'All Shifts Confirmed!'}
                      </p>
                      <p className="mt-0.5 text-[10px] font-semibold text-slate-400">
                        {isAr ? 'تم تحويل كافة المبالغ بنجاح إلى الخزينة الرئيسية.' : 'All cashier shifts have been received safely.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={resetShifts}
                      className="mt-2 flex items-center justify-center gap-1 text-[9px] font-bold text-blue-500 underline hover:text-blue-600 md:text-[10px]"
                    >
                      <RotateCcw size={10} />
                      {isAr ? 'إعادة تعيين للتجربة' : 'Reset mock shifts'}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function AttendanceCard({ lang }: { lang: string }) {
  const isAr = lang === 'ar';
  const splitName = (name: string) => {
    const parts = name.trim().split(/\s+/);
    return parts.length <= 1 ? { first: name, rest: '' } : { first: parts[0], rest: parts.slice(1).join(' ') };
  };
  const rows = [] as { nameEn: string; nameAr: string; time: string; delayEn: string; delayAr: string; status: "on-time" | "delayed" | "absent" }[];

  return (
    <div className="overflow-hidden rounded-[8px] border border-gray-300 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-gray-300 p-6 rtl:flex-row-reverse">
        <h2 className="text-lg font-bold text-[#0a1945]">{isAr ? 'الحضور والإنصراف' : 'Employee Attendance'}</h2>
        <Users size={20} className="text-orange-500" />
      </div>
      <div className="overflow-x-auto scrollbar-hide">
        <table className="studio-attendance-table w-full text-left text-xs md:text-sm rtl:text-right">
          <thead>
            <tr className="studio-attendance-head bg-slate-50 text-left text-[10px] font-bold tracking-wider text-slate-500 md:text-xs rtl:text-right">
              <th className="w-6 px-2 py-3 sm:px-3 md:w-auto md:px-6">{isAr ? 'الحالة' : 'Status'}</th>
              <th className="min-w-[70px] px-2 py-3 sm:px-3 md:w-auto md:px-6">{isAr ? 'الموظف' : 'Employee Name'}</th>
              <th className="min-w-[50px] px-2 py-3 sm:px-3 md:w-auto md:px-6">{isAr ? 'وقت الحضور' : 'Arrival Time'}</th>
              <th className="min-w-[40px] px-2 py-3 sm:px-3 md:w-auto md:px-6">{isAr ? 'التأخير' : 'Delay'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-300">
            {rows.map((row, idx) => {
              const name = isAr ? row.nameAr : row.nameEn;
              const { first, rest } = splitName(name);
              return (
                <tr
                  key={idx}
                  className={cn(
                    'transition-colors',
                    row.status === 'absent' ? 'bg-slate-50 text-slate-900' : 'text-slate-600 hover:bg-slate-50',
                  )}
                >
                  <td className="px-2 py-3 sm:px-3 md:px-6">
                    {row.status === 'on-time' ? (
                      <div className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white md:h-6 md:w-6">
                        <Check size={14} className="scale-75 md:scale-100" />
                      </div>
                    ) : null}
                    {row.status === 'delayed' ? <div className="h-4 w-4 animate-pulse rounded-full bg-amber-400 md:h-6 md:w-6" /> : null}
                    {row.status === 'absent' ? (
                      <div className="h-4 w-4 animate-pulse rounded-full bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.6)] md:h-6 md:w-6" />
                    ) : null}
                  </td>
                  <td className="max-w-[80px] break-words px-2 py-3 text-[10px] font-bold leading-tight whitespace-normal sm:px-3 md:max-w-none md:px-6 md:text-sm md:whitespace-nowrap">
                    <div className="flex flex-col">
                      <span>{first}</span>
                      {rest ? <span className="mt-0.5 text-[9px] font-medium text-slate-400 md:text-xs">{rest}</span> : null}
                    </div>
                  </td>
                  <td className="px-2 py-3 sm:px-3 md:px-6">
                    <div className="flex flex-col text-[10px] leading-tight md:hidden rtl:items-end">
                      {row.time !== '-' ? (
                        <>
                          <span>{row.time.split(' ')[0]}</span>
                          <span className="opacity-80">{row.time.split(' ')[1]}</span>
                        </>
                      ) : (
                        <span>-</span>
                      )}
                    </div>
                    <div className="hidden whitespace-nowrap md:block">{row.time}</div>
                  </td>
                  <td
                    className={cn(
                      'px-2 py-3 font-bold sm:px-3 md:px-6',
                      row.status === 'delayed' ? 'text-amber-500' : row.status === 'on-time' ? 'text-emerald-500' : 'text-rose-500',
                    )}
                  >
                    <div className="flex w-min flex-col text-[10px] leading-tight md:hidden rtl:items-end">
                      {row.status === 'delayed' ? (
                        <>
                          <span>{isAr ? 'تأخير' : 'Delay'}</span>
                          <span className="whitespace-nowrap opacity-90">
                            {isAr ? row.delayAr.replace('تأخير ', '') : row.delayEn.replace(' Delay', '')}
                          </span>
                        </>
                      ) : row.status === 'on-time' ? (
                        <>
                          <span>{isAr ? 'في' : 'On'}</span>
                          <div className="flex items-center gap-0.5 rtl:flex-row-reverse">
                            <span>{isAr ? 'الموعد' : 'Time'}</span>
                            <Check size={10} className="flex-shrink-0 text-emerald-500" />
                          </div>
                        </>
                      ) : (
                        <span>{isAr ? row.delayAr : row.delayEn}</span>
                      )}
                    </div>
                    <div className="hidden items-center gap-1.5 whitespace-nowrap md:flex rtl:flex-row-reverse rtl:justify-end">
                      <span>{isAr ? row.delayAr : row.delayEn}</span>
                      {row.status === 'on-time' ? <Check size={14} /> : null}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ControlPanelDashboard() {
  const { locale, isRtl } = useLanguage();
  const lang = locale === 'ar' || isRtl ? 'ar' : 'en';
  const [period, setPeriod] = useState<Period>('today');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [dash, setDash] = useState<ControlPanelDashboardDto | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await fetchControlPanelDashboard({
          period,
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
        });
        if (cancelled) return;
        setDash(data);
        setDateFrom((prev) => prev || data.period?.date_from || '');
        setDateTo((prev) => prev || data.period?.date_to || '');
      } catch (e) {
        console.error('control panel load failed', e);
        if (!cancelled) setDash(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [period, dateFrom, dateTo]);

  const cash = dash?.kpis?.cash_sales;
  const reserved = dash?.kpis?.net_reservations;
  const credit = dash?.kpis?.net_credit_sales;
  const advances = dash?.kpis?.credit_advances;
  const installments = dash?.kpis?.installment_collections;
  const expenses = dash?.expenses;

  const cashNet = money(cash?.net);
  const cashSales = money(cash?.sales);
  const cashReturns = money(cash?.returns);
  const reservedNet = money(reserved?.net);
  const reservedSales = money(reserved?.sales);
  const reservedReturns = money(reserved?.returns);
  const creditNet = money(credit?.net);
  const creditSales = money(credit?.sales);
  const installmentNet = money(installments?.net);
  const installmentSales = money(installments?.sales);
  const advancesNet = money(advances?.net);
  const advancesSales = money(advances?.sales);
  const grandNet = money(dash?.kpis?.grand_net);
  const revenueTotal = money(dash?.revenue?.total);
  const revenueCash = money(dash?.revenue?.actual_cash);
  const revenueVisaWallets = money(dash?.revenue?.visa_wallets);
  const treasuryNet = money(dash?.treasury?.net_total);
  const treasuryCash = money(dash?.treasury?.cash_hand);
  const treasuryWallets = money(dash?.treasury?.visa_wallets);

  const generalExp = money(expenses?.general_expenses);
  const salariesExp = money(expenses?.salaries_advances);
  const supplierCash = money(expenses?.supplier_payments_cash);
  const supplierChq = money(expenses?.supplier_payments_chq);
  const bankDeposit = money(expenses?.bank_deposit);
  const ownerWithdrawals = money(expenses?.owner_withdrawals);
  const ownerDeposit = money(expenses?.owner_deposit_treasury);
  const paidChecks = money(expenses?.paid_checks);
  const totalExpenses = money(dash?.total_expenses);

  return (
    <div className="studio-dashboard mx-auto max-w-[1700px] space-y-5 pb-12 font-sans">
      <div className="flex flex-col gap-4 pb-2 pt-0 transition-all sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="bg-gradient-to-br from-[#0a1945] to-blue-800 bg-clip-text text-3xl font-bold tracking-tight text-transparent text-slate-900">
            {lang === 'ar' ? 'لوحة التحكم' : 'Dashboard'}
          </h1>
        </div>
      </div>

      <div className="studio-dashboard-period-bar flex flex-col items-center justify-between gap-4 rounded-[8px] border border-gray-300/60 bg-white/50 p-2 shadow-sm backdrop-blur-sm md:flex-row-reverse">
        <div className="flex items-center gap-1 rounded-[8px] bg-slate-100/50 p-1 rtl:flex-row-reverse">
          {(
            [
              { id: 'today' as const, labelEn: 'Today', labelAr: 'اليوم' },
              { id: 'yesterday' as const, labelEn: 'Yesterday', labelAr: 'أمس' },
              { id: 'week' as const, labelEn: 'Week', labelAr: 'الأسبوع' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPeriod(tab.id)}
              className={cn(
                'cursor-pointer rounded-[8px] px-4 py-1.5 text-sm font-bold transition-all',
                period === tab.id ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-500 hover:text-slate-800',
              )}
            >
              {lang === 'ar' ? tab.labelAr : tab.labelEn}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <div
            className="studio-dashboard-period-dates mr-2 flex items-center gap-1.5 border border-gray-300 bg-white px-2 text-xs font-bold shadow-sm transition-colors focus-within:border-orange-400 rtl:mr-0 rtl:ml-2 rtl:flex-row-reverse"
            style={{ height: 32, borderRadius: 8 }}
          >
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-[110px] cursor-pointer border-none bg-transparent text-slate-600 outline-none"
              aria-label={lang === 'ar' ? 'من تاريخ' : 'From date'}
            />
            <span className="text-slate-400">-</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-[110px] cursor-pointer border-none bg-transparent text-slate-600 outline-none"
              aria-label={lang === 'ar' ? 'إلى تاريخ' : 'To date'}
            />
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <MetricCard
            titleEn="Net Cash Sales"
            titleAr="صافي مبيعات نقدية"
            lang={lang}
            value={cashNet}
            splits={[
              { labelAr: 'مبيعات', labelEn: 'Sales', amount: cashSales, color: 'green' },
              { labelAr: 'مردودات', labelEn: 'Returns', amount: cashReturns < 0 ? cashReturns : -Math.abs(cashReturns), color: 'red' },
            ]}
            icon={<DollarSign className="text-emerald-400" size={18} />}
          />
          <MetricCard
            titleEn="Net Customer Bookings"
            titleAr="صافي حجوزات العملاء"
            lang={lang}
            value={reservedNet}
            splits={[
              { labelAr: 'حجز', labelEn: 'Booking', amount: reservedSales, color: 'green' },
              { labelAr: 'رد حجز', labelEn: 'Refund', amount: reservedReturns < 0 ? reservedReturns : -Math.abs(reservedReturns), color: 'red' },
            ]}
            icon={<Bookmark className="text-sky-400" size={18} />}
          />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <MetricCard
            titleEn="Net Sales (Credit / Installment)"
            titleAr="صافى مبيعات ( اجل / تقسيط )"
            lang={lang}
            value={creditNet + installmentNet}
            splits={[
              { labelAr: 'أجل', labelEn: 'Credit', amount: creditSales, color: 'green' },
              { labelAr: 'تقسيط', labelEn: 'Installments', amount: installmentSales, color: 'green' },
            ]}
            icon={<CreditCard className="text-orange-400" size={18} />}
          />
          <MetricCard
            titleEn="Net Down Payments"
            titleAr="صافي دفعات مقدمة"
            lang={lang}
            value={advancesNet}
            splits={[
              { labelAr: 'إجمالي أجل', labelEn: 'Total Credit', amount: advancesSales, color: 'green' },
              { labelAr: 'إجمالي تقسيط', labelEn: 'Total Installments', amount: 0, color: 'green' },
            ]}
            icon={<DollarSign className="text-blue-400" size={18} />}
          />
          <MetricCard
            titleEn="Net Customer Collections"
            titleAr="صافي تحصيل من العملاء"
            lang={lang}
            value={installmentNet}
            splits={[
              { labelAr: 'أقساط', labelEn: 'Installments', amount: installmentSales, color: 'green' },
              { labelAr: 'دفعات', labelEn: 'Payments', amount: advancesSales, color: 'green' },
            ]}
            icon={<Users className="text-sky-400" size={18} />}
          />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <MetricCard
            titleEn="Interest (Credit / Installment Profits)"
            titleAr="فوائد ( ارباح اجل / تقسيط )"
            lang={lang}
            value={0}
            splits={[
              { labelAr: 'أجل', labelEn: 'Credit', amount: 0, color: 'green' },
              { labelAr: 'تقسيط', labelEn: 'Installments', amount: 0, color: 'green' },
            ]}
            icon={<CreditCard className="text-emerald-400" size={18} />}
          />
          <MetricCard
            titleEn="Gross Total Sales"
            titleAr="اجمالى مبيعات"
            lang={lang}
            value={grandNet}
            textColorCustom="#09d62b"
            borderCustom="#10b981"
            splits={[
              { labelAr: 'نقدي', labelEn: 'Cash', amount: cashNet, color: 'green' },
              { labelAr: 'أجل', labelEn: 'Credit', amount: creditNet, color: 'green' },
              { labelAr: 'تقسيط', labelEn: 'Installments', amount: installmentNet, color: 'green' },
            ]}
            icon={<DollarSign style={{ color: '#09d62b' }} size={18} />}
          />
        </div>
      </div>

      <FundCard
        lang={lang}
        revenueTotal={revenueTotal}
        visaAmt={revenueVisaWallets}
        walletsAmt={0}
        cashAmt={revenueCash}
      />

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <ExpenseCard titleEn="General Expenses" titleAr="المصروفات العامة" titleArText="المصروفات العامة" lang={lang} amount={generalExp} type="general" />
          <ExpenseCard titleEn="Salaries + Advances" titleAr="الرواتب والسلف" titleArText="الرواتب والسلف" lang={lang} amount={salariesExp} type="salaries" />
          <ExpenseCard
            titleEn="Supplier Payments - Cash"
            titleAr={
              <>
                مدفوعات موردين - <span className="font-black text-emerald-400">نقدى</span>
              </>
            }
            titleArText="مدفوعات موردين - نقدى"
            lang={lang}
            amount={supplierCash}
            amountColor="green"
            type="supplier"
          />
          <ExpenseCard
            titleEn={
              <>
                Cheque Payments - <span className="font-bold text-emerald-400">From Treasury</span>
              </>
            }
            titleAr={
              <>
                سداد شيكات - <span className="font-black text-emerald-400">من الخزينه</span>
              </>
            }
            titleArText="سداد شيكات - من الخزينه"
            lang={lang}
            amount={paidChecks}
            type="supplier_cheques"
          />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <MetricCard
            titleEn="Total Purchases"
            titleAr="إجمالي مشتريات"
            lang={lang}
            value={0}
            splits={[
              { labelAr: 'نقدي', labelEn: 'Cash', amount: 0, color: 'green' },
              { labelAr: 'أجل', labelEn: 'Credit', amount: 0, color: 'green' },
            ]}
            icon={<ShoppingBag className="text-amber-400" size={18} />}
          />
          <MetricCard
            titleEn="Purchase Returns"
            titleAr="مردودات مشتريات"
            lang={lang}
            value={0}
            splits={[
              { labelAr: 'أجل', labelEn: 'Credit', amount: 0, color: 'red' },
              { labelAr: 'نقدي', labelEn: 'Cash', amount: 0, color: 'red' },
            ]}
            icon={<RotateCcw className="text-rose-400" size={18} />}
          />
          <MetricCard
            titleEn="Net Owner Deposits / Withdrawals"
            titleAr="صافى ايداعات / مسحوبات المالك"
            lang={lang}
            value={ownerDeposit - ownerWithdrawals}
            valueColor="green"
            splits={[
              { labelAr: 'إيداعات', labelEn: 'Deposits', amount: ownerDeposit, color: 'green' },
              { labelAr: 'مسحوبات', labelEn: 'Withdrawals', amount: ownerWithdrawals, color: 'red' },
            ]}
            icon={<ArrowLeftRight className="text-emerald-400" size={18} />}
          />
        </div>
        <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-3">
          <ExpenseCard
            titleEn={
              <>
                Total Outflows - <span className="font-bold text-rose-500">Cash</span>
              </>
            }
            titleAr={
              <>
                اجمالى مدفوعات - <span className="font-black text-rose-500">نقدى</span>
              </>
            }
            titleArText="اجمالى مدفوعات - نقدى"
            lang={lang}
            amount={totalExpenses}
            amountColor="red"
            isThreeCardRow
            borderCustom="#ef4444"
            type="total_cash_outflows"
          />
          <ExpenseCard
            titleEn="Bank Deposit"
            titleAr="إيداع بنكي"
            titleArText="إيداع بنكي"
            lang={lang}
            amount={bankDeposit}
            isThreeCardRow
            borderCustom="#1c57b8"
            type="bank_deposit"
          />
          <ExpenseCard
            titleEn={
              <>
                Supplier Payments - <span className="font-bold text-[#FF6900]">Cheques</span>
              </>
            }
            titleAr={
              <>
                مدفوعات موردين - <span className="font-black text-[#FF6900]">شيكات</span>
              </>
            }
            titleArText="مدفوعات موردين - شيكات"
            lang={lang}
            amount={supplierChq}
            isThreeCardRow
            borderCustom="#1c57b8"
            type="paid_cheques"
          />
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <TreasuryNetCard
          lang={lang}
          treasuryNet={treasuryNet}
          openingBal={0}
          walletsAmt={treasuryWallets}
          cashAmt={treasuryCash}
        />
      </div>

      <BranchSalesCard lang={lang} />
      <AlertsRow
        lang={lang}
        bankTotal={money(dash?.bank_total)}
        checksDue={money(dash?.checks_due_month)}
        pendingShifts={dash?.pending_shifts || []}
      />
      <AttendanceCard lang={lang} />
    </div>
  );
}
