'use client';

import { useMemo } from 'react';
import { Inbox } from 'lucide-react';
import { EmptyState } from '@/components/enterprise/EmptyState';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { interpretActivitySentence } from '@/lib/activityInterpreter';
import { ROUTES } from '@/lib/constants';
import { formatDistanceToNow } from 'date-fns';
import type { ActivityStreamItem } from '@/lib/opsTypes';
import { useLiveActivity } from '@/hooks/useLiveActivity';

const SECURITY_ACTIONS = new Set([
  'LOGIN_FAILED',
  'LOGIN_SUCCESS',
  'SECURITY_EVENT',
  'SUSPICIOUS_IP',
  'BRUTE_FORCE',
  'VELOCITY_LIMIT',
]);

function mapAuditRow(
  row: {
    id: string;
    action: string;
    title?: string;
    description?: string;
    user_email?: string;
    entity_type?: string;
    entity_id?: string;
    ip_address?: string;
    created_at: string;
  },
  stream: ActivityStreamItem['stream']
): ActivityStreamItem {
  const entityType = row.entity_type?.toLowerCase();
  let href: string | undefined;
  if (row.entity_id) {
    if (entityType === 'user') href = ROUTES.USER_DETAIL(row.entity_id);
    else if (entityType === 'transaction') href = `${ROUTES.TRANSACTIONS}?id=${row.entity_id}`;
  }

  return {
    id: row.id,
    action: row.action,
    description: interpretActivitySentence(row),
    actor: row.user_email,
    entityType: row.entity_type,
    entityId: row.entity_id,
    ipAddress: row.ip_address,
    createdAt: row.created_at,
    href,
    stream,
  };
}

function classifyStream(action: string): ActivityStreamItem['stream'] {
  const upper = action.toUpperCase();
  if (SECURITY_ACTIONS.has(upper) || upper.includes('SECURITY') || upper.includes('LOGIN')) {
    return 'investigative';
  }
  if (upper.startsWith('USER_') || upper.startsWith('TRANSACTION_') || upper.startsWith('ADMIN_')) {
    return 'staff';
  }
  return 'system';
}

function StreamList({ items, empty }: { items: ActivityStreamItem[]; empty: string }) {
  if (items.length === 0) {
    return (
      <EmptyState
        icon={Inbox}
        title={empty}
        className="py-8"
      />
    );
  }
  return (
    <div className="space-y-2 max-h-[280px] overflow-y-auto">
      {items.map((item) => {
        const body = (
          <div className="rounded-lg border p-2.5">
            <p className="text-xs font-semibold">{item.description}</p>
            <p className="text-[11px] text-muted-foreground truncate">
              {item.actor || 'System'}
              {item.entityType ? ` · ${item.entityType}` : ''}
              {item.ipAddress ? ` · ${item.ipAddress}` : ''}
            </p>
            <p className="text-[10px] text-muted-foreground mt-1">
              {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
            </p>
          </div>
        );
        return item.href ? (
          <Link key={item.id} href={item.href}>
            {body}
          </Link>
        ) : (
          <div key={item.id}>{body}</div>
        );
      })}
    </div>
  );
}

export function ActivityStreamsPanel({ limit = 10 }: { limit?: number }) {
  const { rows, loading } = useLiveActivity(120);

  const streams = useMemo(() => {
    const mapped = rows.map((r) => mapAuditRow(r, classifyStream(r.action)));
    return {
      investigative: mapped.filter((i) => i.stream === 'investigative').slice(0, limit),
      staff: mapped.filter((i) => i.stream === 'staff').slice(0, limit),
      system: mapped.filter((i) => i.stream === 'system').slice(0, limit),
    };
  }, [rows, limit]);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-base">Activity streams</CardTitle>
        <Link href={ROUTES.ACTIVITY} className="text-xs text-primary hover:underline">
          Activity monitor
        </Link>
      </CardHeader>
      <CardContent>
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading activity…</p>
        ) : (
          <Tabs defaultValue="investigative">
            <TabsList className="mb-3">
              <TabsTrigger value="investigative">Investigative</TabsTrigger>
              <TabsTrigger value="staff">Staff</TabsTrigger>
              <TabsTrigger value="system">System</TabsTrigger>
            </TabsList>
            <TabsContent value="investigative">
              <StreamList items={streams.investigative} empty="No recent investigative activity." />
            </TabsContent>
            <TabsContent value="staff">
              <StreamList items={streams.staff} empty="No recent staff actions." />
            </TabsContent>
            <TabsContent value="system">
              <StreamList items={streams.system} empty="No recent system events." />
            </TabsContent>
          </Tabs>
        )}
        {!loading && (
          <p className="text-[10px] text-muted-foreground mt-3">Live updates every 20s</p>
        )}
      </CardContent>
    </Card>
  );
}
