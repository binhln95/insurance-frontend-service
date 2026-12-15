import type { PartyGender, PaymentFrequency, PremiumComponent, QuotationStatus } from './types'

export const QUOTATION_STATUS_LABELS: Record<QuotationStatus, string> = {
  DRAFT: 'Draft',
  QUOTED: 'Quoted',
  ACCEPTED: 'Accepted',
  REJECTED: 'Rejected',
  EXPIRED: 'Expired',
  CANCELLED: 'Cancelled',
}

export const PAYMENT_FREQUENCY_LABELS: Record<PaymentFrequency, string> = {
  ANNUAL: 'Annual',
  SEMI_ANNUAL: 'Semi-annual',
  QUARTERLY: 'Quarterly',
  MONTHLY: 'Monthly',
}

export const GENDER_LABELS: Record<PartyGender, string> = {
  UNKNOWN: 'Not specified',
  MALE: 'Male',
  FEMALE: 'Female',
  OTHER: 'Other',
}

export const OCCUPATION_CLASS_LABELS: Record<string, string> = {
  '1': 'Class 1 · office work',
  '2': 'Class 2 · light manual',
  '3': 'Class 3 · manual',
  '4': 'Class 4 · hazardous',
}

export const PREMIUM_COMPONENT_LABELS: Record<PremiumComponent, string> = {
  BASE: 'Base premium',
  RISK_ADJUSTMENT: 'Risk adjustment',
  SURCHARGE: 'Surcharge',
  DISCOUNT: 'Discount',
  TAX: 'Tax',
}

/** "per month", "per quarter"… for an installment amount. */
export function installmentLabel(frequency: PaymentFrequency): string {
  return { ANNUAL: 'per year', SEMI_ANNUAL: 'per half-year', QUARTERLY: 'per quarter', MONTHLY: 'per month' }[frequency]
}

/** A rate fraction as a percentage: 0.09 → "9%". */
export function formatRate(rate: number): string {
  return `${Number((rate * 100).toFixed(2))}%`
}
