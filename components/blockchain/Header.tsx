'use client';

import React from 'react';
import { Activity, Server, Clock, Shield, Cpu } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { BlockchainStatus, VaultChainIntegrity } from '@/lib/api';

export enum NetworkStatus {
  HEALTHY = 'Healthy',
  DEGRADED = 'Degraded',
  OFFLINE = 'Offline',
  SYNCING = 'Syncing',
  SIMULATED = 'Simulated',
  MAINTENANCE = 'Maintenance'
}

interface HeaderProps {
  status: NetworkStatus;
  height: number;
  lastUpdate: string;
  peerCount?: number;
  channel?: string;
  chainStatus?: BlockchainStatus | null;
  integrity?: VaultChainIntegrity | null;
}

export const BlockchainHeader: React.FC<HeaderProps> = ({
  status,
  height,
  lastUpdate,
  peerCount = 0,
  channel = 'fintech-channel',
  chainStatus,
  integrity,
}) => {
  const isSimulated = chainStatus?.simulated ?? status === NetworkStatus.SIMULATED;
  const isVaultchain = chainStatus?.mode === 'vaultchain';
  const integrityLabel = integrity?.status?.toUpperCase() ?? chainStatus?.integrity_status?.toUpperCase();
  const integrityBadgeClass =
    integrityLabel === 'SECURE'
      ? 'border-emerald-400 text-emerald-700 bg-emerald-50'
      : integrityLabel === 'HALTED'
      ? 'border-rose-400 text-rose-700 bg-rose-50'
      : integrityLabel
      ? 'border-amber-400 text-amber-700 bg-amber-50'
      : '';
  const modeLabel = (chainStatus?.mode ?? 'simulated').toUpperCase();
  const ledgerHeight = chainStatus?.block_height ?? height;

  const getStatusConfig = (status: NetworkStatus) => {
    if (isSimulated) {
      return {
        dot: 'bg-slate-400',
        pulse: '',
        text: 'text-slate-600 dark:text-slate-300',
        bg: 'bg-slate-50 dark:bg-slate-900/40',
        border: 'border-slate-200 dark:border-slate-700',
      };
    }
    switch (status) {
      case NetworkStatus.HEALTHY:
        return {
          dot: 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]',
          pulse: 'animate-pulse',
          text: 'text-emerald-600 dark:text-emerald-400',
          bg: 'bg-emerald-50 dark:bg-emerald-500/10',
          border: 'border-emerald-100 dark:border-emerald-500/20',
        };
      case NetworkStatus.OFFLINE:
        return {
          dot: 'bg-rose-500',
          pulse: '',
          text: 'text-rose-600 dark:text-rose-400',
          bg: 'bg-rose-50 dark:bg-rose-500/10',
          border: 'border-rose-100 dark:border-rose-500/20',
        };
      default:
        return {
          dot: 'bg-amber-500',
          pulse: 'animate-pulse',
          text: 'text-amber-600 dark:text-amber-400',
          bg: 'bg-amber-50 dark:bg-amber-500/10',
          border: 'border-amber-100 dark:border-amber-500/20',
        };
    }
  };

  const config = getStatusConfig(status);
  const displayStatus = isSimulated ? NetworkStatus.SIMULATED : status;
  const pendingCount = chainStatus?.pending_onchain_transactions ?? 0;

  return (
    <header className="mb-10 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-emerald-500/10 ring-1 ring-emerald-500/20 rounded-xl shadow-inner">
              <Shield className="h-7 w-7 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                <h1 className="text-2xl font-semibold tracking-tighter text-slate-900 dark:text-white uppercase">
                  Ledger Inspector
                </h1>
                <Badge
                  variant="outline"
                  className={cn(
                    'text-[10px] font-bold uppercase tracking-wider',
                    isSimulated
                      ? 'border-slate-300 text-slate-600 bg-slate-100'
                      : isVaultchain
                      ? 'border-violet-400 text-violet-700 bg-violet-50'
                      : modeLabel === 'MAINNET'
                      ? 'border-amber-400 text-amber-700 bg-amber-50'
                      : 'border-emerald-300 text-emerald-700 bg-emerald-50'
                  )}
                >
                  {isVaultchain ? 'VAULTCHAIN' : isSimulated ? 'SIMULATED' : modeLabel}
                </Badge>
                {isVaultchain && integrityLabel && (
                  <Badge
                    variant="outline"
                    className={cn('text-[10px] font-bold uppercase tracking-wider', integrityBadgeClass)}
                  >
                    {integrityLabel}
                  </Badge>
                )}
              </div>
              <p className="text-slate-500 dark:text-slate-400 text-xs font-medium flex items-center gap-1.5 flex-wrap">
                {chainStatus?.network ?? channel}
                {isVaultchain && integrityLabel
                  ? ` · quorum ${integrity?.quorum_met_on_head ?? chainStatus?.quorum_met_on_head ? 'ok' : 'pending'}/${integrity?.quorum_required ?? chainStatus?.quorum_required ?? 1}`
                  : ''}
                {isVaultchain && (integrity?.merkle_verified ?? chainStatus?.merkle_verified)
                  ? ' · merkle verified'
                  : isVaultchain
                  ? ' · merkle unverified'
                  : ''}
                {isVaultchain && (integrity?.last_verified_at ?? chainStatus?.last_verified_at)
                  ? ` · verified ${new Date(integrity?.last_verified_at ?? chainStatus?.last_verified_at ?? '').toLocaleString()}`
                  : ''}
                {isVaultchain && chainStatus?.chain_valid !== undefined && !integrityLabel
                  ? ` · chain ${chainStatus.chain_valid ? 'verified' : 'INVALID'}`
                  : ''}
                {chainStatus?.horizon_url ? ` · ${chainStatus.horizon_url}` : ''}
              </p>
            </div>
          </div>
        </div>

        <div
          className={cn(
            'flex items-center gap-4 px-4 py-2 rounded-2xl border backdrop-blur-sm transition-all',
            config.bg,
            config.border
          )}
        >
          <div className="flex flex-col">
            <span className="text-xs font-medium text-muted-foreground text-slate-400 mb-0.5">
              {isSimulated ? 'Dev Mode' : 'Network Stability'}
            </span>
            <div className="flex items-center gap-2">
              <div className={cn('w-2 h-2 rounded-full', config.dot, config.pulse)} />
              <span className={cn('text-xs font-semibold uppercase tracking-tight', config.text)}>
                {displayStatus}
              </span>
            </div>
          </div>
          {!isSimulated && (
            <>
              <div className="h-8 w-px bg-slate-200 dark:bg-slate-800 mx-1" />
              <div className="flex flex-col">
                <span className="text-xs font-medium text-muted-foreground text-slate-400 mb-0.5">
                  Pending On-Chain
                </span>
                <span className="text-xs font-bold font-mono">{pendingCount}</span>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Ledger Height"
          value={isSimulated ? '—' : ledgerHeight.toLocaleString()}
          subValue={
            isSimulated
              ? 'Not applicable in simulated mode'
              : isVaultchain
              ? 'VaultChain block height'
              : 'Blocks Committed'
          }
          icon={Server}
          isMono
        />
        <StatCard
          label="Last Sync"
          value={chainStatus?.last_sync_at ? new Date(chainStatus.last_sync_at).toLocaleString() : lastUpdate}
          subValue={
            isSimulated
              ? 'Local AegisNet simulator'
              : `Confirmations required: ${chainStatus?.required_confirmations ?? 2}`
          }
          icon={Clock}
        />
        <StatCard
          label={isSimulated ? 'Simulator' : 'Validated Peers'}
          value={isSimulated ? 'AegisNet' : peerCount}
          icon={Cpu}
          customElement={
            !isSimulated && peerCount > 0 ? (
              <div className="flex -space-x-1.5 mt-2">
                {[...Array(Math.min(3, peerCount))].map((_, i) => (
                  <div
                    key={i}
                    className="w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center shadow-sm"
                  >
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  </div>
                ))}
              </div>
            ) : undefined
          }
        />
        <StatCard
          label="On-Chain Txs"
          value={pendingCount}
          subValue={isSimulated ? 'Simulated hashes only' : 'Pending confirmation'}
          icon={Activity}
        />
      </div>
    </header>
  );
};

type StatCardProps = {
  label: string;
  value: React.ReactNode | string | number;
  subValue?: string;
  icon: React.ComponentType<{ size?: number }>;
  isMono?: boolean;
  customElement?: React.ReactNode;
};

function StatCard({ label, value, subValue, icon: Icon, isMono, customElement }: StatCardProps) {
  return (
    <Card className="border-none shadow-sm bg-white dark:bg-slate-900 ring-1 ring-slate-100 dark:ring-slate-800 overflow-hidden group hover:ring-emerald-500/30 transition-all">
      <CardContent className="p-4 relative">
        <div className="flex justify-between items-start relative z-10">
          <div className="space-y-1">
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest">{label}</p>
            <p
              className={cn(
                'text-xl font-semibold tracking-tight text-slate-900 dark:text-white',
                isMono && 'font-mono'
              )}
            >
              {value}
            </p>
            {subValue && (
              <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500">{subValue}</p>
            )}
            {customElement}
          </div>
          <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950 text-slate-400 dark:text-slate-600 group-hover:text-emerald-500 transition-colors">
            <Icon size={16} />
          </div>
        </div>
        <div className="absolute -right-2 -bottom-2 opacity-[0.03] dark:opacity-[0.05] group-hover:scale-110 transition-transform">
          <Icon size={64} />
        </div>
      </CardContent>
    </Card>
  );
}
