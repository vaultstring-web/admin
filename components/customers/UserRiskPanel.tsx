'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { getUserRiskProfile, revokeUserSessions, type UserRiskProfile } from '@/lib/api';
import { ROUTES } from '@/lib/constants';
import { toast } from 'sonner';

export function UserRiskPanel({ userId }: { userId: string }) {
  const [profile, setProfile] = useState<UserRiskProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getUserRiskProfile(userId).then((res) => {
      setProfile(res.data || null);
      setLoading(false);
    });
  }, [userId]);

  async function forceLogout() {
    const res = await revokeUserSessions(userId);
    if (res.error) toast.error(res.error);
    else toast.success('All sessions revoked');
  }

  if (loading) return <p className="text-sm text-muted-foreground">Loading risk profile…</p>;
  if (!profile) return <p className="text-sm text-muted-foreground">Risk profile unavailable.</p>;

  const tone =
    profile.risk_level === 'critical' || profile.risk_level === 'high'
      ? 'text-red-600'
      : profile.risk_level === 'medium'
      ? 'text-amber-600'
      : 'text-green-600';

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider mb-1">Composite risk score</h3>
          <p className={`text-3xl font-semibold tabular-nums ${tone}`}>
            {profile.composite_score}
            <span className="text-sm opacity-40">/100</span>
          </p>
          <p className="text-sm capitalize">{profile.risk_level} risk · KYC {profile.kyc_status}</p>
        </div>
        <Button variant="outline" size="sm" onClick={forceLogout}>
          Force logout all sessions
        </Button>
      </div>
      <div>
        <h3 className="text-sm font-bold uppercase tracking-wider mb-2">Risk signals</h3>
        <ul className="text-sm space-y-2">
          {profile.signals.map((s) => (
            <li key={s.code} className="flex justify-between border-b border-border/50 pb-1">
              <span>{s.label}</span>
              <span className="text-muted-foreground">{s.description}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="text-sm text-muted-foreground grid grid-cols-2 gap-2">
        <span>Failed logins: {profile.failed_login_attempts}</span>
        <span>Flagged txs: {profile.flagged_transactions}</span>
        <span>AML alerts: {profile.open_risk_alerts}</span>
        <span>24h velocity: {profile.velocity_hits_24h}</span>
      </div>
      <Link href={ROUTES.SECURITY} className="text-sm text-brand-green hover:underline inline-block">
        View security events →
      </Link>
    </div>
  );
}
