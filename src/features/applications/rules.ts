import type { Customer } from '@/features/customers/types'
import { todayLocalDate } from '@/lib/format'
import type { ApplicantInput, Application, ApplicationDocumentInput, InsuredParty, InsuredPartyInput } from './types'

export type ChecklistItem = { code: string; label: string; done: boolean }

/**
 * What submission needs, as the quotation service checks it (SubmissionProblems): the applicant's
 * details, every insured person's birth date and identification, the quoted people, and a start
 * date still ahead. Required documents are configured on the server, so they only show once a
 * submission names them.
 */
export function submissionChecklist(application: Application): ChecklistItem[] {
  const applicant = application.applicant
  const missing = new Set(applicant?.missingInformation ?? [])
  const persons = application.insuredParties.filter((p) => p.partyType === 'PERSON')
  const quoted = application.acceptedQuotation.insureds.map((i) => i.dateOfBirth).sort()
  const applied = persons.map((p) => p.information.dateOfBirth).filter((d): d is string => !!d).sort()
  const isOrg = applicant?.type === 'ORGANIZATION'

  return [
    { code: 'applicant', label: 'Applicant added', done: applicant != null },
    {
      code: 'applicant.dateOfBirth',
      label: isOrg ? 'Applicant incorporation date' : 'Applicant date of birth',
      done: applicant != null && !missing.has('applicant.dateOfBirth') && !missing.has('applicant.incorporationDate'),
    },
    { code: 'applicant.contact', label: 'Applicant email or phone', done: applicant != null && !missing.has('applicant.contact') },
    { code: 'applicant.address', label: 'Applicant address', done: applicant != null && !missing.has('applicant.address') },
    {
      code: 'applicant.identification',
      label: 'Applicant identification',
      done: applicant != null && !missing.has('applicant.identification'),
    },
    { code: 'insuredParties', label: 'At least one insured party', done: application.insuredParties.length > 0 },
    {
      code: 'insuredParties.identification',
      label: 'Date of birth and identification of every insured person',
      done: persons.every((p) => p.information.dateOfBirth && p.information.identification),
    },
    {
      code: 'insuredParties.matchQuotation',
      label: `Insured people match the quote (${quoted.length} ${quoted.length === 1 ? 'person' : 'people'}, same birth dates)`,
      done: persons.length === quoted.length && quoted.every((d, i) => d === applied[i]),
    },
    {
      code: 'quotation.coverageStartPassed',
      label: 'Cover start date has not passed',
      done: application.acceptedQuotation.period.startDate >= todayLocalDate(),
    },
  ]
}

/**
 * The problems the server listed in an application.incomplete error
 * ("The application is incomplete: applicant.address, documents.PASSPORT."), as readable text.
 */
export function describeProblems(message: string): string[] {
  const list = message.split(':').slice(1).join(':').replace(/\.$/, '')
  return list
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean)
    .map(describeProblem)
}

function describeProblem(code: string): string {
  const doc = /^documents\.(.+)$/.exec(code)
  if (doc) return `Document ${doc[1]} must be provided`
  const party = /^insuredParties\[(\d+)\]\.(\w+)$/.exec(code)
  if (party) {
    const what = party[2] === 'dateOfBirth' ? 'date of birth' : 'identification'
    return `Insured person ${Number(party[1]) + 1}: ${what} missing`
  }
  return (
    {
      applicant: 'Applicant details are missing',
      'applicant.dateOfBirth': 'Applicant date of birth is missing',
      'applicant.incorporationDate': 'Applicant incorporation date is missing',
      'applicant.contact': 'Applicant email or phone is missing',
      'applicant.address': 'Applicant address is missing',
      'applicant.identification': 'Applicant identification is missing',
      insuredParties: 'Add at least one insured party',
      'insuredParties.matchQuotation': 'Insured people must match the quoted people and birth dates',
      'quotation.coverageStartPassed': 'The quoted start date has passed: create a new quotation',
    }[code] ?? code
  )
}

/** The applicant prefilled from the customer record. An identification number is only copied when it is not masked. */
export function applicantFromCustomer(customer: Customer): ApplicantInput {
  const email = customer.contacts.find((c) => c.type === 'EMAIL' && c.isPrimary) ?? customer.contacts.find((c) => c.type === 'EMAIL')
  const phone = customer.contacts.find((c) => c.type === 'PHONE' && c.isPrimary) ?? customer.contacts.find((c) => c.type === 'PHONE')
  const address = customer.addresses.find((a) => a.isPrimary) ?? customer.addresses[0]
  const id = customer.identifications.find((i) => i.number)
  return {
    type: customer.type === 'CORPORATE' ? 'ORGANIZATION' : 'INDIVIDUAL',
    name: customer.displayName,
    dateOfBirthOrIncorporation: customer.individual?.dateOfBirth ?? customer.corporate?.incorporationDate ?? null,
    email: email?.value ?? null,
    phone: phone?.value ?? null,
    identification: id?.number
      ? { type: id.type, number: id.number, issuingCountry: id.issuingCountry }
      : customer.corporate
        ? {
            type: 'BUSINESS_REGISTRATION',
            number: customer.corporate.registrationNumber,
            issuingCountry: customer.corporate.registrationCountry,
          }
        : null,
    address: address
      ? {
          line1: address.line1,
          line2: address.line2,
          city: address.city,
          state: address.region,
          postalCode: address.postalCode,
          countryCode: address.countryCode,
        }
      : null,
    attributes: [],
  }
}

export function partyToInput(party: InsuredParty): InsuredPartyInput {
  const info = party.information
  return {
    name: info.name,
    partyType: party.partyType,
    relationship: party.relationship,
    dateOfBirth: info.dateOfBirth,
    gender: info.gender,
    identification: info.identification,
    description: info.description,
    attributes: info.attributes,
  }
}

export function documentsToInput(application: Application): ApplicationDocumentInput[] {
  return application.documents.map((d) => ({ documentType: d.documentType, documentReference: d.documentReference }))
}
