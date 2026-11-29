/* eslint-disable @typescript-eslint/no-explicit-any */
// @ts-nocheck
/**
 * Ported from AI Studio sales — Coming Soon stub (exact parity).
 */
import React from 'react';

export function SalesReturnsTab({ lang }: { lang: 'ar' | 'en' }) {
  return (
    <div className="flex items-center justify-center h-64 text-slate-500 font-bold">
      {lang === 'ar' ? 'فواتير مردود المبيعات - قريباً' : 'Sales Returns - Coming Soon'}
    </div>
  );
}
