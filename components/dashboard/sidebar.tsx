"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  Users,
  Store,
  ArrowLeftRight,
  DollarSign,
  Building2,
  Landmark,
  Wallet,
  Box,
  ShieldCheck,
  BarChart3,
  HelpCircle,
  CircleDot,
  FileCheck,
  FolderKanban,
  Bell,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { NAV_GROUPS } from "@/lib/constants"
import { useAuth } from "@/contexts/AuthContext"
import { Logo } from "@/components/shared/Logo"
import { useTranslations } from "next-intl"

const iconMap = {
  LayoutDashboard,
  Users,
  Store,
  ArrowLeftRight,
  DollarSign,
  Building2,
  Landmark,
  Wallet,
  Box,
  ShieldCheck,
  BarChart3,
  HelpCircle,
  FileCheck,
  FolderKanban,
  Bell,
}

export function Sidebar() {
  const pathname = usePathname()
  const { can } = useAuth()
  const t = useTranslations("Sidebar")

  const visibleGroups = Object.values(NAV_GROUPS)
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => !item.permission || can(item.permission)),
    }))
    .filter((group) => group.items.length > 0)

  return (
    <aside className="fixed left-0 top-0 z-30 flex h-screen w-64 flex-col border-r border-border bg-card">
      <div className="flex h-20 items-center border-b border-border px-5">
        <Logo size="sidebar" href="/" priority />
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {visibleGroups.map((group) => (
          <div key={group.title} className="space-y-1.5">
            <h3 className="px-3 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              {t(group.titleKey)}
            </h3>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = iconMap[item.icon as keyof typeof iconMap] || CircleDot
                const isActive = pathname === item.href

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-2.5 rounded-md px-3 py-2 text-[13px] font-medium transition-colors",
                      isActive
                        ? "bg-primary/10 text-foreground"
                        : "text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{t(item.titleKey)}</span>
                  </Link>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-border px-4 py-3">
        <p className="text-[11px] text-muted-foreground">{t("footer")}</p>
      </div>
    </aside>
  )
}
