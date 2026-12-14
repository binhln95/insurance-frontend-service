import { apiErrorMessage } from '@/lib/api-errors'

/**
 * Messages for DOMAIN_ERROR and CONFLICT reasons whose server message is not enough on its own.
 * Every other reason shows the product service's message, which already names the plan, version
 * or dates involved.
 */
const REASONS: Record<string, string> = {
  'product.code_taken': 'Another product already uses this code. Codes are unique and never change.',
  'product.reason_required': 'A reason is required for this change.',
  'product.version_not_editable':
    'Only a draft version can be changed. Create a new version to change the terms of a released one.',
  'product.unreleased_version_exists':
    'This product already has a version in progress (draft, pending approval or approved). Finish or retire it first.',
  'product.maker_checker_violation':
    'You submitted this version, so someone else must approve or reject it.',
  'product.currency_invalid': 'Enter a three-letter ISO 4217 currency code, e.g. USD.',
}

/** A message for the user from any error thrown by a product query or mutation. */
export function productErrorMessage(error: unknown): string {
  return apiErrorMessage(error, { reasons: REASONS, notFound: 'This product or version no longer exists.' })
}
