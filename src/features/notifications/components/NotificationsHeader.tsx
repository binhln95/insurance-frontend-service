import type { ReactNode } from 'react'
import { NavLink } from 'react-router'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { cn } from '@/lib/utils'

/** Title of a notifications screen, with links between the three of them. */
export function NotificationsHeader({ title, description, actions }: { title: string; description: string; actions?: ReactNode }) {
  const canManage = usePermission(PERMISSIONS.notificationManage)
  const canSend = usePermission(PERMISSIONS.notificationSend)
  const links = [
    { to: '/notifications', label: 'Notifications', end: true, show: true },
    { to: '/notifications/templates', label: 'Templates', end: false, show: true },
    { to: '/notifications/recipients', label: 'Recipients', end: false, show: canManage || canSend },
  ]

  return (
    <div className="flex flex-col gap-4">
      <nav className="flex gap-1 border-b" aria-label="Notifications">
        {links
          .filter((link) => link.show)
          .map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                cn(
                  '-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors',
                  isActive ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground',
                )
              }
            >
              {link.label}
            </NavLink>
          ))}
      </nav>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="text-muted-foreground">{description}</p>
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  )
}

/** A rendered message: e-mail HTML in a sandboxed frame (no scripts, no same-origin access), other channels as text. */
export function ContentPreview({ content, html }: { content: string; html: boolean }) {
  if (!html) return <pre className="whitespace-pre-wrap rounded-md bg-muted p-4 font-sans text-sm">{content}</pre>
  return <iframe title="Message preview" sandbox="" srcDoc={content} className="h-[28rem] w-full rounded-md border bg-white" />
}
