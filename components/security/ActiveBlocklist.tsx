"use client"

import React from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Trash2, ShieldBan } from "lucide-react"
import { BlocklistEntry } from "./types"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

interface ActiveBlocklistProps {
  entries: BlocklistEntry[]
  page?: number
  total?: number
  limit?: number
  onPageChange?: (page: number) => void
  onAddEntry?: (payload: { type: BlocklistEntry["type"]; value: string; reason: string }) => Promise<void>
  onRemoveEntry?: (id: string) => Promise<void>
}

export function ActiveBlocklist({ 
  entries,
  page = 1,
  total = 0,
  limit = 5,
  onPageChange,
  onAddEntry,
  onRemoveEntry,
}: ActiveBlocklistProps) {
  const totalPages = Math.ceil(total / limit)
  const [showAddForm, setShowAddForm] = React.useState(false)
  const [newType, setNewType] = React.useState<BlocklistEntry["type"]>("ip")
  const [newValue, setNewValue] = React.useState("")
  const [newReason, setNewReason] = React.useState("")
  const [adding, setAdding] = React.useState(false)

  const canSubmit = newValue.trim().length > 0 && newReason.trim().length > 0 && !!newType

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Active Blocklist</CardTitle>
            <CardDescription>
              Currently blocked IPs, emails, and devices.
            </CardDescription>
          </div>
          <Button
            size="sm"
            variant="destructive"
            onClick={() => setShowAddForm((v) => !v)}
            type="button"
          >
            <ShieldBan className="mr-2 h-4 w-4" />
            Add Block Entry
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {entries.length === 0 ? (
            <div className="text-center text-sm text-muted-foreground py-4">
              No active blocks.
            </div>
          ) : (
            entries.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between rounded-lg border p-4"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10">
                    <ShieldBan className="h-5 w-5 text-destructive" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-medium">{entry.value}</p>
                      <Badge variant="secondary" className="uppercase text-[10px]">
                        {entry.type}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Reason: {entry.reason}
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-muted-foreground hover:text-destructive"
                  type="button"
                  onClick={async () => {
                    if (!onRemoveEntry) return
                    if (!entry.id) return
                    const ok = window.confirm(`Remove block entry "${entry.value}"?`)
                    if (!ok) return
                    try {
                      await onRemoveEntry(entry.id)
                    } catch (err) {
                      console.error("Failed to remove block entry", err)
                    }
                  }}
                  disabled={!onRemoveEntry}
                  aria-label="Remove block entry"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))
          )}

          {onPageChange && total > 0 && (
            <div className="flex items-center justify-center pt-2">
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
                        if (page < totalPages) onPageChange(page + 1);
                      }}
                      className={page >= totalPages ? 'pointer-events-none opacity-50' : ''}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}

          {showAddForm && (
            <div className="space-y-3 pt-2 border-t">
              <div className="space-y-1">
                <Label htmlFor="blocklist-type">Type</Label>
                <select
                  id="blocklist-type"
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as BlocklistEntry["type"])}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs"
                >
                  <option value="ip">ip</option>
                  <option value="email">email</option>
                  <option value="device">device</option>
                  <option value="wallet">wallet</option>
                  <option value="user">user</option>
                </select>
                {/* Keep this simple: the backend expects a limited enum; UI can be expanded later. */}
              </div>

              <div className="space-y-1">
                <Label htmlFor="blocklist-value">Value</Label>
                <Input
                  id="blocklist-value"
                  value={newValue}
                  onChange={(e) => setNewValue(e.target.value)}
                  placeholder="e.g. 203.0.113.10"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="blocklist-reason">Reason</Label>
                <Input
                  id="blocklist-reason"
                  value={newReason}
                  onChange={(e) => setNewReason(e.target.value)}
                  placeholder="e.g. fraud investigation"
                />
              </div>

              <div className="flex items-center justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowAddForm(false)} disabled={adding}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={!onAddEntry || adding || !canSubmit}
                  onClick={async () => {
                    if (!onAddEntry) return
                    setAdding(true)
                    try {
                      await onAddEntry({ type: newType, value: newValue.trim(), reason: newReason.trim() })
                      setNewValue("")
                      setNewReason("")
                      setShowAddForm(false)
                    } catch (err) {
                      console.error("Failed to add block entry", err)
                    } finally {
                      setAdding(false)
                    }
                  }}
                >
                  {adding ? "Adding..." : "Add"}
                </Button>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
