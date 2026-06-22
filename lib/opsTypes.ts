import type { SystemStats, TransactionVolume, CompanyProfileResponse } from '@/lib/api';

export type AttentionSeverity = 'critical' | 'warning' | 'info';

export type AttentionItem = {
  id: string;
  severity: AttentionSeverity;
  category: string;
  message: string;
  subtitle?: string;
  timestamp: string;
  href?: string;
};

export type WorkQueueCounts = {
  pendingKyc: number;
  pendingApprovals: number;
  pendingDualApprovals?: number;
  openSecurityEvents: number;
  openCases: number;
  failedSettlements: number;
  pendingTreasury?: number;
};

export type OpsKpiData = {
  stats: SystemStats;
  companyProfile?: CompanyProfileResponse;
  volumeHistory?: TransactionVolume[];
  revenueToday?: number;
  revenueMonth?: number;
  revenueYear?: number;
};

export type ActivityStreamItem = {
  id: string;
  action: string;
  description: string;
  actor?: string;
  entityType?: string;
  entityId?: string;
  ipAddress?: string;
  createdAt: string;
  href?: string;
  stream: 'investigative' | 'staff' | 'system';
};
