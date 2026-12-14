import type { GraphQLRequest } from '@/features/auth/use-graphql'
import type {
  BenefitLimit,
  CheckEligibilityInput,
  CoverageTermsInput,
  CreateProductInput,
  CreateProductVersionInput,
  DistributionChannel,
  EligibilityResult,
  EligibilityRuleType,
  Page,
  PremiumAgeBand,
  PremiumRatingBasis,
  Product,
  ProductAuditRecord,
  ProductSearch,
  ProductSummary,
  ProductVersion,
  SellableProduct,
  SellableSearch,
  UpdateProductDetailsInput,
} from './types'

const PAGE_FIELDS = 'page pageSize totalCount totalPages hasNextPage hasPreviousPage'
const HEADER_FIELDS = 'id code name lineOfBusiness'
const VERSION_SUMMARY_FIELDS = `
  id versionNumber status currency effectiveFrom effectiveTo distributionChannels changeNotes statusChangedAt
`
const PRODUCT_FIELDS = `
  ${HEADER_FIELDS} description targetMarket issuingInsurer latestVersionNumber
  versions { ${VERSION_SUMMARY_FIELDS} }
  sellableVersion { id versionNumber }
`

/**
 * Every field the version page shows. `plans.premium` is only asked for with
 * product:pricing_read: without it the whole request would fail.
 */
function versionFields(withPricing: boolean): string {
  return `
    ${VERSION_SUMMARY_FIELDS}
    productId basedOnVersionId submittedBy submittedAt approvedBy approvedAt approvalComment
    publishedBy publishedAt statusReason validationProblems
    product { ${HEADER_FIELDS} }
    plans {
      id code name description annualLimit
      ${withPricing ? 'premium { basis flatAnnualPremium ageBands { minAge maxAge annualPremium } }' : ''}
      coverages {
        id code name description isOptional waitingPeriodDays deductibleAmount coPaymentPercentage exclusions
        benefits { id code name description limit { type value period } }
      }
    }
    eligibilityRules { id planId type minAge maxAge countries }
  `
}

export async function searchProducts(
  request: GraphQLRequest,
  search: ProductSearch,
): Promise<Page<ProductSummary>> {
  const data = await request<{ products: Page<ProductSummary> }>(
    `query Products($name: String, $lineOfBusiness: LineOfBusiness, $page: Int!, $pageSize: Int!) {
      products(name: $name, lineOfBusiness: $lineOfBusiness, page: $page, pageSize: $pageSize) {
        items {
          ${HEADER_FIELDS} latestVersionNumber
          versions { id versionNumber status }
          sellableVersion { id versionNumber }
        }
        ${PAGE_FIELDS}
      }
    }`,
    search,
  )
  return data.products
}

export async function getAvailableProducts(
  request: GraphQLRequest,
  search: SellableSearch,
): Promise<SellableProduct[]> {
  const data = await request<{ availableProducts: SellableProduct[] }>(
    `query AvailableProducts($channel: DistributionChannel, $asOf: LocalDate, $lineOfBusiness: LineOfBusiness) {
      availableProducts(channel: $channel, asOf: $asOf, lineOfBusiness: $lineOfBusiness) {
        product { ${HEADER_FIELDS} description }
        version { ${VERSION_SUMMARY_FIELDS} plans { id code name annualLimit } }
      }
    }`,
    search,
  )
  return data.availableProducts
}

export async function getProduct(request: GraphQLRequest, id: string): Promise<Product | null> {
  const data = await request<{ product: Product | null }>(
    `query Product($id: UUID!) { product(id: $id) { ${PRODUCT_FIELDS} } }`,
    { id },
  )
  return data.product
}

export async function getProductVersion(
  request: GraphQLRequest,
  id: string,
  withPricing: boolean,
): Promise<ProductVersion | null> {
  const data = await request<{ productVersion: ProductVersion | null }>(
    `query ProductVersion($id: UUID!) { productVersion(id: $id) { ${versionFields(withPricing)} } }`,
    { id },
  )
  return data.productVersion
}

export async function getProductAuditTrail(
  request: GraphQLRequest,
  productId: string,
  versionId: string | null,
  page: number,
  pageSize = 20,
): Promise<Page<ProductAuditRecord>> {
  const data = await request<{ product: { auditTrail: Page<ProductAuditRecord> } | null }>(
    `query ProductAuditTrail($id: UUID!, $versionId: UUID, $page: Int!, $pageSize: Int!) {
      product(id: $id) {
        auditTrail(versionId: $versionId, page: $page, pageSize: $pageSize) {
          items { id action actorId details productVersionId reason occurredAt }
          ${PAGE_FIELDS}
        }
      }
    }`,
    { id: productId, versionId, page, pageSize },
  )
  if (!data.product) throw new Error('Product not found.')
  return data.product.auditTrail
}

export async function checkEligibility(
  request: GraphQLRequest,
  input: CheckEligibilityInput,
): Promise<EligibilityResult> {
  const data = await request<{ checkEligibility: EligibilityResult }>(
    `query CheckEligibility($input: CheckEligibilityInput!) {
      checkEligibility(input: $input) { isEligible failures { ruleId ruleType message } }
    }`,
    { input },
  )
  return data.checkEligibility
}

export async function createProduct(
  request: GraphQLRequest,
  input: CreateProductInput,
): Promise<{ product: { id: string }; version: { id: string } }> {
  const data = await request<{
    createProduct: { product: { id: string }; version: { id: string } }
  }>(
    `mutation CreateProduct($input: CreateProductInput!) {
      createProduct(input: $input) { product { id } version { id } }
    }`,
    { input },
  )
  return data.createProduct
}

export async function updateProductDetails(
  request: GraphQLRequest,
  input: UpdateProductDetailsInput,
): Promise<Product> {
  const data = await request<{ updateProductDetails: Product }>(
    `mutation UpdateProductDetails($input: UpdateProductDetailsInput!) {
      updateProductDetails(input: $input) { ${PRODUCT_FIELDS} }
    }`,
    { input },
  )
  return data.updateProductDetails
}

type VersionRef = { versionId: string }
type PlanRef = VersionRef & { planId: string }
type CoverageRef = PlanRef & { coverageId: string }

/**
 * Every mutation that changes one version, with the GraphQL type of its single `input` argument.
 * Each returns the whole updated ProductVersion.
 */
export type VersionMutations = {
  createProductVersion: CreateProductVersionInput
  updateProductVersionTerms: VersionRef & {
    currency: string
    effectiveFrom: string | null
    effectiveTo: string | null
    distributionChannels: DistributionChannel[]
    changeNotes: string | null
  }
  addPlan: VersionRef & { code: string; name: string; description: string | null; annualLimit: number | null }
  updatePlan: PlanRef & { name: string; description: string | null; annualLimit: number | null }
  removePlan: PlanRef
  setPlanPremium: PlanRef & {
    basis: PremiumRatingBasis
    flatAnnualPremium: number | null
    ageBands: PremiumAgeBand[] | null
  }
  addCoverage: PlanRef & { code: string; terms: CoverageTermsInput }
  updateCoverage: CoverageRef & { terms: CoverageTermsInput }
  removeCoverage: CoverageRef
  addBenefit: CoverageRef & { code: string; name: string; description: string | null; limit: BenefitLimit }
  updateBenefit: CoverageRef & {
    benefitId: string
    name: string
    description: string | null
    limit: BenefitLimit
  }
  removeBenefit: CoverageRef & { benefitId: string }
  addEligibilityRule: VersionRef & {
    planId: string | null
    type: EligibilityRuleType
    minAge: number | null
    maxAge: number | null
    countries: string[] | null
  }
  removeEligibilityRule: VersionRef & { ruleId: string }
  submitProductVersion: VersionRef
  approveProductVersion: VersionRef & { comment: string | null }
  rejectProductVersion: VersionRef & { reason: string }
  publishProductVersion: VersionRef
  suspendProductVersion: VersionRef & { reason: string }
  reactivateProductVersion: VersionRef
  retireProductVersion: VersionRef & { reason: string }
}

export type VersionMutationName = keyof VersionMutations

const INPUT_TYPES: Record<VersionMutationName, string> = {
  createProductVersion: 'CreateProductVersionInput',
  updateProductVersionTerms: 'UpdateProductVersionTermsInput',
  addPlan: 'AddPlanInput',
  updatePlan: 'UpdatePlanInput',
  removePlan: 'PlanRefInput',
  setPlanPremium: 'SetPlanPremiumInput',
  addCoverage: 'AddCoverageInput',
  updateCoverage: 'UpdateCoverageInput',
  removeCoverage: 'CoverageRefInput',
  addBenefit: 'AddBenefitInput',
  updateBenefit: 'UpdateBenefitInput',
  removeBenefit: 'BenefitRefInput',
  addEligibilityRule: 'AddEligibilityRuleInput',
  removeEligibilityRule: 'EligibilityRuleRefInput',
  submitProductVersion: 'ProductVersionRefInput',
  approveProductVersion: 'ApproveProductVersionInput',
  rejectProductVersion: 'ProductVersionReasonInput',
  publishProductVersion: 'ProductVersionRefInput',
  suspendProductVersion: 'ProductVersionReasonInput',
  reactivateProductVersion: 'ProductVersionRefInput',
  retireProductVersion: 'ProductVersionReasonInput',
}

export async function mutateVersion<TName extends VersionMutationName>(
  request: GraphQLRequest,
  name: TName,
  input: VersionMutations[TName],
  withPricing: boolean,
): Promise<ProductVersion> {
  const data = await request<Record<string, ProductVersion>>(
    `mutation ${name[0]!.toUpperCase()}${name.slice(1)}($input: ${INPUT_TYPES[name]}!) {
      ${name}(input: $input) { ${versionFields(withPricing)} }
    }`,
    { input },
  )
  return data[name]!
}
