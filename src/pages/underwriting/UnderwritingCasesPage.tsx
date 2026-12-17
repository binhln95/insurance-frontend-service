import { ClipboardCheck, X } from 'lucide-react'
import { useMemo } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Pager } from '@/components/Pager'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useAuth } from '@/features/auth/auth-context'
import { useCustomerNames } from '@/features/customers/hooks'
import { useProductNames } from '@/features/products/hooks'
import { CaseStatusBadge, DecisionBadge, RiskLevelBadge } from '@/features/underwriting/components/badges'
import { underwritingErrorMessage } from '@/features/underwriting/errors'
import { useCaseSearch } from '@/features/underwriting/hooks'
import { CASE_STATUS_LABELS, shortId } from '@/features/underwriting/labels'
import type { UnderwritingCaseFilter, UnderwritingCaseStatus } from '@/features/underwriting/types'
import { cn } from '@/lib/utils'
import { formatDateTime } from '@/lib/format'

const PAGE_SIZE = 20

/** Ready-made work queues; each sets the filter below. */
const QUEUES = [
  { key: '', label: 'All cases' },
  { key: 'mine', label: 'Assigned to me' },
  { key: 'unassigned', label: 'Unassigned referrals' },
  { key: 'referred', label: 'Referred' },
  { key: 'pending', label: 'Waiting for information' },
] as const

type QueueKey = (typeof QUEUES)[number]['key']

function filterFromParams(params: URLSearchParams, userId: string | undefined): UnderwritingCaseFilter {
  const filter: UnderwritingCaseFilter = {}
  const queue = (params.get('queue') ?? '') as QueueKey
  if (queue === 'mine' && userId) {
    filter.assignedUnderwriterId = userId
    filter.status = 'REFERRED'
  }
  if (queue === 'unassigned') {
    filter.unassignedOnly = true
    filter.status = 'REFERRED'
  }
  if (queue === 'referred') filter.status = 'REFERRED'
  if (queue === 'pending') filter.status = 'PENDING_INFORMATION'
  const status = params.get('status')
  if (!queue && status && status in CASE_STATUS_LABELS) filter.status = status as UnderwritingCaseStatus
  const customerId = params.get('customerId')
  if (customerId) filter.customerId = customerId
  const productId = params.get('productId')
  if (productId) filter.productId = productId
  return filter
}

export function UnderwritingCasesPage() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const filter = useMemo(() => filterFromParams(params, user?.id), [params, user?.id])
  const page = Math.max(1, Number(params.get('page')) || 1)
  const pagination = useMemo(() => ({ page, pageSize: PAGE_SIZE }), [page])
  const { data, error, isPending, isFetching } = useCaseSearch(filter, pagination)
  const { data: customers } = useCustomerNames(data?.items.map((c) => c.customerId) ?? [])
  const { data: products } = useProductNames()
  const queue = (params.get('queue') ?? '') as QueueKey
  const hasFilters = params.has('queue') || params.has('status') || params.has('customerId') || params.has('productId')

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key === 'queue') next.delete('status')
    if (key === 'status') next.delete('queue')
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
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Underwriting</h1>
        <p className="text-muted-foreground">
          Submitted applications assessed by the rules; referred cases wait here for an underwriter's decision.
        </p>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Work queues">
        {QUEUES.map((q) => (
          <Button
            key={q.key}
            role="tab"
            aria-selected={queue === q.key}
            size="sm"
            variant={queue === q.key && !params.has('status') ? 'default' : 'outline'}
            onClick={() => setParam('queue', q.key)}
          >
            {q.label}
          </Button>
        ))}
      </div>

      <Card>
        <CardContent className="flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <NativeSelect
              aria-label="Status"
              value={queue ? '' : (filter.status ?? '')}
              onChange={(event) => setParam('status', event.target.value)}
              className="w-full"
            >
              <NativeSelectOption value="">Any status</NativeSelectOption>
              {(Object.keys(CASE_STATUS_LABELS) as UnderwritingCaseStatus[]).map((status) => (
                <NativeSelectOption key={status} value={status}>
                  {CASE_STATUS_LABELS[status]}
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
          <AlertDescription>{underwritingErrorMessage(error)}</AlertDescription>
        </Alert>
      ) : (
        <Card className="gap-0 py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Case</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead className="hidden md:table-cell">Product</TableHead>
                <TableHead className="hidden sm:table-cell">Risk</TableHead>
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
                const product = products?.[c.productId]
                const assignee = c.referral?.assignedUnderwriterId
                return (
                  <TableRow key={c.id} className="cursor-pointer" onClick={() => navigate(`/underwriting/${c.id}`)}>
                    <TableCell className="pl-4">
                      <Link
                        to={`/underwriting/${c.id}`}
                        className="font-mono text-xs font-medium hover:underline"
                        onClick={(event) => event.stopPropagation()}
                      >
                        {c.applicationNumber ?? shortId(c.id)}
                      </Link>
                      <div className="text-xs text-muted-foreground">
                        Attempt {c.attemptNumber}
                        {c.status === 'REFERRED' &&
                          (assignee ? (assignee === user?.id ? ' · assigned to you' : ' · assigned') : ' · unassigned')}
                      </div>
                    </TableCell>
                    <TableCell>
                      {customer ? (
                        <span className="font-medium">{customer.displayName}</span>
                      ) : (
                        <span className="font-mono text-xs text-muted-foreground">{shortId(c.customerId)}</span>
                      )}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {product?.name ?? <span className="font-mono text-xs text-muted-foreground">{shortId(c.productId)}</span>}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      {c.currentAssessment ? (
                        <RiskLevelBadge level={c.currentAssessment.riskLevel} score={c.currentAssessment.riskScore} />
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">{formatDateTime(c.submittedAt)}</TableCell>
                    <TableCell className="pr-4">
                      <div className="flex flex-wrap gap-1">
                        <CaseStatusBadge status={c.status} />
                        {c.status === 'COMPLETED' && c.decision && <DecisionBadge decision={c.decision.decisionType} />}
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>

          {data && data.items.length === 0 && (
            <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
              <ClipboardCheck className="size-8 text-muted-foreground" aria-hidden />
              <p className="font-medium">{hasFilters ? 'No cases match these filters' : 'No underwriting cases yet'}</p>
              <p className="text-sm text-muted-foreground">Submitting an application opens its underwriting case here.</p>
            </div>
          )}

          {data && data.totalCount > 0 && (
            <Pager
              page={data.page}
              totalPages={data.totalPages}
              totalCount={data.totalCount}
              noun="case"
              onPage={goToPage}
            />
          )}
        </Card>
      )}
    </div>
  )
}
