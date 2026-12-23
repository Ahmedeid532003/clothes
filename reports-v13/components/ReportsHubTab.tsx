import React, { useEffect, useState } from 'react';
import { ChartColumn } from 'lucide-react';
import { cn } from '../lib/utils';
import { fetchControlPanelDashboard, type ControlPanelDashboardDto } from '@/lib/api/dashboard';
import {
  fetchIncomeStatementReport,
  fetchTrialBalanceReport,
} from '@/lib/canvas/accountingPersistence';

/** Hub wired to control-panel + financial report APIs (no static demo numbers). */
export function ReportsHubTab({ lang }: { lang: 'ar' | 'en' }) {
  const isAr = lang === 'ar';
  const [dash, setDash] = useState<ControlPanelDashboardDto | null>(null);
  const [income, setIncome] = useState<{ total_revenue?: string; total_expenses?: string; net_profit?: string } | null>(null);
  const [tbBalanced, setTbBalanced] = useState<boolean | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (!localStorage.getItem('access_token')) {
          setLoading(false);
          return;
        }
        const today = new Date();
        const from = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().slice(0, 10);
        const to = today.toISOString().slice(0, 10);
        const [d, is, tb] = await Promise.all([
          fetchControlPanelDashboard({ period: 'today' }).catch(() => null),
          fetchIncomeStatementReport({ from_date: from, to_date: to }).catch(() => null),
          fetchTrialBalanceReport({ as_of: to }).catch(() => null),
        ]);
        if (cancelled) return;
        setDash(d);
        if (is) {
          setIncome({
            total_revenue: String((is as any).total_revenue ?? '0'),
            total_expenses: String((is as any).total_expenses ?? '0'),
            net_profit: String((is as any).net_profit ?? (is as any).net_income ?? '0'),
          });
        }
        if (tb) setTbBalanced(Boolean((tb as any).is_balanced));
      } catch (e: any) {
        if (!cancelled) setError(e?.message || String(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const copy = {
    title: isAr ? 'تقارير وتحليلات العمليات' : 'Operations Analytics',
    subtitle: isAr
      ? 'بيانات حقيقية من لوحة التحكم والتقارير المالية'
      : 'Live data from control panel and financial reports',
    branches: isAr ? 'مبيعات الفروع' : 'Branch sales',
    financials: isAr ? 'ملخص قائمة الدخل (الشهر)' : 'Income statement (month)',
  };

  const branchRows = dash?.branch_sales || [];

  return (
    <div
      className={cn(
        'bg-white border border-slate-100 rounded-3xl p-6 shadow-xs space-y-6',
        isAr ? 'rtl font-[Cairo]' : 'ltr',
      )}
      dir={isAr ? 'rtl' : 'ltr'}
    >
      <div>
        <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
          <ChartColumn className="text-orange-500 w-5 h-5" />
          {copy.title}
        </h3>
        <p className="text-slate-400 text-xs">{copy.subtitle}</p>
      </div>

      {loading && <p className="text-sm text-slate-500">{isAr ? 'جاري التحميل…' : 'Loading…'}</p>}
      {error && <p className="text-sm text-rose-600">{error}</p>}

      {!loading && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: isAr ? 'صافي اليوم' : 'Net today', value: dash?.kpis?.grand_net || '0' },
            { label: isAr ? 'إيرادات' : 'Revenue', value: dash?.revenue?.total || income?.total_revenue || '0' },
            { label: isAr ? 'مصروفات' : 'Expenses', value: dash?.total_expenses || income?.total_expenses || '0' },
            {
              label: isAr ? 'ميزان المراجعة' : 'Trial balance',
              value:
                tbBalanced == null ? '—' : tbBalanced ? (isAr ? 'متوازن' : 'Balanced') : isAr ? 'غير متوازن' : 'Off',
            },
          ].map((kpi) => (
            <div key={kpi.label} className="border border-slate-100 rounded-2xl p-4">
              <p className="text-[11px] font-bold text-slate-400 uppercase">{kpi.label}</p>
              <p className="text-lg font-black text-slate-800 mt-1 font-mono">{kpi.value}</p>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="border border-slate-100 rounded-2xl p-5">
          <h4 className="text-sm font-bold text-slate-800 mb-4">{copy.branches}</h4>
          {branchRows.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              {isAr ? 'لا توجد مبيعات فروع في الفترة' : 'No branch sales in period'}
            </p>
          ) : (
            <div className="space-y-4">
              {branchRows.map((row) => (
                <div key={row.branch_id || row.name}>
                  <div className="flex justify-between text-xs font-semibold mb-1 text-slate-600">
                    <span>{row.name}</span>
                    <span>
                      {row.value} ({row.pct}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-orange-500 h-full rounded-full"
                      style={{ width: `${Math.min(100, Math.max(0, Number(row.pct) || 0))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="border border-slate-100 rounded-2xl p-5">
          <h4 className="text-sm font-bold text-slate-800 mb-4">{copy.financials}</h4>
          <div className="divide-y divide-slate-100 space-y-3 text-xs">
            <div className="flex justify-between py-2">
              <span className="font-bold text-slate-700">{isAr ? 'إجمالي الإيرادات' : 'Total revenue'}</span>
              <span className="font-mono font-bold text-emerald-600">{income?.total_revenue || '0'}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="font-bold text-slate-700">{isAr ? 'إجمالي المصروفات' : 'Total expenses'}</span>
              <span className="font-mono font-bold text-rose-600">{income?.total_expenses || '0'}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="font-bold text-slate-700">{isAr ? 'صافي الدخل' : 'Net income'}</span>
              <span className="font-mono font-bold text-slate-800">{income?.net_profit || '0'}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="font-bold text-slate-700">{isAr ? 'نقدية الخزينة' : 'Cash on hand'}</span>
              <span className="font-mono font-bold text-slate-800">{dash?.treasury?.cash_hand || '0'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
