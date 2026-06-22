'use client';

import type { OpsKpiData } from '@/lib/opsTypes';

function formatMoney(value: number | string | undefined, currency = 'MWK'): string {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(n);
}

function formatNum(value: number | string | undefined): string {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n)) return '—';
  return new Intl.NumberFormat('en-US').format(n);
}

type KpiCell = { label: string; value: string; sub?: string };

interface OpsKpiGridProps {
  data: OpsKpiData;
}

export function OpsKpiGrid({ data }: OpsKpiGridProps) {
  const { stats, companyProfile, volumeHistory } = data;

  const lastMonth = volumeHistory?.[volumeHistory.length - 1];
  const prevMonth = volumeHistory?.[volumeHistory.length - 2];
  const volumeTrend =
    prevMonth && Number(prevMonth.total) > 0
      ? (((Number(lastMonth?.total ?? 0) - Number(prevMonth.total)) / Number(prevMonth.total)) * 100).toFixed(1)
      : null;

  const cells: KpiCell[] = [
    { label: 'Revenue today', value: formatMoney(stats.revenue_today ?? stats.total_fees) },
    { label: 'Revenue this month', value: formatMoney(stats.revenue_month) },
    { label: 'Revenue this year', value: formatMoney(stats.revenue_year) },
    { label: 'Active customers', value: formatNum(stats.active_customers ?? companyProfile?.users.active) },
    {
      label: 'New customers',
      value: formatNum(stats.new_customers_today),
      sub: `Week: ${formatNum(stats.new_customers_week)} · Month: ${formatNum(stats.new_customers_month)}`,
    },
    { label: 'Deposit volume (today)', value: formatMoney(stats.deposit_volume_today) },
    { label: 'Withdrawal volume (today)', value: formatMoney(stats.withdrawal_volume_today) },
    {
      label: 'Transactions today',
      value: formatNum(stats.transactions_today ?? companyProfile?.transactions.last_24h),
    },
    {
      label: 'Commission / fees (all time)',
      value: formatMoney(stats.total_fees),
    },
    {
      label: 'Volume trend (month)',
      value: volumeTrend ? `${volumeTrend}%` : '—',
      sub: lastMonth ? `Current month: ${formatMoney(lastMonth.total)}` : undefined,
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
      {cells.map((cell) => (
        <div key={cell.label} className="rounded-lg border p-3">
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{cell.label}</p>
          <p className="text-xl font-semibold tabular-nums mt-1">{cell.value}</p>
          {cell.sub ? <p className="text-[11px] text-muted-foreground mt-0.5">{cell.sub}</p> : null}
        </div>
      ))}
    </div>
  );
}
