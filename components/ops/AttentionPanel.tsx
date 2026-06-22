'use client';

import Link from 'next/link';
import { AlertTriangle, ShieldAlert, Clock, FileWarning } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ROUTES } from '@/lib/constants';
import type { AttentionItem } from '@/lib/opsTypes';

const severityStyles = {
  critical: 'border-red-300/60 bg-red-50/50 dark:bg-red-950/20',
  warning: 'border-amber-300/60 bg-amber-50/50 dark:bg-amber-950/20',
  info: 'border-sky-300/60 bg-sky-50/50 dark:bg-sky-950/20',
} as const;

const severityIcon = {
  critical: AlertTriangle,
  warning: ShieldAlert,
  info: Clock,
} as const;

interface AttentionPanelProps {
  items: AttentionItem[];
  integrityFailed?: number;
}

export function AttentionPanel({ items, integrityFailed = 0 }: AttentionPanelProps) {
  const integrityItems: AttentionItem[] =
    integrityFailed > 0
      ? [
          {
            id: 'integrity-breach',
            severity: 'critical',
            category: 'Integrity',
            message: `${integrityFailed} audit event(s) failed hash verification`,
            timestamp: new Date().toISOString(),
            href: ROUTES.AUDIT,
          },
        ]
      : [];

  const allItems = [...integrityItems, ...items].slice(0, 12);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <FileWarning className="h-4 w-4" />
          Critical attention
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 max-h-[360px] overflow-y-auto">
        {allItems.length === 0 ? (
          <p className="text-sm text-muted-foreground">No critical items requiring immediate action.</p>
        ) : (
          allItems.map((item) => {
            const Icon = severityIcon[item.severity];
            const content = (
              <div
                className={`rounded-lg border p-3 ${severityStyles[item.severity]} ${item.href ? 'hover:opacity-90 transition-opacity' : ''}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0">
                    <Icon className="h-4 w-4 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{item.category}</p>
                      <p className="text-sm font-medium leading-snug">{item.message}</p>
                      {item.subtitle ? (
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">{item.subtitle}</p>
                      ) : null}
                    </div>
                  </div>
                  <span className="text-[10px] text-muted-foreground shrink-0">
                    {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            );
            return item.href ? (
              <Link key={item.id} href={item.href}>
                {content}
              </Link>
            ) : (
              <div key={item.id}>{content}</div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
