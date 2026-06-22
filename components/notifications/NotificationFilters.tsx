"use client"

import { DebouncedSearchInput } from "@/components/enterprise/DebouncedSearchInput"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Button } from "@/components/ui/button"

export type NotificationFeedFilters = {
  category: string
  type: string
  read: string
  q?: string
}

interface NotificationFiltersProps {
  filters: NotificationFeedFilters
  onChange: (next: NotificationFeedFilters) => void
  onRefresh: () => void
}

export function NotificationFilters({ filters, onChange, onRefresh }: NotificationFiltersProps) {
  return (
    <>
      <DebouncedSearchInput
        value={filters.q ?? ''}
        onDebouncedChange={(value) => onChange({ ...filters, q: value })}
        placeholder="Search title or message…"
        className="h-8 w-[200px]"
      />
      <Select value={filters.category} onValueChange={(v) => onChange({ ...filters, category: v })}>
        <SelectTrigger className="h-8 w-[140px]">
          <SelectValue placeholder="Category" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All categories</SelectItem>
          <SelectItem value="security">Security</SelectItem>
          <SelectItem value="transaction">Transactions</SelectItem>
          <SelectItem value="customer">Customer</SelectItem>
        </SelectContent>
      </Select>
      <Select value={filters.type} onValueChange={(v) => onChange({ ...filters, type: v })}>
        <SelectTrigger className="h-8 w-[140px]">
          <SelectValue placeholder="Type" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All types</SelectItem>
          <SelectItem value="security_alert">Security alert</SelectItem>
          <SelectItem value="system_update">System update</SelectItem>
        </SelectContent>
      </Select>
      <Select value={filters.read} onValueChange={(v) => onChange({ ...filters, read: v })}>
        <SelectTrigger className="h-8 w-[130px]">
          <SelectValue placeholder="Read state" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All</SelectItem>
          <SelectItem value="unread">Unread only</SelectItem>
          <SelectItem value="read">Read only</SelectItem>
        </SelectContent>
      </Select>
      <Button variant="outline" size="sm" onClick={onRefresh}>
        Refresh
      </Button>
    </>
  )
}
