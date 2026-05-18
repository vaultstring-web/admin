/** Shared response-shape normalization for admin API calls. */

export function isRecord(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

/** Unwrap `{ data: T }` envelopes returned by some gateways. */
export function unwrapApiBody<T>(body: T): T {
  if (!isRecord(body)) return body;
  if (!('data' in body) || body.data === undefined || body.data === null) return body;
  const keys = Object.keys(body);
  if (keys.length === 1) return body.data as T;
  if (keys.length === 2 && ('meta' in body || 'message' in body)) return body.data as T;
  return body;
}

export function pickArray(body: unknown, keys: string[]): unknown[] {
  if (Array.isArray(body)) return body;
  if (!isRecord(body)) return [];
  for (const key of keys) {
    if (Array.isArray(body[key])) return body[key] as unknown[];
  }
  return [];
}

export function pickTotal(body: unknown, fallbackLength: number): number {
  if (!isRecord(body)) return fallbackLength;
  if (typeof body.total === 'number') return body.total;
  if (typeof body.count === 'number') return body.count;
  return fallbackLength;
}

export function formatDecimalField(value: unknown): string {
  if (value === null || value === undefined) return '0';
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (isRecord(value) && 'value' in value) return String(value.value ?? '0');
  return String(value);
}
