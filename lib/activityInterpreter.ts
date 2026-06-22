/**
 * Maps audit action codes + old/new JSON into operator-readable activity sentences.
 */

export type ActivityRecord = {
  action: string;
  title?: string;
  description?: string;
  action_category?: string;
  user_full_name?: string;
  user_email?: string;
  user_role?: string;
  subject_full_name?: string;
  subject_email?: string;
  customer_id?: string;
  account_number?: string;
  old_values?: Record<string, unknown>;
  new_values?: Record<string, unknown>;
  error_message?: string;
  ip_address?: string;
  created_at?: string;
};

const HTTP_METHOD_PREFIX = /^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS) /;

export function isSystemNoise(record: ActivityRecord): boolean {
  if (record.action_category === 'system_noise') return true;
  const action = (record.action || '').trim();
  if (HTTP_METHOD_PREFIX.test(action)) return true;
  if (record.description?.includes('Routine API request')) return true;
  return false;
}

function stringVal(m: Record<string, unknown> | undefined, key: string): string {
  if (!m) return '';
  const v = m[key];
  if (v === null || v === undefined) return '';
  return String(v);
}

function humanizeAction(action: string): string {
  return action.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function actorName(record: ActivityRecord): string {
  return (
    record.user_full_name?.trim() ||
    record.user_email?.trim() ||
    'System'
  );
}

function subjectName(record: ActivityRecord): string {
  return (
    record.subject_full_name?.trim() ||
    record.subject_email?.trim() ||
    record.user_full_name?.trim() ||
    record.user_email?.trim() ||
    'Customer'
  );
}

function formatFieldLabel(key: string): string {
  return key.replace(/_/g, ' ');
}

function describeFieldChange(
  actor: string,
  field: string,
  oldVal: string,
  newVal: string
): string {
  const label = formatFieldLabel(field);
  if (oldVal && newVal) {
    return `${actor} changed ${label} from "${oldVal}" to "${newVal}"`;
  }
  if (newVal) {
    return `${actor} set ${label} to "${newVal}"`;
  }
  return `${actor} updated ${label}`;
}

function diffSentence(
  actor: string,
  oldVals?: Record<string, unknown>,
  newVals?: Record<string, unknown>,
  priorityFields?: string[]
): string | null {
  const keys = new Set<string>();
  Object.keys(oldVals || {}).forEach((k) => keys.add(k));
  Object.keys(newVals || {}).forEach((k) => keys.add(k));

  const ordered = [
    ...(priorityFields || []),
    ...Array.from(keys).filter((k) => !(priorityFields || []).includes(k)),
  ];

  for (const key of ordered) {
    if (!keys.has(key)) continue;
    const oldV = stringVal(oldVals, key);
    const newV = stringVal(newVals, key);
    if (oldV !== newV && (oldV || newV)) {
      return describeFieldChange(actor, key, oldV, newV);
    }
  }
  return null;
}

export function interpretActivitySentence(record: ActivityRecord): string {
  if (isSystemNoise(record)) {
    return 'System activity (enable "Show system logs" for details)';
  }

  if (record.description?.trim() && !HTTP_METHOD_PREFIX.test(record.description)) {
    return record.description.trim();
  }
  if (record.title?.trim() && !record.title.includes('_') && !HTTP_METHOD_PREFIX.test(record.title)) {
    return record.title.trim();
  }

  const actor = actorName(record);
  const subject = subjectName(record);
  const action = (record.action || '').toUpperCase();
  const oldVals = record.old_values;
  const newVals = record.new_values;
  const reason = stringVal(newVals, 'reason');
  const time = record.created_at
    ? new Date(record.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '';

  let sentence = '';

  switch (action) {
    case 'USER_KYC_UPDATED': {
      const diff = diffSentence(actor, oldVals, newVals, ['kyc_status']);
      sentence = diff || `${actor} updated KYC for ${subject}`;
      break;
    }
    case 'USER_ROLE_UPDATED': {
      const diff = diffSentence(actor, oldVals, newVals, ['user_type']);
      sentence = diff || `${actor} changed role for ${subject}`;
      break;
    }
    case 'USER_BLOCKED':
      sentence = `${actor} blocked ${subject}'s account`;
      break;
    case 'USER_UNBLOCKED':
      sentence = `${actor} restored access for ${subject}`;
      break;
    case 'USER_UPDATED':
    case 'UPDATE': {
      const diff = diffSentence(actor, oldVals, newVals, [
        'email',
        'phone',
        'first_name',
        'last_name',
        'withdrawal_account',
      ]);
      sentence = diff || `${actor} updated profile for ${subject}`;
      break;
    }
    case 'USER_CREATED':
    case 'CREATE':
      sentence = `${subject} registered a new account`;
      break;
    case 'USER_HARD_DELETED':
      sentence = `${actor} permanently deleted ${subject}'s account`;
      break;
    case 'LOGIN_SUCCESS':
      sentence = `${subject} signed in successfully`;
      break;
    case 'LOGIN_FAILED':
      sentence = `Failed login attempt for ${record.user_email || subject}`;
      break;
    case 'LOGIN_GOOGLE':
      sentence = `${subject} signed in with Google`;
      break;
    case 'LOGOUT':
      sentence = `${subject} signed out`;
      break;
    case 'KYC_APPROVED':
    case 'KYC_REVIEW':
    case 'KYC_REVIEWED': {
      const status = stringVal(newVals, 'new_status') || stringVal(newVals, 'kyc_status');
      sentence = status
        ? `${actor} completed KYC review for ${subject}: ${status}`
        : `${actor} reviewed KYC for ${subject}`;
      break;
    }
    case 'KYC_SUBMISSION':
    case 'KYC_SUBMITTED':
      sentence = `${subject} submitted KYC documents`;
      break;
    case 'KYC_REJECTED':
      sentence = `${actor} rejected KYC for ${subject}`;
      break;
    case 'WALLET_FROZEN':
      sentence = `${actor} froze wallet for ${subject}`;
      break;
    case 'WALLET_UNFROZEN':
      sentence = `${actor} unfroze wallet for ${subject}`;
      break;
    case 'WALLET_CREDITED':
      sentence = `Wallet credited for ${subject}`;
      break;
    case 'WALLET_DEBITED':
      sentence = `Wallet debited for ${subject}`;
      break;
    case 'TRANSACTION_FLAG':
    case 'TRANSACTION_FLAGGED':
      sentence = `${actor} flagged a transaction for ${subject}`;
      break;
    case 'TRANSACTION_REVERSAL':
    case 'TRANSACTION_REVERSED':
      sentence = `${actor} initiated a transaction reversal for ${subject}`;
      break;
    case 'TRANSACTION_CREATED':
      sentence = `New transaction created for ${subject}`;
      break;
    case 'TRANSACTION_APPROVED':
      sentence = `${actor} approved a transaction for ${subject}`;
      break;
    case 'TREASURY_WITHDRAWAL_CREATED':
      sentence = `${actor} requested a treasury withdrawal`;
      break;
    case 'TREASURY_WITHDRAWAL_APPROVED':
      sentence = `${actor} approved a treasury withdrawal`;
      break;
    case 'TREASURY_WITHDRAWAL_REJECTED':
      sentence = `${actor} rejected a treasury withdrawal`;
      break;
    case 'NOTIFICATION_SENT':
      sentence = `${actor} sent an operational notification`;
      break;
    case 'UNAUTHORIZED_ACCESS_ATTEMPT':
      sentence = `Blocked unauthorized access attempt${record.ip_address ? ` from ${record.ip_address}` : ''}`;
      break;
    case 'ACCESS_DENIED':
      sentence = `Access denied${record.ip_address ? ` from ${record.ip_address}` : ''}`;
      break;
    case 'SECURITY_ALERT: UNAUTHORIZED ACCESS ATTEMPT':
      sentence = 'Security alert: unauthorized access attempt';
      break;
    default: {
      const diff = diffSentence(actor, oldVals, newVals);
      if (diff) {
        sentence = diff;
      } else if (HTTP_METHOD_PREFIX.test(record.action)) {
        sentence = 'System activity (enable "Show system logs" for details)';
      } else {
        sentence = `${actor} ${humanizeAction(record.action).toLowerCase()} (${subject})`;
      }
    }
  }

  if (reason) sentence += `. Reason: ${reason}`;
  if (record.error_message && !sentence.includes(record.error_message)) {
    sentence += `. ${record.error_message}`;
  }
  if (time) sentence += ` at ${time}`;

  return sentence;
}

export function activityCategory(action: string): string {
  const upper = action.toUpperCase();
  if (upper.includes('LOGIN') || upper.includes('SECURITY') || upper.includes('ACCESS') || upper.includes('UNAUTHORIZED')) {
    return 'security';
  }
  if (upper.startsWith('TRANSACTION') || upper.includes('PAYMENT')) return 'transaction';
  if (upper.startsWith('WALLET') || upper.startsWith('LEDGER') || upper.startsWith('TREASURY')) return 'wallet';
  if (upper.startsWith('USER') || upper.startsWith('KYC')) return 'user';
  if (HTTP_METHOD_PREFIX.test(action)) return 'system';
  return 'system';
}

export function formatAccountNumber(customerId?: string): string {
  if (!customerId) return '—';
  const clean = customerId.replace(/-/g, '');
  if (clean.length >= 8) return `VS-${clean.slice(0, 8).toUpperCase()}`;
  return `VS-${clean.toUpperCase()}`;
}
