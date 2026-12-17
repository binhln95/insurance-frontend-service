import type { GraphQLRequest } from '@/features/auth/use-graphql'
import type { CreatePaymentInput, Payment, PaymentPage, RecordCashPaymentInput } from './types'

const PAGE_FIELDS = 'page pageSize totalCount totalPages hasNextPage hasPreviousPage'
const ATTEMPT_FIELDS = 'id provider status providerPaymentId receiptNumber failureCode failureMessage startedAt completedAt'
const REFUND_FIELDS = 'id paymentId paymentAttemptId amount currency reason status requestedBy requestedAt completedAt'

/** `refunds` needs refund:read: asked for only when the user holds it, so the rest still loads without it. */
function paymentFields(withRefunds: boolean): string {
  return `
    id policyId customerId businessReference amount currency description status checkoutUrl expiresAt reviewCode
    refundableAmount refundedAmount succeededAt createdAt cancellationReason
    attempts { ${ATTEMPT_FIELDS} }
    ${withRefunds ? `refunds { ${REFUND_FIELDS} }` : ''}
  `
}

export async function getPayment(request: GraphQLRequest, id: string, withRefunds: boolean): Promise<Payment | null> {
  const data = await request<{ payment: Payment | null }>(
    `query Payment($id: UUID!) { payment(id: $id) { ${paymentFields(withRefunds)} } }`,
    { id },
  )
  return data.payment && { ...data.payment, refunds: data.payment.refunds ?? null }
}

export async function getPolicyPayments(request: GraphQLRequest, policyId: string): Promise<Payment[]> {
  const data = await request<{ paymentsByPolicy: Payment[] }>(
    `query PaymentsByPolicy($policyId: UUID!) { paymentsByPolicy(policyId: $policyId) { ${paymentFields(false)} } }`,
    { policyId },
  )
  return data.paymentsByPolicy
}

export async function getCustomerPayments(
  request: GraphQLRequest,
  customerId: string,
  page: number,
  pageSize: number,
): Promise<PaymentPage> {
  const data = await request<{ paymentsByCustomer: PaymentPage }>(
    `query PaymentsByCustomer($customerId: UUID!, $pagination: PaginationInput) {
      paymentsByCustomer(customerId: $customerId, pagination: $pagination) { items { ${paymentFields(false)} } ${PAGE_FIELDS} }
    }`,
    { customerId, pagination: { page, pageSize } },
  )
  return data.paymentsByCustomer
}

export async function createPayment(request: GraphQLRequest, input: CreatePaymentInput): Promise<Payment> {
  const data = await request<{ createPayment: Payment }>(
    `mutation CreatePayment($input: CreatePaymentInput!) { createPayment(input: $input) { ${paymentFields(false)} } }`,
    { input },
  )
  return data.createPayment
}

/** Staff only. Closes the customer's open checkout, if any, and completes that same payment. */
export async function recordCashPayment(request: GraphQLRequest, input: RecordCashPaymentInput): Promise<Payment> {
  const data = await request<{ recordCashPayment: Payment }>(
    `mutation RecordCashPayment($input: RecordCashPaymentInput!) { recordCashPayment(input: $input) { ${paymentFields(false)} } }`,
    { input },
  )
  return data.recordCashPayment
}

/** The mutations on one payment, with their inputs. Each returns the payment (or refund), which is then refetched. */
export type PaymentMutations = {
  retryPayment: { paymentId: string; idempotencyKey: string }
  cancelPayment: { paymentId: string; reason: string }
  refundPayment: { paymentId: string; amount: number; idempotencyKey: string; reason: string | null }
}

export type PaymentMutationName = keyof PaymentMutations

const MUTATION_DOCUMENTS: Record<PaymentMutationName, string> = {
  retryPayment: `mutation RetryPayment($input: RetryPaymentInput!) { retryPayment(input: $input) { id checkoutUrl } }`,
  cancelPayment: `mutation CancelPayment($input: CancelPaymentInput!) { cancelPayment(input: $input) { id } }`,
  refundPayment: `mutation RefundPayment($input: RefundPaymentInput!) { refundPayment(input: $input) { id status } }`,
}

export async function mutatePayment<TName extends PaymentMutationName>(
  request: GraphQLRequest,
  name: TName,
  input: PaymentMutations[TName],
): Promise<void> {
  await request(MUTATION_DOCUMENTS[name], { input })
}
