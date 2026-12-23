"use client"

import * as React from "react"

import {
  DropdownMenu,
  DropdownMenuContent,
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
import { Building2Icon, CheckIcon, ChevronDownIcon, ChevronsUpDownIcon, CircleIcon } from "lucide-react"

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
  const [open, setOpen] = React.useState(false)

  const allBranchesLabel = t('sidebar.allBranches')
  const filterLabel = isRtl ? 'تصفية حسب الفرع' : 'Filter by branch'

  const activeTeam = React.useMemo(() => {
    if (activeTeamId) {
      return teams.find((team) => team.id === activeTeamId) ?? teams[0]
    }
    if (showAllBranches) {
      return {
        id: undefined as string | undefined,
        name: allBranchesLabel,
        logo: <Building2Icon className="size-3.5" />,
        plan: teams[0]?.plan ?? '',
      }
    }
    return teams[0]
  }, [activeTeamId, teams, showAllBranches, allBranchesLabel])

  if (!activeTeam) {
    return null
  }

  const isAllSelected = showAllBranches && !activeTeamId

  if (variant === "header") {
    return (
      <DropdownMenu open={open} onOpenChange={setOpen}>
        <DropdownMenuTrigger
          render={
            <button
              type="button"
              className={cn("app-topbar-branch-trigger", open && "is-open")}
            />
          }
        >
          <Building2Icon className="size-3.5 shrink-0 opacity-70" />
          <span className="app-topbar-branch-label">{activeTeam.name}</span>
          <ChevronDownIcon
            className={cn("size-3.5 opacity-60 transition-transform", open && "rotate-180")}
          />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          className="header-branch-menu"
          align={isRtl ? "end" : "start"}
          side="bottom"
          sideOffset={8}
        >
          <div className="header-branch-menu-label">{filterLabel}</div>
          <div className="header-branch-menu-list" role="listbox" aria-label={filterLabel}>
            {showAllBranches ? (
              <button
                type="button"
                role="option"
                aria-selected={isAllSelected}
                className={cn("header-branch-option", isAllSelected && "is-active")}
                onClick={() => {
                  onAllBranches?.()
                  setOpen(false)
                }}
              >
                <span className="header-branch-option-name">{allBranchesLabel}</span>
                {isAllSelected ? (
                  <CheckIcon className="header-branch-option-check" strokeWidth={2.75} />
                ) : (
                  <CircleIcon className="header-branch-option-radio" strokeWidth={2} />
                )}
              </button>
            ) : null}

            {teams.map((team) => {
              const selected = Boolean(team.id && team.id === activeTeamId)
              return (
                <button
                  type="button"
                  key={team.id ?? team.name}
                  role="option"
                  aria-selected={selected}
                  className={cn("header-branch-option", selected && "is-active")}
                  onClick={() => {
                    if (team.id) onTeamChange?.(team.id)
                    setOpen(false)
                  }}
                >
                  <span className="header-branch-option-name">{team.name}</span>
                  {selected ? (
                    <CheckIcon className="header-branch-option-check" strokeWidth={2.75} />
                  ) : (
                    <CircleIcon className="header-branch-option-radio" strokeWidth={2} />
                  )}
                </button>
              )
            })}
          </div>
        </DropdownMenuContent>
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
          <DropdownMenuContent
            className="sidebar-control-menu sidebar-branches-menu min-w-56 rounded-lg"
            align="start"
            side={isMobile ? "bottom" : isRtl ? "left" : "right"}
            sideOffset={4}
          >
            {teams.map((team) => (
              <button
                key={team.id ?? team.name}
                type="button"
                className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-sm hover:bg-muted"
                onClick={() => team.id && onTeamChange?.(team.id)}
              >
                <div className="flex size-6 items-center justify-center rounded-md border">
                  {team.logo}
                </div>
                {team.name}
              </button>
            ))}
            {showAllBranches ? (
              <button
                type="button"
                className="mt-1 flex w-full items-center gap-2 rounded-md px-2 py-2 text-sm text-muted-foreground hover:bg-muted"
                onClick={() => onAllBranches?.()}
              >
                {allBranchesLabel}
              </button>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
