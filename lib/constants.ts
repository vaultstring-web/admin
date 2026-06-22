// Route paths and application constants
import type { NavItem } from "./rbac"

export const ROUTES = {
  // Auth routes
  LOGIN: "/login",

  // Dashboard routes
  DASHBOARD: "/",
  USERS: "/users",
  USER_DETAIL: (id: string) => `/users/${id}`,
  MERCHANTS: "/merchants",
  TRANSACTIONS: "/transactions",
  FOREX: "/forex",
  BANKING: "/banking",
  TREASURY: "/treasury",
  BLOCKCHAIN: "/blockchain",
  WALLETS: "/wallets",
  COMPLIANCE: "/compliance",
  NOTIFICATIONS: "/notifications",
  SECURITY: "/security",
  AUDIT: "/audit",
  ACTIVITY: "/activity",
  OPS: "/ops",
  CASES: "/cases",
  APPROVALS: "/approvals",
  SETTINGS: "/settings",
  REPORTS: "/reports",
  SUPPORT: "/support",
} as const

// Navigation menu structure
export const NAV_GROUPS: Record<string, { titleKey: string; items: NavItem[] }> = {
  overview: {
    titleKey: "groups.overview",
    items: [{ titleKey: "items.operationsDashboard", href: ROUTES.DASHBOARD, icon: "LayoutDashboard", permission: "ops.read" }],
  },
  operations: {
    titleKey: "groups.operations",
    items: [
      { titleKey: "items.notifications", href: ROUTES.NOTIFICATIONS, icon: "Bell", permission: "notifications.read", writePermission: "notifications.write" },
      { titleKey: "items.operationsQueue", href: ROUTES.OPS, icon: "HelpCircle", permission: "ops.read", writePermission: "ops.write" },
      { titleKey: "items.reports", href: ROUTES.REPORTS, icon: "BarChart3", permission: "ops.read" },
      { titleKey: "items.support", href: ROUTES.SUPPORT, icon: "HelpCircle", permission: "users.read" },
    ],
  },
  riskOps: {
    titleKey: "groups.riskOps",
    items: [
      { titleKey: "items.securityCenter", href: ROUTES.SECURITY, icon: "ShieldCheck", permission: "security.read", writePermission: "security.write" },
      { titleKey: "items.investigationCases", href: ROUTES.CASES, icon: "FolderKanban", permission: "security.read", writePermission: "security.write" },
      { titleKey: "items.dualApprovals", href: ROUTES.APPROVALS, icon: "UserCheck", permission: "security.read", writePermission: "security.write" },
      { titleKey: "items.compliance", href: ROUTES.COMPLIANCE, icon: "FileCheck", permission: "users.read", writePermission: "users.write" },
      { titleKey: "items.activityMonitor", href: ROUTES.ACTIVITY, icon: "FileCheck", permission: "audit.read" },
    ],
  },
  usersAccounts: {
    titleKey: "groups.usersAccounts",
    items: [
      { titleKey: "items.allCustomers", href: ROUTES.USERS, icon: "Users", permission: "users.read", writePermission: "users.write" },
      { titleKey: "items.merchants", href: ROUTES.MERCHANTS, icon: "Store", permission: "users.read", writePermission: "users.write" },
      { titleKey: "items.wallets", href: ROUTES.WALLETS, icon: "Wallet", permission: "wallets.read", writePermission: "wallets.write" },
    ],
  },
  finance: {
    titleKey: "groups.finance",
    items: [
      { titleKey: "items.transactions", href: ROUTES.TRANSACTIONS, icon: "ArrowLeftRight", permission: "transactions.read", writePermission: "transactions.write" },
      { titleKey: "items.treasury", href: ROUTES.TREASURY, icon: "Landmark", permission: "banking.read", writePermission: "banking.write" },
      { titleKey: "items.banking", href: ROUTES.BANKING, icon: "Building2", permission: "banking.read", writePermission: "banking.write" },
      { titleKey: "items.fxRates", href: ROUTES.FOREX, icon: "DollarSign", permission: "ops.read" },
      { titleKey: "items.blockchainLedger", href: ROUTES.BLOCKCHAIN, icon: "Box", permission: "wallets.read", writePermission: "wallets.write" },
    ],
  },
}

export const API_BASE = typeof window === 'undefined'
  ? (process.env.GATEWAY_INTERNAL_URL || process.env.NEXT_PUBLIC_GATEWAY_URL || 'http://127.0.0.1:9000') + '/api/v1'
  : '/api/v1';
