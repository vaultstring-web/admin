import type { UserTimelineEvent } from '@/lib/api';
import type { TimelineEventView } from '@/components/customers/types';

function asRecord(v: unknown): Record<string, unknown> | undefined {
  if (v && typeof v === 'object' && !Array.isArray(v)) {
    return v as Record<string, unknown>;
  }
  return undefined;
}

function str(v: unknown): string | undefined {
  if (typeof v === 'string' && v.trim()) return v;
  return undefined;
}

export function mapTimelineEvent(item: UserTimelineEvent): TimelineEventView {
  const forensic = item.forensic;
  const actor = forensic?.actor;
  const client = forensic?.client;
  const stateChange = forensic?.state_change;

  return {
    id: item.id,
    category: item.category,
    action: item.action,
    title: item.title || item.action.replace(/_/g, ' '),
    description: item.description || item.title || item.action.replace(/_/g, ' '),
    timestamp: item.timestamp,
    actorId: actor?.id || item.actor,
    actorEmail: actor?.email || (item.actor?.includes('@') ? item.actor : undefined),
    actorName: actor?.display_name || actor?.email || item.actor || 'System',
    actorType: actor?.type,
    ipAddress: client?.ip || str(item.metadata?.ip_address),
    userAgent: client?.user_agent || str(item.metadata?.user_agent),
    deviceLabel: client?.device_label,
    geo: client?.geo,
    requestId: forensic?.request_id,
    traceHash: forensic?.integrity?.trace_hash,
    tracePrevHash: forensic?.integrity?.trace_prev_hash,
    oldValues: stateChange?.old ?? asRecord(item.metadata?.old_values),
    newValues: stateChange?.new ?? asRecord(item.metadata?.new_values),
    metadata: item.metadata,
  };
}

export function mapTimelineEvents(items: UserTimelineEvent[]): TimelineEventView[] {
  return items.map(mapTimelineEvent);
}

export function deriveLoginStats(events: TimelineEventView[]) {
  const loginEvents = events.filter(
    (e) =>
      e.category === 'security' ||
      e.action === 'LOGIN_SUCCESS' ||
      e.action === 'LOGIN_FAILED'
  );

  const success = loginEvents.filter((e) => e.action === 'LOGIN_SUCCESS' || e.action.includes('login_success'));
  const failed = loginEvents.filter((e) => e.action === 'LOGIN_FAILED' || e.action.includes('login_failed') || e.action.includes('brute'));

  const ipSet = new Set<string>();
  loginEvents.forEach((e) => {
    if (e.ipAddress) ipSet.add(e.ipAddress);
  });

  const sortedSuccess = [...success].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  return {
    loginAttempts: success.length + failed.length,
    failedLoginAttempts: failed.length,
    lastLoginAt: sortedSuccess[0]?.timestamp,
    lastLoginIP: sortedSuccess[0]?.ipAddress,
    uniqueLoginIPs: ipSet.size || undefined,
  };
}

export function formatAuditDescription(action: string, description?: string, title?: string): string {
  if (description?.trim()) return description;
  if (title?.trim()) return title;
  return action.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
