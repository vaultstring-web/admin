'use client';

import { Copy } from 'lucide-react';
import { toast } from 'sonner';
import type { TimelineEventView } from '@/components/customers/types';

interface ForensicDetailPanelProps {
  event: TimelineEventView;
}

function CopyField({ label, value }: { label: string; value?: string }) {
  if (!value) return null;

  return (
    <div>
      <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-1 flex items-center gap-2">
        <code className="text-xs font-mono break-all">{value}</code>
        <button
          type="button"
          className="shrink-0 rounded p-1 hover:bg-muted"
          onClick={() => {
            void navigator.clipboard.writeText(value);
            toast.success('Copied to clipboard');
          }}
          aria-label={`Copy ${label}`}
        >
          <Copy className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}

export function ForensicDetailPanel({ event }: ForensicDetailPanelProps) {
  return (
    <div className="rounded-md border p-4 space-y-3 text-sm">
      <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Forensic context</div>
      <div className="grid gap-3 md:grid-cols-2">
        <CopyField label="Request ID" value={event.requestId} />
        <CopyField label="Trace hash" value={event.traceHash} />
        <CopyField label="Previous trace hash" value={event.tracePrevHash} />
        <CopyField label="IP address" value={event.ipAddress} />
        <div className="md:col-span-2">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">User agent</div>
          <p className="mt-1 text-xs text-muted-foreground break-words">{event.userAgent || '—'}</p>
        </div>
        {event.deviceLabel && (
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Device</div>
            <p className="mt-1 text-xs">{event.deviceLabel}</p>
          </div>
        )}
        {event.geo && (
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Location</div>
            <p className="mt-1 text-xs">{event.geo}</p>
          </div>
        )}
      </div>
    </div>
  );
}
