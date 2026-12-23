import '@/src/font-scale-text.css';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ConfirmDialogHost } from '@/components/ui/confirm-dialog';
import { installSystemFieldRules } from '@/lib/systemFieldRules';

installSystemFieldRules();
import CustomersCanvasApp, {
  CUSTOMERS_SUBMENUS,
} from '../customers-v13/CustomersCanvasApp';
import '../customers-v13/index.css';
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

const VALID = new Set<string>(
  CUSTOMERS_SUBMENUS.filter((s) => !(s as { isSectionHeader?: boolean }).isSectionHeader).map(
    (s) => s.id,
  ),
);

function readQuery() {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('tab') || 'customer-data';
  const tab = VALID.has(raw) ? raw : 'customer-data';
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
        moduleKey: 'customers',
        validTabs: VALID,
        setTab,
        setLang,
      }),
    [],
  );

  return (
    <CustomersCanvasApp
      lang={lang}
      initialSubTab={tab}
      hideChrome
      onSubTabChange={(next) => {
        setTab(next);
        const url = new URL(window.location.href);
        url.searchParams.set('tab', next);
        window.history.replaceState({}, '', url.toString());
        window.parent?.postMessage(
          { type: 'customers-v13-tab', tab: next },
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
