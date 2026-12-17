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
  underwritingRead: 'underwriting:read',
  underwritingCreate: 'underwriting:create',
  underwritingAssess: 'underwriting:assess',
  underwritingReview: 'underwriting:review',
  underwritingApprove: 'underwriting:approve',
  underwritingReject: 'underwriting:reject',
  underwritingRequestInformation: 'underwriting:request_information',
  underwritingAssign: 'underwriting:assign',
  underwritingCancel: 'underwriting:cancel',
  underwritingRuleRead: 'underwriting_rule:read',
  underwritingRuleManage: 'underwriting_rule:manage',
  policyRead: 'policy:read',
  policyIssue: 'policy:issue',
  policyUpdate: 'policy:update',
  policyCancel: 'policy:cancel',
  policyEndorse: 'policy:endorse',
  policyApprove: 'policy:approve',
  policyRenew: 'policy:renew',
  paymentRead: 'payment:read',
  paymentRecord: 'payment:record',
  refundRead: 'refund:read',
  refundCreate: 'refund:create',
  claimRead: 'claim:read',
  claimCreate: 'claim:create',
  claimUpdate: 'claim:update',
  claimSubmit: 'claim:submit',
  claimReview: 'claim:review',
  claimRequestInformation: 'claim:request_information',
  claimApprove: 'claim:approve',
  claimReject: 'claim:reject',
  notificationRead: 'notification:read',
  notificationSend: 'notification:send',
  notificationManage: 'notification:manage',
  notificationPreference: 'notification:preference',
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
