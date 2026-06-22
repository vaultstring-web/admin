'use client';

import Link from 'next/link';
import { interpretActivitySentence } from '@/lib/activityInterpreter';
import { ROUTES } from '@/lib/constants';
import { UserIdentityCell, identityFromActivityRow } from '@/components/audit/UserIdentityCell';
import { OpsTableCell } from '@/components/enterprise/OpsTableCell';
import { useLiveActivity } from '@/hooks/useLiveActivity';
import type { ActivityFeedItem } from '@/lib/api';

export function LiveActivityFeed({ limit = 8 }: { limit?: number }) {
  const { rows, loading } = useLiveActivity(80);
  const items = (rows as ActivityFeedItem[]).slice(0, limit);

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading live activity…</p>;
  }

  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">No recent platform activity.</p>;
  }

  return (
    <div className="rounded-lg border overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="sticky top-0 bg-muted/80 text-[11px] uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="py-2 px-3 text-left font-medium whitespace-nowrap">User</th>
              <th className="py-2 px-3 text-left font-medium whitespace-nowrap">Activity</th>
              <th className="py-2 px-3 text-left font-medium whitespace-nowrap w-[140px]">Time</th>
            </tr>
          </thead>
          <tbody>
            {items.map((row) => (
              <tr
                key={row.id}
                className="border-t hover:bg-muted/30 cursor-pointer h-9"
                onClick={() => {
                  window.location.href = ROUTES.ACTIVITY;
                }}
              >
                <td className="py-1 px-3 whitespace-nowrap max-w-[280px]">
                  <UserIdentityCell identity={identityFromActivityRow(row)} compact linkToUser />
                </td>
                <td className="py-1 px-3 whitespace-nowrap max-w-0">
                  <OpsTableCell className="text-xs">{interpretActivitySentence(row)}</OpsTableCell>
                </td>
                <td className="py-1 px-3 whitespace-nowrap">
                  <OpsTableCell mono className="text-[11px] text-muted-foreground">
                    {new Date(row.created_at).toLocaleString()}
                  </OpsTableCell>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="border-t px-3 py-2 text-right">
        <Link href={ROUTES.ACTIVITY} className="text-xs text-primary hover:underline">
          Open activity monitor →
        </Link>
      </div>
    </div>
  );
}
