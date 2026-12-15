import type { GraphQLRequest } from '@/features/auth/use-graphql'
import type {
  Connection,
  PremiumPreview,
  PricingRules,
  PricingRuleSet,
  QuotableProduct,
  Quotation,
  QuotationFilter,
  QuotationSummary,
  QuotationTermsInput,
} from './types'

const PAGE_FIELDS = 'page pageSize totalCount totalPages hasNextPage hasPreviousPage'
const PRODUCT_FIELDS = 'productId productCode productName versionId versionNumber currency planId planCode planName'
export const PREMIUM_FIELDS = `
  basePremium riskAdjustment surcharge discount tax totalPremium currency
  installmentsPerYear installmentCount installmentPremium
  lines { code component description amount }
`
const REVISION_FIELDS = `
  revisionNumber pricingRuleVersion changeReason createdBy createdAt paymentFrequency discountCodes
  product { ${PRODUCT_FIELDS} }
  coverages { coverageId code name isOptional }
  insureds { reference dateOfBirth gender smoker occupationClass countryOfResidence }
  riskAttributes { key value }
  period { startDate endDate days }
  premium { ${PREMIUM_FIELDS} }
`
const SUMMARY_FIELDS = `
  id quoteNumber customerId productId status currentRevisionNumber expiresAt createdAt
  currentRevision { product { ${PRODUCT_FIELDS} } period { startDate endDate days } premium { totalPremium currency } }
`

/**
 * Every field the detail page shows. `application` is only asked for with application:read:
 * without it the whole request would fail.
 */
function quotationFields(withApplication: boolean): string {
  return `
    id quoteNumber customerId productId status currentRevisionNumber expiresAt createdAt
    statusReason acceptedAt acceptedBy closedAt createdBy
    currentRevision { ${REVISION_FIELDS} }
    revisions { ${REVISION_FIELDS} }
    statusHistory { sequence fromStatus toStatus actorId reason occurredAt }
    ${withApplication ? 'application { id applicationNumber status }' : ''}
  `
}

export async function searchQuotations(
  request: GraphQLRequest,
  filter: QuotationFilter,
): Promise<Connection<QuotationSummary>> {
  const data = await request<{ myQuotations: Connection<QuotationSummary> }>(
    `query Quotations($input: QuotationFilterInput) {
      myQuotations(input: $input) { items { ${SUMMARY_FIELDS} } ${PAGE_FIELDS} }
    }`,
    { input: filter },
  )
  return data.myQuotations
}

export async function findQuotationByNumber(request: GraphQLRequest, quoteNumber: string): Promise<{ id: string } | null> {
  const data = await request<{ quotationByNumber: { id: string } | null }>(
    `query QuotationByNumber($n: String!) { quotationByNumber(quoteNumber: $n) { id } }`,
    { n: quoteNumber },
  )
  return data.quotationByNumber
}

export async function getQuotation(
  request: GraphQLRequest,
  id: string,
  withApplication: boolean,
): Promise<Quotation | null> {
  const data = await request<{ quotation: Quotation | null }>(
    `query Quotation($id: UUID!) { quotation(id: $id) { ${quotationFields(withApplication)} } }`,
    { id },
  )
  return data.quotation
}

/** Products on sale on `asOf`, with their plans and coverages, for the quotation form. */
export async function getQuotableProducts(request: GraphQLRequest, asOf: string | null): Promise<QuotableProduct[]> {
  const data = await request<{ availableProducts: QuotableProduct[] }>(
    `query QuotableProducts($asOf: LocalDate) {
      availableProducts(asOf: $asOf) {
        product { id code name lineOfBusiness }
        version {
          id versionNumber currency
          plans { id code name annualLimit coverages { id code name isOptional } }
        }
      }
    }`,
    { asOf },
  )
  return data.availableProducts
}

export async function previewPremium(request: GraphQLRequest, terms: QuotationTermsInput): Promise<PremiumPreview> {
  const data = await request<{ previewPremium: PremiumPreview }>(
    `mutation PreviewPremium($input: PreviewPremiumInput!) {
      previewPremium(input: $input) {
        pricingRuleVersion paymentFrequency
        product { ${PRODUCT_FIELDS} }
        coverages { coverageId code name isOptional }
        period { startDate endDate days }
        premium { ${PREMIUM_FIELDS} }
      }
    }`,
    { input: { terms } },
  )
  return data.previewPremium
}

/**
 * Every mutation that changes one quotation, with the GraphQL type of its single `input` argument.
 * Each returns the whole updated Quotation.
 */
export type QuotationMutations = {
  createQuotation: { customerId: string; terms: QuotationTermsInput; clientRequestId: string }
  reviseQuotation: { quotationId: string; terms: QuotationTermsInput; reason: string | null }
  acceptQuotation: { quotationId: string; revisionNumber: number }
  rejectQuotation: { quotationId: string; reason: string | null }
  cancelQuotation: { quotationId: string; reason: string }
}

export type QuotationMutationName = keyof QuotationMutations

const INPUT_TYPES: Record<QuotationMutationName, string> = {
  createQuotation: 'CreateQuotationInput',
  reviseQuotation: 'ReviseQuotationInput',
  acceptQuotation: 'AcceptQuotationInput',
  rejectQuotation: 'RejectQuotationInput',
  cancelQuotation: 'CancelQuotationInput',
}

export async function mutateQuotation<TName extends QuotationMutationName>(
  request: GraphQLRequest,
  name: TName,
  input: QuotationMutations[TName],
  withApplication: boolean,
): Promise<Quotation> {
  const data = await request<Record<string, Quotation>>(
    `mutation ${name[0]!.toUpperCase()}${name.slice(1)}($input: ${INPUT_TYPES[name]}!) {
      ${name}(input: $input) { ${quotationFields(withApplication)} }
    }`,
    { input },
  )
  return data[name]!
}

// ---- Pricing ------------------------------------------------------------------------------------

const RULES_FIELDS = `
  taxRate smokerLoadingRate seniorAgeThreshold seniorLoadingRate
  multiInsuredDiscountMinInsureds multiInsuredDiscountRate maxDiscountRate minimumPremium
  occupationClassLoadings { occupationClass rate }
  paymentFrequencySurcharges { paymentFrequency rate }
  discountCodes { code rate }
  optionalCoverageLoadings { coverageCode rate }
`
const RULE_SET_FIELDS = `id version isDefault name effectiveFrom createdBy rules { ${RULES_FIELDS} }`

export async function getPricingRuleSets(
  request: GraphQLRequest,
): Promise<{ inForce: PricingRuleSet; all: PricingRuleSet[] }> {
  const data = await request<{ pricingRuleSetInForce: PricingRuleSet; pricingRuleSets: PricingRuleSet[] }>(
    `query PricingRuleSets {
      pricingRuleSetInForce { ${RULE_SET_FIELDS} }
      pricingRuleSets { ${RULE_SET_FIELDS} }
    }`,
  )
  return { inForce: data.pricingRuleSetInForce, all: data.pricingRuleSets }
}

export async function createPricingRuleSet(
  request: GraphQLRequest,
  input: { name: string; effectiveFrom: string | null; rules: PricingRules },
): Promise<PricingRuleSet> {
  const data = await request<{ createPricingRuleSet: PricingRuleSet }>(
    `mutation CreatePricingRuleSet($input: CreatePricingRuleSetInput!) {
      createPricingRuleSet(input: $input) { ${RULE_SET_FIELDS} }
    }`,
    { input },
  )
  return data.createPricingRuleSet
}
