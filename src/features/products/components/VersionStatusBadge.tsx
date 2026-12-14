import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { VERSION_STATUS_LABELS } from '../labels'
import type { ProductVersionStatus } from '../types'

const STATUS_CLASSES: Record<ProductVersionStatus, string> = {
  DRAFT: 'border-transparent bg-muted text-muted-foreground',
  PENDING_APPROVAL: 'border-transparent bg-amber-500/15 text-amber-700 dark:text-amber-300',
  APPROVED: 'border-transparent bg-sky-500/15 text-sky-700 dark:text-sky-300',
  ACTIVE: 'border-transparent bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  SUSPENDED: 'border-transparent bg-orange-500/15 text-orange-700 dark:text-orange-300',
  RETIRED: 'border-transparent bg-muted text-muted-foreground line-through decoration-1',
}

export function VersionStatusBadge({
  status,
  className,
}: {
  status: ProductVersionStatus
  className?: string
}) {
  return (
    <Badge variant="outline" className={cn(STATUS_CLASSES[status], className)}>
      {VERSION_STATUS_LABELS[status]}
    </Badge>
  )
}
