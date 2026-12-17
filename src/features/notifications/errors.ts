import { GraphQLRequestError } from '@/lib/graphql'
import { apiErrorMessage } from '@/lib/api-errors'

/**
 * Messages for DOMAIN_ERROR and CONFLICT reasons whose server message is not clear enough on its own.
 * The others show the notification service's message.
 */
const REASONS: Record<string, string> = {
  'notification.not_cancellable': 'Only a pending notification can be cancelled: this one has already been taken for delivery.',
  'recipient.unresolved': 'No address is known for the recipient: give one, or register it in Recipients first.',
  'template.already_exists': 'A template with this code, channel and language already exists: edit it to create a new version.',
  'template.subject_required': 'An email template needs a subject.',
  'template.not_found': 'No active template for this notification type, channel and language.',
}

/** Forbidden errors whose message is meant for operators. */
const FORBIDDEN: Record<string, string> = {
  TEMPLATE_PLATFORM_DEFAULT: 'Platform default templates cannot be changed: edit it to create your organization’s own version.',
  RECIPIENT_FORBIDDEN: 'You can only see and change your own notifications.',
}

/** A message for the user from any error thrown by a notification call. */
export function notificationErrorMessage(error: unknown): string {
  if (error instanceof GraphQLRequestError && FORBIDDEN[error.code]) return FORBIDDEN[error.code]!
  return apiErrorMessage(error, { reasons: REASONS, notFound: 'This notification or template no longer exists.' })
}
