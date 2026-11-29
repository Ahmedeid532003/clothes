import React, { useState } from 'react';
import { Plus, type LucideIcon } from 'lucide-react';
import { cn } from '../lib/utils';
import { AccountDataTable, type AccountColumn } from './AccountDataTable';

type Props = {
  lang: 'ar' | 'en';
  icon: LucideIcon;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  addLabelAr: string;
  addLabelEn: string;
  rows: any[];
  columns: AccountColumn[];
  searchKeys: string[];
  searchPlaceholderAr: string;
  searchPlaceholderEn: string;
};

export function AccountCrudTab({
  lang,
  icon: Icon,
  titleAr,
  titleEn,
  subtitleAr,
  subtitleEn,
  addLabelAr,
  addLabelEn,
  rows: initialRows,
  columns,
  searchKeys,
  searchPlaceholderAr,
  searchPlaceholderEn,
}: Props) {
  const isAr = lang === 'ar';
  const [rows, setRows] = useState(initialRows);
  const [toast, setToast] = useState<string | null>(null);

  const triggerToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  return (
    <div className={cn('space-y-4', isAr ? 'rtl font-[Cairo]' : 'ltr')} dir={isAr ? 'rtl' : 'ltr'}>
      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-4 py-2 rounded-xl text-xs font-bold z-50">
          {toast}
        </div>
      )}

      <div className="bg-white shadow-sm border border-gray-300 rounded-[12px] h-[76px] px-[10px] py-3 -mx-[8px] flex items-center justify-between gap-3">
        <div className="overflow-hidden">
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-2 truncate">
            <Icon className="w-5 h-5 text-orange-500 shrink-0" />
            {isAr ? titleAr : titleEn}
          </h2>
          <p className="text-[10px] text-slate-500 mt-0.5 truncate">{isAr ? subtitleAr : subtitleEn}</p>
        </div>
        <button
          type="button"
          onClick={() => triggerToast(isAr ? `فتح نموذج: ${addLabelAr}` : `Open: ${addLabelEn}`)}
          className="h-9 px-4 bg-[#FF6900] hover:bg-[#e65c00] text-white rounded-[8px] text-[12px] font-black flex items-center gap-1.5 shadow-sm shrink-0"
        >
          <Plus size={14} />
          {isAr ? addLabelAr : addLabelEn}
        </button>
      </div>

      <AccountDataTable
        lang={lang}
        rows={rows}
        columns={columns}
        searchKeys={searchKeys}
        searchPlaceholderAr={searchPlaceholderAr}
        searchPlaceholderEn={searchPlaceholderEn}
        onToast={triggerToast}
        onView={() => triggerToast(isAr ? 'عرض' : 'View')}
        onEdit={() => triggerToast(isAr ? 'تعديل' : 'Edit')}
        onDelete={(row) => {
          setRows((prev) => prev.filter((r) => r.id !== row.id));
          triggerToast(isAr ? 'تم الحذف' : 'Deleted');
        }}
      />
    </div>
  );
}
