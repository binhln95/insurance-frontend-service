import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { CUSTOMER_STATUS_LABELS } from '../labels'
import type { CustomerStatus } from '../types'

const STATUS_CLASSES: Record<CustomerStatus, string> = {
  ACTIVE: 'border-transparent bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  REGISTERED: 'border-transparent bg-amber-500/15 text-amber-700 dark:text-amber-300',
  INACTIVE: 'border-transparent bg-muted text-muted-foreground',
}

export function CustomerStatusBadge({
  status,
  className,
}: {
  status: CustomerStatus
  className?: string
}) {
  return (
    <Badge variant="outline" className={cn(STATUS_CLASSES[status], className)}>
      {CUSTOMER_STATUS_LABELS[status]}
    </Badge>
  )
}
