import { FileSignature, Search, X } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Pager } from '@/components/Pager'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { findApplicationByNumber } from '@/features/applications/api'
import { ApplicationStatusBadge } from '@/features/applications/components/ApplicationStatusBadge'
import { useApplicationSearch } from '@/features/applications/hooks'
import { APPLICATION_STATUS_LABELS } from '@/features/applications/labels'
import type { ApplicationFilter, ApplicationStatus } from '@/features/applications/types'
import { useGraphQL } from '@/features/auth/use-graphql'
import { useCustomerNames } from '@/features/customers/hooks'
import { quotationErrorMessage } from '@/features/quotations/errors'
import { formatDate, formatMoney } from '@/lib/format'

const PAGE_SIZE = 20

function filterFromParams(params: URLSearchParams): ApplicationFilter {
  const filter: ApplicationFilter = { page: Math.max(1, Number(params.get('page')) || 1), pageSize: PAGE_SIZE }
  const status = params.get('status')
  if (status && status in APPLICATION_STATUS_LABELS) filter.status = status as ApplicationStatus
  const customerId = params.get('customerId')
  if (customerId) filter.customerId = customerId
  return filter
}

export function ApplicationsPage() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const request = useGraphQL()
  const filter = useMemo(() => filterFromParams(params), [params])
  const { data, error, isPending, isFetching } = useApplicationSearch(filter)
  const { data: customers } = useCustomerNames(data?.items.map((a) => a.customerId) ?? [])
  const [lookup, setLookup] = useState<{ busy: boolean; message: string | null }>({ busy: false, message: null })
  const hasFilters = !!filter.status || !!filter.customerId

  async function handleLookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const number = String(new FormData(event.currentTarget).get('applicationNumber') ?? '').trim().toUpperCase()
    if (!number) return
    setLookup({ busy: true, message: null })
    try {
      const found = await findApplicationByNumber(request, number)
      if (found) navigate(`/applications/${found.id}`)
      else setLookup({ busy: false, message: `No application ${number} in your organization.` })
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

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Applications</h1>
        <p className="text-muted-foreground">
          Opened when a customer accepts a quotation; completed and submitted for underwriting.
        </p>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-[1fr_auto] lg:grid-cols-[2fr_1fr]">
            <form onSubmit={handleLookup} className="flex gap-2" role="search">
              <Input
                name="applicationNumber"
                placeholder="Application number (APP-…)"
                aria-label="Application number"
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
              {(Object.keys(APPLICATION_STATUS_LABELS) as ApplicationStatus[]).map((status) => (
                <NativeSelectOption key={status} value={status}>
                  {APPLICATION_STATUS_LABELS[status]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
          {lookup.message && <p className="text-sm text-destructive">{lookup.message}</p>}
          {hasFilters && (
            <Button variant="ghost" size="sm" className="w-fit" onClick={() => setParams(new URLSearchParams())}>
              <X aria-hidden />
              Clear filters
            </Button>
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
                <TableHead className="pl-4">Application</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead className="hidden md:table-cell">Product</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Premium</TableHead>
                <TableHead className="hidden lg:table-cell">Cover starts</TableHead>
                <TableHead className="pr-4">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className={isFetching && !isPending ? 'opacity-60' : undefined}>
              {isPending &&
                Array.from({ length: 5 }, (_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={6} className="px-4">
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  </TableRow>
                ))}
              {data?.items.map((application) => {
                const quote = application.acceptedQuotation
                const customer = customers?.[application.customerId]
                return (
                  <TableRow
                    key={application.id}
                    className="cursor-pointer"
                    onClick={() => navigate(`/applications/${application.id}`)}
                  >
                    <TableCell className="pl-4">
                      <Link
                        to={`/applications/${application.id}`}
                        className="font-mono text-xs font-medium hover:underline"
                        onClick={(event) => event.stopPropagation()}
                      >
                        {application.applicationNumber}
                      </Link>
                      <div className="font-mono text-xs text-muted-foreground">{quote.quoteNumber}</div>
                    </TableCell>
                    <TableCell>
                      {customer ? (
                        <span className="font-medium">{customer.displayName}</span>
                      ) : (
                        <span className="font-mono text-xs text-muted-foreground">{application.customerId.slice(0, 8)}</span>
                      )}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {quote.product.productName}
                      <span className="text-muted-foreground"> · {quote.product.planName}</span>
                    </TableCell>
                    <TableCell className="hidden text-right tabular-nums sm:table-cell">
                      {formatMoney(quote.premium.totalPremium, quote.premium.currency)}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">{formatDate(quote.period.startDate)}</TableCell>
                    <TableCell className="pr-4">
                      <ApplicationStatusBadge status={application.status} />
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>

          {data && data.items.length === 0 && (
            <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
              <FileSignature className="size-8 text-muted-foreground" aria-hidden />
              <p className="font-medium">{hasFilters ? 'No applications match these filters' : 'No applications yet'}</p>
              <p className="text-sm text-muted-foreground">Accepting a quotation opens its application here.</p>
            </div>
          )}

          {data && data.totalCount > 0 && (
            <Pager
              page={data.page}
              totalPages={data.totalPages}
              totalCount={data.totalCount}
              noun="application"
              onPage={goToPage}
            />
          )}
        </Card>
      )}
    </div>
  )
}
