import '@/src/font-scale-text.css';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ConfirmDialogHost } from '@/components/ui/confirm-dialog';
import { installSystemFieldRules } from '@/lib/systemFieldRules';

installSystemFieldRules();
import SuppliersCanvasApp, {
  SUPPLIERS_SUBMENUS,
} from '../suppliers-v13/SuppliersCanvasApp';
import '../suppliers-v13/index.css';
import {
  applyAccentColor,
  getStoredAccent,
  initAccentFromStorage,
  listenForAccentMessages,
  normalizeHex,
} from '@/lib/theme/accent';
import {
  applyFontScale,
  getStoredFontScale,
  initFontScaleFromStorage,
  listenForFontScaleMessages,
} from '@/lib/theme/fontScale';

initAccentFromStorage();
initFontScaleFromStorage();
const accentFromQuery = normalizeHex(new URLSearchParams(window.location.search).get('accent') || '');
if (accentFromQuery) applyAccentColor(accentFromQuery);
else applyAccentColor(getStoredAccent());
const fontFromQuery = Number(new URLSearchParams(window.location.search).get('fontScale') || '');
if (Number.isFinite(fontFromQuery) && fontFromQuery > 0) applyFontScale(fontFromQuery);
else applyFontScale(getStoredFontScale());
listenForAccentMessages();
listenForFontScaleMessages();

const VALID = new Set<string>(SUPPLIERS_SUBMENUS.map((s) => s.id));

function applyAuthPayload(data: {
  access?: string | null;
  refresh?: string | null;
  tenant?: string | null;
  branchId?: string | null;
}) {
  try {
    if (data.access) localStorage.setItem('access_token', data.access);
    if (data.refresh) localStorage.setItem('refresh_token', data.refresh);
    if (data.tenant) localStorage.setItem('tenant_slug', data.tenant);
    if (data.branchId) localStorage.setItem('active_branch_id', data.branchId);
  } catch {
    /* ignore */
  }
}

function readQuery() {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('tab') || 'supplier-data';
  const tab = VALID.has(raw) ? raw : 'supplier-data';
  const lang = (params.get('lang') === 'en' ? 'en' : 'ar') as 'en' | 'ar';
  return { tab, lang };
}

function Root() {
  const initial = readQuery();
  const [tab, setTab] = useState(initial.tab);
  const [lang, setLang] = useState(initial.lang);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'mahaly-auth-sync') {
        applyAuthPayload(data);
        if (data.lang === 'en' || data.lang === 'ar') {
          setLang(data.lang);
          document.documentElement.lang = data.lang;
          document.documentElement.dir = data.lang === 'ar' ? 'rtl' : 'ltr';
        }
        window.dispatchEvent(new Event('mahaly-suppliers-auth-ready'));
        return;
      }
      if (data.type === 'suppliers-v13-set-lang' && (data.lang === 'en' || data.lang === 'ar')) {
        setLang(data.lang);
        document.documentElement.lang = data.lang;
        document.documentElement.dir = data.lang === 'ar' ? 'rtl' : 'ltr';
        return;
      }
      if (
        data.type === 'suppliers-v13-set-tab' &&
        typeof data.tab === 'string' &&
        VALID.has(data.tab)
      ) {
        setTab(data.tab);
        const url = new URL(window.location.href);
        url.searchParams.set('tab', data.tab);
        window.history.replaceState({}, '', url.toString());
      }
    };
    window.addEventListener('message', onMessage);
    window.parent?.postMessage({ type: 'suppliers-v13-ready' }, window.location.origin);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  return (
    <SuppliersCanvasApp
      lang={lang}
      initialSubTab={tab}
      hideChrome
      onSubTabChange={(next) => {
        setTab(next);
        const url = new URL(window.location.href);
        url.searchParams.set('tab', next);
        window.history.replaceState({}, '', url.toString());
        window.parent?.postMessage(
          { type: 'suppliers-v13-tab', tab: next },
          window.location.origin,
        );
      }}
    />
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ConfirmDialogHost />
    <Root />
  </StrictMode>,
);
