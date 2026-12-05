import type { ReactNode } from 'react'
import { createBrowserRouter, Navigate } from 'react-router'
import { AppLayout } from '@/components/layout/AppLayout'
import { NAV_ITEMS } from '@/config/navigation'
import {
  RedirectIfAuthenticated,
  RequireAuth,
  RequirePermission,
} from '@/features/auth/route-guards'
import { DashboardPage } from '@/pages/DashboardPage'
import { LoginPage } from '@/pages/LoginPage'
import { SectionPage } from '@/pages/SectionPage'

/** Screens built so far; every other menu item shows a placeholder. */
const PAGES: Record<string, ReactNode> = {
  '/dashboard': <DashboardPage />,
}

export const router = createBrowserRouter([
  {
    element: <RedirectIfAuthenticated />,
    children: [{ path: '/login', element: <LoginPage /> }],
  },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: NAV_ITEMS.map((item) => ({
          element: <RequirePermission permission={item.permission} />,
          children: [
            { path: item.path, element: PAGES[item.path] ?? <SectionPage item={item} /> },
          ],
        })),
      },
    ],
  },
  { path: '/', element: <Navigate to="/dashboard" replace /> },
  { path: '*', element: <Navigate to="/" replace /> },
])
