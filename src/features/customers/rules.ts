import type { Customer } from './types'

/** What is still missing before the customer can be activated (empty: it can be). */
export function activationGaps(customer: Customer): string[] {
  const gaps: string[] = []
  if (customer.contacts.length === 0) gaps.push('a contact')
  if (customer.addresses.length === 0) gaps.push('an address')
  if (customer.type === 'CORPORATE' && !customer.addresses.some((a) => a.type === 'REGISTERED')) {
    gaps.push('a Registered address')
  }
  return gaps
}
