'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getAuditLogs } from '@/lib/api';
import { describeAuditAction } from '@/lib/mappers/audit';
import { ROUTES } from '@/lib/constants';
import { formatDistanceToNow } from 'date-fns';

const STAFF_ACTION_PREFIXES = [
  'USER_',
  'TRANSACTION_',
  'KYC_',
  'WALLET_',
  'TREASURY_',
  'CASE_',
  'ADMIN_',
  'COMPLIANCE_',
];

type AuditRow = {
  id: string;
  action: string;
  title?: string;
  description?: string;
  user_email?: string;
  entity_type?: string;
  entity_id?: string;
  created_at: string;
};

function isStaffAction(action: string): boolean {
  const upper = action.toUpperCase();
  return STAFF_ACTION_PREFIXES.some((p) => upper.startsWith(p));
}

function entityHref(entityType?: string, entityId?: string): string | undefined {
  if (!entityId) return undefined;
  const t = String(entityType || '').toLowerCase();
  if (t === 'user') return ROUTES.USER_DETAIL(entityId);
  if (t === 'transaction') return `${ROUTES.TRANSACTIONS}?id=${entityId}`;
  if (t === 'case') return `${ROUTES.CASES}?id=${entityId}`;
  return undefined;
}

export function StaffActionsFeed({ limit = 8 }: { limit?: number }) {
  const [items, setItems] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      const res = await getAuditLogs(80, 0);
      const logs = (res.data?.logs || []) as AuditRow[];
      setItems(logs.filter((l) => isStaffAction(l.action)).slice(0, limit));
      setLoading(false);
    })();
  }, [limit]);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">Staff / admin actions</CardTitle>
        <Link href={ROUTES.AUDIT} className="text-xs text-primary hover:underline">
          Audit trail
        </Link>
      </CardHeader>
      <CardContent className="space-y-2">
        {loading && <p className="text-sm text-muted-foreground">Loading staff actions…</p>}
        {!loading && items.length === 0 && (
          <p className="text-sm text-muted-foreground">No recent staff actions recorded.</p>
        )}
        {items.map((item) => {
          const href = entityHref(item.entity_type, item.entity_id);
          const row = (
            <div className="rounded-lg border p-2.5">
              <p className="text-xs font-semibold">
                {describeAuditAction(item.action, item.description, item.title)}
              </p>
              <p className="text-[11px] text-muted-foreground truncate">
                {item.user_email || 'System'}
                {item.entity_type ? ` · ${item.entity_type}` : ''}
              </p>
              <p className="text-[10px] text-muted-foreground mt-1">
                {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
              </p>
            </div>
          );
          return href ? (
            <Link key={item.id} href={href}>
              {row}
            </Link>
          ) : (
            <div key={item.id}>{row}</div>
          );
        })}
      </CardContent>
    </Card>
  );
}
