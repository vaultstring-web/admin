'use client';

import { ComplianceReport, ReportType } from './types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { OpsDataTable, type OpsColumn } from '@/components/enterprise/OpsDataTable';
import { OpsTableCell } from '@/components/enterprise/OpsTableCell';
import { useMemo } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FileText, Download, Calendar, User, BarChart3, Clock, Plus, ChevronRight } from 'lucide-react';
import { format } from 'date-fns';

interface ComplianceReportsProps {
  reports: ComplianceReport[];
  onGenerate: (type: ReportType) => void;
  onDownload: (id: string) => void;
}

function statusBadge(status: string) {
  const styles: Record<string, string> = {
    draft: "bg-muted text-muted-foreground border-transparent",
    generated: "bg-secondary/10 text-secondary border-secondary/20",
    submitted: "bg-primary/10 text-primary border-primary/20",
    archived: "bg-zinc-500/10 text-zinc-500 border-zinc-500/20",
  };
  return (
    <Badge variant="outline" className={`font-semibold capitalize text-[10px] whitespace-nowrap ${styles[status]}`}>
      {status}
    </Badge>
  );
}

export const ComplianceReports: React.FC<ComplianceReportsProps> = ({
  reports,
  onGenerate,
  onDownload
}) => {
  const columns: OpsColumn<ComplianceReport>[] = useMemo(
    () => [
      {
        id: 'title',
        header: 'Report',
        pin: 'left',
        width: 200,
        cell: (report) => (
          <OpsTableCell className="text-sm font-semibold whitespace-nowrap" title={report.title}>
            {report.title}
          </OpsTableCell>
        ),
        exportValue: (r) => r.title,
      },
      {
        id: 'period',
        header: 'Period',
        width: 150,
        cell: (report) => (
          <OpsTableCell mono className="text-[11px] whitespace-nowrap">
            {format(new Date(report.period.start), 'MMM d')} – {format(new Date(report.period.end), 'MMM d, yy')}
          </OpsTableCell>
        ),
        exportValue: (r) => `${r.period.start}-${r.period.end}`,
      },
      {
        id: 'generated',
        header: 'Generated',
        width: 130,
        cell: (report) => (
          <OpsTableCell mono className="text-[11px] text-muted-foreground whitespace-nowrap">
            {format(new Date(report.generatedAt), 'MMM d, HH:mm')}
          </OpsTableCell>
        ),
        exportValue: (r) => r.generatedAt,
      },
      {
        id: 'by',
        header: 'By',
        width: 100,
        cell: (report) => (
          <OpsTableCell className="text-xs whitespace-nowrap">{report.generatedBy}</OpsTableCell>
        ),
        exportValue: (r) => r.generatedBy,
      },
      {
        id: 'status',
        header: 'Status',
        width: 100,
        cell: (report) => statusBadge(report.status),
        exportValue: (r) => r.status,
      },
      {
        id: 'actions',
        header: '',
        width: 60,
        pinRight: true,
        cell: (report) =>
          report.downloadUrl ? (
            <Button
              size="sm"
              variant="ghost"
              className="h-7 w-7 p-0"
              onClick={(e) => {
                e.stopPropagation();
                onDownload(report.id);
              }}
            >
              <Download className="h-3.5 w-3.5" />
            </Button>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      },
    ],
    [onDownload]
  );
  const getReportTypeLabel = (type: ReportType) => {
    const labels: Record<ReportType, string> = {
      [ReportType.KYC_SUMMARY]: 'KYC Summary',
      [ReportType.TRANSACTION_MONITORING]: 'Txn Monitoring',
      [ReportType.SAR_FILING]: 'SAR Filing',
      [ReportType.CTR_FILING]: 'CTR Filing',
      [ReportType.RISK_ASSESSMENT]: 'Risk Assessment',
      [ReportType.COMPLIANCE_REVIEW]: 'Compliance Review',
    };
    return labels[type];
  };

  return (
    <Card className="border-border/50 shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between border-b border-border/40 bg-muted/5 pb-6">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2 text-xl font-bold">
            <FileText className="h-5 w-5 text-primary" />
            Regulatory Reporting
          </CardTitle>
          <CardDescription>
            Audit-ready documents for KYC, AML, and risk governance.
          </CardDescription>
        </div>
        <Button className="bg-primary hover:bg-primary/90 text-white shadow-none">
          <Plus className="h-4 w-4 mr-2" />
          Custom Report
        </Button>
      </CardHeader>

      <CardContent className="pt-6 space-y-8">
        {/* Quick Generate Section */}
        <section>
          <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-4">
            Generate New Report
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {Object.values(ReportType).map((type) => (
              <button
                key={type}
                onClick={() => onGenerate(type)}
                className="group flex flex-col items-start p-3 rounded-xl border border-border/60 bg-card hover:border-primary/50 hover:bg-primary/5 transition-all text-left"
              >
                <div className="p-2 rounded-lg bg-muted group-hover:bg-primary/10 mb-3 transition-colors">
                  <FileText className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
                </div>
                <span className="text-xs font-bold leading-tight group-hover:text-primary transition-colors">
                  {getReportTypeLabel(type)}
                </span>
                <ChevronRight className="h-3 w-3 mt-2 text-muted-foreground opacity-0 group-hover:opacity-100 transition-all" />
              </button>
            ))}
          </div>
        </section>

        {/* Recent Reports Table */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
              Recent Archives
            </h3>
            <Button variant="ghost" size="sm" className="text-xs text-secondary hover:bg-secondary/5 font-bold">
              View All History
            </Button>
          </div>
          
          <OpsDataTable
            storageKey="compliance-reports-table"
            columns={columns}
            data={reports}
            getRowKey={(r) => r.id}
            pageSize={10}
            defaultDense
            exportFilename="compliance-reports"
            emptyMessage="No reports generated for this period."
          />
        </section>

        {reports.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 bg-muted/5 rounded-xl border border-dashed border-border">
            <BarChart3 className="h-10 w-10 text-muted-foreground/30 mb-3" />
            <p className="text-sm font-semibold text-muted-foreground">No reports generated for this period</p>
            <p className="text-xs text-muted-foreground/60">Select a report type above to begin.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};