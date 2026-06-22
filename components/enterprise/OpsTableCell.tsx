'use client';

import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

type OpsTableCellProps = {
  children: ReactNode;
  className?: string;
  title?: string;
  mono?: boolean;
};

/** Single-line enterprise table cell: nowrap, ellipsis, optional tooltip. */
export function OpsTableCell({ children, className, title, mono }: OpsTableCellProps) {
  const text =
    typeof children === 'string' || typeof children === 'number'
      ? String(children)
      : title;

  return (
    <div
      className={cn(
        'max-w-full truncate whitespace-nowrap',
        mono && 'font-mono text-xs tabular-nums',
        className
      )}
      title={title ?? text ?? undefined}
    >
      {children}
    </div>
  );
}
