/**
 * Shared parent↔iframe JWT sync for Studio canvases.
 * Without this, canvas boots before login tokens settle and lists look empty / saves fail silently.
 */

export type CanvasAuthPayload = {
  type: 'mahaly-auth-sync';
  access: string | null;
  refresh: string | null;
  tenant: string | null;
  branchId: string | null;
  lang?: 'en' | 'ar';
};

export function readParentAuth(lang?: 'en' | 'ar'): CanvasAuthPayload {
  return {
    type: 'mahaly-auth-sync',
    access: localStorage.getItem('access_token'),
    refresh: localStorage.getItem('refresh_token'),
    tenant: localStorage.getItem('tenant_slug'),
    branchId: localStorage.getItem('active_branch_id'),
    lang,
  };
}

export function postAuthToIframe(win: Window | null | undefined, lang?: 'en' | 'ar') {
  if (!win) return;
  try {
    win.postMessage(readParentAuth(lang), window.location.origin);
  } catch {
    /* ignore */
  }
}

export function applyAuthPayload(data: {
  access?: string | null;
  refresh?: string | null;
  tenant?: string | null;
  branchId?: string | null;
}) {
  try {
    if (data.access) localStorage.setItem('access_token', data.access);
    if (data.refresh) localStorage.setItem('refresh_token', data.refresh);
    if (data.tenant) localStorage.setItem('tenant_slug', data.tenant);
    if (data.branchId) localStorage.setItem('active_branch_id', data.branchId);
  } catch {
    /* ignore */
  }
}

export function hasAccessToken(): boolean {
  try {
    return Boolean(localStorage.getItem('access_token'));
  } catch {
    return false;
  }
}
