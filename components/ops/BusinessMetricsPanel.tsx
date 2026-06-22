'use client';

import dynamic from 'next/dynamic';
import type { SystemStats, EarningsReport, TransactionVolume, CompanyProfileResponse } from '@/lib/api';

const TransactionVolumeChart = dynamic(
  () => import('@/components/reports/TransactionVolumeChart').then((m) => m.TransactionVolumeChart),
  { ssr: false, loading: () => <div className="h-[320px] animate-pulse bg-muted/20 rounded-lg" /> }
);

function formatMoney(value: number | string | undefined): string {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n)) return '—';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'MWK', maximumFractionDigits: 0 }).format(n);
}

function formatNum(value: number | string | undefined): string {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n)) return '—';
  return new Intl.NumberFormat('en-US').format(n);
}

interface BusinessMetricsPanelProps {
  stats?: SystemStats | null;
  earnings?: EarningsReport[];
  volumeData?: TransactionVolume[];
  companyProfile?: CompanyProfileResponse | null;
}

export function BusinessMetricsPanel({
  stats,
  earnings = [],
  volumeData = [],
  companyProfile,
}: BusinessMetricsPanelProps) {
  const earningsTotal = earnings.reduce((s, r) => s + (r.total_earnings || 0), 0);
  const txByType = companyProfile?.fees_by_currency || [];

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold mb-3">Revenue breakdown</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-lg border p-4">
            <p className="text-xs text-muted-foreground">Today</p>
            <p className="text-2xl font-semibold tabular-nums">{formatMoney(stats?.revenue_today)}</p>
          </div>
          <div className="rounded-lg border p-4">
            <p className="text-xs text-muted-foreground">This month</p>
            <p className="text-2xl font-semibold tabular-nums">{formatMoney(stats?.revenue_month)}</p>
          </div>
          <div className="rounded-lg border p-4">
            <p className="text-xs text-muted-foreground">This year</p>
            <p className="text-2xl font-semibold tabular-nums">{formatMoney(stats?.revenue_year)}</p>
          </div>
        </div>
        {earningsTotal > 0 ? (
          <p className="text-xs text-muted-foreground mt-2">
            Reported earnings (selected period): {formatMoney(earningsTotal)}
          </p>
        ) : null}
      </div>

      <div>
        <h3 className="text-sm font-semibold mb-3">Volume metrics</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Deposits (today)</p>
            <p className="text-lg font-semibold tabular-nums">{formatMoney(stats?.deposit_volume_today)}</p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Withdrawals (today)</p>
            <p className="text-lg font-semibold tabular-nums">{formatMoney(stats?.withdrawal_volume_today)}</p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Total volume (all time)</p>
            <p className="text-lg font-semibold tabular-nums">{formatMoney(stats?.total_volume)}</p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Transactions today</p>
            <p className="text-lg font-semibold tabular-nums">{formatNum(stats?.transactions_today)}</p>
          </div>
        </div>
      </div>

      {txByType.length > 0 ? (
        <div>
          <h3 className="text-sm font-semibold mb-3">Fees by currency (product proxy)</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {txByType.map((row) => (
              <div key={row.currency} className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground">{row.currency}</p>
                <p className="text-lg font-semibold tabular-nums">{formatMoney(row.total_fee)}</p>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div>
        <h3 className="text-sm font-semibold mb-3">Customer growth (transaction volume)</h3>
        <TransactionVolumeChart data={volumeData} />
      </div>
    </div>
  );
}
