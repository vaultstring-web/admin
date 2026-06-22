import React from 'react';
import { format } from 'date-fns';
import { 
  ArrowUpRight, 
  ArrowDownLeft, 
  Clock, 
  Shield, 
  User, 
  Wallet, 
  FileText,
  Flag,
  RotateCcw,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { type Transaction } from './types';
import { cn } from '@/lib/utils';

interface TransactionDetailProps {
  transaction: Transaction;
  onFlag: () => void;
  onReverse: () => void;
  onInvestigate: () => void;
  onApprove?: () => void;
  onReject?: () => void;
  formatAmount: (amount: number) => string;
}

export const TransactionDetail = ({
  transaction,
  onFlag,
  onReverse,
  onInvestigate,
  onApprove,
  onReject,
  formatAmount
}: TransactionDetailProps) => {
  const needsApproval = transaction.status === 'Pending' || String(transaction.status).toLowerCase().includes('pending');
  const isSent = transaction.direction === 'sent';
  const Icon = isSent ? ArrowUpRight : ArrowDownLeft;
  const colorClass = isSent ? "text-rose-500 bg-rose-50 dark:bg-rose-950/40" : "text-emerald-500 bg-emerald-50 dark:bg-emerald-950/40";

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
      {/* Header Info */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <div className={cn("p-3 rounded-xl", colorClass)}>
            <Icon size={24} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 uppercase tracking-tight">
              {transaction.transactionType || (isSent ? 'Payment Sent' : 'Payment Received')}
            </h2>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-sm font-mono text-slate-400">#{transaction.reference || transaction.id}</span>
              <Badge variant={transaction.status === 'Completed' ? 'default' : transaction.status === 'Failed' ? 'destructive' : 'outline'}>
                {transaction.status}
              </Badge>
              {transaction.flagged && (
                <Badge variant="destructive" className="gap-1">
                  <Flag size={10} fill="currentColor" />
                  Flagged
                </Badge>
              )}
            </div>
          </div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            <span className="text-sm font-normal text-slate-400 mr-1">{transaction.currency}</span>
            {formatAmount(transaction.rawAmount)}
          </div>
          <div className="text-xs text-slate-400 flex items-center justify-end gap-1 mt-1">
            <Clock size={12} />
            {format(transaction.date, 'MMM dd, yyyy • HH:mm:ss')}
          </div>
        </div>
      </div>

      {needsApproval && onApprove && onReject && (
        <div className="grid grid-cols-2 gap-3">
          <Button className="gap-2 h-11" onClick={onApprove}>
            <CheckCircle size={16} />
            Approve
          </Button>
          <Button variant="destructive" className="gap-2 h-11" onClick={onReject}>
            <XCircle size={16} />
            Reject
          </Button>
        </div>
      )}

      {/* Action Buttons */}
      <div className="grid grid-cols-3 gap-3">
        <Button 
          variant="outline" 
          className="gap-2 h-11 border-border hover:bg-muted text-foreground font-semibold"
          onClick={onInvestigate}
        >
          <Shield size={16} />
          Investigate
        </Button>
        <Button 
          variant="outline" 
          className="gap-2 h-11 border-border hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:text-rose-600 hover:border-rose-200 dark:hover:border-rose-900 text-foreground font-semibold"
          onClick={onFlag}
          disabled={transaction.flagged}
        >
          <Flag size={16} />
          {transaction.flagged ? 'Flagged' : 'Flag for Review'}
        </Button>
        <Button 
          variant="outline" 
          className="gap-2 h-11 border-border hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:text-rose-600 hover:border-rose-200 dark:hover:border-rose-900 text-foreground font-semibold"
          onClick={onReverse}
          disabled={transaction.status !== 'Completed'}
        >
          <RotateCcw size={16} />
          Reverse Payment
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Participants */}
        <Card className="border-border shadow-none bg-muted/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-2">
              <User size={14} />
              Parties Involved
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Sender</label>
              <div className="flex items-center gap-2">
                <div className="font-semibold text-slate-900 dark:text-slate-100">{transaction.customer}</div>
                <Badge variant="outline" className="h-4 text-[9px] px-1">{transaction.senderType || 'Customer'}</Badge>
              </div>
              <div className="text-xs font-mono text-slate-500 flex items-center gap-1">
                <Wallet size={10} />
                {transaction.senderWalletNumber || 'N/A'}
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Receiver</label>
              <div className="flex items-center gap-2">
                <div className="font-semibold text-slate-900 dark:text-slate-100">{transaction.merchant}</div>
                <Badge variant="outline" className="h-4 text-[9px] px-1">{transaction.receiverType || 'Merchant'}</Badge>
              </div>
              <div className="text-xs font-mono text-slate-500 flex items-center gap-1">
                <Wallet size={10} />
                {transaction.receiverWalletNumber || 'N/A'}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Risk & Compliance */}
        <Card className="border-border shadow-none bg-muted/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-2">
              <Shield size={14} />
              Risk Assessment
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Risk Score</label>
              <div className={cn(
                "text-lg font-semibold",
                (transaction.riskScore || 0) > 70 ? "text-rose-500" : (transaction.riskScore || 0) > 30 ? "text-amber-500" : "text-emerald-500"
              )}>
                {transaction.riskScore || 0}/100
              </div>
            </div>
            <div className="space-y-2">
              <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                <div 
                  className={cn(
                    "h-full transition-all duration-1000",
                    (transaction.riskScore || 0) > 70 ? "bg-rose-500" : (transaction.riskScore || 0) > 30 ? "bg-amber-500" : "bg-emerald-500"
                  )}
                  style={{ width: `${transaction.riskScore || 0}%` }}
                />
              </div>
              <p className="text-[10px] text-slate-400 italic">
                {(transaction.riskScore || 0) > 70 
                  ? "High risk transaction: automated flagging triggered." 
                  : (transaction.riskScore || 0) > 30 
                  ? "Medium risk: requires verification of source of funds." 
                  : "Low risk transaction: cleared by system."}
              </p>
            </div>
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Blockchain Status</label>
              {transaction.blockchainStatus && transaction.blockchainStatus !== 'none' ? (
                <div className="flex items-center gap-1 text-xs font-bold uppercase tabular-nums">
                  {transaction.blockchainStatus === 'confirmed' ? (
                    <>
                      <CheckCircle size={12} className="text-emerald-500" />
                      <span className="text-emerald-600">Confirmed</span>
                    </>
                  ) : transaction.blockchainStatus === 'failed' ? (
                    <>
                      <XCircle size={12} className="text-rose-500" />
                      <span className="text-rose-600">Failed</span>
                    </>
                  ) : (
                    <>
                      <Clock size={12} className="text-amber-500" />
                      <span className="text-amber-600">Pending</span>
                    </>
                  )}
                </div>
              ) : (
                <span className="text-[10px] font-bold text-slate-400 uppercase">INTERNAL</span>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Financial Breakdown */}
      <Card className="border-border shadow-none">
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-2">
            <DollarSign size={14} />
            Financial Details
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between text-sm py-1 border-b border-border/60">
            <span className="text-muted-foreground">Gross Amount</span>
            <span className="font-semibold text-slate-900 dark:text-slate-100">{transaction.currency} {formatAmount(transaction.rawAmount)}</span>
          </div>
          <div className="flex justify-between text-sm py-1 border-b border-border/60">
            <span className="text-muted-foreground">Transaction Fee</span>
            <span className="font-semibold text-rose-500">-{transaction.currency} {formatAmount(transaction.feeAmount || 0)}</span>
          </div>
          <div className="flex justify-between text-base py-2 font-bold">
            <span className="text-slate-900 dark:text-slate-100">Net Amount</span>
            <span className="text-emerald-600">{transaction.currency} {formatAmount(transaction.netAmount || transaction.rawAmount)}</span>
          </div>
        </CardContent>
      </Card>

      {/* Audit Log / History */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
          <FileText size={14} />
          Transaction Timeline
        </h3>
        <div className="space-y-4 relative before:absolute before:left-2 before:top-2 before:bottom-2 before:w-px before:bg-border">
          <div className="relative pl-8">
            <div className="absolute left-0 top-1.5 h-4 w-4 rounded-full border-2 border-emerald-500 bg-background" />
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">Payment Initiated</div>
            <div className="text-xs text-slate-400">{format(transaction.date, 'MMM dd, HH:mm:ss')}</div>
          </div>
          {transaction.status === 'Completed' && (
            <div className="relative pl-8">
              <div className="absolute left-0 top-1.5 h-4 w-4 rounded-full border-2 border-emerald-500 bg-background" />
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">Payment Settled</div>
              <div className="text-xs text-slate-400">{format(transaction.date, 'MMM dd, HH:mm:ss')}</div>
            </div>
          )}
          {transaction.flagged && (
            <div className="relative pl-8">
              <div className="absolute left-0 top-1.5 h-4 w-4 rounded-full border-2 border-rose-500 bg-background" />
              <div className="text-sm font-semibold text-rose-600">Risk Flag Raised</div>
              <div className="text-xs text-slate-400">System automated check</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const DollarSign = ({ size, className }: { size?: number, className?: string }) => (
  <svg 
    width={size || 24} 
    height={size || 24} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
  >
    <line x1="12" y1="1" x2="12" y2="23" />
    <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
  </svg>
);
