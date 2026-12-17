/**
 * Client-side mirrors of the policy service's rules, so forms can explain a problem before sending.
 * The service stays the authority: it checks all of this again.
 */
import type {
  BeneficiaryInput,
  CoverageInput,
  EndorsementChangesInput,
  EndorsementType,
  InsuredPartyInput,
  PartyType,
  Policy,
  PolicyholderInput,
  PolicyParties,
} from './types'

// ---- Dates (LocalDate strings, "2027-01-31") --------------------------------------------------------------------

function toUtc(date: string): number {
  const [y, m, d] = date.split('-').map(Number)
  return Date.UTC(y!, m! - 1, d!)
}

function fromUtc(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10)
}

export function addDays(date: string, days: number): string {
  return fromUtc(toUtc(date) + days * 86_400_000)
}

export function daysBetween(from: string, to: string): number {
  return Math.round((toUtc(to) - toUtc(from)) / 86_400_000)
}

export function clampDate(date: string, min: string, max: string): string {
  return date < min ? min : date > max ? max : date
}

/** The service's default renewal: from the day after expiry, for the same length. */
export function defaultRenewal(policy: Pick<Policy, 'effectiveDate' | 'expirationDate'>) {
  const effectiveDate = addDays(policy.expirationDate, 1)
  return { effectiveDate, expirationDate: addDays(effectiveDate, daysBetween(policy.effectiveDate, policy.expirationDate)) }
}

// ---- Endorsement drafts -----------------------------------------------------------------------------------------

export type EndorsementPart = 'policyholder' | 'insuredParties' | 'beneficiaries' | 'coverages' | 'premiumAmount'

export const PART_LABELS: Record<EndorsementPart, string> = {
  policyholder: 'Policyholder',
  insuredParties: 'Insured parties',
  beneficiaries: 'Beneficiaries',
  coverages: 'Coverages',
  premiumAmount: 'Premium',
}

/** The parts each type must change, and those it may also change (PolicyEndorsement.EnsureMatches). */
export const TYPE_PARTS: Record<EndorsementType, { required: EndorsementPart[]; optional: EndorsementPart[] }> = {
  POLICYHOLDER_DETAILS_CHANGE: { required: ['policyholder'], optional: [] },
  BENEFICIARY_CHANGE: { required: ['beneficiaries'], optional: [] },
  INSURED_PARTY_CHANGE: { required: ['insuredParties'], optional: ['premiumAmount'] },
  COVERAGE_CHANGE: { required: ['coverages'], optional: ['premiumAmount'] },
  PREMIUM_ADJUSTMENT: { required: ['premiumAmount'], optional: [] },
  CORRECTION: { required: [], optional: ['policyholder', 'insuredParties', 'beneficiaries', 'coverages', 'premiumAmount'] },
}

/** Form state: every field a string, as typed; lists carry stable keys for React. */
export type PolicyholderDraft = {
  partyType: PartyType
  fullName: string
  dateOfBirth: string
  identificationNumber: string
  email: string
  phoneNumber: string
  address: string
}
export type InsuredDraft = {
  key: string
  fullName: string
  relationship: string
  customerId: string
  dateOfBirth: string
  gender: string
  identificationNumber: string
}
export type BeneficiaryDraft = {
  key: string
  fullName: string
  relationship: string
  identificationNumber: string
  allocationPercentage: string
}
export type CoverageDraft = { key: string; coverageCode: string; coverageName: string; sumInsured: string; premiumAmount: string }

export type EndorsementDraft = {
  policyholder: PolicyholderDraft
  insuredParties: InsuredDraft[]
  beneficiaries: BeneficiaryDraft[]
  coverages: CoverageDraft[]
  premiumAmount: string
}

let nextKey = 0
export const newKey = () => `draft-${++nextKey}`

const str = (value: string | number | null | undefined) => (value == null ? '' : String(value))

export function emptyInsured(): InsuredDraft {
  return { key: newKey(), fullName: '', relationship: '', customerId: '', dateOfBirth: '', gender: '', identificationNumber: '' }
}
export function emptyBeneficiary(): BeneficiaryDraft {
  return { key: newKey(), fullName: '', relationship: '', identificationNumber: '', allocationPercentage: '' }
}
export function emptyCoverage(): CoverageDraft {
  return { key: newKey(), coverageCode: '', coverageName: '', sumInsured: '', premiumAmount: '' }
}

/** The policy's current values as a draft to edit. */
export function draftFromPolicy(policy: Policy, parties: PolicyParties): EndorsementDraft {
  const h = parties.policyholder
  return {
    policyholder: {
      partyType: h.partyType,
      fullName: str(h.fullName),
      dateOfBirth: str(h.dateOfBirth),
      identificationNumber: str(h.identificationNumber),
      email: str(h.email),
      phoneNumber: str(h.phoneNumber),
      address: str(h.address),
    },
    insuredParties: parties.insuredParties.map((p) => ({
      key: newKey(),
      fullName: p.fullName,
      relationship: p.relationship,
      customerId: str(p.customerId),
      dateOfBirth: str(p.dateOfBirth),
      gender: str(p.gender),
      identificationNumber: str(p.identificationNumber),
    })),
    beneficiaries: parties.beneficiaries.map((b) => ({
      key: newKey(),
      fullName: b.fullName,
      relationship: b.relationship,
      identificationNumber: str(b.identificationNumber),
      allocationPercentage: str(b.allocationPercentage),
    })),
    coverages: policy.coverages.map((c) => ({
      key: newKey(),
      coverageCode: c.coverageCode,
      coverageName: str(c.coverageName),
      sumInsured: str(c.sumInsured),
      premiumAmount: str(c.premiumAmount),
    })),
    premiumAmount: str(policy.premiumAmount),
  }
}

const text = (value: string) => (value.trim() === '' ? null : value.trim())
const num = (value: string) => (value.trim() === '' ? null : Number(value))
const code = (value: string) => value.trim().toUpperCase()

function policyholderInput(d: PolicyholderDraft): PolicyholderInput {
  return {
    partyType: d.partyType,
    fullName: text(d.fullName),
    dateOfBirth: text(d.dateOfBirth),
    identificationNumber: text(d.identificationNumber),
    email: text(d.email),
    phoneNumber: text(d.phoneNumber),
    address: text(d.address),
  }
}
function insuredInput(d: InsuredDraft): InsuredPartyInput {
  return {
    fullName: d.fullName.trim(),
    relationship: code(d.relationship),
    customerId: text(d.customerId),
    dateOfBirth: text(d.dateOfBirth),
    gender: text(d.gender)?.toUpperCase() ?? null,
    identificationNumber: text(d.identificationNumber),
  }
}
function beneficiaryInput(d: BeneficiaryDraft): BeneficiaryInput {
  return {
    fullName: d.fullName.trim(),
    relationship: code(d.relationship),
    identificationNumber: text(d.identificationNumber),
    allocationPercentage: Number(d.allocationPercentage),
  }
}
function coverageInput(d: CoverageDraft): CoverageInput {
  return {
    coverageCode: code(d.coverageCode),
    coverageName: text(d.coverageName),
    sumInsured: num(d.sumInsured),
    premiumAmount: num(d.premiumAmount),
  }
}

/** The changes to send: only the parts included, each converted to its input. */
export function changesFromDraft(draft: EndorsementDraft, parts: ReadonlySet<EndorsementPart>): EndorsementChangesInput {
  const changes: EndorsementChangesInput = {}
  if (parts.has('policyholder')) changes.policyholder = policyholderInput(draft.policyholder)
  if (parts.has('insuredParties')) changes.insuredParties = draft.insuredParties.map(insuredInput)
  if (parts.has('beneficiaries')) changes.beneficiaries = draft.beneficiaries.map(beneficiaryInput)
  if (parts.has('coverages')) changes.coverages = draft.coverages.map(coverageInput)
  if (parts.has('premiumAmount')) changes.premiumAmount = Number(draft.premiumAmount)
  return changes
}

/** The included parts whose values are the same as the policy's now. */
export function unchangedParts(
  draft: EndorsementDraft,
  current: EndorsementDraft,
  parts: ReadonlySet<EndorsementPart>,
): EndorsementPart[] {
  const next = changesFromDraft(draft, parts)
  const now = changesFromDraft(current, parts)
  return [...parts].filter((part) => JSON.stringify(next[part]) === JSON.stringify(now[part]))
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** What the service would refuse in these changes, as messages; empty when they look valid. */
export function endorsementProblems(draft: EndorsementDraft, parts: ReadonlySet<EndorsementPart>): string[] {
  const problems: string[] = []
  if (parts.size === 0) problems.push('Choose at least one part of the contract to change.')

  if (parts.has('policyholder')) {
    const email = draft.policyholder.email.trim()
    if (email && !EMAIL.test(email)) problems.push('Policyholder: the email address is not valid.')
  }

  if (parts.has('insuredParties')) {
    draft.insuredParties.forEach((p, i) => {
      if (!p.fullName.trim() || !p.relationship.trim()) {
        problems.push(`Insured party ${i + 1}: name and relationship are required.`)
      }
    })
  }

  if (parts.has('beneficiaries')) {
    let total = 0
    draft.beneficiaries.forEach((b, i) => {
      const allocation = Number(b.allocationPercentage)
      if (!b.fullName.trim() || !b.relationship.trim()) {
        problems.push(`Beneficiary ${i + 1}: name and relationship are required.`)
      }
      if (!(allocation > 0 && allocation <= 100)) {
        problems.push(`Beneficiary ${i + 1}: the allocation must be above 0 and at most 100%.`)
      }
      total += Number.isFinite(allocation) ? allocation : 0
    })
    if (draft.beneficiaries.length > 0 && Math.round(total * 100) !== 10_000) {
      problems.push(`Beneficiary allocations add up to ${+total.toFixed(2)}%, not 100%.`)
    }
  }

  if (parts.has('coverages')) {
    if (draft.coverages.length === 0) problems.push('A policy needs at least one coverage.')
    const codes = draft.coverages.map((c) => code(c.coverageCode))
    draft.coverages.forEach((c, i) => {
      if (!codes[i]) problems.push(`Coverage ${i + 1}: the code is required.`)
      if ([c.sumInsured, c.premiumAmount].some((v) => v.trim() !== '' && !(Number(v) >= 0))) {
        problems.push(`Coverage ${i + 1}: amounts cannot be negative.`)
      }
    })
    const duplicates = codes.filter((c, i) => c && codes.indexOf(c) !== i)
    if (duplicates.length > 0) problems.push(`Each coverage code may appear only once: ${[...new Set(duplicates)].join(', ')}.`)
  }

  if (parts.has('premiumAmount') && !(Number(draft.premiumAmount) > 0)) {
    problems.push('The premium must be greater than zero.')
  }

  return problems
}
