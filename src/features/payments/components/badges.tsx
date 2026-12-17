import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { ATTEMPT_STATUS_LABELS, PAYMENT_STATUS_LABELS, REFUND_STATUS_LABELS } from '../labels'
import type { PaymentAttemptStatus, PaymentStatus, RefundStatus } from '../types'

const MUTED = 'border-transparent bg-muted text-muted-foreground'
const SKY = 'border-transparent bg-sky-500/15 text-sky-700 dark:text-sky-300'
const INDIGO = 'border-transparent bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
const AMBER = 'border-transparent bg-amber-500/15 text-amber-700 dark:text-amber-300'
const GREEN = 'border-transparent bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
const TEAL = 'border-transparent bg-teal-500/15 text-teal-700 dark:text-teal-300'
const RED = 'border-transparent bg-red-500/15 text-red-700 dark:text-red-300'

const PAYMENT_CLASSES: Record<PaymentStatus, string> = {
  PENDING: AMBER,
  PROCESSING: INDIGO,
  SUCCEEDED: GREEN,
  PARTIALLY_REFUNDED: TEAL,
  REFUNDED: MUTED,
  FAILED: RED,
  CANCELLED: cn(MUTED, 'line-through decoration-1'),
  EXPIRED: MUTED,
}

const ATTEMPT_CLASSES: Record<PaymentAttemptStatus, string> = {
  CREATED: SKY,
  REQUIRES_CUSTOMER_ACTION: AMBER,
  PROCESSING: INDIGO,
  SUCCEEDED: GREEN,
  FAILED: RED,
  CANCELLED: MUTED,
  EXPIRED: MUTED,
}

const REFUND_CLASSES: Record<RefundStatus, string> = {
  PENDING: AMBER,
  SUCCEEDED: GREEN,
  FAILED: RED,
}

export function PaymentStatusBadge({ status, className }: { status: PaymentStatus; className?: string }) {
  return (
    <Badge variant="outline" className={cn(PAYMENT_CLASSES[status], className)}>
      {PAYMENT_STATUS_LABELS[status]}
    </Badge>
  )
}

export function AttemptStatusBadge({ status }: { status: PaymentAttemptStatus }) {
  return (
    <Badge variant="outline" className={ATTEMPT_CLASSES[status]}>
      {ATTEMPT_STATUS_LABELS[status]}
    </Badge>
  )
}

export function RefundStatusBadge({ status }: { status: RefundStatus }) {
  return (
    <Badge variant="outline" className={REFUND_CLASSES[status]}>
      {REFUND_STATUS_LABELS[status]}
    </Badge>
  )
}
