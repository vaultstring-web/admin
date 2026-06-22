'use client';

import { useMemo } from 'react';
import { FlaggedTransaction } from './types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AlertCircle, Fingerprint, ShieldAlert, ChevronRight } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { OpsDataTable, type OpsColumn } from '@/components/enterprise/OpsDataTable';

interface FlaggedTransactionsProps {
  transactions: FlaggedTransaction[];
  onInvestigate: (id: string) => void;
  onResolve: (id: string, resolution: string) => void;
}

export const FlaggedTransactions: React.FC<FlaggedTransactionsProps> = ({
  transactions,
  onInvestigate,
}) => {
  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      pending_review: 'bg-semantic-warning-light/10 text-semantic-warning-light border-semantic-warning-light/20',
      investigating: 'bg-brand-blue/10 text-brand-blue border-brand-blue/20',
      resolved: 'bg-primary/10 text-primary border-primary/20',
      escalated: 'bg-semantic-error-light/10 text-semantic-error-light border-semantic-error-light/20',
    };
    return (
      <Badge variant="outline" className={`font-medium capitalize ${styles[status] || ''}`}>
        {status.replace('_', ' ')}
      </Badge>
    );
  };

  const formatAmount = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
  };

  const pendingTransactions = transactions.filter(
    (tx) => tx.status === 'pending_review' || tx.status === 'investigating'
  );

  const columns: OpsColumn<FlaggedTransaction>[] = useMemo(
    () => [
      {
        id: 'entity',
        header: 'Origin',
        pin: 'left',
        cell: (tx) => (
          <div className="flex items-center gap-2">
            <Fingerprint className="h-4 w-4 text-muted-foreground" />
            <div>
              <div className="font-semibold text-sm">{tx.customerName}</div>
              <div className="font-mono text-[10px] text-muted-foreground">TXN: {tx.transactionId.slice(0, 12)}</div>
            </div>
          </div>
        ),
        exportValue: (tx) => tx.customerName,
      },
      {
        id: 'amount',
        header: 'Amount',
        cell: (tx) => formatAmount(tx.amount, tx.currency),
        exportValue: (tx) => tx.amount,
      },
      {
        id: 'reason',
        header: 'Flag reason',
        cell: (tx) => tx.flagReason,
        exportValue: (tx) => tx.flagReason,
      },
      {
        id: 'risk',
        header: 'Risk',
        cell: (tx) => tx.riskScore,
        exportValue: (tx) => tx.riskScore,
      },
      {
        id: 'status',
        header: 'Status',
        cell: (tx) => getStatusBadge(tx.status),
        exportValue: (tx) => tx.status,
      },
      {
        id: 'actions',
        header: 'Actions',
        pinRight: true,
        cell: (tx) => (
          <Button
            variant="ghost"
            size="sm"
            className="h-8"
            onClick={(e) => {
              e.stopPropagation();
              onInvestigate(tx.id);
            }}
          >
            Analyze <ChevronRight className="ml-1 h-4 w-4" />
          </Button>
        ),
      },
    ],
    [onInvestigate]
  );

  return (
    <Card className="border-border/50 shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between bg-muted/20 pb-6">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2 text-xl">
            <ShieldAlert className="h-5 w-5 text-semantic-error-light" />
            Transaction Monitoring
          </CardTitle>
          <CardDescription className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-semantic-error-light" />
            {pendingTransactions.length} anomalies detected in current cycle
          </CardDescription>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="h-9"
          onClick={() => toast.info('Use the audit page for full export and review.')}
        >
          Audit Log
        </Button>
      </CardHeader>

      <CardContent className="p-4">
        {pendingTransactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 opacity-60">
            <AlertCircle className="h-8 w-8 text-muted-foreground mb-4" />
            <p className="text-sm font-medium">System Clear</p>
            <p className="text-xs text-muted-foreground">No flagged activities detected.</p>
          </div>
        ) : (
          <OpsDataTable
            storageKey="flagged-transactions-table"
            columns={columns}
            data={pendingTransactions}
            getRowKey={(tx) => tx.id}
            onRowClick={(tx) => onInvestigate(tx.id)}
            pageSize={10}
            exportFilename="flagged-transactions"
            defaultDense
          />
        )}
      </CardContent>
    </Card>
  );
};
