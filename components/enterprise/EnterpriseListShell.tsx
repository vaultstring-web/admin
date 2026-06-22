import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

type OverviewItem = {
  label: string
  value: string | number
  hint?: string
}

type EnterpriseListShellProps = {
  overview?: OverviewItem[]
  toolbar?: React.ReactNode
  table: React.ReactNode
  footer?: React.ReactNode
  className?: string
}

/** Shared enterprise list shell: overview, toolbar, sticky table region, footer. */
export function EnterpriseListShell({
  overview,
  toolbar,
  table,
  footer,
  className,
}: EnterpriseListShellProps) {
  return (
    <Card className={cn("shadow-none", className)}>
      <CardContent className="space-y-4 p-4">
        {overview && overview.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {overview.map((item) => (
              <div key={item.label} className="vs-stat-card">
                <div className="text-xs text-muted-foreground">{item.label}</div>
                <div className="text-2xl font-semibold tabular-nums">{item.value}</div>
                {item.hint ? <div className="text-[11px] text-muted-foreground">{item.hint}</div> : null}
              </div>
            ))}
          </div>
        ) : null}
        {toolbar}
        <div className="vs-table-shell overflow-auto">{table}</div>
        {footer ? <div className="pt-1">{footer}</div> : null}
      </CardContent>
    </Card>
  )
}
