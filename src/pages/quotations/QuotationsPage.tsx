import { FileText, Plus, Search, X } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ButtonLink } from '@/components/button-link'
import { Pager } from '@/components/Pager'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { useGraphQL } from '@/features/auth/use-graphql'
import { useCustomerNames } from '@/features/customers/hooks'
import { findQuotationByNumber } from '@/features/quotations/api'
import { QuotationStatusBadge } from '@/features/quotations/components/QuotationStatusBadge'
import { quotationErrorMessage } from '@/features/quotations/errors'
import { useQuotationSearch } from '@/features/quotations/hooks'
import { QUOTATION_STATUS_LABELS } from '@/features/quotations/labels'
import type { QuotationFilter, QuotationStatus } from '@/features/quotations/types'
import { formatDate, formatMoney } from '@/lib/format'

const PAGE_SIZE = 20

function filterFromParams(params: URLSearchParams): QuotationFilter {
  const filter: QuotationFilter = { page: Math.max(1, Number(params.get('page')) || 1), pageSize: PAGE_SIZE }
  const status = params.get('status')
  if (status && status in QUOTATION_STATUS_LABELS) filter.status = status as QuotationStatus
  const customerId = params.get('customerId')
  if (customerId) filter.customerId = customerId
  return filter
}

export function QuotationsPage() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const request = useGraphQL()
  const canCreate = usePermission(PERMISSIONS.quotationCreate)
  const filter = useMemo(() => filterFromParams(params), [params])
  const { data, error, isPending, isFetching } = useQuotationSearch(filter)
  const { data: customers } = useCustomerNames(data?.items.map((q) => q.customerId) ?? [])
  const [lookup, setLookup] = useState<{ busy: boolean; message: string | null }>({ busy: false, message: null })

  async function handleLookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const quoteNumber = String(new FormData(event.currentTarget).get('quoteNumber') ?? '').trim().toUpperCase()
    if (!quoteNumber) return
    setLookup({ busy: true, message: null })
    try {
      const found = await findQuotationByNumber(request, quoteNumber)
      if (found) navigate(`/quotations/${found.id}`)
      else setLookup({ busy: false, message: `No quotation ${quoteNumber} in your organization.` })
    } catch (err) {
      setLookup({ busy: false, message: quotationErrorMessage(err) })
    }
  }

  function setFilter(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    next.delete('page')
    setParams(next)
  }

  function goToPage(page: number) {
    const next = new URLSearchParams(params)
    next.set('page', String(page))
    setParams(next)
  }

  const customerFilterName = filter.customerId ? customers?.[filter.customerId]?.displayName : undefined
  const hasFilters = !!filter.status || !!filter.customerId

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Quotations</h1>
          <p className="text-muted-foreground">Priced offers for customers. A quote is valid for 30 days.</p>
        </div>
        {canCreate && (
          <ButtonLink to={filter.customerId ? `/quotations/new?customerId=${filter.customerId}` : '/quotations/new'}>
            <Plus aria-hidden />
            New quotation
          </ButtonLink>
        )}
      </div>

      <Card>
        <CardContent className="flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-[1fr_auto] lg:grid-cols-[2fr_1fr]">
            <form onSubmit={handleLookup} className="flex gap-2" role="search">
              <Input
                name="quoteNumber"
                placeholder="Quote number (QUO-…)"
                aria-label="Quote number"
                className="uppercase placeholder:normal-case"
              />
              <Button type="submit" variant="secondary" disabled={lookup.busy}>
                <Search aria-hidden />
                Open
              </Button>
            </form>
            <NativeSelect
              aria-label="Status"
              value={filter.status ?? ''}
              onChange={(event) => setFilter('status', event.target.value)}
              className="w-full"
            >
              <NativeSelectOption value="">All statuses</NativeSelectOption>
              {(Object.keys(QUOTATION_STATUS_LABELS) as QuotationStatus[]).map((status) => (
                <NativeSelectOption key={status} value={status}>
                  {QUOTATION_STATUS_LABELS[status]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
          {lookup.message && <p className="text-sm text-destructive">{lookup.message}</p>}
          {hasFilters && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              {filter.customerId && (
                <span className="text-muted-foreground">
                  Customer: <span className="text-foreground">{customerFilterName ?? 'selected customer'}</span>
                </span>
              )}
              <Button variant="ghost" size="sm" onClick={() => setParams(new URLSearchParams())}>
                <X aria-hidden />
                Clear filters
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{quotationErrorMessage(error)}</AlertDescription>
        </Alert>
      ) : (
        <Card className="gap-0 py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Quote</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead className="hidden md:table-cell">Product</TableHead>
                <TableHead className="text-right">Premium</TableHead>
                <TableHead className="hidden lg:table-cell">Cover starts</TableHead>
                <TableHead className="hidden lg:table-cell">Valid until</TableHead>
                <TableHead className="pr-4">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className={isFetching && !isPending ? 'opacity-60' : undefined}>
              {isPending &&
                Array.from({ length: 5 }, (_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={7} className="px-4">
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  </TableRow>
                ))}
              {data?.items.map((quotation) => {
                const revision = quotation.currentRevision
                const customer = customers?.[quotation.customerId]
                return (
                  <TableRow
                    key={quotation.id}
                    className="cursor-pointer"
                    onClick={() => navigate(`/quotations/${quotation.id}`)}
                  >
                    <TableCell className="pl-4">
                      <Link
                        to={`/quotations/${quotation.id}`}
                        className="font-mono text-xs font-medium hover:underline"
                        onClick={(event) => event.stopPropagation()}
                      >
                        {quotation.quoteNumber}
                      </Link>
                      {quotation.currentRevisionNumber > 1 && (
                        <span className="ml-1 text-xs text-muted-foreground">rev {quotation.currentRevisionNumber}</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {customer ? (
                        <span className="font-medium">{customer.displayName}</span>
                      ) : (
                        <span className="font-mono text-xs text-muted-foreground">
                          {quotation.customerId.slice(0, 8)}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {revision.product.productName}
                      <span className="text-muted-foreground"> · {revision.product.planName}</span>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatMoney(revision.premium.totalPremium, revision.premium.currency)}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">{formatDate(revision.period.startDate)}</TableCell>
                    <TableCell className="hidden lg:table-cell">
                      {quotation.status === 'QUOTED' || quotation.status === 'DRAFT' ? formatDate(quotation.expiresAt) : '—'}
                    </TableCell>
                    <TableCell className="pr-4">
                      <QuotationStatusBadge status={quotation.status} expiresAt={quotation.expiresAt} />
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>

          {data && data.items.length === 0 && (
            <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
              <FileText className="size-8 text-muted-foreground" aria-hidden />
              <p className="font-medium">{hasFilters ? 'No quotations match these filters' : 'No quotations yet'}</p>
              <p className="text-sm text-muted-foreground">
                {canCreate
                  ? 'Price a product for a customer with "New quotation".'
                  : 'Quotations made in your organization will appear here.'}
              </p>
            </div>
          )}

          {data && data.totalCount > 0 && (
            <Pager
              page={data.page}
              totalPages={data.totalPages}
              totalCount={data.totalCount}
              noun="quotation"
              onPage={goToPage}
            />
          )}
        </Card>
      )}
    </div>
  )
}
