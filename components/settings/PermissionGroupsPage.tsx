import { useCallback, useState } from 'react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { PermissionGroupsStudio } from './studio/PermissionGroupsStudio';

/** Studio Permission Groups (مجموعات الصلاحيات) — exact parity. */
export function PermissionGroupsPage() {
  const { locale } = useLanguage();
  const lang = locale === 'ar' ? 'ar' : 'en';
  const [toast, setToast] = useState<string | null>(null);

  const showStateToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2000);
  }, []);

  return (
    <>
      <PermissionGroupsStudio lang={lang} showStateToast={showStateToast} />
      {toast ? (
        <div className="fixed bottom-6 left-1/2 z-[200] -translate-x-1/2 rounded-lg bg-[#0a1945] px-4 py-2 text-xs font-bold text-white shadow-lg">
          {toast}
        </div>
      ) : null}
    </>
  );
}
