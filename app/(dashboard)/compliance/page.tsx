'use client';

import { useEffect, useState } from 'react';
import { Shield, UserCheck, AlertTriangle, CheckCircle, XCircle, FileText, Download } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ErrorBoundary } from "@/components/ui/error-boundary";

// Existing Imports
import { ComplianceStats } from '@/components/compliance/ComplianceStats';
import { KYCQueue } from '@/components/compliance/KYCQueue';
import { FlaggedTransactions } from '@/components/compliance/FlaggedTransactions';
import { AuditOpsTable } from '@/components/audit/AuditOpsTable';
import { AMLAlertsTable } from '@/components/compliance/AMLAlertsTable';
import { ComplianceReports } from '@/components/compliance/ComplianceReports';
import type { FlaggedTransaction as ComplianceTx } from '@/components/compliance/types';
import {
  getKYCApplications,
  getAuditIntegrity,
  getCompanyProfile,
  getComplianceReports,
  getRiskAlerts,
  getAMLRiskAlerts,
  getRegulatoryPack,
  riskAlertsExportUrl,
  updateKYCApplicationStatus,
  reviewTransaction,
  assignKYCApplication,
  type AuditIntegrityReport,
  type CompanyProfileResponse,
  type KYCApplication as ApiKYCApplication,
  type ComplianceReport as ApiComplianceReport,
} from '@/lib/api';
import { API_BASE } from '@/lib/constants';
import { getAccessToken } from '@/lib/auth';
import { useSession } from '@/hooks/useSession';
import {
  KYCApplication,
  KYCStatus,
  RiskLevel,
  ComplianceReport,
  ReportType,
  ReportStatus,
} from '@/components/compliance/types';
import { safeDate } from '@/lib/utils';
import { useRouter } from 'next/navigation';
export default function CompliancePage() {
  const { isAuthenticated, isLoading: sessionLoading } = useSession();
  const router = useRouter();
  const [, setActiveTab] = useState('kyc');
  const [showHistory, setShowHistory] = useState(false);
  const [flagged, setFlagged] = useState<ComplianceTx[]>([]);
  const [kycApplications, setKycApplications] = useState<KYCApplication[]>([]);
  const [auditIntegrity, setAuditIntegrity] = useState<AuditIntegrityReport | null>(null);
  const [companyProfile, setCompanyProfile] = useState<CompanyProfileResponse | null>(null);
  const [complianceReports, setComplianceReports] = useState<ComplianceReport[]>([]);
  const [amlAlerts, setAmlAlerts] = useState<Array<{ id: string; rule_code: string; severity: string; reason: string; user_email?: string; transaction_ref?: string; created_at: string }>>([]);
  const [regulatoryPack, setRegulatoryPack] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [kycLoading, setKycLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Review Modal State
  const [selectedApp, setSelectedApp] = useState<KYCApplication | null>(null);
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [processingDecision, setProcessingDecision] = useState(false);

  function handleReviewKYC(id: string): void {
    const app = kycApplications.find(a => a.id === id);
    if (app) {
      setSelectedApp(app);
      setRejectionReason('');
      setIsReviewOpen(true);
    }
  }

  async function handleReviewDecision(status: 'verified' | 'rejected') {
    if (!selectedApp) return;
    
    setProcessingDecision(true);
    try {
       const response = await updateKYCApplicationStatus(
         selectedApp.id, 
         status, 
         status === 'rejected' ? rejectionReason : undefined
       );

       if (response.error) {
         throw new Error(response.error);
       }
       
       // Optimistic update
       setKycApplications(prev => prev.filter(a => a.id !== selectedApp.id));
       toast.success(`Application ${status === 'verified' ? 'approved' : 'rejected'} successfully`);
       setIsReviewOpen(false);
    } catch (err: unknown) {
      console.error('Failed to process application:', err);
      const message =
        err instanceof Error ? err.message : 'Failed to process application';
      toast.error(message);
    } finally {
      setProcessingDecision(false);
    }
  }

  async function handleAssignKYC(id: string, _userId: string): Promise<void> {
    try {
      const res = await assignKYCApplication(id);
      if (res.error) throw new Error(res.error);
      toast.success('Application assigned to you for review');
      setKycApplications((prev) =>
        prev.map((a) => (a.id === id ? { ...a, assignedTo: 'me' } : a))
      );
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to assign application');
    }
  }

  async function handleResolveFlagged(id: string, resolution: string): Promise<void> {
    const action = resolution === 'rejected' || resolution === 'fraud' ? 'reject' : 'approve';
    try {
      const res = await reviewTransaction(id, action);
      if (res.error) throw new Error(res.error);
      toast.success(`Transaction ${action === 'approve' ? 'cleared' : 'rejected'}`);
      setFlagged((prev) =>
        prev.map((tx) => (tx.id === id ? { ...tx, status: 'resolved' as const } : tx))
      );
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to resolve transaction');
    }
  }

  async function handleGenerateReports(type: string): Promise<void> {
    toast.info(`Generating ${type} report…`);
    try {
      const [reportsRes, packRes] = await Promise.all([
        getComplianceReports(50, 0),
        getRegulatoryPack('month'),
      ]);
      if (reportsRes.data?.reports) {
        setComplianceReports(
          reportsRes.data.reports.map((r: ApiComplianceReport) => ({
            id: r.id,
            title: r.title,
            type: (r.type as ReportType) || ReportType.KYC_SUMMARY,
            period: { start: new Date().toISOString(), end: new Date().toISOString() },
            generatedAt: r.generated_at,
            generatedBy: 'System',
            status: (r.status as ReportStatus) || 'generated',
            downloadUrl: r.url,
          }))
        );
      }
      if (packRes.data) setRegulatoryPack(packRes.data);
      toast.success('Reports regenerated from latest data');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to generate reports');
    }
  }

  function handleInvestigateTransaction(id: string): void {
    toast.info(`Investigation started for TX: ${id}`);

    // Mark as investigating in local state
    setFlagged(prev =>
      prev.map(tx =>
        tx.id === id ? { ...tx, status: 'investigating' as const } : tx
      )
    );

    // Deep-link into Transactions page focused on this transaction
    router.push(`/transactions?tx=${encodeURIComponent(id)}`);
  }

  useEffect(() => {
    if (sessionLoading || !isAuthenticated) {
      return;
    }

    const fetchKYCData = async () => {
      setKycLoading(true);
      try {
        const status = showHistory ? '' : 'pending';
        const kycRes = await getKYCApplications(status, 50, 0);
        if (kycRes.data?.applications) {
          const mappedApps: KYCApplication[] = kycRes.data.applications.map((app: ApiKYCApplication) => ({
            id: app.id,
            customerId: app.user_id,
            customerName: app.name || 'Unknown User',
            customerType: 'individual', // Default
            submittedAt: app.submitted_at,
            status: (app.status as KYCStatus) || KYCStatus.PENDING,
            riskLevel: RiskLevel.LOW, // Default
            riskScore: 25, // Default
            documents: app.documents?.map((doc) => ({
              type: doc.document_type || doc.type || 'ID',
              status: doc.verification_status || doc.status || 'pending',
              url: doc.front_image_url || doc.url
            })) || [],
            assignedTo: app.reviewer_id,
            lastReviewedAt: app.reviewed_at,
            email: app.email,
          }));
          setKycApplications(mappedApps);
        }
      } catch (err) {
        console.error("Failed to fetch KYC applications", err);
      } finally {
        setKycLoading(false);
      }
    };

    fetchKYCData();
  }, [showHistory, sessionLoading, isAuthenticated]);

  useEffect(() => {
    if (sessionLoading || !isAuthenticated) return;

    const fetchAllData = async () => {
      setLoading(true);
      setError(null);

      try {
        const [integrityRes, companyProfileRes] = await Promise.all([
          getAuditIntegrity(1000),
          getCompanyProfile(),
        ]);

        if (integrityRes.data) setAuditIntegrity(integrityRes.data);
        if (companyProfileRes.data) setCompanyProfile(companyProfileRes.data);

        // Fetch compliance reports
        const reportsRes = await getComplianceReports(50, 0);
        if (reportsRes.data?.reports) {
          const mappedReports: ComplianceReport[] = reportsRes.data.reports.map((r: ApiComplianceReport) => ({
            id: r.id,
            title: r.title,
            type: (r.type as ReportType) || ReportType.KYC_SUMMARY,
            period: { start: new Date().toISOString(), end: new Date().toISOString() },
            generatedAt: r.generated_at,
            generatedBy: 'System',
            status: (r.status as ReportStatus) || 'generated',
            downloadUrl: r.url
          }));
          setComplianceReports(mappedReports);
        }

        const amlRes = await getAMLRiskAlerts('open', 50, 0);
        if (amlRes.data?.alerts) setAmlAlerts(amlRes.data.alerts);

        const packRes = await getRegulatoryPack('month');
        if (packRes.data) setRegulatoryPack(packRes.data);

        // Flagged transactions via risk alerts (metadata-flagged txs)
        const riskRes = await getRiskAlerts(50, 0);
        const alertRows = Array.isArray(riskRes.data?.alerts) ? riskRes.data!.alerts! : [];
        const mapped: ComplianceTx[] = alertRows.slice(0, 20).map((alert) => {
          const rawAmount = parseFloat(String(alert.amount || 0));
          const currency = String(alert.currency || 'MWK');
          const id = String(alert.id || alert.reference || '').trim() || `TX-${Date.now()}`;
          const customerId = String(alert.sender_id || '');
          const customerName =
            alert.sender_name ||
            alert.sender_email ||
            (customerId ? `User-${customerId.slice(0, 8)}` : 'Unknown');
          const reason = String(alert.flag_reason || alert.reason || 'Review required');
          const factors: string[] = [];
          if (reason.toLowerCase().includes('kyc')) factors.push('KYC');
          if (reason.toLowerCase().includes('sanction')) factors.push('Sanctions');
          if (reason.toLowerCase().includes('timeout')) factors.push('API Timeout');
          if (factors.length === 0) factors.push('System');
          const riskScore = alert.risk_score ?? (factors.includes('Sanctions') ? 85 : factors.includes('KYC') ? 70 : 55);
          return {
            id,
            transactionId: String(alert.reference || id),
            customerId,
            customerName,
            amount: rawAmount,
            currency,
            timestamp: safeDate(alert.created_at),
            flagReason: reason,
            riskScore,
            riskFactors: factors,
            status: 'pending_review',
            auditTrail: [],
          } as ComplianceTx;
        });
        setFlagged(mapped);
      } catch (err: unknown) {
        console.error('Failed to fetch compliance data:', err);
        const message =
          err instanceof Error ? err.message : 'Failed to load compliance data';
        setError(message);
      } finally {
        setLoading(false);
      }
    };

    fetchAllData();
  }, [sessionLoading, isAuthenticated]);

  return (
    <ErrorBoundary>
    <div className="mx-auto max-w-7xl space-y-4">
      <header className="border-b border-border pb-3">
        <h1 className="text-base font-semibold tracking-tight">Compliance & risk</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          KYC queue, flagged transactions, and regulatory reporting.
        </p>
      </header>

      {sessionLoading || loading ? (
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#448a33] mb-4"></div>
            <p className="text-sm text-gray-600 dark:text-gray-400">Loading compliance data...</p>
          </div>
        </div>
      ) : error ? (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <p className="text-red-600 dark:text-red-400 font-medium">Error: {error}</p>
        </div>
      ) : (
        <>
      {/* 2. Key Metrics: High Contrast */}
      <ComplianceStats 
        kycApplications={kycApplications}
        flaggedTransactions={flagged}
      />

      {/* 3. The Toggleable Table Section */}
      <Tabs defaultValue="kyc" className="w-full space-y-4" onValueChange={setActiveTab}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <TabsList className="relative inline-flex h-9 w-full max-w-2xl items-center justify-start gap-1 overflow-x-auto rounded-lg border border-border bg-muted/40 p-1 sm:w-auto">
            
            <TabsTrigger 
              value="kyc" 
              className="z-10 h-full rounded-lg px-3 py-1.5 text-sm font-medium transition-all 
                        data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm
                        hover:text-foreground/80"
            >
              <div className="flex items-center justify-center gap-2">
                <UserCheck className="w-4 h-4" />
                <span>KYC Queue</span>
                <span className="ml-1 flex h-5 w-5 items-center justify-center rounded-full bg-brand-green/10 text-[10px] text-brand-green font-bold">
                  {kycApplications.length}
                </span>
              </div>
            </TabsTrigger>

            <TabsTrigger 
              value="fraud" 
              className="z-10 h-full rounded-lg px-3 py-1.5 text-sm font-medium transition-all 
                        data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm
                        hover:text-foreground/80"
            >
              <div className="flex items-center justify-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                <span>Flagged</span>
                <span className="ml-1 flex h-5 w-5 items-center justify-center rounded-full bg-destructive/10 text-[10px] text-destructive font-bold">
                  {flagged.length}
                </span>
              </div>
            </TabsTrigger>

            <TabsTrigger
              value="audit"
              className="z-10 h-full rounded-lg px-3 py-1.5 text-sm font-medium transition-all 
                        data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm
                        hover:text-foreground/80"
            >
              <div className="flex items-center justify-center gap-2">
                <FileText className="w-4 h-4" />
                <span>Audit log</span>
              </div>
            </TabsTrigger>

            <TabsTrigger
              value="aml"
              className="z-10 h-full rounded-lg px-3 py-1.5 text-sm font-medium transition-all 
                        data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm
                        hover:text-foreground/80"
            >
              <div className="flex items-center justify-center gap-2">
                <Shield className="w-4 h-4" />
                <span>AML alerts</span>
                <span className="ml-1 flex h-5 w-5 items-center justify-center rounded-full bg-amber-500/10 text-[10px] text-amber-700 font-bold">
                  {amlAlerts.length}
                </span>
              </div>
            </TabsTrigger>

            <TabsTrigger
              value="reports"
              className="z-10 h-full rounded-lg px-3 py-1.5 text-sm font-medium transition-all 
                        data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm
                        hover:text-foreground/80"
            >
              <div className="flex items-center justify-center gap-2">
                <Download className="w-4 h-4" />
                <span>Reports</span>
              </div>
            </TabsTrigger>
            
          </TabsList>

          {/* Dynamic Metadata Badge */}
          <div className="flex items-center gap-4 animate-in fade-in slide-in-from-right-4 duration-500">
            <div className="h-4 w-px bg-border hidden sm:block" />
            <p className="text-xs font-medium text-muted-foreground flex items-center gap-2">
              <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              Monitoring enabled
            </p>
          </div>
        </div>

        {/* Content Areas with Smooth Transitions */}
        <div className="mt-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
          <TabsContent value="kyc" className="space-y-4">
            <KYCQueue
              applications={kycApplications}
              onReview={handleReviewKYC}
              onAssign={handleAssignKYC}
              showHistory={showHistory}
              onToggleHistory={setShowHistory}
              isLoading={kycLoading}
            />
          </TabsContent>
          <TabsContent value="fraud" className="space-y-4">
            <FlaggedTransactions
              transactions={flagged}
              onInvestigate={handleInvestigateTransaction}
              onResolve={handleResolveFlagged}
            />
          </TabsContent>

          <TabsContent value="aml" className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-semibold">Suspicious activity (SAR-ready)</h3>
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  const url = riskAlertsExportUrl('open');
                  const token = getAccessToken();
                  const res = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {}, credentials: 'include' });
                  if (!res.ok) return;
                  const blob = await res.blob();
                  const a = document.createElement('a');
                  a.href = URL.createObjectURL(blob);
                  a.download = 'sar-risk-alerts.csv';
                  a.click();
                }}
              >
                Export CSV
              </Button>
            </div>
            <AMLAlertsTable alerts={amlAlerts} loading={loading} />
          </TabsContent>

          <TabsContent value="audit" className="space-y-6">
            <section className="space-y-4">
              <h3 className="text-lg font-semibold px-1">Integrity snapshot</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="rounded-lg border p-4 bg-card">
                  <div className="text-xs text-muted-foreground">Audit Integrity</div>
                  <div className={`text-2xl font-bold ${auditIntegrity?.is_intact ? 'text-green-600' : 'text-red-600'}`}>
                    {auditIntegrity?.is_intact ? 'PASS' : 'FAIL'}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    Verified {auditIntegrity?.verified_events ?? 0} / {auditIntegrity?.checked_events ?? 0}
                  </div>
                </div>
                <div className="rounded-lg border p-4 bg-card">
                  <div className="text-xs text-muted-foreground">Users</div>
                  <div className="text-2xl font-bold">{companyProfile?.users.total ?? 0}</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    Active {companyProfile?.users.active ?? 0} • Blocked {companyProfile?.users.blocked ?? 0}
                  </div>
                </div>
                <div className="rounded-lg border p-4 bg-card">
                  <div className="text-xs text-muted-foreground">Transactions</div>
                  <div className="text-2xl font-bold">{companyProfile?.transactions.total ?? 0}</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    Last 24h: {companyProfile?.transactions.last_24h ?? 0}
                  </div>
                </div>
                <div className="rounded-lg border p-4 bg-card">
                  <div className="text-xs text-muted-foreground">Open Security Events</div>
                  <div className="text-2xl font-bold">{companyProfile?.security.open_or_investigating_events ?? 0}</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    Audit events 24h: {companyProfile?.audit.last_24h ?? 0}
                  </div>
                </div>
              </div>
            </section>
            <AuditOpsTable
              storageKey="compliance-audit-table"
              savedViewRoute="/compliance"
              title="System Audit Trail"
            />
          </TabsContent>

          <TabsContent value="reports" className="space-y-4">
            {regulatoryPack && (
              <div className="rounded-lg border p-4 bg-card text-sm grid md:grid-cols-4 gap-4">
                <div>
                  <p className="text-muted-foreground text-xs">Regulatory pack ({String(regulatoryPack.period || 'month')})</p>
                  <p className="font-semibold">Audit sample: {String(regulatoryPack.audit_sample_count ?? 0)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Flagged transactions</p>
                  <p className="font-semibold">{String(regulatoryPack.flagged_tx_count ?? 0)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Large transactions</p>
                  <p className="font-semibold">{String(regulatoryPack.large_tx_count ?? 0)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Audit chain</p>
                  <p className={`font-semibold ${regulatoryPack.audit_integrity_ok ? 'text-green-600' : 'text-red-600'}`}>
                    {regulatoryPack.audit_integrity_ok ? 'Intact' : 'Review required'}
                  </p>
                </div>
              </div>
            )}
            <ComplianceReports
              reports={complianceReports}
              onGenerate={handleGenerateReports}
              onDownload={(id) => {
                const report = complianceReports.find((r) => r.id === id);
                if (report?.downloadUrl) {
                  window.open(report.downloadUrl, '_blank', 'noopener,noreferrer');
                } else {
                  toast.error('No download URL available for this report.');
                }
              }}
            />
          </TabsContent>
        </div>
      </Tabs>

      {/* KYC Review Modal */}
      <Dialog open={isReviewOpen} onOpenChange={setIsReviewOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Review KYC Application</DialogTitle>
            <DialogDescription>
              Review submitted documents and verify customer identity.
            </DialogDescription>
          </DialogHeader>
          
          {selectedApp && (
            <div className="space-y-6 py-4">
              <div className="flex items-center gap-4 p-4 bg-muted/50 rounded-lg border border-border">
                <div className="h-12 w-12 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-lg">
                  {selectedApp.customerName?.[0] || 'U'}
                </div>
                <div>
                  <h4 className="font-semibold text-foreground">{selectedApp.customerName || 'Unknown User'}</h4>
                  <p className="text-sm text-muted-foreground">{selectedApp.email || `User ID: ${selectedApp.customerId}`}</p>
                  <p className="text-xs text-muted-foreground mt-1">Submitted: {new Date(selectedApp.submittedAt).toLocaleDateString()}</p>
                </div>
              </div>

              <div className="space-y-3">
                <h5 className="text-sm font-medium text-foreground">Submitted Documents</h5>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                   {/* Mock documents if none exist */}
                   {(selectedApp.documents && selectedApp.documents.length > 0) ? (
                      selectedApp.documents.map((doc, i) => {
                        const filename = doc.url ? doc.url.split('/').pop() : `Document_${i+1}`;
                        const fullUrl = doc.url ? `${API_BASE}${doc.url.startsWith('/') ? '' : '/'}${doc.url}` : '#';
                        
                        return (
                        <a 
                          key={i} 
                          href={fullUrl} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="flex items-center gap-3 p-3 border rounded-lg hover:bg-muted transition-colors cursor-pointer group no-underline"
                        >
                          <FileText className="text-indigo-500" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate text-foreground">{filename}</p>
                            <p className="text-xs text-muted-foreground">{doc.type}</p>
                          </div>
                          <Download size={16} className="text-muted-foreground group-hover:text-foreground" />
                        </a>
                      )})
                   ) : (
                      <div className="col-span-full rounded-lg border border-dashed p-4 text-xs text-muted-foreground">
                        No KYC documents were returned by the backend for this application.
                      </div>
                   )}
                </div>
              </div>

              <div className="space-y-3">
                 <Label>Rejection Reason (if rejecting)</Label>
                 <Textarea 
                   placeholder="Please provide a reason for rejection..." 
                   value={rejectionReason}
                   onChange={(e) => setRejectionReason(e.target.value)}
                   className="min-h-[80px]"
                 />
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setIsReviewOpen(false)}>Cancel</Button>
            <div className="flex gap-2 w-full sm:w-auto">
              <Button 
                variant="destructive" 
                className="flex-1 sm:flex-none gap-2"
                onClick={() => handleReviewDecision('rejected')}
                disabled={processingDecision}
              >
                <XCircle size={16} /> Reject
              </Button>
              <Button 
                className="flex-1 sm:flex-none bg-green-600 hover:bg-green-700 gap-2"
                onClick={() => handleReviewDecision('verified')}
                disabled={processingDecision}
              >
                <CheckCircle size={16} /> Approve
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
        </>
      )}
    </div>
    </ErrorBoundary>
  );
}
