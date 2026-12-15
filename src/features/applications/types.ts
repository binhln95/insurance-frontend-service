/** Types of the quotation service's applications (subgraph `quotation`). */
import type {
  Connection,
  InsurancePeriod,
  InsuredRisk,
  PartyGender,
  PaymentFrequency,
  PremiumBreakdown,
  QuotedCoverage,
  QuotedProduct,
  RiskAttribute,
} from '@/features/quotations/types'

export type ApplicationStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'MORE_INFORMATION_REQUIRED'
  | 'APPROVED'
  | 'REJECTED'
  | 'WITHDRAWN'
export type ApplicantType = 'INDIVIDUAL' | 'ORGANIZATION'
export type InsuredPartyType = 'PERSON' | 'PROPERTY' | 'OTHER'
export type DocumentStatus = 'PENDING' | 'PROVIDED'

export type PartyIdentification = { type: string; number: string; issuingCountry: string | null }
export type PartyAddress = {
  line1: string
  line2: string | null
  city: string
  state: string | null
  postalCode: string | null
  countryCode: string
}

export type Applicant = {
  type: ApplicantType
  name: string
  dateOfBirthOrIncorporation: string | null
  email: string | null
  phone: string | null
  identification: PartyIdentification | null
  address: PartyAddress | null
  attributes: RiskAttribute[]
  /** e.g. "applicant.address": what submission still needs. */
  missingInformation: string[]
}

export type InsuredParty = {
  id: string
  partyType: InsuredPartyType
  relationship: string | null
  information: {
    name: string
    dateOfBirth: string | null
    gender: PartyGender | null
    identification: PartyIdentification | null
    description: string | null
    attributes: RiskAttribute[]
  }
}

export type ApplicationDocument = {
  id: string
  documentType: string
  documentReference: string | null
  status: DocumentStatus
}

export type InformationRequest = {
  id: string
  underwritingReference: string | null
  requestedItems: string[]
  message: string | null
  requestedAt: string
  respondedAt: string | null
  response: string | null
}

export type ApplicationStatusChange = {
  sequence: number
  fromStatus: ApplicationStatus | null
  toStatus: ApplicationStatus
  actorId: string | null
  reason: string | null
  occurredAt: string
}

/** The quotation terms as accepted: they never change afterwards. */
export type AcceptedQuotation = {
  quotationId: string
  quoteNumber: string
  revisionNumber: number
  product: QuotedProduct
  coverages: QuotedCoverage[]
  insureds: InsuredRisk[]
  period: InsurancePeriod
  paymentFrequency: PaymentFrequency
  discountCodes: string[]
  premium: PremiumBreakdown
  pricingRuleVersion: string
  acceptedAt: string
}

export type ApplicationSummary = {
  id: string
  applicationNumber: string
  customerId: string
  quotationId: string
  status: ApplicationStatus
  createdAt: string
  submittedAt: string | null
  acceptedQuotation: Pick<AcceptedQuotation, 'quoteNumber' | 'product' | 'period'> & {
    premium: Pick<PremiumBreakdown, 'totalPremium' | 'currency'>
  }
}

export type Application = Omit<ApplicationSummary, 'acceptedQuotation'> & {
  productId: string
  statusReason: string | null
  submittedBy: string | null
  decidedAt: string | null
  createdBy: string | null
  underwritingReference: string | null
  acceptedQuotation: AcceptedQuotation
  applicant: Applicant | null
  insuredParties: InsuredParty[]
  documents: ApplicationDocument[]
  informationRequests: InformationRequest[]
  statusHistory: ApplicationStatusChange[]
}

export type ApplicationFilter = {
  status?: ApplicationStatus
  customerId?: string
  page: number
  pageSize: number
}

export type ApplicationConnection = Connection<ApplicationSummary>

// ---- Inputs -------------------------------------------------------------------------------------

export type ApplicantInput = {
  type: ApplicantType
  name: string
  dateOfBirthOrIncorporation: string | null
  email: string | null
  phone: string | null
  identification: PartyIdentification | null
  address: PartyAddress | null
  attributes: RiskAttribute[]
}

export type InsuredPartyInput = {
  name: string
  partyType: InsuredPartyType
  relationship: string | null
  dateOfBirth: string | null
  gender: PartyGender | null
  identification: PartyIdentification | null
  description: string | null
  attributes: RiskAttribute[]
}

export type ApplicationDocumentInput = { documentType: string; documentReference: string | null }
