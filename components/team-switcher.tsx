"use client"

import * as React from "react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { useLanguage } from "@/lib/i18n/LanguageContext"
import { cn } from "@/lib/utils"
import { Building2Icon, ChevronDownIcon, ChevronsUpDownIcon, LayoutGridIcon } from "lucide-react"

export function TeamSwitcher({
  teams,
  activeTeamId,
  onTeamChange,
  showAllBranches,
  onAllBranches,
  variant = "sidebar",
}: {
  teams: {
    id?: string
    name: string
    logo: React.ReactNode
    plan: string
    imageUrl?: string | null
  }[]
  activeTeamId?: string | null
  onTeamChange?: (id: string) => void
  showAllBranches?: boolean
  onAllBranches?: () => void
  variant?: "sidebar" | "header"
}) {
  const { isMobile } = useSidebar()
  const { t, isRtl } = useLanguage()

  const activeTeam = React.useMemo(() => {
    if (activeTeamId) {
      return teams.find((team) => team.id === activeTeamId) ?? teams[0]
    }
    if (showAllBranches) {
      return {
        id: undefined,
        name: t('sidebar.allBranches'),
        logo: <LayoutGridIcon className="size-4" />,
        plan: teams[0]?.plan ?? '',
      }
    }
    return teams[0]
  }, [activeTeamId, teams, showAllBranches, t])

  if (!activeTeam) {
    return null
  }

  const menu = (
    <DropdownMenuContent
      className="sidebar-control-menu sidebar-branches-menu min-w-56 rounded-lg"
      align="start"
      side={variant === "header" ? "bottom" : isMobile ? "bottom" : isRtl ? "left" : "right"}
      sideOffset={4}
    >
      <DropdownMenuGroup>
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          {t('sidebar.branches')}
        </DropdownMenuLabel>
        {teams.map((team, index) => (
          <DropdownMenuItem
            key={team.id ?? team.name}
            onClick={() => team.id && onTeamChange?.(team.id)}
            className="gap-2 p-2"
          >
            <div className="flex size-6 items-center justify-center rounded-md border">
              {team.logo}
            </div>
            {team.name}
            <DropdownMenuShortcut>⌘{index + 1}</DropdownMenuShortcut>
          </DropdownMenuItem>
        ))}
      </DropdownMenuGroup>
      {showAllBranches && (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem className="gap-2 p-2" onClick={() => onAllBranches?.()}>
              <div className="flex size-6 items-center justify-center rounded-md border bg-transparent">
                <LayoutGridIcon className="size-4" />
              </div>
              <div className="font-medium text-muted-foreground">
                {t('sidebar.allBranches')}
              </div>
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </>
      )}
    </DropdownMenuContent>
  )

  if (variant === "header") {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <button
              type="button"
              className={cn("app-topbar-branch-trigger")}
            />
          }
        >
          <Building2Icon className="size-3.5 shrink-0 opacity-70" />
          <span className="app-topbar-branch-label">{activeTeam.name}</span>
          <ChevronDownIcon className="size-3.5 opacity-60" />
        </DropdownMenuTrigger>
        {menu}
      </DropdownMenu>
    )
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                className="sidebar-branch-trigger data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground"
              />
            }
          >
            <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-orange-500 text-white">
              {activeTeam.logo}
            </div>
            <div className="grid flex-1 text-start text-sm leading-tight">
              <span className="truncate font-medium">{activeTeam.name}</span>
            </div>
            <ChevronsUpDownIcon className="ms-auto text-sidebar-foreground/55" />
          </DropdownMenuTrigger>
          {menu}
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
