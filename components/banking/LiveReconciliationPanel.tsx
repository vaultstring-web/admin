'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { getReconciliationSummary, type ReconciliationSummary } from '@/lib/api';

export function LiveReconciliationPanel() {
  const [data, setData] = useState<ReconciliationSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getReconciliationSummary().then((res) => {
      if (res.error) setError(res.error);
      else setData(res.data || null);
    });
  }, []);

  if (error) {
    return (
      <Card>
        <CardContent className="pt-6 text-sm text-destructive">{error}</CardContent>
      </Card>
    );
  }

  if (!data) {
    return (
      <Card>
        <CardContent className="pt-6 text-sm text-muted-foreground">Loading reconciliation…</CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Treasury reconciliation</CardTitle>
        <CardDescription>Ledger vs wallet balances and settlement posture</CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
        <div>
          <p className="text-muted-foreground">Wallet mismatches</p>
          <p className="text-2xl font-semibold tabular-nums">{data.wallet_mismatches}</p>
        </div>
        <div>
          <p className="text-muted-foreground">Unsettled txs</p>
          <p className="text-2xl font-semibold tabular-nums">{data.unsettled_count}</p>
        </div>
        <div>
          <p className="text-muted-foreground">Pending dual approvals</p>
          <p className="text-2xl font-semibold tabular-nums">{data.pending_approval_count}</p>
        </div>
        <div>
          <p className="text-muted-foreground">Open AML alerts</p>
          <p className="text-2xl font-semibold tabular-nums">{data.open_risk_alerts}</p>
        </div>
        <div className="col-span-2 md:col-span-4 border-t pt-4">
          <p className="text-muted-foreground mb-2">Today&apos;s settlements</p>
          <div className="flex gap-6">
            <span>Completed: {data.daily_settlement.completed_today}</span>
            <span>Failed: {data.daily_settlement.failed_today}</span>
            <span>Pending: {data.daily_settlement.pending_today}</span>
            <span>Volume: {data.daily_settlement.volume_today}</span>
          </div>
        </div>
        {data.mismatch_samples && data.mismatch_samples.length > 0 && (
          <div className="col-span-2 md:col-span-4">
            <p className="text-muted-foreground mb-2">Top mismatches</p>
            <ul className="text-xs font-mono space-y-1">
              {data.mismatch_samples.map((m) => (
                <li key={m.wallet_id}>
                  {m.currency}: available {m.available_balance} vs ledger {m.ledger_balance} (Δ {m.difference})
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
