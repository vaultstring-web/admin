"use client";

import { useEffect, useState } from "react";
import dynamic from 'next/dynamic';
import { useSession } from "@/hooks/useSession";
import { getUsers, getForexRates, getSystemStats, getTransactionVolume, getRiskAlerts, getSystemStatus } from "@/lib/api";
import type { DashboardData, Alert } from "@/components/dashboard/types";

// Lazy load dashboard components
const KpiSummary = dynamic(() => import("@/components/dashboard/KpiSummary").then(mod => mod.KpiSummary), {
  ssr: false,
  loading: () => <div className="h-[120px] w-full animate-pulse bg-muted/20 rounded-2xl" />
});

const SystemHealth = dynamic(() => import("@/components/dashboard/SystemHealth").then(mod => mod.SystemHealth), {
  ssr: false,
  loading: () => <div className="h-[300px] w-full animate-pulse bg-muted/20 rounded-2xl" />
});

const ForexStatus = dynamic(() => import("@/components/dashboard/ForexStatus").then(mod => mod.ForexStatus), {
  ssr: false,
  loading: () => <div className="h-[200px] w-full animate-pulse bg-muted/20 rounded-2xl" />
});

const AlertsSection = dynamic(() => import("@/components/dashboard/AlertsSection").then(mod => mod.AlertsSection), {
  ssr: false,
  loading: () => <div className="h-[200px] w-full animate-pulse bg-muted/20 rounded-2xl" />
});

const TransactionVolumeChart = dynamic(() => import("@/components/reports/TransactionVolumeChart").then(mod => mod.TransactionVolumeChart), {
  ssr: false,
  loading: () => <div className="h-[400px] w-full animate-pulse bg-muted/20 rounded-2xl" />
});

type ForexRate =
  | { pair?: string; from_currency?: string; to_currency?: string; rate?: number }
  | { base_currency?: string; target_currency?: string; rate?: number };

type ServiceStatus = {
  id: string;
  uptime: number;
  latency_ms?: number;
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function readRiskAlerts(data: unknown): Array<Record<string, unknown>> {
  if (!isRecord(data)) return [];
  const raw = data.alerts;
  if (!Array.isArray(raw)) return [];
  return raw.filter((x): x is Record<string, unknown> => isRecord(x));
}

function readForexRates(data: unknown): ForexRate[] {
  if (!isRecord(data)) return [];
  const raw = data.rates;
  if (!Array.isArray(raw)) return [];
  return raw as ForexRate[];
}

function readServices(data: unknown): ServiceStatus[] {
  if (!isRecord(data)) return [];
  const raw = data.services;
  if (!Array.isArray(raw)) return [];
  return raw as ServiceStatus[];
}

export default function DashboardPage() {
  const { isAuthenticated, isLoading: sessionLoading } = useSession();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (sessionLoading || !isAuthenticated) {
      return;
    }

    const fetchDashboardData = async () => {
      setLoading(true);
      setError(null);

      try {
        // Fetch real data from backend endpoints
        const [
          usersResponse, 
          statsResponse, 
          volumeResponse, 
          alertsResponse,
          forexResponse,
          statusResponse
        ] = await Promise.all([
          getUsers(1000, 0), // Fetch more users to get accurate counts
          getSystemStats(),
          getTransactionVolume(6), // Get last 6 months for chart and trend calculation
          getRiskAlerts(10, 0),
          getForexRates(),
          getSystemStatus(),
        ]);

        // Process Users Data
        const usersData = Array.isArray(usersResponse.data?.users) ? usersResponse.data!.users : [];
        const customers = usersData.filter((u) => u.user_type === "individual").length;
        const merchants = usersData.filter((u) => u.user_type === "merchant").length;

        // Process System Stats
        const stats = statsResponse.data || {
          total_transactions: 0,
          completed: 0,
          pending: 0,
          pending_approvals: 0,
          flagged: 0,
          total_volume: 0,
          total_fees: 0
        };

        // Process Volume Data (Trends)
        const volumes = Array.isArray(volumeResponse.data) ? volumeResponse.data : [];
        // Sort by date/period if needed, assuming backend returns sorted
        // backend returns: ORDER BY DATE_TRUNC('month', created_at) ASC
        // So last item is current month, second to last is previous month
        const currentMonth = volumes[volumes.length - 1] || { mwk: 0, cny: 0, zmw: 0, total: 0 };
        const prevMonth = volumes[volumes.length - 2] || { mwk: 0, cny: 0, zmw: 0, total: 0 };

        const calculateTrend = (curr: number, prev: number) => {
          if (prev === 0) return curr > 0 ? 100 : 0;
          return ((curr - prev) / prev) * 100;
        };

        const mwkVolume = Number(currentMonth.mwk);
        const mwkPrev = Number(prevMonth.mwk);
        const cnyVolume = Number(currentMonth.cny);
        const cnyPrev = Number(prevMonth.cny);
        const zmwVolume = Number(currentMonth.zmw);
        const zmwPrev = Number(prevMonth.zmw);

        // Process Alerts
        const riskAlerts = readRiskAlerts(alertsResponse.data);
        const dashboardAlerts: Alert[] = riskAlerts.map((alert) => ({
          id: String(alert.id ?? ''),
          severity: 'Warning', // Map from alert.severity if available, else default
          category: 'Transaction',
          message: `Flagged Transaction: ${String(alert.reference ?? '')} - ${String(alert.flag_reason ?? 'Suspicious activity')}`,
          timestamp: String(alert.created_at ?? ''),
          isRead: false
        }));
        
        // Add generic system alert if needed
        if (stats.pending_approvals > 5) {
          dashboardAlerts.push({
            id: 'sys-pending',
            severity: 'Info',
            category: 'System',
            message: `${stats.pending_approvals} transactions pending approval`,
            timestamp: new Date().toISOString(),
            isRead: false
          });
        }

        // Process Forex
        const forexData = readForexRates(forexResponse.data);
        const mwkRate =
          forexData.find((r) =>
            'pair' in r && r.pair
              ? r.pair === "MWK/CNY"
              : (r.from_currency === "MWK" && r.to_currency === "CNY") ||
                (r.from_currency === "CNY" && r.to_currency === "MWK")
          )?.rate;

        // Process System Status
        const services = readServices(statusResponse.data);
        // Calculate averages from real service data
        const totalUptime = services.reduce((acc: number, curr) => acc + curr.uptime, 0);
        const avgUptime = services.length > 0 ? totalUptime / services.length : 100;
        
        const totalLatency = services.reduce(
          (acc: number, curr) => acc + (curr.latency_ms || 0),
          0
        );
        const avgLatency = services.length > 0 ? totalLatency / services.length : 0;

        const dashboardData: DashboardData = {
          transactions: {
            current: stats.total_transactions,
            previous: 0, 
            trend: 0, 
          },
          users: {
            customers: {
              current: customers,
              previous: 0,
              trend: 0,
            },
            merchants: {
              current: merchants,
              previous: 0,
              trend: 0,
            },
          },
          volume: {
            mwk: {
              current: mwkVolume,
              previous: mwkPrev,
              trend: calculateTrend(mwkVolume, mwkPrev),
            },
            cny: {
              current: cnyVolume,
              previous: cnyPrev,
              trend: calculateTrend(cnyVolume, cnyPrev),
            },
            zmw: {
              current: zmwVolume,
              previous: zmwPrev,
              trend: calculateTrend(zmwVolume, zmwPrev),
            },
          },
          volumeHistory: volumes,
          earnings: {
            total: Number(stats.total_fees),
            currency: "MWK",
            trend: 0,
          },
          health: {
            uptime24h: Number(avgUptime.toFixed(2)),
            uptime30d: Number(avgUptime.toFixed(2)), // Use average uptime as proxy for 30d history
            avgLatencyMs: Math.round(avgLatency),
            errorRate: (stats.flagged / (stats.total_transactions || 1)) * 100, // Real error/risk rate
            processingLatencyMs:
              services.find((s) => s.id === 'core-api')?.latency_ms || 0,
          },
          forex: {
            pair: "MWK/CNY",
            rate: typeof mwkRate === "number" ? mwkRate : 0,
            status: typeof mwkRate === "number" ? "Live" : "Unavailable",
            lastUpdated: new Date().toISOString(),
            trend: "neutral",
          },
          alerts: dashboardAlerts,
          lastRefresh: new Date().toISOString(),
        };

        setData(dashboardData);
        setError(null);
      } catch (err: unknown) {
        console.error("Failed to fetch dashboard data:", err);
        const errorMsg =
          err instanceof Error ? err.message : "Failed to load dashboard data";
        setError(errorMsg);
        
        // Check if it's a CORS/gateway error
        if (errorMsg.includes('gateway') || errorMsg.includes('CORS') || errorMsg.includes('Failed to fetch')) {
          setError("Cannot connect to API gateway. Please ensure the backend services are running on port 9000.");
        }
        setData({
          transactions: { current: 0, previous: 0, trend: 0 },
          users: { customers: { current: 0, previous: 0, trend: 0 }, merchants: { current: 0, previous: 0, trend: 0 } },
          volume: { mwk: { current: 0, previous: 0, trend: 0 }, cny: { current: 0, previous: 0, trend: 0 }, zmw: { current: 0, previous: 0, trend: 0 } },
          earnings: { total: 0, currency: 'MWK', trend: 0 },
          health: { uptime24h: 0, uptime30d: 0, avgLatencyMs: 0, errorRate: 0, processingLatencyMs: 0 },
          forex: { pair: "MWK/CNY", rate: 0, status: "Unavailable", lastUpdated: new Date().toISOString(), trend: "neutral" },
          alerts: [],
          lastRefresh: new Date().toISOString(),
        });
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
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#448a33] mb-4"></div>
          <p className="text-sm text-gray-600 dark:text-gray-400">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
        <p className="text-red-600 dark:text-red-400 font-medium">Error: {error || 'Failed to load dashboard'}</p>
        {error?.includes('gateway') && (
          <div className="mt-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
            <p className="text-sm text-yellow-800 dark:text-yellow-200">
              <strong>Backend Services Not Running:</strong> Please ensure the API Gateway is running on port 9000.
              <br />
              Start the backend services using: <code className="bg-yellow-100 dark:bg-yellow-900 px-2 py-1 rounded">powershell -ExecutionPolicy Bypass -File .\scripts\run-supervisor-fixed.ps1</code>
            </p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
          System overview and key metrics • Last updated: {new Date(data.lastRefresh).toLocaleTimeString()}
        </p>
      </div>

      <KpiSummary data={data} />
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TransactionVolumeChart data={data.volumeHistory} />
        <SystemHealth data={data} />
      </div>

      <ForexStatus data={data} />
      <AlertsSection alerts={data?.alerts || []} />
    </div>
  );
}

