"use client";

import { UserActivityTable } from "@/components/audit/UserActivityTable";
import { MonitoringLayout } from "@/components/monitoring/MonitoringLayout";
import { Button } from "@/components/ui/button";
import { getAuditIntegrity, auditExportUrl } from "@/lib/api";
import { getAccessToken } from "@/lib/auth";
import { Card, CardContent } from "@/components/ui/card";
import { useEffect, useState } from "react";

const STORAGE_KEY = "global-activity-monitor";

export default function ActivityMonitorPage() {
  const [integrity, setIntegrity] = useState<{
    checked_events?: number;
    verified_events?: number;
    failed_events?: number;
    is_intact?: boolean;
  } | null>(null);

  const loadIntegrity = async () => {
    const res = await getAuditIntegrity(2000);
    setIntegrity(res.data || null);
  };

  useEffect(() => {
    void loadIntegrity();
  }, []);

  const exportTamperEvident = async () => {
    const end = new Date().toISOString();
    const start = new Date(Date.now() - 30 * 86400000).toISOString();
    const url = auditExportUrl(start, end);
    const token = getAccessToken();
    const res = await fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: "include",
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `activity-regulatory-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  return (
    <MonitoringLayout
      breadcrumbs={[
        { label: "Admin", href: "/" },
        { label: "Activity monitor" },
      ]}
      title="Global activity monitor"
      subtitle="Every row is a user story — who did what, when, with full identity context."
      summary={
        <Card className="shadow-none">
          <CardContent className="grid gap-2 p-3 sm:grid-cols-4">
            <div className="rounded-md border px-3 py-2 text-sm">
              <div className="text-xs text-muted-foreground">Checked</div>
              <div className="font-mono text-lg">{integrity?.checked_events ?? 0}</div>
            </div>
            <div className="rounded-md border px-3 py-2 text-sm">
              <div className="text-xs text-muted-foreground">Verified</div>
              <div className="font-mono text-lg">{integrity?.verified_events ?? 0}</div>
            </div>
            <div className="rounded-md border px-3 py-2 text-sm">
              <div className="text-xs text-muted-foreground">Failed</div>
              <div className="font-mono text-lg">{integrity?.failed_events ?? 0}</div>
            </div>
            <div className="rounded-md border px-3 py-2 text-sm">
              <div className="text-xs text-muted-foreground">Chain status</div>
              <div className={integrity?.is_intact ? 'font-semibold text-green-600' : 'font-semibold text-red-600'}>
                {integrity?.is_intact ? 'Intact' : 'Attention needed'}
              </div>
            </div>
          </CardContent>
        </Card>
      }
      headerActions={
        <>
          <Button variant="outline" size="sm" onClick={() => void loadIntegrity()}>
            Verify integrity
          </Button>
          <Button variant="secondary" size="sm" onClick={exportTamperEvident}>
            Regulatory export
          </Button>
        </>
      }
    >
      <UserActivityTable storageKey={STORAGE_KEY} title="All user activity" />
    </MonitoringLayout>
  );
}
