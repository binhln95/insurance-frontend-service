// Types of the customer subgraph (insurance-customer-service), as served through the gateway.

export type CustomerType = 'INDIVIDUAL' | 'CORPORATE'
export type CustomerStatus = 'REGISTERED' | 'ACTIVE' | 'INACTIVE'
export type Gender = 'UNSPECIFIED' | 'MALE' | 'FEMALE' | 'OTHER'
export type ContactType = 'EMAIL' | 'PHONE'
export type AddressType = 'RESIDENTIAL' | 'MAILING' | 'REGISTERED' | 'BILLING' | 'WORK' | 'OTHER'
export type IdentificationType =
  | 'NATIONAL_ID'
  | 'PASSPORT'
  | 'DRIVING_LICENCE'
  | 'RESIDENCE_PERMIT'
  | 'OTHER'
export type DuplicateReason =
  | 'SAME_IDENTIFICATION'
  | 'SAME_REGISTRATION_NUMBER'
  | 'SAME_TAX_IDENTIFICATION_NUMBER'
  | 'SAME_NAME_AND_DATE_OF_BIRTH'
  | 'SAME_LEGAL_NAME'
  | 'SAME_EMAIL'
  | 'SAME_PHONE'

/** ISO date without time, e.g. "1990-05-31" (GraphQL LocalDate). */
export type LocalDate = string

export type Contact = {
  id: string
  type: ContactType
  /** Lower-case email, or phone number in E.164 form. */
  value: string
  isPrimary: boolean
}

export type Address = {
  id: string
  type: AddressType
  line1: string
  line2: string | null
  city: string
  region: string | null
  postalCode: string | null
  /** ISO 3166-1 alpha-2. */
  countryCode: string
  isPrimary: boolean
}

export type Identification = {
  id: string
  type: IdentificationType
  maskedNumber: string
  /** Only requested when the user holds customer:read_sensitive. */
  number?: string
  issuingCountry: string
  expiryDate: LocalDate | null
}

export type IndividualProfile = {
  firstName: string
  middleName: string | null
  lastName: string
  fullName: string
  dateOfBirth: LocalDate
  gender: Gender
  nationality: string | null
}

export type CorporateProfile = {
  legalName: string
  tradingName: string | null
  registrationNumber: string
  registrationCountry: string
  taxIdentificationNumber: string | null
  incorporationDate: LocalDate | null
}

/** A row of the customer list. */
export type CustomerSummary = {
  id: string
  customerNumber: string
  type: CustomerType
  status: CustomerStatus
  displayName: string
  primaryEmail: string | null
  primaryPhone: string | null
}

export type Customer = CustomerSummary & {
  individual: IndividualProfile | null
  corporate: CorporateProfile | null
  contacts: Contact[]
  addresses: Address[]
  identifications: Identification[]
  activatedAt: string | null
  deactivatedAt: string | null
  deactivationReason: string | null
}

export type Page<T> = {
  items: T[]
  page: number
  pageSize: number
  totalCount: number
  totalPages: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

export type AuditRecord = {
  id: string
  /** The event type, e.g. CustomerDeactivated. */
  action: string
  actorId: string | null
  changedFields: string[]
  reason: string | null
  occurredAt: string
}

export type DuplicateMatch = {
  customerId: string
  customerNumber: string
  type: CustomerType
  status: CustomerStatus
  isDefinite: boolean
  reasons: DuplicateReason[]
}

export type CustomerSearch = {
  name?: string
  customerNumber?: string
  email?: string
  phone?: string
  type?: CustomerType
  status?: CustomerStatus
  page: number
  pageSize: number
}

// --- Inputs --------------------------------------------------------------------------------------

export type ContactInput = { type: ContactType; value: string }

export type AddressInput = {
  type: AddressType
  line1: string
  line2?: string | null
  city: string
  region?: string | null
  postalCode?: string | null
  countryCode: string
}

export type IdentificationInput = {
  type: IdentificationType
  number: string
  issuingCountry: string
  expiryDate?: LocalDate | null
}

type RegistrationExtras = {
  contacts?: ContactInput[]
  addresses?: AddressInput[]
  identifications?: IdentificationInput[]
  activate?: boolean
  acknowledgePotentialDuplicates?: boolean
}

export type RegisterIndividualInput = RegistrationExtras & {
  firstName: string
  middleName?: string | null
  lastName: string
  dateOfBirth: LocalDate
  gender: Gender
  nationality?: string | null
}

export type RegisterCorporateInput = RegistrationExtras & {
  legalName: string
  tradingName?: string | null
  registrationNumber: string
  registrationCountry: string
  taxIdentificationNumber?: string | null
  incorporationDate?: LocalDate | null
}

export type UpdateIndividualProfileInput = Omit<RegisterIndividualInput, keyof RegistrationExtras> & {
  customerId: string
  reason?: string | null
}

export type UpdateCorporateProfileInput = Omit<RegisterCorporateInput, keyof RegistrationExtras> & {
  customerId: string
  reason?: string | null
}
