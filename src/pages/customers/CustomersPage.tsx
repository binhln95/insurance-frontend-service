import { Building2, ChevronLeft, ChevronRight, Plus, Search, UserRound, Users, X } from 'lucide-react'
import { useMemo, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { ButtonLink } from '@/components/button-link'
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
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { CustomerStatusBadge } from '@/features/customers/components/CustomerStatusBadge'
import { customerErrorMessage } from '@/features/customers/errors'
import { useCustomerSearch } from '@/features/customers/hooks'
import { CUSTOMER_STATUS_LABELS, CUSTOMER_TYPE_LABELS } from '@/features/customers/labels'
import type { CustomerSearch, CustomerStatus, CustomerType } from '@/features/customers/types'

const PAGE_SIZE = 20
const TEXT_FILTERS = ['name', 'customerNumber', 'email', 'phone'] as const

/** Reads the search from the URL (?name=…&status=ACTIVE&page=2), so it survives reloads and links. */
function searchFromParams(params: URLSearchParams): CustomerSearch {
  const search: CustomerSearch = {
    page: Math.max(1, Number(params.get('page')) || 1),
    pageSize: PAGE_SIZE,
  }
  for (const key of TEXT_FILTERS) {
    const value = params.get(key)?.trim()
    if (value) search[key] = value
  }
  const type = params.get('type')
  if (type === 'INDIVIDUAL' || type === 'CORPORATE') search.type = type
  const status = params.get('status')
  if (status === 'REGISTERED' || status === 'ACTIVE' || status === 'INACTIVE') search.status = status
  return search
}

export function CustomersPage() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const canCreate = usePermission(PERMISSIONS.customerCreate)
  const search = useMemo(() => searchFromParams(params), [params])
  const { data, error, isPending, isFetching } = useCustomerSearch(search)
  const hasFilters = TEXT_FILTERS.some((key) => search[key]) || !!search.type || !!search.status

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const next = new URLSearchParams()
    for (const [key, value] of form.entries()) {
      if (typeof value === 'string' && value.trim()) next.set(key, value.trim())
    }
    setParams(next) // a new search starts on page 1
  }

  function goToPage(page: number) {
    const next = new URLSearchParams(params)
    next.set('page', String(page))
    setParams(next)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Customers</h1>
          <p className="text-muted-foreground">
            Individuals and companies your organization insures.
          </p>
        </div>
        {canCreate && (
          <ButtonLink to="/customers/new">
            <Plus aria-hidden />
            New customer
          </ButtonLink>
        )}
      </div>

      <Card>
        <CardContent>
          {/* key: reset the inputs when the URL changes (e.g. back button). */}
          <form
            key={params.toString()}
            onSubmit={handleSearch}
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto]"
            role="search"
          >
            <Input
              name="name"
              defaultValue={search.name}
              placeholder="Name, legal or trading name"
              aria-label="Name"
              className="sm:col-span-2 lg:col-span-1"
            />
            <Input
              name="customerNumber"
              defaultValue={search.customerNumber}
              placeholder="Customer no. (CUS-…)"
              aria-label="Customer number"
            />
            <NativeSelect name="type" defaultValue={search.type ?? ''} aria-label="Type" className="w-full">
              <NativeSelectOption value="">All types</NativeSelectOption>
              {(Object.keys(CUSTOMER_TYPE_LABELS) as CustomerType[]).map((type) => (
                <NativeSelectOption key={type} value={type}>
                  {CUSTOMER_TYPE_LABELS[type]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <NativeSelect
              name="status"
              defaultValue={search.status ?? ''}
              aria-label="Status"
              className="w-full"
            >
              <NativeSelectOption value="">All statuses</NativeSelectOption>
              {(Object.keys(CUSTOMER_STATUS_LABELS) as CustomerStatus[]).map((status) => (
                <NativeSelectOption key={status} value={status}>
                  {CUSTOMER_STATUS_LABELS[status]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <Input
              name="email"
              type="email"
              defaultValue={search.email}
              placeholder="Exact email"
              aria-label="Email"
              className="lg:col-start-1"
            />
            <Input
              name="phone"
              type="tel"
              defaultValue={search.phone}
              placeholder="Exact phone (+65…)"
              aria-label="Phone"
            />
            <div className="flex gap-2 sm:col-span-2 lg:col-span-1 lg:col-start-5 lg:row-start-1">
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
                  onClick={() => setParams(new URLSearchParams())}
                >
                  <X aria-hidden />
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{customerErrorMessage(error)}</AlertDescription>
        </Alert>
      ) : (
        <Card className="gap-0 py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Customer</TableHead>
                <TableHead>Number</TableHead>
                <TableHead className="hidden md:table-cell">Email</TableHead>
                <TableHead className="hidden lg:table-cell">Phone</TableHead>
                <TableHead className="pr-4">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className={isFetching && !isPending ? 'opacity-60' : undefined}>
              {isPending &&
                Array.from({ length: 5 }, (_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={5} className="px-4">
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  </TableRow>
                ))}
              {data?.items.map((customer) => (
                <TableRow
                  key={customer.id}
                  className="cursor-pointer"
                  onClick={() => navigate(`/customers/${customer.id}`)}
                >
                  <TableCell className="pl-4">
                    <Link
                      to={`/customers/${customer.id}`}
                      className="flex items-center gap-2 font-medium hover:underline"
                      onClick={(event) => event.stopPropagation()}
                    >
                      {customer.type === 'CORPORATE' ? (
                        <Building2 className="size-4 text-muted-foreground" aria-label="Corporate" />
                      ) : (
                        <UserRound className="size-4 text-muted-foreground" aria-label="Individual" />
                      )}
                      {customer.displayName}
                    </Link>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{customer.customerNumber}</TableCell>
                  <TableCell className="hidden md:table-cell">{customer.primaryEmail ?? '—'}</TableCell>
                  <TableCell className="hidden lg:table-cell">{customer.primaryPhone ?? '—'}</TableCell>
                  <TableCell className="pr-4">
                    <CustomerStatusBadge status={customer.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {data && data.items.length === 0 && (
            <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
              <Users className="size-8 text-muted-foreground" aria-hidden />
              <p className="font-medium">
                {hasFilters ? 'No customers match this search' : 'No customers yet'}
              </p>
              <p className="text-sm text-muted-foreground">
                {hasFilters
                  ? 'Try fewer filters. Email and phone must match exactly.'
                  : canCreate
                    ? 'Register the first one with "New customer".'
                    : 'Customers registered in your organization will appear here.'}
              </p>
            </div>
          )}

          {data && data.totalCount > 0 && (
            <div className="flex items-center justify-between gap-4 border-t px-4 py-3 text-sm">
              <span className="text-muted-foreground">
                {data.totalCount} customer{data.totalCount === 1 ? '' : 's'} · page {data.page} of{' '}
                {Math.max(1, data.totalPages)}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!data.hasPreviousPage}
                  onClick={() => goToPage(data.page - 1)}
                >
                  <ChevronLeft aria-hidden />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!data.hasNextPage}
                  onClick={() => goToPage(data.page + 1)}
                >
                  Next
                  <ChevronRight aria-hidden />
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  )
}
