'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import type { SecurityEvent } from './types';

type SecurityEventDetailProps = {
  event: SecurityEvent;
  canWrite?: boolean;
  onUpdateStatus?: (eventId: string, status: string) => void;
  onBlock?: (type: 'ip' | 'user', value: string, reason: string) => void;
  onCreateCase?: (event: SecurityEvent) => void;
};

export function SecurityEventDetail({
  event,
  canWrite,
  onUpdateStatus,
  onBlock,
  onCreateCase,
}: SecurityEventDetailProps) {
  const eventType = String(event.event_type || event.type || 'unknown').replace(/_/g, ' ');
  const ip = event.ip_address || '';
  const userId = event.user_id || '';

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label className="text-muted-foreground">Event type</Label>
          <p className="font-semibold capitalize">{eventType}</p>
        </div>
        <div>
          <Label className="text-muted-foreground">Severity</Label>
          <Badge variant={event.severity === 'critical' ? 'destructive' : 'secondary'}>
            {event.severity || 'low'}
          </Badge>
        </div>
        <div>
          <Label className="text-muted-foreground">Status</Label>
          <p className="capitalize">{String(event.status || 'open').replace(/_/g, ' ')}</p>
        </div>
        <div>
          <Label className="text-muted-foreground">Recorded</Label>
          <p>{event.created_at ? new Date(event.created_at).toLocaleString() : '—'}</p>
        </div>
      </div>

      <div className="rounded-lg border p-4 space-y-2">
        <Label className="text-muted-foreground">Target</Label>
        <p className="text-sm">{event.user_email || 'Unknown user'}</p>
        {userId && <p className="text-xs font-mono text-muted-foreground">User ID: {userId}</p>}
        {ip && <p className="text-xs font-mono text-muted-foreground">IP: {ip}</p>}
      </div>

      {event.details && (
        <div className="rounded-lg border p-4">
          <Label className="text-muted-foreground">Details</Label>
          <pre className="mt-2 text-xs whitespace-pre-wrap break-all">{JSON.stringify(event.details, null, 2)}</pre>
        </div>
      )}

      {canWrite && (
        <div className="flex flex-wrap gap-2 border-t pt-4">
          <Button size="sm" variant="secondary" onClick={() => onUpdateStatus?.(event.id, 'investigating')}>
            Investigate
          </Button>
          <Button size="sm" variant="outline" onClick={() => onUpdateStatus?.(event.id, 'resolved')}>
            Resolve
          </Button>
          <Button size="sm" variant="ghost" onClick={() => onUpdateStatus?.(event.id, 'false_positive')}>
            False positive
          </Button>
          <Button size="sm" onClick={() => onCreateCase?.(event)}>
            Open case
          </Button>
          {ip && (
            <Button
              size="sm"
              variant="destructive"
              onClick={() => onBlock?.('ip', ip, `Blocked from event ${event.id}`)}
            >
              Block IP
            </Button>
          )}
          {userId && (
            <Button
              size="sm"
              variant="destructive"
              onClick={() => onBlock?.('user', userId, `Blocked from event ${event.id}`)}
            >
              Block user
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
