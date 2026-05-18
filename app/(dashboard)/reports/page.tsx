'use client';

import { AnalyticsDashboard } from '@/components/reports/AnalyticsDashboard';
import { Shield, RefreshCw, FileDown, Clock, Database, CheckCircle2, ChevronRight } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  getSystemMetrics,
  getEarningsReport,
  getFeeMonitoring,
  getTreasuryWithdrawals,
  createTreasuryWithdrawal,
  approveTreasuryWithdrawal,
  rejectTreasuryWithdrawal,
  type SystemMetrics,
  type EarningsReport,
  type FeeMonitoringResponse,
  type TreasuryWithdrawal,
} from '@/lib/api';
import { useSession } from '@/hooks/useSession';
import { downloadCsv } from '@/lib/csv';

export default function ReportsPage() {
  const { isAuthenticated, isLoading: sessionLoading } = useSession();
  const [refreshKey, setRefreshKey] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null);
  const [earnings, setEarnings] = useState<EarningsReport[]>([]);
  const [feeMonitoring, setFeeMonitoring] = useState<FeeMonitoringResponse | null>(null);
  const [withdrawals, setWithdrawals] = useState<TreasuryWithdrawal[]>([]);
  const [withdrawalsLoading, setWithdrawalsLoading] = useState(false);
  const [withdrawCurrency, setWithdrawCurrency] = useState('MWK');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawDestination, setWithdrawDestination] = useState('');
  const [withdrawReason, setWithdrawReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    setIsRefreshing(true);
    setLoading(true);
    setError(null);
    setWithdrawalsLoading(true);

    try {
      const endDate = new Date().toISOString().split('T')[0];
      const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

      const [metricsRes, earningsRes, feeMonitoringRes, withdrawalsRes] = await Promise.all([
        getSystemMetrics(),
        getEarningsReport(startDate, endDate),
        getFeeMonitoring(),
        getTreasuryWithdrawals(50, 0),
      ]);

      if (metricsRes.data) {
        setMetrics(metricsRes.data);
      }

      if (earningsRes.data?.reports) {
        setEarnings(earningsRes.data.reports);
      }
      if (feeMonitoringRes.data) {
        setFeeMonitoring(feeMonitoringRes.data);
      }
      if (withdrawalsRes.data?.withdrawals) {
        setWithdrawals(withdrawalsRes.data.withdrawals);
      } else {
        setWithdrawals([]);
      }

      
    } catch (err: unknown) {
      console.error('Failed to fetch reports data:', err);
      const message =
        err instanceof Error ? err.message : 'Failed to load reports data';
      setError(message);
    } finally {
      setIsRefreshing(false);
      setLoading(false);
      setWithdrawalsLoading(false);
      setRefreshKey(prev => prev + 1);
    }
  };

  useEffect(() => {
    if (sessionLoading || !isAuthenticated) {
      return;
    }
    fetchData();
  }, [sessionLoading, isAuthenticated]);

  const handleRefresh = () => {
    fetchData();
  };

  const handleExport = () => {
    const rows = earnings.map((r) => ({
      period: r.period,
      currency: r.currency,
      total_earnings: r.total_earnings,
      transaction_count: r.transaction_count,
      avg_earnings_per_tx: r.average_earnings_per_transaction,
    }));
    downloadCsv(
      rows,
      [
        { key: 'period', header: 'Period' },
        { key: 'currency', header: 'Currency' },
        { key: 'total_earnings', header: 'Total earnings' },
        { key: 'transaction_count', header: 'Transaction count' },
        { key: 'avg_earnings_per_tx', header: 'Avg earnings/tx' },
      ],
      `earnings-report-${new Date().toISOString().slice(0, 10)}.csv`
    );
  };

  const earningsTotal = earnings.reduce((sum, r) => sum + (r?.total_earnings || 0), 0);
  const earningsAvg = earnings.length > 0 
    ? (earnings.reduce((sum, r) => sum + (r?.average_earnings_per_transaction || 0), 0) / earnings.length)
    : 0;

  const submitWithdrawal = async () => {
    setWithdrawalsLoading(true);
    try {
      const res = await createTreasuryWithdrawal({
        currency: withdrawCurrency,
        amount: withdrawAmount,
        destination: withdrawDestination,
        reason: withdrawReason || undefined,
      });
      if (res.error) {
        setError(res.error);
        return;
      }
      await fetchData();
      setWithdrawAmount('');
      setWithdrawDestination('');
      setWithdrawReason('');
    } finally {
      setWithdrawalsLoading(false);
    }
  };

  const approve = async (id: string) => {
    setWithdrawalsLoading(true);
    try {
      const res = await approveTreasuryWithdrawal(id);
      if (res.error) {
        setError(res.error);
        return;
      }
      await fetchData();
    } finally {
      setWithdrawalsLoading(false);
    }
  };

  const reject = async (id: string) => {
    const reason = window.prompt('Rejection reason (required):') || '';
    if (!reason.trim()) return;
    setWithdrawalsLoading(true);
    try {
      const res = await rejectTreasuryWithdrawal(id, reason);
      if (res.error) {
        setError(res.error);
        return;
      }
      await fetchData();
    } finally {
      setWithdrawalsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-8 animate-in fade-in duration-700">
      <div className="max-w-7xl mx-auto space-y-10">
        
        {/* Header & Global Actions */}
        <header className="flex items-center justify-between gap-4 pb-2">
          <div className="flex items-center gap-6">
            {/* Title & Badge Group */}
            <div className="flex flex-col">
               <div className="flex items-center gap-3">
                <h1 className="text-2xl font-black tracking-tighter text-foreground uppercase">
                  Analytics
                </h1>
                <ChevronRight className="h-4 w-4 text-muted-foreground/40" />
                <Badge variant="outline" className="border-primary/20 bg-primary/5 text-primary text-[9px] font-black uppercase tracking-widest px-2 py-0 h-5">
                  Live Insights
                </Badge>
              </div>
              <p className="text-[11px] text-muted-foreground font-medium uppercase tracking-wider mt-0.5">
                Business Intelligence Dashboard <span className="mx-1 text-muted-foreground/30">•</span> v2.4.0
              </p>
            </div>

            <Separator orientation="vertical" className="h-10 hidden lg:block" />

            {/* Quick Summary (Visible on Desktop) */}
            <div className="hidden lg:flex items-center gap-8">
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-tighter">Backend Status</span>
                <span className="text-xs font-bold text-brand-green flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-green animate-pulse" />
                  Live
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-tighter">Active Sync</span>
                <span className="text-xs font-bold font-mono tracking-tight">
                  {metrics?.last_updated ? new Date(metrics.last_updated).toLocaleTimeString() : "N/A"}
                </span>
              </div>
            </div>
          </div>

          {/* Action Group */}
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="rounded-xl h-10 px-4 border-border/60 font-bold gap-2 hover:bg-muted/50 transition-all text-xs"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              {isRefreshing ? 'Syncing...' : 'Sync'}
            </Button>
            <Button
              onClick={handleExport}
              disabled={earnings.length === 0}
              className="rounded-xl h-10 px-5 bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20 font-bold gap-2 text-xs"
            >
              <FileDown className="h-3.5 w-3.5" />
              Export
            </Button>
          </div>
        </header>

        {/* Earnings Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-border/50 bg-card p-5">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70">Fee Earnings (30d)</p>
            <p className="text-2xl font-black tracking-tight text-foreground mt-1">
              MK {(earningsTotal / 1_000_000).toFixed(2)}M
            </p>
          </div>
          <div className="rounded-2xl border border-border/50 bg-card p-5">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70">Avg Earnings / Transaction</p>
            <p className="text-2xl font-black tracking-tight text-foreground mt-1">
              MK {earningsAvg.toLocaleString(undefined, { maximumFractionDigits: 2 })}
            </p>
          </div>
          <div className="rounded-2xl border border-border/50 bg-card p-5">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70">Last Updated</p>
            <p className="text-2xl font-black tracking-tight text-foreground mt-1">
              {metrics?.last_updated ? new Date(metrics.last_updated).toLocaleString() : '—'}
            </p>
          </div>
        </div>

        {/* Company earnings wallet (Treasury) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-border/50 bg-card p-5">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70 mb-3">
              Fee Earnings by Currency
            </p>
            <div className="space-y-2">
              {(feeMonitoring?.earnings_by_currency || []).map((row) => (
                <div key={row.currency} className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-muted-foreground">{row.currency}</span>
                  <span className="font-black text-foreground">
                    {Number(row.total_fees || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                  </span>
                </div>
              ))}
              {(feeMonitoring?.earnings_by_currency || []).length === 0 && (
                <p className="text-xs text-muted-foreground">No fee earnings yet.</p>
              )}
            </div>
          </div>
          <div className="rounded-2xl border border-border/50 bg-card p-5">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70 mb-3">
              Company Earnings Wallet Balances (Treasury)
            </p>
            <div className="space-y-2">
              {(feeMonitoring?.treasury_wallets || []).map((w) => (
                <div key={w.wallet_id} className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-muted-foreground">{w.currency}</span>
                  <span className="font-black text-foreground">
                    {Number(w.available_balance || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                  </span>
                </div>
              ))}
              {(feeMonitoring?.treasury_wallets || []).length === 0 && (
                <p className="text-xs text-muted-foreground">Treasury wallets not initialized.</p>
              )}
            </div>
          </div>
        </div>

        {/* Treasury Withdrawals */}
        <div className="rounded-2xl border border-border/50 bg-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70">
                Treasury Withdrawals (Earnings Wallet)
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Initiate and approve/reject treasury withdrawals with an auditable trail.
              </p>
            </div>
            <Badge variant="outline" className="text-[9px] font-black uppercase tracking-widest">
              {withdrawalsLoading ? 'Syncing' : 'Live'}
            </Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70">Currency</p>
              <select
                value={withdrawCurrency}
                onChange={(e) => setWithdrawCurrency(e.target.value)}
                className="w-full h-10 rounded-xl border border-border/60 bg-background px-3 text-sm"
              >
                <option value="MWK">MWK</option>
                <option value="CNY">CNY</option>
                <option value="ZMW">ZMW</option>
              </select>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70">Amount</p>
              <input
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                placeholder="e.g. 2500.00"
                className="w-full h-10 rounded-xl border border-border/60 bg-background px-3 text-sm"
              />
            </div>
            <div className="space-y-1 md:col-span-2">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70">Destination</p>
              <input
                value={withdrawDestination}
                onChange={(e) => setWithdrawDestination(e.target.value)}
                placeholder="Bank account / wallet address / payout ref"
                className="w-full h-10 rounded-xl border border-border/60 bg-background px-3 text-sm"
              />
            </div>
            <div className="space-y-1 md:col-span-4">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70">Reason (optional)</p>
              <input
                value={withdrawReason}
                onChange={(e) => setWithdrawReason(e.target.value)}
                placeholder="Why this withdrawal is needed"
                className="w-full h-10 rounded-xl border border-border/60 bg-background px-3 text-sm"
              />
            </div>
          </div>

          <div className="flex items-center justify-end">
            <Button
              onClick={submitWithdrawal}
              disabled={!withdrawAmount.trim() || !withdrawDestination.trim() || withdrawalsLoading}
              className="rounded-xl h-10 px-5 font-bold text-xs"
            >
              Create withdrawal
            </Button>
          </div>

          <div className="border-t border-border/40 pt-4">
            <div className="overflow-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[10px] uppercase tracking-widest text-muted-foreground/70">
                    <th className="py-2 pr-3">Reference</th>
                    <th className="py-2 pr-3">Currency</th>
                    <th className="py-2 pr-3">Amount</th>
                    <th className="py-2 pr-3">Destination</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {withdrawals.map((w) => (
                    <tr key={w.id} className="border-t border-border/30">
                      <td className="py-2 pr-3 font-mono text-xs">{w.reference}</td>
                      <td className="py-2 pr-3 font-semibold">{w.currency}</td>
                      <td className="py-2 pr-3 font-bold">{String(w.amount)}</td>
                      <td className="py-2 pr-3 truncate max-w-[320px]">{w.destination}</td>
                      <td className="py-2 pr-3">
                        <Badge variant="outline" className="text-[9px] font-black uppercase tracking-widest">
                          {w.status}
                        </Badge>
                      </td>
                      <td className="py-2 pr-3 text-right">
                        {String(w.status).toLowerCase() === 'pending' ? (
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="outline"
                              className="h-8 rounded-xl text-xs"
                              onClick={() => reject(w.id)}
                              disabled={withdrawalsLoading}
                            >
                              Reject
                            </Button>
                            <Button
                              className="h-8 rounded-xl text-xs"
                              onClick={() => approve(w.id)}
                              disabled={withdrawalsLoading}
                            >
                              Approve
                            </Button>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {withdrawals.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-6 text-xs text-muted-foreground">
                        No withdrawals yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Live Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: 'Failed Transactions',
              value: String(metrics?.failed_transactions ?? 0),
              sub: 'From live system metrics',
              icon: Shield,
              color: 'text-brand-green',
              bg: 'bg-brand-green/10',
            },
            {
              label: 'Pending Transactions',
              value: String(metrics?.pending_transactions ?? 0),
              sub: 'Awaiting processing/approval',
              icon: Clock,
              color: 'text-brand-blue',
              bg: 'bg-brand-blue/10',
            },
            {
              label: 'Treasury Wallets',
              value: String(feeMonitoring?.treasury_wallets?.length ?? 0),
              sub: 'Tracked by analytics fee monitor',
              icon: Database,
              color: 'text-primary',
              bg: 'bg-primary/10',
            },
            {
              label: 'Fee Currencies',
              value: String(feeMonitoring?.earnings_by_currency?.length ?? 0),
              sub: 'Currencies with recorded fees',
              icon: CheckCircle2,
              color: 'text-purple-500',
              bg: 'bg-purple-500/10',
            },
          ].map((stat, i) => (
            <div key={i} className="group relative overflow-hidden bg-card border border-border/50 p-5 rounded-2xl hover:border-primary/30 transition-all duration-300">
              <div className="flex items-start justify-between relative z-10">
                <div className="space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70">{stat.label}</p>
                  <p className="text-2xl font-black tracking-tight text-foreground">{stat.value}</p>
                  <p className="text-[11px] font-medium text-muted-foreground/60">{stat.sub}</p>
                </div>
                <div className={`p-2.5 rounded-xl ${stat.bg} ${stat.color} transition-transform group-hover:scale-110 duration-300`}>
                  <stat.icon className="h-5 w-5" />
                </div>
              </div>
              {/* Subtle decorative element */}
              <div className="absolute -right-2 -bottom-2 h-16 w-16 bg-primary/5 rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          ))}
        </div>

        {/* Main Analytics Content Container */}
        <main className="relative rounded-4xl border border-border/40 bg-muted/20 p-1">
          <div className="bg-background rounded-[1.8rem] border border-border/50 shadow-sm overflow-hidden">
            {(sessionLoading || loading) && !metrics ? (
              <div className="flex items-center justify-center min-h-[400px] p-8">
                <div className="text-center">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#448a33] mb-4"></div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Loading analytics data...</p>
                </div>
              </div>
            ) : error ? (
              <div className="p-8">
                <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                  <p className="text-red-600 dark:text-red-400 font-medium">Error: {error}</p>
                </div>
              </div>
            ) : (
              <div className="p-1 min-h-125" key={refreshKey}>
                <AnalyticsDashboard metrics={metrics} earnings={earnings} />
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
