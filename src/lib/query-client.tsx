import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useEffect, useState, type ReactNode } from 'react'
import { useAuth } from '@/features/auth/auth-context'
import { GraphQLRequestError } from './graphql'

/** Errors that a retry will not fix. */
const NO_RETRY_CODES = new Set([
  'AUTH_NOT_AUTHENTICATED',
  'AUTH_NOT_AUTHORIZED',
  'VALIDATION_ERROR',
  'NOT_FOUND',
  'DOMAIN_ERROR',
])

/** Server-state cache (TanStack Query), emptied whenever the signed-in user changes. */
export function AppQueryProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
            retry: (failureCount, error) =>
              !(error instanceof GraphQLRequestError && NO_RETRY_CODES.has(error.code)) &&
              failureCount < 2,
          },
        },
      }),
  )

  // Never show one user's data to the next one on the same browser.
  const userId = user?.id
  useEffect(() => {
    client.clear()
  }, [client, userId])

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}
