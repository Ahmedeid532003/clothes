/**
 * System notification center — shared store for header alerts.
 * Sources: low-stock API + runtime events (sales / purchase / warehouse / payroll).
 */

export type SystemAlertKind =
  | 'stock'
  | 'purchase'
  | 'sales'
  | 'warehouse'
  | 'payroll'
  | 'system';

export type SystemAlert = {
  id: string;
  kind: SystemAlertKind;
  titleAr: string;
  titleEn: string;
  createdAt: number;
  unread: boolean;
  hrefTab?: string;
};

const STORAGE_KEY = 'mahaly_system_alerts_v1';
const EVENT_NAME = 'mahaly:system-alert';
const CHANGE_EVENT = 'mahaly:system-alerts-changed';

function readStore(): SystemAlert[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SystemAlert[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStore(items: SystemAlert[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, 80)));
  } catch {
    /* ignore quota */
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
}

export function listSystemAlerts(): SystemAlert[] {
  return readStore().sort((a, b) => b.createdAt - a.createdAt);
}

export function unreadSystemAlertCount(): number {
  return listSystemAlerts().filter((a) => a.unread).length;
}

export function pushSystemAlert(
  alert: Omit<SystemAlert, 'id' | 'createdAt' | 'unread'> & {
    id?: string;
    createdAt?: number;
    unread?: boolean;
  },
) {
  const items = readStore();
  const id = alert.id ?? `alert-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  if (items.some((x) => x.id === id)) return;
  items.unshift({
    id,
    kind: alert.kind,
    titleAr: alert.titleAr,
    titleEn: alert.titleEn,
    createdAt: alert.createdAt ?? Date.now(),
    unread: alert.unread ?? true,
    hrefTab: alert.hrefTab,
  });
  writeStore(items);
}

export function markSystemAlertRead(id: string) {
  const items = readStore().map((a) => (a.id === id ? { ...a, unread: false } : a));
  writeStore(items);
}

export function markAllSystemAlertsRead() {
  writeStore(readStore().map((a) => ({ ...a, unread: false })));
}

export function subscribeSystemAlerts(listener: () => void) {
  const onChange = () => listener();
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) listener();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener(EVENT_NAME, onChange as EventListener);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener(EVENT_NAME, onChange as EventListener);
    window.removeEventListener('storage', onStorage);
  };
}

/** Allow any module to fire: window.dispatchEvent(new CustomEvent('mahaly:system-alert', { detail })) */
export function installSystemAlertBridge() {
  const handler = (ev: Event) => {
    const detail = (ev as CustomEvent).detail as Partial<SystemAlert> | undefined;
    if (!detail?.titleAr && !detail?.titleEn) return;
    pushSystemAlert({
      kind: (detail.kind as SystemAlertKind) || 'system',
      titleAr: detail.titleAr || detail.titleEn || '',
      titleEn: detail.titleEn || detail.titleAr || '',
      hrefTab: detail.hrefTab,
      id: detail.id,
    });
  };
  window.addEventListener(EVENT_NAME, handler as EventListener);
  return () => window.removeEventListener(EVENT_NAME, handler as EventListener);
}

export function relativeTimeLabel(ts: number, isRtl: boolean): string {
  const diffMs = Math.max(0, Date.now() - ts);
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return isRtl ? 'الآن' : 'Just now';
  if (mins < 60) return isRtl ? `منذ ${mins} دقيقة` : `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return isRtl ? `منذ ${hours} ساعة` : `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return isRtl ? 'أمس' : 'Yesterday';
  return isRtl ? `منذ ${days} أيام` : `${days}d ago`;
}

/** Hydrate alerts from inventory low-stock dashboard (idempotent by product code). */
export async function hydrateStockAlertsFromApi() {
  try {
    const { fetchMgmtDashboard } = await import('@/lib/api/inventory');
    const dash = await fetchMgmtDashboard();
    const alerts = dash?.low_stock_alerts ?? [];
    for (const row of alerts.slice(0, 12)) {
      const code = row.product_code || row.product_name;
      pushSystemAlert({
        id: `stock-${code}`,
        kind: 'stock',
        titleAr: `تنبيه مخزون: كمية صنف «${row.product_name || code}» منخفضة (${row.remaining_qty})`,
        titleEn: `Stock alert: «${row.product_name || code}» is low (${row.remaining_qty})`,
        hrefTab: 'products',
        unread: true,
      });
    }
  } catch {
    /* offline / unauthorized — keep existing local alerts */
  }
}
