# VaultString Admin — Operational Redesign

**Status: COMPLETE** (Phases 1–4)

Phase 1 transforms the admin portal from CRUD screens into an investigative operations platform by surfacing forensic audit data that already existed in the database but was not exposed to the UI.

## Backend (`kyd-payment-system`)

### Timeline enrichment (`GET /admin/users/{id}/timeline`)
- Each event now includes `title`, `description`, and a `forensic` envelope:
  - `request_id`, `actor` (id, type, display_name, email)
  - `client` (ip, user_agent, device_label, geo)
  - `state_change` (old/new values from audit logs)
  - `integrity` (trace_hash, trace_prev_hash)
- **admin_action**: full audit log context with resolved actor email
- **security**: IP, device info, severity from security event metadata
- **transaction**: reference, failure_reason, provider ref, counterparty names
- **wallet**: balance snapshots (available, ledger, reserved)
- **ledger** (Phase 3): entries from `customer_schema.ledger_entries` with old/new balance, hash, entry type, transaction_id
- Unified sort + pagination across all sources
- New endpoint: `GET /admin/users/{id}/timeline/{eventId}/details` for raw audit payload

### Audit writes
- Shared `writeConsistentAdminAudit` helper used by users, payment, and compliance handlers
- Fixed payment/compliance bug where `UserID` pointed at target instead of actor
- `OldValues` captured before profile, KYC, role, block/unblock mutations

### Audit listing (`GET /admin/audit-logs`)
- Each log enriched with `title`, `description`, `trace_hash`, `trace_prev_hash`

## Frontend (`admin`)

### User operational workspace
- `CustomerDetail` tabs: Overview | Activity Timeline | Financial Activity | Wallets | Documents/KYC | Audit History | Admin Notes | Risk Flags
- Timeline mapping fixed: actor email (not UUID), IP from forensic envelope, login stats from security events
- Wallets tab: per-wallet ledger integrity summary (`LedgerIntegrityPanel` compact)
- Notes/Risk tabs: honest empty states with links to cases and security

### New components
- `components/audit/ActivityTimeline.tsx` — investigative chronological feed
- `components/audit/StateDiffView.tsx` — before/after state changes
- `components/audit/ForensicDetailPanel.tsx` — request ID, trace hashes, IP, user agent
- `components/enterprise/OpsDataTable.tsx` — operational table framework (Phase 4)

### Data layer
- `lib/mappers/timeline.ts` — API → UI timeline mapping
- `lib/mappers/customerDetail.ts` — unified customer detail builder + post-update refresh

### Dashboard
- Work queue shortcuts: pending KYC, pending approvals, flagged transactions
- Activity feed uses human-readable descriptions

### Audit page
- Human-readable event descriptions, actor avatars/initials
- OpsDataTable with forensic detail drawer (StateDiffView + ForensicDetailPanel)

## Preserved
- All approve/reject, block/unblock, freeze, flag, reverse, case notes workflows
- RBAC guards and admin dev bypass unchanged
- No database schema changes

## Phase 2 — Operations Center & BI

### Backend (`GET /admin/analytics/metrics`)
Additive ops KPI fields (backward compatible):
- `revenue_today`, `revenue_month`, `revenue_year`
- `active_customers`, `new_customers_today`, `new_customers_week`, `new_customers_month`
- `deposit_volume_today`, `withdrawal_volume_today`, `transactions_today`
- `approval_queues`: `{ kyc, transactions, treasury }`
- `failed_transactions_today`, `failed_settlements`
- `open_security_events`, `open_cases`

Risk alerts (`GET /admin/risk/alerts`) now include `sender_name`, `sender_email`, `receiver_name`, `receiver_email`, `flag_reason` for operational correlation.

### Frontend — Operations Center (`/`)
Three-tier layout:
1. **Critical attention** — `AttentionPanel` + `WorkQueueCards`
2. **Business KPIs** — `OpsKpiGrid`
3. **Activity streams** — `ActivityStreamsPanel` (investigative / staff / system tabs) + system health

### Frontend — Reports (`/reports`)
- `BusinessMetricsPanel`: revenue breakdown, volume metrics, fees-by-currency, growth chart

### Saved investigative views
- `lib/savedViews.ts` — localStorage persistence for filter (+ column) configs per route
- Audit page: presets + save/load named views

## Phase 3 — Wallet ops + ledger integrity ✅

### Backend
- **Timeline**: `ledger` category events from `customer_schema.ledger_entries` (via `ListEntriesForUser`)
- **`GET /admin/blockchain/wallets/{wallet_id}/ops-summary`**: balances, today's deposits/withdrawals, failed/pending/flagged tx counts, commission today, ledger validity
- **Existing endpoints wired**: `ledger-chain`, `verify-ledger` (limit query param supported)

### Frontend — Wallet operations (`/wallets`)
- Wallet list: OpsDataTable with balance, status, currency, network
- Drilldown tabs: **Overview** | **Ledger** | **Transactions** | **Activity**
- `WalletOpsPanel`, `LedgerIntegrityPanel`, `WalletLedgerTable`
- API: `getWalletLedgerChain`, `verifyWalletLedger`, `getWalletOpsSummary`

### User workspace
- CustomerDetail wallets tab: compact ledger integrity per wallet

## Phase 4 — Full table framework rollout ✅

### OpsDataTable enhancements
- Resizable columns (drag handle, persisted widths)
- Pinned columns (left + right actions)
- Bulk row selection + bulk action bar slot
- Client-side CSV export from visible/export columns
- Pagination for large datasets
- Compact/dense toggle + column visibility (localStorage)

### Rollout (OpsDataTable)
| Screen | Bulk actions |
|--------|----------------|
| Audit page | Export (existing) + saved views |
| Customers (`CustomerList`) | Bulk export selected |
| Transactions (`TransactionList`) | Bulk open case |
| Security (`SecurityEventsTable`) | Bulk status update |
| Wallets (`WalletTable`) | Export |
| KYC queue | Export |
| Flagged transactions | Export |
| Cases page | Export |
| Compliance audit (dedicated `/audit` is primary) | — |

## Honest limitations (pre-enhancement)
These items were addressed in **Post-completion enhancements** below.

## Post-completion enhancements

### 1. Real-time activity stream
- **Backend**: `GET /admin/activity?since=<RFC3339>` for incremental polling; enriched items include `title`, `description`, `user_email`
- **Backend**: `GET /admin/activity/stream` (SSE) pushes new audit events every 5s (for clients that support streaming)
- **Frontend**: `hooks/useLiveActivity.ts` polls every 20s with `since` cursor; wired to `ActivityStreamsPanel` and `CustomerActivityFeed`

### 2. Compliance audit table migration
- `/compliance` audit tab uses shared `AuditOpsTable` (OpsDataTable + saved views + forensic drawer)
- Legacy `AuditLogTable` deprecated — re-exports `AuditOpsTable`

### 3. Wallet list per-row ops metrics
- **Backend**: `GET /admin/blockchain/wallets` batch-enriches each row with `deposits_today`, `withdrawals_today`, `pending_count`, `failed_count` via `ledger.GetWalletOpsMetricsBatch` (two SQL queries, no N+1)
- **Frontend**: `WalletTable` shows new OpsDataTable columns

### 4. Bulk transaction flag
- **Backend**: `POST /admin/transactions/bulk-flag` `{ transaction_ids, reason }` — reuses single-flag logic, audits each success
- **Frontend**: bulk **Flag** action in `TransactionList` with reason dialog on `/transactions`

### 5. Virtual scroll for large tables
- `OpsDataTable` `virtualized` prop — lightweight windowed tbody (no extra npm dep; `@tanstack/react-virtual` install failed in CI env)
- Enabled on `/audit` and `/transactions` lists (>40 rows); pagination remains fallback for smaller sets

### Remaining notes
- **Suspicious tx count**: depends on `metadata.flagged` or `status = flagged` in transactions table
- **SSE in browser**: dashboard uses polling (Bearer auth); SSE endpoint available for cookie-auth or fetch-stream clients

## Bank-grade controls (Phase 5)

See also [`docs/BANK_GRADE_STANDARDS.md`](../../docs/BANK_GRADE_STANDARDS.md).

### Backend (`006_bank_grade_controls` migration)
- `admin_schema.approval_requests` — maker-checker dual approval queue
- `admin_schema.risk_alerts` — AML rule hits with human-readable reasons
- `admin_schema.platform_policies` — dual control, AML, and operational limit config
- Permissions: `compliance.read`, `compliance.write`

### Dual approval (maker-checker)
- Sensitive admin actions return `202` with `approval_required` when dual control applies
- Checker must differ from maker; treasury approve enforces requester ≠ approver
- Endpoints: `/admin/approvals`, approve/reject executes deferred action

### AML monitoring
- Rules: large amount, velocity burst, new account large deposit, country mismatch
- Scans run on transaction create; alerts in compliance UI with CSV export

### Reconciliation & regulatory
- `GET /admin/reconciliation/summary` — ledger/wallet mismatches, unsettled, settlement daily stats
- `GET /admin/audit-logs/export` — tamper-evident CSV (trace hash columns)
- `GET /admin/compliance/regulatory-pack` — period bundle for examiners

### User risk & sessions
- `GET /admin/users/{id}/risk-profile` — composite score + signals
- Session revoke via Redis + JWT `iat` validation

### Frontend
- `/approvals` — dual approval work queue
- Compliance → AML alerts tab; Audit → regulatory export
- Banking → live reconciliation panel
- Customer detail → enhanced risk tab with force logout

## Enterprise UX Redo v2 (user-centric activity model)

Phases 1–5 improved forensic data and table tooling, but operators still saw API-shaped rows. v2 reframes the admin around **user stories**, **dense enterprise tables**, and **server-side scale**.

### Backend
- **`GET /admin/audit-logs`** — batch-joins actor profile (name, email, phone, role, avatar) and target user when `entity_type=user`; returns `user_full_name`, `customer_id`, `account_number` (VS-XXXXXXXX), subject fields, readable `title`/`description`
- **Filters**: `user_id`, `action`, `start_date`, `end_date`, `search` with `total` count for pagination (limit max 500)
- **`GET /admin/activity`** — same enriched payload as audit logs (unified feed)
- **Wallet list** — includes `user_id`, `user_email`, `user_phone`, `user_avatar_url` on each wallet row

### Frontend — activity model
- **`/activity`** — flagship Global Activity Monitor (`UserActivityTable`)
- **`/audit`** — same user-centric table (legacy route preserved)
- **`lib/activityInterpreter.ts`** — maps action codes + old/new JSON → operator sentences (used in tables, dashboard feed, compliance)
- **`UserIdentityCell`** — avatar, full name, account number, email, phone, role on one line (reused in activity, wallets, dashboard feed)
- **`UserActivityTable`** — identity | activity sentence | status | time | IP/device; forensic drawer with profile card + diff
- **Per-user workspace** — Audit History tab uses `UserActivityTable` filtered by `user_id`; financial summary strip at top

### Frontend — tables & ops
- **`OpsDataTable`** — default dense mode, 28px rows, `whitespace-nowrap`, sticky headers, column resize/picker, virtual scroll, server pagination via `totalRows`
- **`OpsTableCell`** — shared truncate + tooltip pattern
- **Dashboard** — Business Command Header (revenue/volume/customers first), operational health second, dense live activity feed third
- **Wallets** — single-line ops list with customer identity, balances, in/out today, pending/failed counts, drilldown tabs unchanged

## Operator feedback fixes (audit noise, dense tables, treasury)

### Audit — business events only (default)
- **Middleware** no longer writes `GET /api/v1/...` rows; only `401`/`403` security alerts persist (`UNAUTHORIZED_ACCESS_ATTEMPT`, `ACCESS_DENIED` with `entity_type=security`)
- **`exclude_noise=true`** (default) on `GET /admin/audit-logs` and `GET /admin/activity` filters legacy HTTP-shaped rows (`METHOD /path` without `entity_type`/`status`)
- API responses include computed **`action_category`**: `business` | `system_noise`
- **`activityInterpreter.ts`** — expanded mappings (KYC, wallet, treasury, login, reversals); HTTP noise never shown as primary description
- **`UserActivityTable`** — "Show system logs" toggle (off by default) for technical debugging

### Dense `OpsDataTable` rollout
Default dense + single-line rows on: **notifications**, **security**, **cases**, **approvals**, **transactions**, **users**, **compliance** queues, plus existing activity/wallets/blockchain tables.

### Treasury operations center (`/treasury`)
- **`GET /admin/treasury/overview`** — company wallet balances (available/reserved/ledger), today's deposits/withdrawals/fees, pending withdrawal count, revenue today/month
- **`GET /admin/treasury/transactions`** — paginated company wallet ledger movements
- Components: `CompanyWalletPanel`, `TreasuryTransactionTable`, `WithdrawalQueue`; links to reconciliation panel
- Sidebar: **Treasury** nav item under Finance (banking label → "Banking & settlements")

## Gap closure (ops platform audit)

### Fixed in this pass
| Gap | Fix |
|-----|-----|
| Compliance AML tab (div list) | `AMLAlertsTable` — dense OpsDataTable + user identity + tx deep-link |
| Compliance audit tab (client-only, no exclude_noise) | `AuditOpsTable` server fetch with `exclude_noise` default |
| Forex page legacy `Table` | `OpsDataTable` dense rate rows |
| Ops page raw HTML table | Reuses `NotificationTable` (OpsDataTable) |
| Support page raw HTML table + dead-end nav | `OpsDataTable` + sidebar item + link to cases |
| Merchants `MerchantList` legacy `Table` | OpsDataTable + `UserIdentityCell` |
| Blockchain `TransactionTable` legacy `Table` | OpsDataTable dense rows |
| Banking settlement batches + failed tx | `SettlementActivity` + `FailedTransactions` → OpsDataTable |
| Compliance reports archives table | OpsDataTable |
| Reports withdrawals raw HTML table | Shared `WithdrawalQueue`; banner links to `/treasury` |
| Dashboard revenue tiles → `/reports` only | Business command links revenue to **Treasury** |
| Wallet row treasury link | `WalletTable` links `fees@`/TREASURY wallets to `/treasury` |
| KYC / flagged tables missing defaultDense | `defaultDense` enabled |
| Local treasury empty state | `seedTreasuryFeeRevenue` in `seed-runner` |
| `LOCAL_TESTING.md` admin section | Ops verification checklist table added |

### Honest remaining limitations
- **Activity category filter** applies to the current server page (50 rows), not globally — use saved views + date range for investigations
- **Account number** is derived from user UUID (`VS-XXXXXXXX`), not a separate banking core account field
- **Avatar URLs** depend on customer-uploaded profile pictures; initials fallback otherwise
- **Search** runs server-side on email/name/action/entity; full-text across encrypted JSON diffs is not indexed
- **Timeline tab** on user workspace still uses expandable `ActivityTimeline` for mixed sources (transactions, ledger, security); Audit tab is the dense audit-log view

