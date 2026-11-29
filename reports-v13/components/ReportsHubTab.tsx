import React from 'react';
import { ChartColumn } from 'lucide-react';
import { cn } from '../lib/utils';

/** AI Studio `ne==="reports"` hub — categories share + top products. */
export function ReportsHubTab({ lang }: { lang: 'ar' | 'en' }) {
  const isAr = lang === 'ar';

  const copy = {
    title: isAr ? 'تقارير وتحليلات العمليات التفاعلية' : 'Real-time Operations Analytics',
    subtitle: isAr
      ? 'تفصيل أداء الوحدات ونسب صافي الربح'
      : 'Top performing units breakdown and net profit ratios',
    categoriesShare: isAr ? 'مستوى توزع البضاعة حسب الفئة' : 'Inventory Level Share By Category',
    topProducts: isAr ? 'المنتجات الأكثر مبيعاً وتحقيقاً للربح' : 'Best Performing Products',
  };

  const categories = [
    { name: 'T-Shirts & Tops', meta: '45 units (38%)', width: '38%', color: 'bg-orange-500' },
    { name: 'Slim Fit Jeans', meta: '85 units (48%)', width: '48%', color: 'bg-blue-500' },
    { name: 'Corporate Dresses', meta: '12 units (10%)', width: '10%', color: 'bg-[#0a1945]' },
  ];

  const topProducts = [
    { name: 'Slim Fit Denim Jeans', badge: '83 Solved' },
    { name: 'Classic Summer T-Shirt', badge: '41 Solved' },
    { name: 'Leather Casual Sneakers', badge: '23 Solved' },
  ];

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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="border border-slate-100 rounded-2xl p-5">
          <h4 className="text-sm font-bold text-slate-800 mb-4">{copy.categoriesShare}</h4>
          <div className="space-y-4">
            {categories.map((row) => (
              <div key={row.name}>
                <div className="flex justify-between text-xs font-semibold mb-1 text-slate-600">
                  <span>{row.name}</span>
                  <span>{row.meta}</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div className={cn(row.color, 'h-full rounded-full')} style={{ width: row.width }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="border border-slate-100 rounded-2xl p-5">
          <h4 className="text-sm font-bold text-slate-800 mb-4">{copy.topProducts}</h4>
          <div className="divide-y divide-slate-100 space-y-3">
            {topProducts.map((row) => (
              <div key={row.name} className="flex justify-between items-center py-2 text-xs">
                <span className="font-bold text-slate-700">{row.name}</span>
                <span className="font-mono bg-emerald-50 text-emerald-600 font-bold px-2 py-0.5 rounded">
                  {row.badge}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
