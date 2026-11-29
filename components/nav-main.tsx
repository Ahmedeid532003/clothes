import { useState } from "react"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { ChevronDownIcon } from "lucide-react"
import { cn } from "@/lib/utils"

export function NavMain({
  items,
  label = "HR",
  hideLabel = false,
  openSection,
  onOpenChange,
  onItemClick,
}: {
  items: {
    id: string
    title: string
    icon?: React.ReactNode
    isActive?: boolean
    items?: {
      id: string
      title: string
      tab: string
      icon?: React.ReactNode
      isActive?: boolean
      sectionHeader?: boolean
    }[]
  }[]
  label?: string
  /** إخفاء عنوان المجموعة (مثلاً قسم واحد قابل للطي فقط) */
  hideLabel?: boolean
  openSection?: string | null
  onOpenChange?: (section: string | null) => void
  onItemClick?: (tab: string) => void
}) {
  const { state } = useSidebar()
  const [flyoutTop, setFlyoutTop] = useState<Record<string, number>>({})

  const updateFlyoutTop = (id: string, element: HTMLElement) => {
    const rect = element.getBoundingClientRect()
    const maxTop = Math.max(72, window.innerHeight - 420)
    setFlyoutTop((value) => ({
      ...value,
      [id]: Math.min(Math.max(rect.top - 8, 72), maxTop),
    }))
  }

  return (
    <SidebarGroup>
      {!hideLabel && label ? <SidebarGroupLabel>{label}</SidebarGroupLabel> : null}
      <SidebarMenu>
        {items.map((item) => (
          <Collapsible
            key={item.id}
            open={openSection === item.id}
            onOpenChange={(open) => {
              if (onOpenChange) {
                onOpenChange(open ? item.id : null)
              }
            }}
            className="group/collapsible"
            render={<SidebarMenuItem />}
          >
            <CollapsibleTrigger
              render={
                <SidebarMenuButton
                  isActive={item.isActive}
                  tooltip={state === 'collapsed' ? item.title : undefined}
                />
              }
              onMouseEnter={(event) => updateFlyoutTop(item.id, event.currentTarget)}
              onFocus={(event) => updateFlyoutTop(item.id, event.currentTarget)}
              onClick={(event) => {
                updateFlyoutTop(item.id, event.currentTarget)
                // Studio: opening a parent activates its first real submenu item
                const first = item.items?.find((sub) => !sub.sectionHeader)
                if (first?.tab) onItemClick?.(first.tab)
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                {item.icon}
                <span className="app-sidebar-item-label">{item.title}</span>
              </div>
              <ChevronDownIcon
                strokeWidth={2.75}
                className={cn(
                  "app-sidebar-chevron ms-auto shrink-0 transition-transform duration-200",
                  openSection === item.id ? "rotate-180" : "rotate-0",
                )}
              />
            </CollapsibleTrigger>
            {state === 'collapsed' && (
              <div
                className={cn('sidebar-collapsed-flyout', openSection === item.id && 'is-open')}
                style={{ '--flyout-top': `${flyoutTop[item.id] ?? 96}px` } as React.CSSProperties}
              >
                <div className="sidebar-collapsed-flyout-title">
                  {item.icon}
                  <span>{item.title}</span>
                  <ChevronDownIcon className="sidebar-collapsed-flyout-arrow" strokeWidth={2.75} />
                </div>
                <div className="sidebar-collapsed-flyout-list">
                  {item.items?.map((subItem) =>
                    subItem.sectionHeader ? (
                      <div
                        key={subItem.id}
                        className="app-sidebar-section-header"
                      >
                        {subItem.title}
                      </div>
                    ) : (
                      <a
                        key={subItem.id}
                        href={`#${subItem.tab}`}
                        aria-current={subItem.isActive ? 'page' : undefined}
                        data-active={subItem.isActive ? 'true' : undefined}
                        onClick={(event) => {
                          event.preventDefault()
                          onItemClick?.(subItem.tab)
                          onOpenChange?.(null)
                        }}
                      >
                        <span className={cn('app-sidebar-sub-dot', subItem.isActive && 'is-active')} />
                        <span>{subItem.title}</span>
                      </a>
                    ),
                  )}
                </div>
              </div>
            )}
            <CollapsibleContent>
              <SidebarMenuSub className="app-sidebar-submenu">
                {item.items?.map((subItem) =>
                  subItem.sectionHeader ? (
                    <SidebarMenuSubItem key={subItem.id}>
                      <div className="app-sidebar-section-header">
                        {subItem.title}
                      </div>
                    </SidebarMenuSubItem>
                  ) : (
                    <SidebarMenuSubItem key={subItem.id}>
                      <SidebarMenuSubButton
                        render={
                          <a
                            href={`#${subItem.tab}`}
                            aria-current={subItem.isActive ? 'page' : undefined}
                            onClick={(e) => {
                              e.preventDefault()
                              onItemClick?.(subItem.tab)
                            }}
                          />
                        }
                        isActive={subItem.isActive}
                        className="app-sidebar-sub-button"
                      >
                        <span className={cn('app-sidebar-sub-dot', subItem.isActive && 'is-active')} />
                        <span>{subItem.title}</span>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                  ),
                )}
              </SidebarMenuSub>
            </CollapsibleContent>
          </Collapsible>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  )
}
