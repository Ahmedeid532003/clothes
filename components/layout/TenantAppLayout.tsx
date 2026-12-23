import type { ReactNode } from 'react';
import { SubscriptionBanner } from '@/components/subscription/SubscriptionBanner';
import { useAuth } from '@/lib/auth/AuthContext';
import type { TenantSubscription } from '@/lib/api/auth';

type Props = {
  header?: ReactNode | null;
  subscription?: TenantSubscription | null | undefined;
  /** When true, parent already rendered sticky header + subscription banner. */
  chromeOutside?: boolean;
  children: ReactNode;
  pageKey?: string;
  moduleContext?: {
    key: string;
    title: string;
    description: string;
    activePageLabel: string;
    relatedPages: { tab: string; label: string }[];
  };
};

/**
 * هيكل موحّد لكل شاشات المنشأة: هيدر ثابت + تنبيه اشتراك ثابت + محتوى.
 */
export function TenantAppLayout({
  header,
  subscription,
  chromeOutside = false,
  children,
  pageKey,
  moduleContext,
}: Props) {
  const { tenant, branches, activeBranchId } = useAuth();
  const activeBranch = branches.find((branch) => branch.id === activeBranchId);
  const organizationName = tenant?.name ?? 'Kipu';
  const branchName = activeBranch
    ? activeBranch.name_ar || activeBranch.name_en || activeBranch.code
    : 'All Branches';

  const isStudioHome = pageKey === 'home';
  const isStudioDashboard = pageKey === 'dashboard';
  const isStudioParity = isStudioHome || isStudioDashboard;
  const showChrome = !chromeOutside && header != null;

  return (
    <div
      className="app-tenant-shell flex min-h-0 min-w-0 flex-1 flex-col"
      data-module={moduleContext?.key ?? 'dashboard'}
      data-studio-home={isStudioHome ? 'true' : undefined}
      data-studio-dashboard={isStudioDashboard ? 'true' : undefined}
    >
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>
      {showChrome ? (
        <div className="app-sticky-shell sticky top-0 z-[70] shrink-0">
          {header}
          <SubscriptionBanner subscription={subscription} sticky />
        </div>
      ) : null}
      <main
        id="main-content"
        tabIndex={-1}
        aria-label={moduleContext?.activePageLabel}
        className={
          isStudioParity
            ? isStudioHome
              ? 'app-content-scroll studio-home-scroll min-h-0 flex-1 overflow-y-auto'
              : 'app-content-scroll studio-dashboard-scroll min-h-0 flex-1 overflow-y-auto'
            : 'app-content-scroll min-h-0 flex-1 overflow-visible'
        }
      >
        <div
          className={
            isStudioHome
              ? 'studio-home-container p-6 space-y-6 max-w-full w-full mx-auto'
              : isStudioDashboard
                ? 'studio-dashboard-container p-6 space-y-5 max-w-full w-full mx-auto'
                : 'app-content-container'
          }
        >
          <section
            key={pageKey ?? moduleContext?.activePageLabel}
            className={
              isStudioHome
                ? 'studio-home-surface app-page-transition'
                : isStudioDashboard
                  ? 'studio-dashboard-surface app-page-transition'
                  : 'app-content-card app-page-transition'
            }
            data-page={pageKey}
            data-module={moduleContext?.key}
            aria-label={moduleContext?.activePageLabel}
          >
            {children}
          </section>
        </div>
      </main>
      <footer className="dashboard-shell-footer">
        <div>
          <span>{organizationName}</span>
          <strong>{branchName}</strong>
        </div>
        <p>Kipu · Retail ERP · Business OS</p>
      </footer>
    </div>
  );
}
