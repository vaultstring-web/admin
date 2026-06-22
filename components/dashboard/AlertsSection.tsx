import React from 'react';
import { Bell, Clock, CheckCircle2 } from 'lucide-react';
import type { Alert } from './types';
import { EmptyState } from '@/components/enterprise/EmptyState';

interface AlertsSectionProps {
  alerts: Alert[];
}

const severityAccent = {
  Critical: 'vs-alert-critical',
  Warning: 'vs-alert-warning',
  Info: 'vs-alert-info',
} as const;

const severityPill = {
  Critical: 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400',
  Warning: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400',
  Info: 'bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400',
} as const;

export const AlertsSection = ({ alerts = [] }: AlertsSectionProps) => {
  return (
    <div className="vs-data-card flex flex-1 flex-col p-5">
      <div className="mb-4 flex items-center justify-between border-b border-border/60 pb-3">
        <div>
          <h3 className="vs-section-title">Priority alerts</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {alerts.length} operational events in the latest window
          </p>
        </div>
        <Bell className="h-4 w-4 text-muted-foreground" />
      </div>

      <div className="flex max-h-80 flex-col gap-2 overflow-y-auto pr-1">
        {alerts.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="No active alerts"
            description="The queue is clear for now."
          />
        ) : (
          alerts.map((alert) => (
            <div
              key={alert.id}
              className={`vs-alert-row ${severityAccent[alert.severity]}`}
            >
              <div className="mb-1 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-foreground">{alert.category}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide ${severityPill[alert.severity]}`}
                  >
                    {alert.severity}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Clock size={12} />
                  {new Date(alert.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </div>
              </div>
              <p className="text-sm leading-5 text-foreground/90">{alert.message}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
