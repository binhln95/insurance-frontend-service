import type { GraphQLRequest } from '@/features/auth/use-graphql'
import type {
  AssignUnderwriterInput,
  CaseSnapshots,
  CreateRuleSetInput,
  ManualDecisionInput,
  Pagination,
  ReassessInput,
  RequestInformationInput,
  RuleSetStatus,
  UnderwritingCase,
  UnderwritingCaseFilter,
  UnderwritingCasePage,
  UnderwritingRuleSet,
} from './types'

const PAGE_FIELDS = 'page pageSize totalCount totalPages hasNextPage hasPreviousPage'
const HEADER_FIELDS = `
  id quotationId applicationId applicationNumber customerId productId status channel attemptNumber
  submittedAt completedAt createdBy
`
const SUMMARY_FIELDS = `
  ${HEADER_FIELDS}
  currentAssessment { id riskScore riskLevel outcome }
  decision { id decisionType decisionSource }
  referral { id reviewStatus assignedUnderwriterId }
`
const ASSESSMENT_FIELDS = `
  id underwritingCaseId assessmentNumber snapshotVersion ruleSetId ruleSetVersion riskScore riskLevel status
  outcome evaluatedAt completedAt
  ruleResults { id ruleId ruleCode ruleType ruleVersion result resultCode score evaluatedAt details { key value } }
`
const DECISION_FIELDS = `
  id underwritingCaseId assessmentId decisionType decisionSource reasonCodes requestedItems decidedAt decidedBy
  conditions { id conditionType code description metadata { key value } }
`
const REFERRAL_FIELDS = `
  id underwritingCaseId assessmentId referralReason reasonCodes assignedUnderwriterId assignedBy reviewStatus
  referredAt assignedAt completedAt
`
/** `note` is left out of decisions: it needs underwriting:review, so it is asked for only when the user holds it. */
function caseFields(withNotes: boolean): string {
  const decision = withNotes ? `${DECISION_FIELDS} note` : DECISION_FIELDS
  return `
    ${HEADER_FIELDS}
    currentAssessment { ${ASSESSMENT_FIELDS} }
    assessments { ${ASSESSMENT_FIELDS} }
    decision { ${decision} }
    decisions { ${decision} }
    referral { ${REFERRAL_FIELDS} }
    referrals { ${REFERRAL_FIELDS} }
    history { id fromStatus toStatus action actorId note occurredAt }
  `
}

const SNAPSHOT_FIELDS = `
  version channel receivedBy receivedAt
  data {
    hasRiskDetails productVersionId planId currency sumInsured totalPremium coverageStartDate coverageEndDate
    coverageCodes insuredPartyCount
    insureds {
      reference dateOfBirth gender smoker occupationClass heightCm weightKg countryOfResidence bodyMassIndex
      medicalDeclaration { completed conditions }
    }
  }
`

const PARAMETER_FIELDS = `
  maxAge minAge requiredItems declineConditions referConditions excludeConditions referUnlistedConditions
  autoApprovalLimit maximumLimit loadingPercent referSmokers referAboveClass declineAboveClass minBmi maxBmi
  maxInsureds scoreWeight
`
const RULE_SET_FIELDS = `
  id productId version versionNumber isBuiltIn name description status effectiveFrom effectiveTo createdAt createdBy
  rules { id code name description ruleType priority isActive parameters { ${PARAMETER_FIELDS} } }
`

// ---- Cases ----------------------------------------------------------------------------------------------------

export async function searchCases(
  request: GraphQLRequest,
  filter: UnderwritingCaseFilter,
  pagination: Pagination,
): Promise<UnderwritingCasePage> {
  const data = await request<{ underwritingCases: UnderwritingCasePage }>(
    `query UnderwritingCases($filter: UnderwritingCaseFilterInput, $pagination: PaginationInput) {
      underwritingCases(filter: $filter, pagination: $pagination) { items { ${SUMMARY_FIELDS} } ${PAGE_FIELDS} }
    }`,
    { filter, pagination },
  )
  return data.underwritingCases
}

export async function getCase(
  request: GraphQLRequest,
  id: string,
  withNotes: boolean,
): Promise<UnderwritingCase | null> {
  const data = await request<{ underwritingCase: UnderwritingCase | null }>(
    `query UnderwritingCase($id: UUID!) { underwritingCase(id: $id) { ${caseFields(withNotes)} } }`,
    { id },
  )
  return data.underwritingCase
}

/** The risk snapshots of a case. Sensitive (personal and medical data): each read is audited by the service. */
export async function getCaseSnapshots(request: GraphQLRequest, id: string): Promise<CaseSnapshots | null> {
  const data = await request<{ underwritingCase: CaseSnapshots | null }>(
    `query UnderwritingCaseSnapshots($id: UUID!) {
      underwritingCase(id: $id) { currentSnapshot { ${SNAPSHOT_FIELDS} } snapshots { ${SNAPSHOT_FIELDS} } }
    }`,
    { id },
  )
  return data.underwritingCase
}

/** Every mutation on one case, with its input. Each returns something different; the case is then refetched. */
export type CaseMutations = {
  assignUnderwriter: AssignUnderwriterInput
  submitManualUnderwritingDecision: ManualDecisionInput
  requestAdditionalInformation: RequestInformationInput
  reassessUnderwritingCase: ReassessInput
  cancelUnderwritingCase: { underwritingCaseId: string; reason: string | null }
}

export type CaseMutationName = keyof CaseMutations

export async function mutateCase<TName extends CaseMutationName>(
  request: GraphQLRequest,
  name: TName,
  input: CaseMutations[TName],
): Promise<void> {
  switch (name) {
    case 'assignUnderwriter':
      await request(
        `mutation AssignUnderwriter($input: AssignUnderwriterInput!) { assignUnderwriter(input: $input) { id } }`,
        { input },
      )
      return
    case 'submitManualUnderwritingDecision':
      await request(
        `mutation Decide($input: ManualUnderwritingDecisionInput!) { submitManualUnderwritingDecision(input: $input) { id } }`,
        { input },
      )
      return
    case 'requestAdditionalInformation':
      await request(
        `mutation RequestInformation($input: RequestAdditionalInformationInput!) {
          requestAdditionalInformation(input: $input) { id }
        }`,
        { input },
      )
      return
    case 'reassessUnderwritingCase':
      await request(
        `mutation Reassess($input: ReassessUnderwritingCaseInput!) { reassessUnderwritingCase(input: $input) { id } }`,
        { input },
      )
      return
    case 'cancelUnderwritingCase': {
      const { underwritingCaseId, reason } = input as CaseMutations['cancelUnderwritingCase']
      await request(
        `mutation CancelCase($id: UUID!, $reason: String) { cancelUnderwritingCase(id: $id, reason: $reason) { id } }`,
        { id: underwritingCaseId, reason },
      )
      return
    }
  }
}

// ---- Rule sets ------------------------------------------------------------------------------------------------

export type RuleSetSearch = { productId?: string; includeTenantDefault: boolean; status?: RuleSetStatus }

export async function listRuleSets(request: GraphQLRequest, search: RuleSetSearch): Promise<UnderwritingRuleSet[]> {
  const data = await request<{ underwritingRuleSets: UnderwritingRuleSet[] }>(
    `query UnderwritingRuleSets($productId: UUID, $includeTenantDefault: Boolean!, $status: RuleSetStatus) {
      underwritingRuleSets(productId: $productId, includeTenantDefault: $includeTenantDefault, status: $status) {
        ${RULE_SET_FIELDS}
      }
    }`,
    { ...search },
  )
  return data.underwritingRuleSets
}

export async function getRuleSet(request: GraphQLRequest, id: string): Promise<UnderwritingRuleSet | null> {
  const data = await request<{ underwritingRuleSet: UnderwritingRuleSet | null }>(
    `query UnderwritingRuleSet($id: UUID!) { underwritingRuleSet(id: $id) { ${RULE_SET_FIELDS} } }`,
    { id },
  )
  return data.underwritingRuleSet
}

export async function getRuleSetInForce(request: GraphQLRequest, productId: string): Promise<UnderwritingRuleSet> {
  const data = await request<{ underwritingRuleSetInForce: UnderwritingRuleSet }>(
    `query RuleSetInForce($productId: UUID!) { underwritingRuleSetInForce(productId: $productId) { ${RULE_SET_FIELDS} } }`,
    { productId },
  )
  return data.underwritingRuleSetInForce
}

export async function createRuleSet(request: GraphQLRequest, input: CreateRuleSetInput): Promise<UnderwritingRuleSet> {
  const data = await request<{ createUnderwritingRuleSet: UnderwritingRuleSet }>(
    `mutation CreateRuleSet($input: CreateUnderwritingRuleSetInput!) {
      createUnderwritingRuleSet(input: $input) { ${RULE_SET_FIELDS} }
    }`,
    { input },
  )
  return data.createUnderwritingRuleSet
}

export async function activateRuleSet(
  request: GraphQLRequest,
  id: string,
  effectiveFrom: string | null,
): Promise<UnderwritingRuleSet> {
  const data = await request<{ activateUnderwritingRuleSet: UnderwritingRuleSet }>(
    `mutation ActivateRuleSet($id: UUID!, $effectiveFrom: DateTime) {
      activateUnderwritingRuleSet(id: $id, effectiveFrom: $effectiveFrom) { ${RULE_SET_FIELDS} }
    }`,
    { id, effectiveFrom },
  )
  return data.activateUnderwritingRuleSet
}

export async function retireRuleSet(request: GraphQLRequest, id: string): Promise<UnderwritingRuleSet> {
  const data = await request<{ retireUnderwritingRuleSet: UnderwritingRuleSet }>(
    `mutation RetireRuleSet($id: UUID!) { retireUnderwritingRuleSet(id: $id) { ${RULE_SET_FIELDS} } }`,
    { id },
  )
  return data.retireUnderwritingRuleSet
}
