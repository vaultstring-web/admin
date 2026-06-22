'use client';

import Link from 'next/link';
import { ArrowUpRight, TrendingUp } from 'lucide-react';
import type { SystemStats, CompanyProfileResponse, TransactionVolume } from '@/lib/api';
import { ROUTES } from '@/lib/constants';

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

type BusinessCommandHeaderProps = {
  stats: SystemStats;
  companyProfile?: CompanyProfileResponse;
  volumeHistory?: TransactionVolume[];
};

type MoneyTile = {
  label: string;
  value: string;
  href: string;
  sub?: string;
};

export function BusinessCommandHeader({ stats, companyProfile, volumeHistory }: BusinessCommandHeaderProps) {
  const lastMonth = volumeHistory?.[volumeHistory.length - 1];
  const prevMonth = volumeHistory?.[volumeHistory.length - 2];
  const volumeTrend =
    prevMonth && Number(prevMonth.total) > 0
      ? (((Number(lastMonth?.total ?? 0) - Number(prevMonth.total)) / Number(prevMonth.total)) * 100).toFixed(1)
      : null;

  const tiles: MoneyTile[] = [
    {
      label: 'Revenue today',
      value: formatMoney(stats.revenue_today ?? stats.total_fees),
      href: ROUTES.TREASURY,
      sub: 'Fees & commission',
    },
    {
      label: 'Volume today',
      value: formatMoney(Number(stats.deposit_volume_today ?? 0) + Number(stats.withdrawal_volume_today ?? 0)),
      href: ROUTES.TRANSACTIONS,
      sub: `Deposits ${formatMoney(stats.deposit_volume_today)} · Withdrawals ${formatMoney(stats.withdrawal_volume_today)}`,
    },
    {
      label: 'Transactions today',
      value: formatNum(stats.transactions_today ?? companyProfile?.transactions.last_24h),
      href: ROUTES.TRANSACTIONS,
    },
    {
      label: 'Active customers',
      value: formatNum(stats.active_customers ?? companyProfile?.users.active),
      href: ROUTES.USERS,
      sub: `+${formatNum(stats.new_customers_today)} today`,
    },
  ];

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Business command</h2>
        {volumeTrend ? (
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <TrendingUp className="h-3.5 w-3.5" />
            Volume {volumeTrend}% vs prior month
          </span>
        ) : null}
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {tiles.map((tile) => (
          <Link
            key={tile.label}
            href={tile.href}
            className="group rounded-xl border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-muted/20"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{tile.label}</p>
              <ArrowUpRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <p className="mt-2 text-2xl lg:text-3xl font-semibold tabular-nums tracking-tight">{tile.value}</p>
            {tile.sub ? <p className="mt-1 text-[11px] text-muted-foreground truncate">{tile.sub}</p> : null}
          </Link>
        ))}
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Link href={ROUTES.TREASURY} className="rounded-lg border p-3 hover:bg-muted/20">
          <p className="text-[10px] uppercase text-muted-foreground">Revenue (month)</p>
          <p className="text-lg font-semibold tabular-nums">{formatMoney(stats.revenue_month)}</p>
        </Link>
        <Link href={ROUTES.TREASURY} className="rounded-lg border p-3 hover:bg-muted/20">
          <p className="text-[10px] uppercase text-muted-foreground">Revenue (year)</p>
          <p className="text-lg font-semibold tabular-nums">{formatMoney(stats.revenue_year)}</p>
        </Link>
        <Link href={ROUTES.APPROVALS} className="rounded-lg border p-3 hover:bg-muted/20">
          <p className="text-[10px] uppercase text-muted-foreground">Pending approvals</p>
          <p className="text-lg font-semibold tabular-nums">{formatNum(stats.pending_approvals)}</p>
        </Link>
        <Link href={ROUTES.COMPLIANCE} className="rounded-lg border p-3 hover:bg-muted/20">
          <p className="text-[10px] uppercase text-muted-foreground">Open cases / AML</p>
          <p className="text-lg font-semibold tabular-nums">{formatNum(stats.open_cases)}</p>
        </Link>
      </div>
    </section>
  );
}
