import { apiErrorMessage } from '@/lib/api-errors'

/**
 * Messages for DOMAIN_ERROR and CONFLICT reasons whose server message is not enough on its own.
 * The others show the quotation service's message, which names the dates, plans or codes involved.
 */
const REASONS: Record<string, string> = {
  'quotation.expired': 'This quotation has expired. Revise it to get a new price and validity, or create a new one.',
  'quotation.revision_not_current': 'The quotation was revised meanwhile. Review the latest terms, then accept them.',
  'quotation.accepted_immutable': 'An accepted quotation cannot be changed. Create a new quotation instead.',
  'quotation.product_changed': 'A revision cannot change the product. Create a new quotation instead.',
  'quotation.customer_inactive': 'The customer is not active. Activate the customer before quoting.',
  'quotation.reason_required': 'A reason is required.',
  'quotation.duplicate_request': 'This quotation was already created. Open it from the quotation list.',
  'application.incomplete': 'The application is not complete yet: see the checklist.',
  'application.not_editable': 'The application can only be changed while it is a draft or underwriting asks for more information.',
  'application.already_submitted': 'The application has already been submitted.',
  'application.not_withdrawable': 'The application cannot be withdrawn once underwriting has decided.',
}

/** A message for the user from any error thrown by a quotation, application or pricing call. */
export function quotationErrorMessage(error: unknown): string {
  return apiErrorMessage(error, { reasons: REASONS, notFound: 'This quotation or application no longer exists.' })
}
