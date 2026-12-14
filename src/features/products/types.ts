/** Types of the product service's GraphQL schema (subgraph `product`), as the frontend uses them. */

export type LineOfBusiness =
  | 'HEALTH'
  | 'LIFE'
  | 'MOTOR'
  | 'TRAVEL'
  | 'PROPERTY'
  | 'PERSONAL_ACCIDENT'
  | 'OTHER'

export type ProductVersionStatus =
  | 'DRAFT'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'ACTIVE'
  | 'SUSPENDED'
  | 'RETIRED'

export type DistributionChannel = 'DIRECT' | 'ONLINE' | 'AGENT' | 'BROKER' | 'BANCASSURANCE' | 'PARTNER'
export type BenefitLimitType = 'AMOUNT' | 'COUNT' | 'DAYS'
export type LimitPeriod = 'PER_DAY' | 'PER_VISIT' | 'PER_EVENT' | 'PER_YEAR' | 'PER_POLICY_TERM' | 'LIFETIME'
export type EligibilityRuleType = 'ENTRY_AGE' | 'RESIDENCE_COUNTRY'
export type PremiumRatingBasis = 'FLAT' | 'AGE_BANDED'

export type BenefitLimit = { type: BenefitLimitType; value: number; period: LimitPeriod }

export type Benefit = {
  id: string
  code: string
  name: string
  description: string | null
  limit: BenefitLimit
}

export type Coverage = {
  id: string
  code: string
  name: string
  description: string | null
  isOptional: boolean
  waitingPeriodDays: number | null
  deductibleAmount: number | null
  coPaymentPercentage: number | null
  exclusions: string[]
  benefits: Benefit[]
}

export type PremiumAgeBand = { minAge: number; maxAge: number; annualPremium: number }

export type PremiumSchedule = {
  basis: PremiumRatingBasis
  flatAnnualPremium: number | null
  ageBands: PremiumAgeBand[]
}

export type Plan = {
  id: string
  code: string
  name: string
  description: string | null
  annualLimit: number | null
  /** Only fetched with product:pricing_read. */
  premium?: PremiumSchedule | null
  coverages: Coverage[]
}

export type EligibilityRule = {
  id: string
  /** null = applies to every plan of the version. */
  planId: string | null
  type: EligibilityRuleType
  minAge: number | null
  maxAge: number | null
  countries: string[]
}

/** The version fields shown in lists (product page, catalog). */
export type ProductVersionSummary = {
  id: string
  versionNumber: number
  status: ProductVersionStatus
  currency: string
  effectiveFrom: string | null
  effectiveTo: string | null
  distributionChannels: DistributionChannel[]
  changeNotes: string | null
  statusChangedAt: string | null
}

export type ProductVersion = ProductVersionSummary & {
  productId: string
  basedOnVersionId: string | null
  submittedBy: string | null
  submittedAt: string | null
  approvedBy: string | null
  approvedAt: string | null
  approvalComment: string | null
  publishedBy: string | null
  publishedAt: string | null
  statusReason: string | null
  validationProblems: string[]
  plans: Plan[]
  eligibilityRules: EligibilityRule[]
  product: ProductHeader
}

/** The product fields every page header shows. */
export type ProductHeader = {
  id: string
  code: string
  name: string
  lineOfBusiness: LineOfBusiness
}

export type ProductSummary = ProductHeader & {
  latestVersionNumber: number
  versions: Pick<ProductVersionSummary, 'id' | 'versionNumber' | 'status'>[]
  sellableVersion: Pick<ProductVersionSummary, 'id' | 'versionNumber'> | null
}

export type Product = ProductHeader & {
  description: string | null
  targetMarket: string | null
  issuingInsurer: string | null
  latestVersionNumber: number
  versions: ProductVersionSummary[]
  sellableVersion: Pick<ProductVersionSummary, 'id' | 'versionNumber'> | null
}

export type Page<T> = {
  items: T[]
  page: number
  pageSize: number
  totalCount: number
  totalPages: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

export type ProductSearch = {
  name?: string
  lineOfBusiness?: LineOfBusiness
  page: number
  pageSize: number
}

export type SellableSearch = {
  channel?: DistributionChannel
  asOf?: string
  lineOfBusiness?: LineOfBusiness
}

export type SellableProduct = {
  product: ProductHeader & { description: string | null }
  version: ProductVersionSummary & { plans: Pick<Plan, 'id' | 'code' | 'name' | 'annualLimit'>[] }
}

export type ProductAuditRecord = {
  id: string
  action: string
  actorId: string | null
  details: string
  productVersionId: string | null
  reason: string | null
  occurredAt: string
}

export type EligibilityResult = {
  isEligible: boolean
  failures: { ruleId: string; ruleType: EligibilityRuleType; message: string }[]
}

// ---- Inputs -------------------------------------------------------------------------------------

export type CreateProductInput = {
  code: string
  name: string
  description: string | null
  lineOfBusiness: LineOfBusiness
  targetMarket: string | null
  issuingInsurer: string | null
  currency: string
  effectiveFrom: string | null
  effectiveTo: string | null
  distributionChannels: DistributionChannel[]
  changeNotes: string | null
}

export type UpdateProductDetailsInput = {
  productId: string
  name: string
  description: string | null
  targetMarket: string | null
  issuingInsurer: string | null
}

export type CreateProductVersionInput = {
  productId: string
  basedOnVersionId?: string | null
  changeNotes: string | null
}

export type CoverageTermsInput = {
  name: string
  description: string | null
  isOptional: boolean
  waitingPeriodDays: number | null
  deductibleAmount: number | null
  coPaymentPercentage: number | null
  exclusions: string[]
}

export type CheckEligibilityInput = {
  versionId: string
  planId: string
  dateOfBirth: string | null
  countryOfResidence: string | null
  asOf?: string | null
}
