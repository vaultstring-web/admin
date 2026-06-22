"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { Bell } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { getNotifications, markNotificationRead, type Notification } from "@/lib/api"
import { ROUTES } from "@/lib/constants"
import { formatDistanceToNow } from "date-fns"

const POLL_MS = 30_000

export function AdminNotificationBell() {
  const [items, setItems] = useState<Notification[]>([])
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getNotifications(15, 0, { unreadOnly: true })
      if (res.data?.notifications) {
        setItems(res.data.notifications)
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
    const id = setInterval(() => void load(), POLL_MS)
    return () => clearInterval(id)
  }, [load])

  const unread = items.filter((n) => n.status === "unread").length

  const handleOpen = async (id: string) => {
    await markNotificationRead(id)
    void load()
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative h-9 w-9 rounded-xl hover:bg-primary/5" aria-label="Admin notifications">
          <Bell className="h-4.5 w-4.5" />
          {unread > 0 && (
            <span className="absolute right-2 top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 rounded-xl p-2">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>Alerts</span>
          {loading && <span className="text-xs text-muted-foreground">Updating…</span>}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {items.length === 0 ? (
          <p className="px-2 py-4 text-xs text-muted-foreground">No unread admin alerts.</p>
        ) : (
          items.slice(0, 8).map((n) => (
            <DropdownMenuItem key={n.id} className="flex flex-col items-start gap-1 rounded-lg py-2" asChild>
              <Link href={ROUTES.NOTIFICATIONS} onClick={() => void handleOpen(n.id)}>
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-xs font-semibold line-clamp-1">{n.title}</span>
                  <Badge variant="outline" className="text-[9px] uppercase shrink-0">
                    {n.type}
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground line-clamp-2">{n.message}</p>
                <p className="text-[10px] text-muted-foreground/70">
                  {formatDistanceToNow(new Date(n.timestamp), { addSuffix: true })}
                </p>
              </Link>
            </DropdownMenuItem>
          ))
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href={ROUTES.NOTIFICATIONS} className="w-full text-center text-xs font-semibold">
            Open notification center
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
