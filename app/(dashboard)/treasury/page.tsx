'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { MonitoringLayout } from '@/components/monitoring/MonitoringLayout';
import { CompanyWalletPanel } from '@/components/treasury/CompanyWalletPanel';
import { TreasuryOperationsPanel } from '@/components/treasury/TreasuryOperationsPanel';
import { TreasuryTransactionTable } from '@/components/treasury/TreasuryTransactionTable';
import { WithdrawalQueue } from '@/components/treasury/WithdrawalQueue';
import { LiveReconciliationPanel } from '@/components/banking/LiveReconciliationPanel';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  approveTreasuryWithdrawal,
  createTreasuryWithdrawal,
  depositTreasuryWallet,
  getTreasuryOverview,
  getTreasuryTransactions,
  getTreasuryWithdrawals,
  rejectTreasuryWithdrawal,
  type TreasuryOverview,
  type TreasuryTransaction,
  type TreasuryWithdrawal,
} from '@/lib/api';
import { DataTableToolbar } from '@/components/enterprise/DataTableToolbar';
import { filterRowsByQuery } from '@/lib/tableUtils';
import { RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

const TX_PAGE_SIZE = 25;

export default function TreasuryPage() {
  const [overview, setOverview] = useState<TreasuryOverview | null>(null);
  const [transactions, setTransactions] = useState<TreasuryTransaction[]>([]);
  const [txTotal, setTxTotal] = useState(0);
  const [txPage, setTxPage] = useState(1);
  const [withdrawals, setWithdrawals] = useState<TreasuryWithdrawal[]>([]);
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState<string | null>(null);
  const [opsBusy, setOpsBusy] = useState(false);
  const [txSearch, setTxSearch] = useState('');
  const [wdSearch, setWdSearch] = useState('');

  const filteredWithdrawals = useMemo(
    () =>
      filterRowsByQuery(withdrawals, wdSearch, (w) => [
        w.reference,
        w.currency,
        w.status,
        String(w.amount),
      ]),
    [withdrawals, wdSearch]
  );

  const filteredTransactions = useMemo(
    () =>
      filterRowsByQuery(transactions, txSearch, (t) => [
        t.reference,
        t.type,
        t.currency,
        String(t.amount),
      ]),
    [transactions, txSearch]
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const offset = (txPage - 1) * TX_PAGE_SIZE;
      const [overviewRes, txRes, wdRes] = await Promise.all([
        getTreasuryOverview(),
        getTreasuryTransactions(TX_PAGE_SIZE, offset),
        getTreasuryWithdrawals(50, 0, 'pending'),
      ]);
      if (overviewRes.data) setOverview(overviewRes.data);
      if (txRes.data) {
        setTransactions(txRes.data.transactions || []);
        setTxTotal(txRes.data.total ?? 0);
      }
      if (wdRes.data) setWithdrawals(wdRes.data.withdrawals || []);
    } catch {
      toast.error('Failed to load treasury data');
    } finally {
      setLoading(false);
    }
  }, [txPage]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleApprove = async (id: string) => {
    setActingId(id);
    try {
      const res = await approveTreasuryWithdrawal(id);
      if (res.error) throw new Error(res.error);
      toast.success('Treasury withdrawal approved');
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Approval failed');
    } finally {
      setActingId(null);
    }
  };

  const handleReject = async (id: string) => {
    const reason = window.prompt('Rejection reason (optional)') || undefined;
    setActingId(id);
    try {
      const res = await rejectTreasuryWithdrawal(id, reason);
      if (res.error) throw new Error(res.error);
      toast.success('Treasury withdrawal rejected');
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Reject failed');
    } finally {
      setActingId(null);
    }
  };

  return (
    <MonitoringLayout
      breadcrumbs={[{ label: 'Admin', href: '/' }, { label: 'Treasury' }]}
      title="Treasury operations"
      subtitle="Company wallet monitoring, withdrawals, and revenue."
      filters={
        <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      }
    >
      <div className="space-y-6">
        <CompanyWalletPanel overview={overview} loading={loading} />

        <TreasuryOperationsPanel
          overview={overview}
          busy={opsBusy}
          onDeposit={async (input) => {
            const wallet = overview?.wallets?.find((w) => w.currency === input.currency);
            if (!wallet?.wallet_id) {
              toast.error('Treasury wallet not found for currency');
              return;
            }
            setOpsBusy(true);
            try {
              const res = await depositTreasuryWallet(wallet.wallet_id, {
                amount: input.amount,
                currency: input.currency,
                source_id: input.source,
              });
              if (res.error) throw new Error(res.error);
              toast.success('Treasury deposit recorded');
              await load();
            } catch (e) {
              toast.error(e instanceof Error ? e.message : 'Deposit failed');
            } finally {
              setOpsBusy(false);
            }
          }}
          onWithdraw={async (input) => {
            setOpsBusy(true);
            try {
              const res = await createTreasuryWithdrawal(input);
              if (res.error) throw new Error(res.error);
              toast.success('Withdrawal request submitted');
              await load();
            } catch (e) {
              toast.error(e instanceof Error ? e.message : 'Withdrawal request failed');
            } finally {
              setOpsBusy(false);
            }
          }}
        />

        {overview?.revenue && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Revenue summary</CardTitle>
            </CardHeader>
            <CardContent className="grid md:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Fees today</p>
                <ul className="space-y-1">
                  {(overview.revenue.today_by_currency || []).map((f) => (
                    <li key={f.currency} className="font-mono">
                      {String(f.total_fees)} {f.currency}
                    </li>
                  ))}
                  {(overview.revenue.today_by_currency || []).length === 0 && (
                    <li className="text-muted-foreground">No fees recorded today</li>
                  )}
                </ul>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Fees this month</p>
                <ul className="space-y-1">
                  {(overview.revenue.month_by_currency || []).map((f) => (
                    <li key={f.currency} className="font-mono">
                      {String(f.total_fees)} {f.currency}
                    </li>
                  ))}
                  {(overview.revenue.month_by_currency || []).length === 0 && (
                    <li className="text-muted-foreground">No fees recorded this month</li>
                  )}
                </ul>
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Pending treasury withdrawals</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <DataTableToolbar
              searchPlaceholder="Search reference, amount, currency…"
              searchValue={wdSearch}
              onSearchChange={setWdSearch}
              resultSummary={`${filteredWithdrawals.length} of ${withdrawals.length} pending`}
            />
            <WithdrawalQueue
              withdrawals={filteredWithdrawals}
              loading={loading}
              onApprove={handleApprove}
              onReject={handleReject}
              actingId={actingId}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Recent company wallet transactions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <DataTableToolbar
              searchPlaceholder="Search reference, type, amount…"
              searchValue={txSearch}
              onSearchChange={setTxSearch}
              resultSummary={`${filteredTransactions.length} shown on this page · ${txTotal} total`}
            />
            <TreasuryTransactionTable
              transactions={filteredTransactions}
              loading={loading}
              page={txPage}
              pageSize={TX_PAGE_SIZE}
              totalRows={txTotal}
              onPageChange={setTxPage}
            />
          </CardContent>
        </Card>

        <LiveReconciliationPanel />
      </div>
    </MonitoringLayout>
  );
}
