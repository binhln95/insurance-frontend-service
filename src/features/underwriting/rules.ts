import { codeLabel, PARAMETER_LABELS, RULE_TYPE_PARAMETERS } from './labels'
import type { RuleParameters, RuleParametersInput, RuleType, UnderwritingRule, UnderwritingRuleInput } from './types'

/** Values typed one per line or comma separated, trimmed, without blanks or duplicates. */
export function splitList(text: string | null, upper: boolean): string[] {
  if (!text) return []
  const values = text
    .split(/[\n,]/)
    .map((v) => v.trim())
    .filter(Boolean)
    .map((v) => (upper ? v.toUpperCase().replace(/\s+/g, '_') : v))
  return [...new Set(values)]
}

/** A rule as input for a new rule set version: only the parameters its type reads, plus the score weight. */
export function ruleToInput(rule: UnderwritingRule): UnderwritingRuleInput {
  return {
    code: rule.code,
    name: rule.name,
    description: rule.description,
    ruleType: rule.ruleType,
    priority: rule.priority,
    isActive: rule.isActive,
    parameters: pickParameters(rule.ruleType, rule.parameters),
  }
}

export function pickParameters(ruleType: RuleType, parameters: Partial<RuleParameters>): RuleParametersInput {
  const result: RuleParametersInput = {}
  for (const key of [...RULE_TYPE_PARAMETERS[ruleType], 'scoreWeight'] as (keyof RuleParameters)[]) {
    const value = parameters[key]
    if (value != null && !(Array.isArray(value) && value.length === 0)) {
      ;(result as Record<string, unknown>)[key] = value
    }
  }
  return result
}

/** The problems the server would report for a rule (RuleDefinition.Validate), so the editor can show them first. */
export function ruleProblems(rule: UnderwritingRuleInput): string[] {
  const p = rule.parameters
  const problems: string[] = []
  const require = (ok: boolean, message: string) => !ok && problems.push(message)
  const between = (v: number | null | undefined, min: number, max: number) => v != null && v >= min && v <= max

  require(rule.code.trim() !== '', 'A code is required.')
  require(rule.name.trim() !== '', 'A name is required.')
  if (p.scoreWeight != null) require(between(p.scoreWeight, 0, 1000), 'Score weight must be between 0 and 1000.')

  switch (rule.ruleType) {
    case 'MAXIMUM_AGE':
      require(between(p.maxAge, 0, 130), 'Maximum age (0–130) is required.')
      break
    case 'MINIMUM_AGE':
      require(between(p.minAge, 0, 130), 'Minimum age (0–130) is required.')
      break
    case 'REQUIRED_INFORMATION':
      require((p.requiredItems?.length ?? 0) > 0, 'Choose at least one required item.')
      break
    case 'MEDICAL_CONDITION':
      require(
        (p.declineConditions?.length ?? 0) + (p.referConditions?.length ?? 0) + (p.excludeConditions?.length ?? 0) > 0 ||
          p.referUnlistedConditions === true,
        'List at least one condition, or refer unlisted conditions.',
      )
      break
    case 'COVERAGE_LIMIT':
      require((p.autoApprovalLimit ?? 0) > 0 || (p.maximumLimit ?? 0) > 0, 'An approval limit or a maximum limit is required.')
      require(
        p.autoApprovalLimit == null || p.maximumLimit == null || p.autoApprovalLimit <= p.maximumLimit,
        'The automatic approval limit cannot exceed the maximum limit.',
      )
      break
    case 'SMOKER':
      require(
        (p.loadingPercent != null && p.loadingPercent > 0 && p.loadingPercent <= 500) || p.referSmokers === true,
        'A loading above 0 and up to 500%, or referring smokers, is required.',
      )
      break
    case 'OCCUPATION_CLASS':
      require(between(p.referAboveClass, 1, 4) || between(p.declineAboveClass, 1, 4), 'Refer above or decline above a class (1–4).')
      break
    case 'BODY_MASS_INDEX':
      require((p.minBmi ?? 0) > 0 || (p.maxBmi ?? 0) > 0, 'A minimum or maximum BMI is required.')
      require(p.minBmi == null || p.maxBmi == null || p.minBmi < p.maxBmi, 'The minimum BMI must be below the maximum.')
      break
    case 'INSURED_COUNT':
      require((p.maxInsureds ?? 0) >= 1, 'Maximum insureds (at least 1) is required.')
      break
    case 'RISK_DETAILS_PRESENT':
      break
  }
  return problems
}

/** Problems of a whole rule set: at least one rule, at most 100, unique codes. */
export function ruleSetProblems(rules: UnderwritingRuleInput[]): string[] {
  const problems: string[] = []
  if (rules.length === 0) problems.push('A rule set needs at least one rule.')
  if (rules.length > 100) problems.push('A rule set holds at most 100 rules.')
  const codes = rules.map((r) => r.code.trim().toUpperCase()).filter(Boolean)
  const duplicates = [...new Set(codes.filter((c, i) => codes.indexOf(c) !== i))]
  if (duplicates.length > 0) problems.push(`Rule codes must be unique: ${duplicates.join(', ')}.`)
  return problems
}

/** A rule's parameters as short readable lines, e.g. "Maximum age: 65". */
export function describeParameters(rule: Pick<UnderwritingRule, 'ruleType' | 'parameters'>): string[] {
  const p = pickParameters(rule.ruleType, rule.parameters)
  return (Object.entries(p) as [keyof RuleParameters, unknown][]).map(([key, value]) => {
    const shown = Array.isArray(value)
      ? value.map((v) => codeLabel(String(v))).join(', ')
      : typeof value === 'boolean'
        ? value
          ? 'Yes'
          : 'No'
        : typeof value === 'number'
          ? value.toLocaleString()
          : String(value)
    return `${PARAMETER_LABELS[key]}: ${shown}`
  })
}

/**
 * The service's built-in rule set (DefaultRuleSet "default-1"), offered as a starting point when a scope has no
 * rule set of its own. Keep in step with the underwriting service.
 */
export const BUILT_IN_RULES: UnderwritingRuleInput[] = [
  {
    code: 'RISK_DETAILS',
    name: 'Risk details provided',
    description: 'Applications without per-insured risk details go to an underwriter.',
    ruleType: 'RISK_DETAILS_PRESENT',
    priority: 10,
    isActive: true,
    parameters: {},
  },
  {
    code: 'REQUIRED_INFORMATION',
    name: 'Missing information',
    description: 'Date of birth, smoker status and the medical questionnaire are required.',
    ruleType: 'REQUIRED_INFORMATION',
    priority: 20,
    isActive: true,
    parameters: { requiredItems: ['DATE_OF_BIRTH', 'SMOKER_STATUS', 'MEDICAL_DECLARATION'] },
  },
  {
    code: 'MAX_AGE',
    name: 'Age rule',
    description: 'Insureds older than 65 at the start of cover are declined.',
    ruleType: 'MAXIMUM_AGE',
    priority: 30,
    isActive: true,
    parameters: { maxAge: 65 },
  },
  {
    code: 'MEDICAL_HISTORY',
    name: 'Medical history',
    description: 'High-risk conditions are referred, terminal illness declined, minor conditions excluded.',
    ruleType: 'MEDICAL_CONDITION',
    priority: 40,
    isActive: true,
    parameters: {
      declineConditions: ['TERMINAL_ILLNESS'],
      referConditions: ['CANCER', 'HEART_DISEASE', 'STROKE', 'DIABETES', 'KIDNEY_DISEASE'],
      excludeConditions: ['ASTHMA', 'BACK_PAIN', 'ALLERGY'],
      referUnlistedConditions: true,
    },
  },
  {
    code: 'COVERAGE_LIMIT',
    name: 'Coverage limit',
    description: 'Above 500,000 needs an underwriter; above 5,000,000 is declined.',
    ruleType: 'COVERAGE_LIMIT',
    priority: 50,
    isActive: true,
    parameters: { autoApprovalLimit: 500_000, maximumLimit: 5_000_000 },
  },
  {
    code: 'SMOKER',
    name: 'Smoker loading',
    description: 'Smokers are accepted with a 25% premium loading.',
    ruleType: 'SMOKER',
    priority: 60,
    isActive: true,
    parameters: { loadingPercent: 25 },
  },
  {
    code: 'OCCUPATION',
    name: 'Occupation class',
    description: 'Hazardous occupations (class 4) need an underwriter.',
    ruleType: 'OCCUPATION_CLASS',
    priority: 70,
    isActive: true,
    parameters: { referAboveClass: 3 },
  },
  {
    code: 'BMI',
    name: 'Body mass index',
    description: 'A BMI below 16 or above 40 needs an underwriter.',
    ruleType: 'BODY_MASS_INDEX',
    priority: 80,
    isActive: true,
    parameters: { minBmi: 16, maxBmi: 40 },
  },
]

/** A new rule of a type, with the parameters the type needs left for the user. */
export function emptyRule(ruleType: RuleType, priority: number): UnderwritingRuleInput {
  return { code: '', name: '', description: null, ruleType, priority, isActive: true, parameters: {} }
}
