import { ChevronLeft, ChevronRight, Package, Plus, Search, Store, X } from 'lucide-react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ButtonLink } from '@/components/button-link'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { VersionStatusBadge } from '@/features/products/components/VersionStatusBadge'
import { productErrorMessage } from '@/features/products/errors'
import { useAvailableProducts, useProductSearch } from '@/features/products/hooks'
import { CHANNEL_LABELS, LINE_OF_BUSINESS_LABELS } from '@/features/products/labels'
import type {
  DistributionChannel,
  LineOfBusiness,
  ProductSearch,
  ProductSummary,
  SellableSearch,
} from '@/features/products/types'
import { formatDate, formatMoney, todayLocalDate } from '@/lib/format'

const PAGE_SIZE = 20

function lineFromParams(params: URLSearchParams): LineOfBusiness | undefined {
  const value = params.get('line')
  return value && value in LINE_OF_BUSINESS_LABELS ? (value as LineOfBusiness) : undefined
}

function searchFromParams(params: URLSearchParams): ProductSearch {
  return {
    name: params.get('name')?.trim() || undefined,
    lineOfBusiness: lineFromParams(params),
    page: Math.max(1, Number(params.get('page')) || 1),
    pageSize: PAGE_SIZE,
  }
}

function sellableFromParams(params: URLSearchParams): SellableSearch {
  const channel = params.get('channel')
  return {
    lineOfBusiness: lineFromParams(params),
    channel: channel && channel in CHANNEL_LABELS ? (channel as DistributionChannel) : undefined,
    asOf: params.get('asOf') || undefined,
  }
}

function latestVersion(product: ProductSummary) {
  return product.versions.find((v) => v.versionNumber === product.latestVersionNumber)
}

export function ProductsPage() {
  const [params, setParams] = useSearchParams()
  const view = params.get('view') === 'sale' ? 'sale' : 'all'
  const canCreate = usePermission(PERMISSIONS.productCreate)

  function setView(next: string) {
    const kept = new URLSearchParams()
    const line = params.get('line')
    if (line) kept.set('line', line)
    if (next === 'sale') kept.set('view', 'sale')
    setParams(kept)
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const next = new URLSearchParams()
    if (view === 'sale') next.set('view', 'sale')
    for (const [key, value] of form.entries()) {
      if (typeof value === 'string' && value.trim()) next.set(key, value.trim())
    }
    setParams(next) // a new search starts on page 1
  }

  const hasFilters = ['name', 'line', 'channel', 'asOf'].some((key) => params.get(key))

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Products</h1>
          <p className="text-muted-foreground">
            The insurance offerings your organization designs, approves and sells.
          </p>
        </div>
        {canCreate && (
          <ButtonLink to="/products/new">
            <Plus aria-hidden />
            New product
          </ButtonLink>
        )}
      </div>

      <Tabs value={view} onValueChange={setView}>
        <TabsList>
          <TabsTrigger value="all">
            <Package aria-hidden />
            All products
          </TabsTrigger>
          <TabsTrigger value="sale">
            <Store aria-hidden />
            On sale
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <Card>
        <CardContent>
          <form
            key={params.toString()}
            onSubmit={handleSearch}
            role="search"
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto]"
          >
            {view === 'all' ? (
              <Input
                name="name"
                defaultValue={params.get('name') ?? ''}
                placeholder="Product name"
                aria-label="Product name"
                className="sm:col-span-2 lg:col-span-1"
              />
            ) : (
              <Input
                name="asOf"
                type="date"
                defaultValue={params.get('asOf') ?? todayLocalDate()}
                aria-label="On sale on"
                title="On sale on"
                className="sm:col-span-2 lg:col-span-1"
              />
            )}
            <NativeSelect
              name="line"
              defaultValue={params.get('line') ?? ''}
              aria-label="Line of business"
              className="w-full"
            >
              <NativeSelectOption value="">All lines</NativeSelectOption>
              {(Object.keys(LINE_OF_BUSINESS_LABELS) as LineOfBusiness[]).map((line) => (
                <NativeSelectOption key={line} value={line}>
                  {LINE_OF_BUSINESS_LABELS[line]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            {view === 'sale' ? (
              <NativeSelect
                name="channel"
                defaultValue={params.get('channel') ?? ''}
                aria-label="Channel"
                className="w-full"
              >
                <NativeSelectOption value="">All channels</NativeSelectOption>
                {(Object.keys(CHANNEL_LABELS) as DistributionChannel[]).map((channel) => (
                  <NativeSelectOption key={channel} value={channel}>
                    {CHANNEL_LABELS[channel]}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            ) : (
              <div className="hidden lg:block" />
            )}
            <div className="flex gap-2 sm:col-span-2 lg:col-span-1">
              <Button type="submit" className="flex-1">
                <Search aria-hidden />
                Search
              </Button>
              {hasFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Clear filters"
                  onClick={() => setParams(view === 'sale' ? new URLSearchParams('view=sale') : new URLSearchParams())}
                >
                  <X aria-hidden />
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      {view === 'all' ? (
        <CatalogTable search={searchFromParams(params)} hasFilters={hasFilters} canCreate={canCreate} />
      ) : (
        <OnSaleTable search={sellableFromParams(params)} />
      )}
    </div>
  )
}

function CatalogTable({
  search,
  hasFilters,
  canCreate,
}: {
  search: ProductSearch
  hasFilters: boolean
  canCreate: boolean
}) {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const { data, error, isPending, isFetching } = useProductSearch(search)

  function goToPage(page: number) {
    const next = new URLSearchParams(params)
    next.set('page', String(page))
    setParams(next)
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{productErrorMessage(error)}</AlertDescription>
      </Alert>
    )
  }

  return (
    <Card className="gap-0 py-0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-4">Product</TableHead>
            <TableHead>Code</TableHead>
            <TableHead className="hidden md:table-cell">Line</TableHead>
            <TableHead>Latest version</TableHead>
            <TableHead className="pr-4">On sale</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className={isFetching && !isPending ? 'opacity-60' : undefined}>
          {isPending &&
            Array.from({ length: 4 }, (_, i) => (
              <TableRow key={i}>
                <TableCell colSpan={5} className="px-4">
                  <Skeleton className="h-5 w-full" />
                </TableCell>
              </TableRow>
            ))}
          {data?.items.map((product) => {
            const latest = latestVersion(product)
            return (
              <TableRow
                key={product.id}
                className="cursor-pointer"
                onClick={() => navigate(`/products/${product.id}`)}
              >
                <TableCell className="pl-4">
                  <Link
                    to={`/products/${product.id}`}
                    className="flex items-center gap-2 font-medium hover:underline"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <Package className="size-4 text-muted-foreground" aria-hidden />
                    {product.name}
                  </Link>
                </TableCell>
                <TableCell className="font-mono text-xs">{product.code}</TableCell>
                <TableCell className="hidden md:table-cell">
                  {LINE_OF_BUSINESS_LABELS[product.lineOfBusiness]}
                </TableCell>
                <TableCell>
                  {latest ? (
                    <span className="flex items-center gap-2">
                      <span className="text-sm">v{latest.versionNumber}</span>
                      <VersionStatusBadge status={latest.status} />
                    </span>
                  ) : (
                    '—'
                  )}
                </TableCell>
                <TableCell className="pr-4">
                  {product.sellableVersion ? (
                    <Badge variant="secondary">v{product.sellableVersion.versionNumber}</Badge>
                  ) : (
                    <span className="text-sm text-muted-foreground">Not on sale</span>
                  )}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>

      {data && data.items.length === 0 && (
        <EmptyState
          title={hasFilters ? 'No products match this search' : 'No products yet'}
          hint={
            hasFilters
              ? 'Try another name or line of business.'
              : canCreate
                ? 'Design the first one with "New product".'
                : 'Products created in your organization will appear here.'
          }
        />
      )}

      {data && data.totalCount > 0 && (
        <div className="flex items-center justify-between gap-4 border-t px-4 py-3 text-sm">
          <span className="text-muted-foreground">
            {data.totalCount} product{data.totalCount === 1 ? '' : 's'} · page {data.page} of{' '}
            {Math.max(1, data.totalPages)}
          </span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={!data.hasPreviousPage} onClick={() => goToPage(data.page - 1)}>
              <ChevronLeft aria-hidden />
              Previous
            </Button>
            <Button variant="outline" size="sm" disabled={!data.hasNextPage} onClick={() => goToPage(data.page + 1)}>
              Next
              <ChevronRight aria-hidden />
            </Button>
          </div>
        </div>
      )}
    </Card>
  )
}

/** What a sales channel would see: products with a version on sale on the date, through the channel. */
function OnSaleTable({ search }: { search: SellableSearch }) {
  const navigate = useNavigate()
  const { data, error, isPending, isFetching } = useAvailableProducts(search)

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{productErrorMessage(error)}</AlertDescription>
      </Alert>
    )
  }

  return (
    <Card className="gap-0 py-0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-4">Product</TableHead>
            <TableHead>Version</TableHead>
            <TableHead className="hidden md:table-cell">On sale</TableHead>
            <TableHead className="hidden lg:table-cell">Channels</TableHead>
            <TableHead className="pr-4">Plans</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className={isFetching && !isPending ? 'opacity-60' : undefined}>
          {isPending &&
            Array.from({ length: 3 }, (_, i) => (
              <TableRow key={i}>
                <TableCell colSpan={5} className="px-4">
                  <Skeleton className="h-5 w-full" />
                </TableCell>
              </TableRow>
            ))}
          {data?.map(({ product, version }) => (
            <TableRow
              key={version.id}
              className="cursor-pointer align-top"
              onClick={() => navigate(`/products/${product.id}/versions/${version.id}`)}
            >
              <TableCell className="pl-4">
                <Link
                  to={`/products/${product.id}/versions/${version.id}`}
                  className="font-medium hover:underline"
                  onClick={(event) => event.stopPropagation()}
                >
                  {product.name}
                </Link>
                <div className="text-xs text-muted-foreground">
                  <span className="font-mono">{product.code}</span> · {LINE_OF_BUSINESS_LABELS[product.lineOfBusiness]}
                </div>
              </TableCell>
              <TableCell>v{version.versionNumber}</TableCell>
              <TableCell className="hidden text-sm md:table-cell">
                {formatDate(version.effectiveFrom)} – {version.effectiveTo ? formatDate(version.effectiveTo) : 'open-ended'}
              </TableCell>
              <TableCell className="hidden lg:table-cell">
                <div className="flex flex-wrap gap-1">
                  {version.distributionChannels.map((channel) => (
                    <Badge key={channel} variant="outline" className="font-normal">
                      {CHANNEL_LABELS[channel]}
                    </Badge>
                  ))}
                </div>
              </TableCell>
              <TableCell className="pr-4 text-sm">
                <ul className="flex flex-col gap-0.5">
                  {version.plans.map((plan) => (
                    <li key={plan.id}>
                      {plan.name}
                      {plan.annualLimit != null && (
                        <span className="text-muted-foreground"> · up to {formatMoney(plan.annualLimit, version.currency)}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {data && data.length === 0 && (
        <EmptyState
          title="Nothing on sale"
          hint="No active version is on sale on this date through this channel. Publish an approved version to start selling it."
        />
      )}
    </Card>
  )
}

function EmptyState({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
      <Package className="size-8 text-muted-foreground" aria-hidden />
      <p className="font-medium">{title}</p>
      <p className="max-w-md text-sm text-muted-foreground">{hint}</p>
    </div>
  )
}
