/** Types of the underwriting service's GraphQL schema (subgraph "underwriting"). */

export type SubmissionChannel = 'API' | 'EVENT'

export type UnderwritingCaseStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'ASSESSING'
  | 'PENDING_INFORMATION'
  | 'REFERRED'
  | 'COMPLETED'
  | 'CANCELLED'

export type DecisionType =
  | 'APPROVED'
  | 'APPROVED_WITH_CONDITIONS'
  | 'DECLINED'
  | 'MORE_INFORMATION_REQUIRED'
  | 'REFERRED'

export type RiskLevel = 'LOW' | 'MODERATE' | 'HIGH' | 'VERY_HIGH'
export type AssessmentStatus = 'COMPLETED'

export type RuleType =
  | 'RISK_DETAILS_PRESENT'
  | 'REQUIRED_INFORMATION'
  | 'MAXIMUM_AGE'
  | 'MINIMUM_AGE'
  | 'MEDICAL_CONDITION'
  | 'COVERAGE_LIMIT'
  | 'SMOKER'
  | 'OCCUPATION_CLASS'
  | 'BODY_MASS_INDEX'
  | 'INSURED_COUNT'

export type RuleResult = 'PASS' | 'NOT_APPLICABLE' | 'CONDITION' | 'REFER' | 'MORE_INFORMATION' | 'DECLINE'
export type DecisionSource = 'AUTOMATED' | 'MANUAL'
export type ConditionType = 'EXCLUSION' | 'PREMIUM_LOADING' | 'REDUCED_COVERAGE' | 'ADDITIONAL_DOCUMENTATION'
export type ReferralReviewStatus = 'PENDING_ASSIGNMENT' | 'ASSIGNED' | 'COMPLETED' | 'WITHDRAWN'
export type RuleSetStatus = 'DRAFT' | 'ACTIVE' | 'RETIRED'

export type KeyValue = { key: string; value: string }

export type MedicalDeclaration = { completed: boolean; conditions: string[] }

export type InsuredRiskProfile = {
  reference: string
  dateOfBirth: string | null
  gender: string | null
  smoker: boolean | null
  occupationClass: number | null
  heightCm: number | null
  weightKg: number | null
  countryOfResidence: string | null
  medicalDeclaration: MedicalDeclaration | null
  bodyMassIndex: number | null
}

export type ApplicationSnapshot = {
  hasRiskDetails: boolean
  productVersionId: string | null
  planId: string | null
  currency: string | null
  sumInsured: number | null
  totalPremium: number | null
  coverageStartDate: string | null
  coverageEndDate: string | null
  coverageCodes: string[]
  insuredPartyCount: number
  insureds: InsuredRiskProfile[]
}

export type CaseSnapshot = {
  version: number
  channel: SubmissionChannel
  data: ApplicationSnapshot
  receivedBy: string | null
  receivedAt: string
}

export type AssessmentRuleResult = {
  id: string
  ruleId: string | null
  ruleCode: string
  ruleType: RuleType
  ruleVersion: string
  result: RuleResult
  resultCode: string
  score: number
  evaluatedAt: string
  details: KeyValue[]
}

export type RiskAssessment = {
  id: string
  underwritingCaseId: string
  assessmentNumber: number
  snapshotVersion: number
  ruleSetId: string | null
  ruleSetVersion: string
  riskScore: number
  riskLevel: RiskLevel
  status: AssessmentStatus
  outcome: DecisionType
  evaluatedAt: string
  completedAt: string | null
  ruleResults: AssessmentRuleResult[]
}

export type UnderwritingCondition = {
  id: string
  conditionType: ConditionType
  code: string
  description: string
  metadata: KeyValue[]
}

export type UnderwritingDecision = {
  id: string
  underwritingCaseId: string
  assessmentId: string | null
  decisionType: DecisionType
  decisionSource: DecisionSource
  reasonCodes: string[]
  requestedItems: string[]
  decidedAt: string
  decidedBy: string | null
  /** Null without underwriting:review. */
  note: string | null
  conditions: UnderwritingCondition[]
}

export type UnderwritingReferral = {
  id: string
  underwritingCaseId: string
  assessmentId: string | null
  referralReason: string
  reasonCodes: string[]
  assignedUnderwriterId: string | null
  assignedBy: string | null
  reviewStatus: ReferralReviewStatus
  referredAt: string
  assignedAt: string | null
  completedAt: string | null
}

export type UnderwritingCaseHistoryEntry = {
  id: string
  fromStatus: UnderwritingCaseStatus | null
  toStatus: UnderwritingCaseStatus
  action: string
  actorId: string | null
  note: string | null
  occurredAt: string
}

type CaseHeader = {
  id: string
  quotationId: string
  applicationId: string | null
  applicationNumber: string | null
  customerId: string
  productId: string
  status: UnderwritingCaseStatus
  channel: SubmissionChannel
  attemptNumber: number
  submittedAt: string
  completedAt: string | null
  createdBy: string | null
}

export type UnderwritingCaseSummary = CaseHeader & {
  currentAssessment: Pick<RiskAssessment, 'id' | 'riskScore' | 'riskLevel' | 'outcome'> | null
  decision: Pick<UnderwritingDecision, 'id' | 'decisionType' | 'decisionSource'> | null
  referral: Pick<UnderwritingReferral, 'id' | 'reviewStatus' | 'assignedUnderwriterId'> | null
}

export type UnderwritingCase = CaseHeader & {
  currentAssessment: RiskAssessment | null
  assessments: RiskAssessment[]
  decision: UnderwritingDecision | null
  decisions: UnderwritingDecision[]
  referral: UnderwritingReferral | null
  referrals: UnderwritingReferral[]
  history: UnderwritingCaseHistoryEntry[]
}

/** The risk snapshot, read apart from the case: it needs underwriting:review and every read is audited. */
export type CaseSnapshots = {
  currentSnapshot: CaseSnapshot
  snapshots: CaseSnapshot[]
}

export type UnderwritingCasePage = {
  items: UnderwritingCaseSummary[]
  page: number
  pageSize: number
  totalCount: number
  totalPages: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

export type UnderwritingCaseFilter = {
  status?: UnderwritingCaseStatus
  quotationId?: string
  applicationId?: string
  customerId?: string
  productId?: string
  assignedUnderwriterId?: string
  unassignedOnly?: boolean
}

export type Pagination = { page: number; pageSize: number }

export type RuleParameters = {
  maxAge: number | null
  minAge: number | null
  requiredItems: string[] | null
  declineConditions: string[] | null
  referConditions: string[] | null
  excludeConditions: string[] | null
  referUnlistedConditions: boolean | null
  autoApprovalLimit: number | null
  maximumLimit: number | null
  loadingPercent: number | null
  referSmokers: boolean | null
  referAboveClass: number | null
  declineAboveClass: number | null
  minBmi: number | null
  maxBmi: number | null
  maxInsureds: number | null
  scoreWeight: number | null
}

export type UnderwritingRule = {
  id: string | null
  code: string
  name: string
  description: string | null
  ruleType: RuleType
  priority: number
  parameters: RuleParameters
  isActive: boolean
}

export type UnderwritingRuleSet = {
  /** Null for the built-in default rule set. */
  id: string | null
  productId: string | null
  version: string
  versionNumber: number
  isBuiltIn: boolean
  name: string
  description: string | null
  status: RuleSetStatus
  effectiveFrom: string | null
  effectiveTo: string | null
  createdAt: string | null
  createdBy: string | null
  rules: UnderwritingRule[]
}

// ---- Inputs ---------------------------------------------------------------------------------------------------

export type ConditionInput = { type: ConditionType; code: string; description: string; metadata?: KeyValue[] }

export type ManualDecisionInput = {
  underwritingCaseId: string
  decisionType: Exclude<DecisionType, 'REFERRED'>
  reasonCodes?: string[]
  conditions?: ConditionInput[]
  requestedItems?: string[]
  note?: string | null
}

export type RequestInformationInput = {
  underwritingCaseId: string
  requestedItems: string[]
  reasonCodes?: string[]
  note?: string | null
}

export type AssignUnderwriterInput = { underwritingCaseId: string; underwriterId?: string | null }

export type ReassessInput = { underwritingCaseId: string }

export type RuleParametersInput = Partial<RuleParameters>

export type UnderwritingRuleInput = {
  code: string
  name: string
  description?: string | null
  ruleType: RuleType
  priority: number
  parameters: RuleParametersInput
  isActive: boolean
}

export type CreateRuleSetInput = {
  name: string
  description?: string | null
  productId?: string | null
  rules: UnderwritingRuleInput[]
}
