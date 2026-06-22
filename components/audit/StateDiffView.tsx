'use client';

import { cn } from '@/lib/utils';

interface StateDiffViewProps {
  oldValues?: Record<string, unknown>;
  newValues?: Record<string, unknown>;
  className?: string;
}

function formatValue(v: unknown): string {
  if (v === null || v === undefined) return '—';
  if (typeof v === 'object') return JSON.stringify(v, null, 2);
  return String(v);
}

function DiffColumn({ label, values }: { label: string; values?: Record<string, unknown> }) {
  const entries = values ? Object.entries(values) : [];

  return (
    <div className="rounded-md border bg-muted/20 p-3">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">{label}</div>
      {entries.length === 0 ? (
        <p className="text-xs text-muted-foreground">No data recorded</p>
      ) : (
        <dl className="space-y-2">
          {entries.map(([key, value]) => (
            <div key={key}>
              <dt className="text-[10px] font-medium text-muted-foreground uppercase">{key.replace(/_/g, ' ')}</dt>
              <dd className="text-xs font-mono break-all mt-0.5">{formatValue(value)}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

export function StateDiffView({ oldValues, newValues, className }: StateDiffViewProps) {
  const hasOld = oldValues && Object.keys(oldValues).length > 0;
  const hasNew = newValues && Object.keys(newValues).length > 0;

  if (!hasOld && !hasNew) {
    return (
      <p className={cn('text-xs text-muted-foreground', className)}>No state change recorded for this event.</p>
    );
  }

  return (
    <div className={cn('grid gap-3 md:grid-cols-2', className)}>
      <DiffColumn label="Before" values={oldValues} />
      <DiffColumn label="After" values={newValues} />
    </div>
  );
}
