import { FormField } from '@/components/form/fields'
import { CountryInput } from '@/components/form/country'
import { Input } from '@/components/ui/input'
import { IDENTIFICATION_TYPES } from '../labels'
import type { PartyAddress, PartyIdentification } from '../types'

const ID_TYPES_LIST = 'identification-types'

/** Identification type, number and issuing country, named `${prefix}.type` etc. All or nothing. */
export function IdentificationFields({
  prefix,
  value,
  errors,
  errorPrefix,
}: {
  prefix: string
  value: PartyIdentification | null
  errors: Record<string, string>
  errorPrefix: string
}) {
  const err = (field: string) =>
    errors[`${errorPrefix ? `${errorPrefix}.` : ''}identification.${field}`.toLowerCase()]
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <datalist id={ID_TYPES_LIST}>
        {IDENTIFICATION_TYPES.map((type) => (
          <option key={type} value={type} />
        ))}
      </datalist>
      <FormField id={`${prefix}.type`} label="ID type" error={err('type')}>
        <Input
          id={`${prefix}.type`}
          name={`${prefix}.type`}
          list={ID_TYPES_LIST}
          defaultValue={value?.type}
          placeholder="NATIONAL_ID"
          className="uppercase placeholder:normal-case"
        />
      </FormField>
      <FormField id={`${prefix}.number`} label="ID number" error={err('number')}>
        <Input id={`${prefix}.number`} name={`${prefix}.number`} defaultValue={value?.number} autoComplete="off" />
      </FormField>
      <FormField id={`${prefix}.issuingCountry`} label="Issued by" optional error={err('issuingCountry')}>
        <CountryInput id={`${prefix}.issuingCountry`} name={`${prefix}.issuingCountry`} defaultValue={value?.issuingCountry} />
      </FormField>
    </div>
  )
}

export function AddressFields({
  prefix,
  value,
  errors,
}: {
  prefix: string
  value: PartyAddress | null
  errors: Record<string, string>
}) {
  const err = (field: string) => errors[`${prefix}.${field}`.toLowerCase()]
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <FormField id={`${prefix}.line1`} label="Address line 1" error={err('line1')}>
        <Input id={`${prefix}.line1`} name={`${prefix}.line1`} defaultValue={value?.line1} autoComplete="address-line1" />
      </FormField>
      <FormField id={`${prefix}.line2`} label="Address line 2" optional>
        <Input id={`${prefix}.line2`} name={`${prefix}.line2`} defaultValue={value?.line2 ?? ''} autoComplete="address-line2" />
      </FormField>
      <FormField id={`${prefix}.city`} label="City" error={err('city')}>
        <Input id={`${prefix}.city`} name={`${prefix}.city`} defaultValue={value?.city} autoComplete="address-level2" />
      </FormField>
      <FormField id={`${prefix}.state`} label="State / region" optional>
        <Input id={`${prefix}.state`} name={`${prefix}.state`} defaultValue={value?.state ?? ''} />
      </FormField>
      <FormField id={`${prefix}.postalCode`} label="Postal code" optional>
        <Input id={`${prefix}.postalCode`} name={`${prefix}.postalCode`} defaultValue={value?.postalCode ?? ''} autoComplete="postal-code" />
      </FormField>
      <FormField id={`${prefix}.countryCode`} label="Country" error={err('countryCode')}>
        <CountryInput id={`${prefix}.countryCode`} name={`${prefix}.countryCode`} defaultValue={value?.countryCode} />
      </FormField>
    </div>
  )
}
