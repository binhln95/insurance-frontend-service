import { useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { FormDialog } from '@/components/form/dialogs'
import { EnumOptions, FormField } from '@/components/form/fields'
import { formReader } from '@/components/form/form-reader'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { CustomerPicker, type PickedCustomer } from '@/features/customers/components/CustomerPicker'
import { notificationErrorMessage } from '../errors'
import { useSendNotification, useTemplateVersions } from '../hooks'
import { CHANNEL_ADDRESS, CHANNEL_LABELS, newIdempotencyKey, NOTIFICATION_TYPES } from '../labels'
import type { NotificationChannel } from '../types'

/** Variables the service fills in itself. */
const AUTOMATIC = ['RecipientName', 'EventType', 'OccurredAt']

/**
 * Sends one template-based message by hand. The recipient is a customer (their address comes from the recipient directory)
 * or a bare address. Idempotent per dialog: submitting again after a timeout returns the same notification.
 */
export function SendNotificationDialog({
  onOpenChange,
  initialCustomer = null,
}: {
  onOpenChange: (open: boolean) => void
  initialCustomer?: PickedCustomer | null
}) {
  const navigate = useNavigate()
  const send = useSendNotification()
  const [idempotencyKey] = useState(() => newIdempotencyKey('manual'))
  const [type, setType] = useState('WelcomeEmail')
  const [channel, setChannel] = useState<NotificationChannel>('EMAIL')
  const [language, setLanguage] = useState('en')
  const [templateCode, setTemplateCode] = useState('')
  const [mode, setMode] = useState<'customer' | 'address'>('customer')
  const [customer, setCustomer] = useState<PickedCustomer | null>(initialCustomer)
  const versions = useTemplateVersions(templateCode || type ? { code: templateCode || type, channel, language: language || 'en' } : null)
  const active = versions.data?.find((t) => t.status === 'ACTIVE')
  const variables = (active?.variables ?? []).filter((name) => !AUTOMATIC.includes(name))

  return (
    <FormDialog
      open
      onOpenChange={onOpenChange}
      title="Send a notification"
      description="Rendered from the active template of this type, channel and language. The recipient’s preferences still apply."
      submitLabel="Send"
      wide
      errorMessage={notificationErrorMessage}
      onSubmit={async (form) => {
        const read = formReader(form)
        if (mode === 'customer' && !customer) throw new Error('Choose the customer.')
        const notification = await send.mutateAsync({
          notificationType: read.required('notificationType'),
          idempotencyKey,
          channel,
          recipientId: mode === 'customer' ? customer!.id : null,
          recipientAddress: mode === 'address' ? read.required('recipientAddress') : null,
          templateCode: read.text('templateCode'),
          language: read.text('language'),
          variables: variables.map((name) => ({ name, value: read.text(`var-${name}`) })),
          priority: read.number('priority') ?? 5,
        })
        toast.success('Notification queued.')
        navigate(`/notifications/${notification.id}`)
      }}
    >
      {(errors) => (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField id="notificationType" label="Type" error={errors.notificationtype}>
              <Input
                id="notificationType"
                name="notificationType"
                list="notification-types"
                required
                maxLength={100}
                value={type}
                onChange={(event) => setType(event.target.value.trim())}
              />
              <datalist id="notification-types">
                {Object.entries(NOTIFICATION_TYPES).map(([code, label]) => (
                  <option key={code} value={code}>
                    {label}
                  </option>
                ))}
              </datalist>
            </FormField>
            <FormField id="channel" label="Channel" error={errors.channel}>
              <NativeSelect
                id="channel"
                className="w-full"
                value={channel}
                onChange={(event) => setChannel(event.target.value as NotificationChannel)}
              >
                <EnumOptions labels={CHANNEL_LABELS} />
              </NativeSelect>
            </FormField>
            <FormField id="language" label="Language" optional error={errors.language}>
              <Input id="language" name="language" maxLength={10} value={language} onChange={(event) => setLanguage(event.target.value)} />
            </FormField>
          </div>

          <fieldset className="flex flex-col gap-3">
            <legend className="mb-2 text-sm font-medium">Recipient</legend>
            <div className="flex gap-4 text-sm">
              {(['customer', 'address'] as const).map((value) => (
                <label key={value} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="recipientMode"
                    value={value}
                    checked={mode === value}
                    onChange={() => setMode(value)}
                    className="accent-primary"
                  />
                  {value === 'customer' ? 'A customer' : 'An address'}
                </label>
              ))}
            </div>
            {mode === 'customer' ? (
              <CustomerPicker id="send-customer" value={customer} onChange={setCustomer} />
            ) : (
              <FormField id="recipientAddress" label={`The ${CHANNEL_ADDRESS[channel]}`} error={errors.recipientaddress}>
                <Input id="recipientAddress" name="recipientAddress" required maxLength={500} />
              </FormField>
            )}
          </fieldset>

          <fieldset className="flex flex-col gap-3">
            <legend className="mb-2 text-sm font-medium">Template variables</legend>
            {versions.isFetching ? (
              <p className="text-sm text-muted-foreground">Loading the template…</p>
            ) : !active ? (
              <p className="text-sm text-destructive">
                No active {CHANNEL_LABELS[channel].toLowerCase()} template “{templateCode || type}” in “{language || 'en'}”: the send will fail.
              </p>
            ) : variables.length === 0 ? (
              <p className="text-sm text-muted-foreground">The template “{active.name}” needs no values.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {variables.map((name) => (
                  <FormField key={name} id={`var-${name}`} label={name} optional>
                    <Input id={`var-${name}`} name={`var-${name}`} maxLength={10_000} />
                  </FormField>
                ))}
              </div>
            )}
            {active && <p className="text-xs text-muted-foreground">RecipientName is filled in from the recipient directory.</p>}
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="templateCode" label="Template code" optional error={errors.templatecode} hint="Defaults to the type.">
              <Input
                id="templateCode"
                name="templateCode"
                maxLength={100}
                value={templateCode}
                onChange={(event) => setTemplateCode(event.target.value.trim())}
              />
            </FormField>
            <FormField id="priority" label="Priority" error={errors.priority} hint="1 is the most urgent.">
              <Input id="priority" name="priority" type="number" min={1} max={9} defaultValue={5} required />
            </FormField>
          </div>
        </>
      )}
    </FormDialog>
  )
}
