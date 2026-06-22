"use client";

import { useEffect, useMemo, useState } from "react";
import { assertApiOk, getSystemStatus, getNotifications, markAllNotificationsRead, type Notification as ApiNotification, type ServiceStatus } from "@/lib/api";
import { SecurityService } from "@/services/security";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MonitoringLayout } from "@/components/monitoring/MonitoringLayout";
import { DetailDrawer } from "@/components/monitoring/DetailDrawer";
import { RecordDetailPanel } from "@/components/monitoring/RecordDetailPanel";
import { DataTableToolbar } from "@/components/enterprise/DataTableToolbar";
import { EnterpriseListShell } from "@/components/enterprise/EnterpriseListShell";
import { NotificationTable } from "@/components/notifications/NotificationTable";
import type { Notification } from "@/components/notifications/types";
import { NotificationStatus, NotificationType } from "@/components/notifications/types";
import { format } from "date-fns";

function mapNotification(n: ApiNotification): Notification {
  const typeValues = Object.values(NotificationType) as string[];
  const statusValues = Object.values(NotificationStatus) as string[];
  return {
    id: n.id,
    title: n.title,
    message: n.message,
    type: typeValues.includes(n.type) ? (n.type as NotificationType) : NotificationType.SYSTEM,
    status: statusValues.includes(n.status) ? (n.status as NotificationStatus) : NotificationStatus.UNREAD,
    timestamp: n.timestamp,
    actionUrl: n.actionUrl,
    actionText: n.actionText,
    metadata: n.metadata,
    userId: n.userId,
    readAt: n.readAt,
  };
}

export default function OpsPage() {
  const [services, setServices] = useState<ServiceStatus[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [selectedNotification, setSelectedNotification] = useState<Notification | null>(null);
  const [notificationDrawerOpen, setNotificationDrawerOpen] = useState(false);
  const [paused, setPaused] = useState(false);
  const [loading, setLoading] = useState(false);

  const serviceSummary = useMemo(() => {
    const operational = services.filter((service) => service.status === "operational").length;
    const degraded = services.filter((service) => service.status !== "operational").length;
    const avgUptime =
      services.length === 0
        ? "0.00%"
        : `${(services.reduce((sum, service) => sum + service.uptime, 0) / services.length).toFixed(2)}%`;
    const unreadNotifications = notifications.filter((n) => n.status === NotificationStatus.UNREAD).length;
    return { operational, degraded, avgUptime, unreadNotifications };
  }, [services, notifications]);

  const load = async () => {
    setLoading(true);
    try {
      const [statusRes, notificationsRes, riskStatusRes] = await Promise.all([
        getSystemStatus(),
        getNotifications(50, 0),
        SecurityService.getRiskStatus(),
      ]);

      setServices(Array.isArray(statusRes.data?.services) ? statusRes.data!.services : []);
      const raw = Array.isArray(notificationsRes.data?.notifications) ? notificationsRes.data!.notifications : [];
      setNotifications(raw.map(mapNotification));
      setPaused(Boolean(riskStatusRes.data?.global_system_pause));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <>
      <MonitoringLayout
        breadcrumbs={[
          { label: "Admin", href: "/" },
          { label: "Operations" },
        ]}
        title="Operations center"
        subtitle="Service health and recent notifications."
        headerActions={
          <>
            <Button variant="outline" size="sm" onClick={load} disabled={loading}>
              Refresh
            </Button>
            <Button
              size="sm"
              variant={paused ? "default" : "destructive"}
              onClick={async () => {
                const res = await SecurityService.updateRiskConfig({ global_system_pause: !paused });
                assertApiOk(res, "Failed to update processing state");
                await load();
              }}
            >
              {paused ? "Resume processing" : "Pause processing"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                const res = await markAllNotificationsRead();
                assertApiOk(res, "Failed to mark notifications as read");
                await load();
              }}
              disabled={notifications.length === 0}
            >
              Mark all read
            </Button>
          </>
        }
      >
        <EnterpriseListShell
          overview={[
            { label: "Operational services", value: serviceSummary.operational },
            { label: "Degraded services", value: serviceSummary.degraded },
            { label: "Average uptime", value: serviceSummary.avgUptime },
            { label: "Unread notifications", value: serviceSummary.unreadNotifications },
          ]}
          toolbar={
            <DataTableToolbar
              actions={
                <Badge variant="outline" className="font-mono text-[11px]">
                  Services: {services.length}
                </Badge>
              }
              resultSummary={`Showing ${notifications.length} recent notifications`}
            />
          }
          table={
            <NotificationTable
              notifications={notifications}
              loading={loading}
              onSelect={(n) => {
                setSelectedNotification(n);
                setNotificationDrawerOpen(true);
              }}
            />
          }
        />
      </MonitoringLayout>

      <DetailDrawer
        open={notificationDrawerOpen}
        onOpenChange={(open) => {
          setNotificationDrawerOpen(open);
          if (!open) setSelectedNotification(null);
        }}
        title={selectedNotification?.title || "Notification"}
        description={
          selectedNotification?.timestamp
            ? format(new Date(selectedNotification.timestamp), "PPpp")
            : undefined
        }
      >
        {selectedNotification ? (
          <RecordDetailPanel
            badges={[
              { label: selectedNotification.type || "alert", variant: "outline" },
              {
                label: selectedNotification.status,
                variant:
                  selectedNotification.status === NotificationStatus.UNREAD ? "destructive" : "secondary",
              },
            ]}
            summary={selectedNotification.message}
            fields={[
              { label: "Notification ID", value: selectedNotification.id, mono: true, fullWidth: true },
              { label: "Type", value: selectedNotification.type },
              { label: "Status", value: selectedNotification.status },
              {
                label: "Timestamp",
                value: selectedNotification.timestamp
                  ? format(new Date(selectedNotification.timestamp), "PPpp")
                  : "—",
              },
              selectedNotification.userId
                ? { label: "User ID", value: selectedNotification.userId, mono: true }
                : { label: "User ID", value: "—" },
              selectedNotification.actionUrl
                ? { label: "Linked action", value: selectedNotification.actionText || selectedNotification.actionUrl, fullWidth: true }
                : { label: "Linked action", value: "None" },
            ]}
            sections={
              selectedNotification.metadata
                ? [
                    {
                      title: "Metadata",
                      children: (
                        <pre className="max-h-48 overflow-auto rounded-lg border border-border bg-muted/30 p-3 text-xs font-mono">
                          {JSON.stringify(selectedNotification.metadata, null, 2)}
                        </pre>
                      ),
                    },
                  ]
                : undefined
            }
            actions={
              <Button variant="outline" size="sm" onClick={load} disabled={loading}>
                Refresh feed
              </Button>
            }
          />
        ) : null}
      </DetailDrawer>
    </>
  );
}
