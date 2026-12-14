import { ArrowLeft, CircleAlert, ClipboardList, Info, Package } from 'lucide-react'
import { useNavigate, useParams } from 'react-router'
import { ButtonLink } from '@/components/button-link'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { EligibilitySection } from '@/features/products/components/EligibilitySection'
import { PlansSection } from '@/features/products/components/PlansSection'
import { ProductAuditTrail } from '@/features/products/components/ProductAuditTrail'
import { VersionLifecycleActions } from '@/features/products/components/VersionLifecycleActions'
import { VersionStatusBadge } from '@/features/products/components/VersionStatusBadge'
import { VersionTermsSection } from '@/features/products/components/VersionTermsSection'
import { productErrorMessage } from '@/features/products/errors'
import { useProduct, useProductVersion } from '@/features/products/hooks'
import { LINE_OF_BUSINESS_LABELS, VERSION_STATUS_LABELS } from '@/features/products/labels'
import { isEditable } from '@/features/products/rules'
import type { ProductVersion } from '@/features/products/types'
import { formatDate, formatDateTime, todayLocalDate } from '@/lib/format'

export function ProductVersionPage() {
  const { productId = '', versionId = '' } = useParams()
  const { data: version, error, isPending } = useProductVersion(versionId)
  const canUpdate = usePermission(PERMISSIONS.productUpdate)
  const canReadAudit = usePermission(PERMISSIONS.auditRead)

  const backLink = (
    <ButtonLink to={`/products/${productId}`} variant="ghost" size="sm" className="-ml-2 w-fit">
      <ArrowLeft aria-hidden />
      {version?.product.name ?? 'Product'}
    </ButtonLink>
  )

  if (isPending) {
    return (
      <div className="flex flex-col gap-6">
        {backLink}
        <Skeleton className="h-10 w-80" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (error || !version || version.productId !== productId) {
    return (
      <div className="flex flex-col gap-6">
        {backLink}
        <Alert variant="destructive">
          <CircleAlert aria-hidden />
          <AlertTitle>{error ? 'Could not load this version' : 'Version not found'}</AlertTitle>
          <AlertDescription>
            {error ? productErrorMessage(error) : 'It does not exist for this product, or the link is wrong.'}
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  const editable = canUpdate && isEditable(version)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        {backLink}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex size-12 items-center justify-center rounded-lg bg-primary/10 text-primary dark:bg-primary/30 dark:text-primary-foreground">
              <Package className="size-6" aria-hidden />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-tight">
                  {version.product.name}{' '}
                  <span className="font-normal text-muted-foreground">v{version.versionNumber}</span>
                </h1>
                <VersionStatusBadge status={version.status} />
              </div>
              <p className="text-sm text-muted-foreground">
                <span className="font-mono">{version.product.code}</span> ·{' '}
                {LINE_OF_BUSINESS_LABELS[version.product.lineOfBusiness]} · {version.currency}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <VersionSwitcher productId={productId} versionId={version.id} />
            <VersionLifecycleActions version={version} />
          </div>
        </div>
      </div>

      <StatusNotice version={version} canEdit={canUpdate} />

      <Tabs defaultValue="configuration">
        <TabsList>
          <TabsTrigger value="configuration">Configuration</TabsTrigger>
          {canReadAudit && <TabsTrigger value="history">History</TabsTrigger>}
        </TabsList>
        <TabsContent value="configuration" className="mt-4 flex flex-col gap-6">
          <VersionTermsSection version={version} editable={editable} />
          <PlansSection version={version} editable={editable} />
          <EligibilitySection version={version} editable={editable} />
        </TabsContent>
        {canReadAudit && (
          <TabsContent value="history" className="mt-4">
            <ProductAuditTrail productId={productId} versionId={version.id} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  )
}

/** Jumps to another version of the same product. */
function VersionSwitcher({ productId, versionId }: { productId: string; versionId: string }) {
  const navigate = useNavigate()
  const { data: product } = useProduct(productId)
  if (!product || product.versions.length < 2) return null
  return (
    <NativeSelect
      aria-label="Version"
      value={versionId}
      onChange={(event) => navigate(`/products/${productId}/versions/${event.target.value}`)}
    >
      {product.versions.map((v) => (
        <NativeSelectOption key={v.id} value={v.id}>
          Version {v.versionNumber} · {VERSION_STATUS_LABELS[v.status]}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  )
}

/** What the status means for this version, and what is left to do. */
function StatusNotice({ version, canEdit }: { version: ProductVersion; canEdit: boolean }) {
  const today = todayLocalDate()

  switch (version.status) {
    case 'DRAFT':
      return (
        <>
          {version.statusReason && (
            <Alert variant="destructive">
              <CircleAlert aria-hidden />
              <AlertTitle>Rejected {formatDateTime(version.statusChangedAt)}</AlertTitle>
              <AlertDescription>
                “{version.statusReason}”. Change what is needed, then submit it again.
              </AlertDescription>
            </Alert>
          )}
          {version.validationProblems.length > 0 ? (
            <Alert>
              <ClipboardList aria-hidden />
              <AlertTitle>To complete before submitting for approval</AlertTitle>
              <AlertDescription>
                <ul className="list-disc pl-4">
                  {version.validationProblems.map((problem) => (
                    <li key={problem}>{problem}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          ) : (
            <Alert>
              <Info aria-hidden />
              <AlertTitle>Ready to submit</AlertTitle>
              <AlertDescription>
                The draft is complete. {canEdit ? 'Keep editing, or submit it for approval.' : ''}
              </AlertDescription>
            </Alert>
          )}
        </>
      )
    case 'PENDING_APPROVAL':
      return (
        <Alert>
          <Info aria-hidden />
          <AlertTitle>Waiting for approval</AlertTitle>
          <AlertDescription>
            Submitted {formatDateTime(version.submittedAt)}. Its terms are frozen until it is approved or rejected.
          </AlertDescription>
        </Alert>
      )
    case 'APPROVED':
      return (
        <Alert>
          <Info aria-hidden />
          <AlertTitle>Approved, not on sale yet</AlertTitle>
          <AlertDescription>
            Publish it to sell it from {formatDate(version.effectiveFrom)}. To change its terms, retire it and create a new version.
          </AlertDescription>
        </Alert>
      )
    case 'ACTIVE': {
      const notStarted = !!version.effectiveFrom && version.effectiveFrom > today
      const ended = !!version.effectiveTo && version.effectiveTo <= today
      if (!notStarted && !ended) return null
      return (
        <Alert>
          <Info aria-hidden />
          <AlertTitle>{notStarted ? `On sale from ${formatDate(version.effectiveFrom)}` : 'Sales have ended'}</AlertTitle>
          <AlertDescription>
            {notStarted
              ? 'Published, but its sales window has not started yet.'
              : `Its sales window ended on ${formatDate(version.effectiveTo)}, usually because a newer version took over. Policies issued under it keep these terms.`}
          </AlertDescription>
        </Alert>
      )
    }
    case 'SUSPENDED':
    case 'RETIRED':
      return (
        <Alert>
          <Info aria-hidden />
          <AlertTitle>
            {version.status === 'SUSPENDED' ? 'Suspended' : 'Retired'} {formatDateTime(version.statusChangedAt)}
          </AlertTitle>
          <AlertDescription>
            {version.statusReason ? `Reason: ${version.statusReason}. ` : ''}
            {version.status === 'SUSPENDED'
              ? 'Not on sale until it is reactivated. Issued policies are not affected.'
              : 'No longer offered for new business. Policies issued under it keep these terms.'}
          </AlertDescription>
        </Alert>
      )
  }
}
