import { cn } from '@/lib/utils'
import type { LucideIcon } from 'lucide-react'

type EmptyStateProps = {
  icon: LucideIcon
  title: string
  description?: string
  action?: React.ReactNode
  className?: string
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div className={cn('vs-empty-state', className)} role="status">
      <div className="vs-empty-state-icon" aria-hidden>
        <Icon className="h-5 w-5" />
      </div>
      <div className="vs-empty-state-body">
        <p className="vs-empty-state-title">{title}</p>
        {description ? (
          <p className="vs-empty-state-description">{description}</p>
        ) : null}
      </div>
      {action ? <div className="vs-empty-state-action">{action}</div> : null}
    </div>
  )
}
