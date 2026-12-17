import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { useGraphQL } from '@/features/auth/use-graphql'
import {
  decide,
  getEndorsements,
  getPolicy,
  getPolicyParties,
  getRenewals,
  issuePolicy,
  mutatePolicy,
  searchPolicies,
  type DecisionMutationName,
  type DecisionMutations,
  type PolicyMutationName,
  type PolicyMutations,
} from './api'
import type { IssuePolicyInput, Pagination, PolicyFilter } from './types'

export const policyKeys = {
  all: ['policies'] as const,
  search: (filter: PolicyFilter, pagination: Pagination) => ['policies', 'search', filter, pagination] as const,
  detail: (id: string) => ['policies', 'detail', id] as const,
  parties: (id: string) => ['policies', 'parties', id] as const,
  endorsements: (id: string) => ['policies', 'endorsements', id] as const,
  renewals: (id: string) => ['policies', 'renewals', id] as const,
}

export function usePolicySearch(filter: PolicyFilter, pagination: Pagination, enabled = true) {
  const request = useGraphQL()
  return useQuery({
    queryKey: policyKeys.search(filter, pagination),
    queryFn: () => searchPolicies(request, filter, pagination),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function usePolicy(id: string) {
  const request = useGraphQL()
  return useQuery({ queryKey: policyKeys.detail(id), queryFn: () => getPolicy(request, id) })
}

/** Loaded only when asked for (`enabled`): every read of the personal-data snapshots is audited. */
export function usePolicyParties(id: string, enabled: boolean) {
  const request = useGraphQL()
  return useQuery({
    queryKey: policyKeys.parties(id),
    queryFn: () => getPolicyParties(request, id),
    enabled,
    staleTime: Infinity,
  })
}

export function useEndorsements(policyId: string) {
  const request = useGraphQL()
  return useQuery({ queryKey: policyKeys.endorsements(policyId), queryFn: () => getEndorsements(request, policyId) })
}

export function useRenewals(policyId: string) {
  const request = useGraphQL()
  return useQuery({ queryKey: policyKeys.renewals(policyId), queryFn: () => getRenewals(request, policyId) })
}

/**
 * Refetches everything about policies after a change (also after a failure: the policy may have moved on).
 * Parties are refetched only where they are on screen; elsewhere they load again when next shown.
 */
function useRefreshPolicies() {
  const queryClient = useQueryClient()
  return () => void queryClient.invalidateQueries({ queryKey: policyKeys.all })
}

export function usePolicyMutation<TName extends PolicyMutationName>(name: TName) {
  const request = useGraphQL()
  const refresh = useRefreshPolicies()
  return useMutation({
    mutationFn: (input: PolicyMutations[TName]) => mutatePolicy(request, name, input),
    onSettled: refresh,
  })
}

export function useDecision<TName extends DecisionMutationName>(name: TName) {
  const request = useGraphQL()
  const refresh = useRefreshPolicies()
  return useMutation({
    mutationFn: (input: DecisionMutations[TName]) => decide(request, name, input),
    onSettled: refresh,
  })
}

export function useIssuePolicy() {
  const request = useGraphQL()
  const refresh = useRefreshPolicies()
  return useMutation({ mutationFn: (input: IssuePolicyInput) => issuePolicy(request, input), onSettled: refresh })
}

/** The policy issued from an application, if any (one policy per application). */
export function useApplicationPolicy(applicationId: string, enabled: boolean) {
  const canRead = usePermission(PERMISSIONS.policyRead)
  return usePolicySearch({ applicationId }, { page: 1, pageSize: 1 }, enabled && canRead)
}
