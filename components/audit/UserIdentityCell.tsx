'use client';

import Link from 'next/link';
import { cn } from '@/lib/utils';
import { actorInitials } from '@/lib/mappers/audit';
import { formatAccountNumber } from '@/lib/activityInterpreter';
import { ROUTES } from '@/lib/constants';
import { OpsTableCell } from '@/components/enterprise/OpsTableCell';

export type UserIdentity = {
  userId?: string;
  fullName?: string;
  email?: string;
  phone?: string;
  role?: string;
  avatarUrl?: string;
  customerId?: string;
  accountNumber?: string;
};

type UserIdentityCellProps = {
  identity: UserIdentity;
  compact?: boolean;
  linkToUser?: boolean;
  className?: string;
};

export function UserIdentityCell({
  identity,
  compact = false,
  linkToUser = true,
  className,
}: UserIdentityCellProps) {
  const fullName =
    identity.fullName?.trim() ||
    [identity.email?.split('@')[0]].filter(Boolean).join(' ') ||
    'Unknown user';
  const email = identity.email || '—';
  const customerId = identity.customerId || identity.userId;
  const accountNo = identity.accountNumber || formatAccountNumber(customerId);
  const initials = actorInitials(fullName, email);
  const href = customerId && linkToUser ? ROUTES.USER_DETAIL(customerId) : undefined;

  const avatar = identity.avatarUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={identity.avatarUrl}
      alt=""
      className={cn('shrink-0 rounded-full object-cover', compact ? 'h-6 w-6' : 'h-7 w-7')}
    />
  ) : (
    <div
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full bg-muted font-semibold text-[10px]',
        compact ? 'h-6 w-6' : 'h-7 w-7'
      )}
    >
      {initials}
    </div>
  );

  const body = (
    <div className={cn('flex min-w-0 items-center gap-2', className)}>
      {avatar}
      <div className="min-w-0 flex-1">
        <OpsTableCell className="text-sm font-medium">{fullName}</OpsTableCell>
        <div className="flex min-w-0 items-center gap-2 text-[11px] text-muted-foreground">
          <OpsTableCell mono className="max-w-[88px]">
            {accountNo}
          </OpsTableCell>
          <span className="opacity-40">·</span>
          <OpsTableCell className="max-w-[140px]">{email}</OpsTableCell>
          {!compact && identity.phone ? (
            <>
              <span className="opacity-40">·</span>
              <OpsTableCell className="max-w-[100px]">{identity.phone}</OpsTableCell>
            </>
          ) : null}
          {identity.role ? (
            <>
              <span className="opacity-40">·</span>
              <OpsTableCell className="max-w-[72px] uppercase">{identity.role}</OpsTableCell>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block hover:opacity-90" onClick={(e) => e.stopPropagation()}>
        {body}
      </Link>
    );
  }

  return body;
}

/** Resolve subject (customer affected) vs actor from an audit/activity row. */
export function identityFromActivityRow(row: {
  user_id?: string;
  user_full_name?: string;
  user_email?: string;
  user_phone?: string;
  user_role?: string;
  user_avatar_url?: string;
  customer_id?: string;
  account_number?: string;
  subject_full_name?: string;
  subject_email?: string;
  subject_phone?: string;
  subject_avatar_url?: string;
  subject_customer_id?: string;
  subject_account_number?: string;
  entity_type?: string;
  entity_id?: string;
}): UserIdentity {
  const useSubject =
    Boolean(row.subject_full_name || row.subject_email) &&
    row.entity_type === 'user';

  if (useSubject) {
    return {
      userId: row.subject_customer_id || row.entity_id,
      fullName: row.subject_full_name,
      email: row.subject_email || row.user_email,
      phone: row.subject_phone || row.user_phone,
      role: row.user_role,
      avatarUrl: row.subject_avatar_url || row.user_avatar_url,
      customerId: row.subject_customer_id || row.customer_id || row.entity_id,
      accountNumber: row.subject_account_number || row.account_number,
    };
  }

  return {
    userId: row.user_id || row.customer_id,
    fullName: row.user_full_name,
    email: row.user_email,
    phone: row.user_phone,
    role: row.user_role,
    avatarUrl: row.user_avatar_url,
    customerId: row.customer_id || row.user_id || (row.entity_type === 'user' ? row.entity_id : undefined),
    accountNumber: row.account_number,
  };
}
