/** Types of the quotation service's GraphQL schema (subgraph `quotation`): quotations and pricing. */

export type QuotationStatus = 'DRAFT' | 'QUOTED' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED' | 'CANCELLED'
export type PaymentFrequency = 'ANNUAL' | 'SEMI_ANNUAL' | 'QUARTERLY' | 'MONTHLY'
export type PartyGender = 'MALE' | 'FEMALE' | 'OTHER' | 'UNKNOWN'
export type PremiumComponent = 'BASE' | 'RISK_ADJUSTMENT' | 'DISCOUNT' | 'SURCHARGE' | 'TAX'

export type PremiumLine = { code: string; component: PremiumComponent; description: string; amount: number }

/** totalPremium = basePremium + riskAdjustment + surcharge - discount + tax. */
export type PremiumBreakdown = {
  basePremium: number
  riskAdjustment: number
  surcharge: number
  discount: number
  tax: number
  totalPremium: number
  currency: string
  installmentsPerYear: number
  installmentCount: number
  installmentPremium: number
  lines: PremiumLine[]
}

export type QuotedProduct = {
  productId: string
  productCode: string
  productName: string
  versionId: string
  versionNumber: number
  currency: string
  planId: string
  planCode: string
  planName: string
}

export type QuotedCoverage = { coverageId: string; code: string; name: string; isOptional: boolean }

export type InsuredRisk = {
  reference: string | null
  dateOfBirth: string
  gender: PartyGender
  smoker: boolean
  /** 1 = office work … 4 = hazardous. */
  occupationClass: number
  countryOfResidence: string | null
}

export type RiskAttribute = { key: string; value: string }

export type InsurancePeriod = { startDate: string; endDate: string; days: number }

export type QuotationRevision = {
  revisionNumber: number
  product: QuotedProduct
  coverages: QuotedCoverage[]
  insureds: InsuredRisk[]
  riskAttributes: RiskAttribute[]
  period: InsurancePeriod
  paymentFrequency: PaymentFrequency
  discountCodes: string[]
  premium: PremiumBreakdown
  pricingRuleVersion: string
  changeReason: string | null
  createdBy: string | null
  createdAt: string
}

export type QuotationStatusChange = {
  sequence: number
  fromStatus: QuotationStatus | null
  toStatus: QuotationStatus
  actorId: string | null
  reason: string | null
  occurredAt: string
}

export type QuotationSummary = {
  id: string
  quoteNumber: string
  customerId: string
  productId: string
  status: QuotationStatus
  currentRevisionNumber: number
  expiresAt: string
  createdAt: string
  currentRevision: Pick<QuotationRevision, 'product' | 'period'> & {
    premium: Pick<PremiumBreakdown, 'totalPremium' | 'currency'>
  }
}

export type Quotation = Omit<QuotationSummary, 'currentRevision'> & {
  statusReason: string | null
  acceptedAt: string | null
  acceptedBy: string | null
  closedAt: string | null
  createdBy: string | null
  currentRevision: QuotationRevision
  revisions: QuotationRevision[]
  statusHistory: QuotationStatusChange[]
  /** Only fetched with application:read. */
  application?: { id: string; applicationNumber: string; status: string } | null
}

export type QuotationFilter = {
  status?: QuotationStatus
  customerId?: string
  productId?: string
  page: number
  pageSize: number
}

export type Connection<T> = {
  items: T[]
  page: number
  pageSize: number
  totalCount: number
  totalPages: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

export type PremiumPreview = {
  product: QuotedProduct
  coverages: QuotedCoverage[]
  period: InsurancePeriod
  paymentFrequency: PaymentFrequency
  premium: PremiumBreakdown
  pricingRuleVersion: string
}

// ---- Inputs -------------------------------------------------------------------------------------

export type InsuredRiskInput = {
  dateOfBirth: string
  reference: string | null
  gender: PartyGender | null
  smoker: boolean
  occupationClass: number | null
  countryOfResidence: string | null
}

export type QuotationTermsInput = {
  productId: string
  planId: string
  insureds: InsuredRiskInput[]
  startDate: string
  endDate: string | null
  optionalCoverageCodes: string[]
  paymentFrequency: PaymentFrequency
  discountCodes: string[]
  riskAttributes: RiskAttribute[]
}

// ---- Pricing ------------------------------------------------------------------------------------

/** Rates are fractions: 0.09 = 9%. */
export type PricingRules = {
  taxRate: number
  smokerLoadingRate: number
  occupationClassLoadings: { occupationClass: number; rate: number }[]
  seniorAgeThreshold: number
  seniorLoadingRate: number
  paymentFrequencySurcharges: { paymentFrequency: PaymentFrequency; rate: number }[]
  discountCodes: { code: string; rate: number }[]
  multiInsuredDiscountMinInsureds: number
  multiInsuredDiscountRate: number
  maxDiscountRate: number
  optionalCoverageLoadings: { coverageCode: string; rate: number }[]
  minimumPremium: number
}

export type PricingRuleSet = {
  id: string | null
  version: string
  isDefault: boolean
  name: string
  effectiveFrom: string | null
  createdBy: string | null
  rules: PricingRules
}

/** A product on sale, with what the quotation form needs to pick a plan and its optional coverages. */
export type QuotableProduct = {
  product: { id: string; code: string; name: string; lineOfBusiness: string }
  version: {
    id: string
    versionNumber: number
    currency: string
    plans: {
      id: string
      code: string
      name: string
      annualLimit: number | null
      coverages: { id: string; code: string; name: string; isOptional: boolean }[]
    }[]
  }
}
