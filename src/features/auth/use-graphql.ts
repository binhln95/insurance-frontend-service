import { useCallback } from 'react'
import { graphqlRequest } from '@/lib/graphql'
import { useAuth } from './auth-context'

export type GraphQLRequest = <TData>(
  query: string,
  variables?: Record<string, unknown>,
) => Promise<TData>

/** A GraphQL request function that sends the signed-in user's access token (refreshed when needed). */
export function useGraphQL(): GraphQLRequest {
  const { getAccessToken } = useAuth()
  return useCallback(
    async <TData,>(query: string, variables?: Record<string, unknown>) =>
      graphqlRequest<TData>(query, variables, await getAccessToken()),
    [getAccessToken],
  )
}
