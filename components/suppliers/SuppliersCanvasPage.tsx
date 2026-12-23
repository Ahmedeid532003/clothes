import React, { useEffect, useMemo, useRef } from 'react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import {
  isSuppliersCanvasRoute,
  suppliersTabToSubTab,
  suppliersSubTabToErpTab,
} from './suppliersCanvasNav';
import { useAccentIframeSync } from '@/lib/theme/useAccentIframeSync';

type Props = {
  activeTab: string;
  onNavigate: (tab: string) => void;
};

/** Bump on every suppliers-canvas deploy to bypass stale iframe cache. */
const SUPPLIERS_CANVAS_CACHE_BUST = 'sup-view-20261223g';

function postAuthToIframe(win: Window | null | undefined, lang?: 'en' | 'ar') {
  if (!win) return;
  try {
    win.postMessage(
      {
        type: 'mahaly-auth-sync',
        access: localStorage.getItem('access_token'),
        refresh: localStorage.getItem('refresh_token'),
        tenant: localStorage.getItem('tenant_slug'),
        branchId: localStorage.getItem('active_branch_id'),
        lang,
      },
      window.location.origin,
    );
  } catch {
    /* ignore */
  }
}

/**
 * Suppliers canvas host — same keep-alive / auth-sync pattern as EmployeesCanvasPage.
 * A remount (tab in src + key={src}) wiped in-memory rows and looked like
 * «بيانات الموردين» never saved.
 */
export function SuppliersCanvasPage({ activeTab, onNavigate }: Props) {
  const { locale } = useLanguage();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const lastPostedTab = useRef<string | null>(null);
  useAccentIframeSync(iframeRef);

  const src = useMemo(
    () =>
      `/canvas/suppliers/?${new URLSearchParams({
        embed: '1',
        tab: 'supplier-data',
        v: SUPPLIERS_CANVAS_CACHE_BUST,
      }).toString()}`,
    [],
  );

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'suppliers-v13-exit') {
        onNavigate('home');
        return;
      }
      if (data.type === 'suppliers-v13-ready') {
        postAuthToIframe(
          iframeRef.current?.contentWindow,
          locale === 'en' ? 'en' : 'ar',
        );
        const subTab = suppliersTabToSubTab(activeTab);
        lastPostedTab.current = subTab;
        iframeRef.current?.contentWindow?.postMessage(
          { type: 'suppliers-v13-set-tab', tab: subTab },
          window.location.origin,
        );
        return;
      }
      if (data.type === 'suppliers-v13-tab' && typeof data.tab === 'string') {
        lastPostedTab.current = data.tab;
        onNavigate(suppliersSubTabToErpTab(data.tab));
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onNavigate, activeTab, locale]);

  useEffect(() => {
    if (!isSuppliersCanvasRoute(activeTab)) return;
    const subTab = suppliersTabToSubTab(activeTab);
    if (lastPostedTab.current === subTab) return;
    lastPostedTab.current = subTab;
    const win = iframeRef.current?.contentWindow;
    win?.postMessage({ type: 'suppliers-v13-set-tab', tab: subTab }, window.location.origin);
  }, [activeTab]);

  useEffect(() => {
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'suppliers-v13-set-lang', lang: locale === 'en' ? 'en' : 'ar' },
      window.location.origin,
    );
  }, [locale]);

  return (
    <div
      data-suppliers-canvas="true"
      className="suppliers-v13-canvas flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-slate-50"
      style={{ isolation: 'isolate', height: '100%', minHeight: 0 }}
    >
      <iframe
        ref={iframeRef}
        title="Ma7aly Suppliers Canvas"
        src={src}
        onLoad={() => {
          postAuthToIframe(
            iframeRef.current?.contentWindow,
            locale === 'en' ? 'en' : 'ar',
          );
          const subTab = suppliersTabToSubTab(activeTab);
          lastPostedTab.current = subTab;
          iframeRef.current?.contentWindow?.postMessage(
            { type: 'suppliers-v13-set-tab', tab: subTab },
            window.location.origin,
          );
        }}
        className="h-full w-full min-h-0 flex-1 border-0"
        style={{ height: '100%', width: '100%', border: 0 }}
        allow="fullscreen"
      />
    </div>
  );
}
