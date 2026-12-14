import { EnumOptions, FormField } from '@/components/form/fields'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { CountryInput } from '@/components/form/country'
import { ADDRESS_TYPE_LABELS } from '../labels'
import type { Address, AddressType } from '../types'

export { EnumOptions, FormField } from '@/components/form/fields'
export { CountryInput, CountryList } from '@/components/form/country'

/**
 * The fields of an address. Inputs are named `${name}.line1`, …; `errors` uses the server's
 * property paths, so pass the path prefix the mutation uses (e.g. "address." or "addresses[0].").
 */
export function AddressFields({
  name,
  errorPrefix,
  errors,
  defaultValue,
  defaultType = 'RESIDENTIAL',
  required = true,
}: {
  name: string
  errorPrefix: string
  errors: Record<string, string>
  defaultValue?: Address | null
  defaultType?: AddressType
  required?: boolean
}) {
  const id = (field: string) => `${name}-${field}`
  const error = (field: string) => errors[`${errorPrefix}${field}`.toLowerCase()]

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <FormField id={id('type')} label="Address type" error={error('type')}>
        <NativeSelect
          id={id('type')}
          name={`${name}.type`}
          defaultValue={defaultValue?.type ?? defaultType}
          className="w-full"
        >
          <EnumOptions labels={ADDRESS_TYPE_LABELS} />
        </NativeSelect>
      </FormField>
      <div className="hidden sm:block" />
      <FormField id={id('line1')} label="Address line 1" error={error('line1')}>
        <Input
          id={id('line1')}
          name={`${name}.line1`}
          defaultValue={defaultValue?.line1}
          required={required}
          autoComplete="address-line1"
          aria-invalid={!!error('line1') || undefined}
        />
      </FormField>
      <FormField id={id('line2')} label="Address line 2" optional error={error('line2')}>
        <Input
          id={id('line2')}
          name={`${name}.line2`}
          defaultValue={defaultValue?.line2 ?? undefined}
          autoComplete="address-line2"
        />
      </FormField>
      <FormField id={id('city')} label="City" error={error('city')}>
        <Input
          id={id('city')}
          name={`${name}.city`}
          defaultValue={defaultValue?.city}
          required={required}
          autoComplete="address-level2"
          aria-invalid={!!error('city') || undefined}
        />
      </FormField>
      <FormField id={id('region')} label="State / region" optional error={error('region')}>
        <Input
          id={id('region')}
          name={`${name}.region`}
          defaultValue={defaultValue?.region ?? undefined}
          autoComplete="address-level1"
        />
      </FormField>
      <FormField id={id('postalCode')} label="Postal code" optional error={error('postalCode')}>
        <Input
          id={id('postalCode')}
          name={`${name}.postalCode`}
          defaultValue={defaultValue?.postalCode ?? undefined}
          autoComplete="postal-code"
        />
      </FormField>
      <FormField id={id('countryCode')} label="Country" error={error('countryCode')}>
        <CountryInput
          id={id('countryCode')}
          name={`${name}.countryCode`}
          defaultValue={defaultValue?.countryCode}
          required={required}
          invalid={!!error('countryCode')}
        />
      </FormField>
    </div>
  )
}
