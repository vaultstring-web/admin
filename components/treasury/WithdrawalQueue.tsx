'use client';

import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { OpsDataTable, type OpsColumn } from '@/components/enterprise/OpsDataTable';
import { OpsTableCell } from '@/components/enterprise/OpsTableCell';
import { StatusChip } from '@/components/enterprise/StatusChip';
import type { TreasuryWithdrawal } from '@/lib/api';

interface WithdrawalQueueProps {
  withdrawals: TreasuryWithdrawal[];
  loading?: boolean;
  onApprove?: (id: string) => void;
  onReject?: (id: string) => void;
  actingId?: string | null;
}

export function WithdrawalQueue({
  withdrawals,
  loading,
  onApprove,
  onReject,
  actingId,
}: WithdrawalQueueProps) {
  const columns: OpsColumn<TreasuryWithdrawal>[] = useMemo(
    () => [
      {
        id: 'reference',
        header: 'Reference',
        pin: 'left',
        width: 120,
        cell: (w) => (
          <OpsTableCell mono className="text-xs font-medium whitespace-nowrap">
            {w.reference}
          </OpsTableCell>
        ),
        exportValue: (w) => w.reference,
      },
      {
        id: 'amount',
        header: 'Amount',
        width: 130,
        cell: (w) => (
          <OpsTableCell mono className="text-sm whitespace-nowrap">
            {String(w.amount)} {w.currency}
          </OpsTableCell>
        ),
        exportValue: (w) => `${w.amount} ${w.currency}`,
      },
      {
        id: 'destination',
        header: 'Destination',
        width: 160,
        cell: (w) => (
          <OpsTableCell className="text-xs whitespace-nowrap" title={w.destination}>
            {w.destination}
          </OpsTableCell>
        ),
        exportValue: (w) => w.destination,
      },
      {
        id: 'status',
        header: 'Status',
        width: 100,
        cell: (w) => (
          <StatusChip
            label={w.status}
            tone={w.status === 'pending' ? 'warning' : w.status === 'approved' ? 'success' : 'neutral'}
          />
        ),
        exportValue: (w) => w.status,
      },
      {
        id: 'created',
        header: 'Requested',
        width: 140,
        cell: (w) => (
          <OpsTableCell mono className="text-[11px] text-muted-foreground whitespace-nowrap">
            {w.created_at ? new Date(w.created_at).toLocaleString() : '—'}
          </OpsTableCell>
        ),
        exportValue: (w) => w.created_at || '',
      },
      {
        id: 'actions',
        header: 'Actions',
        pinRight: true,
        width: 160,
        cell: (w) =>
          w.status === 'pending' ? (
            <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs"
                disabled={actingId === w.id}
                onClick={() => onApprove?.(w.id)}
              >
                Approve
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 text-xs"
                disabled={actingId === w.id}
                onClick={() => onReject?.(w.id)}
              >
                Reject
              </Button>
            </div>
          ) : (
            <OpsTableCell className="text-xs text-muted-foreground">—</OpsTableCell>
          ),
      },
    ],
    [actingId, onApprove, onReject]
  );

  return (
    <OpsDataTable
      storageKey="treasury-withdrawal-queue"
      columns={columns}
      data={withdrawals}
      getRowKey={(w) => w.id}
      loading={loading}
      defaultDense
      emptyMessage="No treasury withdrawals in queue."
      exportFilename="treasury-withdrawals"
    />
  );
}
