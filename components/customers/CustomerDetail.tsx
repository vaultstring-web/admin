// app/components/CustomerDetail.tsx
'use client';

import { useState, useEffect } from 'react';
import { Customer, KYCStatus, AccountStatus } from './types';
import { getUserWallets, Wallet } from '@/lib/api';
import { ArrowLeft, CheckCircle, XCircle, ShieldAlert, ShieldCheck, MapPin, Mail, Phone, Calendar, Clock, FileText, AlertTriangle, User, CreditCard, Smartphone } from 'lucide-react';
import { Badge } from './Badge';
import { Button } from './Button';
import { Modal } from './Modal';
import { toast } from "sonner";

interface CustomerDetailProps {
  customer: Customer;
  onBack: () => void;
  onUpdateStatus: (id: string, newStatus: KYCStatus | AccountStatus, reason?: string) => Promise<void>;
  onUpdateRole?: (id: string, role: string, reason?: string) => Promise<void>;
  onUpdateProfile?: (id: string, updates: Partial<{ first_name: string; last_name: string; email: string; phone: string; country_code: string; password: string }>) => Promise<void>;
  onDelete?: (id: string, reason?: string) => Promise<void>;
}

export const CustomerDetail = ({ customer, onBack, onUpdateStatus, onUpdateRole, onUpdateProfile, onDelete }: CustomerDetailProps) => {
  const [activeTab, setActiveTab] = useState<'profile' | 'kyc' | 'history'>('profile');
  
  // Modal States
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [updating, setUpdating] = useState(false);
  const [roleUpdating, setRoleUpdating] = useState(false);
  const [selectedRole, setSelectedRole] = useState<string>(customer.role || '');
  const [editMode, setEditMode] = useState(false);
  const [firstName, setFirstName] = useState(customer.firstName);
  const [lastName, setLastName] = useState(customer.lastName);
  const [email, setEmail] = useState(customer.email);
  const [phone, setPhone] = useState(customer.phone);
  const [country, setCountry] = useState(customer.address.country);
  const [password, setPassword] = useState('');

  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [walletsLoading, setWalletsLoading] = useState(false);

  useEffect(() => {
    const fetchWallets = async () => {
      setWalletsLoading(true);
      try {
        const response = await getUserWallets(customer.id);
        if (response.data?.addresses) {
          setWallets(response.data.addresses);
        }
      } catch (err) {
        console.error('Failed to fetch wallets:', err);
      } finally {
        setWalletsLoading(false);
      }
    };

    if (activeTab === 'profile') {
      fetchWallets();
    }
  }, [customer.id, activeTab]);

  const handleRejectKYC = async () => {
    if (!reason.trim()) {
      toast.error('Please provide a reason for rejection');
      return;
    }
    setUpdating(true);
    try {
      await onUpdateStatus(customer.id, KYCStatus.REJECTED, reason);
      setIsRejectModalOpen(false);
      setReason('');
    } catch (err) {
      console.error('Failed to reject KYC:', err);
    } finally {
      setUpdating(false);
    }
  };

  const handleBlockAccount = async () => {
    const finalReason = 'Blocked by admin from VaultString Dashboard';
    setUpdating(true);
    try {
      await onUpdateStatus(customer.id, AccountStatus.BLOCKED, finalReason);
      toast.success('Account blocked successfully');
    } catch (err) {
      console.error('Failed to block account:', err);
      toast.error('Failed to block account');
    } finally {
      setUpdating(false);
    }
  };
  
  const handleApproveKYC = async () => {
    if (window.confirm("Are you sure you want to approve this customer's KYC? This action will be logged.")) {
      setUpdating(true);
      try {
        await onUpdateStatus(customer.id, KYCStatus.APPROVED);
        toast.success('KYC approved successfully');
      } catch (err) {
        console.error('Failed to approve KYC:', err);
        toast.error('Failed to approve KYC');
      } finally {
        setUpdating(false);
      }
    }
  };

  const handleUnblock = async () => {
    if (window.confirm("Are you sure you want to unblock this account?")) {
      setUpdating(true);
      try {
        await onUpdateStatus(customer.id, AccountStatus.ACTIVE);
        toast.success('Account unblocked successfully');
      } catch (err) {
        console.error('Failed to unblock account:', err);
        toast.error('Failed to unblock account');
      } finally {
        setUpdating(false);
      }
    }
  };

  const handleSaveRole = async () => {
    if (!onUpdateRole) return;
    if (!selectedRole) {
      toast.error('Please select a role');
      return;
    }
    setRoleUpdating(true);
    try {
      await onUpdateRole(customer.id, selectedRole, reason || undefined);
      toast.success('User role updated successfully');
    } catch (err) {
      console.error('Failed to update role:', err);
      // Error toast is already handled in the parent page.tsx catch block
    } finally {
      setRoleUpdating(false);
      setReason('');
    }
  };

  const handleDelete = async () => {
    if (!onDelete) return;
    const confirmed = window.confirm('Delete this user and all linked records permanently? This cannot be undone.');
    if (!confirmed) return;
    const finalReason = 'Deleted by admin from VaultString Dashboard';

    setUpdating(true);
    try {
      await onDelete(customer.id, finalReason);
    } catch (err) {
      console.error('Failed to delete user:', err);
      const message = err instanceof Error ? err.message : 'Failed to delete user';
      toast.error(message);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-right-8 duration-500">
      
      {/* Top Nav */}
      <div className="flex items-center justify-between border-b border-neutral-light-border dark:border-neutral-dark-border pb-4 mb-2">
        <Button 
          variant="ghost" 
          onClick={onBack} 
          leftIcon={<ArrowLeft className="w-4 h-4"/>}
          className="text-neutral-light-text dark:text-neutral-dark-text hover:text-neutral-light-heading dark:hover:text-neutral-dark-heading"
        >
          Back to List
        </Button>
        <div className="flex gap-3">
          {customer.accountStatus === AccountStatus.ACTIVE && (
            <Button 
              variant="danger" 
              size="sm" 
              leftIcon={<ShieldAlert className="w-4 h-4"/>} 
              onClick={handleBlockAccount}
              disabled={updating}
              className="bg-red-600 hover:bg-red-700 text-white border-none shadow-sm"
            >
              {updating ? 'Updating...' : 'Block Account'}
            </Button>
          )}
          {customer.accountStatus === AccountStatus.BLOCKED && (
            <Button 
              variant="secondary" 
              size="sm" 
              leftIcon={<ShieldCheck className="w-4 h-4"/>} 
              onClick={handleUnblock}
              disabled={updating}
              className="bg-green-600 hover:bg-green-700 text-white border-none shadow-sm"
            >
              {updating ? 'Updating...' : 'Unblock Account'}
            </Button>
          )}
          {onDelete && (
            <Button 
              variant="danger" 
              size="sm" 
              leftIcon={<XCircle className="w-4 h-4"/>} 
              onClick={handleDelete}
              disabled={updating}
              className="bg-neutral-100 hover:bg-red-50 text-red-600 border border-red-200 dark:bg-neutral-800 dark:hover:bg-red-900/20 dark:border-red-900/50 shadow-sm"
            >
              {updating ? 'Deleting...' : 'Delete User'}
            </Button>
          )}
        </div>
      </div>

      {/* Header Card */}
      <div className="bg-white dark:bg-neutral-dark-surface border border-neutral-light-border dark:border-neutral-dark-border rounded-xl p-8 shadow-sm overflow-hidden relative">
        {/* Background Accent */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-brand-green/5 -mr-16 -mt-16 rounded-full blur-3xl pointer-events-none"></div>
        
        <div className="flex flex-col md:flex-row gap-8 items-start relative z-10">
          <div className="w-28 h-28 flex items-center justify-center rounded-2xl border border-neutral-light-border dark:border-neutral-dark-border bg-neutral-light-bg dark:bg-neutral-dark-bg shadow-inner shrink-0">
            <User className="w-14 h-14 text-neutral-light-text/40 dark:text-neutral-dark-text/40" />
          </div>
          
          <div className="flex-1 w-full">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 justify-between w-full">
              <div>
                <div className="flex items-center gap-3 flex-wrap">
                  <h1 className="text-3xl font-extrabold text-neutral-light-heading dark:text-neutral-dark-heading tracking-tight">
                    {customer.firstName} {customer.lastName}
                  </h1>
                  <div className="flex gap-2">
                    <Badge status={customer.kycStatus} type="kyc" />
                    <Badge status={customer.accountStatus} type="account" />
                  </div>
                </div>
                <div className="flex items-center gap-2 text-neutral-light-text dark:text-neutral-dark-text font-mono text-xs mt-2 bg-neutral-light-bg dark:bg-neutral-dark-bg w-fit px-2 py-1 rounded border border-neutral-light-border dark:border-neutral-dark-border">
                  <span className="opacity-50 select-none">ID:</span>
                  <span className="select-all">{customer.id}</span>
                </div>
              </div>

              <div className="flex flex-col items-end gap-2">
                <div className="bg-neutral-light-bg dark:bg-neutral-dark-bg p-4 rounded-xl border border-neutral-light-border dark:border-neutral-dark-border shadow-sm min-w-[140px] text-center">
                  <div className="text-[10px] font-bold text-neutral-light-text dark:text-neutral-dark-text uppercase tracking-[0.2em] mb-1">Risk Profile</div>
                  <div className={`text-4xl font-black ${customer.riskScore > 70 ? 'text-red-600' : customer.riskScore > 30 ? 'text-yellow-600' : 'text-green-600'}`}>
                    {customer.riskScore}<span className="text-lg opacity-30">/100</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-8 pt-8 border-t border-neutral-light-border/50 dark:border-neutral-dark-border/50">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-neutral-light-bg dark:bg-neutral-dark-bg border border-neutral-light-border dark:border-neutral-dark-border">
                  <Mail className="w-4 h-4 text-neutral-light-text dark:text-neutral-dark-text opacity-70"/>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-neutral-light-text/50 uppercase tracking-wider">Email Address</div>
                  <div className="text-sm font-semibold text-neutral-light-heading dark:text-neutral-dark-heading truncate max-w-[180px]">{customer.email}</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-neutral-light-bg dark:bg-neutral-dark-bg border border-neutral-light-border dark:border-neutral-dark-border">
                  <Phone className="w-4 h-4 text-neutral-light-text dark:text-neutral-dark-text opacity-70"/>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-neutral-light-text/50 uppercase tracking-wider">Phone Number</div>
                  <div className="text-sm font-semibold text-neutral-light-heading dark:text-neutral-dark-heading">{customer.phone}</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-neutral-light-bg dark:bg-neutral-dark-bg border border-neutral-light-border dark:border-neutral-dark-border">
                  <MapPin className="w-4 h-4 text-neutral-light-text dark:text-neutral-dark-text opacity-70"/>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-neutral-light-text/50 uppercase tracking-wider">Location</div>
                  <div className="text-sm font-semibold text-neutral-light-heading dark:text-neutral-dark-heading">{customer.address.city}, {customer.address.country}</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-neutral-light-bg dark:bg-neutral-dark-bg border border-neutral-light-border dark:border-neutral-dark-border">
                  <Calendar className="w-4 h-4 text-neutral-light-text dark:text-neutral-dark-text opacity-70"/>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-neutral-light-text/50 uppercase tracking-wider">Registration</div>
                  <div className="text-sm font-semibold text-neutral-light-heading dark:text-neutral-dark-heading">{new Date(customer.registrationDate).toLocaleDateString()}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* System Actions & Role Control */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-neutral-light-bg/50 dark:bg-neutral-dark-bg/20 border border-neutral-light-border dark:border-neutral-dark-border rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <ShieldCheck className="w-4 h-4 text-brand-green" />
            <h3 className="text-xs font-bold text-neutral-light-heading dark:text-neutral-dark-heading uppercase tracking-[0.2em]">Role & Permissions</h3>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <select
                className="w-full appearance-none text-sm font-medium border border-neutral-light-border dark:border-neutral-dark-border rounded-lg bg-white dark:bg-neutral-dark-surface text-neutral-light-heading dark:text-neutral-dark-heading px-4 py-2.5 pr-10 focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green outline-none transition-all shadow-sm"
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                aria-label="User role"
              >
                <option value="">Select Role</option>
                <option value="individual">Individual (Default)</option>
                <option value="merchant">Merchant</option>
                <option value="agent">Agent</option>
                <option value="admin">System Administrator</option>
              </select>
              <div className="absolute inset-y-0 right-0 flex items-center px-3 pointer-events-none text-neutral-400">
                <ArrowLeft className="w-4 h-4 rotate-[270deg]" />
              </div>
            </div>
            <Button 
              variant="primary" 
              className="w-full sm:w-auto h-[42px] px-8 font-bold shadow-md shadow-brand-green/10"
              onClick={handleSaveRole}
              disabled={roleUpdating || !onUpdateRole}
            >
              {roleUpdating ? 'Syncing...' : 'Apply Changes'}
            </Button>
          </div>
        </div>

        <div className="bg-neutral-light-bg/50 dark:bg-neutral-dark-bg/20 border border-neutral-light-border dark:border-neutral-dark-border rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <User className="w-4 h-4 text-neutral-light-text" />
            <h3 className="text-xs font-bold text-neutral-light-heading dark:text-neutral-dark-heading uppercase tracking-[0.2em]">Profile Management</h3>
          </div>
          <div className="flex gap-3">
            <Button 
              variant="outline" 
              className="flex-1 font-bold border-neutral-light-border dark:border-neutral-dark-border bg-white dark:bg-neutral-dark-surface"
              onClick={() => setEditMode(v => !v)}
            >
              {editMode ? 'Cancel Edit' : 'Modify Core Profile'}
            </Button>
            {customer.role && (
              <div className="hidden sm:flex items-center px-4 bg-brand-green/10 text-brand-green rounded-lg border border-brand-green/20 text-xs font-black uppercase tracking-widest">
                {String(customer.role)}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-neutral-light-border dark:border-neutral-dark-border mt-4">
        <nav className="-mb-px flex space-x-10">
          {(['profile', 'kyc', 'history'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`${
                activeTab === tab
                  ? 'border-brand-green text-brand-green border-b-4'
                  : 'border-transparent text-neutral-light-text dark:text-neutral-dark-text hover:text-neutral-light-heading dark:hover:text-neutral-dark-heading hover:border-neutral-300'
              } whitespace-nowrap py-4 px-2 font-bold text-sm uppercase tracking-widest transition-all duration-200`}
            >
              {tab === 'kyc' ? 'KYC & Verification' : tab}
            </button>
          ))}
        </nav>
      </div>

      {/* Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Main Content (Left 2/3) */}
        <div className="lg:col-span-2 space-y-8">
          
          {activeTab === 'profile' && (
            <>
            <div className="bg-white dark:bg-neutral-dark-surface border border-neutral-light-border dark:border-neutral-dark-border rounded-xl shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-neutral-light-border dark:border-neutral-dark-border bg-neutral-light-bg/30 dark:bg-neutral-dark-bg/10 flex items-center justify-between">
                <h3 className="text-sm font-bold text-neutral-light-heading dark:text-neutral-dark-heading uppercase tracking-wider">Entity Identity</h3>
                {!editMode && (
                  <div className="flex items-center gap-2 text-[10px] font-black text-neutral-400 uppercase">
                    <ShieldCheck className="w-3 h-3" /> System Verified
                  </div>
                )}
              </div>
              <div className="p-8">
                {editMode ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-neutral-light-text/60 uppercase tracking-widest ml-1">First Name</label>
                      <input className="w-full border border-neutral-light-border dark:border-neutral-dark-border rounded-lg px-4 py-2.5 bg-white dark:bg-neutral-dark-bg text-neutral-light-heading dark:text-neutral-dark-heading focus:ring-2 focus:ring-brand-green/20 outline-none transition-all font-medium" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-neutral-light-text/60 uppercase tracking-widest ml-1">Last Name</label>
                      <input className="w-full border border-neutral-light-border dark:border-neutral-dark-border rounded-lg px-4 py-2.5 bg-white dark:bg-neutral-dark-bg text-neutral-light-heading dark:text-neutral-dark-heading focus:ring-2 focus:ring-brand-green/20 outline-none transition-all font-medium" value={lastName} onChange={(e) => setLastName(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-neutral-light-text/60 uppercase tracking-widest ml-1">Primary Email</label>
                      <input className="w-full border border-neutral-light-border dark:border-neutral-dark-border rounded-lg px-4 py-2.5 bg-white dark:bg-neutral-dark-bg text-neutral-light-heading dark:text-neutral-dark-heading focus:ring-2 focus:ring-brand-green/20 outline-none transition-all font-medium" value={email} onChange={(e) => setEmail(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-neutral-light-text/60 uppercase tracking-widest ml-1">Phone Number</label>
                      <input className="w-full border border-neutral-light-border dark:border-neutral-dark-border rounded-lg px-4 py-2.5 bg-white dark:bg-neutral-dark-bg text-neutral-light-heading dark:text-neutral-dark-heading focus:ring-2 focus:ring-brand-green/20 outline-none transition-all font-medium" value={phone} onChange={(e) => setPhone(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-neutral-light-text/60 uppercase tracking-widest ml-1">Country Code</label>
                      <input className="w-full border border-neutral-light-border dark:border-neutral-dark-border rounded-lg px-4 py-2.5 bg-white dark:bg-neutral-dark-bg text-neutral-light-heading dark:text-neutral-dark-heading focus:ring-2 focus:ring-brand-green/20 outline-none transition-all font-medium" value={country} onChange={(e) => setCountry(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-neutral-light-text/60 uppercase tracking-widest ml-1">Security Update (Password)</label>
                      <input 
                        type="password"
                        className="w-full border border-neutral-light-border dark:border-neutral-dark-border rounded-lg px-4 py-2.5 bg-white dark:bg-neutral-dark-bg text-neutral-light-heading dark:text-neutral-dark-heading focus:ring-2 focus:ring-brand-green/20 outline-none transition-all font-medium" 
                        value={password} 
                        onChange={(e) => setPassword(e.target.value)} 
                        placeholder="••••••••••••"
                      />
                    </div>
                    <div className="sm:col-span-2 pt-4 flex gap-3">
                      <Button 
                        variant="primary" 
                        className="flex-1 font-black uppercase tracking-[0.2em] h-[48px]"
                        onClick={async () => {
                          if (!onUpdateProfile) return;
                          await onUpdateProfile(customer.id, { 
                            first_name: firstName, 
                            last_name: lastName, 
                            email, 
                            phone, 
                            country_code: country,
                            ...(password ? { password } : {})
                          });
                          setEditMode(false);
                          setPassword('');
                        }}
                      >
                        Commit Updates
                      </Button>
                      <Button 
                        variant="outline" 
                        className="font-bold px-8 h-[48px]"
                        onClick={() => setEditMode(false)}
                      >
                        Discard
                      </Button>
                    </div>
                  </div>
                ) : (
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-8">
                    <div className="border-l-2 border-neutral-light-border dark:border-neutral-dark-border pl-4">
                      <dt className="text-[10px] font-bold text-neutral-light-text/50 uppercase tracking-widest mb-1">Legal Full Name</dt>
                      <dd className="text-lg font-bold text-neutral-light-heading dark:text-neutral-dark-heading">{customer.firstName} {customer.lastName}</dd>
                    </div>
                    <div className="border-l-2 border-neutral-light-border dark:border-neutral-dark-border pl-4">
                      <dt className="text-[10px] font-bold text-neutral-light-text/50 uppercase tracking-widest mb-1">Birth Record</dt>
                      <dd className="text-lg font-bold text-neutral-light-heading dark:text-neutral-dark-heading">Jan 12, 1985 <span className="text-xs font-normal opacity-50 ml-2">(39y)</span></dd>
                    </div>
                    <div className="border-l-2 border-neutral-light-border dark:border-neutral-dark-border pl-4">
                      <dt className="text-[10px] font-bold text-neutral-light-text/50 uppercase tracking-widest mb-1">Citizenship</dt>
                      <dd className="text-lg font-bold text-neutral-light-heading dark:text-neutral-dark-heading">{customer.address.country}</dd>
                    </div>
                    <div className="border-l-2 border-neutral-light-border dark:border-neutral-dark-border pl-4">
                      <dt className="text-[10px] font-bold text-neutral-light-text/50 uppercase tracking-widest mb-1">Registered Address</dt>
                      <dd className="text-sm font-medium text-neutral-light-heading dark:text-neutral-dark-heading leading-relaxed">
                        {customer.address.street}<br/>
                        {customer.address.city}, {customer.address.zip}<br/>
                        {customer.address.country}
                      </dd>
                    </div>
                  </dl>
                )}
              </div>
            </div>

            <div className="bg-white dark:bg-neutral-dark-surface border border-neutral-light-border dark:border-neutral-dark-border rounded-xl shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-neutral-light-border dark:border-neutral-dark-border bg-neutral-light-bg/30 dark:bg-neutral-dark-bg/10 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-brand-green" />
                <h3 className="text-sm font-bold text-neutral-light-heading dark:text-neutral-dark-heading uppercase tracking-wider">Asset Wallets</h3>
              </div>
              <div className="p-6">
                {walletsLoading ? (
                  <div className="flex flex-col items-center justify-center py-12 gap-3">
                    <div className="w-8 h-8 border-4 border-brand-green/20 border-t-brand-green rounded-full animate-spin"></div>
                    <div className="text-xs font-bold text-neutral-400 uppercase tracking-widest">Querying Network...</div>
                  </div>
                ) : wallets.length > 0 ? (
                  <div className="grid grid-cols-1 gap-4">
                    {wallets.map((w, idx) => (
                      <div key={w.id || idx} className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-5 rounded-xl border border-neutral-light-border dark:border-neutral-dark-border bg-neutral-light-bg/20 dark:bg-neutral-dark-bg/10 hover:border-brand-green/30 transition-colors group gap-4">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-lg bg-white dark:bg-neutral-800 border border-neutral-light-border dark:border-neutral-dark-border flex items-center justify-center font-black text-xs group-hover:bg-brand-green group-hover:text-white group-hover:border-brand-green transition-all shadow-sm">
                            {w.currency?.substring(0, 3).toUpperCase() || 'SYS'}
                          </div>
                          <div>
                            <div className="font-mono text-sm font-bold text-neutral-light-heading dark:text-neutral-dark-heading tracking-tight flex items-center gap-2">
                              {w.wallet_address || 'Uninitialized Address'}
                              <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-tighter ${w.status === 'active' ? 'bg-green-500/10 text-green-600' : 'bg-neutral-500/10 text-neutral-500'}`}>
                                {w.status}
                              </span>
                            </div>
                            <div className="text-[10px] font-bold text-neutral-light-text/40 uppercase tracking-widest mt-1">
                              Network ID: <span className="text-neutral-light-text/60 select-all">{w.id}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-col items-end">
                          <div className="text-xl font-black text-neutral-light-heading dark:text-neutral-dark-heading tracking-tight">
                            0.00 <span className="text-xs font-bold opacity-30">{w.currency}</span>
                          </div>
                          <div className="text-[10px] font-bold text-neutral-light-text/40 uppercase tracking-tighter mt-0.5">Available Balance</div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 px-4 border-2 border-dashed border-neutral-light-border dark:border-neutral-dark-border rounded-2xl bg-neutral-light-bg/10">
                    <div className="w-12 h-12 bg-neutral-100 dark:bg-neutral-800 rounded-full flex items-center justify-center mx-auto mb-4">
                      <CreditCard className="w-6 h-6 text-neutral-300" />
                    </div>
                    <h4 className="text-sm font-bold text-neutral-light-heading dark:text-neutral-dark-heading uppercase tracking-wider mb-1">No Assets Linked</h4>
                    <p className="text-xs text-neutral-light-text/60 max-w-[200px] mx-auto leading-relaxed">This user has not initialized any system wallets or blockchain addresses.</p>
                  </div>
                )}
              </div>
            </div>
          </>
          )}

          {activeTab === 'kyc' && (
            <div className="space-y-8">
              <div className="bg-white dark:bg-neutral-dark-surface border border-neutral-light-border dark:border-neutral-dark-border rounded-xl shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-neutral-light-border dark:border-neutral-dark-border bg-neutral-light-bg/30 dark:bg-neutral-dark-bg/10 flex justify-between items-center">
                  <h3 className="text-sm font-bold text-neutral-light-heading dark:text-neutral-dark-heading uppercase tracking-wider">KYC Verification Dossier</h3>
                  {customer.kycStatus === KYCStatus.PENDING && (
                    <div className="flex gap-2">
                      <Button 
                        size="sm" 
                        variant="danger" 
                        onClick={() => setIsRejectModalOpen(true)} 
                        disabled={updating}
                        className="font-bold text-[10px] uppercase tracking-widest px-4 h-8"
                      >
                        Reject Application
                      </Button>
                      <Button 
                        size="sm" 
                        variant="primary" 
                        onClick={handleApproveKYC} 
                        disabled={updating}
                        className="font-bold text-[10px] uppercase tracking-widest px-4 h-8"
                      >
                        {updating ? 'Processing...' : 'Approve KYC'}
                      </Button>
                    </div>
                  )}
                </div>
                <div className="p-8">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                    {customer.kycDocuments.length > 0 ? customer.kycDocuments.map((doc, idx) => (
                      <div key={idx} className="border border-neutral-light-border dark:border-neutral-dark-border rounded-xl overflow-hidden group hover:border-brand-green/50 transition-all shadow-sm">
                        <div className="relative bg-neutral-100 dark:bg-neutral-800 aspect-[16/10] flex items-center justify-center overflow-hidden">
                          <div className="w-full h-full flex items-center justify-center bg-linear-to-br from-neutral-50 to-neutral-200 dark:from-neutral-800 dark:to-neutral-900 group-hover:scale-105 transition-transform duration-500">
                            <FileText className="w-16 h-14 text-neutral-300 dark:text-neutral-600" />
                          </div>
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-brand-green/10 transition-colors flex items-center justify-center">
                            <Button variant="secondary" size="sm" className="opacity-0 group-hover:opacity-100 transition-all transform translate-y-2 group-hover:translate-y-0 font-bold uppercase text-[10px] tracking-widest shadow-xl">Inspect Document</Button>
                          </div>
                        </div>
                        <div className="p-4 bg-white dark:bg-neutral-900 flex justify-between items-center border-t border-neutral-light-border dark:border-neutral-dark-border">
                          <div>
                            <p className="font-bold text-sm text-neutral-light-heading dark:text-neutral-dark-heading uppercase tracking-tight">{doc.type}</p>
                            <p className="text-[10px] font-bold text-neutral-light-text/40 uppercase tracking-widest mt-0.5">{new Date(doc.submittedAt).toLocaleDateString()}</p>
                          </div>
                          <span className={`inline-flex items-center px-2 py-1 rounded text-[10px] font-black uppercase tracking-tighter ${doc.status === 'verified' ? 'bg-green-500/10 text-green-600' : 'bg-yellow-500/10 text-yellow-600'}`}>
                            {doc.status}
                          </span>
                        </div>
                      </div>
                    )) : (
                      <div className="col-span-2 text-center py-16 px-4 bg-neutral-light-bg/10 rounded-2xl border-2 border-dashed border-neutral-light-border dark:border-neutral-dark-border">
                        <div className="w-16 h-16 bg-neutral-100 dark:bg-neutral-800 rounded-full flex items-center justify-center mx-auto mb-4">
                          <FileText className="w-8 h-8 text-neutral-300" />
                        </div>
                        <h4 className="text-sm font-bold text-neutral-light-heading dark:text-neutral-dark-heading uppercase tracking-wider mb-1">No Documents on File</h4>
                        <p className="text-xs text-neutral-light-text/60 max-w-[240px] mx-auto leading-relaxed">This entity has not submitted any legal identification or verification documents for review.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="bg-white dark:bg-neutral-dark-surface border border-neutral-light-border dark:border-neutral-dark-border rounded-xl shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-neutral-light-border dark:border-neutral-dark-border bg-neutral-light-bg/30 dark:bg-neutral-dark-bg/10 flex items-center gap-2">
                <Clock className="w-4 h-4 text-brand-green" />
                <h3 className="text-sm font-bold text-neutral-light-heading dark:text-neutral-dark-heading uppercase tracking-wider">Audit Trail & Event Log</h3>
              </div>
              <ul className="divide-y divide-neutral-light-border dark:divide-neutral-dark-border">
                {customer.auditLogs.length === 0 ? (
                  <li className="px-8 py-16 text-center">
                    <div className="w-12 h-12 bg-neutral-50 dark:bg-neutral-800/50 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Clock className="w-6 h-6 text-neutral-200" />
                    </div>
                    <p className="text-xs font-bold text-neutral-400 uppercase tracking-widest">No Security Events Recorded</p>
                  </li>
                ) : customer.auditLogs.map((log) => (
                  <li key={log.id} className="px-8 py-5 hover:bg-neutral-light-bg/20 dark:hover:bg-neutral-dark-bg/10 transition-colors group">
                    <div className="flex justify-between items-start">
                      <div className="flex gap-4">
                        <div className="mt-1">
                          {log.action.includes('REJECT') || log.action.includes('BLOCK') || log.action.includes('DELETE') ? 
                            <div className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center">
                              <XCircle className="w-4 h-4 text-red-500" />
                            </div> : 
                            <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center">
                              <CheckCircle className="w-4 h-4 text-brand-green" />
                            </div>
                          }
                        </div>
                        <div>
                          <p className="text-sm font-black text-neutral-light-heading dark:text-neutral-dark-heading uppercase tracking-tight group-hover:text-brand-green transition-colors">
                            {log.action.replace(/_/g, ' ')}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] font-bold text-neutral-light-text/40 uppercase tracking-widest">Operator:</span>
                            <span className="text-[10px] font-black text-neutral-light-text/70 uppercase">{log.adminId}</span>
                            {log.reason && (
                              <>
                                <span className="text-neutral-300 dark:text-neutral-700">|</span>
                                <span className="text-[10px] font-medium text-neutral-light-text italic">{log.reason}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col items-end">
                        <div className="text-[10px] font-black text-neutral-light-text/60 uppercase tracking-tighter tabular-nums">
                          {new Date(log.timestamp).toLocaleDateString()}
                        </div>
                        <div className="text-[10px] font-bold text-neutral-light-text/30 uppercase tracking-widest mt-0.5 tabular-nums">
                          {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Sidebar (Right 1/3) */}
        <div className="space-y-8">
          <div className="bg-white dark:bg-neutral-dark-surface border border-neutral-light-border dark:border-neutral-dark-border rounded-xl p-8 shadow-sm">
            <div className="flex items-center gap-2 mb-6">
              <ShieldAlert className="w-4 h-4 text-brand-green" />
              <h3 className="text-xs font-bold text-neutral-light-heading dark:text-neutral-dark-heading uppercase tracking-[0.2em]">Security Vitals</h3>
            </div>
            <div className="space-y-5">
              <div className="flex justify-between items-center group">
                <span className="text-[10px] font-bold text-neutral-light-text/50 uppercase tracking-widest group-hover:text-neutral-light-text transition-colors">Total Access</span>
                <span className="text-sm font-black text-neutral-light-heading dark:text-neutral-dark-heading tabular-nums">
                  {customer.loginAttempts ?? 0}
                </span>
              </div>
              <div className="flex justify-between items-center group">
                <span className="text-[10px] font-bold text-neutral-light-text/50 uppercase tracking-widest group-hover:text-neutral-light-text transition-colors">Failed Attempts</span>
                <span className={`text-sm font-black tabular-nums ${customer.failedLoginAttempts && customer.failedLoginAttempts > 0 ? 'text-red-600' : 'text-green-600'}`}>
                  {customer.failedLoginAttempts ?? 0}
                </span>
              </div>
              <div className="flex justify-between items-center group">
                <span className="text-[10px] font-bold text-neutral-light-text/50 uppercase tracking-widest group-hover:text-neutral-light-text transition-colors">Unique Source IPs</span>
                <span className="text-sm font-black text-neutral-light-heading dark:text-neutral-dark-heading tabular-nums">
                  {customer.uniqueLoginIPs ?? 0}
                </span>
              </div>
              <div className="pt-4 border-t border-neutral-light-border/50 dark:border-neutral-dark-border/50">
                <div className="text-[10px] font-bold text-neutral-light-text/40 uppercase tracking-widest mb-1.5">Last Known Endpoint</div>
                <div className="flex items-center gap-2 font-mono text-[11px] font-black text-neutral-light-heading dark:text-neutral-dark-heading bg-neutral-light-bg/50 dark:bg-neutral-dark-bg/20 p-2 rounded-lg border border-neutral-light-border/50">
                  <div className="w-1.5 h-1.5 rounded-full bg-brand-green animate-pulse"></div>
                  {customer.lastLoginIP || 'NO_RECORD'}
                </div>
              </div>

              <div className="pt-4 border-t border-neutral-light-border/50 dark:border-neutral-dark-border/50">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-[10px] font-bold text-neutral-light-text/40 uppercase tracking-widest">Known Devices</div>
                  <div className="text-[10px] font-black text-neutral-light-text/50 tabular-nums">
                    {(customer.devices || []).length}
                  </div>
                </div>
                {(customer.devices || []).length === 0 ? (
                  <div className="text-xs text-neutral-light-text/60 dark:text-neutral-dark-text/60">
                    No device records yet.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {(customer.devices || []).slice(0, 5).map((d) => (
                      <div
                        key={d.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-neutral-light-border/50 dark:border-neutral-dark-border/50 bg-neutral-light-bg/30 dark:bg-neutral-dark-bg/10 p-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <Smartphone className="w-3.5 h-3.5 text-neutral-light-text/60" />
                            <div className="text-xs font-black text-neutral-light-heading dark:text-neutral-dark-heading truncate">
                              {d.device_name || 'Unknown device'}
                            </div>
                          </div>
                          <div className="mt-1 text-[10px] font-mono text-neutral-light-text/50 truncate">
                            {d.ip_address || 'IP:N/A'} {d.country_code ? `• ${d.country_code}` : ''}
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded ${d.is_trusted ? 'bg-green-500/10 text-green-600' : 'bg-yellow-500/10 text-yellow-600'}`}>
                            {d.is_trusted ? 'trusted' : 'untrusted'}
                          </span>
                          <span className="text-[10px] font-bold text-neutral-light-text/40 tabular-nums">
                            {d.last_seen_at ? new Date(d.last_seen_at).toLocaleDateString() : '—'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="mt-8">
              <Button variant="outline" className="w-full text-[10px] font-black uppercase tracking-[0.2em] h-[42px] border-neutral-light-border hover:bg-neutral-50 dark:border-neutral-dark-border dark:hover:bg-neutral-800" size="sm">Initiate Security Audit</Button>
            </div>
          </div>

          <div className="bg-brand-green/5 dark:bg-brand-green/10 border border-brand-green/20 rounded-xl p-6 relative overflow-hidden">
            <div className="absolute -right-4 -bottom-4 opacity-5 pointer-events-none">
              <ShieldCheck className="w-24 h-24 text-brand-green" />
            </div>
            <div className="flex items-start relative z-10">
              <div className="shrink-0 mt-0.5">
                <AlertTriangle className="h-4 w-4 text-brand-green" aria-hidden="true" />
              </div>
              <div className="ml-3">
                <h3 className="text-[10px] font-black text-brand-green uppercase tracking-[0.2em]">Compliance Assessment</h3>
                <div className="mt-2 text-xs font-medium text-neutral-light-text/80 dark:text-neutral-dark-text/80 leading-relaxed">
                  <p>Entity passed automated AML/KYC checks. Velocity monitoring active for first 30 days. No current restrictions applied.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <Modal
        isOpen={isRejectModalOpen}
        onClose={() => setIsRejectModalOpen(false)}
        title="Reject KYC Application"
        type="danger"
        backdropBlur={false}
        footer={
          <div className="flex gap-3 w-full">
            <Button variant="danger" className="flex-1 font-bold uppercase text-xs tracking-widest h-11" onClick={handleRejectKYC} disabled={!reason || updating}>
              {updating ? 'Syncing...' : 'Reject Application'}
            </Button>
            <Button variant="ghost" className="font-bold uppercase text-xs tracking-widest" onClick={() => setIsRejectModalOpen(false)}>Cancel</Button>
          </div>
        }
      >
        <div className="space-y-4">
          <p className="text-sm font-medium text-neutral-light-text leading-relaxed">Please provide a mandatory reason for rejecting this KYC application. This action is irreversible and will notify the user immediately.</p>
          <textarea
            className="w-full border border-neutral-light-border dark:border-neutral-dark-border rounded-xl p-4 bg-neutral-light-bg/30 dark:bg-neutral-dark-bg/20 text-neutral-light-heading dark:text-neutral-dark-heading focus:ring-2 focus:ring-red-500/20 focus:border-red-500 outline-none transition-all text-sm font-medium"
            rows={4}
            placeholder="e.g., ID document expired or image quality too low..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
      </Modal>

    </div>
  );
};
