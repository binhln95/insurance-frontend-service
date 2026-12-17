import { Search, ShieldCheck, X } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Pager } from '@/components/Pager'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useGraphQL } from '@/features/auth/use-graphql'
import { useCustomerNames } from '@/features/customers/hooks'
import { PolicyStatusBadge } from '@/features/policies/components/badges'
import { policyErrorMessage } from '@/features/policies/errors'
import { getPolicyByNumber } from '@/features/policies/api'
import { usePolicySearch } from '@/features/policies/hooks'
import { PAYMENT_FREQUENCY_LABELS, POLICY_STATUS_LABELS, shortId } from '@/features/policies/labels'
import type { PolicyFilter, PolicyStatus } from '@/features/policies/types'
import { useProductNames } from '@/features/products/hooks'
import { formatDate, formatMoney } from '@/lib/format'
import { cn } from '@/lib/utils'

const PAGE_SIZE = 20

/** Date filters, each a URL parameter with the same name as the filter field. */
const DATE_FILTERS = [
  { key: 'effectiveFrom', label: 'Starts from' },
  { key: 'effectiveTo', label: 'Starts until' },
  { key: 'expirationFrom', label: 'Ends from' },
  { key: 'expirationTo', label: 'Ends until' },
] as const

function filterFromParams(params: URLSearchParams): PolicyFilter {
  const filter: PolicyFilter = {}
  const status = params.get('status')
  if (status && status in POLICY_STATUS_LABELS) filter.status = status as PolicyStatus
  for (const key of ['customerId', 'productId', 'applicationId'] as const) {
    const value = params.get(key)
    if (value) filter[key] = value
  }
  for (const { key } of DATE_FILTERS) {
    const value = params.get(key)
    if (value) filter[key] = value
  }
  return filter
}

export function PoliciesPage() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const filter = useMemo(() => filterFromParams(params), [params])
  const page = Math.max(1, Number(params.get('page')) || 1)
  const pagination = useMemo(() => ({ page, pageSize: PAGE_SIZE }), [page])
  const { data, error, isPending, isFetching } = usePolicySearch(filter, pagination)
  const { data: customers } = useCustomerNames(data?.items.map((p) => p.customerId) ?? [])
  const { data: products } = useProductNames()
  const hasFilters = Object.keys(filter).length > 0

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    next.delete('page')
    setParams(next)
  }

  function goToPage(next: number) {
    const updated = new URLSearchParams(params)
    updated.set('page', String(next))
    setParams(updated)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Policies</h1>
          <p className="text-muted-foreground">
            Insurance contracts issued from approved applications, with their endorsements and renewals.
          </p>
        </div>
        <PolicyNumberLookup />
      </div>

      <Card>
        <CardContent className="flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <NativeSelect
              aria-label="Status"
              value={filter.status ?? ''}
              onChange={(event) => setParam('status', event.target.value)}
              className="w-full"
            >
              <NativeSelectOption value="">Any status</NativeSelectOption>
              {(Object.keys(POLICY_STATUS_LABELS) as PolicyStatus[]).map((status) => (
                <NativeSelectOption key={status} value={status}>
                  {POLICY_STATUS_LABELS[status]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <NativeSelect
              aria-label="Product"
              value={filter.productId ?? ''}
              onChange={(event) => setParam('productId', event.target.value)}
              className="w-full"
              disabled={!products}
            >
              <NativeSelectOption value="">All products</NativeSelectOption>
              {Object.entries(products ?? {}).map(([id, p]) => (
                <NativeSelectOption key={id} value={id}>
                  {p.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {DATE_FILTERS.map(({ key, label }) => (
              <div key={key} className="flex flex-col gap-1">
                <Label htmlFor={`filter-${key}`} className="text-xs text-muted-foreground">
                  {label}
                </Label>
                <Input
                  id={`filter-${key}`}
                  type="date"
                  value={filter[key] ?? ''}
                  onChange={(event) => setParam(key, event.target.value)}
                />
              </div>
            ))}
          </div>
          {(filter.customerId || filter.applicationId) && (
            <p className="text-sm text-muted-foreground">
              {filter.customerId &&
                `Customer: ${customers?.[filter.customerId]?.displayName ?? shortId(filter.customerId)}. `}
              {filter.applicationId && `Application: ${shortId(filter.applicationId)}.`}
            </p>
          )}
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
          <AlertDescription>{policyErrorMessage(error)}</AlertDescription>
        </Alert>
      ) : (
        <Card className="gap-0 py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Policy</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead className="hidden md:table-cell">Product</TableHead>
                <TableHead className="hidden lg:table-cell">Period</TableHead>
                <TableHead className="hidden sm:table-cell text-right">Premium</TableHead>
                <TableHead className="pr-4">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className={cn(isFetching && !isPending && 'opacity-60')}>
              {isPending &&
                Array.from({ length: 5 }, (_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={6} className="px-4">
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  </TableRow>
                ))}
              {data?.items.map((p) => {
                const customer = customers?.[p.customerId]
                const product = products?.[p.productId]
                return (
                  <TableRow key={p.id} className="cursor-pointer" onClick={() => navigate(`/policies/${p.id}`)}>
                    <TableCell className="pl-4">
                      <Link
                        to={`/policies/${p.id}`}
                        className="font-mono text-xs font-medium hover:underline"
                        onClick={(event) => event.stopPropagation()}
                      >
                        {p.policyNumber}
                      </Link>
                      <div className="text-xs text-muted-foreground">
                        {p.previousPolicyId ? 'Renewal' : (p.applicationNumber ?? 'Issued')}
                      </div>
                    </TableCell>
                    <TableCell>
                      {customer ? (
                        <span className="font-medium">{customer.displayName}</span>
                      ) : (
                        <span className="font-mono text-xs text-muted-foreground">{shortId(p.customerId)}</span>
                      )}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {product?.name ?? <span className="font-mono text-xs text-muted-foreground">{shortId(p.productId)}</span>}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell whitespace-nowrap">
                      {formatDate(p.effectiveDate)} – {formatDate(p.expirationDate)}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell text-right">
                      <div className="tabular-nums">{formatMoney(p.premiumAmount, p.currency)}</div>
                      <div className="text-xs text-muted-foreground">{PAYMENT_FREQUENCY_LABELS[p.paymentFrequency]}</div>
                    </TableCell>
                    <TableCell className="pr-4">
                      <PolicyStatusBadge status={p.status} />
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>

          {data && data.items.length === 0 && (
            <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
              <ShieldCheck className="size-8 text-muted-foreground" aria-hidden />
              <p className="font-medium">{hasFilters ? 'No policies match these filters' : 'No policies yet'}</p>
              <p className="text-sm text-muted-foreground">
                A policy is issued when underwriting approves an application.
              </p>
            </div>
          )}

          {data && data.totalCount > 0 && (
            <Pager
              page={data.page}
              totalPages={data.totalPages}
              totalCount={data.totalCount}
              noun="policy"
              onPage={goToPage}
            />
          )}
        </Card>
      )}
    </div>
  )
}

/** Opens a policy by its number, e.g. POL-2026-000001. */
function PolicyNumberLookup() {
  const navigate = useNavigate()
  const request = useGraphQL()
  const [value, setValue] = useState('')
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    const number = value.trim().toUpperCase()
    if (!number) return
    setPending(true)
    setMessage(null)
    try {
      const policy = await getPolicyByNumber(request, number)
      if (policy) navigate(`/policies/${policy.id}`)
      else setMessage(`No policy ${number}.`)
    } catch (error) {
      setMessage(policyErrorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-1">
      <div className="flex gap-2">
        <Input
          aria-label="Policy number"
          placeholder="POL-2026-000001"
          value={value}
          onChange={(event) => {
            setValue(event.target.value)
            setMessage(null)
          }}
          className="w-52 font-mono"
        />
        <Button type="submit" variant="outline" disabled={pending}>
          <Search aria-hidden />
          Open
        </Button>
      </div>
      {message && <p className="text-sm text-destructive">{message}</p>}
    </form>
  )
}
