import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  MessageCircle,
  MessageSquare,
  MoreVertical,
  Printer,
  RotateCcw,
  Search,
  Send,
  Settings,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ExportShareModal } from '@/lib/studioExportShare';

export const ORANGE = '#FF6900';

export function fmtNum(value: string | number | null | undefined) {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n)) return '0';
  return n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

export function todayIso() {
  return new Date().toISOString().split('T')[0];
}

export function PageHeaderCard({
  icon,
  title,
  description,
  stat,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  stat?: { label: string; value: string };
  action?: React.ReactNode;
}) {
  return (
    <div className="bg-white shadow-sm border border-gray-300 rounded-[12px] h-[76px] pt-[9px] pb-[9px] px-[10px] my-0 -mx-[8px]">
      <div className="flex items-center justify-between h-full gap-4">
        <div className="space-y-0.5 overflow-hidden">
          <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate">
            <span className="text-orange-500 shrink-0">{icon}</span>
            <span className="truncate">{title}</span>
          </h2>
          <p className="text-[10px] sm:text-xs text-slate-500 truncate">{description}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {stat ? (
            <div className="hidden md:flex flex-col items-end px-4 border-l rtl:border-r rtl:border-l-0 border-gray-100">
              <span className="text-[10px] text-slate-400 font-bold uppercase">{stat.label}</span>
              <span className="text-sm font-black text-emerald-600 font-mono">{stat.value}</span>
            </div>
          ) : null}
          {action}
        </div>
      </div>
    </div>
  );
}

export function PrimaryButton({
  onClick,
  icon,
  children,
  disabled,
  type = 'button',
  className,
}: {
  onClick?: () => void;
  icon?: React.ReactNode;
  children: React.ReactNode;
  disabled?: boolean;
  type?: 'button' | 'submit';
  className?: string;
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'px-3 w-[70px] sm:w-auto sm:min-w-[190px] bg-[#FF6900] hover:bg-[#e65c00] disabled:opacity-60 text-white font-extrabold rounded-[8px] shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer text-xs uppercase tracking-wider h-[36px]',
        className,
      )}
    >
      {icon}
      <span className="text-[11px] whitespace-nowrap font-black hidden sm:inline-block">{children}</span>
    </button>
  );
}

export function ToolbarButton({
  onClick,
  icon,
  active,
  children,
}: {
  onClick?: () => void;
  icon: React.ReactNode;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex items-center gap-2 px-4 h-10 rounded-[10px] text-xs font-black transition-all cursor-pointer border',
        active
          ? 'bg-orange-50 text-[#FF6900] border-orange-200 shadow-xs'
          : 'bg-white border-gray-300 text-slate-600 hover:bg-slate-50',
      )}
    >
      {icon}
      <span>{children}</span>
    </button>
  );
}

export function ModalShell({
  title,
  icon,
  onClose,
  children,
  footer,
  headerActions,
  maxWidth = 'max-w-2xl',
  dir,
}: {
  title: string;
  icon?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  headerActions?: React.ReactNode;
  maxWidth?: string;
  dir: 'rtl' | 'ltr';
}) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
      <div
        dir={dir}
        className={cn(
          'relative w-full bg-white rounded-[12px] shadow-2xl overflow-hidden border border-gray-300 flex flex-col font-[Cairo]',
          maxWidth,
        )}
      >
        <div className="h-[46px] border-b border-orange-600 flex items-center justify-between bg-[#FF6900] text-white rounded-t-[12px] px-5 shrink-0">
          <div className="flex items-center gap-2.5">
            {icon ? (
              <div className="w-6 h-6 bg-white/20 rounded-lg flex items-center justify-center shrink-0">
                {icon}
              </div>
            ) : null}
            <h3 className="text-xs sm:text-sm font-black text-white">{title}</h3>
          </div>
          <div className="flex items-center gap-2">
            {headerActions}
            <button
              type="button"
              onClick={onClose}
              className="w-7 h-7 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-all cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </div>
        <div className="p-5 sm:p-6 overflow-y-auto overflow-x-hidden space-y-4 max-h-[72vh]">{children}</div>
        {footer ? (
          <div className="px-5 sm:px-6 bg-[#f3f4f6] border-t border-gray-200 flex justify-end items-center gap-2.5 h-[46px] shrink-0">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function FooterCancel({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-1.5 px-4 h-[32px] border border-gray-300 text-slate-700 bg-white hover:bg-slate-50 rounded-[8px] text-xs font-bold transition-all active:scale-95 shadow-xs cursor-pointer"
    >
      {children}
    </button>
  );
}

export function FooterSave({
  onClick,
  children,
  disabled,
  icon,
}: {
  onClick: () => void;
  children: React.ReactNode;
  disabled?: boolean;
  icon?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="px-6 h-[32px] rounded-[8px] text-white bg-[#FF6900] font-black hover:bg-orange-600 disabled:opacity-60 transition-all shadow-xs active:scale-95 flex items-center gap-2 text-xs cursor-pointer"
    >
      {icon}
      {children}
    </button>
  );
}

export const inputCls =
  'w-full h-10 border border-gray-300 rounded-[5px] px-3 text-xs font-bold focus:border-orange-500 outline-none bg-slate-50 focus:bg-white transition-all shadow-2xs disabled:opacity-60 disabled:cursor-not-allowed';

export function Field({
  label,
  children,
  className,
  right,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className={cn('space-y-1', className)}>
      <div className="flex items-center justify-between">
        <label className="block text-xs font-black text-slate-800 px-0.5">{label}</label>
        {right}
      </div>
      {children}
    </div>
  );
}

export function CheckLabel({
  checked,
  onChange,
  children,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  children: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <label className="flex items-center gap-1.5 cursor-pointer text-[10px] font-bold text-slate-600 hover:text-orange-500 select-none">
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="accent-[#FF6900] w-3.5 h-3.5 rounded-[3px] cursor-pointer"
      />
      <span>{children}</span>
    </label>
  );
}

export function SearchableSelect({
  label,
  placeholder,
  options,
  value,
  onChange,
  disabled,
  isAr,
  triggerClassName,
}: {
  label?: string;
  placeholder: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (val: string) => void;
  disabled?: boolean;
  isAr: boolean;
  triggerClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  const currentLabel = options.find((o) => o.value === value)?.label ?? value;
  const filtered = options.filter((o) => o.label.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="space-y-1 w-full relative" ref={ref}>
      {label ? <label className="block text-xs font-black text-slate-800 px-0.5">{label}</label> : null}
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (!disabled) {
            setQuery('');
            setOpen((v) => !v);
          }
        }}
        className={cn(
          'w-full h-10 border border-gray-300 rounded-[5px] px-3 text-xs font-bold focus:border-orange-500 outline-none bg-slate-50 hover:bg-white transition-all shadow-2xs flex items-center justify-between gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed',
          triggerClassName,
        )}
      >
        <span className={cn('truncate', currentLabel ? 'text-slate-800 font-bold' : 'text-slate-400')}>
          {currentLabel || placeholder}
        </span>
        <ChevronDown size={14} className={cn('text-slate-400 transition-transform shrink-0', open && 'rotate-180')} />
      </button>
      {open ? (
        <div className="absolute z-50 top-full mt-1 inset-x-0 bg-white border border-gray-200 rounded-[8px] shadow-xl overflow-hidden">
          <div className="p-2 border-b border-gray-100 relative">
            <Search size={13} className="absolute start-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              autoFocus
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isAr ? 'بحث...' : 'Search...'}
              className="w-full h-8 ps-7 pe-2 text-xs font-bold bg-slate-50 border border-gray-200 rounded-[5px] outline-none focus:border-[#FF6900] focus:bg-white"
            />
          </div>
          <div className="max-h-48 overflow-y-auto divide-y divide-gray-50">
            {filtered.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={cn(
                  'w-full px-3 py-2 text-start text-xs font-bold flex items-center justify-between hover:bg-orange-50 transition-colors cursor-pointer',
                  opt.value === value ? 'bg-orange-50/70 text-[#FF6900]' : 'text-slate-700',
                )}
              >
                <span className="truncate">{opt.label}</span>
                {opt.value === value ? <Check size={13} className="text-[#FF6900] shrink-0" /> : null}
              </button>
            ))}
            {filtered.length === 0 ? (
              <div className="px-3 py-3 text-center text-[11px] font-bold text-slate-400">
                {isAr ? 'لا توجد نتائج' : 'No results'}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function ExportModal({
  isOpen,
  onClose,
  title,
  isAr,
  onExportCsv,
  onPrint,
  onCopy,
}: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  isAr: boolean;
  onExportCsv: () => void;
  onPrint: () => void;
  onCopy?: () => void;
}) {
  return (
    <ExportShareModal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      lang={isAr ? 'ar' : 'en'}
      onExportCsv={onExportCsv}
      onExportExcel={onExportCsv}
      onPrint={onPrint}
      onCopy={onCopy}
    />
  );
  if (!isOpen) return null;
  const items = [
    {
      id: 'pdf',
      labelAr: 'تصدير PDF',
      labelEn: 'Export PDF',
      subAr: 'ملف جاهز للطباعة',
      subEn: 'Print-ready document',
      icon: <FileText size={20} className="text-rose-500" />,
      bg: 'bg-rose-50 border-rose-100 hover:border-rose-300',
      action: () => {
        onPrint();
        onClose();
      },
    },
    {
      id: 'print',
      labelAr: 'طباعة مباشرة',
      labelEn: 'Direct Print',
      subAr: 'إرسال للطابعة فوراً',
      subEn: 'Send to printer',
      icon: <Printer size={20} className="text-blue-600" />,
      bg: 'bg-blue-50 border-blue-100 hover:border-blue-300',
      action: () => {
        onPrint();
        onClose();
      },
    },
    {
      id: 'excel',
      labelAr: 'تصدير Excel',
      labelEn: 'Export Excel',
      subAr: 'جدول بيانات XLS/CSV',
      subEn: 'Spreadsheet file',
      icon: <FileSpreadsheet size={20} className="text-emerald-600" />,
      bg: 'bg-emerald-50 border-emerald-100 hover:border-emerald-300',
      action: () => {
        onExportCsv();
        onClose();
      },
    },
    {
      id: 'csv',
      labelAr: 'ملف CSV',
      labelEn: 'CSV File',
      subAr: 'بيانات نصية مفصولة',
      subEn: 'Comma separated values',
      icon: <Download size={20} className="text-teal-600" />,
      bg: 'bg-teal-50 border-teal-100 hover:border-teal-300',
      action: () => {
        onExportCsv();
        onClose();
      },
    },
    {
      id: 'whatsapp',
      labelAr: 'إرسال واتساب',
      labelEn: 'Send WhatsApp',
      subAr: 'مشاركة عبر واتساب',
      subEn: 'Share via WhatsApp',
      icon: <MessageCircle size={20} className="text-green-600" />,
      bg: 'bg-green-50 border-green-100 hover:border-green-300',
      action: () => {
        window.open(`https://wa.me/?text=${encodeURIComponent(title)}`, '_blank');
        onClose();
      },
    },
    {
      id: 'telegram',
      labelAr: 'إرسال تليجرام',
      labelEn: 'Send Telegram',
      subAr: 'مشاركة عبر تليجرام',
      subEn: 'Share via Telegram',
      icon: <Send size={20} className="text-sky-600" />,
      bg: 'bg-sky-50 border-sky-100 hover:border-sky-300',
      action: () => {
        window.open(`https://t.me/share/url?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent(title)}`, '_blank');
        onClose();
      },
    },
    {
      id: 'copy',
      labelAr: 'نسخ البيانات',
      labelEn: 'Copy Data',
      subAr: 'نسخ إلى الحافظة',
      subEn: 'Copy to clipboard',
      icon: <Copy size={20} className="text-amber-600" />,
      bg: 'bg-amber-50 border-amber-100 hover:border-amber-300',
      action: () => {
        onCopy?.();
        onClose();
      },
    },
    {
      id: 'sms',
      labelAr: 'رسالة نصية SMS',
      labelEn: 'Send SMS',
      subAr: 'إرسال ملخص برسالة',
      subEn: 'Send summary via SMS',
      icon: <MessageSquare size={20} className="text-purple-600" />,
      bg: 'bg-purple-50 border-purple-100 hover:border-purple-300',
      action: () => {
        onCopy?.();
        onClose();
      },
    },
  ];

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4" dir={isAr ? 'rtl' : 'ltr'}>
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs" onClick={onClose} />
      <div className="relative w-full max-w-xl bg-white rounded-[12px] shadow-2xl overflow-hidden border border-gray-300 font-[Cairo]">
        <div className="h-[52px] bg-[#FF6900] text-white px-5 flex items-center justify-between border-b border-orange-600">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
              <Download size={17} />
            </div>
            <div>
              <h3 className="text-sm font-black leading-tight">{isAr ? 'شاشة تصدير البيانات' : 'Export Data'}</h3>
              <p className="text-[10px] text-orange-100 font-bold truncate max-w-[320px]">{title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
        <div className="p-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.action}
              className={cn(
                'p-3 rounded-[10px] border flex flex-col items-center text-center gap-2 transition-all cursor-pointer active:scale-95',
                item.bg,
              )}
            >
              <div className="w-10 h-10 rounded-full bg-white shadow-xs flex items-center justify-center">
                {item.icon}
              </div>
              <div>
                <div className="text-xs font-black text-slate-800">{isAr ? item.labelAr : item.labelEn}</div>
                <div className="text-[9.5px] font-bold text-slate-500 mt-0.5">{isAr ? item.subAr : item.subEn}</div>
              </div>
            </button>
          ))}
        </div>
        <div className="px-5 h-[44px] bg-[#f3f4f6] border-t border-gray-200 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 h-[30px] bg-white border border-gray-300 rounded-[6px] text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            {isAr ? 'إغلاق' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function CustomizeColumnsModal({
  isOpen,
  onClose,
  title,
  subtitle,
  columns,
  visible,
  onApply,
  defaultVisible,
  isAr,
}: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle: string;
  columns: { key: string; ar: string; en: string }[];
  visible: Record<string, boolean>;
  defaultVisible: Record<string, boolean>;
  onApply: (next: Record<string, boolean>) => void;
  isAr: boolean;
}) {
  const [draft, setDraft] = useState<Record<string, boolean>>(visible);
  useEffect(() => {
    if (isOpen) setDraft(visible);
  }, [isOpen, visible]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4" dir={isAr ? 'rtl' : 'ltr'}>
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white rounded-[12px] shadow-2xl overflow-hidden border border-gray-300 font-[Cairo]">
        <div className="h-[50px] bg-[#FF6900] text-white px-5 flex items-center justify-between border-b border-orange-600">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center">
              <Settings size={15} />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-black leading-tight">{title}</h3>
              <p className="text-[10px] text-orange-100 font-bold">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
        <div className="p-4 space-y-2 max-h-[60vh] overflow-y-auto">
          {columns.map((c) => {
            const checked = draft[c.key] !== false;
            return (
              <label
                key={c.key}
                className={cn(
                  'flex items-center justify-between px-3 py-2.5 rounded-[8px] border text-xs font-bold cursor-pointer transition-colors',
                  checked
                    ? 'bg-orange-50/50 border-orange-200 text-slate-800'
                    : 'bg-slate-50 border-gray-200 text-slate-500',
                )}
              >
                <span>{isAr ? c.ar : c.en}</span>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => setDraft((d) => ({ ...d, [c.key]: e.target.checked }))}
                  className="w-4 h-4 accent-[#FF6900] rounded cursor-pointer"
                />
              </label>
            );
          })}
        </div>
        <div className="px-4 h-[48px] bg-[#f3f4f6] border-t border-gray-200 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setDraft(defaultVisible)}
            className="px-3 h-[32px] bg-white border border-gray-300 rounded-[6px] text-[11px] font-bold text-slate-600 hover:text-[#FF6900] flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw size={12} />
            <span>{isAr ? 'استعادة الافتراضي' : 'Reset Default'}</span>
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 h-[32px] bg-white border border-gray-300 rounded-[6px] text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="button"
              onClick={() => {
                onApply(draft);
                onClose();
              }}
              className="px-5 h-[32px] bg-[#FF6900] hover:bg-[#e65c00] text-white rounded-[6px] text-xs font-black cursor-pointer"
            >
              {isAr ? 'تطبيق' : 'Apply'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] bg-slate-800 text-white px-6 py-3 rounded-xl shadow-xl font-bold text-sm">
      {message}
    </div>
  );
}

export function useToast() {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = (text: string) => {
    setMessage(text);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(null), 3500);
  };
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  return { message, show };
}

export type RowAction = {
  key: string;
  label: string;
  onClick: () => void;
  tone?: 'danger';
  icon?: React.ReactNode;
};

export function RowActionsMenu({
  actions,
  title,
  align = 'end',
}: {
  actions: RowAction[];
  title: string;
  align?: 'start' | 'end';
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);
  return (
    <div className="relative inline-block" ref={ref}>
      <button
        type="button"
        title={title}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className={cn(
          'w-[28px] h-[28px] rounded-[6px] flex items-center justify-center transition-all duration-150 cursor-pointer mx-auto',
          open
            ? 'border border-[#FF6900] text-[#FF6900] bg-orange-50/40 shadow-2xs'
            : 'border border-transparent hover:border-[#FF6900] text-slate-400 hover:text-[#FF6900] hover:bg-orange-50/20',
        )}
      >
        <MoreVertical size={15} />
      </button>
      {open ? (
        <div
          className={cn(
            'absolute z-50 top-full mt-1 min-w-[140px] w-max bg-white border border-gray-200 rounded-[8px] shadow-xl py-1 text-xs font-bold overflow-hidden',
            align === 'start' ? 'start-0' : 'end-0',
          )}
        >
          {actions.map((a) => (
            <button
              key={a.key}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setOpen(false);
                a.onClick();
              }}
              className={cn(
                'w-full flex items-center gap-2 px-3 py-2 text-start transition-colors cursor-pointer text-[11px] font-bold',
                a.tone === 'danger'
                  ? 'text-rose-600 hover:bg-rose-50 border-t border-gray-50'
                  : 'text-slate-700 hover:bg-slate-50',
              )}
            >
              {a.icon}
              <span>{a.label}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function escapeHtml(value: unknown) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const esc = (v: string | number) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [headers, ...rows].map((r) => r.map(esc).join(',')).join('\r\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function printHtml(title: string, bodyHtml: string, rtl: boolean) {
  const win = window.open('', '_blank', 'width=900,height=700');
  if (!win) return;
  win.document.write(`<!doctype html><html dir="${rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"/><title>${escapeHtml(title)}</title>
<style>
body{font-family:Cairo,'Segoe UI',Tahoma,Arial,sans-serif;padding:24px;color:#0f172a}
h1{font-size:18px;margin:0 0 4px}
.sub{color:#64748b;font-size:12px;margin-bottom:16px}
table{width:100%;border-collapse:collapse;font-family:Cairo,sans-serif;font-weight:bold;font-size:13px}
th{background:#FF6900;color:#fff;padding:8px;text-align:start}
td{border-bottom:1px solid #e2e8f0;padding:7px 8px}
.card{border:1px solid #cbd5e1;border-radius:10px;padding:14px;margin-bottom:10px}
.row{display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px dashed #e2e8f0;font-size:13px}
.label{color:#64748b}.amount{font-size:22px;font-weight:800;color:#047857;text-align:center;margin:14px 0}
</style></head><body>${bodyHtml}<script>window.onload=function(){window.print()}</script></body></html>`);
  win.document.close();
}
