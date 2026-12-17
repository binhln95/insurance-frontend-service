import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { ENDORSEMENT_STATUS_LABELS, POLICY_STATUS_LABELS, RENEWAL_STATUS_LABELS } from '../labels'
import type { EndorsementStatus, PolicyStatus, RenewalStatus } from '../types'

const MUTED = 'border-transparent bg-muted text-muted-foreground'
const SKY = 'border-transparent bg-sky-500/15 text-sky-700 dark:text-sky-300'
const AMBER = 'border-transparent bg-amber-500/15 text-amber-700 dark:text-amber-300'
const ORANGE = 'border-transparent bg-orange-500/15 text-orange-700 dark:text-orange-300'
const GREEN = 'border-transparent bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
const RED = 'border-transparent bg-red-500/15 text-red-700 dark:text-red-300'

const STATUS_CLASSES: Record<PolicyStatus, string> = {
  PENDING_ISSUANCE: MUTED,
  PENDING_PAYMENT: AMBER,
  PENDING_ACTIVATION: SKY,
  ACTIVE: GREEN,
  SUSPENDED: ORANGE,
  LAPSED: RED,
  CANCELLED: cn(MUTED, 'line-through decoration-1'),
  EXPIRED: MUTED,
  REJECTED: RED,
}

const ENDORSEMENT_CLASSES: Record<EndorsementStatus, string> = {
  PENDING_APPROVAL: AMBER,
  APPROVED: GREEN,
  REJECTED: RED,
}

const RENEWAL_CLASSES: Record<RenewalStatus, string> = {
  OFFERED: SKY,
  COMPLETED: GREEN,
  DECLINED: MUTED,
}

export function PolicyStatusBadge({ status, className }: { status: PolicyStatus; className?: string }) {
  return (
    <Badge variant="outline" className={cn(STATUS_CLASSES[status], className)}>
      {POLICY_STATUS_LABELS[status]}
    </Badge>
  )
}

export function EndorsementStatusBadge({ status, className }: { status: EndorsementStatus; className?: string }) {
  return (
    <Badge variant="outline" className={cn(ENDORSEMENT_CLASSES[status], className)}>
      {ENDORSEMENT_STATUS_LABELS[status]}
    </Badge>
  )
}

export function RenewalStatusBadge({ status, className }: { status: RenewalStatus; className?: string }) {
  return (
    <Badge variant="outline" className={cn(RENEWAL_CLASSES[status], className)}>
      {RENEWAL_STATUS_LABELS[status]}
    </Badge>
  )
}
