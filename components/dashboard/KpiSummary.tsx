import React from 'react';
import { DashboardData } from './types';
import { ArrowUpRight, ArrowDownRight, Users, CreditCard, Activity, Globe } from 'lucide-react';

interface KpiSummaryProps {
  data: DashboardData;
}

const StatItem: React.FC<{
  label: string;
  value: string;
  trend: number;
  icon: React.ReactNode;
  sublabel?: string;
}> = ({ label, value, trend, icon, sublabel }) => {
  const isPositive = trend >= 0;

  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="vs-icon-circle">
          {React.cloneElement(icon as React.ReactElement, { size: 16 })}
        </div>
        <span
          className={`vs-trend-chip ${isPositive ? 'vs-trend-chip-up' : 'vs-trend-chip-down'}`}
        >
          {isPositive ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
          {Math.abs(trend).toFixed(0)}%
        </span>
      </div>
      <div className="space-y-0.5">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-2xl font-semibold tabular-nums tracking-tight text-foreground">
          {value}
        </p>
        {sublabel ? <p className="text-xs text-muted-foreground">{sublabel}</p> : null}
      </div>
    </div>
  );
};

export const KpiSummary: React.FC<KpiSummaryProps> = ({ data }) => {
  const formatCurrency = (val: number, curr: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: curr,
      maximumFractionDigits: 0,
    }).format(val);
  };

  const formatNumber = (val: number) => new Intl.NumberFormat('en-US').format(val);

  const totalUsers = data.users.customers.current + data.users.merchants.current;
  const merchantRatio = totalUsers > 0 ? (data.users.merchants.current / totalUsers) * 100 : 0;

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
      <div className="vs-stat-card">
        <StatItem
          label="Transactions"
          value={formatNumber(data.transactions.current)}
          trend={data.transactions.trend}
          icon={<Activity />}
          sublabel="All-time count"
        />
      </div>

      <div className="vs-stat-card">
        <div className="flex h-full flex-col justify-between gap-3">
          <StatItem
            label="Customers & merchants"
            value={formatNumber(totalUsers)}
            trend={data.users.customers.trend}
            icon={<Users />}
          />
          <div>
            <div className="vs-progress-track">
              <div className="flex h-full">
                <div className="h-full bg-primary/60" style={{ width: `${100 - merchantRatio}%` }} />
                <div className="h-full bg-primary" style={{ width: `${merchantRatio}%` }} />
              </div>
            </div>
            <div className="mt-1.5 flex justify-between text-[10px] text-muted-foreground">
              <span>Customers</span>
              <span>Merchants</span>
            </div>
          </div>
        </div>
      </div>

      <div className="vs-stat-card">
        <StatItem
          label="Fee revenue"
          value={formatCurrency(data.earnings.total, data.earnings.currency)}
          trend={data.earnings.trend}
          icon={<CreditCard />}
          sublabel="Transaction fees"
        />
      </div>

      <div className="vs-stat-card">
        <StatItem
          label="MWK volume"
          value={formatCurrency(data.volume.mwk.current, 'MWK')}
          trend={data.volume.mwk.trend}
          icon={<CreditCard />}
          sublabel="Settlement volume"
        />
      </div>

      <div className="vs-stat-card md:col-span-2 lg:col-span-1">
        <StatItem
          label="CNY cross-border"
          value={formatCurrency(data.volume.cny.current, 'CNY')}
          trend={data.volume.cny.trend}
          icon={<Globe />}
          sublabel={
            data.forex.status === 'Live'
              ? `Rate: 1 MWK = ${data.forex.rate} CNY`
              : 'FX rate unavailable'
          }
        />
      </div>
    </div>
  );
};
