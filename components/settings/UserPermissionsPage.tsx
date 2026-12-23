import { useCallback, useState } from 'react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { UserPermissionsStudio } from './studio/UserPermissionsStudio';

/** Studio User Permissions (صلاحيات المستخدمين) — exact parity. */
export function UserPermissionsPage() {
  const { locale } = useLanguage();
  const lang = locale === 'ar' ? 'ar' : 'en';
  const [toast, setToast] = useState<string | null>(null);

  const showStateToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2000);
  }, []);

  return (
    <>
      <UserPermissionsStudio lang={lang} showStateToast={showStateToast} />
      {toast ? (
        <div className="fixed bottom-6 left-1/2 z-[200] -translate-x-1/2 rounded-lg bg-[#0a1945] px-4 py-2 text-xs font-bold text-white shadow-lg">
          {toast}
        </div>
      ) : null}
    </>
  );
}
