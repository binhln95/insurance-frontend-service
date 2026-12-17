import type { DeliveryStatus, NotificationCategory, NotificationChannel, NotificationStatus, TemplateStatus } from './types'

export const NOTIFICATION_STATUS_LABELS: Record<NotificationStatus, string> = {
  PENDING: 'Pending',
  PROCESSING: 'Sending',
  SENT: 'Sent',
  DELIVERED: 'Delivered',
  FAILED: 'Failed',
  CANCELLED: 'Cancelled',
}

export const CHANNEL_LABELS: Record<NotificationChannel, string> = {
  EMAIL: 'Email',
  SMS: 'SMS',
  PUSH: 'Push',
}

export const CATEGORY_LABELS: Record<NotificationCategory, string> = {
  TRANSACTIONAL: 'Transactional',
  MARKETING: 'Marketing',
}

export const DELIVERY_STATUS_LABELS: Record<DeliveryStatus, string> = {
  ACCEPTED: 'Accepted',
  DELIVERED: 'Delivered',
  TRANSIENT_FAILURE: 'Failed, will retry',
  PERMANENT_FAILURE: 'Failed',
}

export const TEMPLATE_STATUS_LABELS: Record<TemplateStatus, string> = {
  ACTIVE: 'Active',
  INACTIVE: 'Inactive',
}

/** The platform's default templates (notification types); tenants can add their own codes. */
export const NOTIFICATION_TYPES: Record<string, string> = {
  EmailVerification: 'Email verification',
  PasswordReset: 'Password reset',
  WelcomeEmail: 'Welcome',
  PaymentConfirmation: 'Payment confirmation',
  PaymentFailure: 'Payment failure',
  PolicyIssued: 'Policy issued',
  PolicyExpired: 'Policy expired',
  PolicyRenewalReminder: 'Policy renewal reminder',
  ClaimSubmitted: 'Claim submitted',
  ClaimDocumentsRequested: 'Claim documents requested',
  ClaimApproved: 'Claim approved',
  ClaimRejected: 'Claim rejected',
  ClaimPayoutConfirmation: 'Claim payout confirmation',
}

/** Always sent, whatever the recipient's preferences (appsettings `Notifications:MandatoryTypes`). */
export const MANDATORY_TYPES: readonly string[] = ['PasswordReset', 'EmailVerification']

/** Why a notification failed or was cancelled. */
export const FAILURE_CODE_LABELS: Record<string, string> = {
  'recipient.unresolved': 'No address is known for the recipient. Register one, then retry.',
  'recipient.opted_out': 'The recipient’s preferences block this notification.',
  'notification.cancelled': 'Cancelled by an operator.',
}

/** "PaymentConfirmation" → "Payment confirmation". */
export function typeLabel(type: string): string {
  if (type === '*') return 'Every type'
  if (NOTIFICATION_TYPES[type]) return NOTIFICATION_TYPES[type]
  const words = type.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_.]+/g, ' ').trim().toLowerCase()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/** Failed with rendered content: without it there is nothing to resend (Notification.Retry). */
export const isRetryable = (n: { status: NotificationStatus; content: string | null }) =>
  n.status === 'FAILED' && !!n.content
export const isCancellable = (n: { status: NotificationStatus }) => n.status === 'PENDING'

/** The address field of a recipient that a channel uses. */
export const CHANNEL_ADDRESS: Record<NotificationChannel, string> = {
  EMAIL: 'email address',
  SMS: 'phone number (E.164, e.g. +6591234567)',
  PUSH: 'push token',
}

/** A fresh idempotency key for one user action; the same key is resent when that action is retried. */
export function newIdempotencyKey(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`
}

/** The {{Name}} placeholders of a template text, in order of appearance. */
export function placeholders(...texts: (string | null | undefined)[]): string[] {
  const names = texts.flatMap((text) => [...(text ?? '').matchAll(/\{\{\s*([A-Za-z][A-Za-z0-9_]*)\s*\}\}/g)].map((m) => m[1]!))
  return [...new Set(names)]
}

/** A LocalDate filter bound as the start (or end) of that day in the browser's time zone, as an ISO instant. */
export function dayBoundary(date: string, end: boolean): string {
  const [year, month, day] = date.split('-').map(Number)
  return (end ? new Date(year!, month! - 1, day! + 1) : new Date(year!, month! - 1, day!)).toISOString()
}
