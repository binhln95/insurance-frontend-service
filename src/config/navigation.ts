import {
  Bell,
  Building2,
  Calculator,
  ClipboardCheck,
  FileSignature,
  FileText,
  LayoutDashboard,
  ListChecks,
  Package,
  Percent,
  ReceiptText,
  ScrollText,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Undo2,
  UserCog,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react'

export type NavItem = {
  title: string
  path: string
  icon: LucideIcon
  /** Permission code (from the identity service's RBAC catalog) needed to see the item. */
  permission?: string
  description: string
}

export type NavGroup = {
  label: string
  items: NavItem[]
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      {
        title: 'Dashboard',
        path: '/dashboard',
        icon: LayoutDashboard,
        description: 'Your account at a glance.',
      },
    ],
  },
  {
    label: 'Operations',
    items: [
      {
        title: 'Products',
        path: '/products',
        icon: Package,
        permission: 'product:read',
        description: 'Insurance products, their versions, plans and pricing.',
      },
      {
        title: 'Customers',
        path: '/customers',
        icon: Users,
        permission: 'customer:read',
        description: 'Policyholders and their contact details.',
      },
      {
        title: 'Quotations',
        path: '/quotations',
        icon: Calculator,
        permission: 'quotation:read',
        description: 'Priced offers for customers, their revisions and acceptance.',
      },
      {
        title: 'Applications',
        path: '/applications',
        icon: FileSignature,
        permission: 'application:read',
        description: 'Applications from accepted quotations, completed and submitted for underwriting.',
      },
      {
        title: 'Underwriting',
        path: '/underwriting',
        icon: ClipboardCheck,
        permission: 'underwriting:review',
        description: 'Underwriting cases: rule assessments, referrals and risk decisions.',
      },
      {
        title: 'Policies',
        path: '/policies',
        icon: ShieldCheck,
        permission: 'policy:read',
        description: 'Issued policies, endorsements and renewals.',
      },
      {
        title: 'Claims',
        path: '/claims',
        icon: ShieldAlert,
        permission: 'claim:read',
        description: 'Claims from first notice to settlement.',
      },
      {
        title: 'Notifications',
        path: '/notifications',
        icon: Bell,
        permission: 'notification:read',
        description: 'E-mails, SMS and push messages sent to customers, their templates and preferences.',
      },
    ],
  },
  {
    label: 'Finance',
    items: [
      {
        title: 'Invoices',
        path: '/invoices',
        icon: ReceiptText,
        permission: 'invoice:read',
        description: 'Premium invoices issued to customers.',
      },
      {
        title: 'Payments',
        path: '/payments',
        icon: Wallet,
        permission: 'payment:read',
        description: 'Payments received and their reconciliation.',
      },
      {
        title: 'Refunds',
        path: '/refunds',
        icon: Undo2,
        permission: 'refund:read',
        description: 'Refund requests and approvals.',
      },
    ],
  },
  {
    label: 'Administration',
    items: [
      {
        title: 'Users',
        path: '/admin/users',
        icon: UserCog,
        permission: 'user:read',
        description: 'People who can sign in to this organization.',
      },
      {
        title: 'Roles',
        path: '/admin/roles',
        icon: FileText,
        permission: 'role:read',
        description: 'Roles and the permissions they grant.',
      },
      {
        title: 'Organizations',
        path: '/admin/organizations',
        icon: Building2,
        permission: 'tenant:read',
        description: 'Insurers, brokers and other tenants on the platform.',
      },
      {
        title: 'Pricing rules',
        path: '/admin/pricing',
        icon: Percent,
        permission: 'pricing:read',
        description: 'Loadings, discounts and tax applied to quotations.',
      },
      {
        title: 'Underwriting rules',
        path: '/admin/underwriting-rules',
        icon: ListChecks,
        permission: 'underwriting_rule:read',
        description: 'The versioned rules that assess applications for underwriting.',
      },
      {
        title: 'Audit log',
        path: '/admin/audit',
        icon: ScrollText,
        permission: 'audit:read',
        description: 'Who did what, and when.',
      },
      {
        title: 'Platform settings',
        path: '/admin/settings',
        icon: Settings,
        permission: 'platform:configure',
        description: 'Platform-wide configuration.',
      },
    ],
  },
]

export const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((group) => group.items)

export function canSee(item: NavItem, permissions: readonly string[]): boolean {
  return !item.permission || permissions.includes(item.permission)
}

/** The groups and items a user with these permissions may see; empty groups are dropped. */
export function visibleNavGroups(permissions: readonly string[]): NavGroup[] {
  return NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => canSee(item, permissions)),
  })).filter((group) => group.items.length > 0)
}

export function findNavItem(pathname: string): { group: NavGroup; item: NavItem } | null {
  for (const group of NAV_GROUPS) {
    const item = group.items.find(
      (i) => pathname === i.path || pathname.startsWith(`${i.path}/`),
    )
    if (item) return { group, item }
  }
  return null
}
