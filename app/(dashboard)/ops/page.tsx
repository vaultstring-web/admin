"use client";

import { useEffect, useState } from "react";
import { assertApiOk, getSystemStatus, getNotifications, markAllNotificationsRead, type Notification, type ServiceStatus } from "@/lib/api";
import { SecurityService } from "@/services/security";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function OpsPage() {
  const [services, setServices] = useState<ServiceStatus[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [paused, setPaused] = useState(false);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [statusRes, notificationsRes, riskStatusRes] = await Promise.all([
        getSystemStatus(),
        getNotifications(20, 0),
        SecurityService.getRiskStatus(),
      ]);
      setServices(Array.isArray(statusRes.data?.services) ? statusRes.data!.services : []);
      setNotifications(Array.isArray(notificationsRes.data?.notifications) ? notificationsRes.data!.notifications : []);
      setPaused(Boolean(riskStatusRes.data?.global_system_pause));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Operations Center</h1>
          <p className="text-sm text-muted-foreground">System status, pause controls, and admin notifications.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={load} disabled={loading}>Refresh</Button>
          <Button
            variant={paused ? "default" : "destructive"}
            onClick={async () => {
              const res = await SecurityService.updateRiskConfig({ global_system_pause: !paused });
              assertApiOk(res, "Failed to update processing state");
              await load();
            }}
          >
            {paused ? "Resume Processing" : "Pause Processing"}
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle>Service Health</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {services.map((s) => (
            <div key={s.id} className="flex items-center justify-between rounded border p-3">
              <div>
                <div className="font-medium">{s.name}</div>
                <div className="text-xs text-muted-foreground">{s.description}</div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={s.status === "healthy" ? "default" : "destructive"}>{s.status}</Badge>
                <span className="text-xs text-muted-foreground">{s.uptime.toFixed(2)}%</span>
              </div>
            </div>
          ))}
          {services.length === 0 && <p className="text-sm text-muted-foreground">No service status data available.</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Admin Notifications</CardTitle>
            <Button variant="outline" size="sm" onClick={async () => {
              const res = await markAllNotificationsRead();
              assertApiOk(res, "Failed to mark notifications as read");
              await load();
            }}>
              Mark all read
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          {notifications.map((n) => (
            <div key={n.id} className="rounded border p-3">
              <div className="flex items-center justify-between">
                <div className="font-medium">{n.title}</div>
                <Badge variant={n.status === "unread" ? "destructive" : "secondary"}>{n.status}</Badge>
              </div>
              <p className="text-sm text-muted-foreground mt-1">{n.message}</p>
            </div>
          ))}
          {notifications.length === 0 && <p className="text-sm text-muted-foreground">No notifications.</p>}
        </CardContent>
      </Card>
    </div>
  );
}

