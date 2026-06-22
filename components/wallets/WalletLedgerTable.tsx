'use client';

import { useEffect, useMemo, useState } from 'react';
import { OpsDataTable, type OpsColumn } from '@/components/enterprise/OpsDataTable';
import { Badge } from '@/components/ui/badge';
import { getWalletLedgerChain, type LedgerChainEntry } from '@/lib/api';

interface WalletLedgerTableProps {
  walletId: string;
  storageKey?: string;
}

export function WalletLedgerTable({ walletId, storageKey = 'wallet-ledger-table' }: WalletLedgerTableProps) {
  const [entries, setEntries] = useState<LedgerChainEntry[]>([]);
  const [valid, setValid] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      const res = await getWalletLedgerChain(walletId, 100);
      if (res.data) {
        setEntries(res.data.entries || []);
        setValid(res.data.valid ?? null);
      } else {
        setEntries([]);
        setValid(null);
      }
      setLoading(false);
    })();
  }, [walletId]);

  const columns: OpsColumn<LedgerChainEntry>[] = useMemo(
    () => [
      {
        id: 'time',
        header: 'Time',
        pin: 'left',
        width: 160,
        cell: (e) => new Date(e.created_at).toLocaleString(),
        exportValue: (e) => e.created_at,
      },
      {
        id: 'type',
        header: 'Type',
        cell: (e) => (
          <Badge variant="outline" className="text-[10px] uppercase">
            {e.entry_type}
          </Badge>
        ),
        exportValue: (e) => e.entry_type,
      },
      {
        id: 'amount',
        header: 'Amount',
        cell: (e) => (
          <span className="font-mono text-xs">
            {String(e.amount)} {e.currency}
          </span>
        ),
        exportValue: (e) => `${e.amount} ${e.currency}`,
      },
      {
        id: 'balance',
        header: 'Balance after',
        cell: (e) => <span className="font-mono text-xs">{String(e.balance_after)}</span>,
        exportValue: (e) => String(e.balance_after),
      },
      {
        id: 'tx',
        header: 'Transaction',
        cell: (e) => <span className="font-mono text-[10px]">{e.transaction_id?.slice(0, 8)}…</span>,
        exportValue: (e) => e.transaction_id,
        defaultVisible: false,
      },
      {
        id: 'hash',
        header: 'Hash',
        cell: (e) => (
          <span className="font-mono text-[10px] truncate max-w-[120px] inline-block" title={e.hash}>
            {e.hash?.slice(0, 12)}…
          </span>
        ),
        exportValue: (e) => e.hash,
        defaultVisible: false,
      },
      {
        id: 'integrity',
        header: 'Link',
        pinRight: true,
        width: 80,
        cell: (e) => (
          <Badge variant={e.link_ok && e.hash_ok ? 'default' : 'destructive'} className="text-[10px]">
            {e.link_ok && e.hash_ok ? 'OK' : 'FAIL'}
          </Badge>
        ),
        exportValue: (e) => (e.link_ok && e.hash_ok ? 'valid' : 'invalid'),
      },
    ],
    []
  );

  return (
    <div className="space-y-2">
      {valid !== null && (
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Chain integrity:</span>
          <Badge variant={valid ? 'default' : 'destructive'}>{valid ? 'Valid' : 'Invalid'}</Badge>
        </div>
      )}
      <OpsDataTable
        storageKey={`${storageKey}-${walletId}`}
        columns={columns}
        data={entries}
        getRowKey={(e) => e.id}
        loading={loading}
        emptyMessage="No ledger entries for this wallet."
        pageSize={25}
        exportFilename={`wallet-ledger-${walletId}`}
      />
    </div>
  );
}
