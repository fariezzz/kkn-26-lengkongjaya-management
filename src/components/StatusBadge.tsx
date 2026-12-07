import { STATUS_TINJAUAN_META, type StatusTinjauan } from '../types/surat'

interface StatusBadgeProps {
  status: StatusTinjauan
  compact?: boolean
}

export function StatusBadge({ status, compact = false }: StatusBadgeProps) {
  const meta = STATUS_TINJAUAN_META[status] ?? STATUS_TINJAUAN_META.perlu_tinjauan

  return (
    <span className={`text-[13px] whitespace-nowrap ${meta.textClass}`}>
      {compact ? meta.shortLabel : meta.label}
    </span>
  )
}
