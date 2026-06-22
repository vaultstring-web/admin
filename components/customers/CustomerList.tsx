// app/components/CustomerList.tsx
'use client';

import { useState, useMemo } from 'react';
import { useDebouncedSearch } from '@/hooks/useDebouncedSearch';
import { Customer, KYCStatus, AccountStatus } from './types';
import { Search, Filter, ChevronDown, ChevronUp, User, ArrowUpDown, XCircle, Download } from 'lucide-react';
import { downloadCsv } from '@/lib/csv';
import { Badge } from './Badge';
import { Button } from './Button';
import { EmptyState } from '@/components/enterprise/EmptyState';
import { OpsDataTable, type OpsColumn } from '@/components/enterprise/OpsDataTable';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import type { User } from '@/lib/api';
import { useTranslations } from 'next-intl';

const SortIcon = ({ field, sortField, sortDir }: { field: string; sortField: string; sortDir: 'asc' | 'desc' }) => {
  if (sortField !== field) return <ArrowUpDown className="w-3 h-3 ml-1 opacity-20" />;
  return sortDir === 'asc' ? <ChevronUp className="w-3 h-3 ml-1" /> : <ChevronDown className="w-3 h-3 ml-1" />;
};

interface CustomerListProps {
  customers: Customer[];
  onSelectCustomer: (id: string) => void;
  onAddCustomer?: (data: Partial<User> & { password?: string }) => Promise<void>;
  loading?: boolean;
  page?: number;
  total?: number;
  limit?: number;
  onPageChange?: (page: number) => void;
  /** When true, filters/search are handled by the parent page (API-backed). */
  serverSide?: boolean;
}

export const CustomerList = ({ 
  customers, 
  onSelectCustomer, 
  onAddCustomer,
  loading = false,
  page = 1,
  total = 0,
  limit = 50,
  onPageChange,
  serverSide = false,
}: CustomerListProps) => {
  const t = useTranslations('Table');
  const tEmpty = useTranslations('Empty');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    password: '',
    user_type: 'individual',
    country_code: 'MW',
  });
  const [adding, setAdding] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddCustomer) return;
    setAdding(true);
    try {
      await onAddCustomer(formData);
      setIsAddModalOpen(false);
      setFormData({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        password: '',
        user_type: 'individual',
        country_code: 'MW',
      });
    } catch (err) {
      console.error('Failed to add customer:', err);
    } finally {
      setAdding(false);
    }
  };
  const { inputValue: searchTerm, debouncedValue: debouncedSearch, setInputValue: setSearchTerm } = useDebouncedSearch('');
  const [kycFilter, setKycFilter] = useState<KYCStatus | 'ALL'>('ALL');
  const [accountFilter, setAccountFilter] = useState<AccountStatus | 'ALL'>('ALL');
  const [roleFilter, setRoleFilter] = useState<string | 'ALL'>('ALL');
  const [sortField, setSortField] = useState<'registrationDate' | 'lastName' | 'riskScore'>('registrationDate');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [clientPage, setClientPage] = useState(1);
  const clientLimit = limit;

  const filteredCustomers = serverSide
    ? customers
    : customers
    .filter(c => {
      const matchesSearch = 
        c.firstName.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        c.lastName.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        c.email.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        c.id.toLowerCase().includes(debouncedSearch.toLowerCase());
      
      const matchesKyc = kycFilter === 'ALL' || c.kycStatus === kycFilter;
      const matchesAccount = accountFilter === 'ALL' || c.accountStatus === accountFilter;
      const matchesRole = roleFilter === 'ALL' || (String(c.role || '').toUpperCase() === String(roleFilter));

      return matchesSearch && matchesKyc && matchesAccount && matchesRole;
    })
    .sort((a, b) => {
      let valA, valB;
      
      switch(sortField) {
        case 'lastName':
          valA = a.lastName;
          valB = b.lastName;
          break;
        case 'riskScore':
          valA = a.riskScore;
          valB = b.riskScore;
          break;
        case 'registrationDate':
        default:
          valA = new Date(a.registrationDate).getTime();
          valB = new Date(b.registrationDate).getTime();
          break;
      }

      if (valA < valB) return sortDir === 'asc' ? -1 : 1;
      if (valA > valB) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });

  const effectivePage = serverSide ? page : clientPage;
  const effectiveTotal = serverSide ? total : filteredCustomers.length;
  const pagedCustomers = serverSide
    ? filteredCustomers
    : filteredCustomers.slice((clientPage - 1) * clientLimit, clientPage * clientLimit);

  const handleSort = (field: 'registrationDate' | 'lastName' | 'riskScore') => {
    if (sortField === field) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  };

  const customerColumns: OpsColumn<Customer>[] = useMemo(
    () => [
      {
        id: 'customer',
        header: 'Customer',
        cell: (customer) => {
          const initials = `${customer.firstName?.[0] ?? ''}${customer.lastName?.[0] ?? ''}`.toUpperCase() || '?';
          return (
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                {initials}
              </div>
              <div>
                <div className="text-sm font-medium">{customer.firstName} {customer.lastName}</div>
                <div className="text-xs font-mono text-muted-foreground">{customer.id}</div>
              </div>
            </div>
          );
        },
      },
      {
        id: 'contact',
        header: 'Contact',
        cell: (customer) => (
          <div>
            <div className="text-sm">{customer.email}</div>
            <div className="text-xs text-muted-foreground">{customer.phone}</div>
          </div>
        ),
      },
      {
        id: 'registered',
        header: 'Registered',
        cell: (customer) => new Date(customer.registrationDate).toLocaleDateString(),
      },
      {
        id: 'kyc',
        header: 'KYC',
        cell: (customer) => <Badge status={customer.kycStatus} type="kyc" />,
      },
      {
        id: 'role',
        header: 'Role',
        cell: (customer) => customer.role || '—',
      },
      {
        id: 'risk',
        header: 'Risk',
        cell: (customer) => customer.riskScore,
      },
      {
        id: 'actions',
        header: t('actions'),
        cell: (customer) => (
          <Button variant="outline" size="xs" onClick={(e) => { e.stopPropagation(); onSelectCustomer(customer.id); }}>
            View
          </Button>
        ),
        className: 'text-right',
      },
    ],
    [onSelectCustomer, t]
  );

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Header & Metrics */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground dark:text-foreground">Customers</h1>
          <p className="text-sm text-muted-foreground dark:text-muted-foreground mt-1">Manage compliance, KYC, and risk.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" leftIcon={<Filter className="w-4 h-4"/>}>Export List</Button>
          <Button variant="primary" leftIcon={<User className="w-4 h-4"/>} onClick={() => setIsAddModalOpen(true)}>Add Customer</Button>
        </div>
      </div>

      {/* Add Customer Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white dark:bg-card rounded-xl shadow-2xl border border-border dark:border-border w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-border dark:border-border flex items-center justify-between bg-muted dark:bg-muted">
              <h2 className="text-lg font-bold text-foreground dark:text-foreground">Add New Customer</h2>
              <button 
                onClick={() => setIsAddModalOpen(false)}
                className="text-muted-foreground dark:text-muted-foreground hover:text-red-500 transition-colors"
                aria-label="Close modal"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-muted-foreground dark:text-muted-foreground uppercase tracking-wider">First Name</label>
                  <input 
                    required
                    className="w-full px-3 py-2 border rounded-md bg-white dark:bg-muted text-foreground dark:text-foreground focus:ring-2 focus:ring-brand-green outline-none"
                    value={formData.first_name}
                    onChange={e => setFormData({...formData, first_name: e.target.value})}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-muted-foreground dark:text-muted-foreground uppercase tracking-wider">Last Name</label>
                  <input 
                    required
                    className="w-full px-3 py-2 border rounded-md bg-white dark:bg-muted text-foreground dark:text-foreground focus:ring-2 focus:ring-brand-green outline-none"
                    value={formData.last_name}
                    onChange={e => setFormData({...formData, last_name: e.target.value})}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-muted-foreground dark:text-muted-foreground uppercase tracking-wider">Email Address</label>
                <input 
                  type="email"
                  required
                  className="w-full px-3 py-2 border rounded-md bg-white dark:bg-muted text-foreground dark:text-foreground focus:ring-2 focus:ring-brand-green outline-none"
                  value={formData.email}
                  onChange={e => setFormData({...formData, email: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-muted-foreground dark:text-muted-foreground uppercase tracking-wider">Phone</label>
                  <input 
                    className="w-full px-3 py-2 border rounded-md bg-white dark:bg-muted text-foreground dark:text-foreground focus:ring-2 focus:ring-brand-green outline-none"
                    value={formData.phone}
                    onChange={e => setFormData({...formData, phone: e.target.value})}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-muted-foreground dark:text-muted-foreground uppercase tracking-wider">Country Code</label>
                  <input 
                    className="w-full px-3 py-2 border rounded-md bg-white dark:bg-muted text-foreground dark:text-foreground focus:ring-2 focus:ring-brand-green outline-none"
                    value={formData.country_code}
                    onChange={e => setFormData({...formData, country_code: e.target.value.toUpperCase()})}
                    maxLength={2}
                    placeholder="MW"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-muted-foreground dark:text-muted-foreground uppercase tracking-wider">Password</label>
                <input 
                  type="password"
                  required
                  minLength={8}
                  className="w-full px-3 py-2 border rounded-md bg-white dark:bg-muted text-foreground dark:text-foreground focus:ring-2 focus:ring-brand-green outline-none"
                  value={formData.password}
                  onChange={e => setFormData({...formData, password: e.target.value})}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-muted-foreground dark:text-muted-foreground uppercase tracking-wider">User Type</label>
                <select 
                  className="w-full px-3 py-2 border rounded-md bg-white dark:bg-muted text-foreground dark:text-foreground focus:ring-2 focus:ring-brand-green outline-none"
                  value={formData.user_type}
                  onChange={e => setFormData({...formData, user_type: e.target.value})}
                >
                  <option value="individual">Individual</option>
                  <option value="merchant">Merchant</option>
                  <option value="agent">Agent</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-border dark:border-border">
                <Button variant="ghost" onClick={() => setIsAddModalOpen(false)}>Cancel</Button>
                <Button variant="primary" type="submit" disabled={adding}>
                  {adding ? 'Creating...' : 'Create Customer'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Filters Toolbar — hidden when parent page handles API filters */}
      {!serverSide ? (
      <div className="p-4 bg-white dark:bg-card border border-border dark:border-border rounded-lg shadow-sm flex flex-col lg:flex-row gap-4">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-muted-foreground dark:text-muted-foreground" aria-hidden="true" />
          </div>
          <input
            type="text"
            className="block w-full pl-10 pr-3 py-2 border border-border dark:border-border rounded-md leading-5 bg-white dark:bg-card text-foreground dark:text-foreground placeholder-muted-foreground dark:placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand-green focus:border-brand-green sm:text-sm transition-shadow"
            placeholder="Search by name, email, or ID..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setClientPage(1);
            }}
            aria-label="Search customers"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select 
            className="block w-full lg:w-auto pl-3 pr-10 py-2 text-sm border border-border dark:border-border bg-white dark:bg-card text-foreground dark:text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green focus:border-brand-green rounded-md"
            value={kycFilter}
            onChange={(e) => setKycFilter(e.target.value as KYCStatus | 'ALL')}
            aria-label="Filter by KYC status"
          >
            <option value="ALL">All KYC Statuses</option>
            <option value={KYCStatus.PENDING}>Pending</option>
            <option value={KYCStatus.APPROVED}>Approved</option>
            <option value={KYCStatus.REJECTED}>Rejected</option>
          </select>

          <select 
            className="block w-full lg:w-auto pl-3 pr-10 py-2 text-sm border border-border dark:border-border bg-white dark:bg-card text-foreground dark:text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green focus:border-brand-green rounded-md"
            value={accountFilter}
            onChange={(e) => setAccountFilter(e.target.value as AccountStatus | 'ALL')}
            aria-label="Filter by account status"
          >
            <option value="ALL">All Accounts</option>
            <option value={AccountStatus.ACTIVE}>Active</option>
            <option value={AccountStatus.BLOCKED}>Blocked</option>
          </select>
          
          <select
            className="block w-full lg:w-auto pl-3 pr-10 py-2 text-sm border border-border dark:border-border bg-white dark:bg-card text-foreground dark:text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green focus:border-brand-green rounded-md"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as string | 'ALL')}
            aria-label="Filter by role"
          >
            <option value="ALL">All Roles</option>
            <option value="INDIVIDUAL">Individual</option>
            <option value="MERCHANT">Merchant</option>
            <option value="AGENT">Agent</option>
            <option value="ADMIN">Admin</option>
          </select>
        </div>
      </div>
      ) : null}

      {/* Table */}
      <div className="vs-table-shell w-full min-w-0">
        {!loading && filteredCustomers.length === 0 ? (
          <EmptyState
            icon={Search}
            title={tEmpty('noCustomers')}
            description="Try adjusting your search or filters."
          />
        ) : (
          <OpsDataTable
            storageKey="customers-list-table"
            columns={customerColumns}
            data={pagedCustomers}
            getRowKey={(c) => c.id}
            loading={loading}
            emptyMessage={tEmpty('noCustomers')}
            onRowClick={(c) => onSelectCustomer(c.id)}
            selectable
            exportFilename="customers"
            defaultDense
            bulkActions={({ selected, clear }) => (
              <Button
                size="sm"
                variant="outline"
                className="h-7 gap-1"
                onClick={() => {
                  downloadCsv(
                    selected.map((c) => ({
                      id: c.id,
                      email: c.email,
                      first_name: c.firstName,
                      last_name: c.lastName,
                      kyc_status: c.kycStatus,
                      role: c.role,
                    })),
                    [
                      { key: 'id', header: 'ID' },
                      { key: 'email', header: 'Email' },
                      { key: 'first_name', header: 'First Name' },
                      { key: 'last_name', header: 'Last Name' },
                      { key: 'kyc_status', header: 'KYC' },
                      { key: 'role', header: 'Role' },
                    ],
                    `customers-export-${new Date().toISOString().slice(0, 10)}.csv`
                  );
                  clear();
                }}
              >
                <Download className="h-3.5 w-3.5" />
                Export selected
              </Button>
            )}
          />
        )}
        <div className="px-4 py-3 border-t border-border/60">
          {(onPageChange || !serverSide) ? (
            <div className="flex flex-col gap-4">
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious 
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        if (effectivePage > 1) {
                          if (serverSide && onPageChange) onPageChange(effectivePage - 1);
                          else setClientPage(effectivePage - 1);
                        }
                      }}
                      className={effectivePage <= 1 ? 'pointer-events-none opacity-50' : ''}
                    />
                  </PaginationItem>
                  <PaginationItem>
                    <PaginationLink href="#" isActive onClick={(e) => e.preventDefault()}>
                      {effectivePage}
                    </PaginationLink>
                  </PaginationItem>
                  <PaginationItem>
                    <PaginationNext 
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        if (effectivePage * clientLimit < effectiveTotal) {
                          if (serverSide && onPageChange) onPageChange(effectivePage + 1);
                          else setClientPage(effectivePage + 1);
                        }
                      }}
                      className={effectivePage * clientLimit >= effectiveTotal ? 'pointer-events-none opacity-50' : ''}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
              <div className="text-center text-sm text-muted-foreground dark:text-muted-foreground">
                Showing {effectiveTotal === 0 ? 0 : Math.min(effectiveTotal, (effectivePage - 1) * clientLimit + 1)}–{Math.min(effectiveTotal, effectivePage * clientLimit)} of {effectiveTotal} results
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground dark:text-muted-foreground">
                Showing <span className="font-semibold">{filteredCustomers.length}</span> {filteredCustomers.length === 1 ? 'result' : 'results'}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
