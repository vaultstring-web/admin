'use client';

import React from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';

type DetailDrawerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  widthClassName?: string;
};

export function DetailDrawer({
  open,
  onOpenChange,
  title,
  description,
  children,
  widthClassName,
}: DetailDrawerProps) {
  // Always include a sane base width. `widthClassName` is additive so callers
  // can't accidentally remove `w-full` and render a tiny sliver.
  const width = `w-full sm:w-[760px] ${widthClassName ?? ''}`.trim();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className={width}>
        <SheetHeader className="border-b border-border pb-4">
          <SheetTitle className="text-lg">{title}</SheetTitle>
          {description && <SheetDescription>{description}</SheetDescription>}
        </SheetHeader>
        <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-4">{children}</div>
      </SheetContent>
    </Sheet>
  );
}

