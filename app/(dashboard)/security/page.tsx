"use client"

import { useEffect, useMemo, useState } from "react"
import { SecurityOverview } from "@/components/security/SecurityOverview"
import { SecurityEventsTable } from "@/components/security/SecurityEventsTable"
import { ActiveBlocklist } from "@/components/security/ActiveBlocklist"
import { Button } from "@/components/ui/button"
import { DebouncedSearchInput } from "@/components/enterprise/DebouncedSearchInput"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RefreshCcw, Shield } from "lucide-react"
import { SecurityService } from "@/services/security"
import { SecurityEvent, BlocklistEntry, SystemHealthMetric, RiskConfig, RiskStatus, RiskUsageMetrics } from "@/components/security/types"
import { MonitoringLayout } from "@/components/monitoring/MonitoringLayout"
import { DetailDrawer } from "@/components/monitoring/DetailDrawer"
import { SecurityEventDetail } from "@/components/security/SecurityEventDetail"
import { RiskConfigPanel } from "@/components/security/RiskConfigPanel"
import { createCase } from "@/lib/api"
import { assertApiOk } from "@/lib/api"
import { linkOrCreateCaseAndAppendNote } from "@/lib/caseLinking"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { useAuth } from "@/contexts/AuthContext"
import { DEFAULT_DEBOUNCE_MS } from "@/hooks/useDebouncedSearch"

const DEFAULT_RISK_CONFIG: RiskConfig = {
  enable_circuit_breaker: false,
  max_daily_limit: 0,
  high_value_threshold: 0,
  max_velocity_per_hour: 0,
  max_velocity_per_day: 0,
  suspicious_location_alert: "",
  global_system_pause: false,
  admin_approval_threshold: 0,
  restricted_countries: [],
  enable_dispute_resolution: false,
}

function normalizeRiskConfig(input: RiskConfig | null | undefined): RiskConfig {
  if (!input) return { ...DEFAULT_RISK_CONFIG }
  return {
    ...DEFAULT_RISK_CONFIG,
    ...input,
    restricted_countries: Array.isArray(input.restricted_countries) ? input.restricted_countries : [],
  }
}

export default function SecurityPage() {
  const { can } = useAuth()
  const canWrite = can("security.write")
  const [events, setEvents] = useState<SecurityEvent[]>([])
  const [eventsPage, setEventsPage] = useState(1)
  const [eventsTotal, setEventsTotal] = useState(0)
  const eventsLimit = 10
  const [eventsSearch, setEventsSearch] = useState("")
  const [eventsUserId, setEventsUserId] = useState("")
  const [eventsIP, setEventsIP] = useState("")

  const eventsFilters = useMemo(() => {
    return {
      q: eventsSearch || undefined,
      user_id: eventsUserId || undefined,
      ip: eventsIP || undefined,
    }
  }, [eventsSearch, eventsUserId, eventsIP])

  const [blocklist, setBlocklist] = useState<BlocklistEntry[]>([])
  const [blocklistPage, setBlocklistPage] = useState(1)
  const blocklistLimit = 5

  const [health, setHealth] = useState<SystemHealthMetric[]>([])
  const [loading, setLoading] = useState(false)

  const [riskConfig, setRiskConfig] = useState<RiskConfig | null>(null)
  const [riskStatus, setRiskStatus] = useState<RiskStatus | null>(null)
  const [updatingRisk, setUpdatingRisk] = useState(false)

  const [localRiskConfig, setLocalRiskConfig] = useState<RiskConfig | null>(null)
  const [riskUsageMetrics, setRiskUsageMetrics] = useState<RiskUsageMetrics | null>(null)

  const [caseOpen, setCaseOpen] = useState(false)
  const [caseTitle, setCaseTitle] = useState("")
  const [casePriority, setCasePriority] = useState<'low' | 'medium' | 'high' | 'critical'>('medium')
  const [caseNote, setCaseNote] = useState("")
  const [caseEntityType, setCaseEntityType] = useState<'user' | 'ip'>('user')
  const [caseEntityId, setCaseEntityId] = useState("")
  const [creatingCase, setCreatingCase] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState<SecurityEvent | null>(null)
  const [eventDrawerOpen, setEventDrawerOpen] = useState(false)
  const [riskDrawerOpen, setRiskDrawerOpen] = useState(false)
  const [blocklistDrawerOpen, setBlocklistDrawerOpen] = useState(false)

  const refreshBlocklist = async () => {
    try {
      const blocklistRes = await SecurityService.getBlocklist()
      if (blocklistRes.data) setBlocklist(blocklistRes.data)
    } catch (err) {
      console.error("Failed to refresh blocklist", err)
    }
  }

  const fetchEvents = async (pageParam: number = eventsPage) => {
    try {
      const offset = (pageParam - 1) * eventsLimit
      const res = await SecurityService.getEvents(eventsLimit, offset, eventsFilters)
      if (res.data) {
        setEvents(res.data.events)
        setEventsTotal(res.data.total)
      }
    } catch {
      setEvents([])
      setEventsTotal(0)
    }
  }

  const updateEventStatus = async (id: string, status: string) => {
    try {
      if (!canWrite) {
        toast.error("Insufficient permissions to update security events")
        return
      }
      const res = await SecurityService.updateEventStatus(id, status)
      assertApiOk(res, "Failed to update event status")
      const ev = events.find((e) => e.id === id)
      const entityType = ev?.user_id ? 'user' : 'ip'
      const entityId = ev?.user_id || ev?.ip_address || ''
      if (entityId) {
        await linkOrCreateCaseAndAppendNote({
          entityType,
          entityId,
          title: `Security event status update: ${id}`,
          note: `Security event ${id} marked as "${status}".`,
          priority: 'high',
        })
      }
      await fetchEvents(1)
      setEventsPage(1)
    } catch (err) {
      console.error("Failed to update event status", err)
    }
  }

  const blockFromEvent = async (type: 'ip' | 'user', value: string, reason: string) => {
    try {
      if (!canWrite) {
        toast.error("Insufficient permissions to modify the blocklist")
        return
      }
      const res = await SecurityService.addToBlocklist({
        type,
        value,
        reason,
      })
      assertApiOk(res, "Failed to add to blocklist")
      await linkOrCreateCaseAndAppendNote({
        entityType: type,
        entityId: value,
        title: `Security blocklist action: ${type}`,
        note: `Added ${type} "${value}" to blocklist.${reason ? `\n\nReason: ${reason}` : ''}`,
        priority: 'critical',
      })
      await refreshBlocklist()
    } catch (err) {
      console.error("Failed to block entity", err)
    }
  }

  const addBlockEntry = async (payload: { type: BlocklistEntry["type"]; value: string; reason: string }) => {
    try {
      if (!canWrite) {
        toast.error("Insufficient permissions to add block entries")
        return
      }
      const res = await SecurityService.addToBlocklist(payload)
      assertApiOk(res, "Failed to add to blocklist")
      await refreshBlocklist()
      toast.success("Block entry added")
    } catch (err) {
      console.error("Failed to add block entry", err)
      toast.error("Failed to add block entry")
    }
  }

  const removeBlockEntry = async (id: string) => {
    try {
      if (!canWrite) {
        toast.error("Insufficient permissions to remove block entries")
        return
      }
      const res = await SecurityService.removeFromBlocklist(id)
      assertApiOk(res, "Failed to remove from blocklist")
      await refreshBlocklist()
      toast.success("Block entry removed")
    } catch (err) {
      console.error("Failed to remove block entry", err)
      toast.error("Failed to remove block entry")
    }
  }

  const openCaseFromEvent = (event: SecurityEvent) => {
    const userID = (event.user_id || '').trim()
    const ip = (event.ip_address || '').trim()
    const eventType = (event.event_type || event.type || 'security_event') as string

    if (userID) {
      setCaseEntityType('user')
      setCaseEntityId(userID)
    } else if (ip) {
      setCaseEntityType('ip')
      setCaseEntityId(ip)
    } else {
      // fallback: still let operator create a case, but require manual entity id
      setCaseEntityType('user')
      setCaseEntityId('')
    }

    setCaseTitle(`Security case: ${eventType.replace(/_/g, ' ')}`)
    setCasePriority(event.severity === 'critical' ? 'critical' : event.severity === 'high' ? 'high' : 'medium')
    setCaseNote(`Created from security event ${event.id}`)
    setCaseOpen(true)
  }

  const createCaseConfirm = async () => {
    if (!caseTitle.trim()) return
    if (!caseEntityId.trim()) return
    try {
      if (!canWrite) {
        toast.error("Insufficient permissions to create cases")
        return
      }
      setCreatingCase(true)
      const res = await createCase({
        title: caseTitle.trim(),
        description: `Created from Security Center`,
        priority: casePriority,
        entity_type: caseEntityType,
        entity_id: caseEntityId.trim(),
        note: caseNote.trim() || undefined,
      })
      assertApiOk(res, "Failed to create case")
      setCaseOpen(false)
      // refresh cases is separate screen; here we refresh events list so operator sees status changes if any
    } catch (err) {
      console.error("Failed to create case", err)
    } finally {
      setCreatingCase(false)
    }
  }

  const fetchStaticData = async () => {
    try {
      const [blocklistRes, healthRes, riskConfigRes, riskStatusRes, riskUsageRes] = await Promise.all([
        SecurityService.getBlocklist(),
        SecurityService.getSystemHealth(),
        SecurityService.getRiskConfig(),
        SecurityService.getRiskStatus(),
        SecurityService.getRiskUsageMetrics()
      ])

      if (blocklistRes.data) setBlocklist(blocklistRes.data)
      if (healthRes.data) setHealth(healthRes.data)
      if (riskConfigRes.data) {
        const normalized = normalizeRiskConfig(riskConfigRes.data)
        setRiskConfig(normalized)
        setLocalRiskConfig(normalized)
      }
      if (riskStatusRes.data) setRiskStatus(riskStatusRes.data)
      if (riskUsageRes.data) setRiskUsageMetrics(riskUsageRes.data)
    } catch {
      // keep UI quiet in local/dev if backend unavailable
    }
  }

  const fetchAllData = async () => {
    setLoading(true)
    await Promise.all([fetchEvents(), fetchStaticData()])
    setLoading(false)
  }

  const toggleGlobalPause = async () => {
    if (!riskStatus) return
    try {
      if (!canWrite) {
        toast.error("Insufficient permissions to update risk settings")
        return
      }
      setUpdatingRisk(true)
      const res = await SecurityService.updateRiskConfig({
        global_system_pause: !riskStatus.global_system_pause
      })
      const status = assertApiOk(res, "Failed to update risk config")
      if (status) {
        setRiskStatus(status)
        if (riskConfig) {
          setRiskConfig({
            ...riskConfig,
            global_system_pause: status.global_system_pause
          })
        }
      }
    } catch (err) {
      console.error("Failed to toggle global pause", err)
    } finally {
      setUpdatingRisk(false)
    }
  }

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const [eventsRes, blocklistRes, healthRes, riskConfigRes, riskStatusRes, riskUsageRes] = await Promise.all([
          SecurityService.getEvents(eventsLimit, 0, eventsFilters),
          SecurityService.getBlocklist(),
          SecurityService.getSystemHealth(),
          SecurityService.getRiskConfig(),
          SecurityService.getRiskStatus(),
          SecurityService.getRiskUsageMetrics()
        ])

        if (eventsRes.data) {
          setEvents(eventsRes.data.events)
          setEventsTotal(eventsRes.data.total)
        }
        if (blocklistRes.data) setBlocklist(blocklistRes.data)
        if (healthRes.data) setHealth(healthRes.data)
        if (riskConfigRes.data) {
          const normalized = normalizeRiskConfig(riskConfigRes.data)
          setRiskConfig(normalized)
          setLocalRiskConfig(normalized)
        }
        if (riskStatusRes.data) setRiskStatus(riskStatusRes.data)
        if (riskUsageRes.data) setRiskUsageMetrics(riskUsageRes.data)
      } catch {
        setEvents([])
        setEventsTotal(0)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [eventsFilters])

  // Debounced search/filter refresh
  useEffect(() => {
    const t = setTimeout(() => {
      setEventsPage(1)
      fetchEvents(1)
    }, DEFAULT_DEBOUNCE_MS)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventsFilters])

  // Client-side pagination for blocklist
  const paginatedBlocklist = blocklist.slice(
    (blocklistPage - 1) * blocklistLimit,
    blocklistPage * blocklistLimit
  )

  return (
    <>
    <MonitoringLayout
      breadcrumbs={[
        { label: "Admin", href: "/" },
        { label: "Security" },
      ]}
      title="Security center"
      subtitle="High-risk events, investigation, and blocklist controls."
      headerActions={
        <>
          <Button variant="outline" size="sm" onClick={fetchAllData} disabled={loading}>
            <RefreshCcw className={`mr-1.5 h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          {riskStatus && (
            <Button
              size="sm"
              variant={riskStatus.global_system_pause ? "destructive" : "secondary"}
              onClick={toggleGlobalPause}
              disabled={updatingRisk || !canWrite}
            >
              <Shield className="mr-1.5 h-3.5 w-3.5" />
              {riskStatus.global_system_pause ? "Resume processing" : "Pause processing"}
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={() => setRiskDrawerOpen(true)}>
            Risk settings
          </Button>
          <Button size="sm" variant="outline" onClick={() => setBlocklistDrawerOpen(true)}>
            Blocklist ({blocklist.length})
          </Button>
        </>
      }
      filters={
        <>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => {
              setEventsSearch("brute_force")
              setEventsUserId("")
              setEventsIP("")
              setEventsPage(1)
            }}
          >
            Brute force
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => {
              setEventsSearch("velocity")
              setEventsUserId("")
              setEventsIP("")
              setEventsPage(1)
            }}
          >
            Velocity hits
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => {
              setEventsSearch("risk_block")
              setEventsUserId("")
              setEventsIP("")
              setEventsPage(1)
            }}
          >
            Risk blocks
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => {
              setEventsSearch("blockchain_mismatch")
              setEventsUserId("")
              setEventsIP("")
              setEventsPage(1)
            }}
          >
            Chain mismatch
          </Button>
          <DebouncedSearchInput
            id="eventsSearch"
            value={eventsSearch}
            onDebouncedChange={(value) => { setEventsSearch(value); setEventsPage(1) }}
            placeholder="Search events…"
            className="h-8 w-[160px]"
          />
          <Input
            id="eventsUser"
            value={eventsUserId}
            onChange={(e) => { setEventsUserId(e.target.value); setEventsPage(1) }}
            placeholder="User ID"
            className="h-8 w-[140px]"
          />
          <Input
            id="eventsIP"
            value={eventsIP}
            onChange={(e) => { setEventsIP(e.target.value); setEventsPage(1) }}
            placeholder="IP address"
            className="h-8 w-[140px]"
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              setEventsSearch("")
              setEventsUserId("")
              setEventsIP("")
              setEventsPage(1)
            }}
          >
            Clear
          </Button>
        </>
      }
    >
      <SecurityOverview metrics={health} />

      <SecurityEventsTable 
        events={events} 
        page={eventsPage}
        total={eventsTotal}
        limit={eventsLimit}
        search={eventsSearch}
        onSearchChange={setEventsSearch}
        onUpdateStatus={canWrite ? updateEventStatus : undefined}
        onBlock={canWrite ? blockFromEvent : undefined}
        onCreateCase={canWrite ? openCaseFromEvent : undefined}
        onSelectEvent={(event) => {
          setSelectedEvent(event)
          setEventDrawerOpen(true)
        }}
        onSelectTarget={(t) => {
          if (t.user_id) setEventsUserId(t.user_id)
          if (t.ip) setEventsIP(t.ip)
          setEventsPage(1)
        }}
        onPageChange={(page) => {
          setEventsPage(page)
          fetchEvents(page)
        }}
      />

      <Dialog open={caseOpen} onOpenChange={setCaseOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Create case</DialogTitle>
            <DialogDescription>
              Create an investigation case linked to this security event target (user or IP).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="secCaseTitle">Title</Label>
              <Input id="secCaseTitle" value={caseTitle} onChange={(e) => setCaseTitle(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="secCasePriority">Priority</Label>
              <Input
                id="secCasePriority"
                value={casePriority}
                onChange={(e) => setCasePriority(e.target.value as typeof casePriority)}
                placeholder="low / medium / high / critical"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="secCaseEntity">Target ({caseEntityType})</Label>
              <Input
                id="secCaseEntity"
                value={caseEntityId}
                onChange={(e) => setCaseEntityId(e.target.value)}
                placeholder={caseEntityType === 'ip' ? 'e.g. 203.0.113.10' : 'user UUID'}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="secCaseNote">Initial note (optional)</Label>
              <Textarea id="secCaseNote" value={caseNote} onChange={(e) => setCaseNote(e.target.value)} />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setCaseOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={createCaseConfirm}
              disabled={creatingCase || !caseTitle.trim() || !caseEntityId.trim()}
            >
              Create case
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MonitoringLayout>

    <DetailDrawer
      open={eventDrawerOpen}
      onOpenChange={(open) => {
        setEventDrawerOpen(open)
        if (!open) setSelectedEvent(null)
      }}
      title="Security event"
      description={selectedEvent ? String(selectedEvent.event_type || selectedEvent.type || selectedEvent.id) : undefined}
    >
      {selectedEvent ? (
        <SecurityEventDetail
          event={selectedEvent}
          canWrite={canWrite}
          onUpdateStatus={updateEventStatus}
          onBlock={blockFromEvent}
          onCreateCase={openCaseFromEvent}
        />
      ) : null}
    </DetailDrawer>

    <DetailDrawer
      open={riskDrawerOpen}
      onOpenChange={setRiskDrawerOpen}
      title="Risk policy"
      description="Thresholds, velocity limits, and usage metrics."
      widthClassName="sm:max-w-xl"
    >
      {localRiskConfig ? (
        <RiskConfigPanel
          config={localRiskConfig}
          usage={riskUsageMetrics}
          canWrite={canWrite}
          saving={updatingRisk}
          onChange={setLocalRiskConfig}
          onSave={async () => {
            if (!localRiskConfig || !canWrite) return
            try {
              setUpdatingRisk(true)
              const res = await SecurityService.updateRiskConfig({
                max_daily_limit: localRiskConfig.max_daily_limit,
                high_value_threshold: localRiskConfig.high_value_threshold,
                max_velocity_per_hour: localRiskConfig.max_velocity_per_hour,
                max_velocity_per_day: localRiskConfig.max_velocity_per_day,
                suspicious_location_alert: localRiskConfig.suspicious_location_alert,
                restricted_countries: localRiskConfig.restricted_countries,
                enable_dispute_resolution: localRiskConfig.enable_dispute_resolution,
              })
              if (assertApiOk(res, "Failed to save risk settings")) {
                await fetchStaticData()
                toast.success("Risk settings saved")
              }
            } catch (error) {
              console.error("Failed to update risk configuration", error)
              toast.error("Failed to save risk settings")
            } finally {
              setUpdatingRisk(false)
            }
          }}
        />
      ) : (
        <p className="text-sm text-muted-foreground">Risk configuration is unavailable. Verify backend risk endpoints.</p>
      )}
    </DetailDrawer>

    <DetailDrawer
      open={blocklistDrawerOpen}
      onOpenChange={setBlocklistDrawerOpen}
      title="Active blocklist"
      description="Blocked IPs and user IDs."
      widthClassName="sm:max-w-lg"
    >
      <ActiveBlocklist 
        entries={paginatedBlocklist} 
        page={blocklistPage}
        total={blocklist.length}
        limit={blocklistLimit}
        onPageChange={setBlocklistPage}
        onAddEntry={canWrite ? addBlockEntry : undefined}
        onRemoveEntry={canWrite ? removeBlockEntry : undefined}
      />
    </DetailDrawer>
    </>
  )
}
