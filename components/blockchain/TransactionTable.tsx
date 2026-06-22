'use client';

import React, { useMemo, useState } from 'react';
import { BlockchainTransaction } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Database, ArrowRight } from 'lucide-react';
import { OpsDataTable, type OpsColumn } from '@/components/enterprise/OpsDataTable';
import { OpsTableCell } from '@/components/enterprise/OpsTableCell';
import { DataTableToolbar } from '@/components/enterprise/DataTableToolbar';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface TransactionTableProps {
  transactions: BlockchainTransaction[];
  page?: number;
  total?: number;
  limit?: number;
  onPageChange?: (page: number) => void;
  simulated?: boolean;
}

export const TransactionTable: React.FC<TransactionTableProps> = ({
  transactions,
  page = 1,
  total = 0,
  limit = 10,
  onPageChange,
  simulated = false,
}) => {
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'time' | 'status'>('time');

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    let rows = transactions;
    if (q) {
      rows = rows.filter(
        (tx) =>
          tx.tx_id.toLowerCase().includes(q) ||
          (tx.channel || '').toLowerCase().includes(q) ||
          String(tx.block_number).includes(q) ||
          (tx.blockchain_status || tx.status || '').toLowerCase().includes(q)
      );
    }
    return [...rows].sort((a, b) => {
      if (sortBy === 'status') {
        return (a.blockchain_status || a.status || '').localeCompare(b.blockchain_status || b.status || '');
      }
      return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
    });
  }, [transactions, search, sortBy]);

  const formatTxId = (id: string) => {
    if (id.length <= 16) return id;
    return `${id.slice(0, 8)}...${id.slice(-6)}`;
  };

  const columns: OpsColumn<BlockchainTransaction>[] = useMemo(
    () => [
      {
        id: 'tx_id',
        header: 'Tx ID',
        pin: 'left',
        width: 130,
        cell: (tx) => (
          <OpsTableCell mono className="text-xs font-semibold whitespace-nowrap">
            {formatTxId(tx.tx_id)}
          </OpsTableCell>
        ),
        exportValue: (tx) => tx.tx_id,
      },
      {
        id: 'channel',
        header: 'Channel',
        width: 80,
        cell: (tx) => (
          <OpsTableCell className="text-[10px] uppercase text-muted-foreground whitespace-nowrap">
            {tx.channel || 'default'}
          </OpsTableCell>
        ),
        exportValue: (tx) => tx.channel || 'default',
      },
      {
        id: 'time',
        header: 'Time',
        width: 120,
        cell: (tx) => (
          <OpsTableCell mono className="text-[11px] whitespace-nowrap">
            {new Date(tx.timestamp).toLocaleString()}
          </OpsTableCell>
        ),
        exportValue: (tx) => tx.timestamp,
      },
      {
        id: 'block',
        header: 'Block',
        width: 80,
        cell: (tx) => <OpsTableCell mono className="text-xs whitespace-nowrap">{tx.block_number}</OpsTableCell>,
        exportValue: (tx) => tx.block_number,
      },
      {
        id: 'status',
        header: 'Status',
        width: 100,
        cell: (tx) => (
          <Badge
            variant={
              tx.blockchain_status === 'confirmed'
                ? 'default'
                : tx.blockchain_status === 'failed'
                ? 'destructive'
                : 'outline'
            }
            className="text-[10px] font-semibold whitespace-nowrap"
          >
            {tx.blockchain_status ?? tx.status}
          </Badge>
        ),
        exportValue: (tx) => tx.blockchain_status ?? tx.status ?? '',
      },
      {
        id: 'action',
        header: '',
        width: 90,
        pinRight: true,
        cell: (tx) =>
          tx.explorer_url && !simulated ? (
            <Button variant="ghost" size="sm" className="h-7 text-[11px] px-2" asChild>
              <a
                href={tx.explorer_url.startsWith('/') ? tx.explorer_url : tx.explorer_url}
                target={tx.explorer_url.startsWith('/') ? '_self' : '_blank'}
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
              >
                Explorer
                <ArrowRight className="h-3 w-3 ml-1" />
              </a>
            </Button>
          ) : (
            <span className="text-[11px] text-muted-foreground">{simulated ? 'Simulated' : '—'}</span>
          ),
      },
    ],
    [simulated]
  );

  return (
    <Card className="border-none shadow-sm bg-white dark:bg-slate-950 ring-1 ring-slate-100 dark:ring-slate-800 overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between pb-6 border-b border-slate-50 dark:border-slate-900">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-emerald-600" />
            <CardTitle className="text-lg font-semibold tracking-tight uppercase">Recent Transactions</CardTitle>
          </div>
          <CardDescription className="text-xs font-medium text-slate-500">
            Live stream of blockchain transactions
          </CardDescription>
        </div>
        <div className="flex items-center gap-2 bg-emerald-500/5 px-3 py-1.5 rounded-full border border-emerald-500/10">
          {!simulated && (
            <>
              <div className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </div>
              <span className="text-xs font-medium text-muted-foreground text-emerald-600 dark:text-emerald-400">
                Live
              </span>
            </>
          )}
          {simulated && (
            <span className="text-xs font-medium text-slate-500">Simulated — no explorer links</span>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4 p-4">
        <DataTableToolbar
          searchPlaceholder="Search tx ID, channel, block…"
          searchValue={search}
          onSearchChange={setSearch}
          filters={
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as 'time' | 'status')}>
              <SelectTrigger className="h-9 w-[140px]">
                <SelectValue placeholder="Sort" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="time">Newest first</SelectItem>
                <SelectItem value="status">Status</SelectItem>
              </SelectContent>
            </Select>
          }
          resultSummary={`${filteredTransactions.length} of ${total || transactions.length} transactions`}
        />
        <OpsDataTable
          storageKey="blockchain-tx-table"
          columns={columns}
          data={filteredTransactions}
          getRowKey={(tx) => tx.tx_id}
          pageSize={limit}
          page={page}
          onPageChange={onPageChange}
          totalRows={total}
          defaultDense
          exportFilename="blockchain-transactions"
          emptyMessage="No blockchain transactions recorded."
          virtualized={transactions.length > 40}
        />
      </CardContent>
    </Card>
  );
};
