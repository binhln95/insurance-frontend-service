import { Navigate, Outlet, useLocation, type Location } from 'react-router'
import { ForbiddenPage } from '@/pages/ForbiddenPage'
import { useAuth } from './auth-context'

function FullPageSpinner() {
  return (
    <div className="flex min-h-svh items-center justify-center">
      <div
        role="status"
        aria-label="Loading"
        className="size-8 animate-spin rounded-full border-4 border-muted border-t-primary"
      />
    </div>
  )
}

/** Renders child routes only for a signed-in user; otherwise sends them to /login. */
export function RequireAuth() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'loading') return <FullPageSpinner />
  if (status === 'unauthenticated') {
    return <Navigate to="/login" replace state={{ from: location }} />
  }
  return <Outlet />
}

/**
 * Renders child routes only for a signed-out user. A signed-in user goes back to
 * the page that sent them to /login, or to the dashboard.
 */
export function RedirectIfAuthenticated() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'loading') return <FullPageSpinner />
  if (status === 'authenticated') {
    const from = (location.state as { from?: Location } | null)?.from
    const to = from ? `${from.pathname}${from.search}${from.hash}` : '/dashboard'
    return <Navigate to={to} replace />
  }
  return <Outlet />
}

/** Renders child routes only when the user holds `permission`; otherwise a 403 page. */
export function RequirePermission({ permission }: { permission?: string }) {
  const { user } = useAuth()
  if (permission && !user?.permissions.includes(permission)) return <ForbiddenPage />
  return <Outlet />
}
