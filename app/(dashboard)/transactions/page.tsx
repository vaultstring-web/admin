// app/(dashboard)/transactions/page.tsx
'use client';

import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { TransactionList } from '@/components/transactions/TransactionList';
import { TransactionFilters } from '@/components/transactions/TransactionFilters';
import { FlagTransactionDialog } from '@/components/transactions/FlagTransactionDialog';
import { ReverseTransactionDialog } from '@/components/transactions/ReverseTransactionDialog';
import { TransactionStats } from '@/components/transactions/TransactionStats';
import { type Transaction } from '@/components/transactions/types';
import { assertApiOk, bulkFlagTransactions, createCase, getSystemStats, getTransactions, flagTransaction, reverseTransaction, reviewTransaction, type CasePriority, type SystemStats, type Transaction as ApiTransaction } from '@/lib/api';
import { linkOrCreateCaseAndAppendNote } from '@/lib/caseLinking';
import { useSession } from '@/hooks/useSession';
import { toast } from "sonner";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { MonitoringLayout } from '@/components/monitoring/MonitoringLayout';
import { DetailDrawer } from '@/components/monitoring/DetailDrawer';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { downloadCsv } from '@/lib/csv';
import { TransactionDetail } from '@/components/transactions/TransactionDetail';

type MoneyField = number | string | { amount?: number | string; currency?: string };

type ExtendedApiTransaction = ApiTransaction & {
  amount?: MoneyField;
  fee?: MoneyField;
  net_amount?: MoneyField;
  sender_wallet_number?: string;
  receiver_wallet_number?: string;
  sender_user_type?: string;
  receiver_user_type?: string;
  timestamp?: string;
  blockchain_status?: string;
};

export default function TransactionMonitoringPage() {
  const { isAuthenticated, isLoading: sessionLoading } = useSession();
  const searchParams = useSearchParams();
  const initialSearch = searchParams.get('tx') ?? '';

  const [filters, setFilters] = useState({
    search: initialSearch,
    status: 'all',
    currency: 'all',
    type: 'all',
  });
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [flagOpen, setFlagOpen] = useState(false);
  const [flagReason, setFlagReason] = useState('');
  const [reverseOpen, setReverseOpen] = useState(false);
  const [reverseReason, setReverseReason] = useState('');
  const [reversing, setReversing] = useState(false);
  const [caseOpen, setCaseOpen] = useState(false);
  const [caseTitle, setCaseTitle] = useState('');
  const [casePriority, setCasePriority] = useState<'low' | 'medium' | 'high' | 'critical'>('medium');
  const [caseNote, setCaseNote] = useState('');
  const [creatingCase, setCreatingCase] = useState(false);
  const [bulkFlagOpen, setBulkFlagOpen] = useState(false);
  const [bulkFlagReason, setBulkFlagReason] = useState('');
  const [bulkFlagTargets, setBulkFlagTargets] = useState<Transaction[]>([]);
  const [bulkFlagging, setBulkFlagging] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [limit] = useState(50);
  const [total, setTotal] = useState(0);
  const [systemStats, setSystemStats] = useState<SystemStats | null>(null);

  useEffect(() => setMounted(true), []);

  const mapStatus = (status: string): 'Completed' | 'Pending' | 'Failed' | 'Reversed' => {
    const s = (status || '').toLowerCase();
    if (s.includes('reversed') || s.includes('refund')) return 'Reversed';
    if (s.includes('completed') || s.includes('settled')) return 'Completed';
    if (s.includes('failed') || s.includes('error')) return 'Failed';
    return 'Pending';
  };

  useEffect(() => {
    if (sessionLoading || !isAuthenticated) {
      return;
    }

    const fetchTransactions = async () => {
      setLoading(true);
      setError(null);
      try {
        const offset = (page - 1) * limit;
        const [response, statsRes] = await Promise.all([
          getTransactions(limit, offset, {
            status: filters.status !== 'all' ? filters.status : undefined,
            currency: filters.currency !== 'all' ? filters.currency : undefined,
          }),
          getSystemStats(),
        ]);

        if (statsRes.data) {
          setSystemStats(statsRes.data);
        }

        if (response.error) {
          throw new Error(response.error);
        }

        const data = response.data;
        const txs = (data?.transactions || []) as ExtendedApiTransaction[];
        
        if (data?.total !== undefined) {
          setTotal(data.total);
        } else if (data?.count !== undefined) {
          setTotal(data.count); 
        }
        
        const mapped: Transaction[] = txs.map((t) => {
          const amountField = t.amount;
          const amt =
            typeof amountField === 'number' || typeof amountField === 'string'
              ? amountField
              : amountField?.amount;
          const cur =
            amountField && typeof amountField === 'object'
              ? amountField.currency
              : t.currency;

          const feeField = t.fee;
          const feeAmtRaw =
            typeof feeField === 'number' || typeof feeField === 'string'
              ? feeField
              : feeField?.amount;

          const netField = t.net_amount;
          const netAmtRaw =
            typeof netField === 'number' || typeof netField === 'string'
              ? netField
              : netField?.amount;
          
          const senderId = String(t.sender_id || '').trim();
          const receiverId = String(t.receiver_id || '').trim();
          const fallbackSender = senderId ? `User-${senderId.slice(0, 8)}` : 'Unknown';
          const fallbackReceiver = receiverId ? `User-${receiverId.slice(0, 8)}` : 'Unknown';
          
          const txType = String(t.transaction_type || '').toLowerCase();
          const dir: 'sent' | 'received' =
            txType === 'deposit' ? 'received' : 'sent';
          
          const senderWalletNumber =
            t.sender_wallet_number ||
            (senderId
              ? `VS-${senderId.slice(0, 8)}-${String(cur || '').toUpperCase()}`
              : undefined);
          const receiverWalletNumber =
            t.receiver_wallet_number ||
            (receiverId
              ? `VS-${receiverId.slice(0, 8)}-${String(cur || '').toUpperCase()}`
              : undefined);
          
          const amountNum = parseFloat(String(amt || 0));
          const highThreshold = cur === 'MWK' ? 1000000 : 10000;
          const mediumThreshold = cur === 'MWK' ? 100000 : 1000;
          const riskLevel: 'Low' | 'Medium' | 'High' =
            amountNum >= highThreshold ? 'High' :
            amountNum >= mediumThreshold ? 'Medium' : 'Low';
          const riskScore = riskLevel === 'High' ? 90 : riskLevel === 'Medium' ? 50 : 10;
          
          const blockchainStatusRaw = t.blockchain_status;
          let blockchainStatus: 'confirmed' | 'pending' | 'failed' | 'none' | undefined;
          if (blockchainStatusRaw) {
            const b = blockchainStatusRaw.toLowerCase();
            if (b === 'confirmed') blockchainStatus = 'confirmed';
            else if (b === 'failed') blockchainStatus = 'failed';
            else if (b === 'pending') blockchainStatus = 'pending';
            else blockchainStatus = 'none';
          }

          return {
            id: t.id || t.transaction_id || '',
            customer: t.sender_name || t.sender_email || fallbackSender,
            merchant: t.receiver_name || t.receiver_email || fallbackReceiver,
            senderType:
              String(t.sender_user_type || '').toLowerCase() || undefined,
            receiverType:
              String(t.receiver_user_type || '').toLowerCase() || undefined,
            senderWalletNumber,
            receiverWalletNumber,
            riskLevel,
            riskScore,
            rawAmount: amountNum,
            feeAmount: feeAmtRaw !== undefined ? parseFloat(String(feeAmtRaw || 0)) : undefined,
            netAmount: netAmtRaw !== undefined ? parseFloat(String(netAmtRaw || 0)) : undefined,
            currency: cur || 'MWK',
            status: mapStatus(t.status),
            blockchainStatus,
            date: new Date(t.created_at || t.timestamp || Date.now()),
            flagged: t.flagged || false,
            transactionType: txType,
            direction: dir,
            reference: String(t.reference || ''),
          };
        });

        setTransactions(mapped);
      } catch (err: unknown) {
        console.error('Failed to fetch transactions:', err);
        const message =
          err instanceof Error ? err.message : 'Failed to load transactions';
        setError(message);
        setTransactions([]);
      } finally {
        setLoading(false);
      }
    };

    fetchTransactions();
  }, [sessionLoading, isAuthenticated, page, limit, filters]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      const matchesSearch = tx.id.toLowerCase().includes(filters.search.toLowerCase()) ||
        tx.customer.toLowerCase().includes(filters.search.toLowerCase()) ||
        tx.merchant.toLowerCase().includes(filters.search.toLowerCase()) ||
        (tx.senderWalletNumber?.toLowerCase() || '').includes(filters.search.toLowerCase()) ||
        (tx.receiverWalletNumber?.toLowerCase() || '').includes(filters.search.toLowerCase());
      const matchesStatus = filters.status === 'all' || tx.status.toLowerCase() === filters.status.toLowerCase();
      const matchesCurrency = filters.currency === 'all' || tx.currency === filters.currency;
      const matchesType =
        filters.type === 'all' ||
        (filters.type === 'sent' && (tx.direction === 'sent')) ||
        (filters.type === 'received' && (tx.direction === 'received'));
      const matchesFlagged = !flaggedOnly || !!tx.flagged;
      return matchesSearch && matchesStatus && matchesCurrency && matchesType && matchesFlagged;
    });
  }, [transactions, filters, flaggedOnly]);

  const statsTotals = useMemo(() => {
    const pageFlagged = filteredTransactions.filter((tx) => tx.flagged).length;
    const pageCompleted = filteredTransactions.filter((tx) => tx.status === 'Completed').length;
    const pagePending = filteredTransactions.filter((tx) => tx.status === 'Pending').length;
    const pageVolume = filteredTransactions.reduce((sum, tx) => sum + tx.rawAmount, 0);
    const pageFees = filteredTransactions.reduce((sum, tx) => sum + (tx.feeAmount || 0), 0);

    return {
      total: systemStats?.total_transactions ?? total,
      flagged: systemStats?.flagged ?? pageFlagged,
      completed: systemStats?.completed ?? pageCompleted,
      pending: systemStats?.pending ?? pagePending,
      volume: systemStats?.total_volume ?? pageVolume,
      fees: systemStats?.total_fees ?? pageFees,
    };
  }, [filteredTransactions, systemStats, total]);

  const formatAmount = (amount: number) => {
    if (!mounted) return amount.toFixed(2);
    return amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const handleSelectTransaction = (transaction: Transaction) => {
    setSelectedTx(transaction);
    setDrawerOpen(true);
  };

  const handleFlagTransaction = (transaction: Transaction) => {
    setSelectedTx(transaction);
    setFlagOpen(true);
  };

  const handleFlagConfirm = async () => {
    if (selectedTx && flagReason.trim()) {
      try {
        const res = await flagTransaction(selectedTx.id, flagReason);
        assertApiOk(res, 'Failed to flag transaction');
        // Update the local state to reflect the flagged status
        setTransactions(prev => prev.map(t => 
          t.id === selectedTx.id ? { ...t, flagged: true } : t
        ));
        toast.success(`Transaction ${selectedTx.id} has been flagged.`);
      } catch (err) {
        console.error('Failed to flag transaction:', err);
        toast.error('Failed to flag transaction');
      }
      setFlagOpen(false);
      setFlagReason('');
    }
  };

  const handleBulkFlagConfirm = async () => {
    if (!bulkFlagReason.trim() || bulkFlagTargets.length === 0) return;
    setBulkFlagging(true);
    try {
      const res = await bulkFlagTransactions(
        bulkFlagTargets.map((t) => t.id),
        bulkFlagReason.trim()
      );
      const data = assertApiOk(res, 'Failed to bulk flag transactions');
      const succeeded = new Set(data.succeeded || []);
      setTransactions((prev) =>
        prev.map((t) => (succeeded.has(t.id) ? { ...t, flagged: true } : t))
      );
      const failedCount = data.failed?.length ?? 0;
      if (failedCount > 0) {
        toast.warning(`Flagged ${data.count ?? succeeded.size}; ${failedCount} failed.`);
      } else {
        toast.success(`Flagged ${data.count ?? bulkFlagTargets.length} transaction(s).`);
      }
      setBulkFlagOpen(false);
      setBulkFlagReason('');
      setBulkFlagTargets([]);
    } catch (err) {
      console.error('Bulk flag failed:', err);
      toast.error('Failed to bulk flag transactions');
    } finally {
      setBulkFlagging(false);
    }
  };

  const handleOpenReverse = () => {
    if (!selectedTx) return;
    setReverseReason('Customer requested reversal');
    setReverseOpen(true);
  };

  const handleOpenCreateCase = () => {
    if (!selectedTx) return;
    setCaseTitle(`Transaction review: ${selectedTx.reference ?? selectedTx.id}`);
    setCasePriority('medium');
    setCaseNote('');
    setCaseOpen(true);
  };

  const handleCreateCaseConfirm = async () => {
    if (!selectedTx) return;
    if (!caseTitle.trim()) {
      toast.error('Case title is required');
      return;
    }
    setCreatingCase(true);
    try {
      const res = await createCase({
        title: caseTitle.trim(),
        description: `Created from transaction ${selectedTx.id}`,
        priority: casePriority,
        entity_type: 'transaction',
        entity_id: selectedTx.id,
        note: caseNote.trim() || undefined,
      });
      if (assertApiOk(res, 'Failed to create case').id) {
        toast.success('Case created.');
        setCaseOpen(false);
      }
    } catch (err) {
      console.error('Failed to create case:', err);
      toast.error('Failed to create case');
    } finally {
      setCreatingCase(false);
    }
  };

  const handleReview = async (action: 'approve' | 'reject') => {
    if (!selectedTx) return;
    const reason = action === 'reject' ? 'Rejected by admin operator' : 'Approved by admin operator';
    try {
      const res = await reviewTransaction(selectedTx.id, action, reason);
      assertApiOk(res, `Failed to ${action} transaction`);
      toast.success(`Transaction ${action}d.`);
      setDrawerOpen(false);
      setPage(1);
    } catch (err) {
      console.error('Review failed:', err);
      toast.error(`Failed to ${action} transaction`);
    }
  };

  const handleReverseConfirm = async () => {
    if (!selectedTx || !reverseReason.trim()) return;
    setReversing(true);
    try {
      const res = await reverseTransaction(selectedTx.id, reverseReason);
      assertApiOk(res, 'Failed to reverse transaction');
      await linkOrCreateCaseAndAppendNote({
        entityType: 'transaction',
        entityId: selectedTx.id,
        title: `Transaction reversal: ${selectedTx.reference || selectedTx.id}`,
        note: `Admin reversal executed.\n\nReason: ${reverseReason.trim()}`,
        priority: 'high',
      });
      setTransactions((prev) =>
        prev.map((t) => (t.id === selectedTx.id ? { ...t, status: 'Reversed' } : t))
      );
      setSelectedTx((prev) => (prev ? { ...prev, status: 'Reversed' } : prev));
      toast.success('Transaction reversed.');
      setReverseOpen(false);
    } catch (err) {
      console.error('Failed to reverse transaction:', err);
      toast.error(err instanceof Error ? err.message : 'Failed to reverse transaction');
    } finally {
      setReversing(false);
    }
  };

  const handleClearFilters = () => {
    setFilters({
      search: '',
      status: 'all',
      currency: 'all',
      type: 'all',
    });
    setFlaggedOnly(false);
  };

  const exportTransactionsCsv = () => {
    const rows = filteredTransactions.map((tx) => ({
      id: tx.id,
      reference: tx.reference ?? '',
      status: tx.status,
      currency: tx.currency,
      amount: tx.amount,
      fee: tx.fee,
      net_amount: tx.netAmount,
      direction: tx.direction,
      customer: tx.customer,
      merchant: tx.merchant,
      sender_wallet: tx.senderWalletNumber ?? '',
      receiver_wallet: tx.receiverWalletNumber ?? '',
      flagged: tx.flagged ? 'true' : 'false',
      timestamp: tx.timestamp,
    }))

    downloadCsv(
      rows,
      [
        { key: 'id', header: 'ID' },
        { key: 'reference', header: 'Reference' },
        { key: 'status', header: 'Status' },
        { key: 'currency', header: 'Currency' },
        { key: 'amount', header: 'Amount' },
        { key: 'fee', header: 'Fee' },
        { key: 'net_amount', header: 'Net amount' },
        { key: 'direction', header: 'Direction' },
        { key: 'customer', header: 'Customer' },
        { key: 'merchant', header: 'Merchant' },
        { key: 'sender_wallet', header: 'Sender wallet' },
        { key: 'receiver_wallet', header: 'Receiver wallet' },
        { key: 'flagged', header: 'Flagged' },
        { key: 'timestamp', header: 'Timestamp' },
      ],
      `transactions-${new Date().toISOString().slice(0, 10)}.csv`
    )
  }

  if (sessionLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#448a33] mb-4"></div>
          <p className="text-sm text-gray-600 dark:text-gray-400">Loading transactions...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
        <p className="text-red-600 dark:text-red-400 font-medium">Error: {error}</p>
      </div>
    );
  }

  return (
    <>
      <MonitoringLayout
        breadcrumbs={[
          { label: 'Admin', href: '/' },
          { label: 'Transactions' },
        ]}
        title="Transaction monitoring"
        subtitle={`${total.toLocaleString()} transactions — select a row to review.`}
        summary={
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <TransactionStats totals={statsTotals} />
            <Button
              variant="outline"
              size="sm"
              className="shrink-0 self-start"
              onClick={exportTransactionsCsv}
              disabled={filteredTransactions.length === 0}
            >
              Export CSV
            </Button>
          </div>
        }
        filters={
          <TransactionFilters
            search={filters.search}
            status={filters.status}
            currency={filters.currency}
            type={filters.type}
            onSearchChange={(value) => setFilters({ ...filters, search: value })}
            onStatusChange={(value) => setFilters({ ...filters, status: value })}
            onCurrencyChange={(value) => setFilters({ ...filters, currency: value })}
            onTypeChange={(value) => setFilters({ ...filters, type: value })}
            onClearFilters={handleClearFilters}
            presets={[
              {
                id: 'preset-flagged',
                label: 'Flagged queue',
                onClick: () => {
                  setFilters({ search: '', status: 'all', currency: 'all', type: 'all' });
                  setFlaggedOnly(true);
                },
              },
              {
                id: 'preset-failed',
                label: 'Failed',
                onClick: () => {
                  setFlaggedOnly(false);
                  setFilters({ ...filters, status: 'Failed' });
                },
              },
              {
                id: 'preset-pending',
                label: 'Pending',
                onClick: () => {
                  setFlaggedOnly(false);
                  setFilters({ ...filters, status: 'Pending' });
                },
              },
              {
                id: 'preset-reversed',
                label: 'Reversed',
                onClick: () => {
                  setFlaggedOnly(false);
                  setFilters({ ...filters, search: 'reversed' });
                },
              },
            ]}
          />
        }
      >
        <TransactionList
          transactions={filteredTransactions}
          onSelectTransaction={handleSelectTransaction}
          onFlagTransaction={handleFlagTransaction}
          virtualized
          onBulkFlag={(txs) => {
            setBulkFlagTargets(txs);
            setBulkFlagReason('');
            setBulkFlagOpen(true);
          }}
          onBulkOpenCase={async (txs) => {
            for (const tx of txs) {
              try {
                await createCase({
                  title: `Transaction review: ${tx.reference ?? tx.id}`,
                  description: `Bulk case from transaction ${tx.id}`,
                  priority: 'medium',
                  entity_type: 'transaction',
                  entity_id: tx.id,
                });
              } catch {
                // continue with remaining
              }
            }
            toast.success(`Opened ${txs.length} case(s).`);
          }}
          formatAmount={formatAmount}
        />

        <div className="mt-4">
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    if (page > 1) setPage((p) => p - 1);
                  }}
                  className={page === 1 ? 'pointer-events-none opacity-50' : ''}
                />
              </PaginationItem>

              <PaginationItem>
                <PaginationLink href="#" onClick={(e) => e.preventDefault()} isActive>
                  {page}
                </PaginationLink>
              </PaginationItem>

              <PaginationItem>
                <PaginationNext
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    if (page * limit < total) setPage((p) => p + 1);
                  }}
                  className={page * limit >= total ? 'pointer-events-none opacity-50' : ''}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      </MonitoringLayout>

      <DetailDrawer
        open={drawerOpen}
        onOpenChange={(open) => {
          setDrawerOpen(open);
          if (!open) setSelectedTx(null);
        }}
        title="Transaction Details"
        description="Detailed review of funds flow, participants, and risk scoring."
        widthClassName="w-full sm:w-[700px]"
      >
        {selectedTx ? (
          <TransactionDetail
            transaction={selectedTx}
            onFlag={() => {
              setFlagOpen(true);
            }}
            onReverse={handleOpenReverse}
            onInvestigate={handleOpenCreateCase}
            onApprove={() => void handleReview('approve')}
            onReject={() => void handleReview('reject')}
            formatAmount={formatAmount}
          />
        ) : (
          <div className="py-20 text-center text-slate-400">
            Select a transaction to view details.
          </div>
        )}
      </DetailDrawer>

      {/* Flag Dialog */}
      <FlagTransactionDialog
        open={flagOpen}
        onOpenChange={setFlagOpen}
        onConfirm={handleFlagConfirm}
        reason={flagReason}
        onReasonChange={setFlagReason}
      />

      {/* Reversal Dialog */}
      <ReverseTransactionDialog
        open={reverseOpen}
        onOpenChange={setReverseOpen}
        transaction={selectedTx}
        reason={reverseReason}
        onReasonChange={setReverseReason}
        onReverse={handleReverseConfirm}
        isReversing={reversing}
      />

      <Dialog open={bulkFlagOpen} onOpenChange={setBulkFlagOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bulk flag transactions</DialogTitle>
            <DialogDescription>
              Flag {bulkFlagTargets.length} selected transaction(s) for compliance review.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="bulkFlagReason">Reason</Label>
              <Textarea
                id="bulkFlagReason"
                value={bulkFlagReason}
                onChange={(e) => setBulkFlagReason(e.target.value)}
                placeholder="Describe why these transactions need review..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setBulkFlagOpen(false)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={handleBulkFlagConfirm}
              disabled={bulkFlagging || !bulkFlagReason.trim()}
            >
              {bulkFlagging ? 'Flagging…' : `Flag ${bulkFlagTargets.length}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Case Creation Dialog */}
      <Dialog open={caseOpen} onOpenChange={setCaseOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Open Investigation Case</DialogTitle>
            <DialogDescription>
              Create a compliance case to investigate this transaction.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="caseTitle">Title</Label>
              <Input
                id="caseTitle"
                value={caseTitle}
                onChange={(e) => setCaseTitle(e.target.value)}
                placeholder="Case title..."
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="casePriority">Priority</Label>
              <select
                id="casePriority"
                className="w-full h-10 px-3 py-2 text-sm border rounded-md bg-transparent focus:ring-1 focus:ring-ring outline-none"
                value={casePriority}
                onChange={(e) => setCasePriority(e.target.value as CasePriority)}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="caseNote">Initial Note</Label>
              <Textarea
                id="caseNote"
                value={caseNote}
                onChange={(e) => setCaseNote(e.target.value)}
                placeholder="Add details for the investigator..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setCaseOpen(false)}>Cancel</Button>
            <Button 
              variant="default" 
              onClick={handleCreateCaseConfirm}
              disabled={creatingCase}
            >
              {creatingCase ? 'Creating...' : 'Create Case'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
