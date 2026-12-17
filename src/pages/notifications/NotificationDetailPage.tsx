import { ArrowLeft, Ban, Bell, CircleAlert, RefreshCw } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { toast } from 'sonner'
import { ButtonLink } from '@/components/button-link'
import { FormDialog, ReasonField } from '@/components/form/dialogs'
import { FormField } from '@/components/form/fields'
import { formReader } from '@/components/form/form-reader'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useAuth } from '@/features/auth/auth-context'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { useCustomerNames } from '@/features/customers/hooks'
import { DeliveryStatusBadge, NotificationStatusBadge } from '@/features/notifications/components/badges'
import { ContentPreview } from '@/features/notifications/components/NotificationsHeader'
import { notificationErrorMessage } from '@/features/notifications/errors'
import { useCancelNotification, useNotification, useRetryNotification } from '@/features/notifications/hooks'
import {
  CATEGORY_LABELS,
  CHANNEL_ADDRESS,
  CHANNEL_LABELS,
  FAILURE_CODE_LABELS,
  isCancellable,
  isRetryable,
  typeLabel,
} from '@/features/notifications/labels'
import type { Notification } from '@/features/notifications/types'
import { actorLabel } from '@/features/policies/labels'
import { formatDateTime } from '@/lib/format'

function BackLink() {
  return (
    <ButtonLink to="/notifications" variant="ghost" size="sm" className="-ml-2 w-fit">
      <ArrowLeft aria-hidden />
      Notifications
    </ButtonLink>
  )
}

export function NotificationDetailPage() {
  const { notificationId = '' } = useParams()
  const { data, error, isPending } = useNotification(notificationId)

  if (isPending) {
    return (
      <div className="flex flex-col gap-6">
        <BackLink />
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="flex flex-col gap-6">
        <BackLink />
        <Alert variant="destructive">
          <CircleAlert aria-hidden />
          <AlertTitle>{error ? 'Could not load this notification' : 'Notification not found'}</AlertTitle>
          <AlertDescription>
            {error ? notificationErrorMessage(error) : 'It does not exist in your organization, or the link is wrong.'}
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  return <NotificationView notification={data} />
}

function NotificationView({ notification: n }: { notification: Notification }) {
  const { user } = useAuth()
  const canManage = usePermission(PERMISSIONS.notificationManage)
  const canReadCustomers = usePermission(PERMISSIONS.customerRead)
  const { data: customers } = useCustomerNames(n.recipientId ? [n.recipientId] : [])
  const customer = n.recipientId ? customers?.[n.recipientId] : undefined
  const [dialog, setDialog] = useState<'retry' | 'cancel' | null>(null)
  const retry = useRetryNotification()
  const cancel = useCancelNotification()
  const close = (open: boolean) => !open && setDialog(null)
  const failure = n.failureCode ? (FAILURE_CODE_LABELS[n.failureCode] ?? n.failureReason ?? n.failureCode) : null
  const manual = n.sourceEventId.startsWith('manual:')

  const rows: [string, ReactNode][] = [
    [
      'Recipient',
      customer ? (
        canReadCustomers ? (
          <Link key="r" to={`/customers/${customer.id}`} className="hover:underline">
            {customer.displayName}
          </Link>
        ) : (
          customer.displayName
        )
      ) : n.recipientId ? (
        <span key="r" className="font-mono text-xs">{n.recipientId}</span>
      ) : (
        'Direct address'
      ),
    ],
    ['Address', n.recipientAddress ?? 'Unknown'],
    ['Channel', `${CHANNEL_LABELS[n.channel]} · ${CATEGORY_LABELS[n.category].toLowerCase()} · priority ${n.priority}`],
    ['Template', n.templateId ? `v${n.templateVersion ?? '?'}${n.language ? ` · ${n.language}` : ''}` : 'Not rendered'],
    [
      'Cause',
      manual ? (
        `Sent by hand${n.requestedBy ? ` by ${actorLabel(n.requestedBy, user?.id)}` : ''}`
      ) : (
        <span key="c">
          {n.sourceEventType ?? 'Event'} · <span className="font-mono text-xs">{n.sourceEventId}</span>
        </span>
      ),
    ],
    ['Created', formatDateTime(n.createdAt)],
    ['Sent', formatDateTime(n.sentAt)],
    ['Delivered', formatDateTime(n.deliveredAt)],
  ]
  if (n.status === 'PENDING' && n.nextAttemptAt) rows.push(['Next attempt', formatDateTime(n.nextAttemptAt)])
  if (n.correlationId) {
    rows.push([
      'Correlation',
      <Link key="corr" to={`/notifications?correlationId=${encodeURIComponent(n.correlationId)}`} className="font-mono text-xs hover:underline">
        {n.correlationId}
      </Link>,
    ])
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <BackLink />
        <div className="flex items-center gap-3">
          <div className="flex size-12 items-center justify-center rounded-lg bg-primary/10 text-primary dark:bg-primary/30 dark:text-primary-foreground">
            <Bell className="size-6" aria-hidden />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">{typeLabel(n.notificationType)}</h1>
              <NotificationStatusBadge status={n.status} />
            </div>
            <p className="truncate text-muted-foreground">{n.subject ?? CHANNEL_LABELS[n.channel]}</p>
          </div>
        </div>
      </div>

      {failure && (n.status === 'FAILED' || n.status === 'CANCELLED') && (
        <Alert variant={n.status === 'FAILED' ? 'destructive' : 'default'}>
          <CircleAlert aria-hidden />
          <AlertTitle>{n.status === 'FAILED' ? 'Not delivered' : 'Not sent'}</AlertTitle>
          <AlertDescription>
            {failure}
            {n.failureReason && failure !== n.failureReason && <span className="block text-xs">{n.failureReason}</span>}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Message</CardTitle>
              {n.subject && <CardDescription>Subject: {n.subject}</CardDescription>}
            </CardHeader>
            <CardContent>
              {n.content ? (
                <ContentPreview content={n.content} html={n.channel === 'EMAIL'} />
              ) : (
                <p className="text-sm text-muted-foreground">Nothing was rendered: the template was missing or failed.</p>
              )}
            </CardContent>
          </Card>

          <Card className="gap-0 pb-0">
            <CardHeader className="pb-4">
              <CardTitle>Delivery attempts</CardTitle>
              <CardDescription>Failed attempts are retried after 30 seconds, 2, 10 and 30 minutes.</CardDescription>
            </CardHeader>
            {n.deliveries.length === 0 ? (
              <CardContent className="pb-6 text-sm text-muted-foreground">No attempt yet.</CardContent>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-6">#</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="hidden md:table-cell">Provider</TableHead>
                    <TableHead className="pr-6">Attempted</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...n.deliveries]
                    .sort((a, b) => a.attemptNumber - b.attemptNumber)
                    .map((d) => (
                      <TableRow key={d.id}>
                        <TableCell className="pl-6 tabular-nums">{d.attemptNumber}</TableCell>
                        <TableCell>
                          <DeliveryStatusBadge status={d.status} />
                          {(d.errorCode || d.errorMessage) && (
                            <div className="max-w-72 text-xs whitespace-normal text-muted-foreground">
                              {[d.errorCode, d.errorMessage].filter(Boolean).join(': ')}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          <div>{d.provider}</div>
                          {d.providerMessageId && (
                            <div className="max-w-64 truncate font-mono text-xs text-muted-foreground" title={d.providerMessageId}>
                              {d.providerMessageId}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="pr-6">{formatDateTime(d.attemptedAt)}</TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-6 xl:sticky xl:top-20">
          <Card>
            <CardHeader>
              <CardTitle>Details</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                {rows.map(([label, value]) => (
                  <div key={label} className="contents">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="min-w-0 break-words">{value}</dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>

          {canManage && (isRetryable(n) || isCancellable(n)) && (
            <Card>
              <CardHeader>
                <CardTitle>Actions</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                {isRetryable(n) && (
                  <Button onClick={() => setDialog('retry')}>
                    <RefreshCw aria-hidden />
                    Retry
                  </Button>
                )}
                {isCancellable(n) && (
                  <Button variant="ghost" className="text-destructive" onClick={() => setDialog('cancel')}>
                    <Ban aria-hidden />
                    Cancel
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <FormDialog
        open={dialog === 'retry'}
        onOpenChange={close}
        title="Retry this notification?"
        description="Starts a new round of delivery attempts with the content already rendered."
        submitLabel="Retry"
        errorMessage={notificationErrorMessage}
        onSubmit={async (form) => {
          await retry.mutateAsync({ notificationId: n.id, recipientAddress: formReader(form).text('recipientAddress') })
          toast.success('Notification queued again.')
        }}
      >
        {(errors) => (
          <FormField
            id="recipientAddress"
            label={`New ${CHANNEL_ADDRESS[n.channel]}`}
            optional={!!n.recipientAddress}
            error={errors.recipientaddress}
            hint={n.recipientAddress ? `Leave empty to send to ${n.recipientAddress} again.` : 'No address is known: give one.'}
          >
            <Input id="recipientAddress" name="recipientAddress" required={!n.recipientAddress} maxLength={500} />
          </FormField>
        )}
      </FormDialog>

      <FormDialog
        open={dialog === 'cancel'}
        onOpenChange={close}
        title="Cancel this notification?"
        description="It will not be sent. This cannot be undone."
        submitLabel="Cancel notification"
        destructive
        errorMessage={notificationErrorMessage}
        onSubmit={async (form) => {
          await cancel.mutateAsync({ notificationId: n.id, reason: formReader(form).required('reason') })
          toast.success('Notification cancelled.')
        }}
      >
        {(errors) => <ReasonField error={errors.reason} />}
      </FormDialog>
    </div>
  )
}
