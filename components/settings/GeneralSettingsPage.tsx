import { useCallback, useMemo, useState } from 'react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { GeneralSettingsStudio } from './studio/GeneralSettingsStudio';

const EMPTY_SUPPLIERS: unknown[] = [];

/** Studio General Settings (الإعدادات العامة) — exact parity. */
export function GeneralSettingsPage() {
  const { locale } = useLanguage();
  const lang = locale === 'ar' ? 'ar' : 'en';
  const [toast, setToast] = useState<string | null>(null);

  const showStateToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2000);
  }, []);

  const setSuppliers = useCallback(() => {}, []);
  const suppliers = useMemo(() => EMPTY_SUPPLIERS, []);

  return (
    <>
      <GeneralSettingsStudio
        lang={lang}
        showStateToast={showStateToast}
        suppliers={suppliers}
        setSuppliers={setSuppliers}
      />
      {toast ? (
        <div className="fixed bottom-6 left-1/2 z-[200] -translate-x-1/2 rounded-lg bg-[#0a1945] px-4 py-2 text-xs font-bold text-white shadow-lg">
          {toast}
        </div>
      ) : null}
    </>
  );
}
