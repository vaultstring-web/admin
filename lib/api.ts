// Centralized API service for admin operations
import { API_BASE } from './constants';
import { clearAuth, getAccessToken } from './auth';
import { isRecord, pickArray, pickTotal, unwrapApiBody } from './api-payload';

export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
  statusCode?: number;
  unauthorized?: boolean;
  validation_errors?: Record<string, string>;
}

export function assertApiOk<T>(res: ApiResponse<T>, fallbackMessage = "Request failed"): T {
  if (res.error || !res.data) {
    throw new Error(res.error || fallbackMessage);
  }
  return res.data;
}

// Get CSRF token from cookie
function getCsrfToken(): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp('(^| )csrf_token=([^;]+)'));
  return match ? match[2] : null;
}

// Base fetch function with auth
export async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  const bearer = getAccessToken();
  if (bearer) {
    headers['Authorization'] = `Bearer ${bearer}`;
  }

  if (options.headers) {
    if (options.headers instanceof Headers) {
      options.headers.forEach((value, key) => {
        headers[key] = value;
      });
    } else if (Array.isArray(options.headers)) {
      options.headers.forEach(([key, value]) => {
        headers[key] = value;
      });
    } else {
      Object.assign(headers, options.headers);
    }
  }

  // CSRF Handling
  if (typeof document !== 'undefined') {
    const csrfToken = getCsrfToken();
    if (csrfToken) {
      headers['X-CSRF-Token'] = csrfToken;
    }
  }

  const method = String(options.method || 'GET').toUpperCase();
  const unsafe = method === 'POST' || method === 'PUT' || method === 'PATCH' || method === 'DELETE';
  if (unsafe && !headers['Idempotency-Key']) {
    headers['Idempotency-Key'] =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `admin-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  try {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
      credentials: 'include',
      mode: 'cors', // Explicitly enable CORS
    });

    if (response.status === 401) {
      clearAuth();
      return {
        error: 'Session expired. Please login again.',
        statusCode: 401,
        unauthorized: true,
      };
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      
      // Map common error patterns
      const errorMessage = errorData.error || errorData.message || `HTTP ${response.status}: ${response.statusText}`;
      
      return {
        error: errorMessage,
        message: errorMessage, // Support both error and message fields
        statusCode: response.status,
        validation_errors: errorData.validation_errors,
      };
    }

    const contentType = response.headers.get('content-type') || '';
    const raw =
      response.status === 204 || !contentType.includes('application/json')
        ? ({} as T)
        : ((await response.json()) as T);
    const data = unwrapApiBody(raw);
    return { data };
  } catch (error: unknown) {
    // Handle CORS and network errors more gracefully
    if (error instanceof Error && (error.message.includes('CORS') || error.message.includes('Failed to fetch'))) {
      return {
        error: 'Cannot connect to API gateway. Please ensure the backend services are running on port 9000.',
      };
    }
    if (error instanceof Error) {
      return {
        error: error.message || 'Network error occurred',
      };
    }
    return { error: 'Network error occurred' };
  }
}

export interface SecurityEvent {
  id: string;
  type: string;
  severity: string;
  description: string;
  source_ip: string;
  user_id?: string;
  created_at: string;
  reference?: string;
  flag_reason?: string;
}

export interface ExchangeRate {
  id: string;
  base_currency: string;
  target_currency: string;
  rate: string;
  buy_rate: string;
  sell_rate: string;
  spread: string;
  provider: string;
  valid_from: string;
  valid_to?: string;
  created_at: string;
}

// ============================================================================
// COMPLIANCE API
// ============================================================================

export interface KYCApplication {
  id: string;
  user_id: string;
  name?: string;
  email?: string;
  submitted_at: string;
  status: string;
  risk_score?: number;
  documents?: unknown[];
  reviewer_id?: string;
  reviewed_at?: string;
}

export async function getKYCApplications(
  status?: string,
  limit = 50,
  offset = 0
): Promise<ApiResponse<{ applications: KYCApplication[]; total?: number }>> {
  const params = new URLSearchParams({
    limit: limit.toString(),
    offset: offset.toString(),
  });
  if (status) params.append('status', status);

  const res = await apiFetch<unknown>(`/admin/compliance/kyc?${params.toString()}`);
  if (res.error || res.data === undefined) {
    return res as ApiResponse<{ applications: KYCApplication[]; total?: number }>;
  }
  const body = res.data;
  const applications = pickArray(body, ['applications', 'items']) as KYCApplication[];
  return {
    data: {
      applications,
      total: pickTotal(body, applications.length),
    },
  };
}

export async function updateKYCApplicationStatus(
  id: string,
  status: string,
  reason?: string
): Promise<ApiResponse<{ message: string }>> {
  return apiFetch<{ message: string }>(`/admin/compliance/kyc/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status, reason }),
  });
}

export async function assignKYCApplication(id: string): Promise<ApiResponse<{ status: string }>> {
  return apiFetch<{ status: string }>(`/admin/compliance/kyc/${id}/assign`, {
    method: 'POST',
  });
}

export interface ComplianceReport {
  id: string;
  title: string;
  type: string;
  generated_at: string;
  url: string;
  status: string;
}

export async function getComplianceReports(
  limit = 50,
  offset = 0
): Promise<ApiResponse<{ reports: ComplianceReport[]; total?: number }>> {
  return apiFetch<{ reports: ComplianceReport[]; total?: number }>(
    `/admin/compliance/reports?limit=${limit}&offset=${offset}`
  );
}

// ============================================================================
// USER MANAGEMENT API
// ============================================================================

export interface User {
  id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  user_type?: string;
  is_active?: boolean;
  user_status?: string;
  kyc_status?: string;
  risk_score?: number;
  country_code?: string;
  created_at: string;
  updated_at?: string;
  password?: string; // For updates only
}

export interface UsersResponse {
  users: User[];
  total?: number;
  limit?: number;
  offset?: number;
}

export interface UsersFilters {
  kycStatus?: string;
  userType?: string;
  q?: string;
  sortBy?: string;
  sortDir?: string;
}

export async function getUsers(limit = 50, offset = 0, filters?: UsersFilters): Promise<ApiResponse<UsersResponse>> {
  const params = new URLSearchParams({
    limit: limit.toString(),
    offset: offset.toString(),
  });

  if (filters?.kycStatus) params.append('kyc_status', filters.kycStatus);
  if (filters?.userType) params.append('user_type', filters.userType);
  if (filters?.q) params.append('q', filters.q);
  if (filters?.sortBy) params.append('sort_by', filters.sortBy);
  if (filters?.sortDir) params.append('sort_dir', filters.sortDir);

  const res = await apiFetch<unknown>(`/admin/users?${params.toString()}`);
  if (res.error || res.data === undefined) {
    return res as ApiResponse<UsersResponse>;
  }
  const body = res.data;
  const users = pickArray(body, ['users', 'items']) as User[];
  return {
    data: {
      users,
      total: pickTotal(body, users.length),
      limit: isRecord(body) && typeof body.limit === 'number' ? body.limit : limit,
      offset: isRecord(body) && typeof body.offset === 'number' ? body.offset : offset,
    },
  };
}

export async function createUser(data: Partial<User> & { password?: string }): Promise<ApiResponse<User>> {
  return apiFetch<User>(`/admin/users`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getUserById(id: string): Promise<ApiResponse<User>> {
  return apiFetch<User>(`/admin/users/${id}`);
}

export type UserOverview = {
  user: User;
  wallets?: { items: unknown[]; total: number; limit?: number; offset?: number };
  transactions?: { items: unknown[]; total: number; limit?: number; offset?: number };
  audit_logs?: { items: unknown[]; total: number; limit?: number; offset?: number };
  security_events?: { items: unknown[]; total: number; limit?: number; offset?: number };
  risk?: Record<string, unknown>;
};

export async function getUserOverview(id: string): Promise<ApiResponse<UserOverview>> {
  return apiFetch<UserOverview>(`/admin/users/${id}/overview`);
}

export type CaseStatus = 'open' | 'investigating' | 'resolved' | 'false_positive';
export type CasePriority = 'low' | 'medium' | 'high' | 'critical';
export type CaseEntityType = 'user' | 'transaction' | 'wallet' | 'ip';

export type Case = {
  id: string;
  title: string;
  description?: string | null;
  status: CaseStatus;
  priority: CasePriority;
  entity_type: CaseEntityType;
  entity_id: string;
  created_by?: string | null;
  assigned_to?: string | null;
  resolved_at?: string | null;
  created_at: string;
  updated_at: string;
};

export type CaseEvent = {
  id: string;
  case_id: string;
  event_type: 'note' | 'status_change' | 'assignment' | 'link';
  message?: string | null;
  metadata?: Record<string, unknown>;
  created_by?: string | null;
  created_at: string;
};

export type CasesFilters = {
  status?: CaseStatus;
  priority?: CasePriority;
  entity_type?: CaseEntityType;
  entity_id?: string;
  q?: string;
};

export async function getCases(limit = 50, offset = 0, filters: CasesFilters = {}): Promise<ApiResponse<{ items: Case[]; total: number; limit: number; offset: number }>> {
  const params = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
  });
  Object.entries(filters).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') params.set(k, String(v));
  });
  return apiFetch(`/admin/cases?${params.toString()}`);
}

export async function createCase(payload: {
  title: string;
  description?: string;
  priority?: CasePriority;
  entity_type: CaseEntityType;
  entity_id: string;
  assigned_to?: string;
  note?: string;
}): Promise<ApiResponse<Case>> {
  return apiFetch(`/admin/cases`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateCase(id: string, payload: Partial<Pick<Case, 'title' | 'description' | 'status' | 'priority'>> & { assigned_to?: string; note?: string }): Promise<ApiResponse<Case>> {
  return apiFetch(`/admin/cases/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function getCaseEvents(caseId: string, limit = 50, offset = 0): Promise<ApiResponse<{ items: CaseEvent[]; total: number; limit: number; offset: number }>> {
  const params = new URLSearchParams({ limit: String(limit), offset: String(offset) });
  return apiFetch(`/admin/cases/${caseId}/events?${params.toString()}`);
}

export async function updateUserStatus(
  id: string,
  isActive: boolean,
  reason?: string
): Promise<ApiResponse<{ message: string }>> {
  // Use dedicated block/unblock endpoints for proper audit trail
  if (isActive) {
    return unblockUser(id, reason);
  } else {
    return blockUser(id, reason);
  }
}

export async function blockUser(
  id: string,
  reason?: string
): Promise<ApiResponse<{ status?: string; user_id?: string }>> {
  return apiFetch(`/admin/users/${id}/block`, {
    method: 'POST',
    body: reason ? JSON.stringify({ reason }) : undefined,
  });
}

export async function unblockUser(
  id: string,
  reason?: string
): Promise<ApiResponse<{ status?: string; user_id?: string }>> {
  return apiFetch(`/admin/users/${id}/unblock`, {
    method: 'POST',
    body: reason ? JSON.stringify({ reason }) : undefined,
  });
}

export async function updateKYCStatus(
  userId: string,
  status: string,
  reason?: string
): Promise<ApiResponse<{ message: string }>> {
  return apiFetch(`/admin/users/${userId}/kyc`, {
    method: 'PATCH',
    body: JSON.stringify({ kyc_status: status, reason }),
  });
}

export async function updateUserRole(
  userId: string,
  role: string,
  reason?: string
): Promise<ApiResponse<{ message: string }>> {
  return apiFetch(`/admin/users/${userId}/role`, {
    method: 'PATCH',
    body: JSON.stringify({ user_type: role, reason }),
  });
}

export interface AuditLog {
  id: string;
  action: string;
  title?: string;
  description?: string;
  user_id?: string;
  user_email?: string;
  user_full_name?: string;
  user_phone?: string;
  user_role?: string;
  user_avatar_url?: string;
  customer_id?: string;
  account_number?: string;
  subject_full_name?: string;
  subject_email?: string;
  subject_phone?: string;
  subject_customer_id?: string;
  subject_account_number?: string;
  subject_avatar_url?: string;
  entity_type?: string;
  entity_id?: string;
  ip_address?: string;
  user_agent?: string;
  status_code?: number;
  error_message?: string;
  created_at: string;
  old_values?: Record<string, unknown>;
  new_values?: Record<string, unknown>;
  request_id?: string;
  trace_hash?: string;
  trace_prev_hash?: string;
}

export async function getUserActivity(
  userId: string,
  limit = 50,
  offset = 0
): Promise<ApiResponse<{ logs: AuditLog[]; total?: number }>> {
  return apiFetch<{ logs: AuditLog[]; total?: number }>(
    `/admin/users/${userId}/activity?limit=${limit}&offset=${offset}`
  );
}

export interface UserTimelineEvent {
  id: string;
  category: string;
  action: string;
  timestamp: string;
  title?: string;
  actor?: string;
  description?: string;
  metadata?: Record<string, unknown>;
  forensic?: {
    request_id?: string;
    actor?: {
      id?: string;
      type?: string;
      display_name?: string;
      email?: string;
    };
    client?: {
      ip?: string;
      user_agent?: string;
      device_label?: string;
      geo?: string;
    };
    state_change?: {
      old?: Record<string, unknown>;
      new?: Record<string, unknown>;
    };
    integrity?: {
      trace_hash?: string;
      trace_prev_hash?: string;
      ledger_hash?: string;
    };
  };
}

export async function getUserTimeline(
  userId: string,
  limit = 100,
  offset = 0
): Promise<ApiResponse<{ items: UserTimelineEvent[]; total?: number }>> {
  return apiFetch<{ items: UserTimelineEvent[]; total?: number }>(
    `/admin/users/${userId}/timeline?limit=${limit}&offset=${offset}`
  );
}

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

export async function getUserDevices(
  userId: string,
  limit = 50,
  offset = 0
): Promise<ApiResponse<{ devices: UserDevice[]; total?: number }>> {
  return apiFetch<{ devices: UserDevice[]; total?: number }>(
    `/admin/users/${userId}/devices?limit=${limit}&offset=${offset}`
  );
}

export async function deleteUser(id: string, reason?: string): Promise<ApiResponse<{ message: string }>> {
  return apiFetch(`/admin/users/${id}`, {
    method: 'DELETE',
    body: JSON.stringify({ reason }),
  });
}

export async function updateUserProfile(
  id: string,
  updates: Partial<Pick<User, 'first_name' | 'last_name' | 'email' | 'phone' | 'country_code' | 'password'>>
): Promise<ApiResponse<{ message: string }>> {
  return apiFetch(`/admin/users/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
}

// ============================================================================
// ANALYTICS & STATS API
// ============================================================================

export interface ApprovalQueues {
  kyc: number;
  transactions: number;
  treasury: number;
}

export interface SystemStats {
  total_transactions: number;
  completed: number;
  pending: number;
  pending_approvals: number;
  flagged: number;
  total_volume: number; // Decimal string or number
  total_fees: number;   // Decimal string or number
  active_users: number;
  // Phase 2 ops KPIs (additive)
  revenue_today?: number | string;
  revenue_month?: number | string;
  revenue_year?: number | string;
  active_customers?: number;
  new_customers_today?: number;
  new_customers_week?: number;
  new_customers_month?: number;
  deposit_volume_today?: number | string;
  withdrawal_volume_today?: number | string;
  transactions_today?: number;
  approval_queues?: ApprovalQueues;
  failed_transactions_today?: number;
  failed_settlements?: number;
  open_security_events?: number;
  open_cases?: number;
}

export async function getSystemStats(): Promise<ApiResponse<SystemStats>> {
  return apiFetch<SystemStats>('/admin/analytics/metrics');
}

export interface TransactionVolume {
  period: string;
  cny: number;
  mwk: number;
  zmw: number;
  total: number;
}

export async function getTransactionVolume(months = 6): Promise<ApiResponse<TransactionVolume[]>> {
  return apiFetch<TransactionVolume[]>(`/admin/analytics/volume?months=${months}`);
}

export interface FeeCurrencyEarnings {
  currency: string;
  total_fees: number | string;
}

export interface TreasuryWalletBalance {
  wallet_id: string;
  wallet_address: string;
  currency: string;
  available_balance: number | string;
  reserved_balance?: number | string;
  ledger_balance?: number | string;
  pending_balance?: number | string;
}

export interface FeeMonitoringResponse {
  earnings_by_currency: FeeCurrencyEarnings[];
  treasury_wallets: TreasuryWalletBalance[];
}

export async function getFeeMonitoring(): Promise<ApiResponse<FeeMonitoringResponse>> {
  return apiFetch<FeeMonitoringResponse>('/admin/analytics/fee-monitor');
}

export interface TreasuryWithdrawal {
  id: string;
  reference: string;
  currency: string;
  amount: string | number;
  destination: string;
  status: string;
  reason?: string;
  requested_by?: string;
  approved_by?: string;
  approved_at?: string;
  created_at?: string;
  updated_at?: string;
  metadata?: Record<string, unknown>;
}

export async function getTreasuryWithdrawals(
  limit = 50,
  offset = 0,
  status?: string
): Promise<ApiResponse<{ withdrawals: TreasuryWithdrawal[]; total?: number; limit?: number; offset?: number }>> {
  const params = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
  });
  if (status) params.append('status', status);
  return apiFetch<{ withdrawals: TreasuryWithdrawal[]; total?: number; limit?: number; offset?: number }>(
    `/admin/treasury/withdrawals?${params.toString()}`
  );
}

export async function createTreasuryWithdrawal(input: {
  currency: string;
  amount: string;
  destination: string;
  reason?: string;
}): Promise<ApiResponse<{ status: string; message: string; withdrawal: TreasuryWithdrawal }>> {
  return apiFetch<{ status: string; message: string; withdrawal: TreasuryWithdrawal }>(`/admin/treasury/withdrawals`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

/** Credit a treasury (company) wallet — admin may deposit to fee-collector wallets. */
export async function depositTreasuryWallet(
  walletId: string,
  input: { amount: string; currency: string; source_id: string }
): Promise<ApiResponse<{ wallet?: unknown; money_api?: unknown }>> {
  return apiFetch<{ wallet?: unknown; money_api?: unknown }>(`/wallets/${walletId}/deposit`, {
    method: 'POST',
    body: JSON.stringify({
      amount: input.amount,
      currency: input.currency,
      source_id: input.source_id,
    }),
  });
}

export async function approveTreasuryWithdrawal(
  id: string
): Promise<ApiResponse<{ status: string; message: string; withdrawal: TreasuryWithdrawal }>> {
  return apiFetch<{ status: string; message: string; withdrawal: TreasuryWithdrawal }>(
    `/admin/treasury/withdrawals/${id}/approve`,
    { method: 'POST' }
  );
}

export async function rejectTreasuryWithdrawal(
  id: string,
  reason?: string
): Promise<ApiResponse<{ status: string; message: string; withdrawal: TreasuryWithdrawal }>> {
  return apiFetch<{ status: string; message: string; withdrawal: TreasuryWithdrawal }>(
    `/admin/treasury/withdrawals/${id}/reject`,
    { method: 'POST', body: JSON.stringify({ reason }) }
  );
}

export interface TreasuryOverview {
  wallets: TreasuryWalletBalance[];
  today: {
    fees_by_currency: FeeCurrencyEarnings[];
    deposits_in: number;
    withdrawals_out: number;
    pending_withdrawals: number;
  };
  revenue: {
    today_by_currency: FeeCurrencyEarnings[];
    month_by_currency: FeeCurrencyEarnings[];
  };
  generated_at: string;
}

export interface TreasuryTransaction {
  id: string;
  wallet_id: string;
  transaction_id: string;
  entry_type: string;
  amount: string | number;
  currency: string;
  balance_after: string | number;
  created_at: string;
}

export async function getTreasuryOverview(): Promise<ApiResponse<TreasuryOverview>> {
  return apiFetch<TreasuryOverview>('/admin/treasury/overview');
}

export async function getTreasuryTransactions(
  limit = 50,
  offset = 0
): Promise<ApiResponse<{ transactions: TreasuryTransaction[]; total?: number }>> {
  const params = new URLSearchParams({ limit: String(limit), offset: String(offset) });
  return apiFetch<{ transactions: TreasuryTransaction[]; total?: number }>(
    `/admin/treasury/transactions?${params.toString()}`
  );
}

export interface RiskAlert {
  id: string;
  reference: string;
  amount: string;
  currency: string;
  reason: string;
  risk_score: number;
  created_at: string;
  flag_reason?: string;
  sender_id?: string;
  sender_name?: string;
  sender_email?: string;
  receiver_name?: string;
  receiver_email?: string;
}

export async function getRiskAlerts(limit = 50, offset = 0): Promise<ApiResponse<{ alerts: RiskAlert[]; total?: number }>> {
  return apiFetch<{ alerts: RiskAlert[]; total?: number }>(
    `/admin/risk/alerts?limit=${limit}&offset=${offset}`
  );
}

export interface AuditLogEntry {
  id: string;
  user_id?: string;
  action: string;
  entity_type?: string;
  entity_id?: string;
  ip_address?: string;
  created_at: string;
}

export interface APIKey {
  id: string;
  name: string;
  prefix: string;
  scopes: string[];
  status: string;
  expires_at: string;
  created_at: string;
  last_used?: string;
  key?: string; // Only present on creation
}

export async function getAPIKeys(): Promise<ApiResponse<{ keys: APIKey[] }>> {
  return apiFetch<{ keys: APIKey[] }>('/admin/api-keys');
}

export async function createAPIKey(
  name: string,
  scopes: string[],
  expiresInDays: number
): Promise<ApiResponse<APIKey>> {
  return apiFetch<APIKey>('/admin/api-keys', {
    method: 'POST',
    body: JSON.stringify({ name, scopes, expires_in_days: expiresInDays }),
  });
}

export async function revokeAPIKey(id: string): Promise<ApiResponse<{ message: string }>> {
  return apiFetch<{ message: string }>(`/admin/api-keys/${id}`, {
    method: 'DELETE',
  });
}

// ============================================================================
// TRANSACTION MANAGEMENT API
// ============================================================================

export interface Transaction {
  id: string;
  transaction_id?: string;
  sender_id: string;
  receiver_id: string;
  sender_name?: string;
  sender_email?: string;
  receiver_name?: string;
  receiver_email?: string;
  amount: string | number;
  currency: string;
  fee?: { amount: string | number; currency: string } | string | number;
  net_amount?: { amount: string | number; currency: string } | string | number;
  status: string;
  transaction_type?: string;
  status_reason?: string;
  reference?: string;
  created_at: string;
  updated_at?: string;
  flagged?: boolean;
}

export interface TransactionsResponse {
  transactions: Transaction[];
  total?: number;
  limit?: number;
  offset?: number;
  count?: number;
}

export async function getTransactions(
  limit = 100,
  offset = 0,
  filters?: {
    status?: string;
    currency?: string;
    startDate?: string;
    endDate?: string;
  }
): Promise<ApiResponse<TransactionsResponse>> {
  const params = new URLSearchParams({
    limit: limit.toString(),
    offset: offset.toString(),
  });
  
  if (filters?.status) params.append('status', filters.status);
  if (filters?.currency) params.append('currency', filters.currency);
  if (filters?.startDate) params.append('start_date', filters.startDate);
  if (filters?.endDate) params.append('end_date', filters.endDate);

  const res = await apiFetch<unknown>(`/admin/transactions?${params.toString()}`);
  if (res.error || res.data === undefined) {
    return res as ApiResponse<TransactionsResponse>;
  }
  const body = res.data;
  const transactions = pickArray(body, ['transactions', 'items']) as Transaction[];
  return {
    data: {
      transactions,
      total: pickTotal(body, transactions.length),
      limit: isRecord(body) && typeof body.limit === 'number' ? body.limit : limit,
      offset: isRecord(body) && typeof body.offset === 'number' ? body.offset : offset,
      count: isRecord(body) && typeof body.count === 'number' ? body.count : undefined,
    },
  };
}

export async function getTransactionById(id: string): Promise<ApiResponse<Transaction>> {
  return apiFetch<Transaction>(`/admin/transactions/${id}`);
}

export async function flagTransaction(
  id: string,
  reason: string
): Promise<ApiResponse<{ message: string }>> {
  return apiFetch(`/admin/transactions/${id}/flag`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}

export async function bulkFlagTransactions(
  transactionIds: string[],
  reason: string
): Promise<ApiResponse<{ message: string; succeeded?: string[]; failed?: Array<{ id: string; error: string }>; count?: number }>> {
  return apiFetch(`/admin/transactions/bulk-flag`, {
    method: 'POST',
    body: JSON.stringify({ transaction_ids: transactionIds, reason }),
  });
}

export async function reverseTransaction(
  id: string,
  reason: string
): Promise<ApiResponse<{ message: string }>> {
  return apiFetch(`/admin/transactions/${id}/reverse`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}

export async function getWalletTransactions(
  walletId: string,
  limit = 50,
  offset = 0
): Promise<ApiResponse<TransactionsResponse>> {
  return apiFetch<TransactionsResponse>(
    `/admin/wallets/${walletId}/transactions?limit=${limit}&offset=${offset}`
  );
}

// ============================================================================
// BANKING & PAYMENT GATEWAY API
// ============================================================================

export interface BankAccount {
  id: string;
  bank_name: string;
  account_number: string;
  account_holder: string;
  currency: string;
  balance?: number;
  status: string;
  connected_at?: string;
}

export interface PaymentGateway {
  id: string;
  name: string;
  provider: string;
  status: string;
  api_key?: string;
  webhook_url?: string;
  last_sync?: string;
}

export interface Settlement {
  id: string;
  batch_id?: string;
  batch_reference?: string;
  amount: number;
  currency: string;
  status: string;
  transaction_count: number;
  created_at: string;
  completed_at?: string;
  metadata?: Record<string, unknown>;
  transaction_hash?: string;
  submission_count?: number;
  confirmed_at?: string;
}

export async function getBankAccounts(): Promise<ApiResponse<{ accounts: BankAccount[] }>> {
  return apiFetch<{ accounts: BankAccount[] }>('/admin/banking/accounts');
}

export async function getPaymentGateways(): Promise<ApiResponse<{ gateways: PaymentGateway[] }>> {
  return apiFetch<{ gateways: PaymentGateway[] }>('/admin/banking/gateways');
}

export async function getSettlements(
  limit = 50,
  offset = 0,
  filters: { status?: string; currency?: string; network?: string } = {}
): Promise<ApiResponse<{ settlements: Settlement[]; total?: number }>> {
  const params = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
  });
  Object.entries(filters).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') params.set(k, String(v));
  });
  return apiFetch<{ settlements: Settlement[]; total?: number }>(`/admin/banking/settlements?${params.toString()}`);
}

export async function retrySettlement(id: string): Promise<ApiResponse<{ settlement: Settlement }>> {
  return apiFetch(`/admin/banking/settlements/${id}/retry`, { method: 'POST' });
}

export async function reconcileSettlement(id: string, reconciliation_id?: string): Promise<ApiResponse<{ settlement: Settlement }>> {
  return apiFetch(`/admin/banking/settlements/${id}/reconcile`, {
    method: 'POST',
    body: reconciliation_id ? JSON.stringify({ reconciliation_id }) : undefined,
  });
}

export async function getSettlementById(id: string): Promise<ApiResponse<Settlement>> {
  return apiFetch<Settlement>(`/admin/banking/settlements/${id}`);
}

// ============================================================================
// BLOCKCHAIN API
// ============================================================================

export interface BlockchainNetwork {
  network_id: string;
  name: string;
  status: string;
  height?: number;
  peer_count?: number;
  last_block_time?: string;
  channel?: string;
  rpc_url?: string;
  chain_id?: string;
  symbol?: string;
}

export interface BlockchainTransaction {
  tx_id: string;
  block_number?: number;
  status: string;
  timestamp: string;
  channel?: string;
  chaincode?: string;
  blockchain_tx_hash?: string;
  blockchain_status?: string;
  explorer_url?: string;
  network?: string;
  mode?: string;
}

export interface BlockchainStatus {
  mode: 'simulated' | 'vaultchain' | 'testnet' | 'mainnet' | string;
  network: string;
  simulated: boolean;
  healthy: boolean;
  horizon_url?: string;
  explorer_base_url?: string;
  last_sync_at?: string;
  pending_settlements?: number;
  pending_onchain_transactions?: number;
  required_confirmations?: number;
  mainnet_enabled?: boolean;
  block_height?: number;
  head_block_hash?: string;
  chain_valid?: boolean;
  integrity_status?: 'secure' | 'degraded' | 'halted' | string;
  chain_halted?: boolean;
  merkle_verified?: boolean;
  quorum_required?: number;
  quorum_met_on_head?: boolean;
  last_verified_at?: string;
}

export interface VaultChainIntegrity {
  status: 'secure' | 'degraded' | 'halted' | string;
  chain_valid: boolean;
  chain_halted: boolean;
  first_bad_height?: number;
  quorum_required: number;
  quorum_met_on_head: boolean;
  merkle_verified: boolean;
  last_verified_at?: string;
  error?: string;
}

export interface VaultChainVerifyReport {
  valid: boolean;
  block_count: number;
  head_height: number;
  head_hash?: string;
  error_at_height?: number;
  error?: string;
  checked_at: string;
}

export interface WalletAddress {
  id: string;
  // Normalized fields used by newer UI components
  address?: string;
  network?: string;
  balance?: number | string;
  currency?: string;
  user_id?: string;
  user_email?: string;
  user_phone?: string;
  user_avatar_url?: string;
  cardholder_name?: string;
  created_at?: string;
  // Raw fields coming directly from the backend wallets endpoint
  wallet_id?: string;
  wallet_address?: string | null;
  available_balance?: number | string;
  status?: string;
  deposits_today?: number;
  withdrawals_today?: number;
  pending_count?: number;
  failed_count?: number;
}

export type Wallet = WalletAddress;

export async function getUserWallets(userId: string): Promise<ApiResponse<{ addresses: Wallet[] }>> {
  return apiFetch<{ addresses: Wallet[] }>(`/admin/blockchain/wallets?user_id=${userId}`);
}

/** Customer ledger wallets (primary ops view). */
export async function getAllWallets(
  limit = 50,
  offset = 0,
  filters?: { user_id?: string; currency?: string; q?: string }
): Promise<ApiResponse<{ wallets: WalletAddress[]; total?: number }>> {
  const params = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
  });
  if (filters?.user_id) params.set('user_id', filters.user_id);
  if (filters?.currency) params.set('currency', filters.currency);
  if (filters?.q) params.set('q', filters.q);

  const res = await apiFetch<unknown>(`/admin/wallets?${params.toString()}`);
  if (res.error || res.data === undefined) {
    return res as ApiResponse<{ wallets: WalletAddress[]; total?: number }>;
  }
  const body = res.data;
  const raw = pickArray(body, ['wallets', 'addresses', 'items']);
  const wallets = raw.map((row) => {
    if (!isRecord(row)) return row as WalletAddress;
    const walletId = String(row.wallet_id ?? row.id ?? '');
    const addr = row.wallet_address ?? row.address ?? row.formatted_wallet_address;
    return {
      ...(row as WalletAddress),
      id: walletId,
      wallet_id: walletId || undefined,
      address: typeof addr === 'string' ? addr : undefined,
      wallet_address: typeof addr === 'string' ? addr : null,
      balance: row.available_balance ?? row.balance,
      currency: row.currency != null ? String(row.currency) : undefined,
    } as WalletAddress;
  });
  return {
    data: {
      wallets,
      total: pickTotal(body, wallets.length),
    },
  };
}

export async function getBlockchainNetworks(): Promise<ApiResponse<{ networks: BlockchainNetwork[] }>> {
  return apiFetch<{ networks: BlockchainNetwork[] }>('/admin/blockchain/networks');
}

export async function getBlockchainStatus(): Promise<ApiResponse<BlockchainStatus>> {
  return apiFetch<BlockchainStatus>('/admin/blockchain/status');
}

export async function verifyVaultChain(): Promise<ApiResponse<VaultChainVerifyReport>> {
  return apiFetch<VaultChainVerifyReport>('/admin/blockchain/verify-chain');
}

export async function getVaultChainIntegrity(): Promise<ApiResponse<VaultChainIntegrity>> {
  return apiFetch<VaultChainIntegrity>('/admin/blockchain/integrity');
}

export async function addBlockchainNetwork(network: Partial<BlockchainNetwork>): Promise<ApiResponse<BlockchainNetwork>> {
  return apiFetch<BlockchainNetwork>('/admin/blockchain/networks', {
    method: 'POST',
    body: JSON.stringify(network),
  });
}

export async function updateBlockchainNetwork(
  id: string,
  network: Partial<BlockchainNetwork>
): Promise<ApiResponse<BlockchainNetwork>> {
  return apiFetch<BlockchainNetwork>(`/admin/blockchain/networks/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(network),
  });
}

export async function deleteBlockchainNetwork(id: string): Promise<ApiResponse<{ message: string }>> {
  return apiFetch<{ message: string }>(`/admin/blockchain/networks/${id}`, {
    method: 'DELETE',
  });
}

export async function getBlockchainTransactions(
  limit = 50,
  offset = 0
): Promise<ApiResponse<{ transactions: BlockchainTransaction[]; total?: number }>> {
  return apiFetch<{ transactions: BlockchainTransaction[]; total?: number }>(
    `/admin/blockchain/transactions?limit=${limit}&offset=${offset}`
  );
}

export async function getWalletAddresses(
  limit = 50,
  offset = 0,
  filters?: { user_id?: string; currency?: string; q?: string }
): Promise<ApiResponse<{ addresses: WalletAddress[]; total?: number }>> {
  const params = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
  });
  if (filters?.user_id) params.set('user_id', filters.user_id);
  if (filters?.currency) params.set('currency', filters.currency);
  if (filters?.q) params.set('q', filters.q);
  const res = await apiFetch<unknown>(`/admin/blockchain/wallets?${params.toString()}`);
  if (res.error || res.data === undefined) {
    return res as ApiResponse<{ addresses: WalletAddress[]; total?: number }>;
  }
  const body = res.data;
  const raw = pickArray(body, ['addresses', 'wallets', 'items']);
  const addresses = raw.map((row) => {
    if (!isRecord(row)) return row as WalletAddress;
    const walletId = String(row.wallet_id ?? row.id ?? '');
    const addr = row.wallet_address ?? row.address ?? row.formatted_wallet_address;
    return {
      ...(row as WalletAddress),
      id: walletId,
      wallet_id: walletId || undefined,
      address: typeof addr === 'string' ? addr : undefined,
      wallet_address: typeof addr === 'string' ? addr : null,
      balance: row.available_balance ?? row.balance,
      currency: row.currency != null ? String(row.currency) : undefined,
    } as WalletAddress;
  });
  return {
    data: {
      addresses,
      total: pickTotal(body, addresses.length),
    },
  };
}

export async function freezeWallet(walletId: string): Promise<ApiResponse<{ status: string }>> {
  return apiFetch<{ status: string }>(`/admin/wallets/${walletId}/freeze`, {
    method: 'POST',
  });
}

export async function unfreezeWallet(walletId: string): Promise<ApiResponse<{ status: string }>> {
  return apiFetch<{ status: string }>(`/admin/wallets/${walletId}/unfreeze`, {
    method: 'POST',
  });
}

export interface LedgerChainEntry {
  id: string;
  transaction_id: string;
  wallet_id: string;
  entry_type: string;
  amount: string | number;
  currency: string;
  balance_after: string | number;
  created_at: string;
  previous_hash?: string;
  hash: string;
  expected_previous_hash?: string;
  calculated_hash?: string;
  link_ok?: boolean;
  hash_ok?: boolean;
}

export interface LedgerChainReport {
  wallet_id: string;
  valid: boolean;
  count: number;
  entries: LedgerChainEntry[];
}

export interface WalletOpsSummary {
  wallet_id: string;
  currency: string;
  status: string;
  available_balance: string | number;
  pending_balance: string | number;
  frozen_balance: string | number;
  withdrawals_today: number;
  deposits_today: number;
  failed_tx_count: number;
  pending_tx_count: number;
  suspicious_tx_count: number;
  revenue_today?: string | number;
  commission_today?: string | number;
  ledger_valid?: boolean;
}

export async function getWalletLedgerChain(
  walletId: string,
  limit = 50
): Promise<ApiResponse<LedgerChainReport>> {
  return apiFetch<LedgerChainReport>(
    `/admin/blockchain/wallets/${walletId}/ledger-chain?limit=${limit}`
  );
}

export async function verifyWalletLedger(
  walletId: string
): Promise<ApiResponse<{ wallet_id: string; valid: boolean; timestamp?: string }>> {
  return apiFetch<{ wallet_id: string; valid: boolean; timestamp?: string }>(
    `/admin/blockchain/wallets/${walletId}/verify-ledger`
  );
}

export async function getWalletOpsSummary(walletId: string): Promise<ApiResponse<WalletOpsSummary>> {
  return apiFetch<WalletOpsSummary>(`/admin/blockchain/wallets/${walletId}/ops-summary`);
}

// ============================================================================
// ANALYTICS & REPORTS API
// ============================================================================

export interface SystemMetrics {
  total_users: number;
  active_users: number;
  total_transactions: number;
  total_volume: number;
  total_earnings: number;
  failed_transactions: number;
  pending_transactions: number;
  last_updated: string;
  revenue_today?: number | string;
  revenue_month?: number | string;
  revenue_year?: number | string;
  transactions_today?: number;
  deposit_volume_today?: number | string;
  withdrawal_volume_today?: number | string;
  new_customers_today?: number;
  new_customers_month?: number;
  approval_queues?: ApprovalQueues;
  open_security_events?: number;
  open_cases?: number;
  failed_settlements?: number;
}

export interface EarningsReport {
  period: string;
  total_earnings: number;
  transaction_count: number;
  average_earnings_per_transaction: number;
  currency: string;
}

export async function getAuditLogs(
  limit = 100,
  offset = 0,
  filters?: {
    action?: string;
    user_id?: string;
    startDate?: string;
    endDate?: string;
    search?: string;
    excludeNoise?: boolean;
  }
): Promise<ApiResponse<{ logs: AuditLog[]; total?: number }>> {
  const params = new URLSearchParams({
    limit: limit.toString(),
    offset: offset.toString(),
  });
  
  if (filters?.action) params.append('action', filters.action);
  if (filters?.user_id) params.append('user_id', filters.user_id);
  if (filters?.startDate) params.append('start_date', filters.startDate);
  if (filters?.endDate) params.append('end_date', filters.endDate);
  if (filters?.search) params.append('search', filters.search);
  if (filters?.excludeNoise === false) params.append('exclude_noise', 'false');

  const res = await apiFetch<unknown>(`/admin/audit-logs?${params.toString()}`);
  if (res.error || res.data === undefined) {
    return res as ApiResponse<{ logs: AuditLog[]; total?: number }>;
  }
  const body = res.data;
  const logs = pickArray(body, ['logs', 'items']) as AuditLog[];
  return {
    data: {
      logs,
      total: pickTotal(body, logs.length),
    },
  };
}

export interface AuditIntegrityReport {
  checked_events: number;
  verified_events: number;
  failed_events: number;
  is_intact: boolean;
  last_hash: string;
  failed_event_ids: string[];
}

export async function getAuditIntegrity(limit = 1000): Promise<ApiResponse<AuditIntegrityReport>> {
  return apiFetch<AuditIntegrityReport>(`/admin/audit-logs/integrity?limit=${limit}`);
}

export interface CompanyProfileResponse {
  users: { total: number; active: number; blocked: number };
  wallets: { total: number; active: number };
  transactions: { total: number; last_24h: number };
  audit: { total_events: number; last_24h: number };
  security: { open_or_investigating_events: number };
  fees_by_currency: Array<{ currency: string; total_fee: number }>;
  generated_at: string;
}

export async function getCompanyProfile(): Promise<ApiResponse<CompanyProfileResponse>> {
  return apiFetch<CompanyProfileResponse>('/admin/analytics/company-profile');
}

export async function getSystemMetrics(): Promise<ApiResponse<SystemMetrics>> {
  const response = await apiFetch<SystemStats>('/admin/analytics/metrics');
  if (response.error || !response.data) {
    return { error: response.error };
  }

  const stats = response.data;
  return {
    data: {
      total_users: stats.active_customers ?? stats.active_users,
      active_users: stats.active_customers ?? stats.active_users,
      total_transactions: stats.total_transactions,
      total_volume: stats.total_volume,
      total_earnings: stats.total_fees,
      failed_transactions: stats.failed_transactions_today ?? stats.flagged,
      pending_transactions: stats.pending,
      last_updated: new Date().toISOString(),
      revenue_today: stats.revenue_today,
      revenue_month: stats.revenue_month,
      revenue_year: stats.revenue_year,
      transactions_today: stats.transactions_today,
      deposit_volume_today: stats.deposit_volume_today,
      withdrawal_volume_today: stats.withdrawal_volume_today,
      new_customers_today: stats.new_customers_today,
      new_customers_month: stats.new_customers_month,
      approval_queues: stats.approval_queues,
      open_security_events: stats.open_security_events,
      open_cases: stats.open_cases,
      failed_settlements: stats.failed_settlements,
    },
  };
}

export async function getEarningsReport(
  startDate?: string,
  endDate?: string
): Promise<ApiResponse<{ reports: EarningsReport[] }>> {
  const params = new URLSearchParams();
  if (startDate) params.append('start_date', startDate);
  if (endDate) params.append('end_date', endDate);

  return apiFetch<{ reports: EarningsReport[] }>(`/admin/analytics/earnings?${params.toString()}`);
}

// ============================================================================
// SYSTEM STATUS API
// ============================================================================

export interface ServiceStatus {
  id: string;
  name: string;
  description: string;
  status: string;
  lastUpdated: string;
  uptime: number;
  latency_ms?: number;
}

export interface SystemStatusResponse {
  services: ServiceStatus[];
}

export async function getSystemStatus(): Promise<ApiResponse<SystemStatusResponse>> {
  return apiFetch<SystemStatusResponse>('/admin/system/status');
}

export async function updateMaintenanceMode(payload: {
  enabled: boolean;
  message: string;
}): Promise<ApiResponse<{ enabled: boolean; message: string }>> {
  return apiFetch<{ enabled: boolean; message: string }>('/admin/system/maintenance', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function getForexRates(): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>('/forex/rates');
}

// ============================================================================
// NOTIFICATIONS API
// ============================================================================

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  status: string;
  timestamp: string;
  actionUrl?: string;
  actionText?: string;
  metadata?: Record<string, unknown>;
  userId?: string;
  readAt?: string;
}

type BackendAdminNotification = {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  is_read: boolean;
  created_at: string;
};

export type NotificationQuery = {
  type?: string;
  category?: string;
  unreadOnly?: boolean;
  readOnly?: boolean;
  q?: string;
};

export async function getNotifications(
  limit = 50,
  offset = 0,
  query?: NotificationQuery
): Promise<ApiResponse<{ notifications: Notification[]; total?: number }>> {
  const params = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
  });
  if (query?.type && query.type !== 'all') params.set('type', query.type);
  if (query?.category && query.category !== 'all') params.set('category', query.category);
  if (query?.unreadOnly) params.set('is_read', 'false');
  if (query?.readOnly) params.set('is_read', 'true');
  if (query?.q) params.set('q', query.q);

  const res = await apiFetch<{ notifications: BackendAdminNotification[]; total?: number }>(
    `/admin/notifications?${params.toString()}`
  );
  if (!res.data) return res as unknown as ApiResponse<{ notifications: Notification[]; total?: number }>;
  const mapped: Notification[] = (res.data.notifications || []).map((n) => {
    const rawType = String(n.type || 'system').toLowerCase();
    const category = typeof n.data?.category === 'string' ? n.data.category : '';
    let uiType = 'system';
    if (rawType === 'security_alert' || category === 'security') uiType = 'security';
    else if (category === 'transaction' || rawType.includes('payment')) uiType = 'payment';
    else if (category === 'customer') uiType = 'info';
    return {
      id: n.id,
      title: n.title,
      message: n.message,
      type: uiType,
      status: n.is_read ? 'read' : 'unread',
      timestamp: n.created_at,
      metadata: n.data,
      userId: n.user_id,
    };
  });
  return { data: { notifications: mapped, total: res.data.total } };
}

export interface ActivityFeedItem {
  id: string;
  action: string;
  title?: string;
  description?: string;
  user_email?: string;
  user_full_name?: string;
  user_phone?: string;
  user_role?: string;
  user_avatar_url?: string;
  customer_id?: string;
  account_number?: string;
  user_id?: string;
  entity_type?: string;
  entity_id?: string;
  ip_address?: string;
  status_code?: number;
  created_at: string;
  old_values?: Record<string, unknown>;
  new_values?: Record<string, unknown>;
}

export async function getActivityFeed(
  limit = 50,
  offset = 0,
  since?: string,
  excludeNoise = true
): Promise<ApiResponse<{ items: ActivityFeedItem[]; total?: number }>> {
  const params = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
  });
  if (since) params.set('since', since);
  if (!excludeNoise) params.set('exclude_noise', 'false');
  const res = await apiFetch<unknown>(`/admin/activity?${params.toString()}`);
  if (res.error || res.data === undefined) {
    return res as ApiResponse<{ items: ActivityFeedItem[]; total?: number }>;
  }
  const body = res.data;
  const items = pickArray(body, ['items', 'logs']) as ActivityFeedItem[];
  return {
    data: {
      items,
      total: pickTotal(body, items.length),
    },
  };
}

export async function reviewTransaction(
  id: string,
  action: 'approve' | 'reject',
  reason?: string
): Promise<ApiResponse<{ message: string }>> {
  return apiFetch(`/admin/transactions/${id}/review`, {
    method: 'POST',
    body: JSON.stringify({ action, reason }),
  });
}

export async function markNotificationRead(id: string): Promise<ApiResponse<{ message: string }>> {
  return apiFetch(`/admin/notifications/${id}/read`, { method: 'POST' });
}

export async function markAllNotificationsRead(): Promise<ApiResponse<{ message: string }>> {
  return apiFetch(`/admin/notifications/read-all`, { method: 'POST' });
}

export async function archiveNotification(id: string): Promise<ApiResponse<{ message: string }>> {
  return apiFetch(`/admin/notifications/${id}`, { method: 'DELETE' });
}

export interface ApprovalRequest {
  id: string;
  entity_type: string;
  entity_id: string;
  action: string;
  status: string;
  maker_id: string;
  checker_id?: string;
  maker_email?: string;
  checker_email?: string;
  payload?: Record<string, unknown>;
  reason?: string;
  expires_at: string;
  created_at: string;
}

export interface AMLRiskAlert {
  id: string;
  severity: string;
  reason: string;
  rule_code: string;
  status: string;
  user_email?: string;
  transaction_ref?: string;
  created_at: string;
}

export interface ReconciliationSummary {
  wallet_mismatches: number;
  unsettled_count: number;
  pending_approval_count: number;
  flagged_count: number;
  open_risk_alerts: number;
  daily_settlement: { completed_today: number; failed_today: number; pending_today: number; volume_today: string };
  mismatch_samples?: Array<{ wallet_id: string; currency: string; available_balance: string; ledger_balance: string; difference: string }>;
}

export interface UserRiskProfile {
  composite_score: number;
  risk_level: string;
  kyc_status: string;
  failed_login_attempts: number;
  flagged_transactions: number;
  open_risk_alerts: number;
  signals: Array<{ code: string; label: string; impact: number; description: string }>;
}

export async function getApprovalRequests(status = 'pending', limit = 50, offset = 0) {
  const params = new URLSearchParams({ status, limit: String(limit), offset: String(offset) });
  return apiFetch<{ approvals: ApprovalRequest[]; total?: number }>(`/admin/approvals?${params}`);
}

export async function approveRequest(id: string, note?: string) {
  return apiFetch(`/admin/approvals/${id}/approve`, { method: 'POST', body: JSON.stringify({ note }) });
}

export async function rejectApprovalRequest(id: string, note?: string) {
  return apiFetch(`/admin/approvals/${id}/reject`, { method: 'POST', body: JSON.stringify({ note }) });
}

export async function getReconciliationSummary() {
  return apiFetch<ReconciliationSummary>('/admin/reconciliation/summary');
}

export async function getUserRiskProfile(userId: string) {
  return apiFetch<UserRiskProfile>(`/admin/users/${userId}/risk-profile`);
}

export async function revokeUserSessions(userId: string) {
  return apiFetch(`/admin/users/${userId}/sessions/revoke`, { method: 'POST' });
}

export async function getAMLRiskAlerts(status = 'open', limit = 50, offset = 0) {
  const params = new URLSearchParams({ status, limit: String(limit), offset: String(offset) });
  return apiFetch<{ alerts: AMLRiskAlert[]; total?: number }>(`/admin/compliance/risk-alerts?${params}`);
}

export async function getRegulatoryPack(period = 'month') {
  return apiFetch<Record<string, unknown>>(`/admin/compliance/regulatory-pack?period=${period}`);
}

export async function getPlatformLimits() {
  return apiFetch<Record<string, unknown>>('/admin/compliance/limits');
}

export async function getOpsHealth() {
  return apiFetch<Record<string, unknown>>('/admin/ops/health');
}

export function auditExportUrl(start?: string, end?: string) {
  const params = new URLSearchParams({ format: 'csv' });
  if (start) params.set('start', start);
  if (end) params.set('end', end);
  return `${API_BASE}/admin/audit-logs/export?${params.toString()}`;
}

export function riskAlertsExportUrl(status = 'open') {
  return `${API_BASE}/admin/compliance/risk-alerts/export?status=${status}`;
}
