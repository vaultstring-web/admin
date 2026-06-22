'use client'

import { useEffect, useMemo, useState } from "react"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ArrowRightLeft, RefreshCw } from "lucide-react"
import { API_BASE } from "@/lib/constants"
import { MonitoringLayout } from "@/components/monitoring/MonitoringLayout"
import { DetailDrawer } from "@/components/monitoring/DetailDrawer"
import { RecordDetailPanel } from "@/components/monitoring/RecordDetailPanel"
import { OpsDataTable, type OpsColumn } from "@/components/enterprise/OpsDataTable"
import { OpsTableCell } from "@/components/enterprise/OpsTableCell"
import { DataTableToolbar } from "@/components/enterprise/DataTableToolbar"
import { filterRowsByQuery } from "@/lib/tableUtils"

const AFRICAN_CURRENCIES = [
  "NGN", "ZAR", "KES", "GHS", "EGP", "MWK", "ZMW", "RWF", "UGX", "TZS",
  "MAD", "DZD", "TND", "LYD", "SDG", "ETB", "SOS", "ERN", "DJF", "AOA",
  "MZN", "BWP", "NAD", "SZL", "LSL", "SCR", "MUR", "MGA", "KMF", "CVE",
  "STN", "SLE", "LRD", "GMD", "GNF", "MRU", "XOF", "XAF", "CDF", "BIF",
  "SSP", "ZWL", "CNY", "USD", "EUR", "GBP"
].sort()

type ApiForexRate = {
  base_currency?: string;
  BaseCurrency?: string;
  target_currency?: string;
  TargetCurrency?: string;
  rate?: number | string;
  Rate?: number | string;
  buy_rate?: number | string;
  BuyRate?: number | string;
  sell_rate?: number | string;
  SellRate?: number | string;
  source?: string;
  Source?: string;
  valid_from?: string;
  ValidFrom?: string;
};

type ConversionResponse = {
  converted_amount?: number | string;
  fee_amount?: number | string | null;
  net_amount?: number | string | null;
  rate?: number | string;
  spread_pct?: number | string | null;
};

type ConversionState = {
  converted_amount: string;
  rate: string;
  fee_amount?: string;
  net_amount?: string;
  spread_pct?: string;
};

type FormattedRate = {
  pair: string;
  rate: string;
  buyRate: string;
  sellRate: string;
  source: string;
  time: string;
};

export default function ForexPage() {
  const [rates, setRates] = useState<ApiForexRate[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [amount, setAmount] = useState<string>("1000")
  const [from, setFrom] = useState<string>("MWK")
  const [to, setTo] = useState<string>("CNY")
  const [conversion, setConversion] = useState<ConversionState | null>(null)
  const [converting, setConverting] = useState(false)
  const [selectedRate, setSelectedRate] = useState<FormattedRate | null>(null)
  const [rateDrawerOpen, setRateDrawerOpen] = useState(false)
  const [calcDrawerOpen, setCalcDrawerOpen] = useState(false)
  const [rateSearch, setRateSearch] = useState('')

  useEffect(() => {
    const fetchRates = async () => {
      setLoading(true)
      setError(null)
      try {
        const res = await fetch(`${API_BASE}/forex/rates`, {
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
        })
        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          throw new Error(data.error || `Fetch failed (${res.status})`)
        }
        const data = await res.json()
        const apiRates = Array.isArray(data.rates) ? data.rates : []
        setRates(apiRates)
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Failed to load rates";
        setError(message)
        setRates([])
      } finally {
        setLoading(false)
      }
    }
    fetchRates()
  }, [])

  const handleRefresh = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`${API_BASE}/forex/rates`, {
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
      })
      const data = (await res.json()) as { rates?: ApiForexRate[] }
      const apiRates = Array.isArray(data.rates) ? data.rates : []
      setRates(apiRates)
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to refresh rates";
      setError(message)
      setRates([])
    } finally {
      setLoading(false)
    }
  }

  const handleConvert = async () => {
    setConverting(true)
    setError(null)
    setConversion(null)
    try {
      const amt = parseFloat(amount)
      const res = await fetch(`${API_BASE}/forex/calculate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: 'include',
        body: JSON.stringify({ amount: amt, from, to }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || `Conversion failed (${res.status})`)
      }
      const data = (await res.json()) as ConversionResponse
      const convAmt =
        typeof data.converted_amount === "number"
          ? data.converted_amount
          : parseFloat(String(data.converted_amount || 0))
      const feeAmtSource =
        typeof data.fee_amount === "number"
          ? data.fee_amount
          : data.fee_amount != null
          ? parseFloat(String(data.fee_amount))
          : undefined
      const rateStr =
        typeof data.rate === "string" ? data.rate : String(data.rate)
      const rateNum = parseFloat(rateStr)
      const feeAmtTarget =
        feeAmtSource != null && !isNaN(rateNum)
          ? feeAmtSource * rateNum
          : undefined
      const netAmtTarget =
        feeAmtTarget != null
          ? Math.max(convAmt - feeAmtTarget, 0)
          : typeof data.net_amount === "number"
          ? data.net_amount
          : data.net_amount != null
          ? parseFloat(String(data.net_amount))
          : undefined
      const nextConversion: ConversionState = {
        converted_amount: String(convAmt),
        rate: rateStr,
      }
      if (feeAmtTarget != null) {
        nextConversion.fee_amount = String(feeAmtTarget)
      }
      if (netAmtTarget != null) {
        nextConversion.net_amount = String(netAmtTarget)
      }
      if (data.spread_pct != null) {
        nextConversion.spread_pct = String(data.spread_pct)
      }
      setConversion(nextConversion)
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Conversion failed";
      setError(message)
    } finally {
      setConverting(false)
    }
  }

  const formattedRates = useMemo((): FormattedRate[] => {
    return rates.map((r) => {
      const base = r.base_currency || r.BaseCurrency
      const target = r.target_currency || r.TargetCurrency
      const rate = r.rate || r.Rate
      const buy = r.buy_rate || r.BuyRate
      const sell = r.sell_rate || r.SellRate
      const source = r.source || r.Source
      const ts = r.valid_from || r.ValidFrom
      return {
        pair: `${String(base)}→${String(target)}`,
        rate: typeof rate === "string" ? rate : String(rate),
        buyRate: typeof buy === "string" ? buy : String(buy),
        sellRate: typeof sell === "string" ? sell : String(sell),
        source: String(source || ""),
        time: ts ? new Date(ts).toLocaleString() : "",
      }
    })
  }, [rates])

  const visibleRates = useMemo(
    () =>
      filterRowsByQuery(formattedRates, rateSearch, (r) => [
        r.pair,
        r.source,
        r.rate,
        r.buyRate,
        r.sellRate,
      ]),
    [formattedRates, rateSearch]
  )

  const columns: OpsColumn<FormattedRate>[] = useMemo(
    () => [
      {
        id: 'pair',
        header: 'Pair',
        pin: 'left',
        width: 110,
        sortable: true,
        sortValue: (r) => r.pair,
        cell: (r) => (
          <OpsTableCell mono className="text-xs font-semibold whitespace-nowrap">
            {r.pair}
          </OpsTableCell>
        ),
        exportValue: (r) => r.pair,
      },
      {
        id: 'rate',
        header: 'Mid',
        width: 100,
        cell: (r) => <OpsTableCell mono className="text-xs whitespace-nowrap">{r.rate}</OpsTableCell>,
        exportValue: (r) => r.rate,
      },
      {
        id: 'buy',
        header: 'Buy',
        width: 100,
        cell: (r) => <OpsTableCell mono className="text-xs whitespace-nowrap">{r.buyRate}</OpsTableCell>,
        exportValue: (r) => r.buyRate,
      },
      {
        id: 'sell',
        header: 'Sell',
        width: 100,
        cell: (r) => <OpsTableCell mono className="text-xs whitespace-nowrap">{r.sellRate}</OpsTableCell>,
        exportValue: (r) => r.sellRate,
      },
      {
        id: 'source',
        header: 'Source',
        width: 100,
        cell: (r) => <OpsTableCell className="text-xs whitespace-nowrap">{r.source || '—'}</OpsTableCell>,
        exportValue: (r) => r.source,
      },
      {
        id: 'time',
        header: 'Updated',
        width: 150,
        pinRight: true,
        cell: (r) => (
          <OpsTableCell mono className="text-[11px] text-muted-foreground whitespace-nowrap">
            {r.time || '—'}
          </OpsTableCell>
        ),
        exportValue: (r) => r.time,
      },
    ],
    []
  )

  return (
    <>
      <MonitoringLayout
        breadcrumbs={[
          { label: "Admin", href: "/" },
          { label: "Forex" },
        ]}
        title="Forex rates"
        subtitle="Rate table overview — select a pair for spread detail or open the calculator."
      >
        <div className="flex flex-wrap gap-2 justify-end -mt-2 mb-2">
          <Button onClick={handleRefresh} disabled={loading} variant="outline" className="gap-2">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
          <Button variant="secondary" className="gap-2" onClick={() => setCalcDrawerOpen(true)}>
            <ArrowRightLeft className="h-4 w-4" />
            Conversion calculator
          </Button>
        </div>

        <Card className="p-4 space-y-3">
          <DataTableToolbar
            searchPlaceholder="Search pair, source, rate…"
            searchValue={rateSearch}
            onSearchChange={setRateSearch}
            resultSummary={`${visibleRates.length} rate pairs`}
          />
          {error ? (
            <p className="text-sm text-destructive">{error}</p>
          ) : null}
          <OpsDataTable
            storageKey="forex-rates-table"
            columns={columns}
            data={visibleRates}
            getRowKey={(r) => r.pair + r.time}
            onRowClick={(r) => {
              setSelectedRate(r)
              setRateDrawerOpen(true)
            }}
            loading={loading}
            defaultDense
            exportFilename="forex-rates"
            emptyMessage="No rates available"
            emptyDescription="Try adjusting your search or refresh the rate feed."
            virtualized={visibleRates.length > 40}
          />
          <p className="mt-2 text-center text-xs text-muted-foreground">Rates are indicative and include spread</p>
        </Card>
      </MonitoringLayout>

      <DetailDrawer
        open={rateDrawerOpen}
        onOpenChange={(open) => {
          setRateDrawerOpen(open)
          if (!open) setSelectedRate(null)
        }}
        title={selectedRate?.pair || "Rate pair"}
        description={selectedRate?.time}
      >
        {selectedRate ? (
          <RecordDetailPanel
            badges={[
              { label: selectedRate.source || 'Unknown source', variant: 'outline' },
              { label: selectedRate.pair || 'FX pair', variant: 'secondary' },
            ]}
            fields={[
              { label: 'Currency pair', value: selectedRate.pair },
              { label: 'Timestamp', value: selectedRate.time },
              { label: 'Mid rate', value: selectedRate.rate, mono: true },
              { label: 'Buy rate', value: selectedRate.buyRate, mono: true },
              { label: 'Sell rate', value: selectedRate.sellRate, mono: true },
              { label: 'Data source', value: selectedRate.source || '—' },
            ]}
          />
        ) : null}
      </DetailDrawer>

      <DetailDrawer
        open={calcDrawerOpen}
        onOpenChange={setCalcDrawerOpen}
        title="Conversion calculator"
        description="Indicative conversion with spread."
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3">
            <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount" />
            <Select value={from} onValueChange={setFrom}>
              <SelectTrigger><SelectValue placeholder="From" /></SelectTrigger>
              <SelectContent className="max-h-[300px]">
                {AFRICAN_CURRENCIES.map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={to} onValueChange={setTo}>
              <SelectTrigger><SelectValue placeholder="To" /></SelectTrigger>
              <SelectContent className="max-h-[300px]">
                {AFRICAN_CURRENCIES.map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={handleConvert} disabled={converting} className="gap-2">
              <ArrowRightLeft className="h-4 w-4" />
              Convert
            </Button>
          </div>
          {conversion && (
            <div className="text-sm space-y-1 rounded-lg border p-3">
              <div><span className="text-muted-foreground">Rate:</span> <span className="font-mono">{conversion.rate}</span></div>
              <div><span className="text-muted-foreground">Converted:</span> <span className="font-mono">{conversion.converted_amount} {to}</span></div>
              {conversion.fee_amount && (
                <div><span className="text-muted-foreground">Spread:</span> <span className="font-mono">{conversion.fee_amount} {to}</span></div>
              )}
              {conversion.net_amount && (
                <div><span className="text-muted-foreground">Net:</span> <span className="font-mono">{conversion.net_amount} {to}</span></div>
              )}
            </div>
          )}
          {!conversion && error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      </DetailDrawer>
    </>
  )
}
