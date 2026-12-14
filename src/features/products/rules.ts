import type { ProductVersion, ProductVersionStatus } from './types'

/** Draft, pending approval or approved: a product has at most one such version at a time. */
export function isUnreleased(status: ProductVersionStatus): boolean {
  return status === 'DRAFT' || status === 'PENDING_APPROVAL' || status === 'APPROVED'
}

/** Only a draft can be changed; released terms change through a new version. */
export function isEditable(version: Pick<ProductVersion, 'status'>): boolean {
  return version.status === 'DRAFT'
}
