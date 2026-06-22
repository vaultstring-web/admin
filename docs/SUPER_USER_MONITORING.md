# Super-user monitoring (admin control center)

Bank-grade operator surface at http://localhost:3016. Backend: `kyd-payment-system` payment service admin routes via gateway `:9000`.

## Gap / feature table (before → after)

| Area | Before | After |
|------|--------|-------|
| Notification bell | Decorative ping, no data | Polls `GET /admin/notifications`, mark read, link to inbox |
| Notification inbox | All DB notifications, fake preferences save | Admin-only feed (`data.audience=admin`), filters, 30s poll |
| Customer activity | Scattered per-user only | Dashboard + notifications: `GET /admin/activity` audit feed |
| Security events | Wired | Unchanged + fans out admin notifications on new events |
| Transactions | Flag/reverse only | + approve/reject via `POST /admin/transactions/{id}/review` |
| Ops health badges | Wrong `healthy` variant | Maps backend `operational` / `degraded` / `outage` |
| Nav | Notifications/ops hidden | Security Center: Notifications, Operations |
| Fake UI | Notification preferences “Commit” (no API) | Replaced with working feed filters |
| Forex dashboard CTA | Dead button | Still disabled; label points to Forex page (rates load there) |

## Permissions (local)

Scoped RBAC is documented in [RBAC.md](./RBAC.md). Summary:

| Account | Role | Access |
|---------|------|--------|
| `super@kyd.com` | super_admin | Full (`*` in JWT) |
| `admin@kyd.com` | admin | Full operational |
| `compliance@kyd.com` | compliance_officer | KYC, users, audit, transactions read |
| `support@kyd.com` | support | Users, transactions, wallets, notifications |
| `viewer@kyd.com` | viewer | Dashboard, transactions, audit, reports only |

1. Login with any account above using `password123` (after migration `002_admin_rbac` + seed).
2. Optional dev UI grants: `NEXT_PUBLIC_VS_ADMIN_DEV_BYPASS=1` adds **read-only** `admin.read` + `ops.read` in development only — never `*` or write.
3. Backend enforces granular permissions on every `/admin/*` route unless `RBAC_ENFORCEMENT_DISABLED=true`.

## Verification steps

### 1. Stack

```powershell
cd kyd-payment-system
docker compose up -d postgres redis
docker compose --profile tools run --rm migrate-runner
docker compose --profile tools run --rm seed-runner
docker compose up -d --build gateway-service auth-service payment-service
```

```powershell
cd admin
pnpm install
pnpm dev
```

### 2. Notification center

1. Open http://localhost:3016 → login as admin.
2. Header bell shows unread count (seed creates sample admin alerts).
3. Open **Notifications** → filter Security / Transactions / Unread.
4. Mark one read → refresh → status updates.
5. **Mark all read** only affects `audience=admin` rows (not customer inbox).

### 3. Security monitoring

1. **Threat Monitor** → events, blocklist, risk usage, pause/resume processing.
2. Trigger a failed login (wrong password) → new security event + admin notification (after event is logged).
3. Block IP from event row → persists to `admin_schema.blocklist`.

### 4. Customer activity

1. Dashboard **Customer activity** card lists recent audit actions.
2. **Customers** → select user → timeline / activity tabs (per-user).
3. Send money as `john.doe@example.com` on :3012 → activity feed shows payment audit entries.

### 5. Transactions (super-user)

1. **Transactions** → open a `pending` / pending-approval row → **Approve** or **Reject** (admin.write).
2. **Flag** with reason → persists metadata + admin notification.
3. **Reverse** on completed tx with reason → ledger reversal + notification.

### 6. Wallets & users

1. **Customers** → block/unblock, KYC patch, role change (DB + audit).
2. **Active Wallets** → freeze/unfreeze.

### 7. Operations

1. **Operations** → service health from `GET /admin/system/status`, pause processing, notification list.

## API routes (new/updated)

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/v1/admin/notifications?type&category&is_read&q` | Admin-only notification feed |
| GET | `/api/v1/admin/activity` | Platform activity (audit log slice) |
| POST | `/api/v1/admin/transactions/{id}/review` | Approve/reject pending (existing, wired in UI) |

Existing routes used by the control center: `/admin/users/*`, `/admin/wallets/*`, `/admin/security/*`, `/admin/audit-logs`, `/admin/risk/*`, `/admin/system/status`, `/admin/cases/*`.

## Files changed (summary)

**Backend (`kyd-payment-system`):**

- `internal/adminnotify/notifier.go` (new)
- `internal/repository/postgres/notification.go`
- `internal/repository/postgres/user.go`
- `internal/handler/system.go`
- `internal/security/service.go`
- `internal/payment/service.go`
- `cmd/payment/main.go`
- `cmd/seed/main.go`

**Admin (`admin/`):**

- `components/dashboard/AdminNotificationBell.tsx` (new)
- `components/monitoring/CustomerActivityFeed.tsx` (new)
- `components/notifications/NotificationFilters.tsx` (new)
- `components/dashboard/header.tsx`, `sidebar.tsx`
- `app/(dashboard)/notifications/page.tsx`, `page.tsx`, `ops/page.tsx`, `transactions/page.tsx`
- `components/transactions/TransactionDetail.tsx`
- `lib/api.ts`, `lib/constants.ts`
- `docs/SUPER_USER_MONITORING.md` (this file)
