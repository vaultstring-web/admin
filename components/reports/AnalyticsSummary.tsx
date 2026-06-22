'use client';

import { TrendingUp, TrendingDown, Users, Currency, CreditCard, Building2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { SystemMetrics } from '@/lib/api';

interface AnalyticsSummaryProps {
  metrics?: SystemMetrics;
}

export const AnalyticsSummary = ({ metrics: systemMetrics }: AnalyticsSummaryProps = {}) => {
  const metrics = [
    {
      title: 'Transaction Volume',
      value: `${(systemMetrics?.total_volume || 0).toLocaleString()}`,
      change: 'Live',
      trendingUp: null,
      icon: CreditCard,
      color: 'text-emerald-500',
    },
    {
      title: 'Active Users',
      value: `${(systemMetrics?.active_users || 0).toLocaleString()}`,
      change: 'Live',
      trendingUp: null,
      icon: Users,
      color: 'text-blue-500',
    },
    {
      title: 'Total Transactions',
      value: `${(systemMetrics?.total_transactions || 0).toLocaleString()}`,
      change: 'Live',
      trendingUp: null,
      icon: Currency,
      color: 'text-primary',
    },
    {
      title: 'Total Users',
      value: `${(systemMetrics?.total_users || 0).toLocaleString()}`,
      change: 'Live',
      trendingUp: null,
      icon: Building2,
      color: 'text-violet-500',
    }
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 px-1">
      {metrics.map((metric, index) => (
        <div 
          key={index}
          className="group relative overflow-hidden rounded-4xl border border-border/50 bg-card p-6 transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:hover:shadow-[0_8px_30px_rgb(0,0,0,0.2)]"
        >
          {/* Background Accent */}
          <div className="absolute -right-4 -top-4 h-24 w-24 opacity-[0.03] transition-opacity group-hover:opacity-[0.08]">
            <metric.icon className="h-full w-full" />
          </div>

          <div className="relative z-10 space-y-4">
            <div className="flex items-center justify-between">
              <div className={cn("p-2 rounded-xl bg-muted/50 transition-colors group-hover:bg-background", metric.color)}>
                <metric.icon className="h-4 w-4" />
              </div>
              <div className={cn(
                "flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold tracking-tight",
                metric.trendingUp === true
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" 
                  : metric.trendingUp === false
                  ? "bg-red-500/10 text-red-600 dark:text-red-400"
                  : "bg-blue-500/10 text-blue-600 dark:text-blue-400"
              )}>
                {metric.trendingUp === true ? <TrendingUp className="h-3 w-3" /> : metric.trendingUp === false ? <TrendingDown className="h-3 w-3" /> : null}
                {metric.change}
              </div>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground/60">
                {metric.title}
              </p>
              <div className="mt-1 flex items-baseline gap-2">
                <h3 className="text-2xl font-semibold tracking-tighter text-foreground">
                  {metric.value}
                </h3>
              </div>
              <p className="mt-1 text-[10px] font-medium text-muted-foreground/40 italic">Live backend metric</p>
            </div>
          </div>
          
          {/* Subtle Bottom Highlight line */}
          <div className={cn(
            "absolute bottom-0 left-0 h-1 w-0 transition-all duration-500 group-hover:w-full opacity-40",
            metric.color.replace('text', 'bg')
          )} />
        </div>
      ))}
    </div>
  );
};
