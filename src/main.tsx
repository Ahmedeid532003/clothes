import './fix-fetch';
import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import './dark-mode-professional.css';
import './responsive-shell.css';
import './mahaly-action-buttons.css';
import './shell-premium-chrome.css';
import './mahaly-sizing-spec.css';
import './header-branch-notifications.css';
import './font-scale-text.css'; // last — typography scale baseline (live style inject wins too)
import { TooltipProvider } from '@/components/ui/tooltip';
import { LanguageProvider } from '@/lib/i18n/LanguageContext';
import { AuthProvider } from '@/lib/auth/AuthContext';
import { AccountFrozenModalHost } from '@/components/auth/AccountFrozenModal';
import { PremiumToastHost } from '@/components/ui/premium-toast';
import { ConfirmDialogHost } from '@/components/ui/confirm-dialog';
import { initAccentFromStorage } from '@/lib/theme/accent';
import { initFontScaleFromStorage } from '@/lib/theme/fontScale';
import { initPwaInstallCapture, registerServiceWorker } from '@/lib/pwa/install';
import { invalidateApiCache } from '@/lib/api/request-cache';
import { installSystemFieldRules } from '@/lib/systemFieldRules';

installSystemFieldRules();

initAccentFromStorage();
initFontScaleFromStorage();
initPwaInstallCapture();
void registerServiceWorker();

/** One-time scrub of Studio *mock* caches only — never touch auth or live prefs. */
(() => {
  const FLAG = 'mahaly_empty_data_wipe_v10';
  const AUTH_KEEP = new Set([
    'access_token',
    'refresh_token',
    'auth_user',
    'auth_tenant',
    'active_branch_id',
    'tenant_slug',
  ]);
  const KEEP = new Set([
    FLAG,
    'mahaly_lang',
    'mahaly_accent',
    'mahaly_font_scale',
    'login_remember',
    'login_username',
    'user_profile_display_name',
    'barcode_default_print_type',
    'barcode_default_clearance_title',
    'barcode_default_price_title',
    'barcode_default_show_savings',
    'barcode_print_company_name',
    'barcode_print_branch_name',
    'barcode_print_supplier_short_name',
    'print_barcode_paper_size',
    ...AUTH_KEEP,
  ]);
  /** Explicit fake-seed keys only — never auth / operational prefs. */
  const killExact = [
    'transfer_orders',
    'transfer_orders_v2_empty',
    'accounts_studio_cache',
    'control_panel_mock',
    'studio_dashboard_cache',
    'mahaly_empty_data_wipe_v1',
    'mahaly_empty_data_wipe_v2',
    'mahaly_empty_data_wipe_v3',
    'mahaly_empty_data_wipe_v4',
    'mahaly_empty_data_wipe_v5',
    'mahaly_empty_data_wipe_v6',
    'mahaly_empty_data_wipe_v7',
    'mahaly_empty_data_wipe_v8',
    'mahaly_empty_data_wipe_v9',
    'mahaly_auth_session_v1',
  ];
  const mockPrefixes = [
    'mahaly:mock:',
    'mahaly_mock',
    'studio_mock_',
    'erp_mock_',
  ];

  const shouldKillMockKey = (key: string) => {
    if (KEEP.has(key) || AUTH_KEEP.has(key)) return false;
    if (killExact.includes(key)) return true;
    if (mockPrefixes.some((p) => key.startsWith(p))) return true;
    const lower = key.toLowerCase();
    return lower.includes('mock') || lower.includes('studio_seed');
  };

  let firstWipe = false;
  try {
    firstWipe = localStorage.getItem(FLAG) !== '1';
    if (firstWipe) {
      for (const k of killExact) localStorage.removeItem(k);
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (key && shouldKillMockKey(key)) localStorage.removeItem(key);
      }
      localStorage.setItem(FLAG, '1');
    }
  } catch {
    /* ignore private-mode / quota */
  }

  // Do NOT scrub sessionStorage / IndexedDB on every boot — that cleared live caches.
  if (firstWipe) {
    try {
      for (let i = sessionStorage.length - 1; i >= 0; i--) {
        const key = sessionStorage.key(i);
        if (!key) continue;
        const lower = key.toLowerCase();
        if (lower.startsWith('mahaly_api_session_cache_v1')) continue;
        if (lower.includes('mock') || lower.includes('studio_seed')) {
          sessionStorage.removeItem(key);
        }
      }
    } catch {
      /* ignore */
    }
    try {
      invalidateApiCache();
    } catch {
      /* ignore */
    }
  }
})();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageProvider>
      <AuthProvider>
        <AccountFrozenModalHost />
        <PremiumToastHost />
        <ConfirmDialogHost />
        <TooltipProvider>
          <App />
        </TooltipProvider>
      </AuthProvider>
    </LanguageProvider>
  </StrictMode>,
);
