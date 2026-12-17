import { Bell, Lock, Save, Send } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { ButtonLink } from '@/components/button-link'
import { FormField } from '@/components/form/fields'
import { formReader } from '@/components/form/form-reader'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { CustomerPicker, type PickedCustomer } from '@/features/customers/components/CustomerPicker'
import { useCustomer } from '@/features/customers/hooks'
import { NotificationsHeader } from '@/features/notifications/components/NotificationsHeader'
import { SendNotificationDialog } from '@/features/notifications/components/SendNotificationDialog'
import { notificationErrorMessage } from '@/features/notifications/errors'
import { usePreferences, useRecipient, useUpdatePreference, useUpsertRecipient } from '@/features/notifications/hooks'
import { CHANNEL_LABELS, MANDATORY_TYPES, NOTIFICATION_TYPES, typeLabel } from '@/features/notifications/labels'
import type { NotificationChannel, NotificationPreference, NotificationRecipient } from '@/features/notifications/types'
import { fieldErrors } from '@/lib/api-errors'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'

const CHANNELS: NotificationChannel[] = ['EMAIL', 'SMS', 'PUSH']

/**
 * The notification side of a customer: where they are reached and what they want to receive. Events carry ids only, so a
 * customer without a recipient entry gets nothing (the notification fails with recipient.unresolved).
 */
export function RecipientsPage() {
  const [params, setParams] = useSearchParams()
  const recipientId = params.get('recipientId')
  const { data: presetCustomer } = useCustomer(recipientId ?? '')
  const [picked, setPicked] = useState<PickedCustomer | null>(null)
  const customer = picked?.id === recipientId ? picked : (presetCustomer ?? null)

  return (
    <div className="flex flex-col gap-6">
      <NotificationsHeader
        title="Recipients"
        description="Where each customer receives notifications, and which ones they want."
      />

      <Card>
        <CardHeader>
          <CardTitle>Customer</CardTitle>
          <CardDescription>The recipient id of a customer is their customer id.</CardDescription>
        </CardHeader>
        <CardContent>
          <CustomerPicker
            id="recipient-customer"
            value={customer}
            onChange={(next) => {
              setPicked(next)
              setParams(next ? { recipientId: next.id } : {})
            }}
          />
        </CardContent>
      </Card>

      {recipientId && <RecipientEditor key={recipientId} recipientId={recipientId} customer={customer} />}
    </div>
  )
}

function RecipientEditor({ recipientId, customer }: { recipientId: string; customer: PickedCustomer | null }) {
  const canSend = usePermission(PERMISSIONS.notificationSend)
  const recipient = useRecipient(recipientId)
  const [sending, setSending] = useState(false)

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[24rem_minmax(0,1fr)]">
      <div className="flex flex-col gap-6">
        {recipient.isPending ? (
          <Skeleton className="h-80 w-full" />
        ) : recipient.error ? (
          <Alert variant="destructive">
            <AlertDescription>{notificationErrorMessage(recipient.error)}</AlertDescription>
          </Alert>
        ) : (
          <ContactCard recipientId={recipientId} recipient={recipient.data ?? null} customer={customer} />
        )}
        <div className="flex flex-wrap gap-2">
          <ButtonLink to={`/notifications?recipientId=${recipientId}`} variant="outline" size="sm">
            <Bell aria-hidden />
            Their notifications
          </ButtonLink>
          {canSend && (
            <Button variant="outline" size="sm" onClick={() => setSending(true)}>
              <Send aria-hidden />
              Send notification
            </Button>
          )}
        </div>
      </div>
      <PreferencesCard recipientId={recipientId} />
      {sending && <SendNotificationDialog onOpenChange={setSending} initialCustomer={customer} />}
    </div>
  )
}

function ContactCard({
  recipientId,
  recipient: r,
  customer,
}: {
  recipientId: string
  recipient: NotificationRecipient | null
  customer: PickedCustomer | null
}) {
  const upsert = useUpsertRecipient()
  const [error, setError] = useState<unknown>(null)
  const [pending, setPending] = useState(false)
  const errors = fieldErrors(error)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const read = formReader(event.currentTarget)
    setPending(true)
    setError(null)
    try {
      const input = {
        recipientId,
        displayName: read.text('displayName'),
        email: read.text('email'),
        phone: read.text('phone'),
        pushToken: read.text('pushToken'),
        language: read.text('language'),
      }
      if (!input.email && !input.phone && !input.pushToken) throw new Error('Give at least an email, a phone number or a push token.')
      await upsert.mutateAsync(input)
      toast.success('Contact details saved.')
    } catch (err) {
      setError(err)
    } finally {
      setPending(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Contact details</CardTitle>
        <CardDescription>
          {r ? `Updated ${formatDateTime(r.updatedAt)}.` : 'Not registered yet: notifications to this customer fail until it is.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-4">
          {error != null && (
            <Alert variant="destructive" role="alert">
              <AlertDescription>{notificationErrorMessage(error)}</AlertDescription>
            </Alert>
          )}
          <FormField id="displayName" label="Name" optional error={errors.displayname} hint="Used as {{RecipientName}}.">
            <Input id="displayName" name="displayName" maxLength={200} defaultValue={r?.displayName ?? customer?.displayName ?? ''} />
          </FormField>
          <FormField id="email" label="Email" optional error={errors.email}>
            <Input id="email" name="email" type="email" maxLength={320} defaultValue={r?.email ?? ''} />
          </FormField>
          <FormField id="phone" label="Phone" optional error={errors.phone} hint="E.164, e.g. +6591234567.">
            <Input id="phone" name="phone" type="tel" maxLength={20} defaultValue={r?.phone ?? ''} />
          </FormField>
          <FormField
            id="pushToken"
            label="Push token"
            optional
            error={errors.pushtoken}
            hint={r?.hasPushToken ? 'A token is registered but never shown. Saving without one removes it.' : undefined}
          >
            <Input id="pushToken" name="pushToken" maxLength={500} placeholder={r?.hasPushToken ? '•••• registered' : ''} />
          </FormField>
          <FormField id="language" label="Language" optional error={errors.language} hint="Templates in this language are preferred.">
            <Input id="language" name="language" maxLength={10} defaultValue={r?.language ?? ''} placeholder="en" />
          </FormField>
          <Button type="submit" className="w-fit" disabled={pending}>
            <Save aria-hidden />
            {pending ? 'Saving…' : 'Save'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

/**
 * One switch per notification type and channel. A type without its own choice follows "Every type" on that channel;
 * transactional messages go out unless turned off, marketing needs an explicit yes; mandatory ones always go out.
 */
function PreferencesCard({ recipientId }: { recipientId: string }) {
  const canManage = usePermission(PERMISSIONS.notificationManage)
  const canPreference = usePermission(PERMISSIONS.notificationPreference)
  const { data, error, isPending } = usePreferences(recipientId)
  const update = useUpdatePreference()
  const [saving, setSaving] = useState<string | null>(null)
  const editable = canManage || canPreference

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{notificationErrorMessage(error)}</AlertDescription>
      </Alert>
    )
  }

  const prefs = data ?? []
  const find = (type: string, channel: NotificationChannel) =>
    prefs.find((p) => p.channel === channel && p.notificationType.toLowerCase() === type.toLowerCase())
  const types = ['*', ...new Set([...Object.keys(NOTIFICATION_TYPES), ...prefs.map((p) => p.notificationType).filter((t) => t !== '*')])]

  function state(type: string, channel: NotificationChannel): { enabled: boolean; own: NotificationPreference | undefined } {
    const own = find(type, channel)
    if (own) return { enabled: own.isEnabled, own }
    const all = type === '*' ? undefined : find('*', channel)
    return { enabled: all ? all.isEnabled : true, own: undefined }
  }

  async function toggle(type: string, channel: NotificationChannel, isEnabled: boolean) {
    const key = `${type}:${channel}`
    setSaving(key)
    try {
      await update.mutateAsync({ recipientId, notificationType: type, channel, isEnabled })
    } catch (err) {
      toast.error(notificationErrorMessage(err))
    } finally {
      setSaving(null)
    }
  }

  return (
    <Card className="gap-0 pb-0">
      <CardHeader className="pb-4">
        <CardTitle>Preferences</CardTitle>
        <CardDescription>
          Faded switches follow “Every type”. Marketing templates are sent only with an explicit yes for their type.
        </CardDescription>
      </CardHeader>
      {isPending ? (
        <CardContent className="pb-6">
          <Skeleton className="h-64 w-full" />
        </CardContent>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-6">Notification</TableHead>
              {CHANNELS.map((channel) => (
                <TableHead key={channel} className="text-center">
                  {CHANNEL_LABELS[channel]}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {types.map((type) => {
              const mandatory = MANDATORY_TYPES.includes(type)
              return (
                <TableRow key={type} className={type === '*' ? 'bg-muted/40' : undefined}>
                  <TableCell className="pl-6">
                    <span className={cn(type === '*' && 'font-medium')}>{typeLabel(type)}</span>
                    {mandatory && (
                      <span className="ml-2 inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <Lock className="size-3" aria-hidden />
                        always sent
                      </span>
                    )}
                  </TableCell>
                  {CHANNELS.map((channel) => {
                    const { enabled, own } = state(type, channel)
                    return (
                      <TableCell key={channel} className="text-center">
                        <Checkbox
                          aria-label={`${typeLabel(type)} by ${CHANNEL_LABELS[channel]}`}
                          checked={mandatory || enabled}
                          disabled={!editable || mandatory || saving != null}
                          className={cn(!own && !mandatory && 'opacity-50')}
                          onCheckedChange={(checked) => void toggle(type, channel, checked === true)}
                        />
                      </TableCell>
                    )
                  })}
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      )}
      {!editable && (
        <CardContent className="py-4 text-sm text-muted-foreground">
          Changing preferences needs notification:manage.
        </CardContent>
      )}
    </Card>
  )
}
