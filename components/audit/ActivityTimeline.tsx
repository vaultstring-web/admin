'use client';

import { useState } from 'react';
import { ChevronDown, ChevronRight, Shield, CreditCard, UserCog, AlertTriangle, Clock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/enterprise/EmptyState';
import { actorInitials, categoryLabel } from '@/lib/mappers/audit';
import type { TimelineEventView } from '@/components/customers/types';
import { StateDiffView } from './StateDiffView';
import { ForensicDetailPanel } from './ForensicDetailPanel';

interface ActivityTimelineProps {
  events: TimelineEventView[];
  customerName?: string;
  customerEmail?: string;
  emptyMessage?: string;
}

function categoryIcon(category: string) {
  switch (category) {
    case 'security':
      return Shield;
    case 'transaction':
      return CreditCard;
    case 'wallet':
      return CreditCard;
    case 'admin_action':
      return UserCog;
    default:
      return AlertTriangle;
  }
}

function EventRow({ event, customerName }: { event: TimelineEventView; customerName?: string }) {
  const [expanded, setExpanded] = useState(false);
  const Icon = categoryIcon(event.category);
  const initials = actorInitials(event.actorName, event.actorEmail);
  const hasForensic = Boolean(
    event.requestId || event.ipAddress || event.traceHash || event.oldValues || event.newValues
  );

  return (
    <li className="relative pl-8 pb-6 last:pb-0">
      <div className="absolute left-3 top-1 bottom-0 w-px bg-border last:hidden" />
      <div className="absolute left-0 top-1 flex h-6 w-6 items-center justify-center rounded-full border bg-background">
        <Icon className="h-3 w-3 text-muted-foreground" />
      </div>

      <div className="rounded-lg border p-3 hover:bg-muted/20 transition-colors">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-semibold">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="text-[10px]">
                  {categoryLabel(event.category)}
                </Badge>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {new Date(event.timestamp).toLocaleString()}
                </span>
              </div>
              <p className="mt-1 text-sm font-medium">{event.description}</p>
              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                <span>
                  <span className="font-medium text-foreground/70">Actor:</span> {event.actorName}
                  {event.actorEmail && event.actorEmail !== event.actorName ? ` (${event.actorEmail})` : ''}
                </span>
                {customerName && event.category !== 'admin_action' && (
                  <span>
                    <span className="font-medium text-foreground/70">Customer:</span> {customerName}
                  </span>
                )}
                {event.ipAddress && (
                  <span>
                    <span className="font-medium text-foreground/70">IP:</span> {event.ipAddress}
                    {event.deviceLabel ? ` · ${event.deviceLabel}` : ''}
                  </span>
                )}
              </div>
            </div>
          </div>
          {hasForensic && (
            <button
              type="button"
              className="shrink-0 rounded p-1 hover:bg-muted"
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
              aria-label="Toggle forensic details"
            >
              {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </button>
          )}
        </div>

        {expanded && (
          <div className="mt-3 space-y-3 border-t pt-3">
            <StateDiffView oldValues={event.oldValues} newValues={event.newValues} />
            <ForensicDetailPanel event={event} />
          </div>
        )}
      </div>
    </li>
  );
}

export function ActivityTimeline({
  events,
  customerName,
  customerEmail,
  emptyMessage = 'No activity recorded for this customer.',
}: ActivityTimelineProps) {
  const sorted = [...events].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  if (sorted.length === 0) {
    return (
      <EmptyState
        icon={Clock}
        title={emptyMessage}
        className="rounded-lg border border-dashed py-10"
      />
    );
  }

  return (
    <ol className="space-y-0">
      {sorted.map((event) => (
        <EventRow
          key={event.id}
          event={event}
          customerName={customerName || customerEmail}
        />
      ))}
    </ol>
  );
}
