import { cn } from "@/lib/utils"

const toneMap = {
  neutral: "bg-muted text-muted-foreground border-transparent",
  success: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 border-transparent",
  warning: "bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-400 border-transparent",
  danger: "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400 border-transparent",
  info: "bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400 border-transparent",
} as const

export type StatusChipTone = keyof typeof toneMap

type StatusChipProps = {
  label: string
  tone?: StatusChipTone
  className?: string
}

export function StatusChip({ label, tone = "neutral", className }: StatusChipProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize",
        toneMap[tone],
        className
      )}
    >
      {label}
    </span>
  )
}
