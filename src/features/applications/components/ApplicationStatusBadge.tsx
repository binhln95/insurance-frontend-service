import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { APPLICATION_STATUS_LABELS } from '../labels'
import type { ApplicationStatus } from '../types'

const STATUS_CLASSES: Record<ApplicationStatus, string> = {
  DRAFT: 'border-transparent bg-muted text-muted-foreground',
  SUBMITTED: 'border-transparent bg-sky-500/15 text-sky-700 dark:text-sky-300',
  UNDER_REVIEW: 'border-transparent bg-indigo-500/15 text-indigo-700 dark:text-indigo-300',
  MORE_INFORMATION_REQUIRED: 'border-transparent bg-amber-500/15 text-amber-700 dark:text-amber-300',
  APPROVED: 'border-transparent bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  REJECTED: 'border-transparent bg-red-500/15 text-red-700 dark:text-red-300',
  WITHDRAWN: 'border-transparent bg-muted text-muted-foreground line-through decoration-1',
}

export function ApplicationStatusBadge({ status, className }: { status: ApplicationStatus; className?: string }) {
  return (
    <Badge variant="outline" className={cn(STATUS_CLASSES[status], className)}>
      {APPLICATION_STATUS_LABELS[status]}
    </Badge>
  )
}
