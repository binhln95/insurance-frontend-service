import type { Payment, PaymentAttemptStatus, PaymentProvider, PaymentStatus, RefundStatus } from './types'

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: 'Awaiting payment',
  PROCESSING: 'Processing',
  SUCCEEDED: 'Paid',
  PARTIALLY_REFUNDED: 'Partially refunded',
  REFUNDED: 'Refunded',
  FAILED: 'Failed',
  CANCELLED: 'Cancelled',
  EXPIRED: 'Expired',
}

export const ATTEMPT_STATUS_LABELS: Record<PaymentAttemptStatus, string> = {
  CREATED: 'Checkout opened',
  REQUIRES_CUSTOMER_ACTION: 'Waiting for the customer',
  PROCESSING: 'Processing',
  SUCCEEDED: 'Succeeded',
  FAILED: 'Failed',
  CANCELLED: 'Cancelled',
  EXPIRED: 'Expired',
}

export const PROVIDER_LABELS: Record<PaymentProvider, string> = {
  STRIPE: 'Card (Stripe)',
  CASH: 'Cash',
}

export const REFUND_STATUS_LABELS: Record<RefundStatus, string> = {
  PENDING: 'Pending',
  SUCCEEDED: 'Refunded',
  FAILED: 'Failed',
}

export const REVIEW_CODE_LABELS: Record<string, string> = {
  COLLECTED_AFTER_CLOSE: 'Money was collected after the payment was closed (cancelled or expired). The customer is probably owed a refund.',
  DUPLICATE_COLLECTION: 'The customer was charged twice. The second collection should probably be refunded.',
}

/** Statuses in which money is still being collected: the policy can have one such payment at a time. */
export const ACTIVE_STATUSES: readonly PaymentStatus[] = ['PENDING', 'PROCESSING', 'SUCCEEDED', 'PARTIALLY_REFUNDED', 'REFUNDED']

/** Attempts still open on the checkout page: a new attempt cannot start beside one. */
const OPEN_ATTEMPTS: readonly PaymentAttemptStatus[] = ['CREATED', 'REQUIRES_CUSTOMER_ACTION', 'PROCESSING']

export function openAttempt(payment: Pick<Payment, 'attempts'>) {
  return payment.attempts.find((a) => OPEN_ATTEMPTS.includes(a.status)) ?? null
}

/** A new checkout can be opened: pending, no open attempt, window not over (Payment.StartAttempt). */
export function isRetryable(payment: Payment, now = Date.now()): boolean {
  return payment.status === 'PENDING' && !openAttempt(payment) && new Date(payment.expiresAt).getTime() > now
}

export const isCancellable = (payment: Pick<Payment, 'status'>) => payment.status === 'PENDING'
export const isRefundable = (payment: Pick<Payment, 'status' | 'refundableAmount'>) =>
  (payment.status === 'SUCCEEDED' || payment.status === 'PARTIALLY_REFUNDED') && payment.refundableAmount > 0

/** The webhook can still change the status: the page polls while it waits. */
export const isUnsettled = (payment: Pick<Payment, 'status'>) => payment.status === 'PENDING' || payment.status === 'PROCESSING'

/** The attempt that collected the money was cash: a refund is money handed back, recorded at once. */
export const isPaidInCash = (payment: Pick<Payment, 'attempts'>) =>
  payment.attempts.some((a) => a.provider === 'CASH' && a.status === 'SUCCEEDED')

/** "card_declined" → "Card declined". */
export function codeLabel(code: string): string {
  const words = code.toLowerCase().replace(/[_.]+/g, ' ').trim()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/** The simulated Stripe provider's checkout page does not exist (development only). */
export const isSimulatedCheckout = (url: string) => url.includes('checkout.invalid')

/** A fresh idempotency key for one user action; the same key is resent when that action is retried. */
export function newIdempotencyKey(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`
}
