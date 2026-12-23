import '@/src/font-scale-text.css';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ConfirmDialogHost } from '@/components/ui/confirm-dialog';
import { installSystemFieldRules } from '@/lib/systemFieldRules';

installSystemFieldRules();
import VouchersCanvasApp, { VOUCHERS_SUBMENUS } from '../vouchers-v13/VouchersCanvasApp';
import '../vouchers-v13/index.css';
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
import { installCanvasBoot } from '@/lib/canvas/canvasBoot';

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

const VALID = new Set<string>(VOUCHERS_SUBMENUS.map((s) => s.id));

function readQuery() {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('tab') || 'disbursals';
  const tab = VALID.has(raw) ? raw : 'disbursals';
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

  useEffect(
    () =>
      installCanvasBoot({
        moduleKey: 'vouchers',
        validTabs: VALID,
        setTab,
        setLang,
      }),
    [],
  );

  return (
    <VouchersCanvasApp
      lang={lang}
      initialSubTab={tab}
      hideChrome
      onSubTabChange={(next) => {
        setTab(next);
        const url = new URL(window.location.href);
        url.searchParams.set('tab', next);
        window.history.replaceState({}, '', url.toString());
        window.parent?.postMessage(
          { type: 'vouchers-v13-tab', tab: next },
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
