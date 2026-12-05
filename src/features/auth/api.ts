import { graphqlRequest } from '@/lib/graphql'

export type AuthPayload = {
  userId: string
  accessToken: string
  accessTokenExpiresAt: string
  refreshToken: string
  refreshTokenExpiresAt: string
  tokenType: string
}

export type CurrentUser = {
  id: string
  email: string
  displayName: string | null
  userType: string
  status: string
  emailVerified: boolean
  lastLoginAt: string | null
  tenantId: string
  tenantCode: string
  tenantName: string
  roles: string[]
  permissions: string[]
}

export type LoginInput = {
  tenantCode: string
  email: string
  password: string
}

const AUTH_PAYLOAD_FIELDS = `
  userId
  accessToken
  accessTokenExpiresAt
  refreshToken
  refreshTokenExpiresAt
  tokenType
`

const LOGIN_MUTATION = `
  mutation Login($input: LoginInput!) {
    login(input: $input) { ${AUTH_PAYLOAD_FIELDS} }
  }
`

const REFRESH_TOKEN_MUTATION = `
  mutation RefreshToken($input: RefreshTokenInput!) {
    refreshToken(input: $input) { ${AUTH_PAYLOAD_FIELDS} }
  }
`

const LOGOUT_MUTATION = `
  mutation Logout($input: LogoutInput!) {
    logout(input: $input)
  }
`

const ME_QUERY = `
  query Me {
    me {
      id
      email
      displayName
      userType
      status
      emailVerified
      lastLoginAt
      tenantId
      tenantCode
      tenantName
      roles
      permissions
    }
  }
`

export async function login(input: LoginInput): Promise<AuthPayload> {
  const data = await graphqlRequest<{ login: AuthPayload }>(LOGIN_MUTATION, {
    input,
  })
  return data.login
}

export async function refreshToken(token: string): Promise<AuthPayload> {
  const data = await graphqlRequest<{ refreshToken: AuthPayload }>(
    REFRESH_TOKEN_MUTATION,
    { input: { refreshToken: token } },
  )
  return data.refreshToken
}

export async function logout(token: string): Promise<void> {
  await graphqlRequest<{ logout: boolean }>(LOGOUT_MUTATION, {
    input: { refreshToken: token },
  })
}

export async function fetchMe(accessToken: string): Promise<CurrentUser> {
  const data = await graphqlRequest<{ me: CurrentUser }>(
    ME_QUERY,
    undefined,
    accessToken,
  )
  return data.me
}
