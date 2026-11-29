import React, { useEffect, useRef } from 'react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import {
  isCustomersCanvasRoute,
  customersTabToSubTab,
  customersSubTabToErpTab,
} from './customersCanvasNav';
import { useAccentIframeSync } from '@/lib/theme/useAccentIframeSync';
import { getStoredAccent } from '@/lib/theme/accent';

type Props = {
  activeTab: string;
  onNavigate: (tab: string) => void;
};

const CUSTOMERS_CANVAS_CACHE_BUST = 'customers-ai-studio-exact-20261123a';

/**
 * Customers canvas host — same iframe pattern as suppliers/purchases.
 * ERP icon rail stays outside; iframe shows original AI Studio tab content.
 */
export function CustomersCanvasPage({ activeTab, onNavigate }: Props) {
  const { locale } = useLanguage();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const lastPostedTab = useRef<string | null>(null);
  useAccentIframeSync(iframeRef);

  const srcRef = useRef(
    `/canvas/customers/?${new URLSearchParams({
      embed: '1',
      tab: customersTabToSubTab(activeTab),
      lang: locale === 'en' ? 'en' : 'ar',
      accent: getStoredAccent(),
      v: CUSTOMERS_CANVAS_CACHE_BUST,
    }).toString()}`,
  );

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'customers-v13-exit') {
        onNavigate('home');
        return;
      }
      if (data.type === 'customers-v13-tab' && typeof data.tab === 'string') {
        lastPostedTab.current = data.tab;
        onNavigate(customersSubTabToErpTab(data.tab));
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onNavigate]);

  useEffect(() => {
    if (!isCustomersCanvasRoute(activeTab)) return;
    const subTab = customersTabToSubTab(activeTab);
    if (lastPostedTab.current === subTab) return;
    lastPostedTab.current = subTab;
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'customers-v13-set-tab', tab: subTab },
      '*',
    );
  }, [activeTab]);

  if (!isCustomersCanvasRoute(activeTab)) return null;

  return (
    <div
      data-customers-canvas="true"
      className="customers-v13-canvas flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-slate-50"
      style={{ isolation: 'isolate', height: '100%', minHeight: 0 }}
    >
      <iframe
        ref={iframeRef}
        title="Ma7aly Customers Canvas"
        src={srcRef.current}
        className="h-full w-full min-h-0 flex-1 border-0"
        style={{ height: '100%', width: '100%', border: 0 }}
        allow="fullscreen"
      />
    </div>
  );
}
