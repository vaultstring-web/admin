import { apiFetch, type ApiResponse } from '@/lib/api';
import { formatDecimalField, isRecord, pickArray, pickTotal } from '@/lib/api-payload';
import type {
  SecurityEvent,
  BlocklistEntry,
  SystemHealthMetric,
  RiskConfig,
  RiskStatus,
  RiskUsageMetrics,
  SecuritySeverity,
  SecurityStatus,
} from '@/components/security/types';

export type SecurityEventsFilters = {
  type?: string;
  severity?: string;
  status?: string;
  user_id?: string;
  ip?: string;
  q?: string;
};

const VALID_SEVERITIES = new Set<SecuritySeverity>(['low', 'medium', 'high', 'critical']);
const VALID_STATUSES = new Set<SecurityStatus>(['open', 'investigating', 'resolved', 'false_positive']);

function normalizeSecurityEvent(raw: unknown): SecurityEvent | null {
  if (!isRecord(raw)) return null;
  const id = String(raw.id ?? '').trim();
  if (!id) return null;
  const type = String(raw.type ?? raw.event_type ?? 'unknown');
  const severityRaw = String(raw.severity ?? 'low').toLowerCase();
  const statusRaw = String(raw.status ?? 'open').toLowerCase();
  const severity = (VALID_SEVERITIES.has(severityRaw as SecuritySeverity)
    ? severityRaw
    : 'low') as SecuritySeverity;
  const status = (VALID_STATUSES.has(statusRaw as SecurityStatus)
    ? statusRaw
    : 'open') as SecurityStatus;
  return {
    id,
    type,
    event_type: type as SecurityEvent['event_type'],
    severity,
    status,
    user_id: raw.user_id != null ? String(raw.user_id) : undefined,
    user_email: raw.user_email != null ? String(raw.user_email) : undefined,
    ip_address: raw.ip_address != null ? String(raw.ip_address) : undefined,
    details: isRecord(raw.details) ? raw.details : undefined,
    metadata: isRecord(raw.metadata) ? raw.metadata : undefined,
    created_at: String(raw.created_at ?? new Date(0).toISOString()),
    resolved_at: raw.resolved_at != null ? String(raw.resolved_at) : undefined,
    resolved_by: raw.resolved_by != null ? String(raw.resolved_by) : undefined,
  };
}

function normalizeSecurityEventsPayload(body: unknown): { events: SecurityEvent[]; total: number } {
  const raw = pickArray(body, ['events', 'items']);
  const events = raw
    .map((row) => normalizeSecurityEvent(row))
    .filter((e): e is SecurityEvent => e !== null);
  return { events, total: pickTotal(body, events.length) };
}

function normalizeBlocklistPayload(body: unknown): BlocklistEntry[] {
  if (Array.isArray(body)) {
    return body as BlocklistEntry[];
  }
  if (!isRecord(body)) {
    return [];
  }
  const raw = Array.isArray(body.items)
    ? body.items
    : Array.isArray(body.blocklist)
      ? body.blocklist
      : Array.isArray(body.entries)
        ? body.entries
        : [];
  return raw as BlocklistEntry[];
}

function normalizeSystemHealthPayload(body: unknown): SystemHealthMetric[] {
  // Backend: GET /admin/security/health returns { items: [...], total, timestamp }.
  // Fallback: allow passing an already-normalized array.
  const rawItems = (() => {
    if (Array.isArray(body)) return body as unknown[];
    if (!isRecord(body)) return [];
    return Array.isArray(body.items) ? (body.items as unknown[]) : [];
  })();

  return rawItems.map((m) => {
    if (!isRecord(m)) return null;
    const metricName = (m.metric as unknown as string | undefined) ?? (m.metric_name as unknown as string | undefined) ?? '';
    return {
      metric: metricName,
      value: m.value as SystemHealthMetric["value"],
      status: (m.status as SystemHealthMetric["status"]) ?? 'healthy',
      trend: m.trend as SystemHealthMetric["trend"],
      change: m.change as SystemHealthMetric["change"],
    } as SystemHealthMetric;
  }).filter((x): x is SystemHealthMetric => x !== null);
}

export const SecurityService = {
  getEvents: async (
    limit = 10,
    offset = 0,
    filters: SecurityEventsFilters = {},
  ): Promise<ApiResponse<{ events: SecurityEvent[]; total: number }>> => {
    const params = new URLSearchParams({
      limit: String(limit),
      offset: String(offset),
    });
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') params.set(k, String(v));
    });
    const res = await apiFetch<unknown>(`/admin/security/events?${params.toString()}`);
    if (res.error || res.data === undefined) {
      return res as ApiResponse<{ events: SecurityEvent[]; total: number }>;
    }
    return { data: normalizeSecurityEventsPayload(res.data) };
  },

  updateEventStatus: async (id: string, status: string) => {
    return apiFetch(`/admin/security/events/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  getBlocklist: async (): Promise<ApiResponse<BlocklistEntry[]>> => {
    const res = await apiFetch<unknown>('/admin/security/blocklist');
    if (res.error || res.data === undefined) {
      return res as ApiResponse<BlocklistEntry[]>;
    }
    return { data: normalizeBlocklistPayload(res.data) };
  },

  addToBlocklist: async (entry: Partial<BlocklistEntry>) => {
    return apiFetch<BlocklistEntry>('/admin/security/blocklist', {
      method: 'POST',
      body: JSON.stringify(entry),
    });
  },

  removeFromBlocklist: async (id: string) => {
    return apiFetch(`/admin/security/blocklist/${id}`, {
      method: 'DELETE',
    });
  },

  getSystemHealth: async () => {
    const res = await apiFetch<unknown>('/admin/security/health');
    if (res.error || res.data === undefined) return res as ApiResponse<SystemHealthMetric[]>;
    return { data: normalizeSystemHealthPayload(res.data) };
  },

  getRiskConfig: async (): Promise<ApiResponse<RiskConfig>> => {
    const res = await apiFetch<unknown>('/admin/security/risk/config');
    if (res.error || res.data === undefined) return res as ApiResponse<RiskConfig>;
    if (!isRecord(res.data)) return { data: res.data as RiskConfig };
    return { data: res.data as RiskConfig };
  },

  getRiskStatus: async (): Promise<ApiResponse<RiskStatus>> => {
    const res = await apiFetch<unknown>('/admin/security/risk/status');
    if (res.error || res.data === undefined) return res as ApiResponse<RiskStatus>;
    if (!isRecord(res.data)) return { data: res.data as RiskStatus };
    return { data: res.data as RiskStatus };
  },

  updateRiskConfig: async (payload: Partial<RiskConfig> & { global_system_pause?: boolean }) => {
    // Backend expects POST for /admin/security/risk/config.
    return apiFetch<RiskStatus>('/admin/security/risk/config', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getRiskUsageMetrics: async (): Promise<ApiResponse<RiskUsageMetrics>> => {
    const res = await apiFetch<unknown>('/admin/risk/metrics');
    if (res.error || res.data === undefined) return res as ApiResponse<RiskUsageMetrics>;
    if (!isRecord(res.data)) return { data: res.data as RiskUsageMetrics };
    const m = res.data;
    const ratio =
      typeof m.daily_usage_ratio === 'number' && Number.isFinite(m.daily_usage_ratio)
        ? m.daily_usage_ratio
        : 0;
    return {
      data: {
        daily_volume: formatDecimalField(m.daily_volume),
        max_daily_limit: Number(m.max_daily_limit ?? 0),
        daily_usage_ratio: ratio,
        max_velocity_per_hour: Number(m.max_velocity_per_hour ?? 0),
        max_velocity_per_day: Number(m.max_velocity_per_day ?? 0),
        global_system_pause: Boolean(m.global_system_pause),
        circuit_breaker_open: Boolean(m.circuit_breaker_open),
        failure_count: Number(m.failure_count ?? 0),
        threshold: Number(m.threshold ?? 0),
        cool_off_users: Number(m.cool_off_users ?? 0),
      },
    };
  },
};
