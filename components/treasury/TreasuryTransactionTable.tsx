'use client';

import { useMemo } from 'react';
import { OpsDataTable, type OpsColumn } from '@/components/enterprise/OpsDataTable';
import { OpsTableCell } from '@/components/enterprise/OpsTableCell';
import { StatusChip } from '@/components/enterprise/StatusChip';
import type { TreasuryTransaction } from '@/lib/api';

interface TreasuryTransactionTableProps {
  transactions: TreasuryTransaction[];
  loading?: boolean;
  page?: number;
  pageSize?: number;
  totalRows?: number;
  onPageChange?: (page: number) => void;
}

export function TreasuryTransactionTable({
  transactions,
  loading,
  page = 1,
  pageSize = 25,
  totalRows,
  onPageChange,
}: TreasuryTransactionTableProps) {
  const columns: OpsColumn<TreasuryTransaction>[] = useMemo(
    () => [
      {
        id: 'type',
        header: 'Type',
        pin: 'left',
        width: 90,
        cell: (tx) => (
          <StatusChip
            label={tx.entry_type}
            tone={tx.entry_type === 'credit' ? 'success' : tx.entry_type === 'debit' ? 'warning' : 'neutral'}
          />
        ),
        exportValue: (tx) => tx.entry_type,
      },
      {
        id: 'amount',
        header: 'Amount',
        width: 130,
        cell: (tx) => (
          <OpsTableCell mono className="text-sm font-medium whitespace-nowrap">
            {String(tx.amount)} {tx.currency}
          </OpsTableCell>
        ),
        exportValue: (tx) => `${tx.amount} ${tx.currency}`,
      },
      {
        id: 'counterparty',
        header: 'Counterparty',
        width: 140,
        cell: (tx) => (
          <OpsTableCell className="text-xs text-muted-foreground font-mono whitespace-nowrap">
            {tx.transaction_id ? tx.transaction_id.slice(0, 8) + '…' : '—'}
          </OpsTableCell>
        ),
        exportValue: (tx) => tx.transaction_id,
      },
      {
        id: 'status',
        header: 'Status',
        width: 100,
        cell: () => <StatusChip label="posted" tone="success" />,
        exportValue: () => 'posted',
      },
      {
        id: 'reference',
        header: 'Reference',
        width: 120,
        cell: (tx) => (
          <OpsTableCell mono className="text-[11px] whitespace-nowrap">
            {tx.id.slice(0, 8)}…
          </OpsTableCell>
        ),
        exportValue: (tx) => tx.id,
      },
      {
        id: 'time',
        header: 'Time',
        pinRight: true,
        width: 150,
        cell: (tx) => (
          <OpsTableCell mono className="text-[11px] text-muted-foreground whitespace-nowrap">
            {new Date(tx.created_at).toLocaleString()}
          </OpsTableCell>
        ),
        exportValue: (tx) => tx.created_at,
      },
    ],
    []
  );

  return (
    <OpsDataTable
      storageKey="treasury-transactions-table"
      columns={columns}
      data={transactions}
      getRowKey={(tx) => tx.id}
      loading={loading}
      defaultDense
      page={page}
      pageSize={pageSize}
      totalRows={totalRows}
      onPageChange={onPageChange}
      emptyMessage="No company wallet movements yet."
      exportFilename="treasury-transactions"
    />
  );
}
