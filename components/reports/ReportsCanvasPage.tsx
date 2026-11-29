import React, { useEffect, useRef } from 'react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import {
  isReportsCanvasRoute,
  reportsTabToSubTab,
  reportsSubTabToErpTab,
} from './reportsCanvasNav';
import { useAccentIframeSync } from '@/lib/theme/useAccentIframeSync';
import { getStoredAccent } from '@/lib/theme/accent';

type Props = {
  activeTab: string;
  onNavigate: (tab: string) => void;
};

const REPORTS_CANVAS_CACHE_BUST = 'reports-ai-studio-match-20261122a';

/** Reports (التقارير) canvas host — same iframe pattern as accounts/vouchers. */
export function ReportsCanvasPage({ activeTab, onNavigate }: Props) {
  const { locale } = useLanguage();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const lastPostedTab = useRef<string | null>(null);
  useAccentIframeSync(iframeRef);

  const srcRef = useRef(
    `/canvas/reports/?${new URLSearchParams({
      embed: '1',
      tab: reportsTabToSubTab(activeTab),
      lang: locale === 'en' ? 'en' : 'ar',
      accent: getStoredAccent(),
      v: REPORTS_CANVAS_CACHE_BUST,
    }).toString()}`,
  );

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'reports-v13-exit') {
        onNavigate('home');
        return;
      }
      if (data.type === 'reports-v13-tab' && typeof data.tab === 'string') {
        lastPostedTab.current = data.tab;
        onNavigate(reportsSubTabToErpTab(data.tab));
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onNavigate]);

  useEffect(() => {
    if (!isReportsCanvasRoute(activeTab)) return;
    const subTab = reportsTabToSubTab(activeTab);
    if (lastPostedTab.current === subTab) return;
    lastPostedTab.current = subTab;
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'reports-v13-set-tab', tab: subTab },
      '*',
    );
  }, [activeTab]);

  if (!isReportsCanvasRoute(activeTab)) return null;

  return (
    <div
      data-reports-canvas="true"
      className="reports-v13-canvas flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-slate-50"
      style={{ isolation: 'isolate', height: '100%', minHeight: 0 }}
    >
      <iframe
        ref={iframeRef}
        title="Ma7aly Reports Canvas"
        src={srcRef.current}
        className="h-full w-full min-h-0 flex-1 border-0"
        style={{ height: '100%', width: '100%', border: 0 }}
        allow="fullscreen"
      />
    </div>
  );
}
