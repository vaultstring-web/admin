# Layout redesign — fintech ops pattern

## Goal

Replace nested side panels and oversized headers with a single-app-sidebar, compact ops layout aligned with Stripe / Linear / Wise admin patterns.

## Before

- **Double navigation**: app sidebar + in-page filter sidebar (`filterSidebar` on `MonitoringLayout`) or vertical settings pills.
- **Tall headers**: separate breadcrumb block, large `PageHeader` (2xl title + subtitle + border padding), decorative settings hero (icon + 3xl title).
- **Wasted vertical space**: main padding `p-6 lg:p-8`, cards `rounded-xl py-6`, table headers `uppercase tracking-wide`.
- **Filter UX**: filters trapped in left rail cards on Notifications, Security, Users, Transactions, Ops.

## After

### Shell

- **One sidebar only**: `components/dashboard/sidebar.tsx` remains the sole vertical nav.
- **Main padding**: `p-4 lg:p-6` in `app/(dashboard)/layout.tsx`.

### `MonitoringLayout`

Compact single-row header:

```
[Breadcrumb › Page] · optional subtitle/meta          [header actions]
────────────────────────────────────────────────────────────────────
[ horizontal filter bar: chips · selects · inputs ]
[ full-width content ]
```

- Removed `filterSidebar` prop and 3-column grid.
- Filters render in a horizontal toolbar (`rounded-lg border px-3 py-2`).
- Detail drawers unchanged (row click → drawer).

### Settings (admin)

- `SettingsPanel`: compact title + horizontal tab strip (Security / API keys / Service status).
- No decorative icon hero or floating pill sidebar.

### Settings (customer)

- `SettingsSectionNav`: horizontal tab strip under compact `PageHeader`.
- Removed vertical aside; scroll-to-section behavior kept.

### Visual tokens

| Element | Before | After |
|---------|--------|-------|
| Page title | `text-xl/2xl`, stacked block | `text-base font-semibold`, inline with breadcrumb |
| Cards | `rounded-xl`, `py-6` | `rounded-lg` (8px), `py-4` |
| Table headers | uppercase, wide tracking | `text-xs font-medium`, sentence case |
| Table density | `py-2.5`, `h-9` heads | `py-2`, `h-8` heads |

## Pages updated

| Route | Change |
|-------|--------|
| `/notifications` | Filters → top bar |
| `/transactions` | Filters → top bar |
| `/security` | Actions → header; presets/search → top bar |
| `/users` | Filters → top bar; export → header |
| `/ops` | Controls → header actions |
| `/wallets`, `/cases` | Card sidebar filters → top bar |
| `/audit` | Migrated to `MonitoringLayout` |
| `/compliance` | Compact header + horizontal tabs |
| `/settings` | Horizontal tabs, compact header |

## Adding a new list page

```tsx
<MonitoringLayout
  breadcrumbs={[{ label: 'Admin', href: '/' }, { label: 'My page' }]}
  title="My page"
  subtitle="Optional one-line context"
  headerActions={<Button size="sm">Export</Button>}
  filters={
    <>
      <Input className="h-8 w-[160px]" placeholder="Search…" />
      <Select>...</Select>
    </>
  }
>
  {/* full-width table or content */}
</MonitoringLayout>
```

Do **not** add a second vertical nav inside page content.

## Screenshot checklist

| URL | Verify |
|-----|--------|
| `/notifications` | No left filter rail; filters in one row under title |
| `/transactions` | Full-width table; preset chips inline |
| `/security` | Pause/blocklist in header; preset chips in filter bar |
| `/users` | Sort/search inline; no sidebar |
| `/ops` | Actions top-right; table full width |
| `/audit` | Compact header; filters in table toolbar |
| `/compliance` | Compact title; horizontal tabs only |
| `/settings` | Horizontal tabs, no hero block |
| Customer `/settings` | Horizontal tabs, no left aside |

## Unchanged

- APIs, RBAC, data fetching, drawer detail flows, business actions.
