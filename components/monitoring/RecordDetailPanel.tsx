'use client';

import type React from 'react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export type RecordDetailField = {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
  fullWidth?: boolean;
};

type RecordDetailPanelProps = {
  badges?: Array<{ label: string; variant?: 'default' | 'secondary' | 'destructive' | 'outline' }>;
  summary?: React.ReactNode;
  fields?: RecordDetailField[];
  sections?: Array<{ title: string; children: React.ReactNode }>;
  actions?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
};

/** Enterprise record detail layout for table row drill-downs. */
export function RecordDetailPanel({
  badges,
  summary,
  fields,
  sections,
  actions,
  footer,
  className,
}: RecordDetailPanelProps) {
  return (
    <div className={cn('space-y-5', className)}>
      {badges && badges.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {badges.map((b) => (
            <Badge key={b.label} variant={b.variant ?? 'outline'}>
              {b.label}
            </Badge>
          ))}
        </div>
      ) : null}

      {summary ? (
        <div className="rounded-lg border border-border bg-muted/30 p-4 text-sm leading-relaxed text-foreground">
          {summary}
        </div>
      ) : null}

      {fields && fields.length > 0 ? (
        <Card className="border-border shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Details
            </CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {fields.map((field) => (
                <div
                  key={field.label}
                  className={cn('min-w-0 space-y-1', field.fullWidth && 'sm:col-span-2')}
                >
                  <dt className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {field.label}
                  </dt>
                  <dd
                    className={cn(
                      'text-sm font-medium text-foreground break-words',
                      field.mono && 'font-mono text-xs'
                    )}
                  >
                    {field.value ?? '—'}
                  </dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
      ) : null}

      {sections?.map((section) => (
        <Card key={section.title} className="border-border shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {section.title}
            </CardTitle>
          </CardHeader>
          <CardContent>{section.children}</CardContent>
        </Card>
      ))}

      {actions ? (
        <div className="flex flex-wrap gap-2 border-t border-border pt-4">{actions}</div>
      ) : null}

      {footer}
    </div>
  );
}
