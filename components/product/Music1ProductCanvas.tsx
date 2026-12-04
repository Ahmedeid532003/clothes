import React, { useEffect, useMemo, useRef } from 'react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import {
  isProductModuleRoute,
  tabToProductModuleSubTab,
} from './productModuleNav';
import { useAccentIframeSync } from '@/lib/theme/useAccentIframeSync';
import { postAuthToIframe } from '@/lib/canvas/iframeAuth';

type Props = {
  activeTab: string;
  onNavigate?: (tab: string) => void;
};

/** Bump on deploy so iframe bypasses stale cached HTML/JS. */
const PRODUCT_CANVAS_CACHE_BUST = 'product-price-offers-r4b-20261204a';

/**
 * Product canvas host — stable src (no key={src} remount) + JWT sync.
 */
export function Music1ProductCanvas({ activeTab, onNavigate }: Props) {
  const { locale } = useLanguage();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const lastPostedTab = useRef<string | null>(null);
  useAccentIframeSync(iframeRef);

  const src = useMemo(
    () =>
      `/canvas/product/?${new URLSearchParams({
        embed: '1',
        tab: 'product-management',
        v: PRODUCT_CANVAS_CACHE_BUST,
      }).toString()}`,
    [],
  );

  const pushTabAndAuth = (tab: string) => {
    const win = iframeRef.current?.contentWindow;
    postAuthToIframe(win, locale === 'en' ? 'en' : 'ar');
    lastPostedTab.current = tab;
    win?.postMessage({ type: 'product-v13-set-tab', tab }, window.location.origin);
  };

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'product-v13-ready') {
        pushTabAndAuth(tabToProductModuleSubTab(activeTab));
        return;
      }
      if (data.type === 'product-v13-tab' && typeof data.tab === 'string') {
        lastPostedTab.current = data.tab;
        onNavigate?.(data.tab);
      }
      if (data.type === 'product-v13-exit') {
        onNavigate?.('home');
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onNavigate, activeTab, locale]);

  useEffect(() => {
    if (!isProductModuleRoute(activeTab)) return;
    const subTab = tabToProductModuleSubTab(activeTab);
    if (lastPostedTab.current === subTab) return;
    lastPostedTab.current = subTab;
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'product-v13-set-tab', tab: subTab },
      window.location.origin,
    );
  }, [activeTab]);

  useEffect(() => {
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'product-v13-set-lang', lang: locale === 'en' ? 'en' : 'ar' },
      window.location.origin,
    );
  }, [locale]);

  return (
    <div
      data-product-canvas="true"
      className="music1-product-canvas flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-white"
      style={{ isolation: 'isolate', height: '100%', minHeight: 0 }}
    >
      <iframe
        ref={iframeRef}
        title="Ma7aly Product Canvas"
        src={src}
        onLoad={() => pushTabAndAuth(tabToProductModuleSubTab(activeTab))}
        className="h-full w-full min-h-0 flex-1 border-0"
        style={{ height: '100%', width: '100%', border: 0 }}
        allow="fullscreen"
      />
    </div>
  );
}
