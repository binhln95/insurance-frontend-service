import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useGraphQL } from '@/features/auth/use-graphql'
import { isConcurrencyConflict } from '@/lib/api-errors'
import {
  getApplication,
  mutateApplication,
  searchApplications,
  type ApplicationMutationName,
  type ApplicationMutations,
} from './api'
import type { Application, ApplicationFilter } from './types'

export const applicationKeys = {
  search: (filter: ApplicationFilter) => ['applications', 'search', filter] as const,
  detail: (id: string) => ['applications', 'detail', id] as const,
}

export function useApplicationSearch(filter: ApplicationFilter) {
  const request = useGraphQL()
  return useQuery({
    queryKey: applicationKeys.search(filter),
    queryFn: () => searchApplications(request, filter),
    placeholderData: keepPreviousData,
  })
}

export function useApplication(id: string) {
  const request = useGraphQL()
  return useQuery({ queryKey: applicationKeys.detail(id), queryFn: () => getApplication(request, id) })
}

/** Runs one application mutation; the returned application replaces the cached one. */
export function useApplicationMutation<TName extends ApplicationMutationName>(name: TName) {
  const request = useGraphQL()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ApplicationMutations[TName]) => mutateApplication(request, name, input),
    onSuccess: (application: Application) => {
      queryClient.setQueryData(applicationKeys.detail(application.id), application)
      void queryClient.invalidateQueries({ queryKey: ['applications', 'search'] })
    },
    onError: (error, input) => {
      if (isConcurrencyConflict(error)) {
        void queryClient.invalidateQueries({ queryKey: applicationKeys.detail(input.applicationId) })
      }
    },
  })
}
