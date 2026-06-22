'use client';

import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MoreHorizontal, ShieldAlert } from 'lucide-react';
import { SecurityEvent } from './types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DataTableToolbar } from '@/components/enterprise/DataTableToolbar';
import { StatusChip } from '@/components/enterprise/StatusChip';
import { EmptyState } from '@/components/enterprise/EmptyState';
import { OpsDataTable, type OpsColumn } from '@/components/enterprise/OpsDataTable';
import { OpsTableCell } from '@/components/enterprise/OpsTableCell';
import { UserIdentityCell } from '@/components/audit/UserIdentityCell';
import { useTranslations } from 'next-intl';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface SecurityEventsTableProps {
  events: SecurityEvent[];
  page?: number;
  total?: number;
  limit?: number;
  onPageChange?: (page: number) => void;
  search?: string;
  onSearchChange?: (value: string) => void;
  onUpdateStatus?: (eventId: string, status: string) => void;
  onBlock?: (type: 'ip' | 'user', value: string, reason: string) => void;
  onSelectTarget?: (target: { ip?: string; user_id?: string }) => void;
  onCreateCase?: (event: SecurityEvent) => void;
  onSelectEvent?: (event: SecurityEvent) => void;
}

type SeverityVariant = 'destructive' | 'secondary' | 'outline';

export function SecurityEventsTable({
  events,
  page = 1,
  total = 0,
  limit = 10,
  onPageChange,
  search = '',
  onSearchChange,
  onUpdateStatus,
  onBlock,
  onSelectTarget,
  onCreateCase,
  onSelectEvent,
}: SecurityEventsTableProps) {
  const t = useTranslations('Table');
  const tEmpty = useTranslations('Empty');
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());

  const getSeverityColor = (severity: string): SeverityVariant => {
    switch (severity) {
      case 'critical':
      case 'high':
        return 'destructive';
      case 'medium':
        return 'secondary';
      default:
        return 'outline';
    }
  };

  const getEventType = (event: SecurityEvent) => (event.event_type || event.type || 'unknown') as string;
  const getIPAddress = (event: SecurityEvent) => (event.ip_address || '') as string;
  const getUserID = (event: SecurityEvent) => (event.user_id || '') as string;
  const getStatusLabel = (event: SecurityEvent) => String(event.status || 'open').replace(/_/g, ' ');
  const getSeverity = (event: SecurityEvent) => String(event.severity || 'low');
  const formatCreatedAt = (value?: string) => {
    if (!value) return '—';
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString();
  };

  const columns: OpsColumn<SecurityEvent>[] = useMemo(
    () => [
      {
        id: 'type',
        header: 'Event type',
        pin: 'left',
        width: 180,
        cell: (event) => (
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm capitalize">{getEventType(event).replace(/_/g, ' ')}</span>
          </div>
        ),
        exportValue: (event) => getEventType(event),
      },
      {
        id: 'severity',
        header: 'Severity',
        cell: (event) => <Badge variant={getSeverityColor(getSeverity(event))}>{getSeverity(event)}</Badge>,
        exportValue: (event) => getSeverity(event),
      },
      {
        id: 'user',
        header: 'User',
        width: 220,
        cell: (event) => (
          <UserIdentityCell
            compact
            identity={{
              userId: getUserID(event) || undefined,
              email: event.user_email,
              fullName: event.user_email?.split('@')[0],
            }}
            linkToUser={Boolean(getUserID(event))}
          />
        ),
        exportValue: (event) => event.user_email || getUserID(event),
      },
      {
        id: 'ip',
        header: 'IP',
        width: 120,
        cell: (event) => (
          <OpsTableCell mono className="text-[11px] whitespace-nowrap">
            {getIPAddress(event) || '—'}
          </OpsTableCell>
        ),
        exportValue: (event) => getIPAddress(event),
      },
      {
        id: 'status',
        header: 'Status',
        cell: (event) => <StatusChip label={getStatusLabel(event)} />,
        exportValue: (event) => event.status,
      },
      {
        id: 'time',
        header: 'Time',
        cell: (event) => formatCreatedAt(event.created_at),
        exportValue: (event) => event.created_at,
      },
      {
        id: 'actions',
        header: t('actions'),
        pinRight: true,
        width: 72,
        cell: (event) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={(e) => e.stopPropagation()}>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>Quick actions</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => onUpdateStatus?.(event.id, 'investigating')}>
                Mark investigating
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onUpdateStatus?.(event.id, 'resolved')}>
                Mark resolved
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onUpdateStatus?.(event.id, 'false_positive')}>
                Mark false positive
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onCreateCase?.(event)}>Create case</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => {
                  const ip = getIPAddress(event);
                  if (ip) onBlock?.('ip', ip, `blocked from event ${event.id}`);
                }}
                disabled={!getIPAddress(event)}
              >
                Block IP
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  const userId = getUserID(event);
                  if (userId) onBlock?.('user', userId, `blocked from event ${event.id}`);
                }}
                disabled={!getUserID(event)}
              >
                Block user
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [onBlock, onCreateCase, onSelectTarget, onUpdateStatus, t]
  );

  return (
    <Card className="border-border/60 shadow-sm">
      <CardHeader className="space-y-4">
        <div>
          <CardTitle>Security events</CardTitle>
          <CardDescription>Prioritized incident signals with investigation actions.</CardDescription>
        </div>
        <DataTableToolbar
          searchPlaceholder="Search event type, user, IP..."
          searchValue={search}
          onSearchChange={onSearchChange}
          resultSummary={`Showing ${events.length} of ${total} events`}
        />
      </CardHeader>
      <CardContent className="min-w-0">
        {events.length === 0 ? (
          <div className="w-full py-8">
            <EmptyState
              icon={ShieldAlert}
              title={tEmpty('noEvents')}
              description="Security events will appear here when detected."
            />
          </div>
        ) : (
          <OpsDataTable
            storageKey="security-events-table"
            columns={columns}
            data={events}
            getRowKey={(event) => event.id || `${getEventType(event)}-${event.created_at}`}
            onRowClick={onSelectEvent}
            pageSize={limit}
            page={page}
            onPageChange={onPageChange}
            totalRows={total}
            selectable
            selectedKeys={selectedKeys}
            onSelectionChange={(keys) => setSelectedKeys(keys)}
            bulkActions={
              onUpdateStatus
                ? ({ selected, clear }) => (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7"
                        onClick={() => {
                          selected.forEach((ev) => onUpdateStatus(ev.id, 'investigating'));
                          clear();
                        }}
                      >
                        Mark investigating
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7"
                        onClick={() => {
                          selected.forEach((ev) => onUpdateStatus(ev.id, 'resolved'));
                          clear();
                        }}
                      >
                        Mark resolved
                      </Button>
                    </>
                  )
                : undefined
            }
            exportFilename="security-events"
            defaultDense
          />
        )}
      </CardContent>
    </Card>
  );
}
