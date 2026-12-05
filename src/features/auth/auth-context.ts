import { createContext, useContext } from 'react'
import type { CurrentUser, LoginInput } from './api'

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated'

export type AuthContextValue = {
  status: AuthStatus
  user: CurrentUser | null
  login: (input: LoginInput) => Promise<void>
  logout: () => Promise<void>
  /** A valid access token, refreshed first if it is about to expire. */
  getAccessToken: () => Promise<string>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>.')
  return context
}
