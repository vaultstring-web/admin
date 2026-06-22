# Admin RBAC

Role-based access control for the VaultString admin console. Permissions are stored in `admin_schema`, loaded at login, and embedded in JWT claims. The payment service enforces them on every `/api/v1/admin/*` route; the admin UI hides navigation and blocks routes the user cannot access.

## Role matrix

| Role | JWT `roles` | Permissions | Typical use |
|------|-------------|-------------|-------------|
| **super_admin** | `super_admin` | `*` (all) | Platform owner, break-glass |
| **admin** | `admin` | All granular + `admin.*` | Day-to-day operations |
| **compliance_officer** | `compliance_officer` | `admin.read`, `users.read`, `users.write`, `transactions.read`, `audit.read` | KYC, compliance, audit |
| **support** | `support` | `admin.read`, `users.read`, `users.write`, `transactions.read`, `wallets.read`, `notifications.*` | Customer support |
| **viewer** | `viewer` | `admin.read`, `ops.read`, `audit.read`, `transactions.read` | Read-only dashboards & audit |

### Permission → API areas

| Permission | Admin routes |
|------------|--------------|
| `users.read` / `users.write` | `/admin/users/*`, `/admin/compliance/*` |
| `transactions.read` / `transactions.write` | `/admin/transactions/*`, risk, disputes |
| `wallets.read` / `wallets.write` | `/admin/wallets/*`, `/admin/blockchain/*` |
| `security.read` / `security.write` | `/admin/security/*`, `/admin/cases/*` |
| `audit.read` | `/admin/audit-logs/*`, `/admin/audit/logs` |
| `ops.read` / `ops.write` | `/admin/analytics/*`, treasury, `/admin/system/status` |
| `notifications.read` / `notifications.write` | `/admin/notifications/*` |
| `banking.read` / `banking.write` | `/admin/banking/*` |
| `admin.read` / `admin.write` | API keys, platform settings |

## Test accounts (local)

Password for all: **`password123`**

| Email | Role | What you should see |
|-------|------|---------------------|
| `super@kyd.com` | super_admin | Full nav, all actions |
| `admin@kyd.com` | admin | Full nav, all actions |
| `compliance@kyd.com` | compliance_officer | Dashboard, Compliance, Users, Transactions, Audit — no Security/Banking |
| `support@kyd.com` | support | Dashboard, Users, Transactions, Wallets, Notifications |
| `viewer@kyd.com` | viewer | Dashboard, Transactions, Audit, Reports only |

## Setup

1. Apply migration: `002_admin_rbac.up.sql`
2. Run seed: `go run ./cmd/seed` (from `kyd-payment-system/`)
3. Start stack with RBAC enforced (default). To disable: `RBAC_ENFORCEMENT_DISABLED=true`
4. Admin UI: `pnpm dev` in `admin/` — log in with a test account above

## Dev bypass (admin frontend only)

`NEXT_PUBLIC_VS_ADMIN_DEV_BYPASS=1` in **development** adds `admin.read` and `ops.read` only. It does **not** grant `*` or write permissions, and is ignored in production builds.

## Enforcement

- **Gateway**: `/api/v1/admin` requires any admin-scoped permission or `*`
- **Payment service**: per-route middleware (e.g. `users.read` on `GET /admin/users`)
- **Admin UI**: sidebar filtered by permission; `RoutePermissionGuard` blocks deep links

## Assigning roles

```sql
INSERT INTO admin_schema.user_roles (user_id, role_id, assigned_by)
SELECT '<user-uuid>', r.id, NULL
FROM admin_schema.roles r WHERE r.code = 'support'
ON CONFLICT DO NOTHING;
```

User must have `user_type = 'admin'` to log into the admin app.
