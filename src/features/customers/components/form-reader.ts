import { formReader as baseFormReader } from '@/components/form/form-reader'
import type { AddressInput, AddressType } from '../types'

/** The shared form reader, plus the customer address fields. */
export function formReader(form: HTMLFormElement) {
  const base = baseFormReader(form)
  const { text } = base
  return {
    ...base,
    address: (name: string): AddressInput => ({
      type: (text(`${name}.type`) ?? 'OTHER') as AddressType,
      line1: text(`${name}.line1`) ?? '',
      line2: text(`${name}.line2`),
      city: text(`${name}.city`) ?? '',
      region: text(`${name}.region`),
      postalCode: text(`${name}.postalCode`),
      countryCode: text(`${name}.countryCode`)?.toUpperCase() ?? '',
    }),
    /** True when any of the address's text fields was filled in. */
    hasAddress: (name: string): boolean =>
      ['line1', 'line2', 'city', 'region', 'postalCode', 'countryCode'].some((field) =>
        text(`${name}.${field}`),
      ),
  }
}
