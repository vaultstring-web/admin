'use client';

import { AlertCircle, CheckCircle, Clock, BarChart3, Banknote } from 'lucide-react';
import { cn } from '@/lib/utils';

export type TransactionStatsTotals = {
  total?: number;
  flagged?: number;
  completed?: number;
  pending?: number;
  volume?: number;
  fees?: number;
};

interface TransactionStatsProps {
  totals: TransactionStatsTotals;
  compact?: boolean;
}

export function TransactionStats({ totals, compact = true }: TransactionStatsProps) {
  const items = [
    {
      label: 'Total',
      value: totals.total ?? 0,
      icon: BarChart3,
      tone: 'text-blue-600 bg-blue-50 dark:bg-blue-500/10 dark:text-blue-400',
    },
    {
      label: 'Flagged',
      value: totals.flagged ?? 0,
      icon: AlertCircle,
      tone: 'text-rose-600 bg-rose-50 dark:bg-rose-500/10 dark:text-rose-400',
      alert: (totals.flagged ?? 0) > 0,
    },
    {
      label: 'Completed',
      value: totals.completed ?? 0,
      icon: CheckCircle,
      tone: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10 dark:text-emerald-400',
    },
    {
      label: 'Pending',
      value: totals.pending ?? 0,
      icon: Clock,
      tone: 'text-amber-600 bg-amber-50 dark:bg-amber-500/10 dark:text-amber-400',
    },
    {
      label: 'Volume (MK)',
      value: totals.volume ?? 0,
      icon: Banknote,
      tone: 'text-violet-600 bg-violet-50 dark:bg-violet-500/10 dark:text-violet-400',
      currency: true,
    },
    {
      label: 'Fees (MK)',
      value: totals.fees ?? 0,
      icon: Banknote,
      tone: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10 dark:text-emerald-400',
      currency: true,
    },
  ];

  return (
    <div
      className={cn(
        'grid gap-2',
        compact ? 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-6' : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4'
      )}
    >
      {items.map((item) => (
        <div
          key={item.label}
          className={cn(
            'vs-stat-card flex items-center justify-between gap-2 px-3 py-2.5',
            compact && 'min-h-0'
          )}
        >
          <div className="min-w-0">
            <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              {item.label}
            </p>
            <p
              className={cn(
                'truncate text-lg font-semibold tabular-nums leading-tight',
                item.alert && 'text-rose-600 dark:text-rose-400'
              )}
            >
              {item.currency
                ? (item.value ?? 0).toLocaleString(undefined, {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 0,
                  })
                : (item.value ?? 0).toLocaleString()}
            </p>
          </div>
          <div className={cn('shrink-0 rounded-md p-1.5', item.tone)}>
            <item.icon size={14} strokeWidth={2.5} />
          </div>
        </div>
      ))}
    </div>
  );
}
