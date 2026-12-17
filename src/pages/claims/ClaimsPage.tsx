import { Plus, Search, ShieldAlert, UserCheck, X } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ButtonLink } from '@/components/button-link'
import { Pager } from '@/components/Pager'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useAuth } from '@/features/auth/auth-context'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { useGraphQL } from '@/features/auth/use-graphql'
import { getClaimByNumber } from '@/features/claims/api'
import { ClaimStatusBadge } from '@/features/claims/components/badges'
import { claimErrorMessage } from '@/features/claims/errors'
import { useClaimSearch } from '@/features/claims/hooks'
import { CLAIM_STATUS_LABELS, CLAIM_TYPE_LABELS, claimTypeLabel, dayBoundary } from '@/features/claims/labels'
import type { ClaimFilter, ClaimStatus } from '@/features/claims/types'
import { useCustomerNames } from '@/features/customers/hooks'
import { shortId } from '@/features/policies/labels'
import { formatDate, formatDateTime, formatMoney } from '@/lib/format'
import { cn } from '@/lib/utils'

/** The filter from the URL. Dates are kept as days in the URL and sent as instants. */
function filterFromParams(params: URLSearchParams): ClaimFilter {
  const filter: ClaimFilter = {}
  const status = params.get('status')
  if (status && status in CLAIM_STATUS_LABELS) filter.status = status as ClaimStatus
  for (const key of ['customerId', 'policyId', 'assessorId', 'claimType'] as const) {
    const value = params.get(key)
    if (value) filter[key] = value
  }
  const from = params.get('submittedFrom')
  const to = params.get('submittedTo')
  if (from) filter.submittedFrom = dayBoundary(from, false)
  if (to) filter.submittedTo = dayBoundary(to, true)
  return filter
}

export function ClaimsPage() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const canCreate = usePermission(PERMISSIONS.claimCreate)
  const canSubmit = usePermission(PERMISSIONS.claimSubmit)
  const filter = useMemo(() => filterFromParams(params), [params])
  const page = Math.max(1, Number(params.get('page')) || 1)
  const { data, error, isPending, isFetching } = useClaimSearch(filter, page)
  const { data: customers } = useCustomerNames(data?.items.map((c) => c.customerId) ?? [])
  const hasFilters = [...params.keys()].some((key) => key !== 'page')
  const mine = !!user && filter.assessorId === user.id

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
          <h1 className="text-2xl font-semibold tracking-tight">Claims</h1>
          <p className="text-muted-foreground">Claims from first notice to settlement: review, assessment, decision and payout.</p>
        </div>
        <div className="flex flex-wrap items-start gap-2">
          <ClaimNumberLookup />
          {(canCreate || canSubmit) && (
            <ButtonLink to="/claims/new">
              <Plus aria-hidden />
              New claim
            </ButtonLink>
          )}
        </div>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <NativeSelect
              aria-label="Status"
              value={filter.status ?? ''}
              onChange={(event) => setParam('status', event.target.value)}
              className="w-full"
            >
              <NativeSelectOption value="">Any status</NativeSelectOption>
              {(Object.keys(CLAIM_STATUS_LABELS) as ClaimStatus[]).map((status) => (
                <NativeSelectOption key={status} value={status}>
                  {CLAIM_STATUS_LABELS[status]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <NativeSelect
              aria-label="Claim type"
              value={filter.claimType ?? ''}
              onChange={(event) => setParam('claimType', event.target.value)}
              className="w-full"
            >
              <NativeSelectOption value="">All types</NativeSelectOption>
              {Object.entries(CLAIM_TYPE_LABELS).map(([code, label]) => (
                <NativeSelectOption key={code} value={code}>
                  {label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            {(['submittedFrom', 'submittedTo'] as const).map((key) => (
              <div key={key} className="flex items-center gap-2">
                <Label htmlFor={`filter-${key}`} className="shrink-0 text-xs text-muted-foreground">
                  {key === 'submittedFrom' ? 'From' : 'Until'}
                </Label>
                <Input
                  id={`filter-${key}`}
                  type="date"
                  value={params.get(key) ?? ''}
                  onChange={(event) => setParam(key, event.target.value)}
                />
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {user && (
              <Button
                variant={mine ? 'secondary' : 'outline'}
                size="sm"
                onClick={() => setParam('assessorId', mine ? '' : user.id)}
              >
                <UserCheck aria-hidden />
                Assigned to me
              </Button>
            )}
            {(filter.customerId || filter.policyId || (filter.assessorId && !mine)) && (
              <span className="text-sm text-muted-foreground">
                {filter.customerId && `Customer: ${customers?.[filter.customerId]?.displayName ?? shortId(filter.customerId)}. `}
                {filter.policyId && `Policy: ${shortId(filter.policyId)}. `}
                {filter.assessorId && !mine && `Assessor: ${shortId(filter.assessorId)}.`}
              </span>
            )}
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={() => setParams(new URLSearchParams())}>
                <X aria-hidden />
                Clear filters
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{claimErrorMessage(error)}</AlertDescription>
        </Alert>
      ) : (
        <Card className="gap-0 py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Claim</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead className="hidden md:table-cell">Incident</TableHead>
                <TableHead className="hidden sm:table-cell text-right">Claimed</TableHead>
                <TableHead className="hidden lg:table-cell">Submitted</TableHead>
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
              {data?.items.map((c) => {
                const customer = customers?.[c.customerId]
                return (
                  <TableRow key={c.id} className="cursor-pointer" onClick={() => navigate(`/claims/${c.id}`)}>
                    <TableCell className="pl-4">
                      <Link
                        to={`/claims/${c.id}`}
                        className="font-mono text-xs font-medium hover:underline"
                        onClick={(event) => event.stopPropagation()}
                      >
                        {c.claimNumber}
                      </Link>
                      <div className="text-xs text-muted-foreground">{claimTypeLabel(c.claimType)}</div>
                    </TableCell>
                    <TableCell>
                      {customer ? (
                        <span className="font-medium">{customer.displayName}</span>
                      ) : (
                        <span className="font-mono text-xs text-muted-foreground">{shortId(c.customerId)}</span>
                      )}
                    </TableCell>
                    <TableCell className="hidden md:table-cell whitespace-nowrap">{formatDate(c.incidentDate)}</TableCell>
                    <TableCell className="hidden sm:table-cell text-right">
                      <div className="tabular-nums">{formatMoney(c.claimedAmount, c.currency)}</div>
                      {c.approvedAmount != null && (
                        <div className="text-xs text-muted-foreground tabular-nums">
                          approved {formatMoney(c.approvedAmount, c.currency)}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell whitespace-nowrap">{formatDateTime(c.submittedAt)}</TableCell>
                    <TableCell className="pr-4">
                      <ClaimStatusBadge status={c.status} />
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>

          {data && data.items.length === 0 && (
            <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
              <ShieldAlert className="size-8 text-muted-foreground" aria-hidden />
              <p className="font-medium">{hasFilters ? 'No claims match these filters' : 'No claims yet'}</p>
              <p className="text-sm text-muted-foreground">A claim is filed on a customer’s policy after an incident.</p>
            </div>
          )}

          {data && data.totalCount > 0 && (
            <Pager page={data.page} totalPages={data.totalPages} totalCount={data.totalCount} noun="claim" onPage={goToPage} />
          )}
        </Card>
      )}
    </div>
  )
}

/** Opens a claim by its number, e.g. CLM-2026-000001. */
function ClaimNumberLookup() {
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
      const claim = await getClaimByNumber(request, number)
      if (claim) navigate(`/claims/${claim.id}`)
      else setMessage(`No claim ${number}.`)
    } catch (error) {
      setMessage(claimErrorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-1">
      <div className="flex gap-2">
        <Input
          aria-label="Claim number"
          placeholder="CLM-2026-000001"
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
