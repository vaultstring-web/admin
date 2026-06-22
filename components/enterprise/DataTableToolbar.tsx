"use client"

import { useEffect, useRef, useState } from "react"
import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { DEFAULT_DEBOUNCE_MS } from "@/hooks/useDebouncedSearch"

type DataTableToolbarProps = {
  searchPlaceholder?: string
  searchValue?: string
  onSearchChange?: (value: string) => void
  debounceMs?: number
  filters?: React.ReactNode
  actions?: React.ReactNode
  resultSummary?: string
  className?: string
}

/** Standard list toolbar: debounced search, filters, actions, result count. */
export function DataTableToolbar({
  searchPlaceholder = "Search…",
  searchValue,
  onSearchChange,
  debounceMs = DEFAULT_DEBOUNCE_MS,
  filters,
  actions,
  resultSummary,
  className,
}: DataTableToolbarProps) {
  const [localValue, setLocalValue] = useState(searchValue ?? "")
  const isFirstRender = useRef(true)
  const skipNextDebounce = useRef(false)

  useEffect(() => {
    setLocalValue(searchValue ?? "")
  }, [searchValue])

  useEffect(() => {
    if (!onSearchChange) return
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    if (skipNextDebounce.current) {
      skipNextDebounce.current = false
      return
    }
    const timer = setTimeout(() => onSearchChange(localValue), debounceMs)
    return () => clearTimeout(timer)
  }, [localValue, debounceMs, onSearchChange])

  const flushSearch = () => {
    if (!onSearchChange) return
    skipNextDebounce.current = true
    onSearchChange(localValue)
  }

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          {onSearchChange !== undefined ? (
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={localValue}
                onChange={(e) => setLocalValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") flushSearch()
                }}
                placeholder={searchPlaceholder}
                className="h-9 pl-9 bg-background"
              />
            </div>
          ) : null}
          {filters ? (
            <div className="flex flex-wrap items-center gap-2">{filters}</div>
          ) : null}
        </div>
        {actions ? (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </div>
      {resultSummary ? (
        <p className="text-xs text-muted-foreground">{resultSummary}</p>
      ) : null}
    </div>
  )
}
