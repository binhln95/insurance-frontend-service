import { todayLocalDate } from '@/lib/format'
import type { PartyGender, PaymentFrequency, QuotationRevision, QuotationTermsInput } from './types'

/** One insured person as the form edits it (strings, as inputs hold them). */
export type InsuredDraft = {
  key: number
  reference: string
  dateOfBirth: string
  gender: PartyGender
  smoker: boolean
  occupationClass: string
  countryOfResidence: string
}

export type AttributeDraft = { key: number; name: string; value: string }

/** The quotation terms being edited. Converted to the API input with `termsToInput`. */
export type TermsDraft = {
  productId: string
  planId: string
  optionalCoverageCodes: string[]
  insureds: InsuredDraft[]
  startDate: string
  endDate: string
  paymentFrequency: PaymentFrequency
  discountCodes: string
  riskAttributes: AttributeDraft[]
}

let nextKey = 0
export const newKey = () => nextKey++

export function newInsured(reference = ''): InsuredDraft {
  return {
    key: newKey(),
    reference,
    dateOfBirth: '',
    gender: 'UNKNOWN',
    smoker: false,
    occupationClass: '1',
    countryOfResidence: '',
  }
}

/** Starts a week from today, the usual lead time for a new policy. */
export function emptyTerms(productId = ''): TermsDraft {
  const start = new Date()
  start.setDate(start.getDate() + 7)
  const pad = (n: number) => String(n).padStart(2, '0')
  return {
    productId,
    planId: '',
    optionalCoverageCodes: [],
    insureds: [newInsured('self')],
    startDate: `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}`,
    endDate: '',
    paymentFrequency: 'ANNUAL',
    discountCodes: '',
    riskAttributes: [],
  }
}

/** The terms of a revision, to revise them. A start date in the past moves to today. */
export function termsFromRevision(revision: QuotationRevision): TermsDraft {
  const today = todayLocalDate()
  return {
    productId: revision.product.productId,
    planId: revision.product.planId,
    optionalCoverageCodes: revision.coverages.filter((c) => c.isOptional).map((c) => c.code),
    insureds: revision.insureds.map((insured) => ({
      key: newKey(),
      reference: insured.reference ?? '',
      dateOfBirth: insured.dateOfBirth,
      gender: insured.gender,
      smoker: insured.smoker,
      occupationClass: String(insured.occupationClass),
      countryOfResidence: insured.countryOfResidence ?? '',
    })),
    startDate: revision.period.startDate < today ? today : revision.period.startDate,
    endDate: revision.period.startDate < today ? '' : revision.period.endDate,
    paymentFrequency: revision.paymentFrequency,
    discountCodes: revision.discountCodes.join(', '),
    riskAttributes: revision.riskAttributes.map((a) => ({ key: newKey(), name: a.key, value: a.value })),
  }
}

export function termsToInput(draft: TermsDraft): QuotationTermsInput {
  return {
    productId: draft.productId,
    planId: draft.planId,
    insureds: draft.insureds.map((insured) => ({
      dateOfBirth: insured.dateOfBirth,
      reference: insured.reference.trim() || null,
      gender: insured.gender,
      smoker: insured.smoker,
      occupationClass: Number(insured.occupationClass) || null,
      countryOfResidence: insured.countryOfResidence.trim().toUpperCase() || null,
    })),
    startDate: draft.startDate,
    endDate: draft.endDate || null,
    optionalCoverageCodes: draft.optionalCoverageCodes,
    paymentFrequency: draft.paymentFrequency,
    discountCodes: draft.discountCodes
      .split(/[\s,;]+/)
      .map((code) => code.trim().toUpperCase())
      .filter(Boolean),
    riskAttributes: draft.riskAttributes
      .filter((a) => a.name.trim())
      .map((a) => ({ key: a.name.trim(), value: a.value.trim() })),
  }
}

/** What must be filled in before the terms can be priced; empty when ready. */
export function missingTerms(draft: TermsDraft): string[] {
  const missing: string[] = []
  if (!draft.productId) missing.push('a product')
  if (!draft.planId) missing.push('a plan')
  if (!draft.startDate) missing.push('a start date')
  if (draft.insureds.length === 0) missing.push('an insured person')
  if (draft.insureds.some((i) => !i.dateOfBirth)) missing.push('the date of birth of every insured')
  return missing
}
