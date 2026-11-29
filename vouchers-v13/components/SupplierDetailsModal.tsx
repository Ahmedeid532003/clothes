import React, { useState } from 'react';
import { Users, X, Printer, Download, RotateCcw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { ExportShareModal } from './ExportShareModal';

export type SupplierDetailsGroup = { id: string; nameAr: string; nameEn: string };

export type SupplierDetailsData = {
  id?: string;
  supplierId?: string;
  name?: string;
  supplierName?: string;
  type?: string;
  groupId?: string;
  group?: string;
  phone?: string;
  supplierPhone?: string;
  whatsapp?: string;
  inventoryDay?: string;
  autoSendInventory?: boolean;
  address?: string;
  contactPerson?: string;
  shortName?: string;
  printShortName?: boolean;
  checkName?: string;
  showInSalesAsCustomer?: boolean;
  profitMargin?: number;
  departments?: string[];
  notes?: string;
  status?: string;
};

type Props = {
  isOpen: boolean;
  onClose: () => void;
  supplier: SupplierDetailsData | null;
  lang: 'ar' | 'en';
  groups?: SupplierDetailsGroup[];
};

const DEPTS = ['حريمى', 'رجالى', 'اطفال', 'احذيه وشنط'];

export function SupplierDetailsModal({ isOpen, onClose, supplier, lang, groups = [] }: Props) {
  const isAr = lang === 'ar';
  const [exportOpen, setExportOpen] = useState(false);
  if (!isOpen || !supplier) return null;

  const n = supplier;
  const groupObj = groups.find((g) => g.id === n.groupId);
  const groupLabel = groupObj ? (isAr ? groupObj.nameAr : groupObj.nameEn) : n.group || (isAr ? 'غير محدد' : 'Unassigned');
  const showInSales = n.showInSalesAsCustomer !== undefined ? n.showInSalesAsCustomer : true;
  const autoSend = n.autoSendInventory !== undefined ? n.autoSendInventory : false;
  const printShort = n.printShortName !== undefined ? n.printShortName : true;
  const depts = Array.isArray(n.departments) ? n.departments : [];
  const displayName = n.name || n.supplierName || '';

  const exportRow = isAr
    ? {
        'كود المورد': n.id || n.supplierId || '',
        'اسم المورد': displayName,
        'نوع المورد': n.type || '',
        المجموعة: groupLabel,
        الهاتف: n.phone || '',
        'هاتف ارسال الجرود': n.whatsapp || n.phone || '',
        'يوم الجرد': n.inventoryDay || '',
        العنوان: n.address || '',
        'الشخص المسئول': n.contactPerson || '',
        'اسم مختصر': n.shortName || '',
        'الاسم للشيكات': n.checkName || '',
        الأقسام: depts.join('، '),
        ملاحظات: n.notes || '',
      }
    : {
        'Supplier Code': n.id || n.supplierId || '',
        'Supplier Name': displayName,
        Type: n.type || '',
        Group: groupLabel,
        Phone: n.phone || '',
        'Inventory Phone': n.whatsapp || n.phone || '',
        'Inventory Day': n.inventoryDay || '',
        Address: n.address || '',
        'Contact Person': n.contactPerson || '',
        'Short Name': n.shortName || '',
        'Check Name': n.checkName || '',
        Departments: depts.join(', '),
        Notes: n.notes || '',
      };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs" />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-5xl bg-white rounded-[8px] shadow-2xl overflow-hidden border border-gray-300 max-h-[85vh] sm:max-h-[90vh] flex flex-col font-[Cairo]"
              dir={isAr ? 'rtl' : 'ltr'}
            >
              <div className="h-[56px] border-b border-orange-600 flex items-center justify-between bg-[#FF6900] text-white px-6 rounded-t-[8px] shrink-0">
                <div className="flex items-center gap-3">
                  <div className="p-1.5 sm:p-2 bg-white/20 rounded-xl backdrop-blur-sm">
                    <Users className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-black text-white tracking-tight">{isAr ? 'عرض بيانات المورد' : 'View Supplier Details'}</h3>
                    <p className="text-[9px] sm:text-[10px] text-orange-50 font-bold uppercase tracking-widest opacity-90 hidden sm:block">
                      {isAr ? `كود المورد: ${n.id || n.supplierId || 'SUP-01'}` : `Supplier Code: ${n.id || n.supplierId || 'SUP-01'}`}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button type="button" onClick={() => window.print()} className="w-7 h-7 rounded-[6px] bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-colors cursor-pointer" title={isAr ? 'طباعة' : 'Print'}>
                    <Printer size={15} />
                  </button>
                  <button type="button" onClick={() => setExportOpen(true)} className="w-7 h-7 rounded-[6px] bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-colors cursor-pointer" title={isAr ? 'تصدير البيانات' : 'Export Data'}>
                    <Download size={15} />
                  </button>
                  <div className="w-[20px] shrink-0" />
                  <button type="button" onClick={onClose} className="w-7 h-7 rounded-[6px] bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-colors cursor-pointer" title={isAr ? 'إغلاق' : 'Close'}>
                    <X size={15} />
                  </button>
                </div>
              </div>

              <div className="p-4 md:p-6 overflow-y-auto overflow-x-hidden space-y-[10px] w-full flex-1 select-text overscroll-contain">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-[10px] gap-y-[10px] items-stretch">
                  <div className="w-full col-start-1">
                    <input type="text" value={n.status || (isAr ? 'نشط' : 'Active')} readOnly className="w-full h-[35px] border border-gray-300 rounded-[5px] py-1 px-3 text-xs bg-slate-50 font-bold text-slate-800 outline-none shadow-sm cursor-default" />
                  </div>
                  <div className="w-full col-start-1 md:col-start-2 lg:col-start-3">
                    <label className={cn('flex items-center gap-2 px-3 h-[35px] rounded-[5px] transition-all duration-150 shadow-xs select-none border', showInSales ? 'border-[#FF6900] bg-orange-50/30 ring-1 ring-[#FF6900]/20' : 'border-gray-300 bg-slate-50')}>
                      <input type="checkbox" checked={showInSales} disabled className="accent-[#FF6900] w-4 h-4 rounded-[3px] pointer-events-none cursor-default" />
                      <span className={cn('text-[11.5px] truncate transition-colors duration-150', showInSales ? 'font-bold text-slate-800' : 'font-normal text-slate-400')}>
                        {isAr ? 'يظهر هذا المورد فى شاشه المبيعات ك " عميل "' : 'Show this supplier in sales screen as "Client"'}
                      </span>
                    </label>
                  </div>

                  <div className="space-y-1.5 w-full col-start-1">
                    <label className="block text-[11px] font-extrabold text-[#0b0b0b] uppercase tracking-wider">{isAr ? 'اسم المورد' : 'Supplier Name'}</label>
                    <input type="text" value={displayName} readOnly className="w-full h-[35px] border border-gray-300 rounded-[5px] py-1 px-3 text-xs bg-slate-50 font-bold text-slate-800 outline-none shadow-sm cursor-default" />
                  </div>
                  <div className="space-y-1.5 w-full">
                    <label className="block text-[11px] font-extrabold text-[#0b0b0b] uppercase tracking-wider">{isAr ? 'نوع المورد' : 'Supplier Type'}</label>
                    <input type="text" value={n.type || (isAr ? 'مكتب' : 'Office')} readOnly className="w-full h-[35px] border border-gray-300 rounded-[5px] py-1 px-3 text-xs bg-slate-50 font-bold text-slate-800 outline-none shadow-sm cursor-default" />
                  </div>
                  <div className="space-y-1.5 w-full">
                    <label className="block text-[11px] font-extrabold text-[#0b0b0b] uppercase tracking-wider">{isAr ? 'مجموعة المورد' : 'Supplier Group'}</label>
                    <input type="text" value={groupLabel} readOnly className="w-full h-[35px] border border-gray-300 rounded-[5px] py-1 px-3 text-xs bg-slate-50 font-bold text-slate-800 outline-none shadow-sm cursor-default" />
                  </div>
                  <div className="space-y-1.5 w-full">
                    <label className="block text-[11px] font-extrabold text-[#0b0b0b] uppercase tracking-wider">{isAr ? 'هاتف المورد' : 'Supplier Phone'}</label>
                    <input type="text" value={n.phone || n.supplierPhone || ''} readOnly dir="ltr" className="w-full h-[35px] border border-gray-300 rounded-[5px] py-1 px-3 text-xs bg-slate-50 font-bold text-slate-800 outline-none shadow-sm font-mono cursor-default" />
                  </div>
                  <div className="space-y-1.5 w-full">
                    <label className="block text-[11px] font-extrabold text-[#0b0b0b] uppercase tracking-wider">{isAr ? 'هاتف ارسال الجرود والمتابعه' : 'Phone for Inventory & Follow-up'}</label>
                    <input type="text" value={n.whatsapp || n.phone || ''} readOnly dir="ltr" className="w-full h-[35px] border border-gray-300 rounded-[5px] py-1 px-3 text-xs bg-slate-50 font-bold text-emerald-700 outline-none shadow-sm font-mono cursor-default" />
                  </div>
                  <div className="space-y-1.5 w-full">
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[11px] font-extrabold text-[#0b0b0b] uppercase tracking-wider">{isAr ? 'يوم ارسال الجرد' : 'Inventory Send Day'}</label>
                      <label className="flex items-center gap-1.5 select-none">
                        <input type="checkbox" checked={autoSend} disabled className="accent-orange-500 w-3.5 h-3.5 pointer-events-none cursor-default" />
                        <span className={cn('text-[10px] font-black', autoSend ? 'text-orange-600' : 'text-slate-400')}>{isAr ? 'ارسال الجرود آلياً' : 'Auto Send'}</span>
                      </label>
                    </div>
                    <input type="text" value={n.inventoryDay || (isAr ? 'السبت' : 'Saturday')} readOnly className="w-full h-[35px] border border-gray-300 rounded-[5px] py-1 px-3 text-xs bg-slate-50 font-bold text-slate-800 outline-none shadow-sm cursor-default" />
                  </div>
                  <div className="space-y-1.5 w-full md:col-span-2">
                    <label className="block text-[11px] font-extrabold text-[#0b0b0b] uppercase tracking-wider">{isAr ? 'عنوان المورد' : 'Supplier Address'}</label>
                    <input type="text" value={n.address || (isAr ? 'القاهرة - مصر' : 'Cairo, Egypt')} readOnly className="w-full h-[35px] border border-gray-300 rounded-[5px] py-1 px-3 text-xs bg-slate-50 font-bold text-slate-800 outline-none shadow-sm cursor-default" />
                  </div>
                  <div className="space-y-1.5 w-full">
                    <label className="block text-[11px] font-extrabold text-[#0b0b0b] uppercase tracking-wider">{isAr ? 'الشخص المسئول' : 'Contact Person'}</label>
                    <input type="text" value={n.contactPerson || '—'} readOnly className="w-full h-[35px] border border-gray-300 rounded-[5px] py-1 px-3 text-xs bg-slate-50 font-bold text-slate-800 outline-none shadow-sm cursor-default" />
                  </div>
                  <div className="space-y-1.5 w-full">
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[11px] font-extrabold text-[#0b0b0b] uppercase tracking-wider">{isAr ? 'اسم مختصر للمورد' : 'Supplier Short Name'}</label>
                      <label className="flex items-center gap-1.5 select-none">
                        <input type="checkbox" checked={printShort} disabled className="accent-orange-500 w-3.5 h-3.5 pointer-events-none cursor-default" />
                        <span className={cn('text-[10px] font-black', printShort ? 'text-orange-600' : 'text-slate-400')}>{isAr ? 'طباعه الاسم على الباركود' : 'Print on Barcode'}</span>
                      </label>
                    </div>
                    <input type="text" value={n.shortName || n.name || '—'} readOnly className="w-full h-[35px] border border-gray-300 rounded-[5px] py-1 px-3 text-xs bg-slate-50 font-bold text-slate-800 outline-none shadow-sm cursor-default" />
                  </div>
                  <div className="space-y-1.5 w-full">
                    <label className="block text-[11px] font-extrabold text-[#0b0b0b] uppercase tracking-wider">{isAr ? 'الاسم المستخدم لكتابه الشيكات' : 'Name for Checks'}</label>
                    <input type="text" value={n.checkName || n.name || '—'} readOnly className="w-full h-[35px] border border-gray-300 rounded-[5px] py-1 px-3 text-xs bg-slate-50 font-bold text-slate-800 outline-none shadow-sm cursor-default" />
                  </div>
                  <div className="space-y-1.5 w-full">
                    <label className="block text-[11px] font-extrabold text-[#0b0b0b] uppercase tracking-wider truncate">{isAr ? 'نسبه هامش الربح لاصناف المورد' : 'Profit Margin %'}</label>
                    <div className="w-full h-[35px] border-2 border-emerald-500 rounded-[5px] bg-slate-50 shadow-sm flex items-center justify-center gap-[20px] px-3" dir="ltr">
                      <span className="text-emerald-600 font-black text-xs select-none">%</span>
                      <span className="text-emerald-600 font-black text-xs">{n.profitMargin !== undefined ? n.profitMargin : 40}</span>
                    </div>
                  </div>
                  <div className="space-y-1.5 w-full col-span-full">
                    <label className="block text-[11px] font-extrabold text-[#0b0b0b] uppercase tracking-wider">{isAr ? 'قسم المورد' : 'Supplier Department'}</label>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {DEPTS.map((d) => {
                        const on = depts.includes(d);
                        return (
                          <label key={d} className={cn('flex items-center gap-1.5 px-3 py-1.5 rounded-[5px] border text-[11px] font-bold select-none cursor-default', on ? 'bg-orange-50/70 border-orange-300 text-orange-700 shadow-2xs' : 'bg-slate-50 border-gray-200 text-slate-400 opacity-60')}>
                            <input type="checkbox" checked={on} disabled className="accent-orange-500 pointer-events-none cursor-default" />
                            <span>{d}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                  <div className="space-y-1.5 w-full col-span-full">
                    <label className="block text-[11px] font-extrabold text-[#0b0b0b] uppercase tracking-wider">{isAr ? 'ملاحظات' : 'Notes'}</label>
                    <textarea value={n.notes || ''} readOnly className="w-full h-[70px] border border-gray-300 rounded-[5px] py-2 px-3 text-xs bg-slate-50 font-bold text-slate-800 outline-none shadow-sm resize-none cursor-default" placeholder={isAr ? 'لا توجد ملاحظات مسجلة على هذا المورد.' : 'No notes recorded.'} />
                  </div>
                </div>
              </div>

              <div className="px-6 bg-slate-50 border-t border-gray-300 flex justify-end items-center gap-3 h-[46px] w-full shrink-0">
                <button type="button" onClick={onClose} className="flex items-center justify-center gap-1.5 px-5 h-[32px] border border-gray-300 text-slate-700 bg-white hover:bg-slate-100 rounded-[5px] text-[12px] font-bold transition-all shadow-xs cursor-pointer active:scale-95">
                  <RotateCcw size={14} className="opacity-70" />
                  <span>{isAr ? 'إلغاء ورجوع' : 'Cancel & Return'}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ExportShareModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        title={isAr ? `بيانات المورد - ${displayName}` : `Supplier Data - ${displayName}`}
        data={[exportRow]}
        lang={lang}
        defaultCategory="suppliers"
        defaultContactPhone={n.phone || n.whatsapp}
        defaultContactName={displayName}
      />
    </>
  );
}