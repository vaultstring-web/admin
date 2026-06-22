'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { TreasuryOverview } from '@/lib/api';

interface CompanyWalletPanelProps {
  overview: TreasuryOverview | null;
  loading?: boolean;
}

export function CompanyWalletPanel({ overview, loading }: CompanyWalletPanelProps) {
  if (loading) {
    return (
      <Card>
        <CardContent className="pt-6 text-sm text-muted-foreground">Loading company wallets…</CardContent>
      </Card>
    );
  }

  const wallets = overview?.wallets || [];

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Company wallet balances</CardTitle>
      </CardHeader>
      <CardContent>
        {wallets.length === 0 ? (
          <p className="text-sm text-muted-foreground">Treasury fee collector not configured.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {wallets.map((w) => (
              <div key={w.wallet_id} className="rounded-lg border p-3 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">{w.currency}</span>
                  <span className="text-[11px] text-muted-foreground font-mono">{w.wallet_id.slice(0, 8)}…</span>
                </div>
                <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                  <div>
                    <dt className="text-muted-foreground">Available</dt>
                    <dd className="font-mono font-medium">{String(w.available_balance)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Reserved</dt>
                    <dd className="font-mono">{String(w.reserved_balance ?? w.pending_balance ?? '0')}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Ledger</dt>
                    <dd className="font-mono">{String(w.ledger_balance ?? '—')}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Address</dt>
                    <dd className="font-mono truncate" title={w.wallet_address}>
                      {w.wallet_address ? w.wallet_address.slice(0, 10) + '…' : '—'}
                    </dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>
        )}
        {overview?.today && (
          <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3 text-sm border-t pt-4">
            <div>
              <p className="text-muted-foreground text-xs">Deposits in today</p>
              <p className="font-semibold">{overview.today.deposits_in}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Withdrawals out today</p>
              <p className="font-semibold">{overview.today.withdrawals_out}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Pending withdrawals</p>
              <p className="font-semibold">{overview.today.pending_withdrawals}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Fees today</p>
              <p className="font-semibold">
                {(overview.today.fees_by_currency || [])
                  .map((f) => `${f.total_fees} ${f.currency}`)
                  .join(', ') || '—'}
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
