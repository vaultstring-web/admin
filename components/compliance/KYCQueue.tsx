'use client';

import { KYCApplication, KYCStatus, RiskLevel } from './types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ShieldCheck, ArrowRight, UserCircle2 } from 'lucide-react';
import { format } from 'date-fns';
import { useMemo, useState } from 'react';
import { OpsDataTable, type OpsColumn } from '@/components/enterprise/OpsDataTable';
import { DataTableToolbar } from '@/components/enterprise/DataTableToolbar';
import { EmptyState } from '@/components/enterprise/EmptyState';

interface KYCQueueProps {
  applications: KYCApplication[];
  onReview: (id: string) => void;
  onAssign: (id: string, userId: string) => void;
  showHistory: boolean;
  onToggleHistory: (show: boolean) => void;
  isLoading?: boolean;
}

export const KYCQueue: React.FC<KYCQueueProps> = ({
  applications,
  onReview,
  onAssign,
  showHistory,
  onToggleHistory,
  isLoading = false
}) => {
  // Mapping statuses to our new semantic brand variables
  const getStatusBadge = (status: KYCStatus) => {
    const styles: Record<KYCStatus, string> = {
      [KYCStatus.PENDING]: "bg-semantic-warning-light/10 text-semantic-warning-light border-semantic-warning-light/20",
      [KYCStatus.VERIFIED]: "bg-primary/10 text-primary border-primary/20", // Brand Green
      [KYCStatus.REJECTED]: "bg-semantic-error-light/10 text-semantic-error-light border-semantic-error-light/20",
      [KYCStatus.PROCESSING]: "bg-secondary/10 text-secondary border-secondary/20", // Brand Blue
    };
    return (
      <Badge variant="outline" className={`font-medium ${styles[status]}`}>
        {status.replace('_', ' ')}
      </Badge>
    );
  };

  const getRiskBadge = (riskLevel: RiskLevel) => {
    const styles: Record<RiskLevel, string> = {
      [RiskLevel.LOW]: "bg-primary/10 text-primary",
      [RiskLevel.MEDIUM]: "bg-semantic-warning-light/10 text-semantic-warning-light",
      [RiskLevel.HIGH]: "bg-orange-500/10 text-orange-600",
      [RiskLevel.CRITICAL]: "bg-semantic-error-light text-white border-none",
    };
    return (
      <Badge className={`text-[10px] uppercase tracking-wider ${styles[riskLevel]}`}>
        {riskLevel}
      </Badge>
    );
  };

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  // const [showHistory, setShowHistory] = useState(false); // Lifted state up
  const limit = 5;

  const filteredApplications = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return applications;
    return applications.filter(
      (app) =>
        app.customerName.toLowerCase().includes(q) ||
        app.customerId.toLowerCase().includes(q) ||
        app.email?.toLowerCase().includes(q)
    );
  }, [applications, search]);

  const total = filteredApplications.length;

  const columns: OpsColumn<KYCApplication>[] = useMemo(
    () => [
      {
        id: 'customer',
        header: 'Customer',
        pin: 'left',
        cell: (app) => (
          <div>
            <div className="font-semibold">{app.customerName}</div>
            <div className="text-[11px] font-mono text-muted-foreground">ID: {app.customerId.slice(0, 8)}…</div>
          </div>
        ),
        exportValue: (app) => app.customerName,
      },
      {
        id: 'risk',
        header: 'Risk',
        cell: (app) => (
          <div className="space-y-1">
            {getRiskBadge(app.riskLevel)}
            <div className="text-[10px] text-muted-foreground">Score: {app.riskScore}</div>
          </div>
        ),
        exportValue: (app) => app.riskScore,
      },
      {
        id: 'submitted',
        header: 'Submitted',
        cell: (app) => format(new Date(app.submittedAt), 'MMM dd HH:mm'),
        exportValue: (app) => app.submittedAt,
      },
      {
        id: 'agent',
        header: 'Agent',
        cell: (app) =>
          app.assignedTo ? (
            <span className="flex items-center gap-1 text-sm">
              <UserCircle2 className="h-4 w-4" /> {app.assignedTo}
            </span>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs"
              onClick={(e) => {
                e.stopPropagation();
                onAssign(app.id, 'auto-assign');
              }}
            >
              Claim
            </Button>
          ),
      },
      {
        id: 'status',
        header: 'Status',
        cell: (app) => getStatusBadge(app.status),
        exportValue: (app) => app.status,
      },
      {
        id: 'actions',
        header: 'Actions',
        pinRight: true,
        cell: (app) => (
          <Button
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              onReview(app.id);
            }}
          >
            Review <ArrowRight className="ml-1 h-3.5 w-3.5" />
          </Button>
        ),
      },
    ],
    [onAssign, onReview]
  );

  return (
    <Card className="border-border/50 shadow-sm overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 bg-muted/30 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="p-1.5 bg-primary/10 rounded-md">
              <ShieldCheck className="h-5 w-5 text-primary" />
            </div>
            <CardTitle className="text-xl font-semibold tracking-tight">KYC Verification</CardTitle>
          </div>
          <CardDescription className="flex items-center gap-1.5">
            <span className={`inline-block w-2 h-2 rounded-full ${showHistory ? 'bg-gray-400' : 'bg-semantic-warning-light animate-pulse'}`} />
            {isLoading ? 'Loading...' : `${filteredApplications.length} ${showHistory ? 'total records' : 'priority reviews outstanding'}`}
          </CardDescription>
        </div>
        <Button 
          variant={showHistory ? "secondary" : "outline"} 
          size="sm" 
          className="font-medium hover:bg-secondary hover:text-white transition-colors"
          onClick={() => {
            onToggleHistory(!showHistory);
            setPage(1);
          }}
        >
          {showHistory ? "View Queue" : "History"}
        </Button>
      </CardHeader>

      <CardContent className="space-y-4 p-4">
        <DataTableToolbar
          searchPlaceholder="Search customer name or ID…"
          searchValue={search}
          onSearchChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          resultSummary={`${filteredApplications.length} applications`}
        />

        {!isLoading && filteredApplications.length > 0 && (
          <OpsDataTable
            storageKey={`kyc-queue-table-${showHistory ? 'history' : 'queue'}`}
            columns={columns}
            data={filteredApplications}
            getRowKey={(app) => app.id}
            loading={isLoading}
            pageSize={limit}
            page={page}
            onPageChange={setPage}
            exportFilename="kyc-queue"
            defaultDense
          />
        )}

        {filteredApplications.length === 0 && !isLoading && (
          <EmptyState
            icon={ShieldCheck}
            title={search.trim() ? 'No matching applications' : 'Queue cleared'}
            description={
              search.trim()
                ? 'Try a different search term.'
                : 'All compliance checks are up to date.'
            }
          />
        )}

        {isLoading && (
           <div className="flex flex-col items-center justify-center py-20 text-center">
             <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
             <p className="mt-4 text-sm text-muted-foreground">Loading applications...</p>
           </div>
        )}

        {!isLoading && filteredApplications.length > 0 && (
          <p className="text-center text-xs text-muted-foreground mt-2">{total} application(s)</p>
        )}
      </CardContent>
    </Card>
  );
};
