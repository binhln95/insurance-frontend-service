import { useAuth } from './auth-context'

/** Permission codes from the identity service's RBAC catalog that the frontend checks. */
export const PERMISSIONS = {
  customerRead: 'customer:read',
  customerReadSensitive: 'customer:read_sensitive',
  customerCreate: 'customer:create',
  customerUpdate: 'customer:update',
  customerDeactivate: 'customer:deactivate',
  productRead: 'product:read',
  productCreate: 'product:create',
  productUpdate: 'product:update',
  productSubmit: 'product:submit',
  productApprove: 'product:approve',
  productPublish: 'product:publish',
  productSuspend: 'product:suspend',
  productRetire: 'product:retire',
  productPricingRead: 'product:pricing_read',
  productPricingManage: 'product:pricing_manage',
  quotationRead: 'quotation:read',
  quotationCreate: 'quotation:create',
  quotationUpdate: 'quotation:update',
  applicationRead: 'application:read',
  applicationUpdate: 'application:update',
  applicationSubmit: 'application:submit',
  applicationWithdraw: 'application:withdraw',
  pricingRead: 'pricing:read',
  pricingManage: 'pricing:manage',
  auditRead: 'audit:read',
} as const

/**
 * Whether the signed-in user holds `permission`. Only hides or shows UI: every service enforces its
 * permissions on the server.
 */
export function usePermission(permission: string): boolean {
  const { user } = useAuth()
  return user?.permissions.includes(permission) ?? false
}
