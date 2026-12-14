import type {
  AddressType,
  ContactType,
  CustomerStatus,
  CustomerType,
  DuplicateReason,
  Gender,
  IdentificationType,
} from './types'

export const CUSTOMER_TYPE_LABELS: Record<CustomerType, string> = {
  INDIVIDUAL: 'Individual',
  CORPORATE: 'Corporate',
}

export const CUSTOMER_STATUS_LABELS: Record<CustomerStatus, string> = {
  REGISTERED: 'Registered',
  ACTIVE: 'Active',
  INACTIVE: 'Inactive',
}

export const GENDER_LABELS: Record<Gender, string> = {
  UNSPECIFIED: 'Not specified',
  MALE: 'Male',
  FEMALE: 'Female',
  OTHER: 'Other',
}

export const CONTACT_TYPE_LABELS: Record<ContactType, string> = {
  EMAIL: 'Email',
  PHONE: 'Phone',
}

export const ADDRESS_TYPE_LABELS: Record<AddressType, string> = {
  RESIDENTIAL: 'Residential',
  MAILING: 'Mailing',
  REGISTERED: 'Registered',
  BILLING: 'Billing',
  WORK: 'Work',
  OTHER: 'Other',
}

export const IDENTIFICATION_TYPE_LABELS: Record<IdentificationType, string> = {
  NATIONAL_ID: 'National ID',
  PASSPORT: 'Passport',
  DRIVING_LICENCE: 'Driving licence',
  RESIDENCE_PERMIT: 'Residence permit',
  OTHER: 'Other',
}

export const DUPLICATE_REASON_LABELS: Record<DuplicateReason, string> = {
  SAME_IDENTIFICATION: 'Same identification',
  SAME_REGISTRATION_NUMBER: 'Same registration number',
  SAME_TAX_IDENTIFICATION_NUMBER: 'Same tax number',
  SAME_NAME_AND_DATE_OF_BIRTH: 'Same name and date of birth',
  SAME_LEGAL_NAME: 'Same legal name',
  SAME_EMAIL: 'Same email',
  SAME_PHONE: 'Same phone',
}

/** Audit actions are event types, e.g. "CustomerContactUpdated" → "Contact updated". */
export function auditActionLabel(action: string): string {
  const words = action.replace(/^Customer/, '').replace(/([a-z])([A-Z])/g, '$1 $2')
  const label = words.charAt(0).toUpperCase() + words.slice(1).toLowerCase()
  return label || action
}

export { COMMON_COUNTRIES } from '@/lib/countries'

export { formatDate, formatDateTime } from '@/lib/format'
