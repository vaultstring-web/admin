/** Client-side table helpers for search and sort. */

export function filterRowsByQuery<T>(
  rows: T[],
  query: string,
  pickFields: (row: T) => Array<string | number | null | undefined>
): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return rows;
  return rows.filter((row) =>
    pickFields(row).some((value) => String(value ?? '').toLowerCase().includes(q))
  );
}

export function sortRowsByValue<T>(
  rows: T[],
  getValue: (row: T) => string | number | null | undefined,
  direction: 'asc' | 'desc'
): T[] {
  const sorted = [...rows].sort((a, b) => {
    const av = getValue(a);
    const bv = getValue(b);
    if (av == null && bv == null) return 0;
    if (av == null) return 1;
    if (bv == null) return -1;
    if (typeof av === 'number' && typeof bv === 'number') {
      return av - bv;
    }
    return String(av).localeCompare(String(bv), undefined, { numeric: true, sensitivity: 'base' });
  });
  return direction === 'asc' ? sorted : sorted.reverse();
}
