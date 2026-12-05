const GRAPHQL_URL =
  import.meta.env.VITE_GRAPHQL_URL ?? 'http://localhost:4000/graphql'

type GraphQLErrorEntry = {
  message: string
  extensions?: { code?: string; [key: string]: unknown }
}

/** An error returned by the API, with the code from `errors[0].extensions.code`. */
export class GraphQLRequestError extends Error {
  readonly code: string
  readonly extensions: Record<string, unknown>

  constructor(entry: GraphQLErrorEntry) {
    super(entry.message)
    this.name = 'GraphQLRequestError'
    this.code = entry.extensions?.code ?? 'UNKNOWN_ERROR'
    this.extensions = entry.extensions ?? {}
  }
}

export async function graphqlRequest<TData>(
  query: string,
  variables?: Record<string, unknown>,
  accessToken?: string,
): Promise<TData> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`

  const response = await fetch(GRAPHQL_URL, {
    method: 'POST',
    headers,
    body: JSON.stringify({ query, variables }),
  })

  let body: { data?: TData; errors?: GraphQLErrorEntry[] }
  try {
    body = await response.json()
  } catch {
    throw new GraphQLRequestError({
      message: `Unexpected response from server (HTTP ${response.status}).`,
      extensions: { code: 'NETWORK_ERROR' },
    })
  }

  if (body.errors?.length) throw new GraphQLRequestError(body.errors[0])
  if (!body.data) {
    throw new GraphQLRequestError({
      message: 'The server returned no data.',
      extensions: { code: 'NETWORK_ERROR' },
    })
  }
  return body.data
}
