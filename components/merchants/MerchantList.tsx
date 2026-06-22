"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { DebouncedSearchInput } from "@/components/enterprise/DebouncedSearchInput";
import {
  Select,
  SelectTrigger,
  SelectItem,
  SelectValue,
  SelectContent,
  SelectGroup,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { OpsDataTable, type OpsColumn } from "@/components/enterprise/OpsDataTable";
import { OpsTableCell } from "@/components/enterprise/OpsTableCell";
import { UserIdentityCell } from "@/components/audit/UserIdentityCell";
import { formatAccountNumber } from "@/lib/activityInterpreter";
import { Badge } from "@/components/ui/badge";
import { SimplifiedMerchant } from "./constants";
// Define props interface
interface MerchantListProps {
  merchants?: SimplifiedMerchant[];
  onSelectMerchant?: (id: string) => void;
  page?: number;
  total?: number;
  limit?: number;
  onPageChange?: (page: number) => void;
  /** Server-side search — skips client text filter when provided */
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
}

// Default generate function (used if no merchants are provided)
// function makeMock(n = 24): SimplifiedMerchant[] {
//   const categories = ["Retail", "Services", "Food", "Travel", "SaaS"];
//   const statuses: SimplifiedMerchant["verificationStatus"][] = [
//     "pending",
//     "approved",
//     "rejected",
//   ];
//   const accounts: SimplifiedMerchant["accountStatus"][] = ["active", "suspended"];
// 
//   return Array.from({ length: n }).map((_, i) => ({
//     id: `M-${1000 + i}`,
//     businessName: `Merchant ${i + 1}`,
//     registrationDate: new Date(Date.now() - i * 86400000).toISOString().slice(0, 10),
//     verificationStatus: statuses[i % statuses.length],
//     accountStatus: accounts[i % accounts.length],
//     category: categories[i % categories.length],
//     contact: `contact+${i}@example.com`,
//     email: `contact+${i}@example.com`,
//     phone: `+1 (555) ${1000 + i.toString().padStart(4, '0')}`,
//     riskScore: (i * 13) % 100
//   }));
// }

export default function MerchantList({ 
  merchants, 
  onSelectMerchant,
  page: controlledPage,
  total: controlledTotal,
  limit: controlledLimit,
  onPageChange,
  searchQuery: controlledSearch,
  onSearchChange,
}: MerchantListProps = {}) {
  const router = useRouter();
  const [internalQuery, setInternalQuery] = useState("");
  const query = onSearchChange ? (controlledSearch ?? "") : internalQuery;
  const setQuery = onSearchChange ?? setInternalQuery;
  const [verificationFilter, setVerificationFilter] = useState<string>("all");
  const [accountFilter, setAccountFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  
  const isServerSide = onPageChange !== undefined;
  const [internalPage, setInternalPage] = useState(1);
  
  const page = isServerSide ? (controlledPage || 1) : internalPage;
  const setPage = (p: number | ((prev: number) => number)) => {
    if (isServerSide && onPageChange) {
      const newPage = typeof p === 'function' ? p(page) : p;
      onPageChange(newPage);
    } else {
      setInternalPage(p);
    }
  };
  
  const perPage = controlledLimit || 10;

  // Use provided merchants
  const data = useMemo(() => merchants || [], [merchants]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.filter((m) => {
      if (
        verificationFilter !== "all" &&
        m.verificationStatus !== verificationFilter
      )
        return false;
      if (accountFilter !== "all" && m.accountStatus !== accountFilter)
        return false;
      if (categoryFilter !== "all" && m.category !== categoryFilter)
        return false;
      if (!q || isServerSide) return true;
      return (
        m.businessName.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        m.contact.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q)
      );
    });
  }, [data, query, verificationFilter, accountFilter, categoryFilter, isServerSide]);

  const total = isServerSide ? (controlledTotal || 0) : filtered.length;
  const visible = isServerSide ? filtered : filtered.slice((page - 1) * perPage, page * perPage);

  const handleViewMerchant = (id: string) => {
    if (onSelectMerchant) {
      onSelectMerchant(id);
    } else {
      router.push(`/dashboard/merchants/${id}`);
    }
  };

  const columns: OpsColumn<SimplifiedMerchant>[] = useMemo(
    () => [
      {
        id: 'merchant',
        header: 'Merchant',
        pin: 'left',
        width: 220,
        cell: (m) => (
          <UserIdentityCell
            identity={{
              userId: m.id,
              fullName: m.businessName,
              email: m.email,
              phone: m.phone,
              accountNumber: formatAccountNumber(m.id),
            }}
            compact
          />
        ),
        exportValue: (m) => m.businessName,
      },
      {
        id: 'category',
        header: 'Category',
        width: 100,
        cell: (m) => <OpsTableCell className="text-xs whitespace-nowrap">{m.category}</OpsTableCell>,
        exportValue: (m) => m.category,
      },
      {
        id: 'registered',
        header: 'Registered',
        width: 100,
        cell: (m) => <OpsTableCell mono className="text-[11px] whitespace-nowrap">{m.registrationDate}</OpsTableCell>,
        exportValue: (m) => m.registrationDate,
      },
      {
        id: 'verification',
        header: 'KYC',
        width: 100,
        cell: (m) => (
          <Badge variant="outline" className="text-[10px] capitalize whitespace-nowrap">
            {m.verificationStatus}
          </Badge>
        ),
        exportValue: (m) => m.verificationStatus,
      },
      {
        id: 'account',
        header: 'Account',
        width: 90,
        cell: (m) => (
          <Badge variant={m.accountStatus === 'active' ? 'default' : 'secondary'} className="text-[10px] capitalize whitespace-nowrap">
            {m.accountStatus}
          </Badge>
        ),
        exportValue: (m) => m.accountStatus,
      },
      {
        id: 'risk',
        header: 'Risk',
        width: 60,
        cell: (m) => <OpsTableCell mono className="text-xs whitespace-nowrap">{m.riskScore}</OpsTableCell>,
        exportValue: (m) => m.riskScore,
      },
      {
        id: 'actions',
        header: '',
        width: 70,
        pinRight: true,
        cell: (m) => (
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-[11px]"
            onClick={(e) => {
              e.stopPropagation();
              handleViewMerchant(m.id);
            }}
          >
            View
          </Button>
        ),
      },
    ],
    [onSelectMerchant, router]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">
          Merchant Management
        </h1>
        <p className="mt-2 text-muted-foreground">
          Manage merchant accounts, verifications, and settlements
        </p>
      </div>

      <Card className="p-4">
        <div className="flex gap-3 flex-col md:flex-row md:items-center md:justify-between">
          <div className="flex gap-2 w-full md:w-1/2">
            <DebouncedSearchInput
              aria-label="Search merchants"
              placeholder="Search by name, ID, email or phone"
              value={query}
              onDebouncedChange={(value) => {
                setQuery(value)
                setPage(1)
              }}
            />
            <Button
              variant="outline"
              onClick={() => {
                setQuery("");
                setVerificationFilter("all");
                setAccountFilter("all");
                setCategoryFilter("all");
                setPage(1);
              }}
            >
              Clear
            </Button>
          </div>

          <div className="flex gap-2 items-center">
            <Select
              value={verificationFilter}
              onValueChange={(v) => {
                setVerificationFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger
                size="sm"
                aria-label="Filter by verification status"
              >
                <SelectValue>
                  {verificationFilter === "all"
                    ? "Verification: All"
                    : `Verification: ${verificationFilter}`}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>

            <Select
              value={accountFilter}
              onValueChange={(v) => {
                setAccountFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger size="sm" aria-label="Filter by account status">
                <SelectValue>
                  {accountFilter === "all"
                    ? "Account: All"
                    : `Account: ${accountFilter}`}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="suspended">Suspended</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>

            <Select
              value={categoryFilter}
              onValueChange={(v) => {
                setCategoryFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger size="sm" aria-label="Filter by category">
                <SelectValue>
                  {categoryFilter === "all"
                    ? "Category: All"
                    : `Category: ${categoryFilter}`}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="Retail">Retail</SelectItem>
                  <SelectItem value="Services">Services</SelectItem>
                  <SelectItem value="Food">Food</SelectItem>
                  <SelectItem value="Travel">Travel</SelectItem>
                  <SelectItem value="SaaS">SaaS</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="mt-4">
          <OpsDataTable
            storageKey="merchants-list-table"
            columns={columns}
            data={visible}
            getRowKey={(m) => m.id}
            onRowClick={(m) => handleViewMerchant(m.id)}
            pageSize={perPage}
            page={page}
            onPageChange={(p) => setPage(p)}
            totalRows={total}
            defaultDense
            exportFilename="merchants"
          />
        </div>
      </Card>
    </div>
  );
}
