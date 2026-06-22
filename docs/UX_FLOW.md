# VaultString UX flow (overview → detail)

Bank-grade pattern used across admin (`:3016`) and customer (`:3012`) apps:

1. **Overview** — KPIs, filters, compact tables (key columns only).
2. **Selection** — Row click opens a right **DetailDrawer** (or dedicated route for print/PDF flows).
3. **Actions** — Approve, freeze, block, investigate live in the detail panel, not scattered on the list.

Shared components (admin):

- `components/monitoring/MonitoringLayout.tsx` — page shell, optional filter sidebar, breadcrumbs.
- `components/monitoring/PageBreadcrumbs.tsx` — Admin → section navigation.
- `components/monitoring/DetailDrawer.tsx` — consistent side panel.

## Admin sections

| Section | Before | After |
|--------|--------|-------|
| Dashboard | KPI wall + feeds on one scroll | Unchanged overview; activity links to audit |
| Users | List + inline detail | List overview → drawer with profile actions |
| Wallets | Table + inline tx grid | Table → drawer with wallet txs + freeze/unfreeze |
| Transactions | List + drawer (existing) | Drawer holds flag/reverse/approve/case actions |
| Security | Events + blocklist + full risk form on one page | Events table + health KPIs; risk policy & blocklist in drawers; event row → investigation drawer |
| Compliance | KYC + flagged + audit + reports stacked | Tabs: KYC queue, Flagged, Audit log, Reports |
| Notifications | Feed + stats + duplicate activity widget | Stats + feed; row → detail drawer; filters in sidebar |
| Ops | Services + notification cards inline | Service health list; notification row → drawer |
| Forex | Rates table + calculator always visible | Rates table → pair drawer; calculator in drawer |
| Banking | Integrations + settlements + failed + recon grid | KPI header; settlement proof drawer (existing); breadcrumbs |

## Customer flows

| Flow | Pattern |
|------|---------|
| Signup | Language selector on form; `locale` sent on register + cookies/localStorage |
| Signup → verify → onboarding | Existing redirects preserved (`/verification?…&next=onboarding`) |
| Transactions | List overview → receipt drawer (`/payments/:id/receipt`); full receipt route unchanged |
| Send money / wallet | Step flows unchanged; success routes to receipt |

## Backend

- `POST /auth/register` accepts optional `locale` (stored on `users.locale` after migration `001_user_locale.up.sql`).
- Detail APIs used by drawers: user overview, wallet transactions, transaction detail, settlement by id, payment receipt.

## Local testing

**Admin (port 3016)**

```bash
cd admin && npm run dev
```

1. Security → click an event row → drawer with investigate/block actions.
2. Security → sidebar “Risk settings” / “Blocklist” → policy drawers.
3. Compliance → Audit log / Reports tabs (no long scroll on overview).
4. Notifications → click a row → detail drawer.
5. Forex → click a rate row; open “Conversion calculator” drawer.

**Customer (port 3012)**

```bash
cd vaultstring-frontend && npm run dev
```

1. `/signup` — change language, submit → verify email has locale in DB (after migration).
2. `/transactions` — click a row → receipt drawer; “View history” opens full receipt page.

**API / DB**

```bash
# Apply locale column if not already present
psql … -f kyd-payment-system/migrations/001_user_locale.up.sql
```

Ensure API gateway on `:9000` is running for live data.
