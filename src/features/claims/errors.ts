import { apiErrorMessage } from '@/lib/api-errors'

/**
 * Messages for DOMAIN_ERROR and CONFLICT reasons whose server message is not clear enough on its own.
 * The others show the claims service's message, which names the status or amounts involved.
 */
const REASONS: Record<string, string> = {
  'claim.invalid_transition': 'The claim has moved on since this page was loaded. Check its status and try again.',
  'claim.incident_in_future': 'The incident date cannot be in the future.',
  'claim.idempotency_mismatch': 'This request was already used for a different claim. Reload the page and try again.',
  'claim.separation_of_duties':
    'You assessed this claim, so you cannot approve it: another claims manager must decide.',
  'claim.not_assigned_assessor': 'Only the assessor assigned to this claim can assess it.',
  'claim.closed_for_documents': 'Documents can no longer be added to this claim.',
  'claim.too_many_documents': 'This claim already holds the maximum number of documents.',
  'claim.document_not_uploaded': 'The file of this document was never uploaded.',
  'document.not_uploaded': 'The file was not received by the storage. Upload it again.',
  'settlement.already_exists': 'This claim already has a settlement.',
  'settlement.not_retryable': 'Only a failed payout can be requested again.',
}

/** A message for the user from any error thrown by a claims call. */
export function claimErrorMessage(error: unknown): string {
  return apiErrorMessage(error, { reasons: REASONS, notFound: 'This claim no longer exists.' })
}
