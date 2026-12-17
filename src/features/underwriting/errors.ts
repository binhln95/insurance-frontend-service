import { apiErrorMessage } from '@/lib/api-errors'

/**
 * Messages for DOMAIN_ERROR and CONFLICT reasons whose server message is not enough on its own.
 * The others show the underwriting service's message, which names the rule or state involved.
 */
const REASONS: Record<string, string> = {
  'underwriting.invalid_state': 'The case has moved on meanwhile. The page has been reloaded: check its status.',
  'underwriting.invalid_transition': 'The case cannot move to that status from where it is now.',
  'underwriting.not_assigned_underwriter': 'The case is assigned to another underwriter. Assign it to yourself before deciding.',
  'rule_set.not_draft': 'Only a draft rule set can be activated.',
  'rule_set.retired': 'This rule set is already retired.',
}

/** A message for the user from any error thrown by an underwriting call. */
export function underwritingErrorMessage(error: unknown): string {
  return apiErrorMessage(error, { reasons: REASONS, notFound: 'This underwriting case or rule set no longer exists.' })
}
