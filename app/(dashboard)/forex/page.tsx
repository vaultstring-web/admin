'use client'

import { useEffect, useMemo, useState } from "react"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ArrowRightLeft, RefreshCw } from "lucide-react"
import { API_BASE } from "@/lib/constants"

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

export default function ForexPage() {
  const [rates, setRates] = useState<ApiForexRate[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [amount, setAmount] = useState<string>("1000")
  const [from, setFrom] = useState<string>("MWK")
  const [to, setTo] = useState<string>("CNY")
  const [conversion, setConversion] = useState<{ converted_amount: string; rate: string } | null>(null)
  const [converting, setConverting] = useState(false)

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

  const formattedRates = useMemo(() => {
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Forex Rates</h1>
          <p className="mt-2 text-muted-foreground">Live foreign exchange rates and conversion</p>
        </div>
        <Button onClick={handleRefresh} disabled={loading} variant="outline" className="gap-2">
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      <Card className="p-4">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Pair</TableHead>
              <TableHead>Rate</TableHead>
              <TableHead>Buy</TableHead>
              <TableHead>Sell</TableHead>
              <TableHead>Source</TableHead>
              <TableHead>Updated</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {formattedRates.map((r, idx) => (
              <TableRow key={idx}>
                <TableCell className="font-mono">{r.pair}</TableCell>
                <TableCell className="font-mono">{r.rate}</TableCell>
                <TableCell className="font-mono">{r.buyRate}</TableCell>
                <TableCell className="font-mono">{r.sellRate}</TableCell>
                <TableCell>{r.source}</TableCell>
                <TableCell>{r.time}</TableCell>
              </TableRow>
            ))}
            {formattedRates.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground">
                  {loading ? "Loading..." : error ? error : "No rates available"}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
          <TableCaption>Rates are indicative and include spread</TableCaption>
        </Table>
      </Card>

      <Card className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <div className="md:col-span-2">
            <Input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Amount"
            />
          </div>
          <div>
            <Select value={from} onValueChange={setFrom}>
              <SelectTrigger>
                <SelectValue placeholder="From" />
              </SelectTrigger>
              <SelectContent className="max-h-[300px]">
                {AFRICAN_CURRENCIES.map(c => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Select value={to} onValueChange={setTo}>
              <SelectTrigger>
                <SelectValue placeholder="To" />
              </SelectTrigger>
              <SelectContent className="max-h-[300px]">
                {AFRICAN_CURRENCIES.map(c => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex">
            <Button onClick={handleConvert} disabled={converting} className="w-full gap-2">
              <ArrowRightLeft className="h-4 w-4" />
              Convert
            </Button>
          </div>
        </div>
        {conversion && (
          <div className="mt-3 text-sm space-y-1">
            <div><span className="text-muted-foreground">Rate:</span>{" "}
              <span className="font-mono">{conversion.rate}</span></div>
            <div><span className="text-muted-foreground">Converted Amount:</span>{" "}
              <span className="font-mono">{conversion.converted_amount} {to}</span></div>
            {conversion.fee_amount && (
              <div><span className="text-muted-foreground">FX Spread (Company Earnings):</span>{" "}
                <span className="font-mono">{conversion.fee_amount} {to}</span>
                {conversion.spread_pct && <span className="ml-2 text-xs text-muted-foreground">({conversion.spread_pct}%)</span>}
              </div>
            )}
            {conversion.net_amount && (
              <div><span className="text-muted-foreground">Recipient Gets (Net):</span>{" "}
                <span className="font-mono">{conversion.net_amount} {to}</span></div>
            )}
          </div>
        )}
        {!conversion && error && (
          <div className="mt-3 text-sm text-destructive">{error}</div>
        )}
      </Card>
    </div>
  )
}
