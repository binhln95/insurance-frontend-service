import { useState, type ReactNode } from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldContent, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { NativeSelectOption } from '@/components/ui/native-select'

/** One labelled form control with its hint and its error from the server. */
export function FormField({
  id,
  label,
  error,
  hint,
  optional,
  children,
}: {
  id: string
  label: string
  error?: string
  hint?: ReactNode
  optional?: boolean
  children: ReactNode
}) {
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>
        {label}
        {optional && <span className="font-normal text-muted-foreground">(optional)</span>}
      </FieldLabel>
      {children}
      {hint && !error && <FieldDescription>{hint}</FieldDescription>}
      {error && <FieldError>{error}</FieldError>}
    </Field>
  )
}

/** Options for an enum <select>, from its label map. */
export function EnumOptions<T extends string>({ labels }: { labels: Record<T, string> }) {
  return (
    <>
      {(Object.entries(labels) as [T, string][]).map(([value, label]) => (
        <NativeSelectOption key={value} value={value}>
          {label}
        </NativeSelectOption>
      ))}
    </>
  )
}

/**
 * A checkbox inside a plain form: submits `name=on` when checked, so `formReader(form).checked(name)`
 * reads it.
 */
export function CheckboxField({
  id,
  name,
  label,
  description,
  defaultChecked = false,
}: {
  id: string
  name: string
  label: string
  description?: ReactNode
  defaultChecked?: boolean
}) {
  const [checked, setChecked] = useState(defaultChecked)
  return (
    <Field orientation="horizontal">
      <Checkbox id={id} checked={checked} onCheckedChange={(next) => setChecked(next === true)} />
      <FieldContent>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {description && <FieldDescription>{description}</FieldDescription>}
      </FieldContent>
      {checked && <input type="hidden" name={name} value="on" />}
    </Field>
  )
}
