import React, { useEffect, useMemo, useRef } from 'react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { useAccentIframeSync } from '@/lib/theme/useAccentIframeSync';
import { postAuthToIframe } from '@/lib/canvas/iframeAuth';

type Props = {
  /** Message prefix, e.g. customers → customers-v13-* */
  moduleKey: string;
  canvasPath: string;
  cacheBust: string;
  activeTab: string;
  onNavigate: (tab: string) => void;
  tabToSubTab: (tab: string) => string;
  subTabToErpTab: (sub: string) => string;
  defaultSubTab: string;
  title: string;
  className?: string;
  bgClassName?: string;
};

/**
 * Stable iframe host: auth sync + postMessage tabs.
 * Do not remount on tab change (keep src fixed) — remounts wipe in-memory Turso lists.
 */
export function StudioCanvasHost({
  moduleKey,
  canvasPath,
  cacheBust,
  activeTab,
  onNavigate,
  tabToSubTab,
  subTabToErpTab,
  defaultSubTab,
  title,
  className,
  bgClassName = 'bg-slate-50',
}: Props) {
  const { locale } = useLanguage();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const lastPostedTab = useRef<string | null>(null);
  useAccentIframeSync(iframeRef);

  const src = useMemo(
    () =>
      `${canvasPath}?${new URLSearchParams({
        embed: '1',
        tab: defaultSubTab,
        v: cacheBust,
      }).toString()}`,
    [canvasPath, cacheBust, defaultSubTab],
  );

  const readyType = `${moduleKey}-v13-ready`;
  const exitType = `${moduleKey}-v13-exit`;
  const tabType = `${moduleKey}-v13-tab`;
  const setTabType = `${moduleKey}-v13-set-tab`;
  const setLangType = `${moduleKey}-v13-set-lang`;

  const pushTabAndAuth = (tab: string) => {
    const win = iframeRef.current?.contentWindow;
    const lang = locale === 'en' ? 'en' : 'ar';
    postAuthToIframe(win, lang);
    lastPostedTab.current = tab;
    win?.postMessage({ type: setTabType, tab }, window.location.origin);
  };

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === exitType) {
        onNavigate('home');
        return;
      }
      if (data.type === readyType) {
        pushTabAndAuth(tabToSubTab(activeTab));
        return;
      }
      if (data.type === tabType && typeof data.tab === 'string') {
        lastPostedTab.current = data.tab;
        onNavigate(subTabToErpTab(data.tab));
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- stable message wiring
  }, [onNavigate, activeTab, locale, exitType, readyType, tabType, setTabType]);

  useEffect(() => {
    const subTab = tabToSubTab(activeTab);
    if (lastPostedTab.current === subTab) return;
    lastPostedTab.current = subTab;
    iframeRef.current?.contentWindow?.postMessage(
      { type: setTabType, tab: subTab },
      window.location.origin,
    );
  }, [activeTab, tabToSubTab, setTabType]);

  useEffect(() => {
    iframeRef.current?.contentWindow?.postMessage(
      { type: setLangType, lang: locale === 'en' ? 'en' : 'ar' },
      window.location.origin,
    );
  }, [locale, setLangType]);

  return (
    <div
      data-studio-canvas={moduleKey}
      className={
        className ||
        `${moduleKey}-v13-canvas flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden ${bgClassName}`
      }
      style={{ isolation: 'isolate', height: '100%', minHeight: 0 }}
    >
      <iframe
        ref={iframeRef}
        title={title}
        src={src}
        onLoad={() => pushTabAndAuth(tabToSubTab(activeTab))}
        className="h-full w-full min-h-0 flex-1 border-0"
        style={{ height: '100%', width: '100%', border: 0 }}
        allow="fullscreen"
      />
    </div>
  );
}
