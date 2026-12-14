import { Pencil } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { FormField } from '@/components/form/fields'
import { formReader } from '@/components/form/form-reader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/features/auth/auth-context'
import { formatDate, formatDateTime } from '@/lib/format'
import { useVersionMutation } from '../hooks'
import { CHANNEL_LABELS } from '../labels'
import type { DistributionChannel, ProductVersion } from '../types'
import { ChannelPicker } from './ChannelPicker'
import { FormDialog } from './dialogs'

function Item({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? 'sm:col-span-2 lg:col-span-4' : undefined}>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm font-medium">{children}</dd>
    </div>
  )
}

/** Shows "you" for the signed-in user, otherwise the start of the identity user id. */
function Actor({ id }: { id: string | null }) {
  const { user } = useAuth()
  if (!id) return null
  return id === user?.id ? <>you</> : <span className="font-mono">{id.slice(0, 8)}</span>
}

export function VersionTermsSection({ version, editable }: { version: ProductVersion; editable: boolean }) {
  const [open, setOpen] = useState(false)
  const update = useVersionMutation('updateProductVersionTerms')

  const approval: [string, string | null, string | null][] = [
    ['Submitted', version.submittedAt, version.submittedBy],
    ['Approved', version.approvedAt, version.approvedBy],
    ['Published', version.publishedAt, version.publishedBy],
  ]
  const hasApproval = approval.some(([, at]) => at)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Terms</CardTitle>
        <CardDescription>Currency, sales window and channels of this version.</CardDescription>
        {editable && (
          <CardAction>
            <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
              <Pencil aria-hidden />
              Edit
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
          <Item label="Currency">{version.currency}</Item>
          <Item label="On sale from">{formatDate(version.effectiveFrom)}</Item>
          <Item label="Sales end">{version.effectiveTo ? formatDate(version.effectiveTo) : 'Open-ended'}</Item>
          <Item label="Channels">
            {version.distributionChannels.length === 0 ? (
              '—'
            ) : (
              <span className="flex flex-wrap gap-1">
                {version.distributionChannels.map((channel) => (
                  <Badge key={channel} variant="outline" className="font-normal">
                    {CHANNEL_LABELS[channel]}
                  </Badge>
                ))}
              </span>
            )}
          </Item>
          {version.changeNotes && (
            <Item label="Notes" wide>
              <span className="font-normal whitespace-pre-line">{version.changeNotes}</span>
            </Item>
          )}
        </dl>

        {hasApproval && (
          <dl className="grid gap-x-6 gap-y-4 border-t pt-4 sm:grid-cols-2 lg:grid-cols-4">
            {approval.map(([label, at, by]) =>
              at ? (
                <Item key={label} label={label}>
                  {formatDateTime(at)}
                  {by && (
                    <span className="block text-xs font-normal text-muted-foreground">
                      by <Actor id={by} />
                    </span>
                  )}
                </Item>
              ) : null,
            )}
            {version.approvalComment && (
              <Item label="Approval comment" wide>
                <span className="font-normal">“{version.approvalComment}”</span>
              </Item>
            )}
          </dl>
        )}
      </CardContent>

      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title="Edit terms"
        submitLabel="Save"
        wide
        onSubmit={async (form) => {
          const f = formReader(form)
          await update.mutateAsync({
            versionId: version.id,
            currency: f.upper('currency') ?? '',
            effectiveFrom: f.text('effectiveFrom'),
            effectiveTo: f.text('effectiveTo'),
            distributionChannels: f.all('channels') as DistributionChannel[],
            changeNotes: f.text('changeNotes'),
          })
          toast.success('Terms saved.')
        }}
      >
        {(errors) => (
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField id="terms-currency" label="Currency" error={errors.currency}>
              <Input
                id="terms-currency"
                name="currency"
                defaultValue={version.currency}
                required
                maxLength={3}
                pattern="[A-Za-z]{3}"
                className="uppercase"
              />
            </FormField>
            <FormField id="terms-from" label="On sale from" error={errors.effectivefrom}>
              <Input id="terms-from" name="effectiveFrom" type="date" defaultValue={version.effectiveFrom ?? ''} />
            </FormField>
            <FormField id="terms-to" label="Sales end" optional error={errors.effectiveto} hint="Exclusive.">
              <Input id="terms-to" name="effectiveTo" type="date" defaultValue={version.effectiveTo ?? ''} />
            </FormField>
            <div className="sm:col-span-3">
              <ChannelPicker defaultValue={version.distributionChannels} error={errors.distributionchannels} />
            </div>
            <div className="sm:col-span-3">
              <FormField id="terms-notes" label="Notes" optional error={errors.changenotes}>
                <Textarea id="terms-notes" name="changeNotes" defaultValue={version.changeNotes ?? ''} rows={3} maxLength={2000} />
              </FormField>
            </div>
          </div>
        )}
      </FormDialog>
    </Card>
  )
}
