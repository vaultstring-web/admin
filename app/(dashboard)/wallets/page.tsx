'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSession } from '@/hooks/useSession';
import { useAuth } from '@/contexts/AuthContext';
import { WalletTable } from '@/components/blockchain/WalletTable';
import { WalletOpsPanel } from '@/components/wallets/WalletOpsPanel';
import { WalletLedgerTable } from '@/components/wallets/WalletLedgerTable';
import { LedgerIntegrityPanel } from '@/components/wallets/LedgerIntegrityPanel';
import { DebouncedSearchInput } from '@/components/enterprise/DebouncedSearchInput';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  assertApiOk,
  getAllWallets,
  getWalletTransactions,
  freezeWallet,
  unfreezeWallet,
  type WalletAddress,
  type Transaction,
} from '@/lib/api';
import { MonitoringLayout } from '@/components/monitoring/MonitoringLayout';
import { DetailDrawer } from '@/components/monitoring/DetailDrawer';
import { OpsDataTable, type OpsColumn } from '@/components/enterprise/OpsDataTable';

export default function ActiveWalletsPage() {
  const { isAuthenticated, isLoading: sessionLoading } = useSession();
  const { can } = useAuth();

  const [wallets, setWallets] = useState<WalletAddress[]>([]);
  const [walletPage, setWalletPage] = useState(1);
  const [walletTotal, setWalletTotal] = useState(0);
  const walletLimit = 20;

  const [selectedWallet, setSelectedWallet] = useState<WalletAddress | null>(null);
  const [drawerTab, setDrawerTab] = useState('overview');
  const [walletTransactions, setWalletTransactions] = useState<Transaction[]>([]);
  const [walletTxPage, setWalletTxPage] = useState(1);
  const walletTxLimit = 20;

  const [q, setQ] = useState('');
  const [currency, setCurrency] = useState('');
  const [userId, setUserId] = useState('');
  const [walletActionLoading, setWalletActionLoading] = useState(false);

  const filters = useMemo(() => {
    return {
      q: q.trim() || undefined,
      currency: currency.trim() || undefined,
      user_id: userId.trim() || undefined,
    };
  }, [q, currency, userId]);

  const fetchWallets = useCallback(async (pageParam: number = walletPage) => {
    const offset = (pageParam - 1) * walletLimit;
    const walletsRes = await getAllWallets(walletLimit, offset, filters);
    if (walletsRes.data?.wallets) {
      const normalized = walletsRes.data.wallets.map((w) => ({
        ...w,
        id: w.id || w.wallet_id || '',
        address: w.address ?? w.wallet_address ?? '',
        network: w.network ?? 'local-ledger',
      }));
      setWallets(normalized);
      setWalletTotal(walletsRes.data.total || 0);
    } else {
      setWallets([]);
      setWalletTotal(0);
    }
  }, [walletLimit, walletPage, filters]);

  const fetchWalletTransactions = useCallback(async () => {
    if (!selectedWallet) return;
    const offset = (walletTxPage - 1) * walletTxLimit;
    const res = await getWalletTransactions(selectedWallet.id, walletTxLimit, offset);
    if (res.data?.transactions) {
      setWalletTransactions(res.data.transactions);
    } else {
      setWalletTransactions([]);
    }
  }, [selectedWallet, walletTxPage]);

  useEffect(() => {
    if (sessionLoading || !isAuthenticated) return;
    const t = setTimeout(() => {
      void fetchWallets(walletPage);
    }, 0);
    return () => clearTimeout(t);
  }, [sessionLoading, isAuthenticated, filters, fetchWallets, walletPage]);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchWalletTransactions();
    }, 0);
    return () => clearTimeout(t);
  }, [fetchWalletTransactions]);

  const txColumns: OpsColumn<Transaction>[] = useMemo(
    () => [
      {
        id: 'time',
        header: 'Time',
        pin: 'left',
        cell: (tx) => (tx.created_at ? new Date(tx.created_at).toLocaleString() : '—'),
        exportValue: (tx) => tx.created_at,
      },
      {
        id: 'type',
        header: 'Type',
        cell: (tx) => tx.transaction_type || 'payment',
      },
      {
        id: 'amount',
        header: 'Amount',
        cell: (tx) => {
          const amount =
            typeof tx.amount === 'object' && tx.amount !== null
              ? (tx.amount as { amount?: string | number }).amount ?? ''
              : tx.amount;
          const cur =
            typeof tx.amount === 'object' && tx.amount !== null
              ? (tx.amount as { currency?: string }).currency ?? tx.currency
              : tx.currency;
          return (
            <span className="font-mono text-xs">
              {amount} {cur}
            </span>
          );
        },
      },
      {
        id: 'status',
        header: 'Status',
        cell: (tx) => <Badge variant="outline">{tx.status}</Badge>,
      },
      {
        id: 'ref',
        header: 'Reference',
        cell: (tx) => tx.reference || '—',
        exportValue: (tx) => tx.reference,
      },
    ],
    []
  );

  return (
    <>
      <MonitoringLayout
        title="Wallet operations"
        subtitle="Monitor balances, ledger integrity, and wallet-level transaction activity."
        summary={
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="vs-stat-card px-3 py-2.5">
              <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Total wallets</p>
              <p className="text-lg font-semibold tabular-nums">{walletTotal.toLocaleString()}</p>
            </div>
            <div className="vs-stat-card px-3 py-2.5">
              <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">On this page</p>
              <p className="text-lg font-semibold tabular-nums">{wallets.length}</p>
            </div>
            <div className="vs-stat-card px-3 py-2.5">
              <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Active filters</p>
              <p className="text-lg font-semibold tabular-nums">
                {[q, currency, userId].filter((v) => v.trim()).length}
              </p>
            </div>
            <div className="vs-stat-card px-3 py-2.5">
              <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Page</p>
              <p className="text-lg font-semibold tabular-nums">
                {walletPage} / {Math.max(1, Math.ceil(walletTotal / walletLimit))}
              </p>
            </div>
          </div>
        }
        headerActions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setWalletPage(1);
              fetchWallets(1);
            }}
          >
            Refresh
          </Button>
        }
        filters={
          <>
            <DebouncedSearchInput
              id="walletSearch"
              placeholder="Address search…"
              value={q}
              onDebouncedChange={(value) => {
                setQ(value);
                setWalletPage(1);
              }}
              className="h-8 w-[180px]"
            />
            <Input
              id="walletCurrency"
              placeholder="Currency"
              value={currency}
              onChange={(e) => {
                setCurrency(e.target.value);
                setWalletPage(1);
              }}
              className="h-8 w-[100px]"
            />
            <Input
              id="walletUserId"
              placeholder="User ID"
              value={userId}
              onChange={(e) => {
                setUserId(e.target.value);
                setWalletPage(1);
              }}
              className="h-8 w-[160px]"
            />
          </>
        }
      >
        <WalletTable
          wallets={wallets}
          page={walletPage}
          total={walletTotal}
          limit={walletLimit}
          onPageChange={(page) => {
            setWalletPage(page);
            fetchWallets(page);
          }}
          onWalletClick={(w) => {
            setSelectedWallet(w);
            setDrawerTab('overview');
            setWalletTxPage(1);
          }}
        />
      </MonitoringLayout>

      <DetailDrawer
        open={!!selectedWallet}
        onOpenChange={(open) => {
          if (!open) setSelectedWallet(null);
        }}
        title={selectedWallet ? `Wallet ${selectedWallet.currency}` : 'Wallet drilldown'}
        description={selectedWallet?.address}
        widthClassName="sm:max-w-4xl"
      >
        {selectedWallet ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">{selectedWallet.currency}</Badge>
              <Badge variant="secondary">{selectedWallet.network || 'local-ledger'}</Badge>
              <Badge variant="outline">{selectedWallet.status || 'active'}</Badge>
              {can('wallets.write') && (
                <>
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={walletActionLoading}
                    onClick={async () => {
                      setWalletActionLoading(true);
                      try {
                        const res = await freezeWallet(selectedWallet.id);
                        assertApiOk(res, 'Failed to freeze wallet');
                        await fetchWallets(walletPage);
                      } finally {
                        setWalletActionLoading(false);
                      }
                    }}
                  >
                    Freeze
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={walletActionLoading}
                    onClick={async () => {
                      setWalletActionLoading(true);
                      try {
                        const res = await unfreezeWallet(selectedWallet.id);
                        assertApiOk(res, 'Failed to unfreeze wallet');
                        await fetchWallets(walletPage);
                      } finally {
                        setWalletActionLoading(false);
                      }
                    }}
                  >
                    Unfreeze
                  </Button>
                </>
              )}
            </div>

            <Tabs value={drawerTab} onValueChange={setDrawerTab}>
              <TabsList>
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="ledger">Ledger</TabsTrigger>
                <TabsTrigger value="transactions">Transactions</TabsTrigger>
                <TabsTrigger value="activity">Activity</TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="mt-4 space-y-4">
                <WalletOpsPanel walletId={selectedWallet.id} />
                <LedgerIntegrityPanel walletId={selectedWallet.id} />
              </TabsContent>

              <TabsContent value="ledger" className="mt-4 space-y-4">
                <LedgerIntegrityPanel walletId={selectedWallet.id} />
                <WalletLedgerTable walletId={selectedWallet.id} />
              </TabsContent>

              <TabsContent value="transactions" className="mt-4">
                <OpsDataTable
                  storageKey="wallet-tx-table"
                  columns={txColumns}
                  data={walletTransactions}
                  getRowKey={(tx) => tx.id}
                  pageSize={walletTxLimit}
                  page={walletTxPage}
                  onPageChange={setWalletTxPage}
                  emptyMessage="No transactions for this wallet."
                  exportFilename={`wallet-tx-${selectedWallet.id}`}
                />
              </TabsContent>

              <TabsContent value="activity" className="mt-4">
                <p className="text-xs text-muted-foreground mb-2">
                  Ledger entries chronologically (hash chain activity for this wallet).
                </p>
                <WalletLedgerTable walletId={selectedWallet.id} storageKey="wallet-activity-ledger" />
              </TabsContent>
            </Tabs>
          </div>
        ) : null}
      </DetailDrawer>
    </>
  );
}
