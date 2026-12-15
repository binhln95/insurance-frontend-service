/** True once a quote's validity has run out (the service marks it EXPIRED only when it is touched). */
export function isExpired(expiresAt: string): boolean {
  return new Date(expiresAt).getTime() <= Date.now()
}

/** Whole days left until `expiresAt`, rounded up. */
export function daysUntil(expiresAt: string): number {
  return Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 86_400_000)
}
