'use client';

import { useState, useEffect, useCallback } from 'react';
import { NotificationTable } from '@/components/notifications/NotificationTable';
import { NotificationStats } from '@/components/notifications/NotificationStats';
import { NotificationFilters, type NotificationFeedFilters } from '@/components/notifications/NotificationFilters';
import { archiveNotification, getNotifications, markAllNotificationsRead, markNotificationRead, type NotificationQuery } from '@/lib/api';
import { Notification, NotificationStatus } from '@/components/notifications/types';
import { Bell, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { MonitoringLayout } from '@/components/monitoring/MonitoringLayout';
import { DetailDrawer } from '@/components/monitoring/DetailDrawer';
import { RecordDetailPanel } from '@/components/monitoring/RecordDetailPanel';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import Link from 'next/link';

const POLL_MS = 30_000;

function toQuery(filters: NotificationFeedFilters): NotificationQuery {
  const q: NotificationQuery = {};
  if (filters.category !== 'all') q.category = filters.category;
  if (filters.type !== 'all') q.type = filters.type;
  if (filters.read === 'unread') q.unreadOnly = true;
  if (filters.read === 'read') q.readOnly = true;
  if (filters.q?.trim()) q.q = filters.q.trim();
  return q;
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Notification | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [filters, setFilters] = useState<NotificationFeedFilters>({
    category: 'all',
    type: 'all',
    read: 'all',
    q: '',
  });

  const fetchNotifications = useCallback(async () => {
    try {
      const response = await getNotifications(100, 0, toQuery(filters));
      if (response.data) {
        setNotifications(response.data.notifications as unknown as Notification[]);
      }
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
      toast.error('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    setLoading(true);
    void fetchNotifications();
    const id = setInterval(() => void fetchNotifications(), POLL_MS);
    return () => clearInterval(id);
  }, [fetchNotifications]);

  const handleMarkAsRead = (id: string) => {
    void (async () => {
      const res = await markNotificationRead(id);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      setNotifications(prev =>
        prev.map(notification =>
          notification.id === id
            ? { ...notification, status: NotificationStatus.READ, readAt: new Date().toISOString() }
            : notification
        )
      );
      if (selected?.id === id) {
        setSelected((prev) => (prev ? { ...prev, status: NotificationStatus.READ } : prev));
      }
    })();
  };

  const handleMarkAllAsRead = () => {
    void (async () => {
      const res = await markAllNotificationsRead();
      if (res.error) {
        toast.error(res.error);
        return;
      }
      await fetchNotifications();
    })();
  };

  const handleDelete = (id: string) => {
    void (async () => {
      const res = await archiveNotification(id);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      setNotifications(prev => prev.filter(notification => notification.id !== id));
      if (selected?.id === id) {
        setDrawerOpen(false);
        setSelected(null);
      }
    })();
  };

  const openDetail = (notification: Notification) => {
    setSelected(notification);
    setDrawerOpen(true);
  };

  if (loading && notifications.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <>
      <MonitoringLayout
        breadcrumbs={[
          { label: 'Admin', href: '/' },
          { label: 'Notifications' },
        ]}
        title="Notification center"
        subtitle="Operational alerts and signal filters."
        summary={
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <NotificationStats notifications={notifications} />
            <Button variant="outline" size="sm" className="shrink-0 self-start" onClick={handleMarkAllAsRead}>
              Mark all read
            </Button>
          </div>
        }
        filters={
          <NotificationFilters
            filters={filters}
            onChange={setFilters}
            onRefresh={() => {
              setLoading(true);
              void fetchNotifications();
            }}
          />
        }
      >
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Bell className="h-4 w-4" />
          Feed refreshes every 30s
        </div>
        <NotificationTable
          notifications={notifications}
          onSelect={openDetail}
          loading={loading}
        />
      </MonitoringLayout>

      <DetailDrawer
        open={drawerOpen}
        onOpenChange={(open) => {
          setDrawerOpen(open);
          if (!open) setSelected(null);
        }}
        title={selected?.title || 'Notification'}
        description={selected ? format(new Date(selected.timestamp), 'PPpp') : undefined}
      >
        {selected ? (
          <RecordDetailPanel
            badges={[
              { label: selected.type, variant: 'outline' },
              {
                label: selected.status,
                variant: selected.status === NotificationStatus.UNREAD ? 'destructive' : 'secondary',
              },
            ]}
            summary={selected.message}
            fields={[
              { label: 'Notification ID', value: selected.id, mono: true, fullWidth: true },
              { label: 'Category', value: selected.type },
              { label: 'Status', value: selected.status },
              {
                label: 'Received',
                value: format(new Date(selected.timestamp), 'PPpp'),
              },
              selected.readAt
                ? { label: 'Read at', value: format(new Date(selected.readAt), 'PPpp') }
                : { label: 'Read at', value: 'Unread' },
              selected.userId ? { label: 'User ID', value: selected.userId, mono: true } : { label: 'User ID', value: '—' },
            ]}
            sections={
              selected.metadata
                ? [
                    {
                      title: 'Metadata',
                      children: (
                        <pre className="max-h-48 overflow-auto rounded-lg border border-border bg-muted/30 p-3 text-xs font-mono">
                          {JSON.stringify(selected.metadata, null, 2)}
                        </pre>
                      ),
                    },
                  ]
                : undefined
            }
            actions={
              <>
                {selected.status === NotificationStatus.UNREAD && (
                  <Button size="sm" onClick={() => handleMarkAsRead(selected.id)}>
                    Mark read
                  </Button>
                )}
                <Button size="sm" variant="outline" onClick={() => handleDelete(selected.id)}>
                  Archive
                </Button>
                {selected.actionUrl && (
                  <Button size="sm" variant="secondary" asChild>
                    <Link href={selected.actionUrl}>{selected.actionText || 'Open linked record'}</Link>
                  </Button>
                )}
              </>
            }
          />
        ) : null}
      </DetailDrawer>
    </>
  );
}
