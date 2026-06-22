# VaultString UI Design System

Premium fintech visual layer for admin ops and customer banking surfaces. Patterns are informed by Stripe Dashboard, Mercury/Ramp/Brex admin UIs, Wise Business, and modern Dribbble banking dashboards — implemented as reusable tokens, not copied layouts.

## Design principles

1. **Quiet confidence** — Subtle shadows (`shadow-sm`), soft borders (`border-border/60`), 12px radii (`rounded-xl`). No heavy glows or loud gradients except intentional hero cards.
2. **Data-first hierarchy** — KPI values use `text-2xl tabular-nums`; labels use `text-xs text-muted-foreground`. Section titles are `text-sm font-medium uppercase tracking-wide` — never `font-black`.
3. **Breathing room without waste** — Page stacks use `space-y-5`. Main canvas uses `bg-muted/30` with white/slate cards on top.
4. **Consistent interaction** — Tables: no zebra striping; `hover:bg-muted/50` rows. Actions: ghost icon buttons. Status: soft tinted pills, not harsh bordered badges.
5. **Layout preservation** — Single sidebar, compact headers, horizontal tabs remain. No filter sidebar or vertical settings aside.

## CSS tokens

Defined in `admin/app/globals.css` and mirrored in `vaultstring-frontend/src/app/globals.css`.

| Token | Purpose |
|-------|---------|
| `--vs-shadow-sm`, `--vs-shadow-card` | Card elevation |
| `--vs-radius-card` | 12px card radius |
| `.vs-stat-card` | KPI / metric cards with subtle gradient wash |
| `.vs-data-card` | Section panels (alerts, health, charts) |
| `.vs-table-shell` | Table containers with border + shadow |
| `.vs-card-shell` | Generic elevated surface |
| `.vs-section-title` | Uppercase section labels |
| `.vs-icon-circle` | Muted circular icon background |
| `.vs-trend-chip` | Compact trend indicator (up/down) |
| `.vs-alert-row` | Alert list row with left severity accent |
| `.vs-empty-state` | Centered empty state layout |
| `.vs-hero-card` | Customer balance hero (gradient + shine) |

## Components

### Admin

| Component | Location | Usage |
|-----------|----------|-------|
| `KpiSummary` | `components/dashboard/KpiSummary.tsx` | Dashboard KPI strip |
| `AlertsSection` | `components/dashboard/AlertsSection.tsx` | Severity-accent alert list |
| `SystemHealth` | `components/dashboard/SystemHealth.tsx` | Progress bars + status dots |
| `EmptyState` | `components/enterprise/EmptyState.tsx` | Tables & panels |
| `StatusChip` | `components/enterprise/StatusChip.tsx` | Soft status pills |
| `PageHeader` | `components/enterprise/PageHeader.tsx` | Compact page chrome |
| `CustomerList` | `components/customers/CustomerList.tsx` | Users table with initials avatars |
| `TransactionList` | `components/transactions/TransactionList.tsx` | Admin transactions table |
| `WalletTable` | `components/blockchain/WalletTable.tsx` | Wallets table |
| `SecurityEventsTable` | `components/security/SecurityEventsTable.tsx` | Security events table |

### Customer frontend

| Component | Location | Usage |
|-----------|----------|-------|
| `BalanceCard` | `src/components/dashboard/home/BalanceCard.tsx` | Hero balance card |
| `DashboardMetricsStrip` | `src/components/dashboard/home/DashboardMetricsStrip.tsx` | Dashboard KPI row |
| `WalletCard` | `src/components/dashboard/wallet/WalletCard.tsx` | Wallet grid cards |
| `TransactionList` | `src/components/dashboard/transactions/TransactionList.tsx` | Merchant-style tx rows |
| `EmptyState` | `src/components/enterprise/EmptyState.tsx` | Shared empty states |
| `CustomerPageShell` | `src/components/enterprise/CustomerPageShell.tsx` | Page wrapper + stack |

## Table patterns

- Header: `bg-muted/40`, `text-xs font-medium text-muted-foreground`
- Rows: `border-b border-border/60`, `hover:bg-muted/50`
- Amounts: `tabular-nums`, right-aligned where applicable
- Avatars: initials in `rounded-full bg-primary/10 text-primary`
- Actions: `Button variant="ghost" size="icon"`

## Empty state pattern

```tsx
<EmptyState
  icon={Wallet}
  title="No wallets found"
  description="Adjust filters or check back later."
  action={<Button size="sm">Create wallet</Button>}
/>
```

## Review URLs

| App | URL |
|-----|-----|
| Admin dashboard | http://localhost:3016/ |
| Admin users | http://localhost:3016/users |
| Admin transactions | http://localhost:3016/transactions |
| Admin wallets | http://localhost:3016/wallets |
| Admin security | http://localhost:3016/security |
| Customer dashboard | http://localhost:3012/ |
| Customer wallet | http://localhost:3012/wallet |
| Customer transactions | http://localhost:3012/transactions |

Run dev servers: `npm run dev` in `admin/` (port 3016) and `vaultstring-frontend/` (port 3012).
