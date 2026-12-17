import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { DELIVERY_STATUS_LABELS, NOTIFICATION_STATUS_LABELS, TEMPLATE_STATUS_LABELS } from '../labels'
import type { DeliveryStatus, NotificationStatus, TemplateStatus } from '../types'

const MUTED = 'border-transparent bg-muted text-muted-foreground'
const SKY = 'border-transparent bg-sky-500/15 text-sky-700 dark:text-sky-300'
const AMBER = 'border-transparent bg-amber-500/15 text-amber-700 dark:text-amber-300'
const GREEN = 'border-transparent bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
const RED = 'border-transparent bg-red-500/15 text-red-700 dark:text-red-300'

const STATUS_CLASSES: Record<NotificationStatus, string> = {
  PENDING: AMBER,
  PROCESSING: SKY,
  SENT: SKY,
  DELIVERED: GREEN,
  FAILED: RED,
  CANCELLED: cn(MUTED, 'line-through decoration-1'),
}

const DELIVERY_CLASSES: Record<DeliveryStatus, string> = {
  ACCEPTED: SKY,
  DELIVERED: GREEN,
  TRANSIENT_FAILURE: AMBER,
  PERMANENT_FAILURE: RED,
}

export function NotificationStatusBadge({ status }: { status: NotificationStatus }) {
  return (
    <Badge variant="outline" className={STATUS_CLASSES[status]}>
      {NOTIFICATION_STATUS_LABELS[status]}
    </Badge>
  )
}

export function DeliveryStatusBadge({ status }: { status: DeliveryStatus }) {
  return (
    <Badge variant="outline" className={DELIVERY_CLASSES[status]}>
      {DELIVERY_STATUS_LABELS[status]}
    </Badge>
  )
}

export function TemplateStatusBadge({ status }: { status: TemplateStatus }) {
  return (
    <Badge variant="outline" className={status === 'ACTIVE' ? GREEN : MUTED}>
      {TEMPLATE_STATUS_LABELS[status]}
    </Badge>
  )
}
