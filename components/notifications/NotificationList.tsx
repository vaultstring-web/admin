'use client';

import { useState } from 'react';
import { Notification, NotificationType, NotificationStatus } from './types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  CheckCircle2, 
  AlertTriangle, 
  Info, 
  Shield, 
  Bell, 
  XCircle, 
  Check, 
  Inbox
} from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { useTranslations } from 'next-intl';
import { EmptyState } from '@/components/enterprise/EmptyState';

interface NotificationListProps {
  notifications: Notification[];
  onSelect?: (notification: Notification) => void;
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
  onDelete: (id: string) => void;
}

export const NotificationList: React.FC<NotificationListProps> = ({
  notifications,
  onSelect,
  onMarkAsRead,
  onMarkAllAsRead,
  onDelete
}) => {
  const tEmpty = useTranslations('Empty');
  const [filter, setFilter] = useState<NotificationStatus | 'ALL'>('ALL');
  
  const filteredNotifications = notifications.filter(notification => 
    filter === 'ALL' || notification.status === filter
  );

  const unreadCount = notifications.filter(n => n.status === NotificationStatus.UNREAD).length;

  const getStatusConfig = (type: NotificationType) => {
    switch (type) {
      case NotificationType.SUCCESS:
        return { icon: CheckCircle2, color: 'text-emerald-500', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' };
      case NotificationType.ERROR:
        return { icon: XCircle, color: 'text-rose-500', bg: 'bg-rose-500/10', border: 'border-rose-500/20' };
      case NotificationType.WARNING:
        return { icon: AlertTriangle, color: 'text-amber-500', bg: 'bg-amber-500/10', border: 'border-amber-500/20' };
      case NotificationType.SECURITY:
        return { icon: Shield, color: 'text-indigo-500', bg: 'bg-indigo-500/10', border: 'border-indigo-500/20' };
      case NotificationType.SYSTEM:
        return { icon: Info, color: 'text-slate-500', bg: 'bg-slate-500/10', border: 'border-slate-500/20' };
      default:
        return { icon: Bell, color: 'text-blue-500', bg: 'bg-blue-500/10', border: 'border-blue-500/20' };
    }
  };

  return (
    <Card className="overflow-hidden border border-border bg-card shadow-sm">
      <CardHeader className="flex flex-col items-start justify-between space-y-4 border-b border-border pb-4 sm:flex-row sm:items-center sm:space-y-0">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-muted-foreground" />
            <CardTitle className="text-base font-semibold tracking-tight">Notification feed</CardTitle>
          </div>
          <CardDescription className="text-xs text-muted-foreground">
            {unreadCount > 0 ? `${unreadCount} unread items require review` : tEmpty('noUnreadAlerts')}
          </CardDescription>
        </div>
        <div className="flex gap-2">
          {unreadCount > 0 && (
            <Button 
              variant="outline" 
              size="sm" 
              onClick={onMarkAllAsRead}
              className="h-8"
            >
              <Check className="mr-2 h-3 w-3" />
              Mark all read
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="pt-5">
        <div className="mb-6 flex w-fit rounded-md border border-border bg-muted/30 p-1">
          {(['ALL', NotificationStatus.UNREAD, NotificationStatus.READ] as const).map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={cn(
                "rounded-sm px-4 py-1.5 text-[11px] font-medium uppercase tracking-wide transition-colors",
                filter === s 
                  ? "bg-background text-foreground shadow-sm" 
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {s.replace('_', ' ')}
            </button>
          ))}
        </div>

        <div className="space-y-4">
          {filteredNotifications.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title={tEmpty('noNotifications')}
              description="New alerts and system messages will appear here."
              className="py-16"
            />
          ) : (
            filteredNotifications.map((n) => {
              const config = getStatusConfig(n.type);
              const isUnread = n.status === NotificationStatus.UNREAD;
              
              return (
                <div
                  key={n.id}
                  role={onSelect ? 'button' : undefined}
                  tabIndex={onSelect ? 0 : undefined}
                  onClick={() => onSelect?.(n)}
                  onKeyDown={(e) => {
                    if (onSelect && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      onSelect(n);
                    }
                  }}
                  className={cn(
                    "group relative rounded-lg border p-4 transition-colors",
                    onSelect && "cursor-pointer hover:border-primary/30",
                    isUnread 
                      ? "border-emerald-500/20 bg-emerald-500/5"
                      : "border-border bg-background"
                  )}
                >
                  {isUnread && (
                    <div className="absolute left-0 top-1/2 h-10 w-1 -translate-y-1/2 rounded-r-full bg-emerald-600" />
                  )}
                  
                  <div className="flex items-start gap-4">
                    <div className={cn("shrink-0 rounded-md p-2.5", config.bg)}>
                      <config.icon className={cn("h-4 w-4", config.color)} />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <h4 className="text-sm font-semibold tracking-tight text-foreground">
                          {n.title}
                        </h4>
                        <Badge variant="outline" className={cn("h-4 border-transparent px-1.5 text-[10px] font-medium uppercase tracking-wide", config.bg, config.color)}>
                          {n.type}
                        </Badge>
                        {isUnread && (
                          <Badge variant="secondary" className="h-4 bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">Unread</Badge>
                        )}
                      </div>
                      
                      <p className="mb-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                        {n.message}
                      </p>
                      
                      <div className="flex items-center justify-between border-t border-border pt-2">
                        <span className="flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
                          <CheckCircle2 size={10} className="text-emerald-600 dark:text-emerald-400" />
                          {format(new Date(n.timestamp), 'dd MMM HH:mm:ss')}
                        </span>
                        
                        <div className="flex gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                          {isUnread && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 text-[11px]"
                              onClick={(e) => {
                                e.stopPropagation();
                                onMarkAsRead(n.id);
                              }}
                            >
                              Mark read
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                              className="h-7 text-[11px] text-muted-foreground hover:text-destructive hover:bg-destructive/5"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDelete(n.id);
                            }}
                          >
                              Archive
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </CardContent>
    </Card>
  );
};
