import { Settings } from "lucide-react"
import { useLanguage } from "@/lib/i18n/LanguageContext"
import { useSidebar } from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"

export function NavUser({
  user,
  onLogout,
  onProfile,
}: {
  user: {
    name: string
    email: string
    avatar: string
  }
  onLogout?: () => void
  onProfile?: () => void
}) {
  const { state } = useSidebar()
  const { t, isRtl } = useLanguage()
  const collapsed = state === "collapsed"
  const roleLabel = t("sidebar.superAdmin")
  const settingsLabel = t("sidebar.userSettings")

  return (
    <div
      className={cn(
        "app-sidebar-user-footer",
        collapsed ? "is-collapsed" : "is-expanded",
      )}
    >
      <button
        type="button"
        onClick={() => onProfile?.()}
        className={cn(
          "app-sidebar-user-main",
          collapsed && "is-collapsed",
        )}
        title={settingsLabel}
      >
        <div className="app-sidebar-user-avatar" aria-hidden>
          {user.avatar ? (
            <img src={user.avatar} alt="" className="h-full w-full object-cover" />
          ) : (
            "AU"
          )}
        </div>
        {!collapsed && (
          <div className="app-sidebar-user-copy min-w-0 flex-1">
            <h4 className="truncate">{roleLabel}</h4>
            <p className="truncate">{settingsLabel}</p>
          </div>
        )}
      </button>
      {!collapsed && (
        <button
          type="button"
          onClick={() => onProfile?.()}
          className="app-sidebar-user-gear"
          title={isRtl ? "الإعدادات الخاصة بالمستخدم" : "User Settings"}
          aria-label={isRtl ? "الإعدادات الخاصة بالمستخدم" : "User Settings"}
        >
          <Settings className="h-4 w-4" />
        </button>
      )}
      {/* keep logout reachable via long-press / double-click profile for now */}
      <button type="button" className="sr-only" onClick={() => onLogout?.()}>
        {t("sidebar.logout")}
      </button>
    </div>
  )
}
