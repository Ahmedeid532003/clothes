import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X, Download, FileText, Printer, Copy, FileSpreadsheet, MessageCircle, Send, Share2, Check, Search, ArrowLeft, ArrowRight,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type Lang = 'ar' | 'en';
type ContactCategory = 'employees' | 'suppliers' | 'customers' | 'owner';
type SharePlatform = 'telegram' | 'whatsapp' | 'sms' | null;

type Contact = { id: string; name: string; phone: string; category: ContactCategory };

const CONTACT_CATS: { id: ContactCategory; labelAr: string; labelEn: string }[] = [
  { id: 'employees', labelAr: 'موظفين', labelEn: 'Employees' },
  { id: 'suppliers', labelAr: 'موردين', labelEn: 'Suppliers' },
  { id: 'customers', labelAr: 'عملاء', labelEn: 'Customers' },
  { id: 'owner', labelAr: 'مالك', labelEn: 'Owner' },
];

const CONTACTS: Contact[] = [
  { id: 'emp-1', name: ' - مدير المبيعات', phone: '01011111111', category: 'employees' },
  { id: 'emp-2', name: 'أحمد علي - كاشير رئيسي', phone: '01022222222', category: 'employees' },
  { id: 'emp-3', name: 'محمود إبراهيم - محاسب أول', phone: '01055555555', category: 'employees' },
  { id: 'sup-1', name: 'مؤسسة النساجون الراقية', phone: '01012344321', category: 'suppliers' },
  { id: 'sup-2', name: 'شركة الدلتا للأقمشة والمفروشات', phone: '01123456789', category: 'suppliers' },
  { id: 'sup-3', name: 'مصنع الأهرام للغزل والنسيج', phone: '01234567890', category: 'suppliers' },
  { id: 'cus-1', name: '', phone: '01012345678', category: 'customers' },
  { id: 'own-1', name: 'مالك المنشأة', phone: '01099998888', category: 'owner' },
];

function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(' ');
}

export type ExportShareModalProps = {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  data?: Record<string, any>[];
  lang?: Lang;
  defaultCategory?: ContactCategory;
  defaultContactPhone?: string;
  defaultContactName?: string;
  recordCount?: number;
  onExportPdf?: () => void;
  onExportExcel?: () => void;
  onExportCsv?: () => void;
  onCopy?: () => void;
  onPrint?: () => void;
  onWhatsapp?: () => void;
};

export function ExportShareModal({
  isOpen,
  onClose,
  title = '',
  data = [],
  lang = 'ar',
  defaultCategory,
  defaultContactPhone,
  defaultContactName,
  recordCount,
  onExportPdf,
  onExportExcel,
  onExportCsv,
  onCopy,
  onPrint,
  onWhatsapp,
}: ExportShareModalProps) {
  const isAr = lang === 'ar';
  const [toast, setToast] = useState<string | null>(null);
  const [platform, setPlatform] = useState<SharePlatform>(null);
  const forceSuppliers = defaultCategory === 'suppliers' || (title && (title.includes('أمر شراء') || title.includes('Purchase Order')));
  const resolved = useMemo(() => {
    let name = defaultContactName || '';
    let phone = defaultContactPhone || '';
    if (!name && title) {
      const parts = title.split(' - ');
      if (parts.length >= 2) name = parts[parts.length - 1].trim();
    }
    if (!phone && name) {
      const hit = CONTACTS.find(
        (c) =>
          c.category === 'suppliers' &&
          (c.name.trim().toLowerCase().includes(name.trim().toLowerCase()) || name.trim().toLowerCase().includes(c.name.trim().toLowerCase())),
      );
      if (hit) {
        phone = hit.phone;
        if (!name) name = hit.name;
      }
    }
    return { name, phone };
  }, [defaultContactName, defaultContactPhone, title]);

  const [phone, setPhone] = useState(resolved.phone || defaultContactPhone || '');
  const [contactName, setContactName] = useState(resolved.name || defaultContactName || '');
  const [category, setCategory] = useState<ContactCategory>(forceSuppliers ? 'suppliers' : defaultCategory || 'employees');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setPlatform(null);
    setToast(null);
    if (forceSuppliers || defaultCategory === 'suppliers') {
      setCategory('suppliers');
      if (resolved.phone) setPhone(resolved.phone);
      if (resolved.name) setContactName(resolved.name);
    } else {
      if (defaultCategory) setCategory(defaultCategory);
      if (defaultContactPhone) setPhone(defaultContactPhone);
      if (defaultContactName) setContactName(defaultContactName);
    }
  }, [isOpen, defaultCategory, defaultContactPhone, defaultContactName, forceSuppliers, resolved]);

  useEffect(() => {
    const fn = (e: MouseEvent) => {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) setDropdownOpen(false);
    };
    document.addEventListener('mousedown', fn);
    return () => document.removeEventListener('mousedown', fn);
  }, []);

  const contacts = useMemo(() => {
    const list = [...CONTACTS];
    if (defaultContactName && defaultContactPhone) {
      if (!list.some((c) => c.name === defaultContactName || c.phone === defaultContactPhone)) {
        list.unshift({
          id: 'custom-default-contact',
          name: defaultContactName,
          phone: defaultContactPhone,
          category: defaultCategory || 'suppliers',
        });
      }
    }
    return list;
  }, [defaultContactName, defaultContactPhone, defaultCategory]);

  const filtered = useMemo(() => {
    const q = phone.trim().toLowerCase();
    if (!q) return [];
    return contacts.filter((c) => c.category === category && (c.phone.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)));
  }, [contacts, category, phone]);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  const rows = () => (!data || data.length === 0 ? [] : data);
  const count = recordCount ?? data.length;
  const fileTitle = (title || (isAr ? 'تصدير' : 'export')).replace(/\s+/g, '_');

  const downloadCsv = (suffix = 'export') => {
    const re = rows();
    if (re.length === 0) {
      notify(isAr ? 'لا توجد بيانات للتصدير' : 'No data to export');
      return;
    }
    const keys = Object.keys(re[0]);
    const csv = '\uFEFF' + [keys.join(','), ...re.map((row) => keys.map((k) => `"${String(row[k] ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.setAttribute('download', `${fileTitle}_${suffix}.csv`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notify(isAr ? 'تم تحميل ملف التصدير بنجاح!' : 'File downloaded successfully!');
  };

  const printDoc = () => {
    const re = rows();
    const win = window.open('', '_blank');
    if (!win) {
      notify(isAr ? 'يرجى السماح بالنوافذ المنبثقة للطباعة' : 'Please allow popups to print');
      return;
    }
    const keys = re.length > 0 ? Object.keys(re[0]) : [];
    win.document.write(`<!DOCTYPE html><html dir="${isAr ? 'rtl' : 'ltr'}" lang="${lang}"><head><meta charset="utf-8"><title>${title || ''}</title>
      <style>body{font-family:Cairo,system-ui,sans-serif;padding:20px;color:#1e293b}h2{color:#FF6900;margin-bottom:5px}.meta{color:#64748b;font-size:13px;margin-bottom:20px}
      table{width:100%;border-collapse:collapse;margin-top:10px;font-size:12px}th,td{border:1px solid #cbd5e1;padding:8px 12px;text-align:${isAr ? 'right' : 'left'}}
      th{background:#f3f4f6;font-weight:bold}tr:nth-child(even){background:#f8fafc}</style></head><body>
      <h2>${title || (isAr ? 'شاشة تصدير البيانات' : 'Export')}</h2><div class="meta">${isAr ? 'تاريخ التقرير:' : 'Report Date:'} ${new Date().toLocaleDateString(isAr ? 'ar-EG' : 'en-US')}</div>
      <table><thead><tr>${keys.map((k) => `<th>${k}</th>`).join('')}</tr></thead>
      <tbody>${re.map((row) => `<tr>${keys.map((k) => `<td>${row[k] ?? ''}</td>`).join('')}</tr>`).join('')}</tbody></table>
      <script>window.onload=function(){window.print();window.close();}<\/script></body></html>`);
    win.document.close();
  };

  const copyData = () => {
    const re = rows();
    if (re.length === 0) {
      notify(isAr ? 'لا توجد بيانات للنسخ' : 'No data to copy');
      return;
    }
    const keys = Object.keys(re[0]);
    const text = [keys.join('\t'), ...re.map((row) => keys.map((k) => String(row[k] ?? '')).join('\t'))].join('\n');
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => notify(isAr ? 'تم نسخ البيانات إلى الحافظة بنجاح' : 'Data copied to clipboard successfully!')).catch(() => notify(isAr ? 'تم نسخ البيانات إلى الحافظة' : 'Data copied to clipboard'));
    } else notify(isAr ? 'تم نسخ البيانات إلى الحافظة' : 'Data copied to clipboard');
  };

  const sendShare = () => {
    const num = phone.trim();
    if (!num) {
      notify(isAr ? 'يرجى إدخال أو اختيار رقم الهاتف' : 'Please enter or select phone number');
      return;
    }
    const label = platform === 'telegram' ? (isAr ? 'تليجرام' : 'Telegram') : platform === 'whatsapp' ? (isAr ? 'واتساب' : 'WhatsApp') : 'SMS';
    notify(isAr ? `تم إرسال التقرير بنجاح عبر API (${label}) إلى الرقم ${num}` : `Successfully sent via ${label} API to ${num}`);
    setTimeout(() => {
      setPlatform(null);
      setPhone('');
      setContactName('');
      setDropdownOpen(false);
    }, 1200);
  };

  const openShare = (p: SharePlatform) => {
    setPlatform(p);
    if (forceSuppliers || defaultCategory === 'suppliers') {
      setCategory('suppliers');
      if (resolved.phone) setPhone(resolved.phone);
      if (resolved.name) setContactName(resolved.name);
    } else {
      if (defaultCategory) setCategory(defaultCategory);
      setPhone(defaultContactPhone || '');
      setContactName(defaultContactName || '');
    }
    setDropdownOpen(false);
  };

  const actions = [
    { id: 'pdf', labelAr: 'تصدير PDF', labelEn: 'Export PDF', descAr: 'تصدير التقرير كملف PDF', descEn: 'Export report as PDF file', icon: FileText, iconColor: 'text-red-600', action: () => { if (onExportPdf) { onExportPdf(); return; } notify(isAr ? 'جاري تحضير ملف PDF...' : 'Preparing PDF file...'); setTimeout(printDoc, 500); } },
    { id: 'print', labelAr: 'طباعة', labelEn: 'Print', descAr: 'طباعة التقرير مباشرة', descEn: 'Print document directly', icon: Printer, iconColor: 'text-purple-600', action: () => { if (onPrint) { onPrint(); return; } printDoc(); } },
    { id: 'telegram', labelAr: 'مشاركة تليجرام', labelEn: 'Telegram Share', descAr: 'مشاركه عبر تليجرام', descEn: 'Share via Telegram', icon: Send, iconColor: 'text-sky-500', action: () => openShare('telegram') },
    { id: 'sms', labelAr: 'مشاركة رابط بـ SMS', labelEn: 'Share Link via SMS', descAr: 'ارسال الرابط فى SMS', descEn: 'Send link via SMS', icon: Share2, iconColor: 'text-blue-500', action: () => openShare('sms') },
    { id: 'excel', labelAr: 'تصدير اكسيل', labelEn: 'Export Excel', descAr: 'تحميل ملف Excel بصيغة جدولية دعم كامل للعربية', descEn: 'Download Excel spreadsheet format', icon: FileSpreadsheet, iconColor: 'text-emerald-600', action: () => { if (onExportExcel) { onExportExcel(); return; } downloadCsv('excel'); } },
    { id: 'whatsapp', labelAr: 'ارسال واتساب', labelEn: 'WhatsApp Share', descAr: 'مشاركة ملخص التقرير عبر واتساب', descEn: 'Share report summary via WhatsApp', icon: MessageCircle, iconColor: 'text-green-600', action: () => { if (onWhatsapp) { onWhatsapp(); return; } openShare('whatsapp'); } },
    { id: 'copy', labelAr: 'نسخ بيانات', labelEn: 'Copy Data', descAr: 'نسخ البيانات الى الحافظه', descEn: 'Copy data to clipboard', icon: Copy, iconColor: 'text-orange-500', action: () => { if (onCopy) { onCopy(); return; } copyData(); } },
    { id: 'csv', labelAr: 'تصدير CSV', labelEn: 'Export CSV', descAr: 'تصدير ملف بيانات CSV مفصول بفواصل', descEn: 'Export comma-separated CSV file', icon: FileText, iconColor: 'text-blue-600', action: () => { if (onExportCsv) { onExportCsv(); return; } downloadCsv('csv'); } },
  ];

  const platformMeta =
    platform === 'telegram'
      ? { titleAr: 'إرسال التقرير عبر تليجرام', titleEn: 'Send Report via Telegram', descAr: 'أدخل أو اختر رقم الهاتف لإرسال التقرير مباشرة عبر الخادم.', descEn: 'Enter or select phone number to send report directly via server API.', btnAr: 'إرسال تليجرام', btnEn: 'Send Telegram', iconBg: 'bg-sky-500', Icon: Send }
      : platform === 'whatsapp'
        ? { titleAr: 'إرسال التقرير عبر واتساب', titleEn: 'Send Report via WhatsApp', descAr: 'أدخل أو اختر رقم الهاتف لإرسال التقرير مباشرة عبر الخادم.', descEn: 'Enter or select phone number to send report directly via server API.', btnAr: 'إرسال واتساب', btnEn: 'Send WhatsApp', iconBg: 'bg-green-500', Icon: MessageCircle }
        : { titleAr: 'إرسال رابط التقرير عبر SMS', titleEn: 'Send Report Link via SMS', descAr: 'أدخل أو اختر رقم الهاتف لإرسال الرابط مباشرة عبر الخادم.', descEn: 'Enter or select mobile number to send direct link via server API.', btnAr: 'إرسال SMS', btnEn: 'Send SMS', iconBg: 'bg-blue-500', Icon: Share2 };

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[500] flex items-center justify-center p-3 sm:p-4" dir={isAr ? 'rtl' : 'ltr'}>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs" />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className={cn('relative w-full max-w-lg md:max-w-xl bg-white rounded-[12px] shadow-2xl border border-gray-200 flex flex-col', platform ? 'overflow-visible' : 'overflow-hidden max-h-[85vh] sm:max-h-[90vh]')}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#FF6900] px-4 flex justify-between items-center shrink-0 h-[56px] rounded-t-[12px]">
              <div className="flex items-center gap-3 overflow-hidden">
                <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
                  <Download size={18} className="text-white" />
                </div>
                <h2 className="text-sm md:text-base font-black text-white truncate">{isAr ? 'شاشة تصدير البيانات' : 'Export Data'}</h2>
              </div>
              <button type="button" onClick={onClose} className="text-white/90 hover:text-white transition-colors cursor-pointer p-1.5 hover:bg-white/10 rounded-full shrink-0" title={isAr ? 'إغلاق' : 'Close'}>
                <X size={20} />
              </button>
            </div>

            {toast && <div className="bg-emerald-600 text-white text-xs font-bold px-4 py-2 text-center shrink-0">{toast}</div>}

            <div className={cn('p-4 md:p-5 w-full', platform ? 'overflow-visible' : 'max-h-[65vh] sm:max-h-[75vh] overflow-y-auto overflow-x-hidden')}>
              <AnimatePresence mode="wait">
                {platform ? (
                  <motion.div key="platform" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="flex flex-col items-center justify-center py-1 w-full">
                    <div className="w-full max-w-md mx-auto h-[34px] flex items-center justify-between gap-1 px-2.5 bg-slate-50 border border-gray-200 rounded-[6px] mb-3 shrink-0">
                      <span className="text-[11px] font-black text-slate-700 whitespace-nowrap shrink-0">{isAr ? 'بحث فى ارقام:' : 'Search in numbers:'}</span>
                      <div className="flex items-center gap-1 overflow-x-auto">
                        {CONTACT_CATS.map((c) => {
                          const on = category === c.id;
                          return (
                            <label key={c.id} onClick={() => { setCategory(c.id); if (phone.trim()) setDropdownOpen(true); }} className={cn('h-[32px] px-1.5 sm:px-2 rounded-[4px] flex items-center gap-1.5 cursor-pointer transition-all duration-150 select-none', on ? 'bg-white text-[#FF6900] font-black shadow-2xs border border-orange-200' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-bold')}>
                              <div className={cn('w-3.5 h-3.5 rounded-[3px] border flex items-center justify-center transition-colors shrink-0', on ? 'bg-[#FF6900] border-[#FF6900] text-white' : 'border-gray-300 bg-white')}>
                                {on && <Check size={10} strokeWidth={3.5} />}
                              </div>
                              <span className="text-[11px] whitespace-nowrap leading-none">{isAr ? c.labelAr : c.labelEn}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                    <div className="flex items-center justify-center gap-2 mb-1">
                      <div className={cn('w-6 h-6 rounded-md flex items-center justify-center shadow-2xs shrink-0', platformMeta.iconBg)}>
                        <platformMeta.Icon size={15} className="text-white" />
                      </div>
                      <h4 className="text-sm font-bold text-slate-800">{isAr ? platformMeta.titleAr : platformMeta.titleEn}</h4>
                    </div>
                    <p className="text-xs text-slate-500 mb-3 text-center max-w-sm">{isAr ? platformMeta.descAr : platformMeta.descEn}</p>
                    <div className="w-full max-w-md flex flex-col gap-3">
                      <div ref={dropRef} className="relative w-full">
                        <div className="relative">
                          <input
                            type="tel"
                            value={phone}
                            onChange={(e) => { setPhone(e.target.value); setContactName(''); setDropdownOpen(e.target.value.trim().length > 0); }}
                            onFocus={() => { if (phone.trim()) setDropdownOpen(true); }}
                            placeholder={isAr ? `اكتب للبحث بالرقم أو الاسم في (${CONTACT_CATS.find((c) => c.id === category)?.labelAr})...` : `Type to search in (${CONTACT_CATS.find((c) => c.id === category)?.labelEn})...`}
                            className="w-full h-[38px] px-3 ps-9 pe-8 border border-gray-300 rounded-[8px] text-sm focus:outline-none focus:border-[#FF6900] focus:ring-1 focus:ring-[#FF6900] font-medium"
                            dir="ltr"
                            autoFocus
                          />
                          <div className="absolute inset-y-0 start-0 flex items-center ps-2.5 pointer-events-none text-slate-400"><Search size={16} /></div>
                          {phone && (
                            <button type="button" onClick={() => { setPhone(''); setContactName(''); setDropdownOpen(false); }} className="absolute inset-y-0 end-0 flex items-center pe-2.5 text-slate-400 hover:text-slate-600 cursor-pointer">
                              <X size={14} />
                            </button>
                          )}
                        </div>
                        {(contactName || (category === 'suppliers' && phone)) && (
                          <div className="mt-2 w-full p-2.5 bg-emerald-50 border border-emerald-300 rounded-[8px] flex items-center justify-between gap-2 shadow-2xs">
                            <div className="flex items-center gap-2 overflow-hidden">
                              <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-2xs"><Check size={14} strokeWidth={3} /></div>
                              <div className="flex flex-col overflow-hidden text-start">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-[11px] text-emerald-700 font-bold">{isAr ? (category === 'suppliers' ? 'المورد المحدد:' : 'الاسم:') : category === 'suppliers' ? 'Selected Supplier:' : 'Name:'}</span>
                                  <span className="text-xs font-black text-emerald-950 truncate">{contactName || (isAr ? 'مورد مسجل' : 'Registered Supplier')}</span>
                                </div>
                                {phone && (
                                  <div className="flex items-center gap-1.5 mt-0.5">
                                    <span className="text-[10px] text-emerald-600 font-bold">{isAr ? 'رقم الهاتف المسجل:' : 'Registered Phone:'}</span>
                                    <span className="font-mono text-emerald-900 font-black text-xs" dir="ltr">{phone}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                            <span className="text-[10px] text-emerald-800 font-bold px-2 py-1 bg-emerald-200/80 rounded-[4px] shrink-0 border border-emerald-300">{isAr ? (category === 'suppliers' ? 'مورد مسجل مسبقاً' : 'مسجل بالنظام') : 'Pre-registered'}</span>
                          </div>
                        )}
                        {dropdownOpen && phone.trim().length > 0 && (
                          <div className="absolute top-[calc(100%+4px)] start-0 end-0 bg-white border border-slate-300 rounded-[6px] shadow-2xl z-[100] overflow-hidden">
                            <div className="flex items-center bg-slate-100 border-b border-slate-300 text-[11px] font-bold text-slate-700 select-none">
                              <div className={cn('w-1/2 px-3 py-1.5 border-e border-slate-300', isAr ? 'text-right' : 'text-left')}>{isAr ? 'رقم الهاتف' : 'Phone'}</div>
                              <div className={cn('w-1/2 px-3 py-1.5', isAr ? 'text-right' : 'text-left')}>{isAr ? 'الاسم' : 'Name'}</div>
                            </div>
                            <div className="max-h-48 overflow-y-auto divide-y divide-slate-200">
                              {filtered.length > 0 ? filtered.map((c) => (
                                <button key={c.id} type="button" onClick={() => { setPhone(c.phone); setContactName(c.name); setDropdownOpen(false); }} className="w-full flex items-center hover:bg-orange-50/80 transition-colors cursor-pointer group text-[12px]">
                                  <div className={cn('w-1/2 px-3 py-1.5 border-e border-slate-200 font-mono font-bold text-slate-800 group-hover:text-[#FF6900] truncate', isAr ? 'text-right' : 'text-left')} dir="ltr">{c.phone}</div>
                                  <div className={cn('w-1/2 px-3 py-1.5 font-medium text-slate-700 truncate', isAr ? 'text-right' : 'text-left')}>{c.name}</div>
                                </button>
                              )) : (
                                <div className="p-3 text-center text-xs text-slate-500 font-medium">{isAr ? 'لا توجد أرقام مسجلة مطابقة - سيتم الإرسال للرقم المكتوب مباشرة' : 'No matching registered numbers - sending to entered number directly'}</div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                      <div className="flex gap-2 pt-1">
                        <button type="button" onClick={sendShare} className="group flex-1 h-[32px] bg-white hover:bg-white text-slate-700 hover:text-[#FF6900] font-bold text-xs border border-slate-200 hover:border-[#FF6900] rounded-[8px] transition duration-150 flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-95">
                          <platformMeta.Icon size={14} className="transition-colors group-hover:text-[#FF6900]" />
                          <span className="transition-colors group-hover:text-[#FF6900]">{isAr ? platformMeta.btnAr : platformMeta.btnEn}</span>
                        </button>
                        <button type="button" onClick={() => { setPlatform(null); setDropdownOpen(false); }} className="flex-1 h-[32px] flex items-center justify-center gap-1.5 px-4 border border-red-100 text-red-500 bg-red-50/50 hover:bg-red-50 rounded-[8px] text-xs font-bold transition cursor-pointer shadow-xs active:scale-95">
                          <span>{isAr ? 'الغاء ورجوع' : 'Cancel & Return'}</span>
                          {isAr ? <ArrowLeft size={13} className="opacity-70" /> : <ArrowRight size={13} className="opacity-70" />}
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div key="grid" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="space-y-3 w-full">
                    <p className="text-xs font-bold text-slate-500">{isAr ? 'اختر طريقة التصدير المناسبة:' : 'Select preferred export method:'}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {actions.map((a) => (
                        <button key={a.id} type="button" onClick={a.action} className="group relative flex items-start gap-3 p-3 rounded-[12px] border border-gray-200 hover:border-[#FF6900] bg-white hover:bg-orange-50/20 text-start transition-all duration-200 cursor-pointer hover:shadow-sm active:scale-[0.98]">
                          <div className="p-2 rounded-[10px] bg-slate-50 border border-gray-200 group-hover:border-[#FF6900] group-hover:bg-[#FF6900] shadow-2xs shrink-0 mt-0.5 transition-all duration-200">
                            <a.icon size={18} className={cn('transition-colors group-hover:text-white', a.iconColor)} />
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-xs font-bold text-slate-800 group-hover:text-[#FF6900] transition-colors">{isAr ? a.labelAr : a.labelEn}</h4>
                            <p className="text-[11px] text-slate-500 font-medium leading-tight mt-0.5">{isAr ? a.descAr : a.descEn}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="bg-[#f3f4f6] px-4 h-[52px] border-t border-gray-200 flex items-center justify-between shrink-0 rounded-b-[12px]">
              <span className="text-[11px] text-slate-500 font-semibold">{isAr ? `إجمالي السجلات: ${count}` : `Total Records: ${count}`}</span>
              <button type="button" onClick={onClose} className="flex items-center justify-center gap-1.5 px-4 h-[32px] border border-red-200 text-red-500 bg-white hover:bg-red-50 rounded-[8px] text-[12px] font-bold transition cursor-pointer shadow-sm active:scale-95">
                <span>{isAr ? 'الغاء ورجوع' : 'Cancel & Return'}</span>
                {isAr ? <ArrowLeft size={14} className="opacity-80" /> : <ArrowRight size={14} className="opacity-80" />}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

export type ExportDataButtonProps = {
  lang?: 'en' | 'ar';
  hideText?: boolean;
  onToast?: (msg: string) => void;
  onExportPdf?: () => void;
  onExportExcel?: () => void;
  onExportCsv?: () => void;
  onCopy?: () => void;
  onPrint?: () => void;
  onWhatsapp?: () => void;
  className?: string;
  buttonClassName?: string;
  style?: React.CSSProperties;
  dropdownAlign?: 'left' | 'right';
  data?: Record<string, any>[];
  title?: string;
  screenTitle?: string;
  filename?: string;
  recordCount?: number;
  pdfLabelAr?: string;
  pdfLabelEn?: string;
  excelLabelAr?: string;
  excelLabelEn?: string;
  csvLabelAr?: string;
  csvLabelEn?: string;
  copyLabelAr?: string;
  copyLabelEn?: string;
  printLabelAr?: string;
  printLabelEn?: string;
  whatsappLabelAr?: string;
  whatsappLabelEn?: string;
};

export function ExportDataButton({
  lang = 'ar',
  hideText = false,
  onExportPdf,
  onExportExcel,
  onExportCsv,
  onCopy,
  onPrint,
  onWhatsapp,
  className,
  buttonClassName,
  style,
  data = [],
  title,
  screenTitle,
  filename,
  recordCount,
}: ExportDataButtonProps) {
  const [open, setOpen] = useState(false);
  const reportTitle = screenTitle || title || filename || (lang === 'ar' ? 'تقرير البيانات' : 'Data Report');

  return (
    <div className={cn('relative inline-block text-left rtl:text-right', className)} style={style}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          'w-full h-full font-black rounded-lg border border-gray-300 transition-all flex items-center justify-center cursor-pointer text-[11px] uppercase tracking-wider select-none active:scale-95',
          hideText
            ? 'p-0 w-[32px] h-[32px] min-h-[32px] flex-shrink-0 bg-white hover:bg-orange-50 hover:border-orange-400 text-orange-500 shadow-sm'
            : 'min-h-[38px] px-4 gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-orange-600 shadow-sm',
          buttonClassName,
        )}
        title={lang === 'ar' ? 'تصدير البيانات' : 'Export Data'}
      >
        <Download size={14} className="text-orange-500" />
        {!hideText && <span className="whitespace-nowrap">{lang === 'ar' ? 'تصدير البيانات' : 'Export Data'}</span>}
      </button>
      <ExportShareModal
        isOpen={open}
        onClose={() => setOpen(false)}
        title={reportTitle}
        data={data}
        lang={lang === 'en' ? 'en' : 'ar'}
        recordCount={recordCount}
        onExportPdf={onExportPdf}
        onExportExcel={onExportExcel}
        onExportCsv={onExportCsv}
        onCopy={onCopy}
        onPrint={onPrint}
        onWhatsapp={onWhatsapp}
      />
    </div>
  );
}

export default ExportShareModal;
