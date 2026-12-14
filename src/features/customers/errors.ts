import { GraphQLRequestError } from '@/lib/graphql'

export { fieldErrors, isConcurrencyConflict } from '@/lib/api-errors'
import type { DuplicateMatch } from './types'

/** Messages for DOMAIN_ERROR `extensions.reason` values; the server's own message is the fallback. */
const DOMAIN_REASONS: Record<string, string> = {
  'customer.inactive': 'This customer is inactive. Reactivate it before changing it.',
  'customer.activation_requirements_not_met':
    'The customer cannot be activated yet: it needs at least one contact and one address (a corporate customer also needs a Registered address).',
  'customer.reason_required': 'A reason is required for this change.',
  'customer.phone_invalid': 'Enter the phone number in international format, e.g. +6561234567.',
}

/** A message for the user from any error thrown by a customer query or mutation. */
export function customerErrorMessage(error: unknown): string {
  if (!(error instanceof GraphQLRequestError)) {
    return error instanceof Error && error.message
      ? error.message
      : 'Something went wrong. Try again.'
  }

  switch (error.code) {
    case 'AUTH_NOT_AUTHENTICATED':
      return 'Your session has expired. Sign in again.'
    case 'AUTH_NOT_AUTHORIZED':
      return "You don't have permission to do this."
    case 'VALIDATION_ERROR':
      return 'Some fields need attention.'
    case 'DOMAIN_ERROR': {
      const reason = error.extensions.reason
      return (typeof reason === 'string' && DOMAIN_REASONS[reason]) || error.message
    }
    case 'NOT_FOUND':
      return 'This customer no longer exists.'
    case 'POTENTIAL_DUPLICATE':
      return 'Possible duplicates found. Review them before registering.'
    case 'DUPLICATE_CUSTOMER':
      return 'This identification or registration number already belongs to another customer.'
    case 'CONFLICT':
      return error.extensions.reason === 'customer.registration_number_taken'
        ? 'This registration number already belongs to another customer.'
        : 'This identification number already belongs to another customer.'
    case 'CONCURRENCY_CONFLICT':
      return 'Someone else changed this customer at the same time. The page has been reloaded: check it and try again.'
    case 'NETWORK_ERROR':
      return 'Cannot reach the server. Check your connection and try again.'
    default:
      return error.message || 'Something went wrong. Try again.'
  }
}

/** The likely duplicates of a POTENTIAL_DUPLICATE error, or null. */
export function duplicateMatches(error: unknown): DuplicateMatch[] | null {
  if (!(error instanceof GraphQLRequestError) || error.code !== 'POTENTIAL_DUPLICATE') return null
  const matches = error.extensions.matches
  return Array.isArray(matches) ? (matches as DuplicateMatch[]) : []
}

/** The rule a DOMAIN_ERROR broke (`extensions.reason`, e.g. "customer.inactive"), or null. */
export function domainReason(error: unknown): string | null {
  if (!(error instanceof GraphQLRequestError) || error.code !== 'DOMAIN_ERROR') return null
  const reason = error.extensions.reason
  return typeof reason === 'string' ? reason : null
}
