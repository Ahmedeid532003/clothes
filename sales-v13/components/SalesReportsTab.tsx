/* eslint-disable @typescript-eslint/no-explicit-any */
// @ts-nocheck
/**
 * Ported from AI Studio sales — Coming Soon stub (exact parity).
 */
import React from 'react';

export function SalesReportsTab({ lang }: { lang: 'ar' | 'en' }) {
  return (
    <div className="flex items-center justify-center h-64 text-slate-500 font-bold">
      {lang === 'ar' ? 'تقارير المبيعات - قريباً' : 'Sales Reports - Coming Soon'}
    </div>
  );
}
