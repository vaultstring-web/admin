export function describeAuditAction(action: string, description?: string, title?: string): string {
  if (description?.trim()) return description;
  if (title?.trim()) return title;

  const labels: Record<string, string> = {
    USER_KYC_UPDATED: 'KYC status updated',
    USER_ROLE_UPDATED: 'User role changed',
    USER_BLOCKED: 'Account blocked',
    USER_UNBLOCKED: 'Account unblocked',
    USER_UPDATED: 'Profile updated',
    USER_CREATED: 'Account created',
    USER_HARD_DELETED: 'Account permanently deleted',
    LOGIN_SUCCESS: 'Successful login',
    LOGIN_FAILED: 'Failed login attempt',
    KYC_REVIEW: 'KYC application reviewed',
    TRANSACTION_FLAG: 'Transaction flagged for review',
    TRANSACTION_REVERSAL: 'Transaction reversal initiated',
  };

  return labels[action] || action.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export function actorInitials(name?: string, email?: string): string {
  const source = name || email || 'SY';
  const parts = source.split(/[\s@]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function categoryLabel(category: string): string {
  const labels: Record<string, string> = {
    admin_action: 'Admin',
    security: 'Security',
    transaction: 'Transaction',
    wallet: 'Wallet',
  };
  return labels[category] || category;
}
