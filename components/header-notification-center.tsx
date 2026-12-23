'use client';

import { useEffect, useMemo, useState } from 'react';
import { Bell, Clock3 } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { cn } from '@/lib/utils';
import {
  hydrateStockAlertsFromApi,
  installSystemAlertBridge,
  listSystemAlerts,
  markAllSystemAlertsRead,
  markSystemAlertRead,
  relativeTimeLabel,
  subscribeSystemAlerts,
  type SystemAlert,
  unreadSystemAlertCount,
} from '@/lib/notifications/system-alerts';

type Props = {
  onNavigate?: (tab: string) => void;
  className?: string;
};

export function HeaderNotificationCenter({ onNavigate, className }: Props) {
  const { isRtl } = useLanguage();
  const [items, setItems] = useState<SystemAlert[]>([]);
  const [unread, setUnread] = useState(0);

  const refresh = () => {
    setItems(listSystemAlerts());
    setUnread(unreadSystemAlertCount());
  };

  useEffect(() => {
    refresh();
    const unsubStore = subscribeSystemAlerts(refresh);
    const unsubBridge = installSystemAlertBridge();
    void hydrateStockAlertsFromApi().finally(refresh);
    return () => {
      unsubStore();
      unsubBridge();
    };
  }, []);

  const emptyLabel = isRtl ? 'لا يوجد تنبيهات' : 'No notifications';
  const title = isRtl ? 'مركز الإشعارات' : 'Notification center';
  const unreadLabel = isRtl
    ? `${unread} إشعارات غير مقروءة`
    : `${unread} unread notification${unread === 1 ? '' : 's'}`;
  const markAllLabel = isRtl ? 'تحديد الكل كمقروء' : 'Mark all as read';
  const viewAllLabel = isRtl ? 'عرض جميع الإشعارات' : 'View all notifications';

  const hasItems = items.length > 0;

  const sorted = useMemo(() => items, [items]);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            className={cn('app-icon-button app-notification-trigger', className)}
            title={isRtl ? 'التنبيهات' : 'Notifications'}
            aria-label={isRtl ? 'التنبيهات' : 'Notifications'}
          />
        }
      >
        <Bell className="h-3.5 w-3.5" />
        {unread > 0 ? <span className="app-notification-badge" aria-hidden /> : null}
      </DropdownMenuTrigger>

      <DropdownMenuContent
        className="header-notif-panel"
        align={isRtl ? 'start' : 'end'}
        sideOffset={10}
      >
        <div className="header-notif-head">
          <div className="header-notif-head-main">
            <div className="header-notif-icon-wrap" aria-hidden>
              <Bell className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <strong className="header-notif-title">{title}</strong>
              <p className="header-notif-subtitle">
                {hasItems ? (unread > 0 ? unreadLabel : isRtl ? 'لا إشعارات جديدة' : 'No new notifications') : emptyLabel}
              </p>
            </div>
          </div>
          {unread > 0 ? (
            <button type="button" className="header-notif-mark-all" onClick={() => markAllSystemAlertsRead()}>
              {markAllLabel}
            </button>
          ) : null}
        </div>

        {!hasItems ? (
          <div className="header-notif-empty">
            <Bell className="h-8 w-8 opacity-30" />
            <p>{emptyLabel}</p>
          </div>
        ) : (
          <ul className="header-notif-list">
            {sorted.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className={cn('header-notif-item', item.unread && 'is-unread')}
                  onClick={() => {
                    markSystemAlertRead(item.id);
                    if (item.hrefTab) onNavigate?.(item.hrefTab);
                  }}
                >
                  <span className={cn('header-notif-dot', item.unread ? 'is-unread' : 'is-read')} aria-hidden />
                  <span className="header-notif-item-body">
                    <strong>{isRtl ? item.titleAr : item.titleEn}</strong>
                    <span className="header-notif-time">
                      <Clock3 className="h-3 w-3" aria-hidden />
                      {relativeTimeLabel(item.createdAt, isRtl)}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {hasItems ? (
          <div className="header-notif-foot">
            <button
              type="button"
              className="header-notif-view-all"
              onClick={() => onNavigate?.('dashboard')}
            >
              {viewAllLabel}
            </button>
          </div>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
