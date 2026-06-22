'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { PageBreadcrumbs, type BreadcrumbItemDef } from '@/components/monitoring/PageBreadcrumbs';

type MonitoringLayoutProps = {
  title: string;
  subtitle?: string;
  breadcrumbs?: BreadcrumbItemDef[];
  headerMeta?: React.ReactNode;
  headerActions?: React.ReactNode;
  /** KPIs / summary cards shown immediately below the header (above filters). */
  summary?: React.ReactNode;
  filters?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
};

/** Compact ops layout: single-row header, optional horizontal filter bar, full-width content. */
export function MonitoringLayout({
  title,
  subtitle,
  breadcrumbs,
  headerMeta,
  headerActions,
  summary,
  filters,
  children,
  className,
}: MonitoringLayoutProps) {
  return (
    <div className={cn('flex-1 space-y-3', className)}>
      <header className="border-b border-border pb-3">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1">
            {breadcrumbs && breadcrumbs.length > 0 ? (
              <>
                <PageBreadcrumbs items={breadcrumbs} compact />
                <span className="hidden text-muted-foreground/60 sm:inline" aria-hidden>
                  /
                </span>
              </>
            ) : null}
            <h1 className="text-base font-semibold tracking-tight text-foreground">{title}</h1>
            {subtitle ? (
              <span className="hidden text-sm text-muted-foreground lg:inline">{subtitle}</span>
            ) : null}
            {headerMeta ? (
              <span className="text-xs text-muted-foreground">{headerMeta}</span>
            ) : null}
          </div>
          {headerActions ? (
            <div className="flex shrink-0 flex-wrap items-center gap-2">{headerActions}</div>
          ) : null}
        </div>
        {subtitle ? (
          <p className="mt-1 text-sm text-muted-foreground lg:hidden">{subtitle}</p>
        ) : null}
      </header>

      {summary ? <div className="min-w-0">{summary}</div> : null}

      {filters ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5">
          {filters}
        </div>
      ) : null}

      <section className="min-w-0 space-y-3">{children}</section>
    </div>
  );
}
