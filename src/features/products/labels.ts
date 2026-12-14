import type {
  BenefitLimit,
  BenefitLimitType,
  DistributionChannel,
  EligibilityRuleType,
  LimitPeriod,
  LineOfBusiness,
  PremiumRatingBasis,
  ProductVersionStatus,
} from './types'

export const LINE_OF_BUSINESS_LABELS: Record<LineOfBusiness, string> = {
  HEALTH: 'Health',
  LIFE: 'Life',
  MOTOR: 'Motor',
  TRAVEL: 'Travel',
  PROPERTY: 'Property',
  PERSONAL_ACCIDENT: 'Personal accident',
  OTHER: 'Other',
}

export const VERSION_STATUS_LABELS: Record<ProductVersionStatus, string> = {
  DRAFT: 'Draft',
  PENDING_APPROVAL: 'Pending approval',
  APPROVED: 'Approved',
  ACTIVE: 'Active',
  SUSPENDED: 'Suspended',
  RETIRED: 'Retired',
}

export const CHANNEL_LABELS: Record<DistributionChannel, string> = {
  DIRECT: 'Direct',
  ONLINE: 'Online',
  AGENT: 'Agent',
  BROKER: 'Broker',
  BANCASSURANCE: 'Bancassurance',
  PARTNER: 'Partner',
}

export const LIMIT_TYPE_LABELS: Record<BenefitLimitType, string> = {
  AMOUNT: 'Amount',
  COUNT: 'Number of times',
  DAYS: 'Number of days',
}

export const LIMIT_PERIOD_LABELS: Record<LimitPeriod, string> = {
  PER_DAY: 'per day',
  PER_VISIT: 'per visit',
  PER_EVENT: 'per event',
  PER_YEAR: 'per year',
  PER_POLICY_TERM: 'per policy term',
  LIFETIME: 'lifetime',
}

export const RULE_TYPE_LABELS: Record<EligibilityRuleType, string> = {
  ENTRY_AGE: 'Entry age',
  RESIDENCE_COUNTRY: 'Country of residence',
}

export const PREMIUM_BASIS_LABELS: Record<PremiumRatingBasis, string> = {
  FLAT: 'Flat annual premium',
  AGE_BANDED: 'By age band',
}

/** "USD 200 per day", "10 times per year", "30 days per policy term". */
export function formatLimit(limit: BenefitLimit, currency: string): string {
  const period = LIMIT_PERIOD_LABELS[limit.period]
  switch (limit.type) {
    case 'AMOUNT':
      return `${new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(limit.value)} ${period}`
    case 'COUNT':
      return `${limit.value} time${limit.value === 1 ? '' : 's'} ${period}`
    case 'DAYS':
      return `${limit.value} day${limit.value === 1 ? '' : 's'} ${period}`
  }
}

/**
 * Audit actions are event types, e.g. "ProductVersionApproved" → "Version approved". Suspension,
 * reactivation and retirement apply to one version, though their events are named after the product.
 */
export function productAuditActionLabel(action: string): string {
  const words = action
    .replace(/^Product(Suspended|Reactivated|Retired)$/, 'Version$1')
    .replace(/^ProductVersion/, 'Version')
    .replace(/^Product(?=[A-Z])/, 'Product ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
  return words.charAt(0).toUpperCase() + words.slice(1).toLowerCase()
}
