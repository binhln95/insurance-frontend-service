import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { CLAIM_STATUS_LABELS, DOCUMENT_STATUS_LABELS, SETTLEMENT_STATUS_LABELS } from '../labels'
import type { ClaimStatus, DocumentVerificationStatus, SettlementStatus } from '../types'

const MUTED = 'border-transparent bg-muted text-muted-foreground'
const SKY = 'border-transparent bg-sky-500/15 text-sky-700 dark:text-sky-300'
const VIOLET = 'border-transparent bg-violet-500/15 text-violet-700 dark:text-violet-300'
const AMBER = 'border-transparent bg-amber-500/15 text-amber-700 dark:text-amber-300'
const GREEN = 'border-transparent bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
const RED = 'border-transparent bg-red-500/15 text-red-700 dark:text-red-300'

const CLAIM_CLASSES: Record<ClaimStatus, string> = {
  SUBMITTED: MUTED,
  UNDER_REVIEW: SKY,
  PENDING_DOCUMENTS: AMBER,
  UNDER_ASSESSMENT: VIOLET,
  APPROVED: GREEN,
  REJECTED: RED,
  PENDING_PAYOUT: SKY,
  SETTLED: GREEN,
  WITHDRAWN: cn(MUTED, 'line-through decoration-1'),
}

const DOCUMENT_CLASSES: Record<DocumentVerificationStatus, string> = {
  PENDING_UPLOAD: MUTED,
  UPLOADED: AMBER,
  VERIFIED: GREEN,
  REJECTED: RED,
}

const SETTLEMENT_CLASSES: Record<SettlementStatus, string> = {
  PAYOUT_REQUESTED: SKY,
  PAYOUT_FAILED: RED,
  PAID: GREEN,
}

export function ClaimStatusBadge({ status, className }: { status: ClaimStatus; className?: string }) {
  return (
    <Badge variant="outline" className={cn(CLAIM_CLASSES[status], className)}>
      {CLAIM_STATUS_LABELS[status]}
    </Badge>
  )
}

export function DocumentStatusBadge({ status }: { status: DocumentVerificationStatus }) {
  return (
    <Badge variant="outline" className={DOCUMENT_CLASSES[status]}>
      {DOCUMENT_STATUS_LABELS[status]}
    </Badge>
  )
}

export function SettlementStatusBadge({ status }: { status: SettlementStatus }) {
  return (
    <Badge variant="outline" className={SETTLEMENT_CLASSES[status]}>
      {SETTLEMENT_STATUS_LABELS[status]}
    </Badge>
  )
}
