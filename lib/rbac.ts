/** Route and navigation permission requirements (must match backend enforcers). */

export type NavItem = {
  /** next-intl key under Sidebar.items */
  titleKey: string
  href: string
  icon: string
  /** Minimum read permission to view this route */
  permission?: string
  /** Permission required for write actions on this route */
  writePermission?: string
}

/** Path prefix → read permission for route guards */
export const ROUTE_READ_PERMISSIONS: Record<string, string> = {
  "/": "ops.read",
  "/users": "users.read",
  "/merchants": "users.read",
  "/transactions": "transactions.read",
  "/forex": "ops.read",
  "/banking": "banking.read",
  "/treasury": "banking.read",
  "/activity": "audit.read",
  "/approvals": "security.read",
  "/blockchain": "wallets.read",
  "/wallets": "wallets.read",
  "/compliance": "users.read",
  "/notifications": "notifications.read",
  "/security": "security.read",
  "/audit": "audit.read",
  "/ops": "ops.read",
  "/cases": "security.read",
  "/reports": "ops.read",
  "/settings": "admin.read",
  "/support": "users.read",
}

export function permissionForPath(pathname: string): string | null {
  if (!pathname || pathname === "/login") return null
  const normalized = pathname.split("?")[0].replace(/\/$/, "") || "/"
  const entries = Object.entries(ROUTE_READ_PERMISSIONS).sort(
    (a, b) => b[0].length - a[0].length
  )
  for (const [prefix, perm] of entries) {
    if (normalized === prefix || normalized.startsWith(`${prefix}/`)) {
      return perm
    }
  }
  return "admin.read"
}

export function writePermissionForPath(pathname: string): string | null {
  const read = permissionForPath(pathname)
  if (!read) return null
  if (read.endsWith(".read")) {
    return `${read.slice(0, -5)}.write`
  }
  return "admin.write"
}
