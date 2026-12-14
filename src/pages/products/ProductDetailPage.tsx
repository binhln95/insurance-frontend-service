import { ArrowLeft, CircleAlert, CopyPlus, Package, Pencil } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { ButtonLink } from '@/components/button-link'
import { FormField } from '@/components/form/fields'
import { formReader } from '@/components/form/form-reader'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { FormDialog } from '@/features/products/components/dialogs'
import { ProductAuditTrail } from '@/features/products/components/ProductAuditTrail'
import { VersionStatusBadge } from '@/features/products/components/VersionStatusBadge'
import { productErrorMessage } from '@/features/products/errors'
import { useProduct, useUpdateProductDetails, useVersionMutation } from '@/features/products/hooks'
import { CHANNEL_LABELS, LINE_OF_BUSINESS_LABELS, VERSION_STATUS_LABELS } from '@/features/products/labels'
import { isUnreleased } from '@/features/products/rules'
import type { Product } from '@/features/products/types'
import { formatDate } from '@/lib/format'

function BackLink() {
  return (
    <ButtonLink to="/products" variant="ghost" size="sm" className="-ml-2 w-fit">
      <ArrowLeft aria-hidden />
      Products
    </ButtonLink>
  )
}

export function ProductDetailPage() {
  const { productId = '' } = useParams()
  const { data: product, error, isPending } = useProduct(productId)
  const canReadAudit = usePermission(PERMISSIONS.auditRead)

  if (isPending) {
    return (
      <div className="flex flex-col gap-6">
        <BackLink />
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-48 w-full" />
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="flex flex-col gap-6">
        <BackLink />
        <Alert variant="destructive">
          <CircleAlert aria-hidden />
          <AlertTitle>{error ? 'Could not load this product' : 'Product not found'}</AlertTitle>
          <AlertDescription>
            {error ? productErrorMessage(error) : 'It does not exist in your organization, or the link is wrong.'}
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  const versionNumbers = Object.fromEntries(product.versions.map((v) => [v.id, v.versionNumber]))

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <BackLink />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex size-12 items-center justify-center rounded-lg bg-primary/10 text-primary dark:bg-primary/30 dark:text-primary-foreground">
              <Package className="size-6" aria-hidden />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-tight">{product.name}</h1>
                {product.sellableVersion ? (
                  <Badge variant="secondary">On sale: v{product.sellableVersion.versionNumber}</Badge>
                ) : (
                  <Badge variant="outline" className="text-muted-foreground">Not on sale</Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                <span className="font-mono">{product.code}</span> · {LINE_OF_BUSINESS_LABELS[product.lineOfBusiness]}
              </p>
            </div>
          </div>
          <NewVersionAction product={product} />
        </div>
      </div>

      <Tabs defaultValue="versions">
        <TabsList>
          <TabsTrigger value="versions">
            Versions
            <span className="text-muted-foreground">{product.versions.length}</span>
          </TabsTrigger>
          {canReadAudit && <TabsTrigger value="history">History</TabsTrigger>}
        </TabsList>
        <TabsContent value="versions" className="mt-4 flex flex-col gap-6">
          <DetailsSection product={product} />
          <VersionsSection product={product} />
        </TabsContent>
        {canReadAudit && (
          <TabsContent value="history" className="mt-4">
            <ProductAuditTrail productId={product.id} versionNumbers={versionNumbers} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  )
}

/** Starts a new draft copied from an existing version; only one version may be in progress at a time. */
function NewVersionAction({ product }: { product: Product }) {
  const navigate = useNavigate()
  const canUpdate = usePermission(PERMISSIONS.productUpdate)
  const createVersion = useVersionMutation('createProductVersion')
  const [open, setOpen] = useState(false)
  if (!canUpdate) return null

  const inProgress = product.versions.find((v) => isUnreleased(v.status))
  const button = (
    <Button onClick={() => setOpen(true)} disabled={!!inProgress}>
      <CopyPlus aria-hidden />
      New version
    </Button>
  )

  return (
    <>
      {inProgress ? (
        <Tooltip>
          <TooltipTrigger render={<span tabIndex={0} />}>{button}</TooltipTrigger>
          <TooltipContent>
            Version {inProgress.versionNumber} is still in progress. Release or retire it first.
          </TooltipContent>
        </Tooltip>
      ) : (
        button
      )}
      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title="New version"
        description="The new draft starts as a copy of the version you choose: change what is different, then submit it for approval. Policies keep the version they were issued under."
        submitLabel="Create draft"
        onSubmit={async (form) => {
          const f = formReader(form)
          const basedOn = f.text('basedOn')
          const version = await createVersion.mutateAsync({
            productId: product.id,
            // The server copies the latest version by default. Name the source only when it is an
            // older one: the product service fails to copy a version it is given by id (EF Core
            // tracking issue in CreateProductVersionCommandHandler).
            basedOnVersionId: basedOn === product.versions[0]?.id ? null : basedOn,
            changeNotes: f.text('changeNotes'),
          })
          toast.success(`Version ${version.versionNumber} created as a draft.`)
          navigate(`/products/${product.id}/versions/${version.id}`)
        }}
      >
        {(errors) => (
          <div className="grid gap-4">
            <FormField id="basedOn" label="Copy from" error={errors.basedonversionid}>
              <NativeSelect id="basedOn" name="basedOn" defaultValue={product.versions[0]?.id} className="w-full">
                {product.versions.map((v) => (
                  <NativeSelectOption key={v.id} value={v.id}>
                    Version {v.versionNumber} ({VERSION_STATUS_LABELS[v.status].toLowerCase()})
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>
            <FormField id="changeNotes" label="What changes" optional error={errors.changenotes}>
              <Textarea id="changeNotes" name="changeNotes" rows={3} maxLength={2000} placeholder="e.g. Annual limit raised to USD 150,000." />
            </FormField>
          </div>
        )}
      </FormDialog>
    </>
  )
}

function DetailsSection({ product }: { product: Product }) {
  const canUpdate = usePermission(PERMISSIONS.productUpdate)
  const update = useUpdateProductDetails()
  const [open, setOpen] = useState(false)

  const rows: [string, string | null][] = [
    ['Description', product.description],
    ['Target market', product.targetMarket],
    ['Issuing insurer', product.issuingInsurer],
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle>Details</CardTitle>
        <CardDescription>Shared by every version. The code and line of business never change.</CardDescription>
        {canUpdate && (
          <CardAction>
            <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
              <Pencil aria-hidden />
              Edit
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-3">
          {rows.map(([label, value]) => (
            <div key={label} className={label === 'Description' ? 'sm:col-span-3' : undefined}>
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="mt-1 text-sm font-medium whitespace-pre-line">{value ?? '—'}</dd>
            </div>
          ))}
        </dl>
      </CardContent>

      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title="Edit product details"
        submitLabel="Save"
        wide
        onSubmit={async (form) => {
          const f = formReader(form)
          await update.mutateAsync({
            productId: product.id,
            name: f.required('name'),
            description: f.text('description'),
            targetMarket: f.text('targetMarket'),
            issuingInsurer: f.text('issuingInsurer'),
          })
          toast.success('Product details saved.')
        }}
      >
        {(errors) => (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <FormField id="edit-name" label="Name" error={errors.name}>
                <Input id="edit-name" name="name" defaultValue={product.name} required maxLength={200} />
              </FormField>
            </div>
            <div className="sm:col-span-2">
              <FormField id="edit-description" label="Description" optional error={errors.description}>
                <Textarea id="edit-description" name="description" defaultValue={product.description ?? ''} rows={4} maxLength={4000} />
              </FormField>
            </div>
            <FormField id="edit-targetMarket" label="Target market" optional error={errors.targetmarket}>
              <Input id="edit-targetMarket" name="targetMarket" defaultValue={product.targetMarket ?? ''} maxLength={500} />
            </FormField>
            <FormField id="edit-issuingInsurer" label="Issuing insurer" optional error={errors.issuinginsurer}>
              <Input id="edit-issuingInsurer" name="issuingInsurer" defaultValue={product.issuingInsurer ?? ''} maxLength={200} />
            </FormField>
          </div>
        )}
      </FormDialog>
    </Card>
  )
}

function VersionsSection({ product }: { product: Product }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Versions</CardTitle>
        <CardDescription>
          Newest first. Each version is a traceable set of terms; released versions are never changed in place.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="divide-y rounded-lg border">
          {product.versions.map((version) => (
            <li key={version.id}>
              <Link
                to={`/products/${product.id}/versions/${version.id}`}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 hover:bg-muted/50"
              >
                <span className="w-10 font-medium">v{version.versionNumber}</span>
                <VersionStatusBadge status={version.status} />
                {product.sellableVersion?.id === version.id && <Badge variant="secondary">On sale</Badge>}
                <span className="text-sm text-muted-foreground">
                  {version.effectiveFrom
                    ? `${formatDate(version.effectiveFrom)} – ${version.effectiveTo ? formatDate(version.effectiveTo) : 'open-ended'}`
                    : 'No dates yet'}
                </span>
                <span className="hidden text-sm text-muted-foreground md:inline">
                  {version.distributionChannels.map((c) => CHANNEL_LABELS[c]).join(', ') || 'No channels yet'}
                </span>
                {version.changeNotes && (
                  <span className="w-full truncate text-sm text-muted-foreground sm:ml-14">{version.changeNotes}</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
