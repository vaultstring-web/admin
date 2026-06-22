export type SavedView = {
  id: string;
  name: string;
  route: string;
  filters: Record<string, string>;
  columns?: Record<string, boolean>;
  createdAt: string;
};

const STORAGE_KEY = 'vaultstring-saved-views';

function readAll(): SavedView[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedView[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAll(views: SavedView[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(views));
  } catch {
    // ignore quota / privacy errors
  }
}

export function listSavedViews(route: string): SavedView[] {
  return readAll()
    .filter((v) => v.route === route)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function saveView(input: {
  name: string;
  route: string;
  filters: Record<string, string>;
  columns?: Record<string, boolean>;
}): SavedView {
  const view: SavedView = {
    id: crypto.randomUUID(),
    name: input.name.trim(),
    route: input.route,
    filters: input.filters,
    columns: input.columns,
    createdAt: new Date().toISOString(),
  };
  const all = readAll();
  all.push(view);
  writeAll(all);
  return view;
}

export function deleteSavedView(route: string, id: string): void {
  writeAll(readAll().filter((v) => !(v.route === route && v.id === id)));
}

export function applyColumnVisibility(storageKey: string, columns?: Record<string, boolean>): void {
  if (!columns || typeof window === 'undefined') return;
  try {
    localStorage.setItem(storageKey + '-columns', JSON.stringify(columns));
  } catch {
    // ignore
  }
}
