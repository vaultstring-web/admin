'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { getActivityFeed } from '@/lib/api';

const POLL_INTERVAL_MS = 20_000;

export type LiveActivityRow = {
  id: string;
  action: string;
  title?: string;
  description?: string;
  user_email?: string;
  entity_type?: string;
  entity_id?: string;
  ip_address?: string;
  created_at: string;
};

function mergeActivityRows(prev: LiveActivityRow[], incoming: LiveActivityRow[], cap = 200): LiveActivityRow[] {
  if (incoming.length === 0) return prev;
  const ids = new Set(prev.map((r) => r.id));
  const fresh = incoming.filter((r) => !ids.has(r.id));
  if (fresh.length === 0) return prev;
  const merged = [...fresh, ...prev].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  return merged.slice(0, cap);
}

function latestTimestamp(rows: LiveActivityRow[]): string | null {
  if (rows.length === 0) return null;
  return rows.reduce((latest, row) => {
    return new Date(row.created_at).getTime() > new Date(latest).getTime() ? row.created_at : latest;
  }, rows[0].created_at);
}

export function useLiveActivity(initialLimit = 120) {
  const [rows, setRows] = useState<LiveActivityRow[]>([]);
  const [loading, setLoading] = useState(true);
  const sinceRef = useRef<string | null>(null);

  const applyIncoming = useCallback((incoming: LiveActivityRow[]) => {
    setRows((prev) => {
      const merged = mergeActivityRows(prev, incoming);
      const latest = latestTimestamp(merged);
      if (latest) sinceRef.current = latest;
      return merged;
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setInterval> | null = null;

    const load = async (since?: string) => {
      const res = await getActivityFeed(since ? 50 : initialLimit, 0, since);
      if (cancelled) return;
      const items = (res.data?.items || []) as LiveActivityRow[];
      if (since) {
        applyIncoming(items);
      } else {
        setRows(items);
        const latest = latestTimestamp(items);
        if (latest) sinceRef.current = latest;
      }
      setLoading(false);
    };

    void load();
    timer = setInterval(() => {
      if (sinceRef.current) {
        void load(sinceRef.current);
      }
    }, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
    };
  }, [initialLimit, applyIncoming]);

  return { rows, loading };
}
