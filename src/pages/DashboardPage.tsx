import { Building2, Clock, KeyRound, UserRound } from 'lucide-react'
import type { ReactNode } from 'react'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { useAuth } from '@/features/auth/auth-context'

function formatDateTime(value: string | null): string {
  if (!value) return 'First sign-in'
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`
}

function StatCard({
  title,
  icon,
  value,
  detail,
}: {
  title: string
  icon: ReactNode
  value: ReactNode
  detail: ReactNode
}) {
  return (
    <Card>
      <CardHeader>
        <CardDescription className="flex items-center justify-between">
          {title}
          <span className="flex size-8 items-center justify-center rounded-md bg-primary/10 text-primary dark:bg-primary/30 dark:text-primary-foreground [&_svg]:size-4">
            {icon}
          </span>
        </CardDescription>
        <CardTitle
          className="truncate text-xl"
          title={typeof value === 'string' ? value : undefined}
        >
          {value}
        </CardTitle>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">{detail}</CardContent>
    </Card>
  )
}

export function DashboardPage() {
  const { user } = useAuth()
  if (!user) return null

  // Group permissions such as "policy:read" by resource.
  const permissionsByResource = user.permissions.reduce<Record<string, string[]>>(
    (groups, code) => {
      const [resource, action = code] = code.split(':')
      ;(groups[resource] ??= []).push(action)
      return groups
    },
    {},
  )

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Welcome back{user.displayName ? `, ${user.displayName}` : ''}
        </h1>
        <p className="text-muted-foreground">
          Here is an overview of your account in {user.tenantName}.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Account"
          icon={<UserRound />}
          value={user.email}
          detail={
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="secondary" className="capitalize">
                {user.status}
              </Badge>
              <Badge variant={user.emailVerified ? 'outline' : 'destructive'}>
                {user.emailVerified ? 'Email verified' : 'Email not verified'}
              </Badge>
            </div>
          }
        />
        <StatCard
          title="Organization"
          icon={<Building2 />}
          value={user.tenantName}
          detail={<>Code: {user.tenantCode}</>}
        />
        <StatCard
          title="Access"
          icon={<KeyRound />}
          value={plural(user.roles.length, 'role')}
          detail={plural(user.permissions.length, 'permission')}
        />
        <StatCard
          title="Last sign-in"
          icon={<Clock />}
          value={formatDateTime(user.lastLoginAt)}
          detail={<span className="capitalize">{user.userType} account</span>}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Roles</CardTitle>
            <CardDescription>What you are assigned to do.</CardDescription>
          </CardHeader>
          <CardContent>
            {user.roles.length ? (
              <div className="flex flex-wrap gap-2">
                {user.roles.map((role) => (
                  <Badge key={role}>{role}</Badge>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No roles assigned.</p>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Permissions</CardTitle>
            <CardDescription>Actions you can take, by resource.</CardDescription>
          </CardHeader>
          <CardContent>
            {user.permissions.length ? (
              <dl className="divide-y">
                {Object.entries(permissionsByResource)
                  .sort(([a], [b]) => a.localeCompare(b))
                  .map(([resource, actions]) => (
                    <div
                      key={resource}
                      className="flex flex-col gap-2 py-2.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                    >
                      <dt className="w-40 shrink-0 text-sm font-medium capitalize">
                        {resource.replaceAll('_', ' ')}
                      </dt>
                      <dd className="flex flex-wrap gap-1.5">
                        {actions.map((action) => (
                          <Badge key={action} variant="outline">
                            {action}
                          </Badge>
                        ))}
                      </dd>
                    </div>
                  ))}
              </dl>
            ) : (
              <p className="text-sm text-muted-foreground">No permissions granted.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
