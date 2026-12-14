import { GraphQLRequestError } from '@/lib/graphql'

/**
 * A message for the user from an error thrown by any API call. `reasons` maps DOMAIN_ERROR and
 * CONFLICT `extensions.reason` values to messages; the server's own message is the fallback, so
 * map only the reasons whose server message is not clear enough for end users.
 */
export function apiErrorMessage(
  error: unknown,
  options: { reasons?: Record<string, string>; notFound?: string } = {},
): string {
  if (!(error instanceof GraphQLRequestError)) {
    return error instanceof Error && error.message ? error.message : 'Something went wrong. Try again.'
  }

  const reason = typeof error.extensions.reason === 'string' ? error.extensions.reason : null
  switch (error.code) {
    case 'AUTH_NOT_AUTHENTICATED':
      return 'Your session has expired. Sign in again.'
    case 'AUTH_NOT_AUTHORIZED':
      return "You don't have permission to do this."
    case 'VALIDATION_ERROR':
      return 'Some fields need attention.'
    case 'DOMAIN_ERROR':
    case 'CONFLICT':
      return (reason && options.reasons?.[reason]) || error.message
    case 'NOT_FOUND':
      return options.notFound ?? 'This item no longer exists.'
    case 'CONCURRENCY_CONFLICT':
      return 'Someone else changed this at the same time. The page has been reloaded: check it and try again.'
    case 'NETWORK_ERROR':
      return 'Cannot reach the server. Check your connection and try again.'
    default:
      // HotChocolate's message for an exception it does not map: not meant for end users.
      if (!error.message || error.message === 'Unexpected Execution Error') {
        return 'The server hit an unexpected error. Try again; if it keeps happening, report it.'
      }
      return error.message
  }
}

/**
 * Field errors of a VALIDATION_ERROR, keyed by the input path in lower case
 * ("firstname", "contacts[0].value", "terms.name"), so a form can show each next to its field.
 */
export function fieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof GraphQLRequestError) || error.code !== 'VALIDATION_ERROR') return {}
  const entries = error.extensions.errors
  if (!Array.isArray(entries)) return {}

  const result: Record<string, string> = {}
  for (const entry of entries as { property?: string; messages?: string[] }[]) {
    if (!entry.property) continue
    // Messages read like "'First Name' must not be empty.": drop the quotes, the label says which field.
    result[entry.property.toLowerCase()] = (entry.messages ?? [])
      .map((message) => message.replace(/^'[^']+' /, ''))
      .map((message) => message.charAt(0).toUpperCase() + message.slice(1))
      .join(' ')
  }
  return result
}

/** The rule a DOMAIN_ERROR or CONFLICT broke (`extensions.reason`, e.g. "customer.inactive"), or null. */
export function errorReason(error: unknown): string | null {
  if (!(error instanceof GraphQLRequestError)) return null
  if (error.code !== 'DOMAIN_ERROR' && error.code !== 'CONFLICT') return null
  const reason = error.extensions.reason
  return typeof reason === 'string' ? reason : null
}

export function isConcurrencyConflict(error: unknown): boolean {
  return error instanceof GraphQLRequestError && error.code === 'CONCURRENCY_CONFLICT'
}
