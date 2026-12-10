import { GraphQLRequestError } from '@/lib/graphql'

/** Turns a login failure into a message for the user (codes from the identity service). */
export function loginErrorMessage(error: unknown): string {
  if (!(error instanceof GraphQLRequestError)) {
    return 'Cannot reach the server. Check your connection and try again.'
  }

  switch (error.code) {
    case 'INVALID_CREDENTIALS':
      return 'Incorrect organization, email or password.'
    case 'ACCOUNT_LOCKED': {
      const until = error.extensions.lockoutUntil
      return typeof until === 'string'
        ? `Too many failed attempts. Try again after ${new Date(until).toLocaleTimeString()}.`
        : 'Too many failed attempts. Try again later.'
    }
    case 'EMAIL_NOT_VERIFIED':
      return 'Verify your email address before signing in. Check your inbox for the link.'
    case 'ACCOUNT_DISABLED':
      return 'This account has been disabled. Contact your administrator.'
    case 'VALIDATION_ERROR':
      return 'Fill in every field with a valid value.'
    case 'NETWORK_ERROR':
      return 'Cannot reach the server. Check your connection and try again.'
    default:
      // In production the gateway hides subgraph failures behind this generic message, with no code.
      if (error.code === 'UNKNOWN_ERROR' && error.message === 'Subgraph errors redacted') {
        return 'The sign-in service is temporarily unavailable. Try again in a few minutes.'
      }
      return error.message || 'Sign-in failed. Try again.'
  }
}
