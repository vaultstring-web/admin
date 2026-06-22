'use client';

import { useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { DEFAULT_DEBOUNCE_MS } from '@/hooks/useDebouncedSearch';

type DebouncedSearchInputProps = Omit<React.ComponentProps<typeof Input>, 'value' | 'onChange'> & {
  value: string;
  onDebouncedChange: (value: string) => void;
  debounceMs?: number;
  showSearchIcon?: boolean;
};

/** Search input that debounces parent updates — avoids per-keystroke API calls. */
export function DebouncedSearchInput({
  value,
  onDebouncedChange,
  debounceMs = DEFAULT_DEBOUNCE_MS,
  showSearchIcon = false,
  className,
  onKeyDown,
  ...props
}: DebouncedSearchInputProps) {
  const [localValue, setLocalValue] = useState(value);
  const isFirstRender = useRef(true);
  const skipNextDebounce = useRef(false);

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (skipNextDebounce.current) {
      skipNextDebounce.current = false;
      return;
    }
    const timer = setTimeout(() => onDebouncedChange(localValue), debounceMs);
    return () => clearTimeout(timer);
  }, [localValue, debounceMs, onDebouncedChange]);

  const flush = () => {
    skipNextDebounce.current = true;
    onDebouncedChange(localValue);
  };

  return (
    <div className={cn('relative', showSearchIcon && 'sm:max-w-xs')}>
      {showSearchIcon ? (
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      ) : null}
      <Input
        {...props}
        value={localValue}
        onChange={(e) => setLocalValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') flush();
          onKeyDown?.(e);
        }}
        className={cn(showSearchIcon && 'pl-9', className)}
      />
    </div>
  );
}
