import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { useGraphQL } from '@/features/auth/use-graphql'
import {
  activateRuleSet,
  createRuleSet,
  getCase,
  getCaseSnapshots,
  getRuleSet,
  getRuleSetInForce,
  listRuleSets,
  mutateCase,
  retireRuleSet,
  searchCases,
  type CaseMutationName,
  type CaseMutations,
  type RuleSetSearch,
} from './api'
import type { CreateRuleSetInput, Pagination, UnderwritingCaseFilter, UnderwritingRuleSet } from './types'

export const underwritingKeys = {
  cases: ['underwriting', 'cases'] as const,
  search: (filter: UnderwritingCaseFilter, pagination: Pagination) =>
    ['underwriting', 'cases', 'search', filter, pagination] as const,
  detail: (id: string) => ['underwriting', 'cases', 'detail', id] as const,
  snapshots: (id: string) => ['underwriting', 'cases', 'snapshots', id] as const,
  ruleSets: ['underwriting', 'rule-sets'] as const,
  ruleSetList: (search: RuleSetSearch) => ['underwriting', 'rule-sets', 'list', search] as const,
  ruleSet: (id: string) => ['underwriting', 'rule-sets', 'detail', id] as const,
  inForce: (productId: string) => ['underwriting', 'rule-sets', 'in-force', productId] as const,
}

export function useCaseSearch(filter: UnderwritingCaseFilter, pagination: Pagination) {
  const request = useGraphQL()
  return useQuery({
    queryKey: underwritingKeys.search(filter, pagination),
    queryFn: () => searchCases(request, filter, pagination),
    placeholderData: keepPreviousData,
  })
}

export function useUnderwritingCase(id: string) {
  const request = useGraphQL()
  const withNotes = usePermission(PERMISSIONS.underwritingReview)
  return useQuery({ queryKey: underwritingKeys.detail(id), queryFn: () => getCase(request, id, withNotes) })
}

/** Loaded only when asked for (`enabled`): every read of the risk snapshot is audited. */
export function useCaseSnapshots(id: string, enabled: boolean) {
  const request = useGraphQL()
  return useQuery({
    queryKey: underwritingKeys.snapshots(id),
    queryFn: () => getCaseSnapshots(request, id),
    enabled,
    staleTime: Infinity,
  })
}

/** Runs one case mutation, then refetches the case, its snapshots and the queues (also after a failure: the case may have moved on). */
export function useCaseMutation<TName extends CaseMutationName>(name: TName) {
  const request = useGraphQL()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CaseMutations[TName]) => mutateCase(request, name, input),
    onSettled: (_data, _error, input) => {
      void queryClient.invalidateQueries({ queryKey: underwritingKeys.cases })
      void queryClient.invalidateQueries({ queryKey: underwritingKeys.snapshots(input.underwritingCaseId) })
    },
  })
}

export function useRuleSets(search: RuleSetSearch, enabled = true) {
  const request = useGraphQL()
  return useQuery({ queryKey: underwritingKeys.ruleSetList(search), queryFn: () => listRuleSets(request, search), enabled })
}

export function useRuleSet(id: string, enabled = true) {
  const request = useGraphQL()
  return useQuery({ queryKey: underwritingKeys.ruleSet(id), queryFn: () => getRuleSet(request, id), enabled })
}

export function useRuleSetInForce(productId: string | null) {
  const request = useGraphQL()
  return useQuery({
    queryKey: underwritingKeys.inForce(productId ?? ''),
    queryFn: () => getRuleSetInForce(request, productId!),
    enabled: !!productId,
  })
}

function useRuleSetChange<TArgs>(run: (args: TArgs) => Promise<UnderwritingRuleSet>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: run,
    onSuccess: (ruleSet) => {
      if (ruleSet.id) queryClient.setQueryData(underwritingKeys.ruleSet(ruleSet.id), ruleSet)
      void queryClient.invalidateQueries({ queryKey: underwritingKeys.ruleSets })
    },
  })
}

export function useCreateRuleSet() {
  const request = useGraphQL()
  return useRuleSetChange((input: CreateRuleSetInput) => createRuleSet(request, input))
}

export function useActivateRuleSet() {
  const request = useGraphQL()
  return useRuleSetChange(({ id, effectiveFrom }: { id: string; effectiveFrom: string | null }) =>
    activateRuleSet(request, id, effectiveFrom),
  )
}

export function useRetireRuleSet() {
  const request = useGraphQL()
  return useRuleSetChange((id: string) => retireRuleSet(request, id))
}
