"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Activity, ShieldAlert, ShieldCheck, Lock } from "lucide-react"
import { SystemHealthMetric } from "./types"

interface SecurityOverviewProps {
  // Defensive: some backend payloads may not match expected shape.
  // We keep the prop loosely typed to prevent render-time crashes.
  metrics: SystemHealthMetric[] | unknown
}

export function SecurityOverview({ metrics }: SecurityOverviewProps) {
  const safeMetrics = (Array.isArray(metrics) ? metrics : []) as SystemHealthMetric[];

  if (!safeMetrics || safeMetrics.length === 0) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {['API Latency', 'Active Threats', 'Failed Logins (1h)', 'System Status'].map((label) => (
          <Card key={label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">{label}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">--</div>
              <p className="text-xs text-muted-foreground">No telemetry available yet</p>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  const getIcon = (metric: string) => {
    switch (metric) {
      case 'API Latency': return Activity;
      case 'Active Threats': return ShieldAlert;
      case 'Failed Logins (1h)': return Lock;
      default: return ShieldCheck;
    }
  }

  const getColor = (status: string) => {
    switch (status) {
      case 'critical': return 'text-red-500';
      case 'warning': return 'text-yellow-500';
      case 'healthy': return 'text-green-500';
      default: return 'text-muted-foreground';
    }
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {safeMetrics.map((metric, idx) => {
        const Icon = getIcon(metric.metric)
        return (
          <Card key={`${metric.metric || 'metric'}-${idx}`}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {metric.metric}
              </CardTitle>
              <Icon className={`h-4 w-4 ${getColor(metric.status)}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metric.value}</div>
              {metric.change && (
                <p className="text-xs text-muted-foreground">
                  {metric.change}
                </p>
              )}
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
