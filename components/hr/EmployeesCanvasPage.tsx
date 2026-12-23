import React, { useEffect, useMemo, useRef } from 'react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import {
  isEmployeesCanvasRoute,
  employeesTabToSubTab,
  employeesSubTabToErpTab,
} from './employeesCanvasNav';
import { useAccentIframeSync } from '@/lib/theme/useAccentIframeSync';
import { getStoredAccent } from '@/lib/theme/accent';

type Props = {
  activeTab: string;
  onNavigate: (tab: string) => void;
};

/** Bump on every employees-canvas UI deploy to bypass stale iframe cache. */
const EMPLOYEES_CANVAS_CACHE_BUST = 'v13-emp-dir-20261219d';

function postAuthToIframe(win: Window | null | undefined) {
  if (!win) return;
  try {
    win.postMessage(
      {
        type: 'mahaly-auth-sync',
        access: localStorage.getItem('access_token'),
        refresh: localStorage.getItem('refresh_token'),
        tenant: localStorage.getItem('tenant_slug'),
        branchId: localStorage.getItem('active_branch_id'),
      },
      window.location.origin,
    );
  } catch {
    /* ignore */
  }
}

/**
 * Employees Studio canvas host.
 * Keep a STABLE iframe src so switching HR sub-tabs does not remount
 * (remount was wiping in-memory UI and looking like "data deleted").
 */
export function EmployeesCanvasPage({ activeTab, onNavigate }: Props) {
  const { locale } = useLanguage();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const lastPostedTab = useRef<string | null>(null);
  useAccentIframeSync(iframeRef);

  // Do NOT put `tab` in src — tab changes go through postMessage only.
  const src = useMemo(
    () =>
      `/canvas/employees/?${new URLSearchParams({
        embed: '1',
        tab: 'org',
        lang: locale === 'en' ? 'en' : 'ar',
        accent: getStoredAccent(),
        v: EMPLOYEES_CANVAS_CACHE_BUST,
      }).toString()}`,
    [locale],
  );

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'employees-v13-exit') {
        onNavigate('home');
        return;
      }
      if (data.type === 'employees-v13-ready') {
        postAuthToIframe(iframeRef.current?.contentWindow);
        const subTab = employeesTabToSubTab(activeTab);
        lastPostedTab.current = subTab;
        iframeRef.current?.contentWindow?.postMessage(
          { type: 'employees-v13-set-tab', tab: subTab },
          window.location.origin,
        );
        return;
      }
      if (data.type === 'employees-v13-tab' && typeof data.tab === 'string') {
        lastPostedTab.current = data.tab;
        onNavigate(employeesSubTabToErpTab(data.tab));
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onNavigate, activeTab]);

  useEffect(() => {
    if (!isEmployeesCanvasRoute(activeTab)) return;
    const subTab = employeesTabToSubTab(activeTab);
    if (lastPostedTab.current === subTab) return;
    lastPostedTab.current = subTab;
    const win = iframeRef.current?.contentWindow;
    postAuthToIframe(win);
    win?.postMessage({ type: 'employees-v13-set-tab', tab: subTab }, window.location.origin);
  }, [activeTab]);

  // Never return null — parent keep-alive must keep this iframe mounted
  // across HR tab changes and when navigating away (hidden), or Turso data
  // appears to "vanish" when the Studio tree remounts empty.
  return (
    <div
      data-employees-canvas="true"
      className="employees-v13-canvas flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-slate-50"
      style={{ isolation: 'isolate', height: '100%', minHeight: 0 }}
    >
      <iframe
        key={EMPLOYEES_CANVAS_CACHE_BUST}
        ref={iframeRef}
        title="Ma7aly Employees Canvas"
        src={src}
        onLoad={() => {
          postAuthToIframe(iframeRef.current?.contentWindow);
          const subTab = employeesTabToSubTab(activeTab);
          lastPostedTab.current = subTab;
          iframeRef.current?.contentWindow?.postMessage(
            { type: 'employees-v13-set-tab', tab: subTab },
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
