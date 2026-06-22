'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type UIEvent } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Columns3, Download, Rows3, ArrowUp, ArrowDown, ArrowUpDown } from 'lucide-react';
import { downloadCsv } from '@/lib/csv';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { EmptyState } from '@/components/enterprise/EmptyState';
import type { LucideIcon } from 'lucide-react';
import { Inbox } from 'lucide-react';
import { sortRowsByValue } from '@/lib/tableUtils';

export interface OpsColumn<T> {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  className?: string;
  defaultVisible?: boolean;
  /** Pin to left edge (typically first identifier column) */
  pin?: 'left';
  /** Pin to right edge (typically actions) */
  pinRight?: boolean;
  /** CSV export value */
  exportValue?: (row: T) => string | number | null | undefined;
  /** Initial width in px */
  width?: number;
  minWidth?: number;
  /** Enable click-to-sort on this column (client-side) */
  sortable?: boolean;
  /** Value used when sorting; defaults to exportValue or stringified cell text */
  sortValue?: (row: T) => string | number | null | undefined;
}

export interface OpsDataTableProps<T> {
  storageKey: string;
  columns: OpsColumn<T>[];
  data: T[];
  getRowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  emptyMessage?: string;
  emptyDescription?: string;
  emptyIcon?: LucideIcon;
  loading?: boolean;
  /** Server-side or client-side page size; omit to show all rows */
  pageSize?: number;
  /** Controlled page (1-based) */
  page?: number;
  onPageChange?: (page: number) => void;
  /** Total rows when paginating server-side */
  totalRows?: number;
  /** Enable row checkboxes */
  selectable?: boolean;
  selectedKeys?: Set<string>;
  onSelectionChange?: (keys: Set<string>, rows: T[]) => void;
  /** Slot rendered when rows are selected */
  bulkActions?: (ctx: { selected: T[]; clear: () => void }) => ReactNode;
  /** CSV filename without extension */
  exportFilename?: string;
  /** Extra toolbar buttons (left of table controls) */
  toolbarExtra?: ReactNode;
  /** Windowed row rendering for large in-memory datasets */
  virtualized?: boolean;
  /** Estimated row height in px when virtualized */
  virtualRowHeight?: number;
  /** Start in compact/dense row mode */
  defaultDense?: boolean;
}

const DENSITY_KEY_SUFFIX = '-density';
const WIDTH_KEY_SUFFIX = '-widths';

export function OpsDataTable<T>({
  storageKey,
  columns,
  data,
  getRowKey,
  onRowClick,
  emptyMessage = 'No records found.',
  emptyDescription,
  emptyIcon: EmptyIcon = Inbox,
  loading = false,
  pageSize,
  page: controlledPage,
  onPageChange,
  totalRows,
  selectable = false,
  selectedKeys: controlledSelected,
  onSelectionChange,
  bulkActions,
  exportFilename,
  toolbarExtra,
  virtualized = false,
  virtualRowHeight,
  defaultDense = false,
}: OpsDataTableProps<T>) {
  const [dense, setDense] = useState(defaultDense);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(480);
  const [visibleCols, setVisibleCols] = useState<Record<string, boolean>>({});
  const [colWidths, setColWidths] = useState<Record<string, number>>({});
  const [internalPage, setInternalPage] = useState(1);
  const [internalSelected, setInternalSelected] = useState<Set<string>>(new Set());
  const [resizing, setResizing] = useState<{ id: string; startX: number; startW: number } | null>(null);
  const [sortColumn, setSortColumn] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  const page = controlledPage ?? internalPage;
  const selectedKeys = controlledSelected ?? internalSelected;

  useEffect(() => {
    try {
      const savedDensity = localStorage.getItem(storageKey + DENSITY_KEY_SUFFIX);
      if (savedDensity === 'dense') setDense(true);
      else if (savedDensity === 'comfortable') setDense(false);
      else if (defaultDense) setDense(true);

      const savedCols = localStorage.getItem(storageKey + '-columns');
      if (savedCols) {
        setVisibleCols(JSON.parse(savedCols) as Record<string, boolean>);
      } else {
        const defaults: Record<string, boolean> = {};
        columns.forEach((c) => {
          defaults[c.id] = c.defaultVisible !== false;
        });
        setVisibleCols(defaults);
      }

      const savedWidths = localStorage.getItem(storageKey + WIDTH_KEY_SUFFIX);
      if (savedWidths) {
        setColWidths(JSON.parse(savedWidths) as Record<string, number>);
      }
    } catch {
      // ignore localStorage errors
    }
  }, [storageKey, columns, defaultDense]);

  const activeColumns = useMemo(
    () => columns.filter((c) => visibleCols[c.id] !== false),
    [columns, visibleCols]
  );

  const leftPinned = useMemo(() => activeColumns.filter((c) => c.pin === 'left'), [activeColumns]);
  const rightPinned = useMemo(() => activeColumns.filter((c) => c.pinRight), [activeColumns]);
  const scrollColumns = useMemo(
    () => activeColumns.filter((c) => c.pin !== 'left' && !c.pinRight),
    [activeColumns]
  );
  const orderedColumns = useMemo(
    () => [...leftPinned, ...scrollColumns, ...rightPinned],
    [leftPinned, scrollColumns, rightPinned]
  );

  const sortedData = useMemo(() => {
    if (!sortColumn) return data;
    const col = columns.find((c) => c.id === sortColumn);
    if (!col?.sortable) return data;
    const getValue =
      col.sortValue ??
      col.exportValue ??
      ((row: T) => col.exportValue?.(row) ?? '');
    return sortRowsByValue(data, getValue, sortDirection);
  }, [data, sortColumn, sortDirection, columns]);

  const paginatedData = useMemo(() => {
    if (!pageSize) return sortedData;
    const start = (page - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, page, pageSize]);

  const useVirtual = virtualized && sortedData.length > 40;
  const displayData = useVirtual ? sortedData : pageSize && !totalRows ? paginatedData : sortedData;
  const rowCount = totalRows ?? sortedData.length;
  const totalPages = pageSize && !useVirtual ? Math.max(1, Math.ceil(rowCount / pageSize)) : 1;
  const estimatedRowHeight = virtualRowHeight ?? (dense ? 28 : 36);
  const virtualWindow = useMemo(() => {
    if (!useVirtual) {
      return { start: 0, end: displayData.length, paddingTop: 0, paddingBottom: 0 };
    }
    const overscan = 6;
    const start = Math.max(0, Math.floor(scrollTop / estimatedRowHeight) - overscan);
    const visibleCount = Math.ceil(viewportHeight / estimatedRowHeight) + overscan * 2;
    const end = Math.min(displayData.length, start + visibleCount);
    return {
      start,
      end,
      paddingTop: start * estimatedRowHeight,
      paddingBottom: Math.max(0, (displayData.length - end) * estimatedRowHeight),
    };
  }, [useVirtual, displayData.length, scrollTop, viewportHeight, estimatedRowHeight]);
  const visibleRows = useVirtual ? displayData.slice(virtualWindow.start, virtualWindow.end) : displayData;

  useEffect(() => {
    if (!useVirtual || !scrollRef.current) return;
    const el = scrollRef.current;
    const sync = () => setViewportHeight(el.clientHeight || 480);
    sync();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(sync) : null;
    observer?.observe(el);
    return () => observer?.disconnect();
  }, [useVirtual]);

  const onScrollContainer = (e: UIEvent<HTMLDivElement>) => {
    if (useVirtual) setScrollTop(e.currentTarget.scrollTop);
  };

  const setPage = (p: number) => {
    if (onPageChange) onPageChange(p);
    else setInternalPage(p);
  };

  const toggleDensity = () => {
    const next = !dense;
    setDense(next);
    try {
      localStorage.setItem(storageKey + DENSITY_KEY_SUFFIX, next ? 'dense' : 'comfortable');
    } catch {
      // ignore
    }
  };

  const toggleColumn = (id: string, checked: boolean) => {
    const next = { ...visibleCols, [id]: checked };
    setVisibleCols(next);
    try {
      localStorage.setItem(storageKey + '-columns', JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const getWidth = (col: OpsColumn<T>) =>
    colWidths[col.id] ?? col.width ?? (col.pinRight ? 100 : undefined);

  const startResize = (e: React.MouseEvent, col: OpsColumn<T>) => {
    e.preventDefault();
    e.stopPropagation();
    const w = getWidth(col) ?? 120;
    setResizing({ id: col.id, startX: e.clientX, startW: w });
  };

  useEffect(() => {
    if (!resizing) return;
    const onMove = (e: MouseEvent) => {
      const delta = e.clientX - resizing.startX;
      const col = columns.find((c) => c.id === resizing.id);
      const min = col?.minWidth ?? 60;
      const nextW = Math.max(min, resizing.startW + delta);
      setColWidths((prev) => ({ ...prev, [resizing.id]: nextW }));
    };
    const onUp = () => {
      setResizing(null);
      setColWidths((prev) => {
        try {
          localStorage.setItem(storageKey + WIDTH_KEY_SUFFIX, JSON.stringify(prev));
        } catch {
          // ignore
        }
        return prev;
      });
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [resizing, columns, storageKey]);

  const updateSelection = useCallback(
    (next: Set<string>) => {
      if (onSelectionChange) {
        const rows = data.filter((r) => next.has(getRowKey(r)));
        onSelectionChange(next, rows);
      } else {
        setInternalSelected(next);
      }
    },
    [data, getRowKey, onSelectionChange]
  );

  const toggleRow = (key: string, checked: boolean) => {
    const next = new Set(selectedKeys);
    if (checked) next.add(key);
    else next.delete(key);
    updateSelection(next);
  };

  const toggleAll = (checked: boolean) => {
    if (!checked) {
      updateSelection(new Set());
      return;
    }
    const next = new Set(displayData.map(getRowKey));
    updateSelection(next);
  };

  const selectedRows = useMemo(
    () => data.filter((r) => selectedKeys.has(getRowKey(r))),
    [data, selectedKeys, getRowKey]
  );

  const exportCsv = () => {
    const exportCols = columns.filter((c) => visibleCols[c.id] !== false && c.exportValue);
    if (exportCols.length === 0) {
      const fallback = columns.filter((c) => visibleCols[c.id] !== false);
      downloadCsv(
        data as unknown as Record<string, unknown>[],
        fallback.map((c) => ({ key: c.id, header: c.header })),
        `${exportFilename || storageKey}-${new Date().toISOString().slice(0, 10)}.csv`
      );
      return;
    }
    const rows = data.map((row) => {
      const out: Record<string, string | number> = {};
      exportCols.forEach((c) => {
        out[c.header] = c.exportValue?.(row) ?? '';
      });
      return out;
    });
    downloadCsv(
      rows,
      exportCols.map((c) => ({ key: c.header, header: c.header })),
      `${exportFilename || storageKey}-${new Date().toISOString().slice(0, 10)}.csv`
    );
  };

  const cellPad = dense ? 'py-1 px-2' : 'p-2.5';
  const allSelected = displayData.length > 0 && displayData.every((r) => selectedKeys.has(getRowKey(r)));

  const stickyClass = (col: OpsColumn<T>, side: 'left' | 'right' | 'none') =>
    cn(
      side === 'left' &&
        'sticky left-0 z-20 bg-muted/95 shadow-[2px_0_4px_-2px_rgba(0,0,0,0.08)] dark:shadow-[2px_0_4px_-2px_rgba(0,0,0,0.35)]',
      side === 'right' &&
        'sticky right-0 z-20 bg-muted/95 shadow-[-2px_0_4px_-2px_rgba(0,0,0,0.08)] dark:shadow-[-2px_0_4px_-2px_rgba(0,0,0,0.35)]'
    );

  const toggleSort = (col: OpsColumn<T>) => {
    if (!col.sortable) return;
    if (sortColumn === col.id) {
      setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortColumn(col.id);
      setSortDirection('asc');
    }
    setPage(1);
  };

  const renderHeaderCell = (col: OpsColumn<T>, side: 'left' | 'right' | 'none') => {
    const w = getWidth(col);
    const isSorted = sortColumn === col.id;
    const SortIcon = isSorted ? (sortDirection === 'asc' ? ArrowUp : ArrowDown) : ArrowUpDown;
    return (
      <th
        key={col.id}
        className={cn(
          'relative text-left font-medium text-muted-foreground border-b whitespace-normal break-words',
          cellPad,
          col.className,
          stickyClass(col, side)
        )}
        style={w ? { width: w, minWidth: col.minWidth ?? 60 } : undefined}
      >
        {col.sortable ? (
          <button
            type="button"
            className="inline-flex max-w-full items-center gap-1 whitespace-normal break-words text-left hover:text-foreground"
            onClick={() => toggleSort(col)}
          >
            <span>{col.header}</span>
            <SortIcon className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden />
          </button>
        ) : (
          col.header
        )}
        <span
          className="absolute right-0 top-0 h-full w-1 cursor-col-resize hover:bg-primary/30"
          onMouseDown={(e) => startResize(e, col)}
          aria-hidden
        />
      </th>
    );
  };

  const renderBodyCell = (col: OpsColumn<T>, row: T, side: 'left' | 'right' | 'none') => {
    const w = getWidth(col);
    return (
      <td
        key={col.id}
        className={cn(
          cellPad,
          'overflow-hidden text-ellipsis whitespace-nowrap',
          col.className,
          stickyClass(col, side),
          'bg-background group-hover:bg-muted/40'
        )}
        style={w ? { width: w, minWidth: col.minWidth ?? 60 } : undefined}
      >
        {col.cell(row)}
      </td>
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">{toolbarExtra}</div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={toggleDensity} className="h-8 gap-1.5">
            <Rows3 className="h-3.5 w-3.5" />
            {dense ? 'Compact' : 'Comfortable'}
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-8 gap-1.5">
                <Columns3 className="h-3.5 w-3.5" />
                Columns
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Visible columns</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {columns.map((col) => (
                <DropdownMenuCheckboxItem
                  key={col.id}
                  checked={visibleCols[col.id] !== false}
                  onCheckedChange={(checked) => toggleColumn(col.id, checked === true)}
                >
                  {col.header}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant="outline" size="sm" className="h-8 gap-1.5" onClick={exportCsv} disabled={data.length === 0}>
            <Download className="h-3.5 w-3.5" />
            Export
          </Button>
        </div>
      </div>

      {selectable && selectedKeys.size > 0 && bulkActions && (
        <div className="flex items-center gap-3 rounded-md border bg-muted/40 px-3 py-2 text-sm">
          <span className="font-medium">{selectedKeys.size} selected</span>
          {bulkActions({
            selected: selectedRows,
            clear: () => updateSelection(new Set()),
          })}
        </div>
      )}

      <div
        ref={scrollRef}
        className="overflow-auto rounded-md border max-h-[70vh]"
        onScroll={onScrollContainer}
      >
        <table className="w-full min-w-[640px] text-sm border-collapse">
          <thead className="sticky top-0 z-10 bg-muted/80 backdrop-blur-sm">
            <tr>
              {selectable && (
                <th className={cn('w-10', cellPad)}>
                  <Checkbox checked={allSelected} onCheckedChange={(c) => toggleAll(c === true)} aria-label="Select all" />
                </th>
              )}
              {orderedColumns.map((col) => {
                const side = col.pin === 'left' ? 'left' : col.pinRight ? 'right' : 'none';
                return renderHeaderCell(col, side);
              })}
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td
                  colSpan={orderedColumns.length + (selectable ? 1 : 0)}
                  className={cn('text-center text-muted-foreground', cellPad)}
                >
                  Loading…
                </td>
              </tr>
            )}
            {!loading && displayData.length === 0 && (
              <tr>
                <td
                  colSpan={orderedColumns.length + (selectable ? 1 : 0)}
                  className="p-0 align-middle w-full"
                >
                  <div className="w-full min-w-[16rem]">
                    <EmptyState
                      icon={EmptyIcon}
                      title={emptyMessage}
                      description={emptyDescription}
                    />
                  </div>
                </td>
              </tr>
            )}
            {!loading && useVirtual && virtualWindow.paddingTop > 0 && (
              <tr aria-hidden>
                <td
                  colSpan={orderedColumns.length + (selectable ? 1 : 0)}
                  style={{ height: virtualWindow.paddingTop, padding: 0, border: 0 }}
                />
              </tr>
            )}
            {!loading &&
              visibleRows.map((row) => {
                const key = getRowKey(row);
                return (
                  <tr
                    key={key}
                    className={cn('border-t group', onRowClick && 'cursor-pointer hover:bg-muted/40')}
                    onClick={() => onRowClick?.(row)}
                    style={useVirtual ? { height: estimatedRowHeight } : undefined}
                  >
                    {selectable && (
                      <td className={cellPad} onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          checked={selectedKeys.has(key)}
                          onCheckedChange={(c) => toggleRow(key, c === true)}
                          aria-label="Select row"
                        />
                      </td>
                    )}
                    {orderedColumns.map((col) => {
                      const side = col.pin === 'left' ? 'left' : col.pinRight ? 'right' : 'none';
                      return renderBodyCell(col, row, side);
                    })}
                  </tr>
                );
              })}
            {!loading && useVirtual && virtualWindow.paddingBottom > 0 && (
              <tr aria-hidden>
                <td
                  colSpan={orderedColumns.length + (selectable ? 1 : 0)}
                  style={{ height: virtualWindow.paddingBottom, padding: 0, border: 0 }}
                />
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {pageSize && totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Page {page} of {totalPages} · {rowCount} rows
          </span>
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    if (page > 1) setPage(page - 1);
                  }}
                  className={page <= 1 ? 'pointer-events-none opacity-50' : ''}
                />
              </PaginationItem>
              <PaginationItem>
                <PaginationLink href="#" isActive>
                  {page}
                </PaginationLink>
              </PaginationItem>
              <PaginationItem>
                <PaginationNext
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    if (page < totalPages) setPage(page + 1);
                  }}
                  className={page >= totalPages ? 'pointer-events-none opacity-50' : ''}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}
    </div>
  );
}
