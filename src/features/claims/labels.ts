import type {
  AssessmentRecommendation,
  AssessmentStatus,
  Claim,
  ClaimStatus,
  DecisionOutcome,
  DocumentVerificationStatus,
  SettlementStatus,
} from './types'

export const CLAIM_STATUS_LABELS: Record<ClaimStatus, string> = {
  SUBMITTED: 'Submitted',
  UNDER_REVIEW: 'Under review',
  PENDING_DOCUMENTS: 'Pending documents',
  UNDER_ASSESSMENT: 'Under assessment',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  PENDING_PAYOUT: 'Pending payout',
  SETTLED: 'Settled',
  WITHDRAWN: 'Withdrawn',
}

/** The claim types configured in the claims service (appsettings `Claims:ClaimTypes`); it refuses any other. */
export const CLAIM_TYPE_LABELS: Record<string, string> = {
  VEHICLE_DAMAGE: 'Vehicle damage',
  THEFT: 'Theft',
  PROPERTY_DAMAGE: 'Property damage',
  MEDICAL_EXPENSE: 'Medical expense',
  HOSPITALIZATION: 'Hospitalization',
  TRAVEL_DELAY: 'Travel delay',
  LIABILITY: 'Third-party liability',
}

export const DOCUMENT_STATUS_LABELS: Record<DocumentVerificationStatus, string> = {
  PENDING_UPLOAD: 'Not uploaded',
  UPLOADED: 'To verify',
  VERIFIED: 'Verified',
  REJECTED: 'Rejected',
}

/** Suggested document types; the service accepts any code. */
export const DOCUMENT_TYPE_SUGGESTIONS: Record<string, string> = {
  INCIDENT_PHOTO: 'Incident photographs',
  POLICE_REPORT: 'Police or incident report',
  REPAIR_INVOICE: 'Repair invoice or estimate',
  MEDICAL_RECORD: 'Medical record',
  MEDICAL_BILL: 'Medical bill',
  IDENTITY_PROOF: 'Proof of identity',
  OWNERSHIP_PROOF: 'Proof of ownership',
  TRAVEL_DOCUMENT: 'Travel booking or carrier letter',
  OTHER: 'Other',
}

/** Staff need claim:review to download these (appsettings `Claims:Documents:SensitiveDocumentTypes`). */
export const SENSITIVE_DOCUMENT_TYPES: readonly string[] = ['MEDICAL_RECORD', 'MEDICAL_BILL', 'IDENTITY_PROOF']

/** What the document storage accepts (appsettings `Claims:Documents`). */
export const ALLOWED_CONTENT_TYPES: readonly string[] = ['application/pdf', 'image/jpeg', 'image/png']
export const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024

export const RECOMMENDATION_LABELS: Record<AssessmentRecommendation, string> = {
  APPROVE: 'Approve',
  REJECT: 'Reject',
}

export const ASSESSMENT_STATUS_LABELS: Record<AssessmentStatus, string> = {
  SUBMITTED: 'Current',
  SUPERSEDED: 'Superseded',
}

export const DECISION_LABELS: Record<DecisionOutcome, string> = {
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  MORE_INFORMATION_REQUIRED: 'More information required',
}

export const SETTLEMENT_STATUS_LABELS: Record<SettlementStatus, string> = {
  PAYOUT_REQUESTED: 'Payout requested',
  PAYOUT_FAILED: 'Payout failed',
  PAID: 'Paid',
}

/** Suggested rejection reason codes; the service accepts any code. */
export const REJECTION_REASON_CODES: Record<string, string> = {
  NOT_COVERED: 'Not covered by the policy',
  POLICY_NOT_IN_FORCE: 'Policy not in force',
  EXCLUSION_APPLIES: 'An exclusion applies',
  INSUFFICIENT_EVIDENCE: 'Insufficient evidence',
  LATE_NOTIFICATION: 'Notified too late',
  DUPLICATE_CLAIM: 'Duplicate claim',
  FRAUD_SUSPECTED: 'Fraud suspected',
}

export const INELIGIBILITY_LABELS: Record<string, string> = {
  POLICY_NOT_IN_FORCE: 'The policy was not in force.',
  INCIDENT_OUTSIDE_POLICY_TERM: 'The incident is outside the policy term.',
  INCIDENT_AFTER_CANCELLATION: 'The incident happened after the policy was cancelled.',
  POLICY_SUSPENDED_AT_INCIDENT: 'The policy was suspended on the incident date.',
  INCIDENT_AFTER_LAPSE: 'The incident happened after the policy lapsed.',
}

/** Rejected and withdrawn claims are final; a settled one is done. */
export const CLOSED_STATUSES: readonly ClaimStatus[] = ['REJECTED', 'SETTLED', 'WITHDRAWN']

/** The claimant may still add evidence (Claim.OpenForEvidence). */
export const OPEN_FOR_EVIDENCE: readonly ClaimStatus[] = ['SUBMITTED', 'UNDER_REVIEW', 'PENDING_DOCUMENTS', 'UNDER_ASSESSMENT']

/** Statuses a claim can be withdrawn or rejected from (Claim.AllowedTransitions). */
export const WITHDRAWABLE: readonly ClaimStatus[] = OPEN_FOR_EVIDENCE
export const REJECTABLE: readonly ClaimStatus[] = ['UNDER_REVIEW', 'PENDING_DOCUMENTS', 'UNDER_ASSESSMENT']
/** An assessor can be assigned while the claim is being worked on. */
export const ASSIGNABLE: readonly ClaimStatus[] = ['UNDER_REVIEW', 'PENDING_DOCUMENTS', 'UNDER_ASSESSMENT']
/** More documents can be asked for during review or assessment. */
export const DOCUMENTS_REQUESTABLE: readonly ClaimStatus[] = ['UNDER_REVIEW', 'UNDER_ASSESSMENT']

export const currentAssessment = (claim: Pick<Claim, 'assessments'>) =>
  claim.assessments.find((a) => a.status === 'SUBMITTED') ?? null

export const claimTypeLabel = (code: string) => CLAIM_TYPE_LABELS[code] ?? codeLabel(code)
export const documentTypeLabel = (code: string) => DOCUMENT_TYPE_SUGGESTIONS[code] ?? codeLabel(code)

/** "INCIDENT_PHOTO" → "Incident photo". */
export function codeLabel(code: string): string {
  const words = code.toLowerCase().replace(/[_.]+/g, ' ').trim()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/** "1.2 MB". */
export function formatFileSize(bytes: number | null): string {
  if (bytes == null) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

/** A fresh idempotency key for one user action; the same key is resent when that action is retried. */
export function newIdempotencyKey(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`
}

/** A value for <input type="datetime-local"> from a Date, in the browser's time zone. */
export function toDateTimeLocal(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** Whether a datetime-local value is later than now. */
export const isInFuture = (value: string) => new Date(value).getTime() > Date.now()

/** A LocalDate filter bound as the start (or end) of that day in the browser's time zone, as an ISO instant. */
export function dayBoundary(date: string, end: boolean): string {
  const [year, month, day] = date.split('-').map(Number)
  const value = end ? new Date(year!, month! - 1, day! + 1) : new Date(year!, month! - 1, day!)
  return value.toISOString()
}
