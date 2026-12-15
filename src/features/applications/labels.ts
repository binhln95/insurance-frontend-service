import type { ApplicantType, ApplicationStatus, InsuredPartyType } from './types'

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  DRAFT: 'Draft',
  SUBMITTED: 'Submitted',
  UNDER_REVIEW: 'Under review',
  MORE_INFORMATION_REQUIRED: 'Information requested',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  WITHDRAWN: 'Withdrawn',
}

export const APPLICANT_TYPE_LABELS: Record<ApplicantType, string> = {
  INDIVIDUAL: 'Individual',
  ORGANIZATION: 'Organization',
}

export const INSURED_PARTY_TYPE_LABELS: Record<InsuredPartyType, string> = {
  PERSON: 'Person',
  PROPERTY: 'Property',
  OTHER: 'Other',
}

/** Common identification document types; any other code can be typed. */
export const IDENTIFICATION_TYPES = ['NATIONAL_ID', 'PASSPORT', 'DRIVING_LICENSE', 'BUSINESS_REGISTRATION', 'TAX_ID']

export const FINAL_STATUSES: ApplicationStatus[] = ['APPROVED', 'REJECTED', 'WITHDRAWN']

export function isEditable(status: ApplicationStatus): boolean {
  return status === 'DRAFT' || status === 'MORE_INFORMATION_REQUIRED'
}
