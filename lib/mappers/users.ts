import { AccountStatus, KYCStatus, type Customer } from '@/components/customers/types';
import type { User } from '@/lib/api';

export function mapKYC(status?: string): KYCStatus {
  switch ((status || '').toLowerCase()) {
    case 'verified':
    case 'approved':
      return KYCStatus.APPROVED;
    case 'rejected':
      return KYCStatus.REJECTED;
    case 'processing':
    case 'pending':
    default:
      return KYCStatus.PENDING;
  }
}

export function mapAccount(isActive?: boolean, userStatus?: string): AccountStatus {
  const normalized = (userStatus || '').toLowerCase();
  if (normalized === 'deleted' || normalized === 'blocked') return AccountStatus.BLOCKED;
  return isActive ? AccountStatus.ACTIVE : AccountStatus.BLOCKED;
}

export function mapUserToCustomer(u: User): Customer {
  const riskScore =
    typeof u.risk_score === 'string'
      ? Math.min(100, Math.max(0, parseFloat(u.risk_score)))
      : typeof u.risk_score === 'number'
      ? Math.min(100, Math.max(0, u.risk_score))
      : 0;

  return {
    id: u.id,
    firstName: u.first_name || '',
    lastName: u.last_name || '',
    email: u.email,
    role: u.user_type || undefined,
    phone: u.phone || '',
    registrationDate: u.created_at,
    kycStatus: mapKYC(u.kyc_status),
    accountStatus: mapAccount(u.is_active, u.user_status),
    riskScore,
    avatarUrl: '/placeholder-user.jpg',
    kycDocuments: [],
    auditLogs: [],
    address: {
      street: '',
      city: '',
      country: u.country_code || '',
      zip: '',
    },
  };
}
