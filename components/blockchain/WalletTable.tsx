'use client';

import React, { useMemo } from 'react';
import { WalletAddress } from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Wallet, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/enterprise/EmptyState';
import { OpsDataTable, type OpsColumn } from '@/components/enterprise/OpsDataTable';
import { OpsTableCell } from '@/components/enterprise/OpsTableCell';
import { UserIdentityCell } from '@/components/audit/UserIdentityCell';
import { formatAccountNumber } from '@/lib/activityInterpreter';
import Link from 'next/link';
import { ROUTES } from '@/lib/constants';

interface WalletTableProps {
  wallets: WalletAddress[];
  page?: number;
  total?: number;
  limit?: number;
  onPageChange?: (page: number) => void;
  onWalletClick?: (wallet: WalletAddress) => void;
}

export const WalletTable: React.FC<WalletTableProps> = ({
  wallets,
  page = 1,
  total = 0,
  limit = 10,
  onPageChange,
  onWalletClick,
}) => {
  const columns: OpsColumn<WalletAddress>[] = useMemo(
    () => [
      {
        id: 'user',
        header: 'Customer',
        pin: 'left',
        width: 260,
        minWidth: 200,
        cell: (w) => (
          <UserIdentityCell
            identity={{
              userId: w.user_id,
              fullName: w.cardholder_name,
              email: w.user_email,
              phone: w.user_phone,
              avatarUrl: w.user_avatar_url,
              customerId: w.user_id,
              accountNumber: formatAccountNumber(w.user_id),
            }}
            compact
          />
        ),
        exportValue: (w) => w.cardholder_name || w.user_id,
      },
      {
        id: 'wallet_id',
        header: 'Wallet',
        width: 120,
        cell: (w) => (
          <OpsTableCell mono className="text-xs">
            {(w.id || w.wallet_id || '').slice(0, 8)}…
          </OpsTableCell>
        ),
        exportValue: (w) => w.id || w.wallet_id,
      },
      {
        id: 'address',
        header: 'Address',
        width: 160,
        cell: (wallet) => (
          <div className="flex items-center gap-1">
            <OpsTableCell mono className="text-xs font-medium">
              {wallet.address}
            </OpsTableCell>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 text-muted-foreground opacity-0 group-hover:opacity-100 shrink-0"
              onClick={(e) => {
                e.stopPropagation();
                navigator.clipboard.writeText(wallet.address || '');
              }}
            >
              <Copy className="h-3 w-3" />
            </Button>
          </div>
        ),
        exportValue: (w) => w.address,
        defaultVisible: false,
      },
      {
        id: 'currency',
        header: 'CCY',
        width: 64,
        cell: (w) => <Badge variant="outline" className="text-[10px]">{w.currency}</Badge>,
        exportValue: (w) => w.currency,
      },
      {
        id: 'balance',
        header: 'Available',
        width: 130,
        cell: (w) => (
          <OpsTableCell mono className="text-xs font-semibold tabular-nums">
            {w.balance?.toLocaleString?.() ?? w.available_balance ?? '0'} {w.currency}
          </OpsTableCell>
        ),
        exportValue: (w) => String(w.balance ?? w.available_balance ?? ''),
      },
      {
        id: 'frozen',
        header: 'Frozen',
        width: 100,
        cell: (w) => (
          <OpsTableCell mono className="text-xs tabular-nums text-muted-foreground">
            {(w as WalletAddress & { reserved_balance?: number }).reserved_balance ?? '0'}
          </OpsTableCell>
        ),
        defaultVisible: false,
      },
      {
        id: 'deposits_today',
        header: 'In today',
        width: 72,
        cell: (w) => <OpsTableCell mono className="text-xs tabular-nums">{w.deposits_today ?? 0}</OpsTableCell>,
        exportValue: (w) => w.deposits_today ?? 0,
      },
      {
        id: 'withdrawals_today',
        header: 'Out today',
        width: 72,
        cell: (w) => <OpsTableCell mono className="text-xs tabular-nums">{w.withdrawals_today ?? 0}</OpsTableCell>,
        exportValue: (w) => w.withdrawals_today ?? 0,
      },
      {
        id: 'pending_count',
        header: 'Pending',
        width: 64,
        cell: (w) => <OpsTableCell mono className="text-xs tabular-nums">{w.pending_count ?? 0}</OpsTableCell>,
        exportValue: (w) => w.pending_count ?? 0,
      },
      {
        id: 'failed_count',
        header: 'Failed',
        width: 64,
        cell: (w) => <OpsTableCell mono className="text-xs tabular-nums">{w.failed_count ?? 0}</OpsTableCell>,
        exportValue: (w) => w.failed_count ?? 0,
      },
      {
        id: 'status',
        header: 'Status',
        width: 88,
        pinRight: true,
        cell: (w) => (
          <Badge variant={w.status === 'active' ? 'default' : 'secondary'} className="text-[10px] uppercase">
            {w.status || 'active'}
          </Badge>
        ),
        exportValue: (w) => w.status,
      },
      {
        id: 'actions',
        header: '',
        width: 100,
        pinRight: true,
        cell: (w) => {
          const isTreasury =
            (w.user_email || '').toLowerCase().includes('fees@') ||
            (w.cardholder_name || '').toLowerCase().includes('treasury') ||
            String(w.address || w.wallet_address || '').toUpperCase().startsWith('TREASURY');
          return (
            <div className="flex items-center gap-2">
              {w.user_id && !isTreasury ? (
                <Link
                  href={ROUTES.USER_DETAIL(w.user_id)}
                  className="text-[11px] text-primary hover:underline whitespace-nowrap"
                  onClick={(e) => e.stopPropagation()}
                >
                  User
                </Link>
              ) : null}
              {isTreasury ? (
                <Link
                  href={ROUTES.TREASURY}
                  className="text-[11px] text-primary hover:underline whitespace-nowrap"
                  onClick={(e) => e.stopPropagation()}
                >
                  Treasury
                </Link>
              ) : null}
              {!w.user_id && !isTreasury ? '—' : null}
            </div>
          );
        },
        defaultVisible: true,
      },
    ],
    []
  );

  if (wallets.length === 0) {
    return (
      <div className="vs-table-shell">
        <EmptyState
          icon={Wallet}
          title="No wallets found"
          description="Adjust filters or check back when wallets are provisioned."
        />
      </div>
    );
  }

  return (
    <div className="vs-table-shell">
      <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <div className="vs-icon-circle">
              <Wallet className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-medium text-foreground">Active wallets</h3>
          </div>
          <p className="text-xs text-muted-foreground">Click a row for ops drilldown (ledger, transactions, integrity)</p>
        </div>
      </div>
      <div className="p-4">
        <OpsDataTable
          storageKey="wallets-list-table"
          columns={columns}
          data={wallets}
          getRowKey={(w) => w.id || w.wallet_id || w.address || 'wallet'}
          onRowClick={onWalletClick}
          pageSize={limit}
          page={page}
          onPageChange={onPageChange}
          totalRows={total}
          exportFilename="wallets"
          defaultDense
          virtualized={wallets.length > 40}
        />
      </div>
    </div>
  );
};
