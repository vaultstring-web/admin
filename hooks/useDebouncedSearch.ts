'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export const DEFAULT_DEBOUNCE_MS = 450;

/** Keeps immediate input value for UX; exposes debounced value for API/filter deps. */
export function useDebouncedSearch(initialValue = '', debounceMs = DEFAULT_DEBOUNCE_MS) {
  const [inputValue, setInputValue] = useState(initialValue);
  const [debouncedValue, setDebouncedValue] = useState(initialValue);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const timer = setTimeout(() => setDebouncedValue(inputValue), debounceMs);
    return () => clearTimeout(timer);
  }, [inputValue, debounceMs]);

  const flush = useCallback(() => {
    setDebouncedValue(inputValue);
  }, [inputValue]);

  const clear = useCallback(() => {
    setInputValue('');
    setDebouncedValue('');
  }, []);

  return { inputValue, debouncedValue, setInputValue, flush, clear };
}
