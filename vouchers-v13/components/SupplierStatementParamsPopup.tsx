import React, { useState } from 'react';
import { ArrowRightLeft, X, RotateCcw, Lock, ChevronDown, Search, Check } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';

type Lang = 'ar' | 'en';

export type StatementParams = {
  season: string;
  searchTerm: string;
  supplier?: any;
  showFullMovement: boolean;
  fromDate: string;
  toDate: string;
};

type Props = {
  lang: Lang;
  onClose: () => void;
  onSubmit: (params: StatementParams) => void;
  initialSupplier?: any;
  isSupplierLocked?: boolean;
  supplierOptions?: string[];
};

function SingleSelect({
  label,
  options,
  selected,
  onChange,
  isAr,
}: {
  label: string;
  options: string[];
  selected: string;
  onChange: (v: string) => void;
  isAr: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const fn = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', fn);
    return () => document.removeEventListener('mousedown', fn);
  }, []);
  const filtered = search ? options.filter((o) => o.toLowerCase().includes(search.toLowerCase())) : options;
  return (
    <div className="relative w-full" ref={ref}>
      <div onClick={() => setOpen(!open)} className="w-full bg-white h-10 border border-gray-300 text-slate-700 text-xs font-bold px-3 rounded-lg flex justify-between items-center cursor-pointer hover:border-orange-300 transition shadow-2xs">
        <span className={cn('truncate flex-1', !selected && 'text-slate-400 font-normal', isAr ? 'text-right' : 'text-left')}>{selected || label}</span>
        <ChevronDown size={14} className={cn('text-slate-400 transition-transform', open && 'rotate-180')} />
      </div>
      {open && (
        <div className="absolute z-[9999] top-full mt-1 w-full bg-white border border-gray-300 rounded-xl shadow-xl overflow-hidden flex flex-col max-h-[180px]">
          <div className="p-2 border-b border-gray-300 bg-slate-50/50">
            <div className="relative">
              <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={isAr ? 'بحث...' : 'Search...'} className="w-full bg-white border border-gray-300 rounded-md py-1.5 px-8 text-xs outline-none focus:border-orange-400" />
              <Search size={13} className={cn('absolute top-1/2 -translate-y-1/2 text-slate-400', isAr ? 'right-2.5' : 'left-2.5')} />
            </div>
          </div>
          <div className="overflow-y-auto p-1 flex-1">
            {filtered.map((opt) => (
              <div key={opt} onClick={() => { onChange(opt); setOpen(false); setSearch(''); }} className="flex items-center gap-2 p-2 hover:bg-slate-50 rounded-lg cursor-pointer text-xs font-bold text-slate-700">
                <div className={cn('w-4 h-4 rounded-full border flex items-center justify-center', selected === opt ? 'border-orange-500' : 'border-gray-300')}>
                  {selected === opt && <div className="w-2 h-2 rounded-full bg-orange-500" />}
                </div>
                <span>{opt}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function SupplierStatementParamsPopup({
  lang,
  onClose,
  onSubmit,
  initialSupplier,
  isSupplierLocked = false,
  supplierOptions,
}: Props) {
  const isAr = lang === 'ar';
  const lockedName =
    typeof initialSupplier === 'string'
      ? initialSupplier
      : initialSupplier?.name || initialSupplier?.supplierName || '';
  const [season, setSeason] = useState(isAr ? 'كل المواسم' : 'All Seasons');
  const [supplierName, setSupplierName] = useState(lockedName);
  const [showFull, setShowFull] = useState(true);
  const today = new Date().toISOString().split('T')[0];
  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);

  const seasons = [isAr ? 'كل المواسم' : 'All Seasons', 'موسم الصيف 2026', 'موسم الشتاء 2026', 'موسم الربيع 2026', 'موسم خريف 2026'];
  const suppliers =
    supplierOptions && supplierOptions.length > 0
      ? supplierOptions
      : ['الشركة العربية للمنسوجات', 'المصرية للتجارة', 'مصنع النور', 'شركة الامل', 'مكتب الروان للملابس', 'مكتب سارة للأزياء'];

  const handleSubmit = () => {
    onSubmit({
      season,
      searchTerm: supplierName || lockedName,
      supplier: initialSupplier,
      showFullMovement: showFull,
      fromDate: showFull ? '' : fromDate,
      toDate: showFull ? '' : toDate,
    });
  };

  return (
    <div className="fixed inset-0 z-[160] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm" dir={isAr ? 'rtl' : 'ltr'}>
      <motion.div initial={{ opacity: 0, scale: 0.95, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} className="bg-white rounded-[8px] shadow-2xl w-full max-w-2xl overflow-visible flex flex-col font-[Cairo] my-auto">
        <div className="px-5 bg-[#FF6900] text-white flex items-center justify-between rounded-t-[8px] h-[46px] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 bg-white/20 rounded-lg flex items-center justify-center shrink-0">
              <ArrowRightLeft size={16} className="text-white" />
            </div>
            <div>
              <h2 className="text-sm font-black leading-tight">{isAr ? 'معاملات تقرير كشف حساب مورد' : 'Supplier Statement Parameters'}</h2>
            </div>
          </div>
          <button type="button" onClick={onClose} className="w-7 h-7 rounded-[6px] bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-colors cursor-pointer" title={isAr ? 'إغلاق' : 'Close'}>
            <X size={15} />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-visible space-y-4 flex-1">
          <div className="border border-gray-300 bg-slate-50/70 rounded-[5px] p-3.5 space-y-3">
            <div className="flex items-center gap-2">
              <input type="checkbox" id="showFullMovementCheckbox" checked={showFull} onChange={(e) => setShowFull(e.target.checked)} className="w-4 h-4 text-[#FF6900] accent-[#FF6900] rounded-[3px] border-gray-300 focus:ring-orange-400 cursor-pointer" />
              <label htmlFor="showFullMovementCheckbox" className="text-xs font-black text-slate-800 cursor-pointer select-none" style={{ marginBottom: '4px', marginTop: '-11px' }}>
                {isAr ? 'عرض حركه المورد كامله' : 'Show full supplier movement'}
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col space-y-1">
                <label className="text-xs font-bold text-slate-700 px-0.5">{isAr ? 'من تاريخ' : 'From Date'}</label>
                <input type="date" value={fromDate} disabled={showFull} onChange={(e) => setFromDate(e.target.value)} className={cn('w-full h-10 border rounded-[5px] text-xs font-bold px-3 transition-all outline-none', showFull ? 'bg-slate-100 border-gray-200 text-slate-400 cursor-not-allowed opacity-75' : 'bg-white border-gray-300 text-slate-800 focus:border-[#FF6900] cursor-pointer shadow-2xs')} />
              </div>
              <div className="flex flex-col space-y-1">
                <label className="text-xs font-bold text-slate-700 px-0.5">{isAr ? 'الى تاريخ' : 'To Date'}</label>
                <input type="date" value={toDate} disabled={showFull} onChange={(e) => setToDate(e.target.value)} className={cn('w-full h-10 border rounded-[5px] text-xs font-bold px-3 transition-all outline-none', showFull ? 'bg-slate-100 border-gray-200 text-slate-400 cursor-not-allowed opacity-75' : 'bg-white border-gray-300 text-slate-800 focus:border-[#FF6900] cursor-pointer shadow-2xs')} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col space-y-1">
              <label className="text-xs font-black text-slate-800 px-1">{isAr ? 'المورد' : 'Supplier'}</label>
              {isSupplierLocked ? (
                <div className="w-full bg-slate-100/90 h-10 border border-gray-300 text-slate-900 font-black text-xs px-3 rounded-lg flex items-center justify-between shadow-2xs select-none">
                  <span className="truncate flex-1">{supplierName || lockedName || (isAr ? 'اسم المورد' : 'Supplier')}</span>
                  <Lock size={16} className="text-slate-400 shrink-0" />
                </div>
              ) : (
                <SingleSelect label={isAr ? 'اختيار اسم المورد ....' : 'Select Supplier Name...'} options={suppliers} selected={supplierName} onChange={setSupplierName} isAr={isAr} />
              )}
            </div>
            <div className="flex flex-col space-y-1">
              <label className="text-xs font-black text-slate-800 px-1">{isAr ? 'الموسم' : 'Season'}</label>
              <SingleSelect label={isAr ? 'اختر موسم معين ...' : 'Select a specific season...'} options={seasons} selected={season} onChange={setSeason} isAr={isAr} />
            </div>
          </div>

          <div className="bg-orange-50/60 border border-orange-200/70 rounded-lg p-3 text-xs font-bold text-slate-600 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#FF6900] shrink-0" />
            <span>
              {showFull
                ? isAr
                  ? 'سيتم استعراض كشف الحساب بجميع الحركات التاريخية للمورد المحدد.'
                  : 'Full historical movements will be displayed for the selected supplier.'
                : isAr
                  ? 'سيتم تطبيق فلترة الفترة المحددة بدقة على كشف حساب المورد.'
                  : 'The selected date period will be applied to the supplier statement.'}
            </span>
          </div>
        </div>

        <div className="px-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between h-[46px] rounded-b-[8px] shrink-0">
          <button type="button" onClick={onClose} className="flex items-center justify-center gap-1.5 px-4 h-[32px] border border-gray-300 text-slate-700 bg-white hover:bg-slate-100 rounded-[5px] text-[12px] font-bold transition-all shadow-xs cursor-pointer active:scale-95">
            <RotateCcw size={14} className="opacity-70" />
            <span>{isAr ? 'إلغاء ورجوع' : 'Cancel & Return'}</span>
          </button>
          <button type="button" onClick={handleSubmit} className="px-8 h-[32px] bg-[#FF6900] hover:bg-orange-600 text-white font-black rounded-[5px] text-[12px] shadow-sm transition-colors flex items-center justify-center cursor-pointer active:scale-95">
            {isAr ? 'استعراض' : 'Review'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}