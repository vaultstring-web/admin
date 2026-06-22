'use client';

import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ROUTES } from '@/lib/constants';
import type { WorkQueueCounts } from '@/lib/opsTypes';

interface WorkQueueCardsProps {
  counts: WorkQueueCounts;
}

const QUEUES = [
  { key: 'pendingKyc' as const, label: 'KYC queue', href: ROUTES.COMPLIANCE },
  { key: 'pendingApprovals' as const, label: 'Pending transaction review', href: ROUTES.TRANSACTIONS },
  { key: 'pendingDualApprovals' as const, label: 'Dual approval queue', href: ROUTES.APPROVALS },
  { key: 'openSecurityEvents' as const, label: 'Open security events', href: ROUTES.SECURITY },
  { key: 'openCases' as const, label: 'Open investigations', href: ROUTES.CASES },
  { key: 'failedSettlements' as const, label: 'Failed settlements', href: ROUTES.BANKING },
] as const;

export function WorkQueueCards({ counts }: WorkQueueCardsProps) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Work queue</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {QUEUES.map((q) => (
          <Link
            key={q.key}
            href={q.href}
            className="rounded-lg border p-3 hover:bg-muted/40 transition-colors"
          >
            <p className="text-2xl font-semibold tabular-nums">{counts[q.key] ?? 0}</p>
            <p className="text-xs text-muted-foreground">{q.label}</p>
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}
