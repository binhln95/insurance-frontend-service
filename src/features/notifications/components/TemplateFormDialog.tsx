import { useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { FormDialog } from '@/components/form/dialogs'
import { CheckboxField, EnumOptions, FormField } from '@/components/form/fields'
import { formReader } from '@/components/form/form-reader'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import { notificationErrorMessage } from '../errors'
import { useCreateTemplate, useUpdateTemplate } from '../hooks'
import { CATEGORY_LABELS, CHANNEL_LABELS, placeholders } from '../labels'
import type { NotificationCategory, NotificationChannel, NotificationTemplate } from '../types'

const BODY_LIMITS: Record<NotificationChannel, number | undefined> = { EMAIL: 100_000, SMS: 1600, PUSH: 4000 }

/**
 * Creates a template, or (with `source`) its next version: versions are immutable. Editing a platform default creates the
 * organization's own copy, which then takes precedence over the default.
 */
export function TemplateFormDialog({
  source,
  onOpenChange,
}: {
  source?: NotificationTemplate
  onOpenChange: (open: boolean) => void
}) {
  const navigate = useNavigate()
  const create = useCreateTemplate()
  const update = useUpdateTemplate()
  const [channel, setChannel] = useState<NotificationChannel>(source?.channel ?? 'EMAIL')
  const [subject, setSubject] = useState(source?.subjectTemplate ?? '')
  const [body, setBody] = useState(source?.bodyTemplate ?? '')
  const variables = placeholders(subject, body)

  return (
    <FormDialog
      open
      onOpenChange={onOpenChange}
      title={source ? (source.isPlatformDefault ? 'Customize this template' : 'Edit this template') : 'New template'}
      description={
        source
          ? source.isPlatformDefault
            ? 'Creates your organization’s own copy. It replaces the platform default for your customers.'
            : `Saved as version ${source.version + 1}; version ${source.version} is kept.`
          : 'Write placeholders as {{Name}}. Every field of the triggering event is available, plus RecipientName.'
      }
      submitLabel={source ? 'Save new version' : 'Create template'}
      wide
      errorMessage={notificationErrorMessage}
      onSubmit={async (form) => {
        const read = formReader(form)
        const subjectTemplate = read.text('subjectTemplate')
        if (channel === 'EMAIL' && !subjectTemplate) throw new Error('An email template needs a subject.')
        const saved = source
          ? await update.mutateAsync({
              templateId: source.id,
              bodyTemplate: body,
              subjectTemplate,
              name: read.text('name'),
              category: (read.text('category') as NotificationCategory | null) ?? null,
              activate: read.checked('activate'),
            })
          : await create.mutateAsync({
              code: read.required('code'),
              name: read.required('name'),
              bodyTemplate: body,
              channel,
              category: read.required('category') as NotificationCategory,
              language: read.required('language'),
              subjectTemplate,
              activate: read.checked('activate'),
            })
        toast.success(source ? `Version ${saved.version} saved.` : 'Template created.')
        navigate(`/notifications/templates/${saved.id}`)
      }}
    >
      {(errors) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="code" label="Code" error={errors.code} hint={source ? undefined : 'The notification type it renders, e.g. ClaimApproved.'}>
              <Input id="code" name="code" required maxLength={100} defaultValue={source?.code} disabled={!!source} />
            </FormField>
            <FormField id="name" label="Name" error={errors.name}>
              <Input id="name" name="name" required={!source} maxLength={200} defaultValue={source?.name} />
            </FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField id="channel" label="Channel" error={errors.channel}>
              <NativeSelect
                id="channel"
                className="w-full"
                value={channel}
                disabled={!!source}
                onChange={(event) => setChannel(event.target.value as NotificationChannel)}
              >
                <EnumOptions labels={CHANNEL_LABELS} />
              </NativeSelect>
            </FormField>
            <FormField id="category" label="Category" error={errors.category} hint="Marketing needs the recipient’s consent.">
              <NativeSelect id="category" name="category" className="w-full" defaultValue={source?.category ?? 'TRANSACTIONAL'}>
                <EnumOptions labels={CATEGORY_LABELS} />
              </NativeSelect>
            </FormField>
            <FormField id="language" label="Language" error={errors.language}>
              <Input id="language" name="language" required maxLength={10} defaultValue={source?.language ?? 'en'} disabled={!!source} />
            </FormField>
          </div>
          {channel === 'EMAIL' && (
            <FormField id="subjectTemplate" label="Subject" error={errors.subjecttemplate}>
              <Input
                id="subjectTemplate"
                name="subjectTemplate"
                required
                maxLength={500}
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
              />
            </FormField>
          )}
          <FormField
            id="bodyTemplate"
            label={channel === 'EMAIL' ? 'Body (HTML)' : 'Body'}
            error={errors.bodytemplate}
            hint={BODY_LIMITS[channel] && channel !== 'EMAIL' ? `${body.length} / ${BODY_LIMITS[channel]} characters` : undefined}
          >
            <Textarea
              id="bodyTemplate"
              name="bodyTemplate"
              required
              rows={12}
              maxLength={BODY_LIMITS[channel]}
              className="font-mono text-xs"
              value={body}
              onChange={(event) => setBody(event.target.value)}
            />
          </FormField>
          <div className="flex flex-wrap items-center gap-1 text-sm">
            <span className="text-muted-foreground">Placeholders:</span>
            {variables.length === 0 ? (
              <span className="text-muted-foreground">none</span>
            ) : (
              variables.map((name) => (
                <Badge key={name} variant="outline" className="font-mono font-normal">
                  {name}
                </Badge>
              ))
            )}
          </div>
          <CheckboxField
            id="activate"
            name="activate"
            label="Use it now"
            description="Makes this version the active one; the previous active version is deactivated."
            defaultChecked
          />
        </>
      )}
    </FormDialog>
  )
}
