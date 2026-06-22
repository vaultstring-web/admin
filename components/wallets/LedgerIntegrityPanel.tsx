'use client';

import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getWalletLedgerChain, verifyWalletLedger, type LedgerChainReport } from '@/lib/api';
import { ShieldCheck, ShieldAlert, RefreshCw } from 'lucide-react';

interface LedgerIntegrityPanelProps {
  walletId: string;
  compact?: boolean;
}

export function LedgerIntegrityPanel({ walletId, compact = false }: LedgerIntegrityPanelProps) {
  const [report, setReport] = useState<LedgerChainReport | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const [chainRes, verifyRes] = await Promise.all([
      getWalletLedgerChain(walletId, 5),
      verifyWalletLedger(walletId),
    ]);
    const chain = chainRes.data;
    if (chain) {
      setReport({
        ...chain,
        valid: verifyRes.data?.valid ?? chain.valid,
      });
    }
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, [walletId]);

  const handleVerify = async () => {
    setVerifying(true);
    try {
      await verifyWalletLedger(walletId);
      await load();
    } finally {
      setVerifying(false);
    }
  };

  const valid = report?.valid;
  const broken = report?.entries?.filter((e) => !e.link_ok || !e.hash_ok).length ?? 0;

  if (compact) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-xs">
        <div className="flex items-center gap-2">
          {valid ? (
            <ShieldCheck className="h-3.5 w-3.5 text-green-600" />
          ) : (
            <ShieldAlert className="h-3.5 w-3.5 text-red-600" />
          )}
          <span>Ledger {valid ? 'valid' : valid === false ? 'invalid' : '—'}</span>
          {report?.count != null && <span className="text-muted-foreground">· {report.count} entries</span>}
        </div>
        <Button variant="ghost" size="sm" className="h-7 text-[10px]" onClick={handleVerify} disabled={verifying}>
          Verify
        </Button>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm">Ledger integrity</CardTitle>
        <Button variant="outline" size="sm" onClick={handleVerify} disabled={verifying || loading}>
          <RefreshCw className={cnIcon(verifying)} />
          Verify chain
        </Button>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {loading ? (
          <p className="text-muted-foreground">Checking ledger chain…</p>
        ) : (
          <>
            <div className="flex flex-wrap gap-3">
              <div>
                <p className="text-xs text-muted-foreground">Status</p>
                <Badge variant={valid ? 'default' : 'destructive'}>
                  {valid ? 'Valid' : 'Invalid / attention'}
                </Badge>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Entries checked</p>
                <p className="font-mono font-semibold">{report?.count ?? 0}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Broken links</p>
                <p className="font-mono font-semibold">{broken}</p>
              </div>
            </div>
            {report?.entries && report.entries.length > 0 && (
              <p className="text-xs text-muted-foreground">
                Latest entry hash:{' '}
                <span className="font-mono">{report.entries[report.entries.length - 1]?.hash?.slice(0, 16)}…</span>
              </p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

function cnIcon(spin: boolean) {
  return `h-3.5 w-3.5 mr-1 ${spin ? 'animate-spin' : ''}`;
}
