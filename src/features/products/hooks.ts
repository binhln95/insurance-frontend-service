import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { useGraphQL } from '@/features/auth/use-graphql'
import { isConcurrencyConflict } from '@/lib/api-errors'
import {
  checkEligibility,
  createProduct,
  getAvailableProducts,
  getProduct,
  getProductAuditTrail,
  getProductVersion,
  mutateVersion,
  searchProducts,
  updateProductDetails,
  type VersionMutationName,
  type VersionMutations,
} from './api'
import type {
  CheckEligibilityInput,
  CreateProductInput,
  Product,
  ProductSearch,
  ProductVersion,
  SellableSearch,
  UpdateProductDetailsInput,
} from './types'

export const productKeys = {
  all: ['products'] as const,
  search: (search: ProductSearch) => ['products', 'search', search] as const,
  available: (search: SellableSearch) => ['products', 'available', search] as const,
  detail: (id: string) => ['products', 'detail', id] as const,
  version: (id: string) => ['products', 'version', id] as const,
  audit: (productId: string, versionId: string | null, page: number) =>
    ['products', 'audit', productId, versionId, page] as const,
}

export function useProductSearch(search: ProductSearch) {
  const request = useGraphQL()
  return useQuery({
    queryKey: productKeys.search(search),
    queryFn: () => searchProducts(request, search),
    placeholderData: keepPreviousData,
  })
}

export function useAvailableProducts(search: SellableSearch, enabled = true) {
  const request = useGraphQL()
  return useQuery({
    queryKey: productKeys.available(search),
    queryFn: () => getAvailableProducts(request, search),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useProduct(id: string) {
  const request = useGraphQL()
  return useQuery({ queryKey: productKeys.detail(id), queryFn: () => getProduct(request, id) })
}

export function useProductVersion(id: string) {
  const request = useGraphQL()
  const withPricing = usePermission(PERMISSIONS.productPricingRead)
  return useQuery({
    queryKey: productKeys.version(id),
    queryFn: () => getProductVersion(request, id, withPricing),
  })
}

export function useProductAuditTrail(productId: string, versionId: string | null, page: number) {
  const request = useGraphQL()
  return useQuery({
    queryKey: productKeys.audit(productId, versionId, page),
    queryFn: () => getProductAuditTrail(request, productId, versionId, page),
    placeholderData: keepPreviousData,
  })
}

/** Eligibility is a question, not a change, but it is asked on demand: a mutation fits best. */
export function useCheckEligibility() {
  const request = useGraphQL()
  return useMutation({ mutationFn: (input: CheckEligibilityInput) => checkEligibility(request, input) })
}

export function useCreateProduct() {
  const request = useGraphQL()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateProductInput) => createProduct(request, input),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['products', 'search'] }),
  })
}

export function useUpdateProductDetails() {
  const request = useGraphQL()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: UpdateProductDetailsInput) => updateProductDetails(request, input),
    onSuccess: (product: Product) => {
      queryClient.setQueryData(productKeys.detail(product.id), product)
      // Version pages show the product's name too.
      void queryClient.invalidateQueries({ queryKey: ['products'], predicate: (q) => q.queryKey[1] !== 'detail' })
    },
  })
}

/**
 * Runs one version mutation. The returned version replaces the cached one, so the page updates
 * without a refetch; the product (its version list), lists and audit trails are refetched.
 */
export function useVersionMutation<TName extends VersionMutationName>(name: TName) {
  const request = useGraphQL()
  const queryClient = useQueryClient()
  const withPricing = usePermission(PERMISSIONS.productPricingRead)

  return useMutation({
    mutationFn: (input: VersionMutations[TName]) => mutateVersion(request, name, input, withPricing),
    onSuccess: (version: ProductVersion) => {
      queryClient.setQueryData(productKeys.version(version.id), version)
      void queryClient.invalidateQueries({ queryKey: productKeys.detail(version.productId) })
      void queryClient.invalidateQueries({ queryKey: ['products', 'search'] })
      void queryClient.invalidateQueries({ queryKey: ['products', 'available'] })
      void queryClient.invalidateQueries({ queryKey: ['products', 'audit', version.productId] })
      // Publishing ends the sales window of the version it replaces: refetch the other versions.
      if (name === 'publishProductVersion') {
        void queryClient.invalidateQueries({
          queryKey: ['products', 'version'],
          predicate: (q) => q.queryKey[2] !== version.id,
        })
      }
    },
    onError: (error, input) => {
      // Someone else saved first: show their version so the user can redo the change on top of it.
      if (isConcurrencyConflict(error) && 'versionId' in input) {
        void queryClient.invalidateQueries({ queryKey: productKeys.version(input.versionId) })
      }
    },
  })
}

/** Product names by id, for screens that only hold product ids (the first 100 products, as product search returns them). */
export function useProductNames() {
  const request = useGraphQL()
  const canRead = usePermission(PERMISSIONS.productRead)
  return useQuery({
    queryKey: ['products', 'names'],
    queryFn: async () => {
      const page = await searchProducts(request, { page: 1, pageSize: 100 })
      return Object.fromEntries(page.items.map((p) => [p.id, { name: p.name, code: p.code }])) as Record<
        string,
        { name: string; code: string }
      >
    },
    enabled: canRead,
    staleTime: 5 * 60_000,
  })
}
