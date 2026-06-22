'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { MonitoringLayout } from '@/components/monitoring/MonitoringLayout';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { OpsDataTable, type OpsColumn } from '@/components/enterprise/OpsDataTable';
import { OpsTableCell } from '@/components/enterprise/OpsTableCell';
import { StatusChip } from '@/components/enterprise/StatusChip';
import { EmptyState } from '@/components/enterprise/EmptyState';
import { DataTableToolbar } from '@/components/enterprise/DataTableToolbar';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { UserIdentityCell } from '@/components/audit/UserIdentityCell';
import {
  approveRequest,
  getApprovalRequests,
  rejectApprovalRequest,
  type ApprovalRequest,
} from '@/lib/api';
import { ROUTES } from '@/lib/constants';
import { toast } from 'sonner';
import { UserCheck } from 'lucide-react';

export default function ApprovalsPage() {
  const [items, setItems] = useState<ApprovalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'created' | 'type'>('created');
  const [note, setNote] = useState('');
  const [selected, setSelected] = useState<ApprovalRequest | null>(null);
  const [acting, setActing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getApprovalRequests('pending', 100, 0);
      setItems(res.data?.approvals || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = items;
    if (q) {
      list = list.filter(
        (r) =>
          r.entity_type.toLowerCase().includes(q) ||
          r.entity_id.toLowerCase().includes(q) ||
          (r.maker_email || '').toLowerCase().includes(q) ||
          (r.checker_email || '').toLowerCase().includes(q)
      );
    }
    return [...list].sort((a, b) => {
      if (sortBy === 'type') return a.entity_type.localeCompare(b.entity_type);
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [items, search, sortBy]);

  const columns: OpsColumn<ApprovalRequest>[] = useMemo(
    () => [
      {
        id: 'type',
        header: 'Approval type',
        pin: 'left',
        width: 140,
        sortable: true,
        sortValue: (r) => r.entity_type,
        cell: (r) => (
          <OpsTableCell className="text-sm font-medium capitalize whitespace-nowrap">
            {r.entity_type.replace(/_/g, ' ')}
          </OpsTableCell>
        ),
        exportValue: (r) => r.entity_type,
      },
      {
        id: 'entity',
        header: 'Entity',
        width: 120,
        cell: (r) => (
          <Link
            href={
              r.entity_type.includes('user')
                ? ROUTES.USER_DETAIL(r.entity_id)
                : r.entity_type.includes('transaction')
                ? `${ROUTES.TRANSACTIONS}?id=${r.entity_id}`
                : ROUTES.WALLETS
            }
            className="font-mono text-xs text-primary hover:underline whitespace-nowrap"
            onClick={(e) => e.stopPropagation()}
          >
            {r.entity_id.slice(0, 8)}…
          </Link>
        ),
        exportValue: (r) => r.entity_id,
      },
      {
        id: 'maker',
        header: 'Maker',
        width: 200,
        cell: (r) => (
          <UserIdentityCell
            compact
            linkToUser={false}
            identity={{
              userId: r.maker_id,
              email: r.maker_email,
              fullName: r.maker_email?.split('@')[0],
            }}
          />
        ),
        exportValue: (r) => r.maker_email || r.maker_id,
      },
      {
        id: 'checker',
        header: 'Checker',
        width: 140,
        cell: (r) => (
          <OpsTableCell className="text-xs text-muted-foreground whitespace-nowrap">
            {r.checker_email || '—'}
          </OpsTableCell>
        ),
        exportValue: (r) => r.checker_email || '',
      },
      {
        id: 'status',
        header: 'Status',
        width: 100,
        cell: (r) => <StatusChip label={r.status} tone="warning" />,
        exportValue: (r) => r.status,
      },
      {
        id: 'created',
        header: 'Created',
        pinRight: true,
        width: 150,
        sortable: true,
        sortValue: (r) => r.created_at,
        cell: (r) => (
          <OpsTableCell mono className="text-[11px] text-muted-foreground whitespace-nowrap">
            {new Date(r.created_at).toLocaleString()}
          </OpsTableCell>
        ),
        exportValue: (r) => r.created_at,
      },
    ],
    []
  );

  async function handleApprove() {
    if (!selected) return;
    setActing(true);
    try {
      const res = await approveRequest(selected.id, note);
      if (res.error) throw new Error(res.error);
      toast.success('Approved and executed');
      setSelected(null);
      setNote('');
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Approval failed');
    } finally {
      setActing(false);
    }
  }

  async function handleReject() {
    if (!selected) return;
    setActing(true);
    try {
      const res = await rejectApprovalRequest(selected.id, note);
      if (res.error) throw new Error(res.error);
      toast.success('Request rejected');
      setSelected(null);
      setNote('');
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Reject failed');
    } finally {
      setActing(false);
    }
  }

  return (
    <MonitoringLayout title="Dual approvals" subtitle="Maker-checker queue for high-risk operations">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {!loading && (
            <DataTableToolbar
              searchPlaceholder="Search type, entity, maker…"
              searchValue={search}
              onSearchChange={setSearch}
              filters={
                <Select value={sortBy} onValueChange={(v) => setSortBy(v as 'created' | 'type')}>
                  <SelectTrigger className="h-9 w-[160px]">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="created">Newest first</SelectItem>
                    <SelectItem value="type">Approval type</SelectItem>
                  </SelectContent>
                </Select>
              }
              resultSummary={`${filteredItems.length} of ${items.length} pending`}
            />
          )}
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading pending approvals…</p>
          ) : filteredItems.length === 0 ? (
            <EmptyState
              icon={UserCheck}
              title={items.length === 0 ? 'No pending approvals' : 'No matches'}
              description={
                items.length === 0
                  ? 'Sensitive operations requiring a second admin will appear here.'
                  : 'Try a different search term or clear filters.'
              }
            />
          ) : (
            <OpsDataTable
              storageKey="approvals-queue-table"
              columns={columns}
              data={filteredItems}
              getRowKey={(r) => r.id}
              onRowClick={setSelected}
              defaultDense
              exportFilename="pending-approvals"
            />
          )}
        </div>
        <div className="rounded-xl border p-6 space-y-4 bg-card">
          <h3 className="text-sm font-bold uppercase tracking-wider">Checker action</h3>
          {!selected ? (
            <p className="text-sm text-muted-foreground">Select a pending request. Checker must differ from maker.</p>
          ) : (
            <>
              <dl className="text-sm space-y-2">
                <div>
                  <dt className="text-muted-foreground">Operation</dt>
                  <dd className="font-medium capitalize">{selected.entity_type.replace(/_/g, ' ')}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Maker</dt>
                  <dd>{selected.maker_email || selected.maker_id}</dd>
                </div>
                {selected.reason && (
                  <div>
                    <dt className="text-muted-foreground">Reason</dt>
                    <dd>{selected.reason}</dd>
                  </div>
                )}
              </dl>
              <Textarea
                placeholder="Checker note (optional)"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
              />
              <div className="flex gap-2">
                <Button onClick={handleApprove} disabled={acting} className="flex-1">
                  Approve & execute
                </Button>
                <Button variant="outline" onClick={handleReject} disabled={acting} className="flex-1">
                  Reject
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </MonitoringLayout>
  );
}
