import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { useGraphQL } from '@/features/auth/use-graphql'
import { isConcurrencyConflict } from '@/lib/api-errors'
import {
  createPricingRuleSet,
  getPricingRuleSets,
  getQuotableProducts,
  getQuotation,
  mutateQuotation,
  previewPremium,
  searchQuotations,
  type QuotationMutationName,
  type QuotationMutations,
} from './api'
import type { PricingRules, Quotation, QuotationFilter, QuotationTermsInput } from './types'

export const quotationKeys = {
  search: (filter: QuotationFilter) => ['quotations', 'search', filter] as const,
  detail: (id: string) => ['quotations', 'detail', id] as const,
  quotable: (asOf: string | null) => ['quotations', 'quotable-products', asOf] as const,
  pricing: ['quotations', 'pricing'] as const,
}

export function useQuotationSearch(filter: QuotationFilter) {
  const request = useGraphQL()
  return useQuery({
    queryKey: quotationKeys.search(filter),
    queryFn: () => searchQuotations(request, filter),
    placeholderData: keepPreviousData,
  })
}

export function useQuotation(id: string) {
  const request = useGraphQL()
  const withApplication = usePermission(PERMISSIONS.applicationRead)
  return useQuery({
    queryKey: quotationKeys.detail(id),
    queryFn: () => getQuotation(request, id, withApplication),
  })
}

export function useQuotableProducts(asOf: string | null) {
  const request = useGraphQL()
  return useQuery({
    queryKey: quotationKeys.quotable(asOf),
    queryFn: () => getQuotableProducts(request, asOf),
    placeholderData: keepPreviousData,
  })
}

/** A premium simulation: nothing is stored. */
export function usePremiumPreview() {
  const request = useGraphQL()
  return useMutation({ mutationFn: (terms: QuotationTermsInput) => previewPremium(request, terms) })
}

/**
 * Runs one quotation mutation. The returned quotation replaces the cached one; lists are refetched,
 * and applications too, since accepting a quotation creates its application.
 */
export function useQuotationMutation<TName extends QuotationMutationName>(name: TName) {
  const request = useGraphQL()
  const queryClient = useQueryClient()
  const withApplication = usePermission(PERMISSIONS.applicationRead)

  return useMutation({
    mutationFn: (input: QuotationMutations[TName]) => mutateQuotation(request, name, input, withApplication),
    onSuccess: (quotation: Quotation) => {
      queryClient.setQueryData(quotationKeys.detail(quotation.id), quotation)
      void queryClient.invalidateQueries({ queryKey: ['quotations', 'search'] })
      if (name === 'acceptQuotation') void queryClient.invalidateQueries({ queryKey: ['applications'] })
    },
    onError: (error, input) => {
      if (isConcurrencyConflict(error) && 'quotationId' in input) {
        void queryClient.invalidateQueries({ queryKey: quotationKeys.detail(input.quotationId) })
      }
    },
  })
}

export function usePricingRuleSets(enabled = true) {
  const request = useGraphQL()
  return useQuery({ queryKey: quotationKeys.pricing, queryFn: () => getPricingRuleSets(request), enabled })
}

export function useCreatePricingRuleSet() {
  const request = useGraphQL()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { name: string; effectiveFrom: string | null; rules: PricingRules }) =>
      createPricingRuleSet(request, input),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: quotationKeys.pricing }),
  })
}
