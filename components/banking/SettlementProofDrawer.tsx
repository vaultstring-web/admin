'use client';

import { useEffect, useMemo, useState } from 'react';
import { DetailDrawer } from '@/components/monitoring/DetailDrawer';
import { Badge } from '@/components/ui/badge';

type ProofEvent = {
  time: string;
  action: string;
  actor: string;
  detail?: string;
  hash: string;
};

type ProofData = {
  settlementId: string;
  batchReference?: string;
  batchCommitment?: string;
  finalityCheckpoint?: string;
  securityLogLastHash?: string;
  events: ProofEvent[];
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  loading?: boolean;
  error?: string | null;
  data?: ProofData | null;
};

function ShortHash({ value }: { value?: string }) {
  if (!value) return <span className="text-slate-400">-</span>;
  return <span className="font-mono text-xs break-all">{value}</span>;
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function SettlementProofDrawer({ open, onOpenChange, loading = false, error, data }: Props) {
  const [integrityStatus, setIntegrityStatus] = useState<'idle' | 'pass' | 'fail'>('idle');
  const [integrityDetail, setIntegrityDetail] = useState<string>('');

  const normalizedEvents = useMemo(() => data?.events ?? [], [data?.events]);

  useEffect(() => {
    let cancelled = false;
    const runVerification = async () => {
      if (!data) {
        setIntegrityStatus('idle');
        setIntegrityDetail('');
        return;
      }
      try {
        let prevHash = '';
        for (let i = 0; i < normalizedEvents.length; i++) {
          const ev = normalizedEvents[i];
          const raw = `${data.settlementId}|${ev.time}|${ev.action}|${ev.actor}|${ev.detail || ''}|${prevHash}`;
          const expected = await sha256Hex(raw);
          if (expected !== ev.hash) {
            if (!cancelled) {
              setIntegrityStatus('fail');
              setIntegrityDetail(`Hash mismatch at event #${i + 1} (${ev.action || 'unknown'})`);
            }
            return;
          }
          prevHash = ev.hash;
        }
        if (data.securityLogLastHash && normalizedEvents.length > 0) {
          const last = normalizedEvents[normalizedEvents.length - 1]?.hash || '';
          if (last !== data.securityLogLastHash) {
            if (!cancelled) {
              setIntegrityStatus('fail');
              setIntegrityDetail('Last hash anchor mismatch');
            }
            return;
          }
        }
        if (!cancelled) {
          setIntegrityStatus('pass');
          setIntegrityDetail('Security log hash chain verified');
        }
      } catch {
        if (!cancelled) {
          setIntegrityStatus('fail');
          setIntegrityDetail('Unable to verify hash chain');
        }
      }
    };
    void runVerification();
    return () => {
      cancelled = true;
    };
  }, [data, normalizedEvents]);

  return (
    <DetailDrawer
      open={open}
      onOpenChange={onOpenChange}
      title="Settlement Proof Trail"
      description="Cryptographic settlement evidence and security event hash chain."
      widthClassName="w-full sm:w-[820px]"
    >
      {loading ? (
        <div className="p-4 text-sm text-slate-500">Loading proof trail...</div>
      ) : error ? (
        <div className="p-4 text-sm text-rose-600">{error}</div>
      ) : !data ? (
        <div className="p-4 text-sm text-slate-500">No proof data available.</div>
      ) : (
        <div className="space-y-5 py-3">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-lg border p-3">
              <p className="text-[11px] uppercase font-bold text-slate-500">Settlement ID</p>
              <p className="font-mono text-xs break-all mt-1">{data.settlementId}</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="text-[11px] uppercase font-bold text-slate-500">Batch Reference</p>
              <p className="font-mono text-xs break-all mt-1">{data.batchReference || '-'}</p>
            </div>
          </div>

          <div className="rounded-lg border p-3 flex items-center justify-between gap-3">
            <p className="text-[11px] uppercase font-bold text-slate-500">Integrity Check</p>
            <div className="flex items-center gap-2">
              <Badge
                variant="outline"
                className={
                  integrityStatus === 'pass'
                    ? 'text-emerald-600 border-emerald-200'
                    : integrityStatus === 'fail'
                    ? 'text-rose-600 border-rose-200'
                    : 'text-slate-600 border-slate-200'
                }
              >
                {integrityStatus === 'pass' ? 'PASS' : integrityStatus === 'fail' ? 'FAIL' : 'PENDING'}
              </Badge>
              <span className="text-xs text-slate-500">{integrityDetail || 'Waiting for proof data'}</span>
            </div>
          </div>

          <div className="rounded-lg border p-3">
            <p className="text-[11px] uppercase font-bold text-slate-500 mb-1">Batch Commitment</p>
            <ShortHash value={data.batchCommitment} />
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-[11px] uppercase font-bold text-slate-500 mb-1">Finality Checkpoint</p>
            <ShortHash value={data.finalityCheckpoint} />
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-[11px] uppercase font-bold text-slate-500 mb-1">Security Log Last Hash</p>
            <ShortHash value={data.securityLogLastHash} />
          </div>

          <div>
            <p className="text-[11px] uppercase font-bold text-slate-500 mb-2">Security Events</p>
            <div className="space-y-2">
              {data.events.length === 0 ? (
                <div className="text-sm text-slate-500">No security events found.</div>
              ) : (
                data.events.map((ev, index) => (
                  <div key={`${ev.hash}-${index}`} className="rounded-lg border p-3">
                    <div className="flex items-center justify-between mb-2">
                      <Badge variant="outline" className="text-[10px]">{ev.action}</Badge>
                      <span className="text-[11px] text-slate-500">{ev.time || '-'}</span>
                    </div>
                    <p className="text-xs mb-1"><span className="font-semibold">Actor:</span> {ev.actor || 'system'}</p>
                    {ev.detail ? <p className="text-xs mb-2"><span className="font-semibold">Detail:</span> {ev.detail}</p> : null}
                    <p className="font-mono text-xs break-all text-slate-600">{ev.hash}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </DetailDrawer>
  );
}
