import type { FormReader } from '@/components/form/form-reader'
import type { PartyAddress, PartyIdentification } from './types'

/** The identification typed in, or null when its fields are all empty. */
export function readIdentification(read: FormReader, prefix: string): PartyIdentification | null {
  const type = read.upper(`${prefix}.type`)
  const number = read.text(`${prefix}.number`)
  const issuingCountry = read.upper(`${prefix}.issuingCountry`)
  if (!type && !number && !issuingCountry) return null
  return { type: type ?? '', number: number ?? '', issuingCountry }
}

/** The address typed in, or null when its fields are all empty. */
export function readAddress(read: FormReader, prefix: string): PartyAddress | null {
  const fields = ['line1', 'line2', 'city', 'state', 'postalCode', 'countryCode'] as const
  if (!fields.some((f) => read.text(`${prefix}.${f}`))) return null
  return {
    line1: read.text(`${prefix}.line1`) ?? '',
    line2: read.text(`${prefix}.line2`),
    city: read.text(`${prefix}.city`) ?? '',
    state: read.text(`${prefix}.state`),
    postalCode: read.text(`${prefix}.postalCode`),
    countryCode: read.upper(`${prefix}.countryCode`) ?? '',
  }
}
