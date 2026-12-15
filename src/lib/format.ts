export function formatDate(value: string | null | undefined): string {
  if (!value) return '—'
  const format = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })
  // A DateTime: its date in the browser's time zone.
  if (value.includes('T')) return format.format(new Date(value))
  // LocalDate has no time zone: format it as a calendar date, not as a UTC instant.
  const [year, month, day] = value.split('-').map(Number)
  return format.format(new Date(year!, month! - 1, day!))
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(value),
  )
}

/** A money amount in a currency (ISO 4217), e.g. "US$100,000.00". */
export function formatMoney(value: number | null | undefined, currency: string): string {
  if (value == null) return '—'
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(value)
  } catch {
    return `${currency} ${value.toLocaleString()}`
  }
}

/** Today as a LocalDate ("2026-12-14"), in the browser's time zone. */
export function todayLocalDate(): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}
