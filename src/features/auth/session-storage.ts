import type { AuthPayload } from './api'

const STORAGE_KEY = 'insurance.auth.session'

export type Session = Pick<
  AuthPayload,
  'accessToken' | 'accessTokenExpiresAt' | 'refreshToken' | 'refreshTokenExpiresAt'
>

export function toSession(payload: AuthPayload): Session {
  return {
    accessToken: payload.accessToken,
    accessTokenExpiresAt: payload.accessTokenExpiresAt,
    refreshToken: payload.refreshToken,
    refreshTokenExpiresAt: payload.refreshTokenExpiresAt,
  }
}

export function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const session = JSON.parse(raw) as Session
    if (isExpired(session.refreshTokenExpiresAt)) {
      clearSession()
      return null
    }
    return session
  } catch {
    clearSession()
    return null
  }
}

export function saveSession(session: Session): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
}

export function clearSession(): void {
  localStorage.removeItem(STORAGE_KEY)
}

/** True when `expiresAt` is in the past or within `skewMs` from now. */
export function isExpired(expiresAt: string, skewMs = 0): boolean {
  return new Date(expiresAt).getTime() - skewMs <= Date.now()
}
