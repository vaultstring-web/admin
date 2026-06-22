import type { Customer } from '@/components/customers/types';
import type { User, UserDevice, UserTimelineEvent } from '@/lib/api';
import { mapAccount, mapKYC, mapUserToCustomer } from '@/lib/mappers/users';
import { deriveLoginStats, mapTimelineEvents } from '@/lib/mappers/timeline';

export function buildCustomerDetail(
  u: User,
  timelineItems: UserTimelineEvent[],
  devices: UserDevice[] = []
): Customer {
  const timelineEvents = mapTimelineEvents(timelineItems);
  const loginStats = deriveLoginStats(timelineEvents);
  const base = mapUserToCustomer(u);

  const auditLogs = timelineEvents
    .filter((e) => e.category === 'admin_action' || e.action.startsWith('LOGIN_'))
    .map((e) => ({
      id: e.id,
      action: e.action,
      adminId: e.actorEmail || e.actorName || 'SYSTEM',
      timestamp: e.timestamp,
      reason: e.description,
      details: e.ipAddress ? `IP: ${e.ipAddress}` : undefined,
    }));

  return {
    ...base,
    timelineEvents,
    auditLogs,
    ...loginStats,
    devices,
  };
}

export async function refreshCustomerTimeline(
  userId: string,
  getUserTimeline: (id: string) => Promise<{ data?: { items?: UserTimelineEvent[] } }>,
  getUserById: (id: string) => Promise<{ data?: User }>,
  getUserDevices: (id: string) => Promise<{ data?: { devices?: UserDevice[] } }>
): Promise<Customer | null> {
  const [timelineResponse, userResponse, devicesResponse] = await Promise.all([
    getUserTimeline(userId),
    getUserById(userId),
    getUserDevices(userId),
  ]);

  if (!userResponse.data) return null;

  return buildCustomerDetail(
    userResponse.data,
    timelineResponse.data?.items || [],
    devicesResponse.data?.devices || []
  );
}
