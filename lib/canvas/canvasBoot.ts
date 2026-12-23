/**
 * Shared iframe boot: apply parent JWT + ready handshake for Studio canvases.
 */
import { applyAuthPayload } from './iframeAuth';

export function installCanvasBoot(opts: {
  moduleKey: string;
  validTabs: Set<string>;
  setTab: (tab: string) => void;
  setLang: (lang: 'en' | 'ar') => void;
}) {
  const { moduleKey, validTabs, setTab, setLang } = opts;
  const readyType = `${moduleKey}-v13-ready`;
  const setTabType = `${moduleKey}-v13-set-tab`;
  const setLangType = `${moduleKey}-v13-set-lang`;
  const authReadyEvent = `mahaly-${moduleKey}-auth-ready`;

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
      window.dispatchEvent(new Event(authReadyEvent));
      return;
    }
    if (data.type === setLangType && (data.lang === 'en' || data.lang === 'ar')) {
      setLang(data.lang);
      document.documentElement.lang = data.lang;
      document.documentElement.dir = data.lang === 'ar' ? 'rtl' : 'ltr';
      return;
    }
    if (data.type === setTabType && typeof data.tab === 'string' && validTabs.has(data.tab)) {
      setTab(data.tab);
      const url = new URL(window.location.href);
      url.searchParams.set('tab', data.tab);
      window.history.replaceState({}, '', url.toString());
    }
  };

  window.addEventListener('message', onMessage);
  window.parent?.postMessage({ type: readyType }, window.location.origin);
  return () => window.removeEventListener('message', onMessage);
}
