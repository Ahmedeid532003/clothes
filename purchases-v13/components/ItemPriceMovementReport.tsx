import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { cn } from '../lib/utils';
import type { PriceMovementItem } from '@/lib/api/purchaseReports';

interface ItemPriceMovementReportProps {
  lang: 'ar' | 'en';
  items?: PriceMovementItem[];
  loading?: boolean;
  error?: string;
}

function isZeroDiff(value: string | number | null | undefined): boolean {
  if (value == null || value === '') return true;
  const n = Number(String(value).replace(/,/g, '').trim());
  return Number.isFinite(n) ? n === 0 : String(value).trim() === '0' || String(value).trim() === '0.00';
}

export function ItemPriceMovementReport({
  lang,
  items = [],
  loading = false,
  error = '',
}: ItemPriceMovementReportProps) {
  const isAr = lang === 'ar';
  const [searchTerm, setSearchTerm] = useState('');

  const filteredData = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        (item.name_ar || '').toLowerCase().includes(q) ||
        (item.name_en || '').toLowerCase().includes(q) ||
        (item.barcode || '').toLowerCase().includes(q) ||
        (item.code || '').toLowerCase().includes(q) ||
        (item.model || '').toLowerCase().includes(q),
    );
  }, [items, searchTerm]);

  const totals = useMemo(() => {
    let qty = 0;
    let amount = 0;
    let change = 0;
    let lines = 0;
    for (const item of filteredData) {
      change += Number(String(item.total_change || '0').replace(/,/g, '')) || 0;
      for (const d of item.details || []) {
        const q = Number(String(d.quantity || '0').replace(/,/g, '')) || 0;
        const p = Number(String(d.purchase_price || '0').replace(/,/g, '')) || 0;
        qty += q;
        amount += q * p;
        lines += 1;
      }
    }
    const fmt = (n: number) =>
      n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return {
      items: filteredData.length,
      lines,
      quantity: fmt(qty),
      amount: fmt(amount),
      change: fmt(change),
    };
  }, [filteredData]);

  return (
    <div className={cn('h-full flex flex-col space-y-4', isAr && 'font-[Cairo]')} dir={isAr ? 'rtl' : 'ltr'}>
      <div className="bg-white px-4 rounded-[8px] border border-gray-200 shadow-sm -mt-[14px] min-h-[45px] py-1.5 -mx-[8px] flex flex-wrap items-center justify-between gap-2">
        <div className="relative w-full md:w-[392px]">
          <Search className="absolute left-3 rtl:right-3 rtl:left-auto top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder={isAr ? 'بحث بالباركود أو اسم الصنف...' : 'Search by barcode or name...'}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full h-[32px] bg-slate-50 border border-gray-300 focus:border-[#FF6900] rounded-[8px] pl-10 rtl:pl-4 rtl:pr-10 pr-4 text-sm outline-none transition-colors font-bold"
            dir={isAr ? 'rtl' : 'ltr'}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="bg-white border border-[#FF6900] text-[#FF6900] text-[11px] font-black px-3 py-1.5 rounded-full">
            {isAr ? `الأصناف: ${totals.items}` : `Items: ${totals.items}`}
          </span>
          <span className="bg-white border border-gray-300 text-slate-700 text-[11px] font-black px-3 py-1.5 rounded-full">
            {isAr ? `الأسطر: ${totals.lines}` : `Lines: ${totals.lines}`}
          </span>
          <span className="bg-white border border-gray-300 text-slate-700 text-[11px] font-black px-3 py-1.5 rounded-full">
            {isAr ? `الكمية: ${totals.quantity}` : `Qty: ${totals.quantity}`}
          </span>
          <span className="bg-white border border-gray-300 text-slate-700 text-[11px] font-black px-3 py-1.5 rounded-full">
            {isAr ? `القيمة: ${totals.amount}` : `Value: ${totals.amount}`}
          </span>
          <span className="bg-white border border-[#FF6900] text-[#FF6900] text-[11px] font-black px-3 py-1.5 rounded-full">
            {isAr ? `اجمالى التغير: ${totals.change}` : `Total change: ${totals.change}`}
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-auto -mx-[8px] pb-20">
        {loading ? (
          <p className="p-10 text-center text-sm font-bold text-slate-500">{isAr ? 'جاري التحميل…' : 'Loading…'}</p>
        ) : error ? (
          <p className="p-10 text-center text-sm font-bold text-rose-600">{error}</p>
        ) : filteredData.length === 0 ? (
          <p className="p-10 text-center text-sm font-bold text-slate-400">
            {isAr
              ? 'لا توجد حركات مطابقة للمعاملات المحددة.'
              : 'No movements match the selected parameters.'}
          </p>
        ) : (
          <div className="flex flex-col gap-5">
            {filteredData.map((item) => {
              const titleParts = [
                item.model || item.code,
                isAr ? item.name_ar : item.name_en || item.name_ar,
                isAr ? item.brand_ar : item.brand_en || item.brand_ar,
              ].filter(Boolean);
              let itemQty = 0;
              let itemAmount = 0;
              for (const d of item.details || []) {
                const q = Number(String(d.quantity || '0').replace(/,/g, '')) || 0;
                const p = Number(String(d.purchase_price || '0').replace(/,/g, '')) || 0;
                itemQty += q;
                itemAmount += q * p;
              }
              const itemQtyLabel = itemQty.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              });
              const itemAmountLabel = itemAmount.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              });

              return (
                <div
                  key={item.product_id}
                  className="bg-white border border-gray-200 rounded-[8px] overflow-hidden shadow-sm"
                >
                  {/* Product header — matches reference: barcode pill + title | total change pill */}
                  <div className="bg-white px-3 sm:px-4 py-3 flex flex-row items-center justify-between gap-3 overflow-x-auto">
                    <div className="flex flex-row items-center gap-2.5 min-w-0">
                      <div className="bg-white px-3 py-1.5 border border-gray-300 rounded-full text-slate-600 text-[11px] font-bold whitespace-nowrap shrink-0">
                        {isAr ? 'الباركود' : 'Barcode'}:{' '}
                        <span className="font-mono font-black text-slate-500">
                          {item.barcode || item.code || '—'}
                        </span>
                      </div>
                      <h3 className="text-[13px] sm:text-[14px] font-black text-[#0a1945] whitespace-nowrap truncate">
                        {titleParts.join(' | ')}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="bg-white px-3 py-1.5 border border-gray-300 rounded-full text-slate-700 text-[11px] font-bold whitespace-nowrap">
                        {isAr ? 'الكمية' : 'Qty'}:{' '}
                        <span className="font-black text-slate-800 ms-1">{itemQtyLabel}</span>
                      </div>
                      <div className="bg-white px-3 py-1.5 border border-gray-300 rounded-full text-slate-700 text-[11px] font-bold whitespace-nowrap">
                        {isAr ? 'القيمة' : 'Value'}:{' '}
                        <span className="font-black text-slate-800 ms-1">{itemAmountLabel}</span>
                      </div>
                      <div className="bg-white px-3.5 py-1.5 border border-[#FF6900] rounded-full text-slate-700 text-[11px] font-bold whitespace-nowrap">
                        {isAr ? 'اجمالي التغير' : 'Total Change'}:{' '}
                        <span className="text-[#FF6900] font-black text-[13px] ms-1">{item.total_change}</span>
                      </div>
                    </div>
                  </div>

                  {/* Always show table (horizontal scroll on small screens) — reference design */}
                  <div className="overflow-x-auto border-t border-gray-200">
                    <table className="w-full min-w-[760px] border-collapse text-[12px] font-bold text-slate-700">
                      <thead>
                        <tr className="bg-[#FF6900] text-white select-none">
                          <th className="px-3 py-2.5 text-center whitespace-nowrap font-extrabold">
                            {isAr ? 'التاريخ' : 'Date'}
                          </th>
                          <th className="px-3 py-2.5 text-center whitespace-nowrap font-extrabold">
                            {isAr ? 'رقم المستند' : 'Doc Number'}
                          </th>
                          <th className="px-3 py-2.5 text-center whitespace-nowrap font-extrabold">
                            {isAr ? 'الكميه' : 'Qty'}
                          </th>
                          <th className="px-3 py-2.5 text-center whitespace-nowrap font-extrabold">
                            {isAr ? 'سعر الشراء' : 'Purchase Price'}
                          </th>
                          <th className="px-3 py-2.5 text-center whitespace-nowrap font-extrabold">
                            {isAr ? 'الفرق ف السعر' : 'Price Diff'}
                          </th>
                          <th className="px-3 py-2.5 text-center whitespace-nowrap font-extrabold">
                            {isAr ? 'المستخدم' : 'User'}
                          </th>
                          <th className="px-3 py-2.5 text-center whitespace-nowrap font-extrabold">
                            {isAr ? 'الفرع' : 'Branch'}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {item.details.map((detail, dIdx) => {
                          const zero = isZeroDiff(detail.price_difference);
                          return (
                            <tr
                              key={`${detail.doc_id}-${dIdx}`}
                              className="bg-white hover:bg-orange-50/40 transition-colors"
                            >
                              <td className="px-3 py-2.5 text-center whitespace-nowrap border border-gray-200 text-slate-700">
                                {detail.date_display || detail.date}
                              </td>
                              <td className="px-3 py-2.5 text-center whitespace-nowrap border border-gray-200">
                                <span className="text-[#2563eb] font-black hover:underline cursor-pointer">
                                  {detail.doc_number}
                                </span>
                              </td>
                              <td className="px-3 py-2.5 text-center whitespace-nowrap border border-gray-200 text-slate-700">
                                {detail.quantity}
                              </td>
                              <td className="px-3 py-2.5 text-center whitespace-nowrap border border-gray-200 text-slate-700">
                                {detail.purchase_price}
                              </td>
                              <td
                                className={cn(
                                  'px-3 py-2.5 text-center whitespace-nowrap border border-gray-200 font-black',
                                  zero ? 'text-slate-700' : 'text-[#FF6900]',
                                )}
                              >
                                {detail.price_difference}
                              </td>
                              <td className="px-3 py-2.5 text-center whitespace-nowrap border border-gray-200 text-slate-700">
                                {isAr ? detail.user_ar : detail.user_en}
                              </td>
                              <td className="px-3 py-2.5 text-center whitespace-nowrap border border-gray-200 text-slate-700">
                                {isAr ? detail.branch_ar : detail.branch_en}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot>
                        <tr className="bg-orange-50 font-black text-[#0a1945]">
                          <td className="px-3 py-2.5 text-center border border-gray-200" colSpan={2}>
                            {isAr ? 'الإجمالي' : 'Total'}
                          </td>
                          <td className="px-3 py-2.5 text-center border border-gray-200 text-[#FF6900]">
                            {itemQtyLabel}
                          </td>
                          <td className="px-3 py-2.5 text-center border border-gray-200 text-[#FF6900]" colSpan={2}>
                            {isAr ? `القيمة: ${itemAmountLabel}` : `Value: ${itemAmountLabel}`}
                          </td>
                          <td className="px-3 py-2.5 text-center border border-gray-200" colSpan={2}>
                            {isAr ? `التغير: ${item.total_change}` : `Change: ${item.total_change}`}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
