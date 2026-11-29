import React, { useEffect, useRef } from 'react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import {
  isAccountsCanvasRoute,
  accountsTabToSubTab,
  accountsSubTabToErpTab,
} from './accountsCanvasNav';
import { useAccentIframeSync } from '@/lib/theme/useAccentIframeSync';
import { getStoredAccent } from '@/lib/theme/accent';

type Props = {
  activeTab: string;
  onNavigate: (tab: string) => void;
};

const ACCOUNTS_CANVAS_CACHE_BUST = 'accounts-ewallets-reports-20261124a';

/**
 * Accounts (الحسابات) canvas host — same iframe pattern as vouchers/sales.
 */
export function AccountsCanvasPage({ activeTab, onNavigate }: Props) {
  const { locale } = useLanguage();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const lastPostedTab = useRef<string | null>(null);
  useAccentIframeSync(iframeRef);

  const srcRef = useRef(
    `/canvas/accounts/?${new URLSearchParams({
      embed: '1',
      tab: accountsTabToSubTab(activeTab),
      lang: locale === 'en' ? 'en' : 'ar',
      accent: getStoredAccent(),
      v: ACCOUNTS_CANVAS_CACHE_BUST,
    }).toString()}`,
  );

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'accounts-v13-exit') {
        onNavigate('home');
        return;
      }
      if (data.type === 'accounts-v13-tab' && typeof data.tab === 'string') {
        lastPostedTab.current = data.tab;
        onNavigate(accountsSubTabToErpTab(data.tab));
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onNavigate]);

  useEffect(() => {
    if (!isAccountsCanvasRoute(activeTab)) return;
    const subTab = accountsTabToSubTab(activeTab);
    if (lastPostedTab.current === subTab) return;
    lastPostedTab.current = subTab;
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'accounts-v13-set-tab', tab: subTab },
      '*',
    );
  }, [activeTab]);

  if (!isAccountsCanvasRoute(activeTab)) return null;

  return (
    <div
      data-accounts-canvas="true"
      className="accounts-v13-canvas flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-slate-50"
      style={{ isolation: 'isolate', height: '100%', minHeight: 0 }}
    >
      <iframe
        ref={iframeRef}
        title="Ma7aly Accounts Canvas"
        src={srcRef.current}
        className="h-full w-full min-h-0 flex-1 border-0"
        style={{ height: '100%', width: '100%', border: 0 }}
        allow="fullscreen"
      />
    </div>
  );
}
