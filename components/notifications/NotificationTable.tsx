'use client';

import { useMemo } from 'react';
import { Badge } from '@/components/ui/badge';
import { OpsDataTable, type OpsColumn } from '@/components/enterprise/OpsDataTable';
import { OpsTableCell } from '@/components/enterprise/OpsTableCell';
import { StatusChip } from '@/components/enterprise/StatusChip';
import type { Notification } from './types';
import { NotificationStatus } from './types';
import { format } from 'date-fns';

interface NotificationTableProps {
  notifications: Notification[];
  onSelect?: (notification: Notification) => void;
  loading?: boolean;
}

export function NotificationTable({ notifications, onSelect, loading }: NotificationTableProps) {
  const columns: OpsColumn<Notification>[] = useMemo(
    () => [
      {
        id: 'type',
        header: 'Type',
        pin: 'left',
        width: 110,
        cell: (n) => (
          <Badge variant="outline" className="text-[11px] capitalize whitespace-nowrap">
            {n.type}
          </Badge>
        ),
        exportValue: (n) => n.type,
      },
      {
        id: 'subject',
        header: 'Subject',
        width: 220,
        cell: (n) => (
          <OpsTableCell className="text-sm font-medium" title={n.title}>
            {n.title}
          </OpsTableCell>
        ),
        exportValue: (n) => n.title,
      },
      {
        id: 'recipient',
        header: 'Recipient',
        width: 160,
        cell: (n) => (
          <OpsTableCell className="text-xs text-muted-foreground">
            {n.userId ? n.userId.slice(0, 8) + '…' : 'Broadcast'}
          </OpsTableCell>
        ),
        exportValue: (n) => n.userId || 'broadcast',
      },
      {
        id: 'status',
        header: 'Status',
        width: 90,
        cell: (n) => (
          <StatusChip
            label={n.status}
            tone={n.status === NotificationStatus.UNREAD ? 'warning' : 'neutral'}
          />
        ),
        exportValue: (n) => n.status,
      },
      {
        id: 'time',
        header: 'Time',
        pinRight: true,
        width: 150,
        cell: (n) => (
          <OpsTableCell mono className="text-[11px] text-muted-foreground whitespace-nowrap">
            {format(new Date(n.timestamp), 'MMM d, HH:mm')}
          </OpsTableCell>
        ),
        exportValue: (n) => n.timestamp,
      },
    ],
    []
  );

  return (
    <OpsDataTable
      storageKey="notifications-feed-table"
      columns={columns}
      data={notifications}
      getRowKey={(n) => n.id}
      onRowClick={onSelect}
      loading={loading}
      defaultDense
      emptyMessage="No notifications match your filters."
      exportFilename="notifications"
    />
  );
}
