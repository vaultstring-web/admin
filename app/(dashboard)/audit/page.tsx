"use client";

import { useEffect, useMemo, useState } from "react";
import { getAuditLogs, getAuditIntegrity } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { downloadCsv } from "@/lib/csv";

type AuditLogItem = {
  id: string;
  action: string;
  user_email?: string;
  entity_type?: string;
  entity_id?: string;
  ip_address?: string;
  status_code?: number;
  request_id?: string;
  created_at: string;
};

export default function AuditPage() {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [integrity, setIntegrity] = useState<{
    checked_events?: number;
    verified_events?: number;
    failed_events?: number;
    is_intact?: boolean;
  } | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [logsRes, integrityRes] = await Promise.all([
        getAuditLogs(200, 0),
        getAuditIntegrity(2000),
      ]);
      setLogs(Array.isArray(logsRes.data?.logs) ? logsRes.data!.logs as AuditLogItem[] : []);
      setIntegrity(integrityRes.data || null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchData();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter((l) =>
      String(l.action || "").toLowerCase().includes(q) ||
      String(l.user_email || "").toLowerCase().includes(q) ||
      String(l.ip_address || "").toLowerCase().includes(q) ||
      String(l.request_id || "").toLowerCase().includes(q)
    );
  }, [logs, query]);

  const exportCsv = () => {
    downloadCsv(
      filtered,
      [
        { key: "id", header: "ID" },
        { key: "created_at", header: "Created At" },
        { key: "action", header: "Action" },
        { key: "user_email", header: "User Email" },
        { key: "ip_address", header: "IP" },
        { key: "status_code", header: "Status Code" },
        { key: "request_id", header: "Request ID" },
        { key: "entity_type", header: "Entity Type" },
        { key: "entity_id", header: "Entity ID" },
      ],
      `audit-logs-${new Date().toISOString().slice(0, 10)}.csv`
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Audit Trail</h1>
          <p className="text-sm text-muted-foreground">Immutable operational and security action history.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchData} disabled={loading}>Refresh</Button>
          <Button onClick={exportCsv} disabled={filtered.length === 0}>Export CSV</Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Integrity</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 md:grid-cols-4 text-sm">
          <div>Checked: <span className="font-mono">{integrity?.checked_events ?? 0}</span></div>
          <div>Verified: <span className="font-mono">{integrity?.verified_events ?? 0}</span></div>
          <div>Failed: <span className="font-mono">{integrity?.failed_events ?? 0}</span></div>
          <div>Status: <span className={integrity?.is_intact ? "text-green-600 font-semibold" : "text-red-600 font-semibold"}>{integrity?.is_intact ? "Intact" : "Attention Needed"}</span></div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Logs</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input
            placeholder="Filter by action, user, IP, request id..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="overflow-auto rounded border">
            <table className="w-full text-sm">
              <thead className="bg-muted/30">
                <tr>
                  <th className="text-left p-2">Time</th>
                  <th className="text-left p-2">Action</th>
                  <th className="text-left p-2">User</th>
                  <th className="text-left p-2">IP</th>
                  <th className="text-left p-2">Status</th>
                  <th className="text-left p-2">Request ID</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((l) => (
                  <tr key={l.id} className="border-t">
                    <td className="p-2 whitespace-nowrap">{new Date(l.created_at).toLocaleString()}</td>
                    <td className="p-2">{l.action}</td>
                    <td className="p-2">{l.user_email || "—"}</td>
                    <td className="p-2">{l.ip_address || "—"}</td>
                    <td className="p-2">{l.status_code ?? "—"}</td>
                    <td className="p-2 font-mono text-xs">{l.request_id || "—"}</td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td className="p-6 text-center text-muted-foreground" colSpan={6}>
                      No audit logs found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

