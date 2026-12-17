import type {
  EndorsementStatus,
  EndorsementType,
  IssuanceChannel,
  PartyType,
  PaymentFrequency,
  PolicyStatus,
  RenewalStatus,
} from './types'

export const POLICY_STATUS_LABELS: Record<PolicyStatus, string> = {
  PENDING_ISSUANCE: 'Pending issuance',
  PENDING_PAYMENT: 'Pending payment',
  PENDING_ACTIVATION: 'Pending activation',
  ACTIVE: 'Active',
  SUSPENDED: 'Suspended',
  LAPSED: 'Lapsed',
  CANCELLED: 'Cancelled',
  EXPIRED: 'Expired',
  REJECTED: 'Rejected',
}

export const ENDORSEMENT_TYPE_LABELS: Record<EndorsementType, string> = {
  POLICYHOLDER_DETAILS_CHANGE: 'Policyholder details',
  BENEFICIARY_CHANGE: 'Beneficiaries',
  INSURED_PARTY_CHANGE: 'Insured parties',
  COVERAGE_CHANGE: 'Coverages',
  PREMIUM_ADJUSTMENT: 'Premium adjustment',
  CORRECTION: 'Correction',
}

export const ENDORSEMENT_TYPE_DESCRIPTIONS: Record<EndorsementType, string> = {
  POLICYHOLDER_DETAILS_CHANGE: 'Contact, address or identification details of the policyholder.',
  BENEFICIARY_CHANGE: 'Replace the beneficiaries and their allocations.',
  INSURED_PARTY_CHANGE: 'Add or remove insured parties; the premium may be adjusted with it.',
  COVERAGE_CHANGE: 'Change coverages or sums insured; the premium may be adjusted with it.',
  PREMIUM_ADJUSTMENT: 'Change the contractual premium only.',
  CORRECTION: 'Correct any part of the contract that was recorded wrongly.',
}

export const ENDORSEMENT_STATUS_LABELS: Record<EndorsementStatus, string> = {
  PENDING_APPROVAL: 'Pending approval',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
}

export const RENEWAL_STATUS_LABELS: Record<RenewalStatus, string> = {
  OFFERED: 'Offered',
  COMPLETED: 'Renewed',
  DECLINED: 'Declined',
}

export const CHANNEL_LABELS: Record<IssuanceChannel, string> = {
  API: 'Issued manually',
  EVENT: 'Issued on approval',
  RENEWAL: 'Renewal',
}

export const PARTY_TYPE_LABELS: Record<PartyType, string> = {
  INDIVIDUAL: 'Individual',
  ORGANIZATION: 'Organization',
}

export const PAYMENT_FREQUENCY_LABELS: Record<PaymentFrequency, string> = {
  ANNUAL: 'Annual',
  SEMI_ANNUAL: 'Semi-annual',
  QUARTERLY: 'Quarterly',
  MONTHLY: 'Monthly',
}

const HISTORY_ACTIONS: Record<string, string> = {
  ISSUED: 'Issued',
  PAYMENT_CONFIRMED: 'Payment confirmed',
  ACTIVATED: 'Activated',
  SUSPENDED: 'Suspended',
  REINSTATED: 'Reinstated',
  CANCELLED: 'Cancelled',
  EXPIRED: 'Expired',
  LAPSED: 'Lapsed',
  ENDORSED: 'Endorsed',
  DOCUMENT_ADDED: 'Document added',
}

export function historyActionLabel(action: string): string {
  return HISTORY_ACTIONS[action] ?? codeLabel(action)
}

/** "HOSPITALIZATION_CARE" → "Hospitalization care". */
export function codeLabel(code: string): string {
  const words = code.toLowerCase().replace(/[_.]+/g, ' ').trim()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/** Suggestions for relationship codes; the service accepts any code. */
export const RELATIONSHIPS = ['SELF', 'SPOUSE', 'CHILD', 'PARENT', 'SIBLING', 'EMPLOYEE', 'OTHER'] as const

/** Suggestions for document types; the service accepts any code. */
export const DOCUMENT_TYPES = ['POLICY_SCHEDULE', 'POLICY_WORDING', 'CERTIFICATE', 'ENDORSEMENT', 'RENEWAL_NOTICE'] as const

/** Statuses in which nothing but reads are possible (Policy.FinalStatuses). */
export const FINAL_STATUSES: readonly PolicyStatus[] = ['CANCELLED', 'EXPIRED', 'LAPSED', 'REJECTED']

/** The statuses the service lets a policy be cancelled or endorsed from. */
const IN_FORCE_OR_PENDING: readonly PolicyStatus[] = ['ACTIVE', 'SUSPENDED', 'PENDING_PAYMENT', 'PENDING_ACTIVATION']

export const isCancellable = (status: PolicyStatus) => IN_FORCE_OR_PENDING.includes(status)
export const isEndorsable = (status: PolicyStatus) => IN_FORCE_OR_PENDING.includes(status)
export const isRenewable = (status: PolicyStatus) => status === 'ACTIVE' || status === 'EXPIRED'

export function shortId(id: string): string {
  return id.length > 8 ? id.slice(0, 8) : id
}

/** Who did something: "system", "event:quotation", or a user id. */
export function actorLabel(actor: string | null | undefined, userId: string | undefined): string {
  if (!actor) return '—'
  if (actor === userId) return 'you'
  if (actor === 'system') return 'the system'
  if (actor.startsWith('event:')) return `${actor.slice('event:'.length)} service`
  return shortId(actor)
}
