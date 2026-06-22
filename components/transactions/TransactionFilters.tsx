// app/components/transactions/TransactionFilters.tsx
import { DebouncedSearchInput } from '@/components/enterprise/DebouncedSearchInput';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';

interface TransactionFiltersProps {
  search: string;
  status: string;
  currency: string;
  type?: string;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onCurrencyChange: (value: string) => void;
  onTypeChange?: (value: string) => void;
  onClearFilters: () => void;
  presets?: { id: string; label: string; onClick: () => void }[];
}

export function TransactionFilters({
  search,
  status,
  currency,
  type = 'all',
  onSearchChange,
  onStatusChange,
  onCurrencyChange,
  onTypeChange,
  onClearFilters,
  presets = [],
}: TransactionFiltersProps) {
  return (
    <>
      <DebouncedSearchInput
        placeholder="Search ID, customer, wallet…"
        value={search}
        onDebouncedChange={onSearchChange}
        showSearchIcon
        className="h-8 min-w-[200px] flex-1 sm:max-w-xs"
      />
      <Select value={status} onValueChange={onStatusChange}>
        <SelectTrigger className="h-8 w-[130px]">
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All status</SelectItem>
          <SelectItem value="Completed">Completed</SelectItem>
          <SelectItem value="Pending">Pending</SelectItem>
          <SelectItem value="Failed">Failed</SelectItem>
        </SelectContent>
      </Select>
      <Select value={currency} onValueChange={onCurrencyChange}>
        <SelectTrigger className="h-8 w-[130px]">
          <SelectValue placeholder="Currency" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All currencies</SelectItem>
          <SelectItem value="MWK">MWK</SelectItem>
          <SelectItem value="CNY">CNY</SelectItem>
          <SelectItem value="ZMW">ZMW</SelectItem>
        </SelectContent>
      </Select>
      <Select value={type} onValueChange={(v) => onTypeChange && onTypeChange(v)}>
        <SelectTrigger className="h-8 w-[120px]">
          <SelectValue placeholder="Type" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All types</SelectItem>
          <SelectItem value="sent">Sent</SelectItem>
          <SelectItem value="received">Received</SelectItem>
        </SelectContent>
      </Select>
      <Button variant="outline" size="sm" onClick={onClearFilters}>
        Clear
      </Button>
      {presets.map((p) => (
        <Button key={p.id} variant="secondary" size="sm" onClick={p.onClick}>
          {p.label}
        </Button>
      ))}
    </>
  );
}
