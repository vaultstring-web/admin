// app/page.tsx
'use client';

import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CustomerDetail } from '@/components/customers/CustomerDetail';
import { CustomerList } from '@/components/customers/CustomerList';
import { KYCStatus, AccountStatus, type Customer } from '@/components/customers/types';
import { useSession } from '@/hooks/useSession';
import {
  assertApiOk,
  getUsers,
  getUserById,
  getUserOverview,
  updateUserStatus,
  updateKYCStatus,
  getUserTimeline,
  deleteUser,
  updateUserRole,
  updateUserProfile,
  createUser,
  getUserDevices,
  type User,
  type UserDevice,
} from '@/lib/api';
import { linkOrCreateCaseAndAppendNote } from '@/lib/caseLinking';
import { toast } from "sonner";
import { MonitoringLayout } from '@/components/monitoring/MonitoringLayout';
import { DetailDrawer } from '@/components/monitoring/DetailDrawer';
import { DebouncedSearchInput } from '@/components/enterprise/DebouncedSearchInput';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { downloadCsv } from '@/lib/csv';
import { Button as CustomButton } from '@/components/customers/Button';
import { mapUserToCustomer } from '@/lib/mappers/users';
import { buildCustomerDetail, refreshCustomerTimeline } from '@/lib/mappers/customerDetail';

function messageFromPayload(data: unknown, fallback: string): string {
  if (data && typeof data === 'object') {
    const o = data as Record<string, unknown>;
    if (typeof o.message === 'string' && o.message.trim()) return o.message;
    if (typeof o.status === 'string' && o.status.trim()) return o.status;
  }
  return fallback;
}

type DeleteUserResult = {
  status?: string;
  deleted?: boolean;
  message?: string;
};

export default function UsersPage() {
  const searchParams = useSearchParams();
  const { isAuthenticated, isLoading: sessionLoading } = useSession();
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Pagination state
  const [page, setPage] = useState(1);
  const [limit] = useState(50);
  const [total, setTotal] = useState(0);

  const [filterUserType, setFilterUserType] = useState<string>('');
  const [filterKycStatus, setFilterKycStatus] = useState<string>('');
  const [filterSearch, setFilterSearch] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('created_at');
  const [sortDir, setSortDir] = useState<string>('DESC');

  const apiFilters = useMemo(() => {
    return {
      userType: filterUserType || undefined,
      kycStatus: filterKycStatus || undefined,
      q: filterSearch || undefined,
      sortBy,
      sortDir,
    };
  }, [filterUserType, filterKycStatus, filterSearch, sortBy, sortDir]);

  // Selected customer state
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [overview, setOverview] = useState<{
    user?: User;
    walletsTotal?: number;
    transactionsTotal?: number;
    auditTotal?: number;
    securityTotal?: number;
    risk?: Record<string, unknown>;
  } | null>(null);

  useEffect(() => {
    if (sessionLoading || !isAuthenticated) {
      setLoading(false);
      return;
    }

    const fetchUsers = async () => {
      setLoading(true);
      setError(null);
      
      try {
        const offset = (page - 1) * limit;
        const response = await getUsers(limit, offset, apiFilters);
        const data = assertApiOk(response, 'Failed to fetch users');
        if (data.total !== undefined) {
           setTotal(data.total);
        }

        if (Array.isArray(data.users)) {
          const mapped: Customer[] = data.users.map(mapUserToCustomer);
          setCustomers(mapped);
        } else {
          setCustomers([]);
        }
      } catch (err: unknown) {
        console.error('Failed to fetch users:', err);
        const message =
          err instanceof Error ? err.message : 'Failed to load users';
        setError(message);
        setCustomers([]);
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, [sessionLoading, isAuthenticated, page, limit, apiFilters]);

  useEffect(() => {
    const userId = searchParams.get('userId')?.trim();
    if (userId) {
      setSelectedCustomerId(userId);
    }
  }, [searchParams]);

  // Handle selection
  useEffect(() => {
    if (!selectedCustomerId) {
      setSelectedCustomer(null);
      setOverview(null);
      setDrawerOpen(false);
      return;
    }

    setDrawerOpen(true);

    const fetchAllData = async () => {
      setLoadingDetail(true);
      try {
        // Fetch overview and detail in parallel
        const [overviewRes, detailRes] = await Promise.all([
          getUserOverview(selectedCustomerId),
          getUserById(selectedCustomerId)
        ]);

        if (overviewRes.data) {
          setOverview({
            user: overviewRes.data.user,
            walletsTotal: overviewRes.data.wallets?.total,
            transactionsTotal: overviewRes.data.transactions?.total,
            auditTotal: overviewRes.data.audit_logs?.total,
            securityTotal: overviewRes.data.security_events?.total,
            risk: overviewRes.data.risk,
          });
        }

        if (detailRes.data) {
          const u = detailRes.data;
          const timelineResponse = await getUserTimeline(selectedCustomerId);
          const devicesResponse = await getUserDevices(selectedCustomerId);
          const customerDetail = buildCustomerDetail(
            u,
            timelineResponse.data?.items || [],
            devicesResponse.data?.devices || []
          );
          setSelectedCustomer(customerDetail);
        } else {
          // Fallback to list data if API fails
          const cached = customers.find(c => c.id === selectedCustomerId);
          if (cached) setSelectedCustomer(cached);
        }
      } catch (err) {
        console.error('Failed to fetch customer data:', err);
        const cached = customers.find(c => c.id === selectedCustomerId);
        if (cached) setSelectedCustomer(cached);
      } finally {
        setLoadingDetail(false);
      }
    };

    void fetchAllData();
  }, [selectedCustomerId, customers]);

  // Handle status updates - actually calls backend
  const handleUpdateStatus = async (id: string, newStatus: KYCStatus | AccountStatus, reason?: string) => {
    try {
      const isKYC = Object.values(KYCStatus).includes(newStatus as KYCStatus);
      const isAccount = Object.values(AccountStatus).includes(newStatus as AccountStatus);
      
      let response;
      if (isKYC) {
        const kycStatus = newStatus === KYCStatus.APPROVED ? 'approved' : 
                         newStatus === KYCStatus.REJECTED ? 'rejected' : 'pending';
        response = await updateKYCStatus(id, kycStatus, reason);
      } else if (isAccount) {
        const isActive = newStatus === AccountStatus.ACTIVE;
        response = await updateUserStatus(id, isActive, reason);
      }

      if (response?.error) {
        throw new Error(response.error);
      }
      const responseData = assertApiOk(response!, 'Failed to update user status');
      toast.success(messageFromPayload(responseData, 'User status updated successfully'));

      const statusLabel = String(newStatus);
      await linkOrCreateCaseAndAppendNote({
        entityType: 'user',
        entityId: id,
        title: `User status update: ${id}`,
        note: `Admin updated user status to "${statusLabel}".${reason ? `\n\nReason: ${reason}` : ''}`,
        priority: 'high',
      });

      // Refresh user data from backend
      const refreshed = await refreshCustomerTimeline(
        id,
        getUserTimeline,
        getUserById,
        getUserDevices
      );
      if (refreshed) {
        setCustomers(prev => prev.map(c => c.id === id ? refreshed : c));
        if (selectedCustomerId === id) {
          setSelectedCustomer(refreshed);
        }
      }
    } catch (err: unknown) {
      console.error('Failed to update status:', err);
      const message =
        err instanceof Error ? err.message : 'Unknown error';
      toast.error(`Failed to update status: ${message}`);
    }
  };

  // Handle profile edits
  const handleUpdateProfile = async (id: string, updates: Partial<{ first_name: string; last_name: string; email: string; phone: string; country_code: string; password: string }>) => {
    try {
      const response = await updateUserProfile(id, updates);
      const responseData = assertApiOk(response, 'Failed to update profile');
      toast.success(messageFromPayload(responseData, 'Profile updated successfully'));
      const refreshed = await refreshCustomerTimeline(
        id,
        getUserTimeline,
        getUserById,
        getUserDevices
      );
      if (refreshed) {
        setCustomers(prev => prev.map(c => (c.id === id ? refreshed : c)));
        if (selectedCustomerId === id) {
          setSelectedCustomer(refreshed);
        }
      }
    } catch (err: unknown) {
      console.error('Failed to update profile:', err);
      const message =
        err instanceof Error ? err.message : 'Unknown error';
      toast.error(`Failed to update profile: ${message}`);
    }
  };

  // Handle role updates
  const handleUpdateRole = async (id: string, role: string, reason?: string) => {
    try {
      const response = await updateUserRole(id, role, reason);
      const responseData = assertApiOk(response, 'Failed to update role');
      toast.success(messageFromPayload(responseData, 'User role updated successfully'));
      const refreshed = await refreshCustomerTimeline(
        id,
        getUserTimeline,
        getUserById,
        getUserDevices
      );
      if (refreshed) {
        setCustomers(prev => prev.map(c => (c.id === id ? refreshed : c)));
        if (selectedCustomerId === id) {
          setSelectedCustomer(refreshed);
        }
      }
    } catch (err: unknown) {
      console.error('Failed to update role:', err);
      const message =
        err instanceof Error ? err.message : 'Unknown error';
      toast.error(`Failed to update role: ${message}`);
    }
  };

  // Handle user deletion
  const handleDeleteUser = async (id: string, reason?: string) => {
    try {
      const response = await deleteUser(id, reason);
      if (response.error) throw new Error(response.error);
      if (response.data && typeof response.data === 'object') {
        const data = response.data as DeleteUserResult;
        const status = String(data.status || '').toLowerCase();
        const deleted = data.deleted === true;
        // Backend uses descriptive statuses like `user_hard_deleted`.
        if (!deleted && status && !status.includes('deleted') && status !== 'success') {
          throw new Error(String(data.message || 'Failed to delete user'));
        }
      }
      toast.success(response?.data?.message || 'User deleted successfully');

      // Remove from list
      setCustomers(prev => prev.filter(c => c.id !== id));
      
      // If viewing this user, go back to list
      if (selectedCustomerId === id) {
        setSelectedCustomerId(null);
        setSelectedCustomer(null);
      }
    } catch (err: unknown) {
      console.error('Failed to delete user:', err);
      const message =
        err instanceof Error ? err.message : 'Unknown error';
      // Throw so the caller (detail panel) can show a single failure toast.
      throw new Error(message);
    }
  };

  const handleExportCSV = () => {
    const rows = customers.map(c => ({
      id: c.id,
      name: `${c.firstName} ${c.lastName}`,
      email: c.email,
      role: c.role || 'N/A',
      kyc: c.kycStatus,
      account: c.accountStatus,
      risk: c.riskScore,
      joined: new Date(c.registrationDate).toLocaleDateString(),
    }));

    downloadCsv(
      rows,
      [
        { key: 'id', header: 'ID' },
        { key: 'name', header: 'Full Name' },
        { key: 'email', header: 'Email' },
        { key: 'role', header: 'Role' },
        { key: 'kyc', header: 'KYC Status' },
        { key: 'account', header: 'Account Status' },
        { key: 'risk', header: 'Risk Score' },
        { key: 'joined', header: 'Registration Date' },
      ],
      `users-export-${new Date().toISOString().split('T')[0]}.csv`
    );
  };

  const handleAddCustomer = async (data: Partial<User> & { password?: string }) => {
    try {
      const response = await createUser(data);
      assertApiOk(response, 'Failed to create user');
      toast.success('User created successfully');
      // Refresh list
      setPage(1);
    } catch (err: unknown) {
      console.error('Failed to add customer:', err);
      toast.error('An unexpected error occurred');
    }
  };

  if (loading && customers.length === 0) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#448a33] mb-4"></div>
          <p className="text-sm text-gray-600 dark:text-gray-400">Loading users...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <MonitoringLayout
        breadcrumbs={[
          { label: 'Admin', href: '/' },
          { label: 'Users' },
        ]}
        title="Users & accounts"
        subtitle="Select a user for profile, KYC, and controls."
        headerActions={
          <CustomButton
            variant="outline"
            size="xs"
            onClick={handleExportCSV}
            disabled={customers.length === 0}
          >
            Export CSV
          </CustomButton>
        }
        filters={
          <>
            {error ? (
              <span className="text-xs text-rose-600">{error}</span>
            ) : null}
            <DebouncedSearchInput
              id="search"
              placeholder="Search email or ID…"
              value={filterSearch}
              onDebouncedChange={(value) => {
                setFilterSearch(value);
                setPage(1);
              }}
              className="h-8 w-[180px]"
            />
            <Input
              id="userType"
              placeholder="User type"
              value={filterUserType}
              onChange={(e) => {
                setFilterUserType(e.target.value);
                setPage(1);
              }}
              className="h-8 w-[130px]"
            />
            <Input
              id="kycStatus"
              placeholder="KYC status"
              value={filterKycStatus}
              onChange={(e) => {
                setFilterKycStatus(e.target.value);
                setPage(1);
              }}
              className="h-8 w-[130px]"
            />
            <select
              id="sortBy"
              className="h-8 rounded-md border bg-background px-2 text-sm outline-none focus:ring-1 focus:ring-ring"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="created_at">Joined date</option>
              <option value="email">Email</option>
              <option value="first_name">First name</option>
              <option value="last_name">Last name</option>
              <option value="risk_score">Risk score</option>
            </select>
            <select
              id="sortDir"
              className="h-8 rounded-md border bg-background px-2 text-sm outline-none focus:ring-1 focus:ring-ring"
              value={sortDir}
              onChange={(e) => setSortDir(e.target.value)}
            >
              <option value="DESC">Desc</option>
              <option value="ASC">Asc</option>
            </select>
          </>
        }
      >
        <CustomerList
          customers={customers}
          onSelectCustomer={(id) => {
            setSelectedCustomerId(id);
          }}
          onAddCustomer={handleAddCustomer}
          loading={loading}
          page={page}
          total={total}
          limit={limit}
          onPageChange={setPage}
          serverSide
        />
      </MonitoringLayout>

      <DetailDrawer
        open={drawerOpen}
        onOpenChange={(open) => {
          setDrawerOpen(open);
          if (!open) {
            setSelectedCustomerId(null);
          }
        }}
        title={overview?.user?.email || 'User overview'}
        description="User 360: wallets, recent transactions, audit & security timeline."
        widthClassName="w-full sm:w-[900px]"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs">Wallets</CardTitle>
              </CardHeader>
              <CardContent className="text-sm font-mono">{overview?.walletsTotal ?? '—'}</CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs">Recent transactions</CardTitle>
              </CardHeader>
              <CardContent className="text-sm font-mono">{overview?.transactionsTotal ?? '—'}</CardContent>
            </Card>
          </div>

          {loadingDetail && selectedCustomerId ? (
            <div className="py-10 text-sm text-muted-foreground">Loading user details…</div>
          ) : selectedCustomer ? (
            <CustomerDetail
              customer={selectedCustomer}
              onBack={() => setDrawerOpen(false)}
              onUpdateStatus={handleUpdateStatus}
              onUpdateRole={handleUpdateRole}
              onUpdateProfile={handleUpdateProfile}
              onDelete={handleDeleteUser}
            />
          ) : (
            <div className="py-10 text-sm text-muted-foreground">Select a user to view details.</div>
          )}
        </div>
      </DetailDrawer>
    </>
  );
}
