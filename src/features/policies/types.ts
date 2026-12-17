/** Types of the policy service (subgraph `policy`). */

export type PolicyStatus =
  | 'PENDING_ISSUANCE'
  | 'PENDING_PAYMENT'
  | 'PENDING_ACTIVATION'
  | 'ACTIVE'
  | 'SUSPENDED'
  | 'LAPSED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'REJECTED'
export type EndorsementType =
  | 'POLICYHOLDER_DETAILS_CHANGE'
  | 'BENEFICIARY_CHANGE'
  | 'INSURED_PARTY_CHANGE'
  | 'COVERAGE_CHANGE'
  | 'PREMIUM_ADJUSTMENT'
  | 'CORRECTION'
export type EndorsementStatus = 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED'
export type RenewalStatus = 'OFFERED' | 'COMPLETED' | 'DECLINED'
export type IssuanceChannel = 'API' | 'EVENT' | 'RENEWAL'
export type PartyType = 'INDIVIDUAL' | 'ORGANIZATION'
export type PaymentFrequency = 'ANNUAL' | 'SEMI_ANNUAL' | 'QUARTERLY' | 'MONTHLY'

export type KeyValue = { key: string; value: string }

export type PolicyCoverage = {
  id: string
  coverageCode: string
  coverageName: string | null
  sumInsured: number | null
  currency: string
  premiumAmount: number | null
}

export type PolicyDocument = {
  id: string
  policyId: string
  documentType: string
  documentVersion: number
  fileName: string
  storageKey: string
  generatedAt: string
  createdAt: string
}

export type PolicyHistoryEntry = {
  id: string
  action: string
  previousStatus: PolicyStatus | null
  newStatus: PolicyStatus
  changes: KeyValue[]
  reason: string | null
  /** Identity user id, or `system` / `event:<source>` for automated changes. */
  performedBy: string | null
  createdAt: string
}

/** The list row: no personal data (policyholder, insured parties and beneficiaries are audited reads). */
export type PolicySummary = {
  id: string
  policyNumber: string
  customerId: string
  productId: string
  applicationNumber: string | null
  status: PolicyStatus
  effectiveDate: string
  expirationDate: string
  premiumAmount: number
  currency: string
  paymentFrequency: PaymentFrequency
  channel: IssuanceChannel
  issuedAt: string
  previousPolicyId: string | null
}

export type Policy = PolicySummary & {
  tenantId: string
  productVersionId: string | null
  planId: string | null
  applicationId: string | null
  quotationId: string | null
  underwritingReference: string | null
  issuedBy: string | null
  paymentRequired: boolean
  paymentReference: string | null
  paymentConfirmedAt: string | null
  activatedAt: string | null
  suspendedAt: string | null
  cancelledAt: string | null
  cancellationEffectiveDate: string | null
  cancellationReason: string | null
  terminatedAt: string | null
  coverages: PolicyCoverage[]
  documents: PolicyDocument[]
  history: PolicyHistoryEntry[]
}

export type Policyholder = {
  customerId: string
  partyType: PartyType
  fullName: string | null
  dateOfBirth: string | null
  identificationNumber: string | null
  email: string | null
  phoneNumber: string | null
  address: string | null
}

export type PolicyInsuredParty = {
  id: string
  customerId: string | null
  fullName: string
  dateOfBirth: string | null
  gender: string | null
  identificationNumber: string | null
  relationship: string
}

export type PolicyBeneficiary = {
  id: string
  fullName: string
  relationship: string
  identificationNumber: string | null
  allocationPercentage: number
}

/** The personal-data snapshots of a policy. Each read is audited by the service. */
export type PolicyParties = {
  policyholder: Policyholder
  insuredParties: PolicyInsuredParty[]
  beneficiaries: PolicyBeneficiary[]
}

export type EndorsementValues = {
  policyholder: Policyholder | null
  insuredParties: Omit<PolicyInsuredParty, 'id'>[] | null
  beneficiaries: Omit<PolicyBeneficiary, 'id'>[] | null
  coverages: { coverageCode: string; coverageName: string | null; sumInsured: number | null; premiumAmount: number | null }[] | null
  premiumAmount: number | null
}

export type PolicyEndorsement = {
  id: string
  endorsementNumber: string
  policyId: string
  policyNumber: string
  endorsementType: EndorsementType
  status: EndorsementStatus
  reason: string
  effectiveDate: string
  requestedBy: string | null
  requestedAt: string
  decidedBy: string | null
  approvedAt: string | null
  rejectedAt: string | null
  rejectionReason: string | null
  previousValues: EndorsementValues
  newValues: EndorsementValues
}

export type PolicyRenewal = {
  id: string
  policyId: string
  policyNumber: string
  status: RenewalStatus
  effectiveDate: string
  expirationDate: string
  premiumAmount: number
  currency: string
  requestedBy: string | null
  offeredAt: string
  decidedBy: string | null
  decidedAt: string | null
  declineReason: string | null
  renewedPolicyId: string | null
  renewedPolicyNumber: string | null
}

export type PolicyPage = {
  items: PolicySummary[]
  page: number
  pageSize: number
  totalCount: number
  totalPages: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

export type PolicyFilter = {
  customerId?: string
  productId?: string
  status?: PolicyStatus
  applicationId?: string
  effectiveFrom?: string
  effectiveTo?: string
  expirationFrom?: string
  expirationTo?: string
}

export type Pagination = { page: number; pageSize: number }

// ---- Inputs -------------------------------------------------------------------------------------

export type PolicyholderInput = {
  partyType: PartyType
  fullName: string | null
  dateOfBirth: string | null
  identificationNumber: string | null
  email: string | null
  phoneNumber: string | null
  address: string | null
}

export type InsuredPartyInput = {
  fullName: string
  relationship: string
  customerId: string | null
  dateOfBirth: string | null
  gender: string | null
  identificationNumber: string | null
}

export type BeneficiaryInput = {
  fullName: string
  relationship: string
  allocationPercentage: number
  identificationNumber: string | null
}

export type CoverageInput = {
  coverageCode: string
  coverageName: string | null
  sumInsured: number | null
  premiumAmount: number | null
}

/** A part left out (undefined) is unchanged; a list replaces the whole list. */
export type EndorsementChangesInput = {
  policyholder?: PolicyholderInput
  insuredParties?: InsuredPartyInput[]
  beneficiaries?: BeneficiaryInput[]
  coverages?: CoverageInput[]
  premiumAmount?: number
}

export type CreateEndorsementInput = {
  policyId: string
  endorsementType: EndorsementType
  effectiveDate: string
  reason: string
  changes: EndorsementChangesInput
}

export type IssuePolicyInput = {
  applicationId: string
  underwritingDecisionId: string
  customerId: string
  productId: string
  effectiveDate: string
  expirationDate: string
  premiumAmount: number
  currency: string
  coverages: CoverageInput[]
  idempotencyKey: string
  paymentFrequency: PaymentFrequency
  applicationNumber: string | null
  quotationId: string | null
  productVersionId: string | null
  planId: string | null
  policyholder: PolicyholderInput | null
  insuredParties: InsuredPartyInput[] | null
  beneficiaries: BeneficiaryInput[] | null
}

export type CreateRenewalInput = {
  policyId: string
  premiumAmount: number | null
  effectiveDate: string | null
  expirationDate: string | null
}

export type AddPolicyDocumentInput = {
  policyId: string
  documentType: string
  storageKey: string
  fileName: string
  generatedAt: string | null
}
