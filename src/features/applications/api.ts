import type { GraphQLRequest } from '@/features/auth/use-graphql'
import { PREMIUM_FIELDS } from '@/features/quotations/api'
import type {
  Application,
  ApplicantInput,
  ApplicationConnection,
  ApplicationDocumentInput,
  ApplicationFilter,
  InsuredPartyInput,
} from './types'

const PAGE_FIELDS = 'page pageSize totalCount totalPages hasNextPage hasPreviousPage'
const PRODUCT_FIELDS = 'productId productCode productName versionId versionNumber currency planId planCode planName'
const IDENTIFICATION = 'identification { type number issuingCountry }'

const SUMMARY_FIELDS = `
  id applicationNumber customerId quotationId status createdAt submittedAt
  acceptedQuotation { quoteNumber product { ${PRODUCT_FIELDS} } period { startDate endDate days } premium { totalPremium currency } }
`
const APPLICATION_FIELDS = `
  id applicationNumber customerId quotationId productId status statusReason createdAt createdBy
  submittedAt submittedBy decidedAt underwritingReference
  acceptedQuotation {
    quotationId quoteNumber revisionNumber paymentFrequency discountCodes pricingRuleVersion acceptedAt
    product { ${PRODUCT_FIELDS} }
    coverages { coverageId code name isOptional }
    insureds { reference dateOfBirth gender smoker occupationClass countryOfResidence }
    period { startDate endDate days }
    premium { ${PREMIUM_FIELDS} }
  }
  applicant {
    type name dateOfBirthOrIncorporation email phone missingInformation
    ${IDENTIFICATION}
    address { line1 line2 city state postalCode countryCode }
    attributes { key value }
  }
  insuredParties {
    id partyType relationship
    information { name dateOfBirth gender description ${IDENTIFICATION} attributes { key value } }
  }
  documents { id documentType documentReference status }
  informationRequests { id underwritingReference requestedItems message requestedAt respondedAt response }
  statusHistory { sequence fromStatus toStatus actorId reason occurredAt }
`

export async function searchApplications(
  request: GraphQLRequest,
  filter: ApplicationFilter,
): Promise<ApplicationConnection> {
  const data = await request<{ myApplications: ApplicationConnection }>(
    `query Applications($input: ApplicationFilterInput) {
      myApplications(input: $input) { items { ${SUMMARY_FIELDS} } ${PAGE_FIELDS} }
    }`,
    { input: filter },
  )
  return data.myApplications
}

export async function findApplicationByNumber(
  request: GraphQLRequest,
  applicationNumber: string,
): Promise<{ id: string } | null> {
  const data = await request<{ applicationByNumber: { id: string } | null }>(
    `query ApplicationByNumber($n: String!) { applicationByNumber(applicationNumber: $n) { id } }`,
    { n: applicationNumber },
  )
  return data.applicationByNumber
}

export async function getApplication(request: GraphQLRequest, id: string): Promise<Application | null> {
  const data = await request<{ application: Application | null }>(
    `query Application($id: UUID!) { application(id: $id) { ${APPLICATION_FIELDS} } }`,
    { id },
  )
  return data.application
}

/**
 * Every mutation on one application, with its input. updateApplication and
 * provideAdditionalInformation replace each list they are given (applicant, insured parties,
 * documents) as a whole; a list left out is kept.
 */
export type ApplicationMutations = {
  updateApplication: {
    applicationId: string
    applicant?: ApplicantInput
    insuredParties?: InsuredPartyInput[]
    documents?: ApplicationDocumentInput[]
  }
  submitApplication: { applicationId: string }
  withdrawApplication: { applicationId: string; reason: string | null }
  provideAdditionalInformation: {
    applicationId: string
    response: string | null
    applicant?: ApplicantInput
    insuredParties?: InsuredPartyInput[]
    documents?: ApplicationDocumentInput[]
  }
}

export type ApplicationMutationName = keyof ApplicationMutations

const INPUT_TYPES: Record<ApplicationMutationName, string> = {
  updateApplication: 'UpdateApplicationInput',
  submitApplication: 'SubmitApplicationInput',
  withdrawApplication: 'WithdrawApplicationInput',
  provideAdditionalInformation: 'ProvideAdditionalInformationInput',
}

export async function mutateApplication<TName extends ApplicationMutationName>(
  request: GraphQLRequest,
  name: TName,
  input: ApplicationMutations[TName],
): Promise<Application> {
  const data = await request<Record<string, Application>>(
    `mutation ${name[0]!.toUpperCase()}${name.slice(1)}($input: ${INPUT_TYPES[name]}!) {
      ${name}(input: $input) { ${APPLICATION_FIELDS} }
    }`,
    { input },
  )
  return data[name]!
}
