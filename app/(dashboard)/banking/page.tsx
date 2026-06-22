// app/dashboard/page.tsx
'use client';

import { useEffect, useState, useCallback } from 'react';
import { SummaryHeader } from '@/components/banking/Header';
import { IntegrationsSection } from '@/components/banking/IntegrationSection';
import { SettlementActivity } from '@/components/banking/SettlementActivity';
import { SettlementProofDrawer } from '@/components/banking/SettlementProofDrawer';
import { FailedTransactions } from '@/components/banking/FailedTransactions';
import { ReconciliationOverview } from '@/components/banking/ReconciliationOverview';
import { LiveReconciliationPanel } from '@/components/banking/LiveReconciliationPanel';
import type { FailedTransaction as FailedTx, BankIntegration, SettlementBatch } from '@/components/banking/types';
import { HealthStatus, Corridor } from '@/components/banking/types';
import {
  getBankAccounts,
  getPaymentGateways,
  getSettlements,
  getSettlementById,
  retrySettlement,
  reconcileSettlement,
  getTransactions,
  getForexRates,
  type BankAccount,
  type PaymentGateway,
  type Settlement,
} from '@/lib/api';
import { useSession } from '@/hooks/useSession';
import { MonitoringLayout } from '@/components/monitoring/MonitoringLayout';

export default function BankingPage() {
  const { isAuthenticated, isLoading: sessionLoading } = useSession();
  const [failedTxs, setFailedTxs] = useState<FailedTx[]>([]);
  const [failedTxPage, setFailedTxPage] = useState(1);
  const [failedTxTotal, setFailedTxTotal] = useState(0);
  const failedTxLimit = 5;

  const [integrations, setIntegrations] = useState<BankIntegration[]>([]);
  
  const [settlements, setSettlements] = useState<SettlementBatch[]>([]);
  const [settlementPage, setSettlementPage] = useState(1);
  const [settlementTotal, setSettlementTotal] = useState(0);
  const settlementLimit = 10;
  
  const [forexRates, setForexRates] = useState<Record<string, number>>({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [proofDrawerOpen, setProofDrawerOpen] = useState(false);
  const [proofLoading, setProofLoading] = useState(false);
  const [proofError, setProofError] = useState<string | null>(null);
  const [proofData, setProofData] = useState<{
    settlementId: string;
    batchReference?: string;
    batchCommitment?: string;
    finalityCheckpoint?: string;
    securityLogLastHash?: string;
    events: Array<{ time: string; action: string; actor: string; detail?: string; hash: string }>;
  } | null>(null);

  const fetchFailedTransactions = useCallback(async () => {
    try {
      const offset = (failedTxPage - 1) * failedTxLimit;
      const txsRes = await getTransactions(failedTxLimit, offset, { status: 'failed' });
      
      if (txsRes.data?.transactions) {
        const mapped: FailedTx[] = txsRes.data.transactions.map((t) => {
          const amount = typeof t.amount === 'string' ? parseFloat(t.amount) : typeof t.amount === 'number' ? t.amount : 0;
          const currency = String(t.currency || 'MWK');
          const ref = String(t.reference || t.id || '').trim() || 'TX-UNKNOWN';
          const timestamp = String(t.created_at || new Date().toISOString());
          const reason = String(t.status_reason || 'Processing error');
          return {
            id: String(t.id || ref),
            ref,
            amount,
            currency,
            type: String(t.transaction_type || 'Payout'),
            category: reason.includes('timeout')
              ? 'API Timeout'
              : reason.includes('kyc')
              ? 'KYC Verification'
              : reason.includes('insufficient')
              ? 'Insufficient Funds'
              : 'System Error',
            timestamp,
            diagnostic: reason,
          } as FailedTx;
        });
        setFailedTxs(mapped);
        setFailedTxTotal(txsRes.data.total || 0);
      }
    } catch (err) {
      console.error("Failed to fetch failed transactions", err);
    }
  }, [failedTxPage]);

  const fetchSettlements = useCallback(async () => {
    try {
      const offset = (settlementPage - 1) * settlementLimit;
      const settlementsRes = await getSettlements(settlementLimit, offset);
      
      if (settlementsRes.data?.settlements) {
        const mapped: SettlementBatch[] = settlementsRes.data.settlements.map((s: Settlement) => ({
          id: s.id || s.batch_id || `SETTLE-${Date.now()}`,
          date: new Date(s.created_at).toISOString().split('T')[0],
          corridor: s.currency === 'MWK' ? Corridor.MALAWI : s.currency === 'ZMW' ? Corridor.ZAMBIA : Corridor.CHINA,
          volume: typeof s.amount === 'number' ? s.amount : parseFloat(String(s.amount || 0)),
          currency: s.currency,
          status: s.status === 'completed' || s.status === 'confirmed' || s.status === 'reconciled'
            ? 'Completed'
            : s.status === 'pending' || s.status === 'submitted' || s.status === 'processing'
            ? 'Pending'
            : 'Failed',
          transactionsCount: s.transaction_count || 0,
          processedAt: s.completed_at || s.created_at,
          batchCommitment: String((s.metadata?.batch_commitment as string) || ''),
          finalityCheckpoint: String((s.metadata?.finality_checkpoint as string) || ''),
          securityEventsCount: Array.isArray(s.metadata?.security_log) ? s.metadata?.security_log.length : 0,
          proofReady: Boolean(s.metadata?.batch_commitment) && Boolean(s.metadata?.finality_checkpoint),
          batchReference: s.batch_reference,
        }));
        setSettlements(mapped);
        setSettlementTotal(settlementsRes.data.total || 0);
      }
    } catch (err) {
      console.error("Failed to fetch settlements", err);
    }
  }, [settlementPage]);

  const retryBatch = useCallback(async (id: string) => {
    try {
      await retrySettlement(id);
      await fetchSettlements();
    } catch (err) {
      console.error("Failed to retry settlement", err);
    }
  }, [fetchSettlements]);

  const reconcileBatch = useCallback(async (id: string) => {
    try {
      await reconcileSettlement(id);
      await fetchSettlements();
    } catch (err) {
      console.error("Failed to reconcile settlement", err);
    }
  }, [fetchSettlements]);

  const viewProof = useCallback(async (id: string) => {
    setProofDrawerOpen(true);
    setProofLoading(true);
    setProofError(null);
    try {
      const response = await getSettlementById(id);
      if (!response.data) {
        setProofError(response.error || 'Proof data unavailable');
        setProofData(null);
        return;
      }
      const metadata = (response.data.metadata || {}) as Record<string, unknown>;
      const rawEvents = Array.isArray(metadata.security_log) ? metadata.security_log : [];
      const events = rawEvents.map((ev) => {
        const item = (ev || {}) as Record<string, unknown>;
        return {
          time: String(item.time || ''),
          action: String(item.action || ''),
          actor: String(item.actor || 'system'),
          detail: item.detail ? String(item.detail) : undefined,
          hash: String(item.hash || ''),
        };
      });
      setProofData({
        settlementId: response.data.id,
        batchReference: response.data.batch_reference,
        batchCommitment: metadata.batch_commitment ? String(metadata.batch_commitment) : undefined,
        finalityCheckpoint: metadata.finality_checkpoint ? String(metadata.finality_checkpoint) : undefined,
        securityLogLastHash: metadata.security_log_last_hash ? String(metadata.security_log_last_hash) : undefined,
        events,
      });
    } catch (err) {
      console.error('Failed to fetch settlement proof', err);
      setProofError('Failed to fetch settlement proof data');
      setProofData(null);
    } finally {
      setProofLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFailedTransactions();
  }, [fetchFailedTransactions]);

  useEffect(() => {
    fetchSettlements();
  }, [fetchSettlements]);

  useEffect(() => {
    if (sessionLoading || !isAuthenticated) {
      return;
    }

    const fetchStaticData = async () => {
      setLoading(true);
      setError(null);

      try {
        await Promise.all([
          fetchFailedTransactions(),
          fetchSettlements(),
        ]);

        const [accountsRes, gatewaysRes, forexRes] = await Promise.all([
          getBankAccounts(),
          getPaymentGateways(),
          getForexRates(),
        ]);

        const integrationsList: BankIntegration[] = [];

        type ForexRate = {
          base_currency?: string;
          target_currency?: string;
          rate?: string | number;
        };

        const forexData = forexRes.data as { rates?: ForexRate[] } | undefined;
        if (forexData?.rates && Array.isArray(forexData.rates)) {
          const rates: Record<string, number> = {};
          forexData.rates.forEach((r) => {
            if (r.base_currency && r.target_currency && r.rate !== undefined && r.rate !== null) {
              const pair = `${r.base_currency}/${r.target_currency}`;
              rates[pair] = typeof r.rate === 'number' ? r.rate : parseFloat(r.rate);
            }
          });
          setForexRates(rates);
        }
        
        if (accountsRes.data?.accounts) {
          accountsRes.data.accounts.forEach((acc: BankAccount) => {
            integrationsList.push({
              id: acc.id,
              name: acc.bank_name,
              provider: 'Bank',
              corridor: acc.currency === 'MWK' ? Corridor.MALAWI : acc.currency === 'ZMW' ? Corridor.ZAMBIA : Corridor.CHINA,
              status: acc.status === 'active' ? HealthStatus.HEALTHY : HealthStatus.OFFLINE,
              lastSync: acc.connected_at ? new Date(acc.connected_at).toLocaleString() : 'Never',
              availability: acc.status === 'active' ? 99.9 : 0,
              endpoint: `Bank Account: ${acc.account_number}`,
              lastChecked: acc.connected_at || new Date().toISOString(),
              latency: 120,
            });
          });
        }

        if (gatewaysRes.data?.gateways) {
          gatewaysRes.data.gateways.forEach((gw: PaymentGateway) => {
            integrationsList.push({
              id: gw.id,
              name: gw.name,
              provider: gw.provider || 'Gateway',
              corridor: gw.name.includes('MW') || gw.name.includes('Malawi') ? Corridor.MALAWI : gw.name.includes('ZM') || gw.name.includes('Zambia') ? Corridor.ZAMBIA : Corridor.CHINA,
              status: gw.status === 'active' ? HealthStatus.HEALTHY : HealthStatus.OFFLINE,
              lastSync: gw.last_sync ? new Date(gw.last_sync).toLocaleString() : 'Never',
              availability: gw.status === 'active' ? 99.5 : 0,
              endpoint: gw.webhook_url || 'N/A',
              lastChecked: gw.last_sync || new Date().toISOString(),
              latency: 150,
            });
          });
        }

        setIntegrations(integrationsList);

      } catch (err: unknown) {
        console.error('Failed to fetch banking data:', err);
        const message =
          err instanceof Error ? err.message : 'Failed to load banking data';
        setError(message);
      } finally {
        setLoading(false);
      }
    };

    fetchStaticData();
  }, [sessionLoading, isAuthenticated, fetchFailedTransactions, fetchSettlements]);

  if (sessionLoading || loading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#448a33] mb-4"></div>
            <p className="text-sm text-gray-600 dark:text-gray-400">Loading banking data...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 space-y-6">
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <p className="text-red-600 dark:text-red-400 font-medium">Error: {error}</p>
        </div>
      </div>
    );
  }

  const activeIntegrations = integrations.filter(
    (i) => i.status === HealthStatus.HEALTHY || i.status === HealthStatus.DEGRADED
  ).length;

  const completedSettlements = settlements.filter((s) => s.status === 'Completed');
  const settlementHealth = settlements.length > 0
    ? (completedSettlements.length / settlements.length) * 100
    : 100;

  return (
    <>
      <MonitoringLayout
        breadcrumbs={[{ label: 'Admin', href: '/' }, { label: 'Banking' }]}
        title="Banking operations"
        subtitle="Settlement batches and integrations — select a batch for proof and reconciliation actions."
      >
        <SummaryHeader
          activeIntegrations={activeIntegrations}
          settlementHealth={settlementHealth}
          reconHealth={99.2}
          failedCount={failedTxTotal || failedTxs.length}
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <IntegrationsSection integrations={integrations.length > 0 ? integrations : []} />
            <SettlementActivity
              batches={settlements.length > 0 ? settlements : []}
              page={settlementPage}
              total={settlementTotal}
              limit={settlementLimit}
              onPageChange={setSettlementPage}
              rates={forexRates}
              onRetryBatch={retryBatch}
              onReconcileBatch={reconcileBatch}
              onViewProof={viewProof}
            />
          </div>

          <div className="space-y-6">
            <LiveReconciliationPanel />
            <ReconciliationOverview />
            <FailedTransactions
              transactions={failedTxs}
              page={failedTxPage}
              total={failedTxTotal}
              limit={failedTxLimit}
              onPageChange={setFailedTxPage}
            />
          </div>
        </div>
      </MonitoringLayout>
      <SettlementProofDrawer
        open={proofDrawerOpen}
        onOpenChange={setProofDrawerOpen}
        loading={proofLoading}
        error={proofError}
        data={proofData}
      />
    </>
  );
}
