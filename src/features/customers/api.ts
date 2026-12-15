import type { GraphQLRequest } from '@/features/auth/use-graphql'
import type {
  AddressInput,
  AuditRecord,
  ContactInput,
  Customer,
  CustomerSearch,
  CustomerSummary,
  IdentificationInput,
  Page,
  RegisterCorporateInput,
  RegisterIndividualInput,
  UpdateCorporateProfileInput,
  UpdateIndividualProfileInput,
} from './types'

const SUMMARY_FIELDS = `
  id customerNumber type status displayName primaryEmail primaryPhone
`

/**
 * Every field the detail page shows. `identifications.number` is only asked for with
 * customer:read_sensitive: without it the whole request would fail.
 */
function customerFields(withSensitive: boolean): string {
  return `
    ${SUMMARY_FIELDS}
    activatedAt deactivatedAt deactivationReason
    individual { firstName middleName lastName fullName dateOfBirth gender nationality }
    corporate {
      legalName tradingName registrationNumber registrationCountry
      taxIdentificationNumber incorporationDate
    }
    contacts { id type value isPrimary }
    addresses { id type line1 line2 city region postalCode countryCode isPrimary }
    identifications { id type maskedNumber ${withSensitive ? 'number' : ''} issuingCountry expiryDate }
  `
}

const PAGE_FIELDS = 'page pageSize totalCount totalPages hasNextPage hasPreviousPage'

export async function searchCustomers(
  request: GraphQLRequest,
  search: CustomerSearch,
): Promise<Page<CustomerSummary>> {
  const data = await request<{ customers: Page<CustomerSummary> }>(
    `query Customers(
      $name: String, $customerNumber: String, $email: String, $phone: String,
      $type: CustomerType, $status: CustomerStatus, $page: Int!, $pageSize: Int!
    ) {
      customers(
        name: $name, customerNumber: $customerNumber, email: $email, phone: $phone,
        type: $type, status: $status, page: $page, pageSize: $pageSize
      ) { items { ${SUMMARY_FIELDS} } ${PAGE_FIELDS} }
    }`,
    search,
  )
  return data.customers
}

export async function getCustomer(
  request: GraphQLRequest,
  id: string,
  withSensitive: boolean,
): Promise<Customer | null> {
  const data = await request<{ customer: Customer | null }>(
    `query Customer($id: UUID!) { customer(id: $id) { ${customerFields(withSensitive)} } }`,
    { id },
  )
  return data.customer
}

export async function getAuditTrail(
  request: GraphQLRequest,
  id: string,
  page: number,
  pageSize = 20,
): Promise<Page<AuditRecord>> {
  const data = await request<{ customer: { auditTrail: Page<AuditRecord> } | null }>(
    `query CustomerAuditTrail($id: UUID!, $page: Int!, $pageSize: Int!) {
      customer(id: $id) {
        auditTrail(page: $page, pageSize: $pageSize) {
          items { id action actorId changedFields reason occurredAt }
          ${PAGE_FIELDS}
        }
      }
    }`,
    { id, page, pageSize },
  )
  if (!data.customer) throw new Error('Customer not found.')
  return data.customer.auditTrail
}

/**
 * Every customer mutation, with the GraphQL type of its single `input` argument.
 * Each returns the whole updated Customer.
 */
export type CustomerMutations = {
  registerIndividualCustomer: RegisterIndividualInput
  registerCorporateCustomer: RegisterCorporateInput
  updateIndividualProfile: UpdateIndividualProfileInput
  updateCorporateProfile: UpdateCorporateProfileInput
  activateCustomer: { customerId: string }
  deactivateCustomer: { customerId: string; reason: string }
  reactivateCustomer: { customerId: string; reason: string }
  addCustomerContact: { customerId: string; contact: ContactInput; makePrimary?: boolean }
  updateCustomerContact: { customerId: string; contactId: string; value: string }
  removeCustomerContact: { customerId: string; contactId: string }
  setPrimaryCustomerContact: { customerId: string; contactId: string }
  addCustomerAddress: { customerId: string; address: AddressInput; makePrimary?: boolean }
  updateCustomerAddress: { customerId: string; addressId: string; address: AddressInput }
  removeCustomerAddress: { customerId: string; addressId: string }
  setPrimaryCustomerAddress: { customerId: string; addressId: string }
  addCustomerIdentification: { customerId: string; identification: IdentificationInput }
  updateCustomerIdentification: {
    customerId: string
    identificationId: string
    number: string
    issuingCountry: string
    expiryDate?: string | null
    reason: string
  }
  removeCustomerIdentification: { customerId: string; identificationId: string; reason: string }
}

export type CustomerMutationName = keyof CustomerMutations

const INPUT_TYPES: Record<CustomerMutationName, string> = {
  registerIndividualCustomer: 'RegisterIndividualCustomerInput',
  registerCorporateCustomer: 'RegisterCorporateCustomerInput',
  updateIndividualProfile: 'UpdateIndividualProfileInput',
  updateCorporateProfile: 'UpdateCorporateProfileInput',
  activateCustomer: 'ActivateCustomerInput',
  deactivateCustomer: 'DeactivateCustomerInput',
  reactivateCustomer: 'ReactivateCustomerInput',
  addCustomerContact: 'AddCustomerContactInput',
  updateCustomerContact: 'UpdateCustomerContactInput',
  removeCustomerContact: 'CustomerContactRefInput',
  setPrimaryCustomerContact: 'CustomerContactRefInput',
  addCustomerAddress: 'AddCustomerAddressInput',
  updateCustomerAddress: 'UpdateCustomerAddressInput',
  removeCustomerAddress: 'CustomerAddressRefInput',
  setPrimaryCustomerAddress: 'CustomerAddressRefInput',
  addCustomerIdentification: 'AddCustomerIdentificationInput',
  updateCustomerIdentification: 'UpdateCustomerIdentificationInput',
  removeCustomerIdentification: 'RemoveCustomerIdentificationInput',
}

export async function mutateCustomer<TName extends CustomerMutationName>(
  request: GraphQLRequest,
  name: TName,
  input: CustomerMutations[TName],
  withSensitive: boolean,
): Promise<Customer> {
  const data = await request<Record<string, Customer>>(
    `mutation ${name[0]!.toUpperCase()}${name.slice(1)}($input: ${INPUT_TYPES[name]}!) {
      ${name}(input: $input) { ${customerFields(withSensitive)} }
    }`,
    { input },
  )
  return data[name]!
}

/** Display names of several customers in one request (aliased `customer` fields); unknown ids are left out. */
export async function getCustomerNames(
  request: GraphQLRequest,
  ids: readonly string[],
): Promise<Record<string, Pick<CustomerSummary, 'id' | 'displayName' | 'customerNumber' | 'type'>>> {
  if (ids.length === 0) return {}
  const fields = ids.map((_, i) => `c${i}: customer(id: $id${i}) { id displayName customerNumber type }`).join('\n')
  const variables = Object.fromEntries(ids.map((id, i) => [`id${i}`, id]))
  const data = await request<Record<string, Pick<CustomerSummary, 'id' | 'displayName' | 'customerNumber' | 'type'> | null>>(
    `query CustomerNames(${ids.map((_, i) => `$id${i}: UUID!`).join(', ')}) { ${fields} }`,
    variables,
  )
  return Object.fromEntries(
    Object.values(data)
      .filter((c): c is NonNullable<typeof c> => c != null)
      .map((c) => [c.id, c]),
  )
}
