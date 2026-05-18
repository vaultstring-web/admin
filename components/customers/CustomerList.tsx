// app/components/CustomerList.tsx
'use client';

import { useState } from 'react';
import { Customer, KYCStatus, AccountStatus } from './types';
import { Search, Filter, ChevronDown, ChevronUp, User as UserIcon, ArrowUpDown, XCircle } from 'lucide-react';
import { Badge } from './Badge';
import { Button } from './Button';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import type { User } from '@/lib/api';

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
}

export const CustomerList = ({ 
  customers, 
  onSelectCustomer, 
  onAddCustomer,
  loading = false,
  page = 1,
  total = 0,
  limit = 50,
  onPageChange
}: CustomerListProps) => {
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
  const [searchTerm, setSearchTerm] = useState('');
  const [kycFilter, setKycFilter] = useState<KYCStatus | 'ALL'>('ALL');
  const [accountFilter, setAccountFilter] = useState<AccountStatus | 'ALL'>('ALL');
  const [roleFilter, setRoleFilter] = useState<string | 'ALL'>('ALL');
  const [sortField, setSortField] = useState<'registrationDate' | 'lastName' | 'riskScore'>('registrationDate');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const filteredCustomers = customers
    .filter(c => {
      const matchesSearch = 
        c.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.id.toLowerCase().includes(searchTerm.toLowerCase());
      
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

  const handleSort = (field: 'registrationDate' | 'lastName' | 'riskScore') => {
    if (sortField === field) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Header & Metrics */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-light-heading dark:text-neutral-dark-heading">Customers</h1>
          <p className="text-sm text-neutral-light-text dark:text-neutral-dark-text mt-1">Manage compliance, KYC, and risk.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" leftIcon={<Filter className="w-4 h-4"/>}>Export List</Button>
          <Button variant="primary" leftIcon={<UserIcon className="w-4 h-4"/>} onClick={() => setIsAddModalOpen(true)}>Add Customer</Button>
        </div>
      </div>

      {/* Add Customer Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white dark:bg-neutral-dark-surface rounded-xl shadow-2xl border border-neutral-light-border dark:border-neutral-dark-border w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-neutral-light-border dark:border-neutral-dark-border flex items-center justify-between bg-neutral-light-bg dark:bg-neutral-dark-bg">
              <h2 className="text-lg font-bold text-neutral-light-heading dark:text-neutral-dark-heading">Add New Customer</h2>
              <button 
                onClick={() => setIsAddModalOpen(false)}
                className="text-neutral-light-text dark:text-neutral-dark-text hover:text-red-500 transition-colors"
                aria-label="Close modal"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-light-text dark:text-neutral-dark-text uppercase tracking-wider">First Name</label>
                  <input 
                    required
                    className="w-full px-3 py-2 border rounded-md bg-white dark:bg-neutral-dark-bg text-neutral-light-heading dark:text-neutral-dark-heading focus:ring-2 focus:ring-brand-green outline-none"
                    value={formData.first_name}
                    onChange={e => setFormData({...formData, first_name: e.target.value})}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-light-text dark:text-neutral-dark-text uppercase tracking-wider">Last Name</label>
                  <input 
                    required
                    className="w-full px-3 py-2 border rounded-md bg-white dark:bg-neutral-dark-bg text-neutral-light-heading dark:text-neutral-dark-heading focus:ring-2 focus:ring-brand-green outline-none"
                    value={formData.last_name}
                    onChange={e => setFormData({...formData, last_name: e.target.value})}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-light-text dark:text-neutral-dark-text uppercase tracking-wider">Email Address</label>
                <input 
                  type="email"
                  required
                  className="w-full px-3 py-2 border rounded-md bg-white dark:bg-neutral-dark-bg text-neutral-light-heading dark:text-neutral-dark-heading focus:ring-2 focus:ring-brand-green outline-none"
                  value={formData.email}
                  onChange={e => setFormData({...formData, email: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-light-text dark:text-neutral-dark-text uppercase tracking-wider">Phone</label>
                  <input 
                    className="w-full px-3 py-2 border rounded-md bg-white dark:bg-neutral-dark-bg text-neutral-light-heading dark:text-neutral-dark-heading focus:ring-2 focus:ring-brand-green outline-none"
                    value={formData.phone}
                    onChange={e => setFormData({...formData, phone: e.target.value})}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-light-text dark:text-neutral-dark-text uppercase tracking-wider">Country Code</label>
                  <input 
                    className="w-full px-3 py-2 border rounded-md bg-white dark:bg-neutral-dark-bg text-neutral-light-heading dark:text-neutral-dark-heading focus:ring-2 focus:ring-brand-green outline-none"
                    value={formData.country_code}
                    onChange={e => setFormData({...formData, country_code: e.target.value.toUpperCase()})}
                    maxLength={2}
                    placeholder="MW"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-light-text dark:text-neutral-dark-text uppercase tracking-wider">Password</label>
                <input 
                  type="password"
                  required
                  minLength={8}
                  className="w-full px-3 py-2 border rounded-md bg-white dark:bg-neutral-dark-bg text-neutral-light-heading dark:text-neutral-dark-heading focus:ring-2 focus:ring-brand-green outline-none"
                  value={formData.password}
                  onChange={e => setFormData({...formData, password: e.target.value})}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-light-text dark:text-neutral-dark-text uppercase tracking-wider">User Type</label>
                <select 
                  className="w-full px-3 py-2 border rounded-md bg-white dark:bg-neutral-dark-bg text-neutral-light-heading dark:text-neutral-dark-heading focus:ring-2 focus:ring-brand-green outline-none"
                  value={formData.user_type}
                  onChange={e => setFormData({...formData, user_type: e.target.value})}
                >
                  <option value="individual">Individual</option>
                  <option value="merchant">Merchant</option>
                  <option value="agent">Agent</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-neutral-light-border dark:border-neutral-dark-border">
                <Button variant="ghost" onClick={() => setIsAddModalOpen(false)}>Cancel</Button>
                <Button variant="primary" type="submit" disabled={adding}>
                  {adding ? 'Creating...' : 'Create Customer'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Filters Toolbar */}
      <div className="p-4 bg-white dark:bg-neutral-dark-surface border border-neutral-light-border dark:border-neutral-dark-border rounded-lg shadow-sm flex flex-col lg:flex-row gap-4">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-neutral-light-text dark:text-neutral-dark-text" aria-hidden="true" />
          </div>
          <input
            type="text"
            className="block w-full pl-10 pr-3 py-2 border border-neutral-light-border dark:border-neutral-dark-border rounded-md leading-5 bg-white dark:bg-neutral-dark-surface text-neutral-light-heading dark:text-neutral-dark-heading placeholder-neutral-light-text dark:placeholder-neutral-dark-text focus:outline-none focus:ring-2 focus:ring-brand-green focus:border-brand-green sm:text-sm transition-shadow"
            placeholder="Search by name, email, or ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label="Search customers"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select 
            className="block w-full lg:w-auto pl-3 pr-10 py-2 text-sm border border-neutral-light-border dark:border-neutral-dark-border bg-white dark:bg-neutral-dark-surface text-neutral-light-heading dark:text-neutral-dark-heading focus:outline-none focus:ring-2 focus:ring-brand-green focus:border-brand-green rounded-md"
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
            className="block w-full lg:w-auto pl-3 pr-10 py-2 text-sm border border-neutral-light-border dark:border-neutral-dark-border bg-white dark:bg-neutral-dark-surface text-neutral-light-heading dark:text-neutral-dark-heading focus:outline-none focus:ring-2 focus:ring-brand-green focus:border-brand-green rounded-md"
            value={accountFilter}
            onChange={(e) => setAccountFilter(e.target.value as AccountStatus | 'ALL')}
            aria-label="Filter by account status"
          >
            <option value="ALL">All Accounts</option>
            <option value={AccountStatus.ACTIVE}>Active</option>
            <option value={AccountStatus.BLOCKED}>Blocked</option>
          </select>
          
          <select
            className="block w-full lg:w-auto pl-3 pr-10 py-2 text-sm border border-neutral-light-border dark:border-neutral-dark-border bg-white dark:bg-neutral-dark-surface text-neutral-light-heading dark:text-neutral-dark-heading focus:outline-none focus:ring-2 focus:ring-brand-green focus:border-brand-green rounded-md"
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

      {/* Table */}
      <div className="bg-white dark:bg-neutral-dark-surface border border-neutral-light-border dark:border-neutral-dark-border rounded-lg shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-neutral-light-border dark:divide-neutral-dark-border">
            <thead className="bg-neutral-light-bg dark:bg-neutral-dark-bg">
              <tr>
                <th 
                  scope="col" 
                  className="px-6 py-3 text-left text-xs font-semibold text-neutral-light-text dark:text-neutral-dark-text uppercase tracking-wider cursor-pointer hover:bg-neutral-200 dark:hover:bg-neutral-800 transition-colors"
                  onClick={() => handleSort('lastName')}
                  aria-sort={sortField === 'lastName' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                >
                  <div className="flex items-center">
                    Customer 
                    <span aria-hidden="true">
                      <SortIcon field="lastName" sortField={sortField} sortDir={sortDir} />
                    </span>
                  </div>
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-neutral-light-text dark:text-neutral-dark-text uppercase tracking-wider">
                  Contact
                </th>
                <th 
                  scope="col" 
                  className="px-6 py-3 text-left text-xs font-semibold text-neutral-light-text dark:text-neutral-dark-text uppercase tracking-wider cursor-pointer hover:bg-neutral-200 dark:hover:bg-neutral-800 transition-colors"
                  onClick={() => handleSort('registrationDate')}
                  aria-sort={sortField === 'registrationDate' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                >
                  <div className="flex items-center">
                    Registered 
                    <span aria-hidden="true">
                      <SortIcon field="registrationDate" sortField={sortField} sortDir={sortDir} />
                    </span>
                  </div>
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-neutral-light-text dark:text-neutral-dark-text uppercase tracking-wider">
                  KYC Status
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-neutral-light-text dark:text-neutral-dark-text uppercase tracking-wider">
                  Role
                </th>
                <th 
                  scope="col" 
                  className="px-6 py-3 text-left text-xs font-semibold text-neutral-light-text dark:text-neutral-dark-text uppercase tracking-wider cursor-pointer hover:bg-neutral-200 dark:hover:bg-neutral-800 transition-colors"
                  onClick={() => handleSort('riskScore')}
                  aria-sort={sortField === 'riskScore' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                >
                  <div className="flex items-center">
                    Risk Score 
                    <span aria-hidden="true">
                      <SortIcon field="riskScore" sortField={sortField} sortDir={sortDir} />
                    </span>
                  </div>
                </th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-semibold text-neutral-light-text dark:text-neutral-dark-text uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-neutral-dark-surface divide-y divide-neutral-light-border dark:divide-neutral-dark-border">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-neutral-light-text dark:text-neutral-dark-text">
                    <div className="flex flex-col items-center gap-2">
                      <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-[#448a33]"></div>
                      <p className="font-medium">Loading users...</p>
                    </div>
                  </td>
                </tr>
              ) : filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-neutral-light-text dark:text-neutral-dark-text">
                    <div className="flex flex-col items-center gap-2">
                      <p className="font-medium">No customers found</p>
                      <p className="text-xs">Try adjusting your search or filters</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((customer) => (
                  <tr 
                    key={customer.id} 
                    className="hover:bg-neutral-light-bg dark:hover:bg-neutral-dark-bg/50 transition-colors"
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="shrink-0 h-10 w-10 flex items-center justify-center rounded-full bg-neutral-light-bg dark:bg-neutral-dark-bg border border-neutral-light-border dark:border-neutral-dark-border text-neutral-light-text dark:text-neutral-dark-text">
                          <UserIcon className="w-5 h-5" />
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-neutral-light-heading dark:text-neutral-dark-heading">
                            {customer.firstName} {customer.lastName}
                          </div>
                          <div className="text-xs text-neutral-light-text dark:text-neutral-dark-text font-mono">
                            {customer.id}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-neutral-light-heading dark:text-neutral-dark-heading">
                        {customer.email}
                      </div>
                      <div className="text-xs text-neutral-light-text dark:text-neutral-dark-text">
                        {customer.phone}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-neutral-light-text dark:text-neutral-dark-text">
                        {new Date(customer.registrationDate).toLocaleDateString()}
                      </div>
                    </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col gap-1 items-start">
                      <Badge status={customer.kycStatus} type="kyc" />
                      <Badge status={customer.accountStatus} type="account" />
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-neutral-light-heading dark:text-neutral-dark-heading">
                      {String(customer.role || '').toUpperCase() || '—'}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Badge status={customer.riskScore.toString()} type="risk" />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => onSelectCustomer(customer.id)}
                        aria-label={`View details for ${customer.firstName} ${customer.lastName}`}
                      >
                        View
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="px-6 py-4 border-t border-neutral-light-border dark:border-neutral-dark-border">
          {onPageChange ? (
            <div className="flex flex-col gap-4">
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious 
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        if (page > 1) onPageChange(page - 1);
                      }}
                      className={page <= 1 ? 'pointer-events-none opacity-50' : ''}
                    />
                  </PaginationItem>
                  <PaginationItem>
                    <PaginationLink href="#" isActive onClick={(e) => e.preventDefault()}>
                      {page}
                    </PaginationLink>
                  </PaginationItem>
                  <PaginationItem>
                    <PaginationNext 
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        if (page * limit < total) onPageChange(page + 1);
                      }}
                      className={page * limit >= total ? 'pointer-events-none opacity-50' : ''}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
              <div className="text-center text-sm text-neutral-light-text dark:text-neutral-dark-text">
                Showing {total === 0 ? 0 : Math.min(total, (page - 1) * limit + 1)}–{Math.min(total, page * limit)} of {total} results
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <span className="text-sm text-neutral-light-text dark:text-neutral-dark-text">
                Showing <span className="font-semibold">{filteredCustomers.length}</span> {filteredCustomers.length === 1 ? 'result' : 'results'}
              </span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled>Previous</Button>
                <Button variant="outline" size="sm" disabled>Next</Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
