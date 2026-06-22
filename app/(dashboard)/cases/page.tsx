'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { MonitoringLayout } from '@/components/monitoring/MonitoringLayout';
import { DetailDrawer } from '@/components/monitoring/DetailDrawer';
import { RecordDetailPanel } from '@/components/monitoring/RecordDetailPanel';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { getCases, getCaseEvents, updateCase, type Case, type CasesFilters, type CaseEvent } from '@/lib/api';
import { DataTableToolbar } from '@/components/enterprise/DataTableToolbar';
import { EnterpriseListShell } from '@/components/enterprise/EnterpriseListShell';
import { StatusChip } from '@/components/enterprise/StatusChip';
import { EmptyState } from '@/components/enterprise/EmptyState';
import { OpsDataTable, type OpsColumn } from '@/components/enterprise/OpsDataTable';
import { FolderOpen } from 'lucide-react';
import { OpsTableCell } from '@/components/enterprise/OpsTableCell';
import { UserIdentityCell } from '@/components/audit/UserIdentityCell';

export default function CasesPage() {
  const [items, setItems] = useState<Case[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const limit = 25;

  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');

  const filters: CasesFilters = useMemo(() => {
    return {
      q: q.trim() || undefined,
      status: (status.trim() as CasesFilters['status']) || undefined,
      priority: (priority.trim() as CasesFilters['priority']) || undefined,
    };
  }, [q, status, priority]);

  const [selected, setSelected] = useState<Case | null>(null);
  const [events, setEvents] = useState<CaseEvent[]>([]);
  const [eventsTotal, setEventsTotal] = useState(0);

  const statusTone = (value: string) => {
    if (value === 'resolved' || value === 'false_positive') return 'success' as const;
    if (value === 'investigating') return 'warning' as const;
    if (value === 'open') return 'danger' as const;
    return 'neutral' as const;
  };

  const caseColumns: OpsColumn<Case>[] = useMemo(
    () => [
      {
        id: 'id',
        header: 'Case',
        pin: 'left',
        width: 100,
        cell: (c) => (
          <OpsTableCell mono className="text-xs font-medium whitespace-nowrap">
            {c.id.slice(0, 8)}…
          </OpsTableCell>
        ),
        exportValue: (c) => c.id,
      },
      {
        id: 'subject',
        header: 'Subject',
        width: 200,
        cell: (c) =>
          c.entity_type === 'user' ? (
            <UserIdentityCell
              compact
              identity={{ userId: c.entity_id, customerId: c.entity_id }}
            />
          ) : (
            <OpsTableCell className="text-xs whitespace-nowrap">
              {c.entity_type}:{c.entity_id.slice(0, 8)}…
            </OpsTableCell>
          ),
        exportValue: (c) => c.entity_id,
      },
      {
        id: 'status',
        header: 'Status',
        width: 110,
        cell: (c) => <StatusChip label={c.status} tone={statusTone(c.status)} />,
        exportValue: (c) => c.status,
      },
      {
        id: 'priority',
        header: 'Priority',
        width: 100,
        cell: (c) => (
          <StatusChip label={c.priority} tone={c.priority === 'critical' || c.priority === 'high' ? 'danger' : 'warning'} />
        ),
        exportValue: (c) => c.priority,
      },
      {
        id: 'title',
        header: 'Title',
        width: 180,
        cell: (c) => (
          <OpsTableCell className="text-sm font-medium whitespace-nowrap" title={c.title}>
            {c.title}
          </OpsTableCell>
        ),
        exportValue: (c) => c.title,
      },
      {
        id: 'assignee',
        header: 'Assignee',
        width: 120,
        cell: (c) => (
          <OpsTableCell className="text-xs text-muted-foreground whitespace-nowrap">
            {c.assigned_to ? c.assigned_to.slice(0, 8) + '…' : 'Unassigned'}
          </OpsTableCell>
        ),
        exportValue: (c) => c.assigned_to || '',
      },
      {
        id: 'updated',
        header: 'Updated',
        pinRight: true,
        width: 150,
        cell: (c) => (
          <OpsTableCell mono className="text-[11px] text-muted-foreground whitespace-nowrap">
            {new Date(c.updated_at).toLocaleString()}
          </OpsTableCell>
        ),
        exportValue: (c) => c.updated_at,
      },
    ],
    []
  );

  const fetchList = useCallback(async (pageParam: number = page) => {
    const offset = (pageParam - 1) * limit;
    const res = await getCases(limit, offset, filters);
    if (res.data) {
      setItems(res.data.items || []);
      setTotal(res.data.total || 0);
    } else {
      setItems([]);
      setTotal(0);
    }
  }, [filters, limit, page]);

  const fetchEvents = useCallback(async (caseId: string) => {
    const res = await getCaseEvents(caseId, 50, 0);
    if (res.data) {
      setEvents(res.data.items || []);
      setEventsTotal(res.data.total || 0);
    } else {
      setEvents([]);
      setEventsTotal(0);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchList(page);
    }, 0);
    return () => clearTimeout(t);
  }, [fetchList, page]);

  useEffect(() => {
    if (!selected) return;
    const t = setTimeout(() => {
      void fetchEvents(selected.id);
    }, 0);
    return () => clearTimeout(t);
  }, [fetchEvents, selected]);

  return (
    <>
      <MonitoringLayout
        title="Cases"
        subtitle="Investigations with full timeline."
        summary={
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <div className="vs-stat-card px-3 py-2.5">
              <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Total cases</p>
              <p className="text-lg font-semibold tabular-nums">{total.toLocaleString()}</p>
            </div>
            <div className="vs-stat-card px-3 py-2.5">
              <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Open on page</p>
              <p className="text-lg font-semibold tabular-nums">{items.length}</p>
            </div>
            <div className="vs-stat-card px-3 py-2.5">
              <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Page</p>
              <p className="text-lg font-semibold tabular-nums">
                {page} / {Math.max(1, Math.ceil(total / limit))}
              </p>
            </div>
          </div>
        }
        filters={
          <>
            <Input
              id="caseSearch"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search title or description…"
              className="h-8 w-[200px]"
            />
            <Input
              id="caseStatus"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              placeholder="Status"
              className="h-8 w-[120px]"
            />
            <Input
              id="casePriority"
              value={priority}
              onChange={(e) => {
                setPriority(e.target.value);
                setPage(1);
              }}
              placeholder="Priority"
              className="h-8 w-[120px]"
            />
            <Button variant="outline" size="sm" onClick={() => fetchList(1)}>
              Refresh
            </Button>
          </>
        }
      >
        <EnterpriseListShell
          overview={[
            { label: 'Loaded cases', value: `${items.length}/${total}` },
            { label: 'Open', value: items.filter((item) => item.status === 'open').length },
            { label: 'Investigating', value: items.filter((item) => item.status === 'investigating').length },
            {
              label: 'High priority',
              value: items.filter((item) => item.priority === 'high' || item.priority === 'critical').length,
            },
          ]}
          toolbar={
            <DataTableToolbar
              searchPlaceholder="Search title / entity / status..."
              searchValue={q}
              onSearchChange={(value) => {
                setQ(value);
                setPage(1);
              }}
              resultSummary={`Page ${page} • ${items.length} records`}
            />
          }
          table={
            items.length === 0 ? (
              <EmptyState
                icon={FolderOpen}
                title="No cases found"
                description="Adjust filters or create a new case from an entity."
              />
            ) : (
              <OpsDataTable
                storageKey="cases-list-table"
                columns={caseColumns}
                data={items}
                getRowKey={(c) => c.id}
                onRowClick={setSelected}
                pageSize={limit}
                page={page}
                onPageChange={setPage}
                totalRows={total}
                exportFilename="cases"
                defaultDense
              />
            )
          }
          footer={null}
        />
      </MonitoringLayout>

      <DetailDrawer
        open={!!selected}
        onOpenChange={(open) => !open && setSelected(null)}
        title={selected?.title || 'Case'}
        description={selected ? `${selected.entity_type}:${selected.entity_id}` : undefined}
        widthClassName="sm:max-w-3xl"
      >
        {selected ? (
          <RecordDetailPanel
            badges={[
              { label: selected.priority, variant: selected.priority === 'critical' ? 'destructive' : 'outline' },
              { label: selected.status, variant: 'secondary' },
            ]}
            summary={selected.description || 'No case description.'}
            fields={[
              { label: 'Case ID', value: selected.id, mono: true, fullWidth: true },
              { label: 'Entity type', value: selected.entity_type },
              { label: 'Entity ID', value: selected.entity_id, mono: true },
              { label: 'Assigned to', value: selected.assigned_to || 'Unassigned' },
              { label: 'Created by', value: selected.created_by || '—' },
              { label: 'Created', value: new Date(selected.created_at).toLocaleString() },
              { label: 'Updated', value: new Date(selected.updated_at).toLocaleString() },
              selected.resolved_at
                ? { label: 'Resolved', value: new Date(selected.resolved_at).toLocaleString() }
                : { label: 'Resolved', value: 'Open' },
            ]}
            sections={[
              {
                title: 'Case timeline',
                children:
                  events.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No events yet.</p>
                  ) : (
                    <ul className="space-y-3">
                      {events.map((e) => (
                        <li key={e.id} className="border-l-2 border-border pl-3 text-sm">
                          <p className="text-xs text-muted-foreground">{new Date(e.created_at).toLocaleString()}</p>
                          <p className="font-mono text-xs">{e.event_type}</p>
                          {e.message ? <p>{e.message}</p> : null}
                        </li>
                      ))}
                    </ul>
                  ),
              },
            ]}
            footer={
              <p className="text-[10px] text-muted-foreground">
                Showing {events.length} of {eventsTotal} events
              </p>
            }
            actions={
              <>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={async () => {
                    const res = await updateCase(selected.id, { status: 'investigating' });
                    if (res.data) {
                      setSelected(res.data);
                      await fetchList(page);
                      await fetchEvents(selected.id);
                    }
                  }}
                >
                  Mark investigating
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={async () => {
                    const res = await updateCase(selected.id, { status: 'resolved' });
                    if (res.data) {
                      setSelected(res.data);
                      await fetchList(page);
                      await fetchEvents(selected.id);
                    }
                  }}
                >
                  Resolve
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    const res = await updateCase(selected.id, { status: 'false_positive' });
                    if (res.data) {
                      setSelected(res.data);
                      await fetchList(page);
                      await fetchEvents(selected.id);
                    }
                  }}
                >
                  False positive
                </Button>
              </>
            }
          />
        ) : null}
      </DetailDrawer>
    </>
  );
}

