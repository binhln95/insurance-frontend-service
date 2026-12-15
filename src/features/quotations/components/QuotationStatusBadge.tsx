import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { QUOTATION_STATUS_LABELS } from '../labels'
import { isExpired } from '../rules'
import type { QuotationStatus } from '../types'

const STATUS_CLASSES: Record<QuotationStatus, string> = {
  DRAFT: 'border-transparent bg-muted text-muted-foreground',
  QUOTED: 'border-transparent bg-sky-500/15 text-sky-700 dark:text-sky-300',
  ACCEPTED: 'border-transparent bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  REJECTED: 'border-transparent bg-red-500/15 text-red-700 dark:text-red-300',
  EXPIRED: 'border-transparent bg-orange-500/15 text-orange-700 dark:text-orange-300',
  CANCELLED: 'border-transparent bg-muted text-muted-foreground line-through decoration-1',
}

/**
 * A QUOTED quotation past its expiry shows as Expired: the service only moves it to EXPIRED when
 * someone touches it, but it can no longer be accepted.
 */
export function QuotationStatusBadge({
  status,
  expiresAt,
  className,
}: {
  status: QuotationStatus
  expiresAt?: string
  className?: string
}) {
  const shown = status === 'QUOTED' && expiresAt && isExpired(expiresAt) ? 'EXPIRED' : status
  return (
    <Badge variant="outline" className={cn(STATUS_CLASSES[shown], className)}>
      {QUOTATION_STATUS_LABELS[shown]}
    </Badge>
  )
}
