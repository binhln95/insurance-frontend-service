import { apiErrorMessage } from '@/lib/api-errors'

/**
 * Messages for DOMAIN_ERROR and CONFLICT reasons whose server message is not clear enough on its own.
 * The others show the billing service's message, which names the amounts or status involved.
 */
const REASONS: Record<string, string> = {
  'payment.already_exists': 'The policy already has a payment in progress or paid. Open it from the policy.',
  'payment.not_due': 'The policy is not waiting for a payment.',
  'payment.attempt_in_progress': 'A checkout is already open for this payment: send the customer its link.',
  'payment.window_closing': 'The payment expires too soon to open another checkout. Cancel it and create a new one.',
  'payment.already_submitted':
    'The customer has just paid online: do not cancel the payment or take cash. Reload the page to see the payment.',
  'payment.receipt_already_used': 'This receipt number already belongs to another payment. Check the receipt.',
  'payment.amount_mismatch': 'The open online payment is for a different amount. Cancel it before recording cash.',
  'payment.not_payable': 'This payment is no longer waiting for money. Reload the page to see its status.',
  'payment.idempotency_mismatch': 'This request was already used for a different payment. Close the dialog and try again.',
  'refund.idempotency_mismatch': 'This request was already used for a different refund. Close the dialog and try again.',
  'refund.provider_rejected': 'The payment provider refused the refund.',
}

/** A message for the user from any error thrown by a payment call. */
export function paymentErrorMessage(error: unknown): string {
  return apiErrorMessage(error, { reasons: REASONS, notFound: 'This payment or policy no longer exists.' })
}
