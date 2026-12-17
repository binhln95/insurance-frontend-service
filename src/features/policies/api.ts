import type { GraphQLRequest } from '@/features/auth/use-graphql'
import type {
  AddPolicyDocumentInput,
  CreateEndorsementInput,
  CreateRenewalInput,
  IssuePolicyInput,
  Pagination,
  Policy,
  PolicyEndorsement,
  PolicyFilter,
  PolicyPage,
  PolicyParties,
  PolicyRenewal,
  PolicySummary,
} from './types'

const PAGE_FIELDS = 'page pageSize totalCount totalPages hasNextPage hasPreviousPage'
const SUMMARY_FIELDS = `
  id policyNumber customerId productId applicationNumber status effectiveDate expirationDate premiumAmount currency
  paymentFrequency channel issuedAt previousPolicyId
`
const DOCUMENT_FIELDS = 'id policyId documentType documentVersion fileName storageKey generatedAt createdAt'
/** Everything but the personal-data snapshots, whose reads are audited: see getPolicyParties. */
const POLICY_FIELDS = `
  ${SUMMARY_FIELDS}
  tenantId productVersionId planId applicationId quotationId underwritingReference issuedBy paymentRequired
  paymentReference paymentConfirmedAt activatedAt suspendedAt cancelledAt cancellationEffectiveDate cancellationReason
  terminatedAt
  coverages { id coverageCode coverageName sumInsured currency premiumAmount }
  documents { ${DOCUMENT_FIELDS} }
  history { id action previousStatus newStatus changes { key value } reason performedBy createdAt }
`
const POLICYHOLDER_FIELDS = 'customerId partyType fullName dateOfBirth identificationNumber email phoneNumber address'
const VALUES_FIELDS = `
  policyholder { ${POLICYHOLDER_FIELDS} }
  insuredParties { fullName relationship customerId dateOfBirth gender identificationNumber }
  beneficiaries { fullName relationship allocationPercentage identificationNumber }
  coverages { coverageCode coverageName sumInsured premiumAmount }
  premiumAmount
`
const ENDORSEMENT_FIELDS = `
  id endorsementNumber policyId policyNumber endorsementType status reason effectiveDate requestedBy requestedAt
  decidedBy approvedAt rejectedAt rejectionReason
  previousValues { ${VALUES_FIELDS} }
  newValues { ${VALUES_FIELDS} }
`
const RENEWAL_FIELDS = `
  id policyId policyNumber status effectiveDate expirationDate premiumAmount currency requestedBy offeredAt decidedBy
  decidedAt declineReason renewedPolicyId renewedPolicyNumber
`

// ---- Policies -------------------------------------------------------------------------------------------------

export async function searchPolicies(
  request: GraphQLRequest,
  filter: PolicyFilter,
  pagination: Pagination,
): Promise<PolicyPage> {
  const data = await request<{ policies: PolicyPage }>(
    `query Policies($filter: PolicyFilterInput, $pagination: PaginationInput) {
      policies(filter: $filter, pagination: $pagination) { items { ${SUMMARY_FIELDS} } ${PAGE_FIELDS} }
    }`,
    { filter, pagination },
  )
  return data.policies
}

export async function getPolicy(request: GraphQLRequest, id: string): Promise<Policy | null> {
  const data = await request<{ policy: Policy | null }>(
    `query Policy($id: UUID!) { policy(id: $id) { ${POLICY_FIELDS} } }`,
    { id },
  )
  return data.policy
}

export async function getPolicyByNumber(request: GraphQLRequest, policyNumber: string): Promise<PolicySummary | null> {
  const data = await request<{ policyByNumber: PolicySummary | null }>(
    `query PolicyByNumber($policyNumber: String!) { policyByNumber(policyNumber: $policyNumber) { ${SUMMARY_FIELDS} } }`,
    { policyNumber },
  )
  return data.policyByNumber
}

/** The policyholder, insured parties and beneficiaries. Personal data: each read is audited by the service. */
export async function getPolicyParties(request: GraphQLRequest, id: string): Promise<PolicyParties | null> {
  const data = await request<{ policy: PolicyParties | null }>(
    `query PolicyParties($id: UUID!) {
      policy(id: $id) {
        policyholder { ${POLICYHOLDER_FIELDS} }
        insuredParties { id customerId fullName dateOfBirth gender identificationNumber relationship }
        beneficiaries { id fullName relationship identificationNumber allocationPercentage }
      }
    }`,
    { id },
  )
  return data.policy
}

export async function issuePolicy(request: GraphQLRequest, input: IssuePolicyInput): Promise<{ id: string; policyNumber: string }> {
  const data = await request<{ issuePolicy: { id: string; policyNumber: string } }>(
    `mutation IssuePolicy($input: IssuePolicyInput!) { issuePolicy(input: $input) { id policyNumber } }`,
    { input },
  )
  return data.issuePolicy
}

/** Every lifecycle mutation on one policy, with its input. Each returns the policy, which is then refetched. */
export type PolicyMutations = {
  activatePolicy: { policyId: string; paymentReference: string | null }
  cancelPolicy: { policyId: string; cancellationReason: string; effectiveDate: string }
  suspendPolicy: { policyId: string; reason: string }
  reinstatePolicy: { policyId: string; reason: string }
  addPolicyDocument: AddPolicyDocumentInput
  createEndorsement: CreateEndorsementInput
  createRenewal: CreateRenewalInput
}

export type PolicyMutationName = keyof PolicyMutations

const MUTATION_DOCUMENTS: Record<PolicyMutationName, string> = {
  activatePolicy: `mutation ActivatePolicy($input: ActivatePolicyInput!) { activatePolicy(input: $input) { id } }`,
  cancelPolicy: `mutation CancelPolicy($input: CancelPolicyInput!) { cancelPolicy(input: $input) { id } }`,
  suspendPolicy: `mutation SuspendPolicy($input: SuspendPolicyInput!) { suspendPolicy(input: $input) { id } }`,
  reinstatePolicy: `mutation ReinstatePolicy($input: ReinstatePolicyInput!) { reinstatePolicy(input: $input) { id } }`,
  addPolicyDocument: `mutation AddPolicyDocument($input: AddPolicyDocumentInput!) { addPolicyDocument(input: $input) { id } }`,
  createEndorsement: `mutation CreateEndorsement($input: CreateEndorsementInput!) { createEndorsement(input: $input) { id } }`,
  createRenewal: `mutation CreateRenewal($input: CreateRenewalInput!) { createRenewal(input: $input) { id } }`,
}

export async function mutatePolicy<TName extends PolicyMutationName>(
  request: GraphQLRequest,
  name: TName,
  input: PolicyMutations[TName],
): Promise<void> {
  await request(MUTATION_DOCUMENTS[name], { input })
}

// ---- Endorsements and renewals --------------------------------------------------------------------------------

export async function getEndorsements(request: GraphQLRequest, policyId: string): Promise<PolicyEndorsement[]> {
  const data = await request<{ policyEndorsements: PolicyEndorsement[] }>(
    `query PolicyEndorsements($policyId: UUID!) { policyEndorsements(policyId: $policyId) { ${ENDORSEMENT_FIELDS} } }`,
    { policyId },
  )
  return data.policyEndorsements
}

export async function getRenewals(request: GraphQLRequest, policyId: string): Promise<PolicyRenewal[]> {
  const data = await request<{ policyRenewals: PolicyRenewal[] }>(
    `query PolicyRenewals($policyId: UUID!) { policyRenewals(policyId: $policyId) { ${RENEWAL_FIELDS} } }`,
    { policyId },
  )
  return data.policyRenewals
}

/** Decisions on an endorsement or a renewal offer. */
export type DecisionMutations = {
  approveEndorsement: { endorsementId: string }
  rejectEndorsement: { endorsementId: string; reason: string }
  approveRenewal: { renewalId: string }
  declineRenewal: { renewalId: string; reason: string }
}

export type DecisionMutationName = keyof DecisionMutations

const DECISION_DOCUMENTS: Record<DecisionMutationName, string> = {
  approveEndorsement: `mutation ApproveEndorsement($input: ApproveEndorsementInput!) { approveEndorsement(input: $input) { id } }`,
  rejectEndorsement: `mutation RejectEndorsement($input: RejectEndorsementInput!) { rejectEndorsement(input: $input) { id } }`,
  approveRenewal: `mutation ApproveRenewal($input: ApproveRenewalInput!) { approveRenewal(input: $input) { id } }`,
  declineRenewal: `mutation DeclineRenewal($input: DeclineRenewalInput!) { declineRenewal(input: $input) { id } }`,
}

export async function decide<TName extends DecisionMutationName>(
  request: GraphQLRequest,
  name: TName,
  input: DecisionMutations[TName],
): Promise<void> {
  await request(DECISION_DOCUMENTS[name], { input })
}
