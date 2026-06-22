// app/types/index.ts

export enum KYCStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export enum AccountStatus {
  ACTIVE = 'ACTIVE',
  BLOCKED = 'BLOCKED',
}

export interface AuditLog {
  id: string;
  action: string;
  adminId: string;
  timestamp: string;
  reason?: string;
  details?: string;
}

export interface TimelineEventView {
  id: string;
  category: string;
  action: string;
  title: string;
  description: string;
  timestamp: string;
  actorId?: string;
  actorEmail?: string;
  actorName: string;
  actorType?: string;
  ipAddress?: string;
  userAgent?: string;
  deviceLabel?: string;
  geo?: string;
  requestId?: string;
  traceHash?: string;
  tracePrevHash?: string;
  oldValues?: Record<string, unknown>;
  newValues?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}

export type UserWorkspaceTab =
  | 'overview'
  | 'timeline'
  | 'financial'
  | 'wallets'
  | 'documents'
  | 'audit'
  | 'notes'
  | 'risk';

export interface UserDevice {
  id: string;
  user_id: string;
  device_hash: string;
  device_name?: string;
  country_code?: string;
  ip_address?: string;
  is_trusted: boolean;
  last_seen_at: string;
  created_at: string;
}

export interface Customer {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role?: string;
  phone: string;
  registrationDate: string;
  kycStatus: KYCStatus;
  accountStatus: AccountStatus;
  riskScore: number; // 0-100
  avatarUrl?: string;
  kycDocuments: {
    type: string;
    url: string;
    status: 'verified' | 'unverified';
    submittedAt: string;
  }[];
  auditLogs: AuditLog[];
  timelineEvents?: TimelineEventView[];
  loginAttempts?: number;
  failedLoginAttempts?: number;
  lastLoginAt?: string;
  lastLoginIP?: string;
  lastFailedLoginAt?: string;
  lastFailedLoginIP?: string;
  uniqueLoginIPs?: number;
  devices?: UserDevice[];
  address: {
    street: string;
    city: string;
    country: string;
    zip: string;
  };
}

export type ViewState = 'LIST' | 'DETAIL';

export interface ViewContextType {
  currentView: ViewState;
  selectedCustomerId: string | null;
  navigateToDetail: (id: string) => void;
  navigateToList: () => void;
}
