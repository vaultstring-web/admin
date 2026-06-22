'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Monitor, Smartphone, Globe } from 'lucide-react';
import {
  applyColumnVisibility,
  deleteSavedView,
  listSavedViews,
  saveView,
  type SavedView,
} from '@/lib/savedViews';
import { getAuditLogs } from '@/lib/api';
import { interpretActivitySentence, activityCategory, isSystemNoise, type ActivityRecord } from '@/lib/activityInterpreter';
import { DataTableToolbar } from '@/components/enterprise/DataTableToolbar';
import { OpsDataTable, type OpsColumn } from '@/components/enterprise/OpsDataTable';
import { OpsTableCell } from '@/components/enterprise/OpsTableCell';
import { DetailDrawer } from '@/components/monitoring/DetailDrawer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { StateDiffView } from '@/components/audit/StateDiffView';
import { ForensicDetailPanel } from '@/components/audit/ForensicDetailPanel';
import { UserIdentityCell, identityFromActivityRow } from '@/components/audit/UserIdentityCell';
import type { TimelineEventView } from '@/components/customers/types';
import { StatusChip } from '@/components/enterprise/StatusChip';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';

export type UserActivityItem = ActivityRecord & {
  id: string;
  action: string;
  user_id?: string;
  user_email?: string;
  user_role?: string;
  entity_type?: string;
  entity_id?: string;
  ip_address?: string;
  user_agent?: string;
  session_id?: string;
  status_code?: number;
  request_id?: string;
  trace_hash?: string;
  trace_prev_hash?: string;
  created_at: string;
  old_values?: Record<string, unknown>;
  new_values?: Record<string, unknown>;
};

const DEFAULT_PRESETS: Array<{ name: string; filters: Record<string, string> }> = [
  { name: 'Security events', filters: { category: 'security', actor: 'all', timeWindow: '7d' } },
  { name: 'User changes', filters: { category: 'user', actor: 'all', timeWindow: '30d' } },
  { name: 'Transactions & wallets', filters: { category: 'transaction', actor: 'all', timeWindow: '7d' } },
];

const PAGE_SIZE = 50;

type UserActivityTableProps = {
  storageKey: string;
  title?: string;
  /** Pin server fetch to one customer (user workspace) */
  userId?: string;
  /** Controlled rows — skip fetch when provided */
  logs?: UserActivityItem[];
  loading?: boolean;
  savedViewRoute?: string;
  showSavedViews?: boolean;
  showIntegrityBanner?: boolean;
  compact?: boolean;
};

function statusTone(code?: number): 'success' | 'warning' | 'danger' | 'neutral' {
  if (code === undefined || code === null) return 'neutral';
  if (code >= 200 && code < 300) return 'success';
  if (code >= 400) return 'danger';
  return 'warning';
}

function deviceIcon(userAgent?: string) {
  const ua = (userAgent || '').toLowerCase();
  if (ua.includes('mobile') || ua.includes('android') || ua.includes('iphone')) {
    return Smartphone;
  }
  if (ua.includes('mozilla') || ua.includes('chrome')) {
    return Globe;
  }
  return Monitor;
}

export function UserActivityTable({
  storageKey,
  title = 'Activity monitor',
  userId,
  logs: controlledLogs,
  loading: controlledLoading,
  savedViewRoute,
  showSavedViews = true,
  compact = false,
}: UserActivityTableProps) {
  const pathname = usePathname();
  const viewRoute = savedViewRoute ?? pathname;
  const isControlled = controlledLogs !== undefined;

  const [logs, setLogs] = useState<UserActivityItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [selectedLog, setSelectedLog] = useState<UserActivityItem | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [savedViews, setSavedViews] = useState<SavedView[]>([]);
  const [filters, setFilters] = useState({
    category: 'all',
    actor: 'all',
    timeWindow: 'all',
  });
  const [showSystemLogs, setShowSystemLogs] = useState(false);

  const fetchLogs = useCallback(async () => {
    if (isControlled) return;
    setLoading(true);
    try {
      const offset = (page - 1) * PAGE_SIZE;
      const now = Date.now();
      let startDate: string | undefined;
      if (filters.timeWindow === '24h') {
        startDate = new Date(now - 86400000).toISOString();
      } else if (filters.timeWindow === '7d') {
        startDate = new Date(now - 7 * 86400000).toISOString();
      } else if (filters.timeWindow === '30d') {
        startDate = new Date(now - 30 * 86400000).toISOString();
      }

      const res = await getAuditLogs(PAGE_SIZE, offset, {
        user_id: userId,
        startDate,
        search: search.trim() || undefined,
        excludeNoise: !showSystemLogs,
      });

      let rows = (res.data?.logs || []) as UserActivityItem[];
      if (!showSystemLogs) {
        rows = rows.filter((r) => !isSystemNoise(r));
      }
      if (filters.category !== 'all') {
        rows = rows.filter((r) => activityCategory(r.action) === filters.category);
      }

      setLogs(rows);
      setTotal(res.data?.total ?? rows.length);
    } finally {
      setLoading(false);
    }
  }, [isControlled, page, userId, filters, search, showSystemLogs]);

  useEffect(() => {
    setSavedViews(listSavedViews(viewRoute));
  }, [viewRoute]);

  useEffect(() => {
    if (!isControlled) void fetchLogs();
  }, [fetchLogs, isControlled]);

  useEffect(() => {
    setPage(1);
  }, [search, filters, userId, showSystemLogs]);

  const displayLogs = isControlled ? controlledLogs! : logs;
  const displayLoading = isControlled ? Boolean(controlledLoading) : loading;
  const rowCount = isControlled ? displayLogs.length : total;

  const applyView = (view: SavedView | { filters: Record<string, string> }) => {
    setFilters({
      category: view.filters.category || 'all',
      actor: view.filters.actor || 'all',
      timeWindow: view.filters.timeWindow || 'all',
    });
    if ('columns' in view && view.columns) {
      applyColumnVisibility(storageKey, view.columns);
    }
    setPage(1);
  };

  const columns: OpsColumn<UserActivityItem>[] = useMemo(
    () => [
      {
        id: 'user',
        header: 'User',
        pin: 'left',
        width: compact ? 260 : 320,
        minWidth: 220,
        cell: (row) => <UserIdentityCell identity={identityFromActivityRow(row)} compact={compact} />,
        exportValue: (row) =>
          `${row.user_full_name || row.user_email || ''} ${row.account_number || row.customer_id || ''}`,
      },
      {
        id: 'activity',
        header: 'Activity',
        width: 420,
        minWidth: 200,
        cell: (row) => (
          <OpsTableCell className="text-sm" title={interpretActivitySentence(row)}>
            {interpretActivitySentence(row)}
          </OpsTableCell>
        ),
        exportValue: (row) => interpretActivitySentence(row),
      },
      {
        id: 'actor',
        header: 'Actor',
        width: 140,
        cell: (row) => (
          <OpsTableCell className="text-xs text-muted-foreground">
            {row.user_role || (row.user_email ? 'Staff' : 'System')}
          </OpsTableCell>
        ),
        exportValue: (row) => row.user_email || 'System',
        defaultVisible: !compact,
      },
      {
        id: 'status',
        header: 'Status',
        width: 90,
        cell: (row) => (
          <StatusChip tone={statusTone(row.status_code)} label={String(row.status_code ?? '—')} />
        ),
        exportValue: (row) => row.status_code,
      },
      {
        id: 'time',
        header: 'Time',
        width: 150,
        cell: (row) => (
          <OpsTableCell mono className="text-xs text-muted-foreground">
            {new Date(row.created_at).toLocaleString()}
          </OpsTableCell>
        ),
        exportValue: (row) => row.created_at,
      },
      {
        id: 'network',
        header: 'IP / Device',
        width: 120,
        cell: (row) => {
          const Icon = deviceIcon(row.user_agent);
          return (
            <div className="flex items-center gap-1.5">
              <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <OpsTableCell mono className="text-[11px] text-muted-foreground">
                {row.ip_address || '—'}
              </OpsTableCell>
            </div>
          );
        },
        exportValue: (row) => row.ip_address,
        defaultVisible: !compact,
      },
    ],
    [compact]
  );

  const selectedIdentity = selectedLog ? identityFromActivityRow(selectedLog) : null;

  return (
    <>
      <Card className="shadow-none">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {showSavedViews && !userId && (
            <div className="flex flex-wrap items-center gap-2">
              <Select
                onValueChange={(value) => {
                  if (value === 'save-current') {
                    const name = window.prompt('Name this investigative view:');
                    if (!name?.trim()) return;
                    saveView({ name: name.trim(), route: viewRoute, filters });
                    setSavedViews(listSavedViews(viewRoute));
                    return;
                  }
                  const preset = DEFAULT_PRESETS.find((p) => p.name === value);
                  if (preset) {
                    applyView({ filters: preset.filters });
                    return;
                  }
                  const saved = savedViews.find((v) => v.id === value);
                  if (saved) applyView(saved);
                }}
              >
                <SelectTrigger className="h-9 w-[220px]">
                  <SelectValue placeholder="Saved views" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="save-current">+ Save current filters</SelectItem>
                  {DEFAULT_PRESETS.map((p) => (
                    <SelectItem key={p.name} value={p.name}>
                      {p.name}
                    </SelectItem>
                  ))}
                  {savedViews.map((v) => (
                    <SelectItem key={v.id} value={v.id}>
                      {v.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {savedViews.map((v) => (
                <Button
                  key={v.id}
                  variant="ghost"
                  size="sm"
                  className="h-8 text-xs"
                  onClick={() => {
                    deleteSavedView(viewRoute, v.id);
                    setSavedViews(listSavedViews(viewRoute));
                  }}
                >
                  Remove {v.name}
                </Button>
              ))}
            </div>
          )}

          <DataTableToolbar
            searchPlaceholder="Search user, activity, email, action…"
            searchValue={search}
            onSearchChange={setSearch}
            filters={
              <>
                <Select
                  value={filters.category}
                  onValueChange={(value) => setFilters((prev) => ({ ...prev, category: value }))}
                >
                  <SelectTrigger className="h-9 w-[160px]">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All activity</SelectItem>
                    <SelectItem value="user">User / KYC</SelectItem>
                    <SelectItem value="transaction">Transactions</SelectItem>
                    <SelectItem value="wallet">Wallets</SelectItem>
                    <SelectItem value="security">Security / login</SelectItem>
                    <SelectItem value="system">System</SelectItem>
                  </SelectContent>
                </Select>
                <Select
                  value={filters.timeWindow}
                  onValueChange={(value) => setFilters((prev) => ({ ...prev, timeWindow: value }))}
                >
                  <SelectTrigger className="h-9 w-[140px]">
                    <SelectValue placeholder="Time" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All time</SelectItem>
                    <SelectItem value="24h">Last 24h</SelectItem>
                    <SelectItem value="7d">Last 7d</SelectItem>
                    <SelectItem value="30d">Last 30d</SelectItem>
                  </SelectContent>
                </Select>
                {!isControlled && (
                  <Button variant="outline" size="sm" className="h-9" onClick={() => void fetchLogs()} disabled={loading}>
                    Refresh
                  </Button>
                )}
                {!isControlled && (
                  <div className="flex items-center gap-2 h-9 px-2 rounded-md border">
                    <Switch
                      id={`${storageKey}-system-logs`}
                      checked={showSystemLogs}
                      onCheckedChange={setShowSystemLogs}
                    />
                    <Label htmlFor={`${storageKey}-system-logs`} className="text-xs whitespace-nowrap cursor-pointer">
                      Show system logs
                    </Label>
                  </div>
                )}
              </>
            }
            resultSummary={`${displayLogs.length} shown · ${rowCount.toLocaleString()} total events`}
          />

          <OpsDataTable
            storageKey={storageKey}
            columns={columns}
            data={displayLogs}
            getRowKey={(l) => l.id}
            loading={displayLoading}
            emptyMessage="No activity recorded."
            pageSize={isControlled ? undefined : PAGE_SIZE}
            page={page}
            onPageChange={setPage}
            totalRows={isControlled ? undefined : total}
            virtualized={displayLogs.length > 40}
            defaultDense
            exportFilename="activity-monitor"
            onRowClick={(l) => {
              setSelectedLog(l);
              setDrawerOpen(true);
            }}
          />
        </CardContent>
      </Card>

      <DetailDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        title={selectedLog ? interpretActivitySentence(selectedLog) : 'Activity detail'}
        description={selectedLog?.created_at ? new Date(selectedLog.created_at).toLocaleString() : undefined}
        widthClassName="sm:w-[880px]"
      >
        {selectedLog && selectedIdentity ? (
          <div className="space-y-6 text-sm">
            <div className="rounded-md border p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">User profile</p>
              <UserIdentityCell identity={selectedIdentity} linkToUser={false} />
            </div>

            <div className="flex flex-wrap gap-2">
              <Badge variant="outline">{activityCategory(selectedLog.action)}</Badge>
              <Badge variant="secondary">{selectedLog.action}</Badge>
              {selectedLog.request_id ? (
                <Badge variant="outline" className="font-mono text-[10px]">
                  {selectedLog.request_id}
                </Badge>
              ) : null}
            </div>

            <StateDiffView oldValues={selectedLog.old_values} newValues={selectedLog.new_values} />

            <ForensicDetailPanel
              event={{
                id: selectedLog.id,
                category: 'admin_action',
                action: selectedLog.action,
                title: selectedLog.title || selectedLog.action,
                description: interpretActivitySentence(selectedLog),
                timestamp: selectedLog.created_at,
                actorName: selectedLog.user_full_name || selectedLog.user_email || 'System',
                actorEmail: selectedLog.user_email,
                ipAddress: selectedLog.ip_address,
                userAgent: selectedLog.user_agent,
                requestId: selectedLog.request_id,
                traceHash: selectedLog.trace_hash,
                tracePrevHash: selectedLog.trace_prev_hash,
              } satisfies TimelineEventView}
            />
          </div>
        ) : null}
      </DetailDrawer>
    </>
  );
}

export type { UserActivityItem as AuditLogItem };
