/** Types of the claims service (subgraph `claims`). */

export type ClaimStatus =
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'PENDING_DOCUMENTS'
  | 'UNDER_ASSESSMENT'
  | 'APPROVED'
  | 'REJECTED'
  | 'PENDING_PAYOUT'
  | 'SETTLED'
  | 'WITHDRAWN'
export type DocumentVerificationStatus = 'PENDING_UPLOAD' | 'UPLOADED' | 'VERIFIED' | 'REJECTED'
export type AssessmentRecommendation = 'APPROVE' | 'REJECT'
export type AssessmentStatus = 'SUBMITTED' | 'SUPERSEDED'
export type DecisionOutcome = 'APPROVED' | 'REJECTED' | 'MORE_INFORMATION_REQUIRED'
export type SettlementStatus = 'PAYOUT_REQUESTED' | 'PAYOUT_FAILED' | 'PAID'

/** Whether the policy covered the incident date, as Policy reported it. */
export type ClaimPolicyCheck = {
  eligible: boolean
  /** POLICY_NOT_IN_FORCE, INCIDENT_OUTSIDE_POLICY_TERM, INCIDENT_AFTER_CANCELLATION, … */
  ineligibilityCode: string | null
  /** The incident date in the policy's time zone (LocalDate). */
  incidentDate: string
  policyNumber: string
  policyStatus: string
  effectiveDate: string
  expirationDate: string
  cancellationEffectiveDate: string | null
  coverageCodes: string[]
  checkedAt: string
}

export type ClaimDocument = {
  id: string
  claimId: string
  documentType: string
  fileName: string
  contentType: string
  /** Bytes, measured in storage when the upload was completed. */
  fileSize: number | null
  verificationStatus: DocumentVerificationStatus
  uploadedBy: string
  requestedAt: string
  uploadedAt: string | null
  verifiedBy: string | null
  verifiedAt: string | null
  rejectionReason: string | null
}

/** Immutable; a correction is a new assessment and the previous one becomes SUPERSEDED. */
export type ClaimAssessment = {
  id: string
  assessmentNumber: number
  assessorId: string
  assessedAmount: number
  deductibleAmount: number
  recommendedAmount: number
  currency: string
  recommendation: AssessmentRecommendation
  /** Null for customers. */
  assessmentNotes: string | null
  status: AssessmentStatus
  assessedAt: string
}

export type ClaimDecision = {
  id: string
  decision: DecisionOutcome
  assessmentNumber: number | null
  approvedAmount: number | null
  reasonCode: string | null
  decisionReason: string
  decidedBy: string
  decidedAt: string
  policyCheckedAt: string | null
}

export type ClaimStatusHistoryEntry = {
  id: string
  previousStatus: ClaimStatus | null
  newStatus: ClaimStatus
  changedBy: string
  reason: string | null
  createdAt: string
}

export type ClaimSettlement = {
  id: string
  claimId: string
  claimNumber: string
  settlementNumber: string
  settlementAmount: number
  currency: string
  payeeReference: string
  status: SettlementStatus
  /** How many times the payout was requested. */
  payoutAttempt: number
  /** The Payment service's reference for the payout. */
  paymentReference: string | null
  lastFailureCode: string | null
  createdAt: string
  createdBy: string
  requestedAt: string
  paidAt: string | null
}

/** A row of the claims list. */
export type ClaimSummary = {
  id: string
  claimNumber: string
  claimType: string
  status: ClaimStatus
  customerId: string
  policyId: string
  incidentDate: string
  claimedAmount: number
  approvedAmount: number | null
  currency: string
  submittedAt: string
  assessorId: string | null
}

export type Claim = ClaimSummary & {
  tenantId: string
  incidentDescription: string
  submittedBy: string
  settlementId: string | null
  /** Evidence asked for while the claim is PENDING_DOCUMENTS. */
  requestedDocumentTypes: string[]
  /** Null until Policy could be asked. */
  policyCheck: ClaimPolicyCheck | null
  documents: ClaimDocument[]
  assessments: ClaimAssessment[]
  decisions: ClaimDecision[]
  history: ClaimStatusHistoryEntry[]
  settlement: ClaimSettlement | null
}

export type ClaimPage = {
  items: ClaimSummary[]
  page: number
  pageSize: number
  totalCount: number
  totalPages: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

export type ClaimFilter = {
  customerId?: string
  policyId?: string
  status?: ClaimStatus
  claimType?: string
  assessorId?: string
  submittedFrom?: string
  submittedTo?: string
}

export type SubmitClaimInput = {
  customerId: string
  policyId: string
  claimType: string
  /** ISO date-time with offset. */
  incidentDate: string
  incidentDescription: string
  claimedAmount: number
  currency: string
  idempotencyKey: string
}

/** PUT the file to uploadUrl with Content-Type: contentType before expiresAt, then complete the upload. */
export type ClaimDocumentUpload = {
  document: ClaimDocument
  uploadUrl: string
  contentType: string
  expiresAt: string
}

export type ClaimDocumentDownload = {
  documentId: string
  fileName: string
  url: string
  expiresAt: string
}
