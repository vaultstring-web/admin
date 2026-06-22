import React from 'react';
import { ShieldCheck, Zap, AlertTriangle, Activity } from 'lucide-react';
import type { DashboardData } from './types';

interface SystemHealthProps {
  data: DashboardData;
}

interface HealthMetricProps {
  label: string;
  value: string;
  status: 'success' | 'warning' | 'error';
  progress?: number;
}

const dotColor = {
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  error: 'bg-red-500',
} as const;

const progressColor = {
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  error: 'bg-red-500',
} as const;

const HealthMetric = ({ label, value, status, progress = 100 }: HealthMetricProps) => {
  return (
    <div className="rounded-lg border border-border/60 bg-card px-4 py-3">
      <div className="mb-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className={`vs-status-dot ${dotColor[status]}`} />
          <p className="text-xs text-muted-foreground">{label}</p>
        </div>
        <p className="font-mono text-sm font-semibold tabular-nums text-foreground">{value}</p>
      </div>
      <div className="vs-progress-track">
        <div
          className={`h-full rounded-full transition-all ${progressColor[status]}`}
          style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
        />
      </div>
    </div>
  );
};

export const SystemHealth = ({ data }: SystemHealthProps) => {
  const latencyStatus = data.health.avgLatencyMs > 200 ? 'warning' : 'success';
  const errorStatus = data.health.errorRate > 0.1 ? 'error' : 'success';

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div className="vs-data-card p-5 lg:col-span-1">
        <div className="mb-4 flex items-center gap-2 border-b border-border/60 pb-3">
          <Activity size={16} className="text-muted-foreground" />
          <h3 className="vs-section-title normal-case tracking-normal">System vitals</h3>
        </div>

        <div className="flex flex-col gap-2.5">
          <HealthMetric
            label="Network uptime (24h)"
            value={`${data.health.uptime24h}%`}
            status="success"
            progress={data.health.uptime24h}
          />
          <HealthMetric
            label="Service latency"
            value={`${Math.round(data.health.avgLatencyMs)} ms`}
            status={latencyStatus}
            progress={Math.max(0, 100 - data.health.avgLatencyMs / 5)}
          />
          <HealthMetric
            label="Incident rate"
            value={`${data.health.errorRate.toFixed(2)}%`}
            status={errorStatus}
            progress={Math.max(0, 100 - data.health.errorRate * 10)}
          />

          <div className="mt-1 rounded-lg border border-border/60 bg-muted/30 p-4">
            <div className="mb-2 flex items-end justify-between">
              <span className="text-xs text-muted-foreground">30-day uptime</span>
              <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
                {data.health.uptime30d}%
              </span>
            </div>
            <div className="flex h-2 gap-0.5">
              {Array.from({ length: 30 }).map((_, i) => (
                <div
                  key={i}
                  className={`flex-1 rounded-sm ${
                    i === 28 ? 'bg-amber-400' : 'bg-emerald-500'
                  } ${i > 20 ? 'opacity-100' : 'opacity-35'}`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="vs-data-card p-5 lg:col-span-1">
        <div className="mb-4 flex items-center justify-between border-b border-border/60 pb-3">
          <h3 className="vs-section-title normal-case tracking-normal">Traffic telemetry</h3>
          <span className="text-xs text-muted-foreground">Live snapshot</span>
        </div>
        <div className="space-y-2 text-sm">
          {[
            {
              icon: Zap,
              label: 'Processing latency',
              value: `${Math.round(data.health.processingLatencyMs)} ms`,
            },
            {
              icon: ShieldCheck,
              label: 'Average service latency',
              value: `${Math.round(data.health.avgLatencyMs)} ms`,
            },
            {
              icon: AlertTriangle,
              label: 'Error / risk ratio',
              value: `${data.health.errorRate.toFixed(2)}%`,
            },
          ].map(({ icon: Icon, label, value }) => (
            <div
              key={label}
              className="flex items-center justify-between rounded-lg border border-border/60 px-3 py-2.5"
            >
              <div className="flex items-center gap-2 text-muted-foreground">
                <Icon className="h-3.5 w-3.5" />
                <span className="text-xs">{label}</span>
              </div>
              <span className="font-mono text-sm font-semibold tabular-nums text-foreground">
                {value}
              </span>
            </div>
          ))}
          <p className="pt-1 text-xs text-muted-foreground">
            Historical per-minute telemetry chart is hidden until a backend timeseries endpoint is
            available.
          </p>
        </div>
      </div>
    </div>
  );
};
