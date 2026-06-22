'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { OpsDataTable, type OpsColumn } from '@/components/enterprise/OpsDataTable';
import { OpsTableCell } from '@/components/enterprise/OpsTableCell';
import { UserIdentityCell } from '@/components/audit/UserIdentityCell';
import { ROUTES } from '@/lib/constants';

export type AMLAlertRow = {
  id: string;
  rule_code: string;
  severity: string;
  reason: string;
  user_email?: string;
  user_id?: string;
  transaction_ref?: string;
  created_at: string;
};

interface AMLAlertsTableProps {
  alerts: AMLAlertRow[];
  loading?: boolean;
}

function severityTone(severity: string): 'danger' | 'warning' | 'neutral' {
  const s = severity.toLowerCase();
  if (s === 'critical' || s === 'high') return 'danger';
  if (s === 'medium') return 'warning';
  return 'neutral';
}

export function AMLAlertsTable({ alerts, loading }: AMLAlertsTableProps) {
  const columns: OpsColumn<AMLAlertRow>[] = useMemo(
    () => [
      {
        id: 'subject',
        header: 'Subject',
        pin: 'left',
        width: 220,
        cell: (a) => (
          <UserIdentityCell
            identity={{
              email: a.user_email,
              userId: a.user_id,
              fullName: a.user_email?.split('@')[0],
            }}
            compact
          />
        ),
        exportValue: (a) => a.user_email || '—',
      },
      {
        id: 'rule',
        header: 'Rule',
        width: 120,
        cell: (a) => (
          <OpsTableCell mono className="text-[11px] uppercase whitespace-nowrap">
            {a.rule_code}
          </OpsTableCell>
        ),
        exportValue: (a) => a.rule_code,
      },
      {
        id: 'reason',
        header: 'Reason',
        width: 280,
        cell: (a) => (
          <OpsTableCell className="text-sm whitespace-nowrap" title={a.reason}>
            {a.reason}
          </OpsTableCell>
        ),
        exportValue: (a) => a.reason,
      },
      {
        id: 'tx',
        header: 'Transaction',
        width: 130,
        cell: (a) =>
          a.transaction_ref ? (
            <Link
              href={`${ROUTES.TRANSACTIONS}?tx=${encodeURIComponent(a.transaction_ref)}`}
              className="text-[11px] font-mono text-primary hover:underline whitespace-nowrap"
              onClick={(e) => e.stopPropagation()}
            >
              {a.transaction_ref.slice(0, 14)}…
            </Link>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
        exportValue: (a) => a.transaction_ref || '',
      },
      {
        id: 'severity',
        header: 'Severity',
        width: 90,
        cell: (a) => (
          <Badge
            variant="outline"
            className={`text-[10px] capitalize whitespace-nowrap ${
              severityTone(a.severity) === 'danger'
                ? 'border-destructive/40 text-destructive'
                : severityTone(a.severity) === 'warning'
                ? 'border-amber-500/40 text-amber-700'
                : ''
            }`}
          >
            {a.severity}
          </Badge>
        ),
        exportValue: (a) => a.severity,
      },
      {
        id: 'time',
        header: 'Detected',
        width: 150,
        pinRight: true,
        cell: (a) => (
          <OpsTableCell mono className="text-[11px] text-muted-foreground whitespace-nowrap">
            {new Date(a.created_at).toLocaleString()}
          </OpsTableCell>
        ),
        exportValue: (a) => a.created_at,
      },
    ],
    []
  );

  return (
    <OpsDataTable
      storageKey="aml-alerts-table"
      columns={columns}
      data={alerts}
      getRowKey={(a) => a.id}
      loading={loading}
      defaultDense
      pageSize={25}
      exportFilename="aml-alerts"
      emptyMessage="No open AML alerts."
      virtualized={alerts.length > 40}
    />
  );
}
