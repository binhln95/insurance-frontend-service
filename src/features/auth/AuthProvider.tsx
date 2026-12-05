import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import * as authApi from './api'
import type { CurrentUser, LoginInput } from './api'
import { AuthContext, type AuthContextValue, type AuthStatus } from './auth-context'
import {
  clearSession,
  isExpired,
  loadSession,
  saveSession,
  toSession,
  type Session,
} from './session-storage'

/** Refresh the access token when it has less than this left. */
const REFRESH_SKEW_MS = 30_000

/**
 * Refresh tokens rotate: presenting one twice revokes the whole session.
 * Share one in-flight refresh across every caller (and StrictMode re-runs).
 */
let refreshInFlight: Promise<Session> | null = null

function refreshSession(session: Session): Promise<Session> {
  refreshInFlight ??= authApi
    .refreshToken(session.refreshToken)
    .then((payload) => {
      const next = toSession(payload)
      saveSession(next)
      return next
    })
    .finally(() => {
      refreshInFlight = null
    })
  return refreshInFlight
}

async function getValidAccessToken(): Promise<string> {
  const session = loadSession()
  if (!session) throw new Error('Not signed in.')
  if (!isExpired(session.accessTokenExpiresAt, REFRESH_SKEW_MS)) {
    return session.accessToken
  }
  const refreshed = await refreshSession(session)
  return refreshed.accessToken
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(() =>
    loadSession() ? 'loading' : 'unauthenticated',
  )
  const [user, setUser] = useState<CurrentUser | null>(null)

  const signOutLocally = useCallback(() => {
    clearSession()
    setUser(null)
    setStatus('unauthenticated')
  }, [])

  const getAccessToken = useCallback(async () => {
    try {
      return await getValidAccessToken()
    } catch (error) {
      signOutLocally()
      throw error
    }
  }, [signOutLocally])

  // Restore a saved session on page load.
  useEffect(() => {
    if (!loadSession()) return
    let cancelled = false
    getValidAccessToken()
      .then(authApi.fetchMe)
      .then(
        (me) => {
          if (cancelled) return
          setUser(me)
          setStatus('authenticated')
        },
        () => {
          if (!cancelled) signOutLocally()
        },
      )
    return () => {
      cancelled = true
    }
  }, [signOutLocally])

  const login = useCallback(async (input: LoginInput) => {
    const payload = await authApi.login(input)
    saveSession(toSession(payload))
    try {
      const me = await authApi.fetchMe(payload.accessToken)
      setUser(me)
      setStatus('authenticated')
    } catch (error) {
      clearSession()
      throw error
    }
  }, [])

  const logout = useCallback(async () => {
    const session = loadSession()
    signOutLocally()
    if (session) {
      // Ending the server session is best-effort; the local one is already gone.
      await authApi.logout(session.refreshToken).catch(() => undefined)
    }
  }, [signOutLocally])

  const value = useMemo<AuthContextValue>(
    () => ({ status, user, login, logout, getAccessToken }),
    [status, user, login, logout, getAccessToken],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
