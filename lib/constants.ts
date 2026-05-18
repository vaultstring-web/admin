// Route paths and application constants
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
  BLOCKCHAIN: "/blockchain",
  WALLETS: "/wallets",
  COMPLIANCE: "/compliance",
  NOTIFICATIONS: "/notifications",
  SECURITY: "/security",
  AUDIT: "/audit",
  OPS: "/ops",
  CASES: "/cases",
  SETTINGS: "/settings",
  REPORTS: "/reports",
} as const

// Navigation menu structure
export const NAV_GROUPS = {
  overview: {
    title: "Overview",
    items: [{ title: "Dashboard", href: ROUTES.DASHBOARD, icon: "LayoutDashboard" }],
  },
  securityCenter: {
    title: "Security Center",
    items: [
      { title: "Threat Monitor", href: ROUTES.SECURITY, icon: "ShieldCheck" },
      { title: "Audit Trail", href: ROUTES.AUDIT, icon: "FileCheck" },
      { title: "Cases", href: ROUTES.CASES, icon: "FolderKanban" },
      { title: "Compliance", href: ROUTES.COMPLIANCE, icon: "FileCheck" },
    ],
  },
  usersAccounts: {
    title: "Users & Accounts",
    items: [
      { title: "Customers", href: ROUTES.USERS, icon: "Users" },
      { title: "Merchants", href: ROUTES.MERCHANTS, icon: "Store" },
      { title: "Active Wallets", href: ROUTES.WALLETS, icon: "Wallet" },
    ],
  },
  finance: {
    title: "Transactions & Finance",
    items: [
      { title: "Transactions", href: ROUTES.TRANSACTIONS, icon: "ArrowLeftRight" },
      { title: "Forex Rates", href: ROUTES.FOREX, icon: "DollarSign" },
      { title: "Banking", href: ROUTES.BANKING, icon: "Building2" },
      { title: "Blockchain", href: ROUTES.BLOCKCHAIN, icon: "Box" },
    ],
  },
  reporting: {
    title: "Reporting",
    items: [
      { title: "Operations", href: ROUTES.OPS, icon: "HelpCircle" },
      { title: "Reports", href: ROUTES.REPORTS, icon: "BarChart3" },
    ],
  },
}

export const API_BASE = typeof window === 'undefined'
  ? (process.env.GATEWAY_INTERNAL_URL || process.env.NEXT_PUBLIC_GATEWAY_URL || 'http://127.0.0.1:9000') + '/api/v1'
  : '/api/v1';
