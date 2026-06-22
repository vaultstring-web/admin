// Authentication and session management utilities
import { API_BASE } from './constants';

export interface User {
  id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  user_type?: string;
  roles?: string[];
  permissions?: string[];
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

// Primary session: Bearer token from login JSON (reliable with Next.js rewrites).
// HttpOnly cookies may still be set by the gateway when applicable.

const ACCESS_TOKEN_KEY = 'vs_access_token';

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return sessionStorage.getItem(ACCESS_TOKEN_KEY);
}

export function setAccessToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  if (!token) sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  else sessionStorage.setItem(ACCESS_TOKEN_KEY, token);
}

// Get user from localStorage
export function getUser(): User | null {
  if (typeof window === 'undefined') return null;
  const userStr = localStorage.getItem('vs_user');
  if (!userStr) return null;
  try {
    return JSON.parse(userStr) as User;
  } catch {
    return null;
  }
}

// Set user only (cookie carries the token)
export function setAuth(user: User): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem('vs_user', JSON.stringify(user));
}

// Clear auth data
export function clearAuth(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('vs_user');
  sessionStorage.removeItem(ACCESS_TOKEN_KEY);
}

// Validate token with backend and handle definitive invalid sessions
export async function validateSession(): Promise<{ valid: boolean; user?: User }> {
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    const token = getAccessToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const response = await fetch(`${API_BASE}/auth/me`, {
      headers,
      credentials: 'include',
    });

    // Any auth/server validation failure is treated as invalid session.
    if (response.status === 401 || response.status === 403) {
      return { valid: false };
    }

    if (!response.ok) {
      return { valid: false };
    }

    const data = await response.json();
    const user = data.user || data;
    
    // Update stored user info
    if (user) {
      localStorage.setItem('vs_user', JSON.stringify(user));
    }

    return { valid: true, user };
  } catch {
    return { valid: false };
  }
}

// Logout function - only called when user explicitly clicks logout
export async function logout(): Promise<void> {
  // Always clear local auth data first
  clearAuth();
  
  // Call backend logout endpoint if available (non-blocking)
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    const token = getAccessToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    await fetch(`${API_BASE}/auth/logout`, {
      method: 'POST',
      headers,
      credentials: 'include',
    }).catch(() => {});
  } catch {}
}

// Check if user is admin
export function isAdmin(): boolean {
  const user = getUser();
  return user?.user_type?.toLowerCase() === 'admin';
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const payload = parts[1];
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
    const decoded = atob(padded);
    return JSON.parse(decoded) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function getPermissions(): string[] {
  const token = getAccessToken();
  if (!token) return [];
  const payload = decodeJwtPayload(token);
  if (!payload) return [];
  const raw = payload.permissions;
  if (Array.isArray(raw)) {
    return raw.map((p) => String(p)).filter(Boolean);
  }
  if (typeof raw === 'string') {
    return raw.split(',').map((p) => p.trim()).filter(Boolean);
  }
  return [];
}

/**
 * Browser-only synthetic "admin viewer" for local UI testing.
 * Disabled in production: requires NODE_ENV=development AND explicit flag.
 */
export function isVsAdminDevBypassEnabled(): boolean {
  if (process.env.NODE_ENV !== 'development') return false;
  const flag = process.env.NEXT_PUBLIC_VS_ADMIN_DEV_BYPASS;
  return flag === '1' || flag?.toLowerCase() === 'true';
}

/** Read permissions used by admin route guards (dev bypass + cookie-session fallback). */
const ADMIN_UI_READ_PERMISSIONS = [
  'admin.read',
  'ops.read',
  'users.read',
  'transactions.read',
  'wallets.read',
  'security.read',
  'audit.read',
  'notifications.read',
  'banking.read',
] as const;

function getEffectivePermissions(): string[] {
  const fromToken = getPermissions();
  const grants = new Set(fromToken);

  if (isVsAdminDevBypassEnabled()) {
    for (const p of ADMIN_UI_READ_PERMISSIONS) grants.add(p);
    return [...grants];
  }

  return fromToken;
}

export function getRoles(): string[] {
  const token = getAccessToken();
  if (!token) return [];
  const payload = decodeJwtPayload(token);
  if (!payload) return [];
  const raw = payload.roles;
  if (Array.isArray(raw)) {
    return raw.map((r) => String(r)).filter(Boolean);
  }
  if (typeof raw === 'string') {
    return raw.split(',').map((r) => r.trim()).filter(Boolean);
  }
  return [];
}

export function hasPermission(required: string): boolean {
  const perms = getEffectivePermissions();
  if (!required) return true;
  return perms.some((p) => {
    if (p === '*' || p === required) return true;
    if (p.endsWith('.*')) {
      const prefix = p.slice(0, -2);
      return required.startsWith(`${prefix}.`);
    }
    return false;
  });
}

