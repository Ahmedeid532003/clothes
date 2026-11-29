import React, { useEffect, useRef } from 'react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import {
  isVouchersCanvasRoute,
  vouchersTabToSubTab,
  vouchersSubTabToErpTab,
} from './vouchersCanvasNav';
import { useAccentIframeSync } from '@/lib/theme/useAccentIframeSync';
import { getStoredAccent } from '@/lib/theme/accent';

type Props = {
  activeTab: string;
  onNavigate: (tab: string) => void;
};

const VOUCHERS_CANVAS_CACHE_BUST = 'vouchers-ai-studio-match-20261123-customer-payments';

/**
 * Vouchers (سندات دفع / قبض) canvas host — same iframe pattern as sales/customers.
 */
export function VouchersCanvasPage({ activeTab, onNavigate }: Props) {
  const { locale } = useLanguage();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const lastPostedTab = useRef<string | null>(null);
  useAccentIframeSync(iframeRef);

  const srcRef = useRef(
    `/canvas/vouchers/?${new URLSearchParams({
      embed: '1',
      tab: vouchersTabToSubTab(activeTab),
      lang: locale === 'en' ? 'en' : 'ar',
      accent: getStoredAccent(),
      v: VOUCHERS_CANVAS_CACHE_BUST,
    }).toString()}`,
  );

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'vouchers-v13-exit') {
        onNavigate('home');
        return;
      }
      if (data.type === 'vouchers-v13-tab' && typeof data.tab === 'string') {
        lastPostedTab.current = data.tab;
        onNavigate(vouchersSubTabToErpTab(data.tab));
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onNavigate]);

  useEffect(() => {
    if (!isVouchersCanvasRoute(activeTab)) return;
    const subTab = vouchersTabToSubTab(activeTab);
    if (lastPostedTab.current === subTab) return;
    lastPostedTab.current = subTab;
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'vouchers-v13-set-tab', tab: subTab },
      '*',
    );
  }, [activeTab]);

  if (!isVouchersCanvasRoute(activeTab)) return null;

  return (
    <div
      data-vouchers-canvas="true"
      className="vouchers-v13-canvas flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-slate-50"
      style={{ isolation: 'isolate', height: '100%', minHeight: 0 }}
    >
      <iframe
        ref={iframeRef}
        title="Ma7aly Vouchers Canvas"
        src={srcRef.current}
        className="h-full w-full min-h-0 flex-1 border-0"
        style={{ height: '100%', width: '100%', border: 0 }}
        allow="fullscreen"
      />
    </div>
  );
}
