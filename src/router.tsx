import { createBrowserRouter, Navigate, type RouteObject } from 'react-router'
import { AppLayout } from '@/components/layout/AppLayout'
import { NAV_ITEMS } from '@/config/navigation'
import { PERMISSIONS } from '@/features/auth/permissions'
import {
  RedirectIfAuthenticated,
  RequireAuth,
  RequirePermission,
} from '@/features/auth/route-guards'
import { CustomerDetailPage } from '@/pages/customers/CustomerDetailPage'
import { CustomersPage } from '@/pages/customers/CustomersPage'
import { NewCustomerPage } from '@/pages/customers/NewCustomerPage'
import { ApplicationDetailPage } from '@/pages/applications/ApplicationDetailPage'
import { ApplicationsPage } from '@/pages/applications/ApplicationsPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { LoginPage } from '@/pages/LoginPage'
import { NewProductPage } from '@/pages/products/NewProductPage'
import { ProductDetailPage } from '@/pages/products/ProductDetailPage'
import { ProductsPage } from '@/pages/products/ProductsPage'
import { ProductVersionPage } from '@/pages/products/ProductVersionPage'
import { PricingRulesPage } from '@/pages/pricing/PricingRulesPage'
import { NewQuotationPage } from '@/pages/quotations/NewQuotationPage'
import { QuotationDetailPage } from '@/pages/quotations/QuotationDetailPage'
import { QuotationsPage } from '@/pages/quotations/QuotationsPage'
import { ReviseQuotationPage } from '@/pages/quotations/ReviseQuotationPage'
import { SectionPage } from '@/pages/SectionPage'

/**
 * Screens built so far, as child routes of their menu item's path (which already requires the
 * item's permission). Every other menu item shows a placeholder.
 */
const PAGES: Record<string, RouteObject[]> = {
  '/dashboard': [{ index: true, element: <DashboardPage /> }],
  '/customers': [
    { index: true, element: <CustomersPage /> },
    {
      path: 'new',
      element: <RequirePermission permission={PERMISSIONS.customerCreate} />,
      children: [{ index: true, element: <NewCustomerPage /> }],
    },
    { path: ':customerId', element: <CustomerDetailPage /> },
  ],
  '/products': [
    { index: true, element: <ProductsPage /> },
    {
      path: 'new',
      element: <RequirePermission permission={PERMISSIONS.productCreate} />,
      children: [{ index: true, element: <NewProductPage /> }],
    },
    { path: ':productId', element: <ProductDetailPage /> },
    { path: ':productId/versions/:versionId', element: <ProductVersionPage /> },
  ],
  '/quotations': [
    { index: true, element: <QuotationsPage /> },
    {
      path: 'new',
      element: <RequirePermission permission={PERMISSIONS.quotationCreate} />,
      children: [{ index: true, element: <NewQuotationPage /> }],
    },
    { path: ':quotationId', element: <QuotationDetailPage /> },
    {
      path: ':quotationId/revise',
      element: <RequirePermission permission={PERMISSIONS.quotationUpdate} />,
      children: [{ index: true, element: <ReviseQuotationPage /> }],
    },
  ],
  '/applications': [
    { index: true, element: <ApplicationsPage /> },
    { path: ':applicationId', element: <ApplicationDetailPage /> },
  ],
  '/admin/pricing': [{ index: true, element: <PricingRulesPage /> }],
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
          path: item.path,
          element: <RequirePermission permission={item.permission} />,
          children: PAGES[item.path] ?? [{ index: true, element: <SectionPage item={item} /> }],
        })),
      },
    ],
  },
  { path: '/', element: <Navigate to="/dashboard" replace /> },
  { path: '*', element: <Navigate to="/" replace /> },
])
