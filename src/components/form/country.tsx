import { Input } from '@/components/ui/input'
import { COMMON_COUNTRIES } from '@/lib/countries'

const COUNTRY_LIST_ID = 'country-codes'

/** Suggestions for every country input on the page; render once per form. */
export function CountryList() {
  return (
    <datalist id={COUNTRY_LIST_ID}>
      {COMMON_COUNTRIES.map(([code, name]) => (
        <option key={code} value={code}>
          {name}
        </option>
      ))}
    </datalist>
  )
}

/** ISO 3166-1 alpha-2 country code input (two letters, upper case). */
export function CountryInput({
  id,
  name,
  defaultValue,
  required,
  invalid,
  onValueChange,
}: {
  id: string
  name: string
  defaultValue?: string | null
  required?: boolean
  invalid?: boolean
  /** For controlled forms: called with the upper-cased value on every keystroke. */
  onValueChange?: (value: string) => void
}) {
  return (
    <Input
      id={id}
      name={name}
      defaultValue={defaultValue ?? undefined}
      list={COUNTRY_LIST_ID}
      required={required}
      maxLength={2}
      pattern="[A-Za-z]{2}"
      title="Two-letter country code, e.g. SG"
      placeholder="SG"
      autoComplete="country"
      className="uppercase"
      aria-invalid={invalid || undefined}
      onInput={(event) => {
        event.currentTarget.value = event.currentTarget.value.toUpperCase()
        onValueChange?.(event.currentTarget.value)
      }}
    />
  )
}
