import { Bell, Send, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { EnumOptions } from '@/components/form/fields'
import { Pager } from '@/components/Pager'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { useCustomerNames } from '@/features/customers/hooks'
import { NotificationStatusBadge } from '@/features/notifications/components/badges'
import { NotificationsHeader } from '@/features/notifications/components/NotificationsHeader'
import { SendNotificationDialog } from '@/features/notifications/components/SendNotificationDialog'
import { StatisticsPanel } from '@/features/notifications/components/StatisticsPanel'
import { notificationErrorMessage } from '@/features/notifications/errors'
import { useNotificationSearch } from '@/features/notifications/hooks'
import {
  CHANNEL_LABELS,
  dayBoundary,
  NOTIFICATION_STATUS_LABELS,
  NOTIFICATION_TYPES,
  typeLabel,
} from '@/features/notifications/labels'
import type { NotificationChannel, NotificationFilter, NotificationStatus } from '@/features/notifications/types'
import { shortId } from '@/features/policies/labels'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'

/** The filter from the URL. Dates are kept as days in the URL and sent as instants. */
function filterFromParams(params: URLSearchParams): NotificationFilter {
  const filter: NotificationFilter = {}
  const status = params.get('status')
  if (status && status in NOTIFICATION_STATUS_LABELS) filter.status = status as NotificationStatus
  const channel = params.get('channel')
  if (channel && channel in CHANNEL_LABELS) filter.channel = channel as NotificationChannel
  for (const key of ['notificationType', 'recipientId', 'sourceEventId', 'correlationId'] as const) {
    const value = params.get(key)
    if (value) filter[key] = value
  }
  const from = params.get('createdFrom')
  const to = params.get('createdTo')
  if (from) filter.createdFrom = dayBoundary(from, false)
  if (to) filter.createdTo = dayBoundary(to, true)
  return filter
}

export function NotificationsPage() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const canManage = usePermission(PERMISSIONS.notificationManage)
  const canSend = usePermission(PERMISSIONS.notificationSend)
  const [sending, setSending] = useState(false)
  const filter = useMemo(() => filterFromParams(params), [params])
  const page = Math.max(1, Number(params.get('page')) || 1)
  const { data, error, isPending, isFetching } = useNotificationSearch(filter, page)
  const { data: customers } = useCustomerNames(data?.items.flatMap((n) => (n.recipientId ? [n.recipientId] : [])) ?? [])
  const hasFilters = [...params.keys()].some((key) => key !== 'page')

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    next.delete('page')
    setParams(next)
  }

  function goToPage(next: number) {
    const updated = new URLSearchParams(params)
    updated.set('page', String(next))
    setParams(updated)
  }

  return (
    <div className="flex flex-col gap-6">
      <NotificationsHeader
        title="Notifications"
        description="Messages the platform sent to customers and users, and how their delivery went."
        actions={
          canSend && (
            <Button onClick={() => setSending(true)}>
              <Send aria-hidden />
              Send notification
            </Button>
          )
        }
      />

      {canManage && <StatisticsPanel />}

      <Card>
        <CardContent className="flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <NativeSelect
              aria-label="Status"
              value={filter.status ?? ''}
              onChange={(event) => setParam('status', event.target.value)}
              className="w-full"
            >
              <NativeSelectOption value="">Any status</NativeSelectOption>
              <EnumOptions labels={NOTIFICATION_STATUS_LABELS} />
            </NativeSelect>
            <NativeSelect
              aria-label="Channel"
              value={filter.channel ?? ''}
              onChange={(event) => setParam('channel', event.target.value)}
              className="w-full"
            >
              <NativeSelectOption value="">All channels</NativeSelectOption>
              <EnumOptions labels={CHANNEL_LABELS} />
            </NativeSelect>
            <NativeSelect
              aria-label="Type"
              value={filter.notificationType ?? ''}
              onChange={(event) => setParam('notificationType', event.target.value)}
              className="w-full"
            >
              <NativeSelectOption value="">All types</NativeSelectOption>
              <EnumOptions labels={NOTIFICATION_TYPES} />
            </NativeSelect>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(['createdFrom', 'createdTo'] as const).map((key) => (
              <div key={key} className="flex items-center gap-2">
                <Label htmlFor={`filter-${key}`} className="shrink-0 text-xs text-muted-foreground">
                  {key === 'createdFrom' ? 'From' : 'Until'}
                </Label>
                <Input
                  id={`filter-${key}`}
                  type="date"
                  value={params.get(key) ?? ''}
                  onChange={(event) => setParam(key, event.target.value)}
                />
              </div>
            ))}
            <Input
              key={filter.sourceEventId ?? ''}
              aria-label="Source event or correlation id"
              placeholder="Source event id"
              defaultValue={filter.sourceEventId ?? ''}
              onKeyDown={(event) => {
                if (event.key === 'Enter') setParam('sourceEventId', event.currentTarget.value.trim())
              }}
              onBlur={(event) => setParam('sourceEventId', event.currentTarget.value.trim())}
            />
          </div>
          {(filter.recipientId || filter.correlationId) && (
            <p className="text-sm text-muted-foreground">
              {filter.recipientId &&
                `Recipient: ${customers?.[filter.recipientId]?.displayName ?? shortId(filter.recipientId)}. `}
              {filter.correlationId && `Correlation: ${filter.correlationId}.`}
            </p>
          )}
          {hasFilters && (
            <Button variant="ghost" size="sm" className="w-fit" onClick={() => setParams(new URLSearchParams())}>
              <X aria-hidden />
              Clear filters
            </Button>
          )}
        </CardContent>
      </Card>

      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{notificationErrorMessage(error)}</AlertDescription>
        </Alert>
      ) : (
        <Card className="gap-0 py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Notification</TableHead>
                <TableHead>Recipient</TableHead>
                <TableHead className="hidden md:table-cell">Channel</TableHead>
                <TableHead className="hidden lg:table-cell">Created</TableHead>
                <TableHead className="pr-4">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className={cn(isFetching && !isPending && 'opacity-60')}>
              {isPending &&
                Array.from({ length: 5 }, (_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={5} className="px-4">
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  </TableRow>
                ))}
              {data?.items.map((n) => {
                const customer = n.recipientId ? customers?.[n.recipientId] : undefined
                return (
                  <TableRow key={n.id} className="cursor-pointer" onClick={() => navigate(`/notifications/${n.id}`)}>
                    <TableCell className="max-w-80 pl-4">
                      <Link
                        to={`/notifications/${n.id}`}
                        className="font-medium hover:underline"
                        onClick={(event) => event.stopPropagation()}
                      >
                        {typeLabel(n.notificationType)}
                      </Link>
                      {n.subject && <div className="truncate text-xs text-muted-foreground">{n.subject}</div>}
                    </TableCell>
                    <TableCell className="max-w-64">
                      <div className="truncate">
                        {customer?.displayName ??
                          (n.recipientId ? <span className="font-mono text-xs">{shortId(n.recipientId)}</span> : 'Direct address')}
                      </div>
                      <div className="truncate text-xs text-muted-foreground">{n.recipientAddress ?? 'No address'}</div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{CHANNEL_LABELS[n.channel]}</TableCell>
                    <TableCell className="hidden lg:table-cell whitespace-nowrap">{formatDateTime(n.createdAt)}</TableCell>
                    <TableCell className="pr-4">
                      <NotificationStatusBadge status={n.status} />
                      {n.attemptCount > 1 && <div className="text-xs text-muted-foreground">{n.attemptCount} attempts</div>}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>

          {data && data.items.length === 0 && (
            <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
              <Bell className="size-8 text-muted-foreground" aria-hidden />
              <p className="font-medium">{hasFilters ? 'No notifications match these filters' : 'No notifications yet'}</p>
              <p className="text-sm text-muted-foreground">
                They are created when a payment, policy or claim event reaches the notification service.
              </p>
            </div>
          )}

          {data && data.totalCount > 0 && (
            <Pager page={data.page} totalPages={data.totalPages} totalCount={data.totalCount} noun="notification" onPage={goToPage} />
          )}
        </Card>
      )}

      {sending && <SendNotificationDialog onOpenChange={setSending} />}
    </div>
  )
}
