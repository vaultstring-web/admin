'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { getWalletOpsSummary, type WalletOpsSummary } from '@/lib/api';

interface WalletOpsPanelProps {
  walletId: string;
}

export function WalletOpsPanel({ walletId }: WalletOpsPanelProps) {
  const [summary, setSummary] = useState<WalletOpsSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      const res = await getWalletOpsSummary(walletId);
      setSummary(res.data ?? null);
      setLoading(false);
    })();
  }, [walletId]);

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading wallet ops summary…</p>;
  }

  if (!summary) {
    return <p className="text-sm text-muted-foreground">Unable to load wallet operations summary.</p>;
  }

  const fmt = (v: string | number | undefined) => (v != null ? String(v) : '—');

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <Metric label="Available" value={`${fmt(summary.available_balance)} ${summary.currency}`} />
        <Metric label="Pending (reserved)" value={`${fmt(summary.pending_balance)} ${summary.currency}`} />
        <Metric label="Frozen" value={`${fmt(summary.frozen_balance)} ${summary.currency}`} />
        <Metric label="Deposits today" value={summary.deposits_today} />
        <Metric label="Withdrawals today" value={summary.withdrawals_today} />
        <Metric label="Status" value={<Badge variant="outline">{summary.status}</Badge>} />
        <Metric label="Failed tx" value={summary.failed_tx_count} highlight={summary.failed_tx_count > 0} />
        <Metric label="Pending tx" value={summary.pending_tx_count} />
        <Metric label="Flagged / suspicious" value={summary.suspicious_tx_count} highlight={summary.suspicious_tx_count > 0} />
        <Metric label="Commission today" value={`${fmt(summary.commission_today)} ${summary.currency}`} />
      </div>
      {summary.ledger_valid != null && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Ledger chain</CardTitle>
          </CardHeader>
          <CardContent>
            <Badge variant={summary.ledger_valid ? 'default' : 'destructive'}>
              {summary.ledger_valid ? 'Hash chain valid' : 'Integrity issue detected'}
            </Badge>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function Metric({
  label,
  value,
  highlight,
}: {
  label: string;
  value: React.ReactNode;
  highlight?: boolean;
}) {
  return (
    <div className={`rounded-md border p-3 ${highlight ? 'border-red-300 bg-red-50/50 dark:bg-red-950/20' : ''}`}>
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="text-sm font-semibold mt-0.5">{value}</p>
    </div>
  );
}
