"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useSession } from "@/hooks/useSession";
import {
  getSystemStats,
  getTransactionVolume,
  getRiskAlerts,
  getSystemStatus,
  getCompanyProfile,
  getAuditIntegrity,
  getForexRates,
  type SystemStats,
  type ServiceStatus,
  type CompanyProfileResponse,
  type TransactionVolume,
} from "@/lib/api";
import { PageHeader } from "@/components/enterprise/PageHeader";
import { AttentionPanel } from "@/components/ops/AttentionPanel";
import { WorkQueueCards } from "@/components/ops/WorkQueueCards";
import { BusinessCommandHeader } from "@/components/dashboard/BusinessCommandHeader";
import { LiveActivityFeed } from "@/components/dashboard/LiveActivityFeed";
import { buildAttentionItems, type EnrichedRiskAlert } from "@/lib/opsMappers";
import type { AttentionItem, WorkQueueCounts } from "@/lib/opsTypes";

const SystemHealth = dynamic(() => import("@/components/dashboard/SystemHealth").then((m) => m.SystemHealth), {
  ssr: false,
  loading: () => <div className="h-[200px] animate-pulse bg-muted/20 rounded-lg" />,
});

function readServices(data: unknown): ServiceStatus[] {
  if (!data || typeof data !== "object") return [];
  const raw = (data as Record<string, unknown>).services;
  return Array.isArray(raw) ? (raw as ServiceStatus[]) : [];
}

function readRiskAlerts(data: unknown): EnrichedRiskAlert[] {
  if (!data || typeof data !== "object") return [];
  const raw = (data as Record<string, unknown>).alerts;
  if (!Array.isArray(raw)) return [];
  return raw as EnrichedRiskAlert[];
}

type ForexTile = { pair: string; rate: number; available: boolean };

// Extracts a real MWK/CNY rate from the /forex/rates response (handles inverse).
function readForexRate(data: unknown): ForexTile {
  const fallback: ForexTile = { pair: "MWK/CNY", rate: 0, available: false };
  if (!data || typeof data !== "object") return fallback;
  const rows = (data as Record<string, unknown>).rates;
  if (!Array.isArray(rows)) return fallback;
  for (const row of rows as Array<Record<string, unknown>>) {
    const base = String(row.base_currency || "").toUpperCase();
    const target = String(row.target_currency || "").toUpperCase();
    const rate = Number(row.rate);
    if (!Number.isFinite(rate) || rate <= 0) continue;
    if (base === "MWK" && target === "CNY") return { pair: "MWK/CNY", rate, available: true };
    if (base === "CNY" && target === "MWK") return { pair: "MWK/CNY", rate: 1 / rate, available: true };
  }
  return fallback;
}

type OpsDashboardState = {
  stats: SystemStats;
  volumeHistory: TransactionVolume[];
  companyProfile?: CompanyProfileResponse;
  attentionItems: AttentionItem[];
  workQueue: WorkQueueCounts;
  integrityFailed: number;
  health: {
    uptime24h: number;
    uptime30d: number;
    avgLatencyMs: number;
    errorRate: number;
    processingLatencyMs: number;
  };
  forex: { pair: string; rate: number; status: string };
  lastRefresh: string;
};

const EMPTY_STATS: SystemStats = {
  total_transactions: 0,
  completed: 0,
  pending: 0,
  pending_approvals: 0,
  flagged: 0,
  total_volume: 0,
  total_fees: 0,
  active_users: 0,
};

export default function DashboardPage() {
  const { isAuthenticated, isLoading: sessionLoading } = useSession();
  const [data, setData] = useState<OpsDashboardState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (sessionLoading || !isAuthenticated) return;

    const fetchDashboardData = async () => {
      setLoading(true);
      setError(null);

      try {
        const [statsRes, volumeRes, alertsRes, statusRes, profileRes, integrityRes, forexRes] = await Promise.all([
          getSystemStats(),
          getTransactionVolume(6),
          getRiskAlerts(12, 0),
          getSystemStatus(),
          getCompanyProfile(),
          getAuditIntegrity(500),
          getForexRates(),
        ]);

        const stats = statsRes.data || EMPTY_STATS;
        const volumes = Array.isArray(volumeRes.data) ? volumeRes.data : [];
        const riskAlerts = readRiskAlerts(alertsRes.data);
        const services = readServices(statusRes.data);
        const companyProfile = profileRes.data;
        const forexTile = readForexRate(forexRes.data);
        const forexService = services.find((s) => s.id === "forex");

        const totalUptime = services.reduce((acc, s) => acc + (s.uptime || 0), 0);
        const avgUptime = services.length > 0 ? totalUptime / services.length : 100;
        const totalLatency = services.reduce((acc, s) => acc + (s.latency_ms || 0), 0);
        const avgLatency = services.length > 0 ? totalLatency / services.length : 0;

        const attentionItems = buildAttentionItems(riskAlerts, stats, services);
        const queues = stats.approval_queues;

        setData({
          stats,
          volumeHistory: volumes,
          companyProfile,
          attentionItems,
          workQueue: {
            pendingKyc: queues?.kyc ?? 0,
            pendingApprovals: queues?.transactions ?? stats.pending_approvals ?? 0,
            openSecurityEvents: stats.open_security_events ?? companyProfile?.security.open_or_investigating_events ?? 0,
            openCases: stats.open_cases ?? 0,
            failedSettlements: stats.failed_settlements ?? Number(stats.failed_transactions_today ?? 0),
            pendingTreasury: queues?.treasury ?? 0,
          },
          integrityFailed: integrityRes.data?.failed_events ?? 0,
          health: {
            uptime24h: Number(avgUptime.toFixed(2)),
            uptime30d: Number(avgUptime.toFixed(2)),
            avgLatencyMs: Math.round(avgLatency),
            errorRate: (stats.flagged / (stats.total_transactions || 1)) * 100,
            processingLatencyMs: services.find((s) => s.id === "core-api")?.latency_ms || 0,
          },
          forex: {
            pair: forexTile.pair,
            rate: forexTile.rate,
            status: forexService?.status || (forexTile.available ? "operational" : "outage"),
          },
          lastRefresh: new Date().toISOString(),
        });
      } catch (err: unknown) {
        console.error("Failed to fetch dashboard data:", err);
        const errorMsg = err instanceof Error ? err.message : "Failed to load dashboard data";
        setError(errorMsg);
        if (errorMsg.includes("gateway") || errorMsg.includes("CORS") || errorMsg.includes("Failed to fetch")) {
          setError("Cannot connect to API gateway. Please ensure the backend services are running on port 9000.");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
    const interval = setInterval(fetchDashboardData, 30000);
    return () => clearInterval(interval);
  }, [sessionLoading, isAuthenticated]);

  if (sessionLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent mb-4" />
          <p className="text-sm text-muted-foreground">Loading operations center…</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
        <p className="text-red-600 dark:text-red-400 font-medium">Error: {error || "Failed to load dashboard"}</p>
      </div>
    );
  }

  // Real monthly volume per currency from transaction history.
  const vh = data.volumeHistory;
  const latest = vh.length > 0 ? vh[vh.length - 1] : undefined;
  const prev = vh.length > 1 ? vh[vh.length - 2] : undefined;
  const trendOf = (cur: number, before: number) => (before > 0 ? Number((((cur - before) / before) * 100).toFixed(1)) : 0);
  const forexOperational = data.forex.status === "operational" && data.forex.rate > 0;

  const legacyHealthData = {
    transactions: { current: data.stats.total_transactions, previous: 0, trend: 0 },
    users: {
      customers: { current: data.stats.active_customers ?? 0, previous: 0, trend: 0 },
      merchants: { current: 0, previous: 0, trend: 0 },
    },
    volume: {
      mwk: { current: Number(latest?.mwk ?? 0), previous: Number(prev?.mwk ?? 0), trend: trendOf(Number(latest?.mwk ?? 0), Number(prev?.mwk ?? 0)) },
      cny: { current: Number(latest?.cny ?? 0), previous: Number(prev?.cny ?? 0), trend: trendOf(Number(latest?.cny ?? 0), Number(prev?.cny ?? 0)) },
      zmw: { current: Number(latest?.zmw ?? 0), previous: Number(prev?.zmw ?? 0), trend: trendOf(Number(latest?.zmw ?? 0), Number(prev?.zmw ?? 0)) },
    },
    earnings: { total: Number(data.stats.total_fees), currency: "MWK", trend: 0 },
    health: data.health,
    forex: {
      pair: data.forex.pair,
      rate: data.forex.rate,
      status: (forexOperational ? "Live" : "Unavailable") as "Live" | "Unavailable",
      lastUpdated: data.lastRefresh,
      trend: "neutral" as const,
    },
    alerts: [],
    lastRefresh: data.lastRefresh,
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Operations center"
        description="Money, operational health, and live user activity — built for scale."
        meta={`Last updated ${new Date(data.lastRefresh).toLocaleTimeString()}`}
      />

      <BusinessCommandHeader
        stats={data.stats}
        companyProfile={data.companyProfile}
        volumeHistory={data.volumeHistory}
      />

      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Operational health</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <AttentionPanel items={data.attentionItems} integrityFailed={data.integrityFailed} />
          <WorkQueueCards counts={data.workQueue} />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Live user activity</h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <LiveActivityFeed limit={10} />
          </div>
          <SystemHealth data={legacyHealthData} />
        </div>
      </section>
    </div>
  );
}
