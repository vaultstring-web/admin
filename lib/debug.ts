const DEBUG_ENABLED =
  process.env.NODE_ENV === 'development' &&
  (process.env.NEXT_PUBLIC_DEBUG === '1' ||
    process.env.NEXT_PUBLIC_VS_ADMIN_DEBUG === '1' ||
    process.env.NEXT_PUBLIC_VS_ADMIN_DEV_BYPASS === '1');

/** Structured debug logging for local API/RBAC testing. Never logs secrets. */
export function debugLog(
  scope: string,
  message: string,
  data?: Record<string, unknown>
): void {
  if (!DEBUG_ENABLED) return;
  if (data) {
    console.info(`[VS:${scope}] ${message}`, data);
  } else {
    console.info(`[VS:${scope}] ${message}`);
  }
}

export function debugPermission(required: string, granted: boolean, perms: string[]): void {
  debugLog('RBAC', `${required} → ${granted ? 'allow' : 'deny'}`, {
    permissionCount: perms.length,
    sample: perms.slice(0, 8),
  });
}

export function debugApi(method: string, endpoint: string, status?: number): void {
  debugLog('API', `${method} ${endpoint}`, status !== undefined ? { status } : undefined);
}
