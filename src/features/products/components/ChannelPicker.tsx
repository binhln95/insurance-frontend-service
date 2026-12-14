import { useState } from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldDescription, FieldError, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field'
import { CHANNEL_LABELS } from '../labels'
import type { DistributionChannel } from '../types'

const CHANNELS = Object.keys(CHANNEL_LABELS) as DistributionChannel[]

/**
 * Checkboxes for the distribution channels. The choice is submitted as one hidden
 * `${name}` input per checked channel: read it with `formReader(form).all(name)`.
 */
export function ChannelPicker({
  name = 'channels',
  defaultValue = [],
  error,
}: {
  name?: string
  defaultValue?: DistributionChannel[]
  error?: string
}) {
  const [selected, setSelected] = useState<DistributionChannel[]>(defaultValue)

  function toggle(channel: DistributionChannel, checked: boolean) {
    setSelected((current) =>
      checked ? CHANNELS.filter((c) => c === channel || current.includes(c)) : current.filter((c) => c !== channel),
    )
  }

  return (
    <FieldSet data-invalid={error ? true : undefined}>
      <FieldLegend variant="label">Distribution channels</FieldLegend>
      <FieldDescription>Where the version may be sold. Needed before submitting it.</FieldDescription>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {CHANNELS.map((channel) => (
          <Field key={channel} orientation="horizontal">
            <Checkbox
              id={`${name}-${channel}`}
              checked={selected.includes(channel)}
              onCheckedChange={(checked) => toggle(channel, checked === true)}
            />
            <FieldLabel htmlFor={`${name}-${channel}`} className="font-normal">
              {CHANNEL_LABELS[channel]}
            </FieldLabel>
          </Field>
        ))}
      </div>
      {selected.map((channel) => (
        <input key={channel} type="hidden" name={name} value={channel} />
      ))}
      {error && <FieldError>{error}</FieldError>}
    </FieldSet>
  )
}
