import { CreditCard } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Pager } from '@/components/Pager'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { CustomerPicker } from '@/features/customers/components/CustomerPicker'
import { useCustomerNames } from '@/features/customers/hooks'
import { PaymentStatusBadge } from '@/features/payments/components/badges'
import { paymentErrorMessage } from '@/features/payments/errors'
import { useCustomerPayments } from '@/features/payments/hooks'
import { formatDateTime, formatMoney } from '@/lib/format'
import { cn } from '@/lib/utils'

/**
 * Payments of one customer. The billing service lists payments per customer or per policy only; a policy's payments
 * are on its page.
 */
export function PaymentsPage() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const customerId = params.get('customerId')
  const page = Math.max(1, Number(params.get('page')) || 1)
  const { data: names } = useCustomerNames(customerId ? [customerId] : [])
  const { data, error, isPending, isFetching } = useCustomerPayments(customerId, page)
  const named = customerId ? names?.[customerId] : undefined
  const picked = customerId
    ? { id: customerId, displayName: named?.displayName ?? 'Customer', customerNumber: named?.customerNumber ?? '', type: named?.type ?? 'INDIVIDUAL' }
    : null

  function setCustomer(id: string | null) {
    setParams(id ? new URLSearchParams({ customerId: id }) : new URLSearchParams())
  }

  function goToPage(next: number) {
    const updated = new URLSearchParams(params)
    updated.set('page', String(next))
    setParams(updated)
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Payments</h1>
        <p className="text-muted-foreground">
          Premium payments collected through the payment provider, with their checkout attempts and refunds.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Customer</CardTitle>
          <CardDescription>Choose a customer to see their payments. A policy's payments are also on the policy page.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-1 sm:max-w-md">
          <Label htmlFor="payments-customer" className="sr-only">
            Customer
          </Label>
          <CustomerPicker id="payments-customer" value={picked} onChange={(c) => setCustomer(c?.id ?? null)} />
        </CardContent>
      </Card>

      {!customerId ? null : error ? (
        <Alert variant="destructive">
          <AlertDescription>{paymentErrorMessage(error)}</AlertDescription>
        </Alert>
      ) : (
        <Card className="gap-0 py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Policy</TableHead>
                <TableHead className="hidden md:table-cell">Created</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="hidden sm:table-cell text-right">Refunded</TableHead>
                <TableHead className="pr-4">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className={cn(isFetching && !isPending && 'opacity-60')}>
              {isPending &&
                Array.from({ length: 4 }, (_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={5} className="px-4">
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  </TableRow>
                ))}
              {data?.items.map((p) => (
                <TableRow key={p.id} className="cursor-pointer" onClick={() => navigate(`/payments/${p.id}`)}>
                  <TableCell className="pl-4">
                    <Link
                      to={`/payments/${p.id}`}
                      className="font-mono text-xs font-medium hover:underline"
                      onClick={(event) => event.stopPropagation()}
                    >
                      {p.businessReference}
                    </Link>
                    <div className="text-xs text-muted-foreground">{p.description}</div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">{formatDateTime(p.createdAt)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatMoney(p.amount, p.currency)}</TableCell>
                  <TableCell className="hidden sm:table-cell text-right tabular-nums">
                    {p.refundedAmount > 0 ? formatMoney(p.refundedAmount, p.currency) : '—'}
                  </TableCell>
                  <TableCell className="pr-4">
                    <PaymentStatusBadge status={p.status} />
                    {p.reviewCode && <div className="text-xs text-destructive">Needs review</div>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {data && data.items.length === 0 && (
            <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
              <CreditCard className="size-8 text-muted-foreground" aria-hidden />
              <p className="font-medium">No payments for this customer</p>
              <p className="text-sm text-muted-foreground">A payment is created from a policy waiting for its premium.</p>
            </div>
          )}

          {data && data.totalCount > 0 && (
            <Pager page={data.page} totalPages={data.totalPages} totalCount={data.totalCount} noun="payment" onPage={goToPage} />
          )}
        </Card>
      )}
    </div>
  )
}
