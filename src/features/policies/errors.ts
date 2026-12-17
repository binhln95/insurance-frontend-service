import { apiErrorMessage } from '@/lib/api-errors'

/**
 * Messages for DOMAIN_ERROR and CONFLICT reasons whose server message is not clear enough on its own.
 * The others show the policy service's message, which names the dates or status involved.
 */
const REASONS: Record<string, string> = {
  'policy.payment_required': 'This policy waits for its payment. Enter the payment reference to record it and activate.',
  'policy.payment_not_expected': 'This policy is not waiting for a payment.',
  'policy.already_active': 'The policy is already active.',
  'endorsement.self_approval': 'You requested this endorsement, so someone else must approve it.',
  'endorsement.changes_mismatch': 'The changes do not match the endorsement type.',
  'beneficiary.allocation_total_invalid': 'Beneficiary allocations must add up to exactly 100%.',
  'coverage.duplicate': 'Each coverage code may appear only once.',
  'coverage.required': 'A policy needs at least one coverage.',
  'policyholder.customer_mismatch': 'An endorsement cannot change who the customer is.',
  'policy.already_issued': 'This application already has a policy.',
  'policy.underwriting_decision_not_found': 'Underwriting has no such decision for this application.',
  'policy.underwriting_not_approved': 'The underwriting decision is not an approval.',
  'policy.underwriting_mismatch': 'The underwriting case is for another customer or product.',
}

/** A message for the user from any error thrown by a policy call. */
export function policyErrorMessage(error: unknown): string {
  return apiErrorMessage(error, { reasons: REASONS, notFound: 'This policy, endorsement or renewal no longer exists.' })
}
