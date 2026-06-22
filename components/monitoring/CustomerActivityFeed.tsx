"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { describeAuditAction } from "@/lib/mappers/audit"
import { formatDistanceToNow } from "date-fns"
import Link from "next/link"
import { ROUTES } from "@/lib/constants"
import { useLiveActivity } from "@/hooks/useLiveActivity"
import { useMemo } from "react"

export function CustomerActivityFeed({ limit = 12 }: { limit?: number }) {
  const { rows, loading } = useLiveActivity(limit * 3)

  const items = useMemo(() => {
    return rows
      .filter((l) => {
        const a = l.action.toUpperCase()
        return a.startsWith("LOGIN") || a.startsWith("USER_") || a.includes("KYC") || a.includes("TRANSACTION")
      })
      .slice(0, limit)
  }, [rows, limit])

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">Customer activity</CardTitle>
        <Link href={ROUTES.AUDIT} className="text-xs text-primary hover:underline">
          Full audit trail
        </Link>
      </CardHeader>
      <CardContent className="space-y-2">
        {loading && <p className="text-sm text-muted-foreground">Loading activity…</p>}
        {!loading && items.length === 0 && (
          <p className="text-sm text-muted-foreground">No recent platform activity recorded.</p>
        )}
        {items.map((item) => (
          <div key={item.id} className="flex items-start justify-between gap-2 rounded-lg border p-2.5">
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate">
                {describeAuditAction(item.action, item.description, item.title)}
              </p>
              <p className="text-[11px] text-muted-foreground truncate">
                {item.entity_type || "event"}
                {item.entity_id ? ` · ${item.entity_id}` : ""}
                {item.ip_address ? ` · ${item.ip_address}` : ""}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-[10px] text-muted-foreground mt-1">
                {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
              </p>
            </div>
          </div>
        ))}
        {!loading && (
          <p className="text-[10px] text-muted-foreground">Live updates every 20s</p>
        )}
      </CardContent>
    </Card>
  )
}
