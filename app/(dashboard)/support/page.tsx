"use client";

import { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { MonitoringLayout } from "@/components/monitoring/MonitoringLayout"
import { DetailDrawer } from "@/components/monitoring/DetailDrawer"
import { RecordDetailPanel } from "@/components/monitoring/RecordDetailPanel"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { DebouncedSearchInput } from "@/components/enterprise/DebouncedSearchInput"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { createCase, getCaseEvents, getCases, updateCase, type Case, type CasesFilters, type CaseEvent } from "@/lib/api"
import { EmptyState } from "@/components/enterprise/EmptyState"
import { OpsDataTable, type OpsColumn } from "@/components/enterprise/OpsDataTable"
import { OpsTableCell } from "@/components/enterprise/OpsTableCell"
import { StatusChip } from "@/components/enterprise/StatusChip"
import { ROUTES } from "@/lib/constants"
import { LifeBuoy } from "lucide-react"

export default function SupportPage() {
  const [items, setItems] = useState<Case[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const limit = 25

  const [q, setQ] = useState("")
  const [status, setStatus] = useState("")
  const [priority, setPriority] = useState("")
  const [entity, setEntity] = useState("")

  const filters: CasesFilters = useMemo(() => {
    return {
      q: q.trim() || undefined,
      status: (status.trim() as CasesFilters["status"]) || undefined,
      priority: (priority.trim() as CasesFilters["priority"]) || undefined,
      entity_id: entity.trim() || undefined,
    }
  }, [q, status, priority, entity])

  const [selected, setSelected] = useState<Case | null>(null)
  const [events, setEvents] = useState<CaseEvent[]>([])

  const fetchList = useCallback(async (pageParam: number = page) => {
    const offset = (pageParam - 1) * limit
    const res = await getCases(limit, offset, filters)
    if (res.data) {
      setItems(res.data.items || [])
      setTotal(res.data.total || 0)
    } else {
      setItems([])
      setTotal(0)
    }
  }, [filters, limit, page])

  const fetchEvents = useCallback(async (caseId: string) => {
    const res = await getCaseEvents(caseId, 50, 0)
    if (res.data) {
      setEvents(res.data.items || [])
    } else {
      setEvents([])
    }
  }, [])

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchList(page)
    }, 0)
    return () => clearTimeout(t)
  }, [fetchList, page])

  useEffect(() => {
    if (!selected) return
    const t = setTimeout(() => {
      void fetchEvents(selected.id)
    }, 0)
    return () => clearTimeout(t)
  }, [fetchEvents, selected])

  const quickCreateTicket = async () => {
    const title = q.trim()
    const entityId = entity.trim()
    if (!title || !entityId) {
      return
    }
    await createCase({
      title,
      priority: (priority.trim() as "low" | "medium" | "high" | "critical") || "medium",
      entity_type: "user",
      entity_id: entityId,
      note: "Created from Support page",
    })
    await fetchList(1)
    setPage(1)
  }

  const columns: OpsColumn<Case>[] = useMemo(
    () => [
      {
        id: 'priority',
        header: 'Priority',
        pin: 'left',
        width: 90,
        cell: (c) => <StatusChip label={c.priority} tone={c.priority === 'critical' ? 'danger' : c.priority === 'high' ? 'warning' : 'neutral'} />,
        exportValue: (c) => c.priority,
      },
      {
        id: 'status',
        header: 'Status',
        width: 110,
        cell: (c) => <Badge variant="secondary" className="text-[10px] capitalize whitespace-nowrap">{c.status}</Badge>,
        exportValue: (c) => c.status,
      },
      {
        id: 'title',
        header: 'Title',
        width: 220,
        cell: (c) => (
          <OpsTableCell className="text-sm font-medium whitespace-nowrap" title={c.title}>
            {c.title}
          </OpsTableCell>
        ),
        exportValue: (c) => c.title,
      },
      {
        id: 'entity',
        header: 'Entity',
        width: 180,
        cell: (c) => (
          <OpsTableCell mono className="text-[11px] whitespace-nowrap">
            {c.entity_type}:{c.entity_id.slice(0, 12)}…
          </OpsTableCell>
        ),
        exportValue: (c) => `${c.entity_type}:${c.entity_id}`,
      },
      {
        id: 'created',
        header: 'Created',
        width: 150,
        pinRight: true,
        cell: (c) => (
          <OpsTableCell mono className="text-[11px] text-muted-foreground whitespace-nowrap">
            {new Date(c.created_at).toLocaleString()}
          </OpsTableCell>
        ),
        exportValue: (c) => c.created_at,
      },
    ],
    []
  )

  return (
    <>
      <MonitoringLayout
        title="Support tickets"
        subtitle="Operational support queue backed by Case Management (assign, investigate, resolve)."
        filters={
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button size="sm" className="w-full" onClick={quickCreateTicket} disabled={!q.trim() || !entity.trim()}>
                  New ticket
                </Button>
                <Button variant="outline" size="sm" className="w-full" onClick={() => fetchList(1)}>
                  Refresh
                </Button>
                <Button variant="outline" size="sm" className="w-full" asChild>
                  <Link href={ROUTES.CASES}>Open cases workspace</Link>
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Filters</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="supportQ">Search</Label>
                  <DebouncedSearchInput id="supportQ" value={q} onDebouncedChange={(value) => { setQ(value); setPage(1) }} placeholder="title / description" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="supportStatus">Status</Label>
                  <Input id="supportStatus" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }} placeholder="open / investigating / resolved" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="supportPriority">Priority</Label>
                  <Input id="supportPriority" value={priority} onChange={(e) => { setPriority(e.target.value); setPage(1) }} placeholder="low / medium / high / critical" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="supportEntity">Entity ID</Label>
                  <Input id="supportEntity" value={entity} onChange={(e) => { setEntity(e.target.value); setPage(1) }} placeholder="user_id / tx_id / ip" />
                </div>
              </CardContent>
            </Card>
          </div>
        }
      >
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Queue</CardTitle>
            <div className="text-xs text-muted-foreground font-mono">
              {items.length} / {total}
            </div>
          </CardHeader>
          <CardContent className="p-4">
            {items.length === 0 ? (
              <EmptyState
                icon={LifeBuoy}
                title="No tickets found"
                description="Adjust filters or create a support case."
                action={
                  <Button variant="outline" size="sm" asChild>
                    <Link href={ROUTES.CASES}>Open cases workspace</Link>
                  </Button>
                }
              />
            ) : (
              <OpsDataTable
                storageKey="support-tickets-table"
                columns={columns}
                data={items}
                getRowKey={(c) => c.id}
                onRowClick={setSelected}
                pageSize={limit}
                page={page}
                onPageChange={setPage}
                totalRows={total}
                defaultDense
                exportFilename="support-tickets"
              />
            )}
          </CardContent>
        </Card>
      </MonitoringLayout>

      <DetailDrawer
        open={!!selected}
        onOpenChange={(open) => !open && setSelected(null)}
        title={selected?.title || "Ticket"}
        description={selected ? `${selected.entity_type}:${selected.entity_id}` : undefined}
        widthClassName="sm:max-w-3xl"
      >
        {selected ? (
          <RecordDetailPanel
            badges={[
              { label: selected.priority, variant: selected.priority === 'critical' ? 'destructive' : 'outline' },
              { label: selected.status, variant: 'secondary' },
            ]}
            summary={selected.description || 'No description provided.'}
            fields={[
              { label: 'Case ID', value: selected.id, mono: true, fullWidth: true },
              { label: 'Entity type', value: selected.entity_type },
              { label: 'Entity ID', value: selected.entity_id, mono: true },
              { label: 'Priority', value: selected.priority },
              { label: 'Status', value: selected.status },
              {
                label: 'Created',
                value: selected.created_at ? new Date(selected.created_at).toLocaleString() : '—',
              },
              {
                label: 'Updated',
                value: selected.updated_at ? new Date(selected.updated_at).toLocaleString() : '—',
              },
            ]}
            sections={[
              {
                title: 'Activity timeline',
                children:
                  events.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No events recorded yet.</p>
                  ) : (
                    <ul className="space-y-3">
                      {events.map((e) => (
                        <li
                          key={e.id}
                          className="border-l-2 border-border pl-3 text-sm"
                        >
                          <p className="text-xs text-muted-foreground">
                            {new Date(e.created_at).toLocaleString()}
                          </p>
                          <p className="font-mono text-xs text-muted-foreground">{e.event_type}</p>
                          <p className="text-foreground">{e.message}</p>
                        </li>
                      ))}
                    </ul>
                  ),
              },
            ]}
            actions={
              <>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={async () => {
                    const res = await updateCase(selected.id, { status: 'investigating', note: 'Support: investigating' });
                    if (res.data) {
                      setSelected(res.data);
                      await fetchList(page);
                    }
                  }}
                >
                  Mark investigating
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    const res = await updateCase(selected.id, { status: 'resolved', note: 'Support: resolved' });
                    if (res.data) {
                      setSelected(res.data);
                      await fetchList(page);
                    }
                  }}
                >
                  Resolve
                </Button>
              </>
            }
          />
        ) : null}
      </DetailDrawer>
    </>
  )
}
