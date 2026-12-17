/** Types of the billing service's payments (subgraph `billing`). */

export type PaymentStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'SUCCEEDED'
  | 'PARTIALLY_REFUNDED'
  | 'REFUNDED'
  | 'FAILED'
  | 'CANCELLED'
  | 'EXPIRED'
export type PaymentAttemptStatus =
  | 'CREATED'
  | 'REQUIRES_CUSTOMER_ACTION'
  | 'PROCESSING'
  | 'SUCCEEDED'
  | 'FAILED'
  | 'CANCELLED'
  | 'EXPIRED'
export type PaymentProvider = 'STRIPE' | 'CASH'
export type RefundStatus = 'PENDING' | 'SUCCEEDED' | 'FAILED'

export type PaymentAttempt = {
  id: string
  provider: PaymentProvider
  status: PaymentAttemptStatus
  /** Cash only: the receipt handed to the customer. */
  receiptNumber: string | null
  providerPaymentId: string | null
  /** Normalized, e.g. card_declined. On an open attempt: the last decline; the customer can still pay. */
  failureCode: string | null
  failureMessage: string | null
  startedAt: string
  completedAt: string | null
}

export type Refund = {
  id: string
  paymentId: string
  paymentAttemptId: string
  amount: number
  currency: string
  reason: string | null
  status: RefundStatus
  requestedBy: string | null
  requestedAt: string
  completedAt: string | null
}

export type Payment = {
  id: string
  policyId: string
  customerId: string
  /** The policy number. */
  businessReference: string
  amount: number
  currency: string
  description: string
  status: PaymentStatus
  /** The hosted checkout page, while it waits for the customer. */
  checkoutUrl: string | null
  /** Until then a failed or abandoned attempt can be retried. */
  expiresAt: string
  /** Set when an operator must look, e.g. COLLECTED_AFTER_CLOSE or DUPLICATE_COLLECTION. */
  reviewCode: string | null
  refundableAmount: number
  refundedAmount: number
  succeededAt: string | null
  createdAt: string
  cancellationReason: string | null
  attempts: PaymentAttempt[]
  /** Null without refund:read. */
  refunds: Refund[] | null
}

export type PaymentPage = {
  items: Payment[]
  page: number
  pageSize: number
  totalCount: number
  totalPages: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

export type CreatePaymentInput = {
  policyId: string
  customerId: string
  amount: number
  currency: string
  idempotencyKey: string
  description: string | null
}

/** The full premium received in cash by staff: the payment succeeds at once. */
export type RecordCashPaymentInput = CreatePaymentInput & {
  /** The receipt handed to the customer; one receipt proves one payment. */
  receiptNumber: string
}
