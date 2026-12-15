import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { useGraphQL } from '@/features/auth/use-graphql'
import {
  getAuditTrail,
  getCustomer,
  getCustomerNames,
  mutateCustomer,
  searchCustomers,
  type CustomerMutationName,
  type CustomerMutations,
} from './api'
import { isConcurrencyConflict } from './errors'
import type { Customer, CustomerSearch } from './types'

export const customerKeys = {
  all: ['customers'] as const,
  search: (search: CustomerSearch) => ['customers', 'search', search] as const,
  detail: (id: string) => ['customers', 'detail', id] as const,
  audit: (id: string, page: number) => ['customers', 'audit', id, page] as const,
}

export function useCustomerSearch(search: CustomerSearch) {
  const request = useGraphQL()
  return useQuery({
    queryKey: customerKeys.search(search),
    queryFn: () => searchCustomers(request, search),
    placeholderData: keepPreviousData, // keep the table while the next page loads
  })
}

export function useCustomer(id: string, enabled = true) {
  const request = useGraphQL()
  const withSensitive = usePermission(PERMISSIONS.customerReadSensitive)
  return useQuery({
    queryKey: customerKeys.detail(id),
    queryFn: () => getCustomer(request, id, withSensitive),
    enabled: enabled && !!id,
  })
}

/**
 * Names of the customers other records point to (quotations, applications). Empty without
 * customer:read: callers then show the id.
 */
export function useCustomerNames(ids: readonly string[]) {
  const request = useGraphQL()
  const canRead = usePermission(PERMISSIONS.customerRead)
  const unique = [...new Set(ids)].sort()
  return useQuery({
    queryKey: ['customers', 'names', unique],
    queryFn: () => getCustomerNames(request, unique),
    enabled: canRead && unique.length > 0,
    staleTime: 5 * 60_000,
  })
}

export function useCustomerAuditTrail(id: string, page: number, enabled: boolean) {
  const request = useGraphQL()
  return useQuery({
    queryKey: customerKeys.audit(id, page),
    queryFn: () => getAuditTrail(request, id, page),
    enabled,
    placeholderData: keepPreviousData,
  })
}

/**
 * Runs one customer mutation. The returned customer replaces the cached one, so the page updates
 * without a refetch; lists and the audit trail are refetched.
 */
export function useCustomerMutation<TName extends CustomerMutationName>(name: TName) {
  const request = useGraphQL()
  const queryClient = useQueryClient()
  const withSensitive = usePermission(PERMISSIONS.customerReadSensitive)

  return useMutation({
    mutationFn: (input: CustomerMutations[TName]) =>
      mutateCustomer(request, name, input, withSensitive),
    onSuccess: (customer: Customer) => {
      queryClient.setQueryData(customerKeys.detail(customer.id), customer)
      void queryClient.invalidateQueries({ queryKey: ['customers', 'search'] })
      void queryClient.invalidateQueries({ queryKey: ['customers', 'audit', customer.id] })
    },
    onError: (error, input) => {
      // Someone else saved first: show their version so the user can redo the change on top of it.
      if (isConcurrencyConflict(error) && 'customerId' in input) {
        void queryClient.invalidateQueries({ queryKey: customerKeys.detail(input.customerId) })
      }
    },
  })
}
