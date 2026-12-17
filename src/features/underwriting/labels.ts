import type {
  ConditionType,
  DecisionSource,
  DecisionType,
  ReferralReviewStatus,
  RiskLevel,
  RuleParameters,
  RuleResult,
  RuleSetStatus,
  RuleType,
  SubmissionChannel,
  UnderwritingCaseStatus,
} from './types'

export const CASE_STATUS_LABELS: Record<UnderwritingCaseStatus, string> = {
  DRAFT: 'Draft',
  SUBMITTED: 'Submitted',
  ASSESSING: 'Assessing',
  PENDING_INFORMATION: 'Waiting for information',
  REFERRED: 'Referred',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
}

export const DECISION_LABELS: Record<DecisionType, string> = {
  APPROVED: 'Approved',
  APPROVED_WITH_CONDITIONS: 'Approved with conditions',
  DECLINED: 'Declined',
  MORE_INFORMATION_REQUIRED: 'More information required',
  REFERRED: 'Referred to an underwriter',
}

export const DECISION_SOURCE_LABELS: Record<DecisionSource, string> = {
  AUTOMATED: 'Automated',
  MANUAL: 'Manual',
}

export const RISK_LEVEL_LABELS: Record<RiskLevel, string> = {
  LOW: 'Low',
  MODERATE: 'Moderate',
  HIGH: 'High',
  VERY_HIGH: 'Very high',
}

export const RULE_RESULT_LABELS: Record<RuleResult, string> = {
  PASS: 'Pass',
  NOT_APPLICABLE: 'Not applicable',
  CONDITION: 'Condition',
  REFER: 'Refer',
  MORE_INFORMATION: 'More information',
  DECLINE: 'Decline',
}

export const CONDITION_TYPE_LABELS: Record<ConditionType, string> = {
  EXCLUSION: 'Exclusion',
  PREMIUM_LOADING: 'Premium loading',
  REDUCED_COVERAGE: 'Reduced coverage',
  ADDITIONAL_DOCUMENTATION: 'Additional documentation',
}

export const REFERRAL_STATUS_LABELS: Record<ReferralReviewStatus, string> = {
  PENDING_ASSIGNMENT: 'Waiting for an underwriter',
  ASSIGNED: 'Assigned',
  COMPLETED: 'Completed',
  WITHDRAWN: 'Withdrawn',
}

export const RULE_SET_STATUS_LABELS: Record<RuleSetStatus, string> = {
  DRAFT: 'Draft',
  ACTIVE: 'Active',
  RETIRED: 'Retired',
}

export const CHANNEL_LABELS: Record<SubmissionChannel, string> = {
  API: 'Submitted by a user',
  EVENT: 'Submitted by the application',
}

export const RULE_TYPE_LABELS: Record<RuleType, string> = {
  RISK_DETAILS_PRESENT: 'Risk details present',
  REQUIRED_INFORMATION: 'Required information',
  MAXIMUM_AGE: 'Maximum age',
  MINIMUM_AGE: 'Minimum age',
  MEDICAL_CONDITION: 'Medical conditions',
  COVERAGE_LIMIT: 'Coverage limit',
  SMOKER: 'Smoker',
  OCCUPATION_CLASS: 'Occupation class',
  BODY_MASS_INDEX: 'Body mass index',
  INSURED_COUNT: 'Number of insureds',
}

export const RULE_TYPE_DESCRIPTIONS: Record<RuleType, string> = {
  RISK_DETAILS_PRESENT: 'Refers applications that carry no per-insured risk details.',
  REQUIRED_INFORMATION: 'Asks for the listed items when an insured lacks them.',
  MAXIMUM_AGE: 'Declines insureds older than the maximum age at the start of cover.',
  MINIMUM_AGE: 'Declines insureds younger than the minimum age at the start of cover.',
  MEDICAL_CONDITION: 'Declines, refers or excludes declared medical conditions.',
  COVERAGE_LIMIT: 'Refers above the automatic approval limit, declines above the maximum.',
  SMOKER: 'Adds a premium loading for smokers, or refers them.',
  OCCUPATION_CLASS: 'Refers or declines hazardous occupation classes.',
  BODY_MASS_INDEX: 'Refers a body mass index outside the range.',
  INSURED_COUNT: 'Refers applications with more insureds than the maximum.',
}

/** The parameters each rule type reads (scoreWeight applies to all). */
export const RULE_TYPE_PARAMETERS: Record<RuleType, (keyof RuleParameters)[]> = {
  RISK_DETAILS_PRESENT: [],
  REQUIRED_INFORMATION: ['requiredItems'],
  MAXIMUM_AGE: ['maxAge'],
  MINIMUM_AGE: ['minAge'],
  MEDICAL_CONDITION: ['declineConditions', 'referConditions', 'excludeConditions', 'referUnlistedConditions'],
  COVERAGE_LIMIT: ['autoApprovalLimit', 'maximumLimit'],
  SMOKER: ['loadingPercent', 'referSmokers'],
  OCCUPATION_CLASS: ['referAboveClass', 'declineAboveClass'],
  BODY_MASS_INDEX: ['minBmi', 'maxBmi'],
  INSURED_COUNT: ['maxInsureds'],
}

export const PARAMETER_LABELS: Record<keyof RuleParameters, string> = {
  maxAge: 'Maximum age',
  minAge: 'Minimum age',
  requiredItems: 'Required items',
  declineConditions: 'Decline conditions',
  referConditions: 'Refer conditions',
  excludeConditions: 'Exclude conditions',
  referUnlistedConditions: 'Refer unlisted conditions',
  autoApprovalLimit: 'Automatic approval limit',
  maximumLimit: 'Maximum limit',
  loadingPercent: 'Premium loading (%)',
  referSmokers: 'Refer smokers',
  referAboveClass: 'Refer above class',
  declineAboveClass: 'Decline above class',
  minBmi: 'Minimum BMI',
  maxBmi: 'Maximum BMI',
  maxInsureds: 'Maximum insureds',
  scoreWeight: 'Score weight',
}

/** Items a REQUIRED_INFORMATION rule can ask for (RequiredItems.All on the server). */
export const REQUIRED_ITEM_LABELS: Record<string, string> = {
  DATE_OF_BIRTH: 'Date of birth',
  SMOKER_STATUS: 'Smoker status',
  OCCUPATION_CLASS: 'Occupation class',
  MEDICAL_DECLARATION: 'Medical declaration',
  HEIGHT_WEIGHT: 'Height and weight',
  SUM_INSURED: 'Sum insured',
}

/** Readable names for the reason and result codes the rule engine and manual decisions use; others show as is. */
const CODE_LABELS: Record<string, string> = {
  ...REQUIRED_ITEM_LABELS,
  ADDITIONAL_INFORMATION_REQUESTED: 'Additional information requested',
  AGE_ABOVE_MAXIMUM: 'Age above maximum',
  AGE_BELOW_MINIMUM: 'Age below minimum',
  AGE_UNKNOWN: 'Age unknown',
  APPLICATION_WITHDRAWN: 'Application withdrawn',
  BMI_OUT_OF_RANGE: 'BMI out of range',
  BMI_UNKNOWN: 'BMI unknown',
  COVERAGE_ABOVE_AUTO_LIMIT: 'Coverage above automatic approval limit',
  COVERAGE_ABOVE_MAXIMUM: 'Coverage above maximum',
  INFORMATION_MISSING: 'Information missing',
  MEDICAL_CONDITION_EXCLUDED: 'Medical condition excluded',
  MEDICAL_CONDITION_REVIEW: 'Medical condition needs review',
  MEDICAL_CONDITION_UNINSURABLE: 'Medical condition uninsurable',
  NO_INSUREDS: 'No insureds',
  NO_MEDICAL_DECLARATION: 'No medical declaration',
  OCCUPATION_HAZARDOUS: 'Hazardous occupation',
  OCCUPATION_UNINSURABLE: 'Uninsurable occupation',
  OCCUPATION_UNKNOWN: 'Occupation unknown',
  RISK_DETAILS_UNAVAILABLE: 'Risk details unavailable',
  SMOKER_LOADING: 'Smoker loading',
  SMOKER_REVIEW: 'Smoker needs review',
  SMOKER_STATUS_UNKNOWN: 'Smoker status unknown',
  SUM_INSURED_UNKNOWN: 'Sum insured unknown',
  TOO_MANY_INSUREDS: 'Too many insureds',
  PASS: 'Pass',
}

export function codeLabel(code: string): string {
  return CODE_LABELS[code] ?? code
}

/** Common medical conditions, offered as suggestions; any code can be typed. */
export const MEDICAL_CONDITIONS = [
  'TERMINAL_ILLNESS',
  'CANCER',
  'HEART_DISEASE',
  'STROKE',
  'DIABETES',
  'KIDNEY_DISEASE',
  'ASTHMA',
  'BACK_PAIN',
  'ALLERGY',
]

/** Reason codes offered when deciding; any code can be typed. */
export const DECISION_REASON_CODES = [
  'MEDICAL_CONDITION_REVIEW',
  'MEDICAL_CONDITION_UNINSURABLE',
  'COVERAGE_ABOVE_MAXIMUM',
  'OCCUPATION_UNINSURABLE',
  'AGE_ABOVE_MAXIMUM',
  'BMI_OUT_OF_RANGE',
  'SMOKER_REVIEW',
]

const HISTORY_ACTION_LABELS: Record<string, string> = {
  submitted: 'Submitted',
  assessment_started: 'Assessment started',
  assessment_completed: 'Assessment completed',
  manual_decision: 'Manual decision',
  underwriter_assigned: 'Underwriter assigned',
  reassessment_requested: 'Reassessment requested',
  information_provided: 'Information provided',
  cancelled: 'Cancelled',
}

export function historyActionLabel(action: string): string {
  return HISTORY_ACTION_LABELS[action] ?? action.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase())
}

export const OPEN_STATUSES: UnderwritingCaseStatus[] = ['DRAFT', 'SUBMITTED', 'ASSESSING', 'PENDING_INFORMATION', 'REFERRED']

/** Cancel is allowed on any open case except one being assessed. */
export function isCancellable(status: UnderwritingCaseStatus): boolean {
  return OPEN_STATUSES.includes(status) && status !== 'ASSESSING'
}

/** A user may run the rules again on a referred, submitted or waiting case. */
export function isReassessable(status: UnderwritingCaseStatus): boolean {
  return status === 'REFERRED' || status === 'SUBMITTED' || status === 'PENDING_INFORMATION'
}

/** A short form of a user id ("3f2a…"), until the identity service can resolve names. */
export function shortId(id: string | null | undefined): string {
  if (!id) return '—'
  return id.length > 12 ? `${id.slice(0, 8)}…` : id
}
