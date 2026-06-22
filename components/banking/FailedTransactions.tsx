'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { OpsDataTable, type OpsColumn } from '@/components/enterprise/OpsDataTable';
import { OpsTableCell } from '@/components/enterprise/OpsTableCell';
import { StatusChip } from '@/components/enterprise/StatusChip';
import { DataTableToolbar } from '@/components/enterprise/DataTableToolbar';
import { ROUTES } from '@/lib/constants';
import { FailedTransaction } from './types';

interface FailedTransactionsProps {
  transactions: FailedTransaction[];
  page?: number;
  total?: number;
  limit?: number;
  onPageChange?: (page: number) => void;
}

export const FailedTransactions: React.FC<FailedTransactionsProps> = ({
  transactions,
  page = 1,
  total = 0,
  limit = 5,
  onPageChange,
}) => {
  const [search, setSearch] = useState('');

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return transactions;
    return transactions.filter(
      (tx) =>
        tx.ref.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q) ||
        tx.diagnostic.toLowerCase().includes(q) ||
        tx.currency.toLowerCase().includes(q)
    );
  }, [transactions, search]);

  const columns: OpsColumn<FailedTransaction>[] = useMemo(
    () => [
      {
        id: 'ref',
        header: 'Reference',
        pin: 'left',
        width: 120,
        cell: (tx) => (
          <Link
            href={`${ROUTES.TRANSACTIONS}?tx=${encodeURIComponent(tx.ref)}`}
            className="text-[11px] font-mono text-primary hover:underline whitespace-nowrap"
            onClick={(e) => e.stopPropagation()}
          >
            {tx.ref}
          </Link>
        ),
        exportValue: (tx) => tx.ref,
      },
      {
        id: 'amount',
        header: 'Amount',
        width: 120,
        cell: (tx) => (
          <OpsTableCell mono className="text-xs font-semibold text-destructive whitespace-nowrap">
            {tx.amount.toLocaleString()} {tx.currency}
          </OpsTableCell>
        ),
        exportValue: (tx) => `${tx.amount} ${tx.currency}`,
      },
      {
        id: 'category',
        header: 'Category',
        width: 120,
        cell: (tx) => <StatusChip label={tx.category} tone="danger" />,
        exportValue: (tx) => tx.category,
      },
      {
        id: 'diagnostic',
        header: 'Diagnostic',
        width: 200,
        cell: (tx) => (
          <OpsTableCell className="text-xs text-muted-foreground whitespace-nowrap" title={tx.diagnostic}>
            {tx.diagnostic}
          </OpsTableCell>
        ),
        exportValue: (tx) => tx.diagnostic,
      },
      {
        id: 'time',
        header: 'Time',
        width: 150,
        pinRight: true,
        cell: (tx) => (
          <OpsTableCell mono className="text-[11px] text-muted-foreground whitespace-nowrap">
            {tx.timestamp}
          </OpsTableCell>
        ),
        exportValue: (tx) => tx.timestamp,
      },
    ],
    []
  );

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm transition-colors">
      <div className="p-4 border-b border-border flex justify-between items-center">
        <div>
          <h2 className="text-base font-semibold text-destructive">Critical exceptions</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Failed settlements and payouts</p>
        </div>
        <span className="text-xs font-bold text-destructive tabular-nums">{total || transactions.length}</span>
      </div>
      <div className="space-y-3 p-4">
        <DataTableToolbar
          searchPlaceholder="Search reference, category…"
          searchValue={search}
          onSearchChange={setSearch}
          resultSummary={`${filteredTransactions.length} shown`}
        />
        <OpsDataTable
          storageKey="banking-failed-tx-table"
          columns={columns}
          data={filteredTransactions}
          getRowKey={(tx) => tx.id}
          pageSize={limit}
          page={page}
          onPageChange={onPageChange}
          totalRows={total}
          defaultDense
          exportFilename="failed-transactions"
          emptyMessage="No failed transactions in this window."
        />
      </div>
    </div>
  );
};
