'use client';

import { format } from 'date-fns';
import { AlertCircle, Flag, FolderOpen, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { type Transaction } from './types';
import { cn } from '@/lib/utils';
import { useMemo, useState } from 'react';
import { OpsDataTable, type OpsColumn } from '@/components/enterprise/OpsDataTable';

interface TransactionListProps {
  transactions: Transaction[];
  onSelectTransaction: (transaction: Transaction) => void;
  onFlagTransaction: (transaction: Transaction) => void;
  onBulkOpenCase?: (transactions: Transaction[]) => void;
  onBulkFlag?: (transactions: Transaction[]) => void;
  formatAmount: (amount: number) => string;
  virtualized?: boolean;
}

export function TransactionList(props: TransactionListProps) {
  const { transactions, onSelectTransaction, onFlagTransaction, onBulkOpenCase, onBulkFlag, formatAmount, virtualized } = props;
  const [page, setPage] = useState(1);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());

  const columns: OpsColumn<Transaction>[] = useMemo(
    () => [
      {
        id: 'id',
        header: 'ID',
        pin: 'left',
        width: 148,
        minWidth: 120,
        cell: (tx) => {
          const label = tx.reference || tx.id;
          return (
            <div className="flex min-w-0 max-w-[148px] items-center gap-1">
              <span className="truncate font-mono text-xs" title={label}>
                #{label}
              </span>
              {tx.riskLevel && (
                <Badge
                  className={cn(
                    'h-5 shrink-0 px-1.5 text-[10px]',
                    tx.riskLevel === 'High'
                      ? 'bg-rose-100 text-rose-700'
                      : tx.riskLevel === 'Medium'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-emerald-100 text-emerald-700'
                  )}
                >
                  {tx.riskLevel}
                </Badge>
              )}
            </div>
          );
        },
        exportValue: (tx) => tx.reference || tx.id,
      },
      {
        id: 'customer',
        header: 'Customer',
        width: 200,
        minWidth: 160,
        cell: (tx) => (
          <div className="min-w-0 max-w-[220px]">
            <div className="truncate font-medium" title={tx.customer}>
              {tx.customer}
            </div>
            {tx.senderWalletNumber && (
              <div className="truncate text-xs text-muted-foreground" title={tx.senderWalletNumber}>
                Wallet {tx.senderWalletNumber}
              </div>
            )}
          </div>
        ),
        exportValue: (tx) => tx.customer,
      },
      {
        id: 'merchant',
        header: 'Merchant',
        cell: (tx) => tx.merchant,
        exportValue: (tx) => tx.merchant,
      },
      {
        id: 'amount',
        header: 'Amount',
        cell: (tx) => (
          <span className="font-semibold tabular-nums">
            {tx.currency} {formatAmount(tx.rawAmount)}
          </span>
        ),
        exportValue: (tx) => `${tx.currency} ${tx.rawAmount}`,
      },
      {
        id: 'status',
        header: 'Status',
        cell: (tx) => <StatusBadge status={tx.status} />,
        exportValue: (tx) => tx.status,
      },
      {
        id: 'blockchain',
        header: 'Blockchain',
        cell: (tx) =>
          tx.blockchainStatus && tx.blockchainStatus !== 'none' ? (
            <Badge variant="outline" className="text-[10px]">
              {tx.blockchainStatus.toUpperCase()}
            </Badge>
          ) : (
            '—'
          ),
        exportValue: (tx) => tx.blockchainStatus,
        defaultVisible: false,
      },
      {
        id: 'date',
        header: 'Date',
        cell: (tx) => format(tx.date, 'dd MMM, yyyy'),
        exportValue: (tx) => tx.date.toISOString(),
      },
      {
        id: 'actions',
        header: 'Actions',
        pinRight: true,
        width: 100,
        cell: (tx) => (
          <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
            {tx.flagged && (
              <Badge variant="destructive" className="h-6 gap-1 px-1.5 text-[10px]">
                <Flag size={10} fill="currentColor" />
              </Badge>
            )}
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7"
              onClick={() => onFlagTransaction(tx)}
            >
              <AlertCircle size={14} />
            </Button>
          </div>
        ),
      },
    ],
    [formatAmount, onFlagTransaction]
  );

  return (
    <div className="vs-table-shell">
      <OpsDataTable
        storageKey="transactions-list-table"
        columns={columns}
        data={transactions}
        getRowKey={(tx) => tx.id}
        onRowClick={onSelectTransaction}
        pageSize={virtualized ? undefined : 15}
        page={virtualized ? undefined : page}
        onPageChange={virtualized ? undefined : setPage}
        selectable
        selectedKeys={selectedKeys}
        onSelectionChange={(keys) => setSelectedKeys(keys)}
        virtualized={virtualized}
        bulkActions={
          onBulkOpenCase || onBulkFlag
            ? ({ selected, clear }) => (
                <>
                  {onBulkFlag && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 gap-1"
                      onClick={() => {
                        onBulkFlag(selected);
                        clear();
                      }}
                    >
                      <ShieldAlert className="h-3.5 w-3.5" />
                      Flag ({selected.length})
                    </Button>
                  )}
                  {onBulkOpenCase && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 gap-1"
                      onClick={() => {
                        onBulkOpenCase(selected);
                        clear();
                      }}
                    >
                      <FolderOpen className="h-3.5 w-3.5" />
                      Open case ({selected.length})
                    </Button>
                  )}
                </>
              )
            : undefined
        }
        exportFilename="transactions"
        defaultDense
        emptyMessage="No transactions match the current filters."
      />
    </div>
  );
}

function StatusBadge({ status }: { status: Transaction['status'] }) {
  const styles = {
    Completed: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
    Pending: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400',
    Failed: 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium',
        styles[status as keyof typeof styles] || styles.Pending
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}
