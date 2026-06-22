import { ROUTES } from '@/lib/constants';
import type { SystemStats, RiskAlert, ServiceStatus } from '@/lib/api';
import type { AttentionItem } from '@/lib/opsTypes';

export type EnrichedRiskAlert = RiskAlert & {
  sender_name?: string;
  sender_email?: string;
  receiver_name?: string;
  receiver_email?: string;
};

function mapSeverity(score?: number, flagReason?: string): AttentionItem['severity'] {
  if ((score ?? 0) >= 80 || /fraud|breach|critical/i.test(flagReason || '')) return 'critical';
  if ((score ?? 0) >= 50) return 'warning';
  return 'info';
}

export function buildAttentionItems(
  riskAlerts: EnrichedRiskAlert[],
  stats: SystemStats,
  services: ServiceStatus[] = []
): AttentionItem[] {
  const items: AttentionItem[] = [];

  for (const alert of riskAlerts.slice(0, 6)) {
    const party = alert.sender_name || alert.sender_email || 'Unknown user';
    const reason = alert.flag_reason || alert.reason || 'Suspicious activity';
    items.push({
      id: `risk-${alert.id}`,
      severity: mapSeverity(alert.risk_score, reason),
      category: 'Risk',
      message: `Flagged: ${alert.reference || alert.id}`,
      subtitle: `${party} — ${reason}`,
      timestamp: alert.created_at,
      href: alert.sender_id
        ? ROUTES.USER_DETAIL(String(alert.sender_id))
        : `${ROUTES.TRANSACTIONS}?reference=${encodeURIComponent(alert.reference || '')}`,
    });
  }

  const queues = stats.approval_queues;
  if (queues) {
    if (queues.kyc > 0) {
      items.push({
        id: 'pending-kyc',
        severity: queues.kyc > 10 ? 'warning' : 'info',
        category: 'Compliance',
        message: `${queues.kyc} KYC application(s) awaiting review`,
        timestamp: new Date().toISOString(),
        href: ROUTES.COMPLIANCE,
      });
    }
    if (queues.transactions > 0) {
      items.push({
        id: 'pending-tx',
        severity: queues.transactions > 5 ? 'warning' : 'info',
        category: 'Transactions',
        message: `${queues.transactions} transaction(s) pending approval`,
        timestamp: new Date().toISOString(),
        href: ROUTES.TRANSACTIONS,
      });
    }
    if (queues.treasury > 0) {
      items.push({
        id: 'pending-treasury',
        severity: 'warning',
        category: 'Treasury',
        message: `${queues.treasury} treasury withdrawal(s) awaiting approval`,
        timestamp: new Date().toISOString(),
        href: ROUTES.REPORTS,
      });
    }
  }

  const failedToday = Number(stats.failed_transactions_today ?? 0);
  if (failedToday > 0) {
    items.push({
      id: 'failed-tx-today',
      severity: failedToday > 3 ? 'critical' : 'warning',
      category: 'Transactions',
      message: `${failedToday} failed transaction(s) today`,
      timestamp: new Date().toISOString(),
      href: ROUTES.BANKING,
    });
  }

  const openSecurity = Number(stats.open_security_events ?? 0);
  if (openSecurity > 0) {
    items.push({
      id: 'open-security',
      severity: openSecurity > 5 ? 'critical' : 'warning',
      category: 'Security',
      message: `${openSecurity} open security event(s)`,
      timestamp: new Date().toISOString(),
      href: ROUTES.SECURITY,
    });
  }

  const openCases = Number(stats.open_cases ?? 0);
  if (openCases > 0) {
    items.push({
      id: 'open-cases',
      severity: 'warning',
      category: 'Investigations',
      message: `${openCases} open investigation case(s)`,
      timestamp: new Date().toISOString(),
      href: ROUTES.CASES,
    });
  }

  for (const svc of services) {
    if (svc.status === 'outage' || svc.status === 'degraded') {
      items.push({
        id: `svc-${svc.id}`,
        severity: svc.status === 'outage' ? 'critical' : 'warning',
        category: 'System',
        message: `${svc.name} is ${svc.status}`,
        timestamp: svc.lastUpdated || new Date().toISOString(),
        href: ROUTES.OPS,
      });
    }
  }

  return items.sort((a, b) => {
    const rank = { critical: 0, warning: 1, info: 2 };
    return rank[a.severity] - rank[b.severity];
  });
}
