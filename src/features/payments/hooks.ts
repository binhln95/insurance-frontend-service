import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { useGraphQL } from '@/features/auth/use-graphql'
import { policyKeys } from '@/features/policies/hooks'
import {
  createPayment,
  getCustomerPayments,
  getPayment,
  getPolicyPayments,
  mutatePayment,
  type PaymentMutationName,
  type PaymentMutations,
  recordCashPayment,
} from './api'
import type { Policy } from '@/features/policies/types'
import { ACTIVE_STATUSES, isUnsettled } from './labels'
import type { CreatePaymentInput, Payment, RecordCashPaymentInput } from './types'

export const paymentKeys = {
  all: ['payments'] as const,
  detail: (id: string) => ['payments', 'detail', id] as const,
  byPolicy: (policyId: string) => ['payments', 'policy', policyId] as const,
  byCustomer: (customerId: string, page: number) => ['payments', 'customer', customerId, page] as const,
}

/** How often to read an unsettled payment again: only the provider's webhook moves it on. */
const POLL_MS = 4000

export function usePayment(id: string, { poll = false }: { poll?: boolean } = {}) {
  const request = useGraphQL()
  const withRefunds = usePermission(PERMISSIONS.refundRead)
  return useQuery({
    queryKey: paymentKeys.detail(id),
    queryFn: () => getPayment(request, id, withRefunds),
    refetchInterval: (query) => (poll && query.state.data && isUnsettled(query.state.data) ? POLL_MS : false),
  })
}

export function usePolicyPayments(policyId: string) {
  const request = useGraphQL()
  const canRead = usePermission(PERMISSIONS.paymentRead)
  return useQuery({
    queryKey: paymentKeys.byPolicy(policyId),
    queryFn: () => getPolicyPayments(request, policyId),
    enabled: canRead,
  })
}

export function useCustomerPayments(customerId: string | null, page: number) {
  const request = useGraphQL()
  return useQuery({
    queryKey: paymentKeys.byCustomer(customerId ?? '', page),
    queryFn: () => getCustomerPayments(request, customerId!, page, 20),
    enabled: !!customerId,
    placeholderData: keepPreviousData,
  })
}

/** Refetches payments and policies: a payment changes what the policy waits for. */
function useRefresh() {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: paymentKeys.all })
    void queryClient.invalidateQueries({ queryKey: policyKeys.all })
  }
}

export function useCreatePayment() {
  const request = useGraphQL()
  const refresh = useRefresh()
  return useMutation({
    mutationFn: (input: CreatePaymentInput): Promise<Payment> => createPayment(request, input),
    onSettled: refresh,
  })
}

export function useRecordCashPayment() {
  const request = useGraphQL()
  const refresh = useRefresh()
  return useMutation({
    mutationFn: (input: RecordCashPaymentInput): Promise<Payment> => recordCashPayment(request, input),
    onSettled: refresh,
  })
}

export function usePaymentMutation<TName extends PaymentMutationName>(name: TName) {
  const request = useGraphQL()
  const refresh = useRefresh()
  return useMutation({
    mutationFn: (input: PaymentMutations[TName]) => mutatePayment(request, name, input),
    onSettled: refresh,
  })
}

/**
 * Whether a new payment can be created for the policy (it waits for payment and has no active one), and whether cash
 * can be recorded: also allowed on an unpaid online payment, whose checkout the billing service then closes.
 */
export function useCanCollect(policy: Policy) {
  const canRecord = usePermission(PERMISSIONS.paymentRecord)
  const { data } = usePolicyPayments(policy.id)
  const active = data?.find((p) => ACTIVE_STATUSES.includes(p.status))
  const due = policy.status === 'PENDING_PAYMENT' && canRecord && data != null
  return { canCollect: due && !active, canCollectCash: due && (!active || active.status === 'PENDING'), active }
}
