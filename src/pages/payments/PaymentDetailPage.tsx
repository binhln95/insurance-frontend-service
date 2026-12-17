import { ArrowLeft, CircleAlert, CircleCheck, Copy, CreditCard, ExternalLink, Info, Loader2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { ButtonLink } from '@/components/button-link'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { useCustomerNames } from '@/features/customers/hooks'
import { AttemptStatusBadge, PaymentStatusBadge, RefundStatusBadge } from '@/features/payments/components/badges'
import { PaymentActionsPanel } from '@/features/payments/components/PaymentActionsPanel'
import { paymentErrorMessage } from '@/features/payments/errors'
import { usePayment } from '@/features/payments/hooks'
import {
  codeLabel,
  isSimulatedCheckout,
  isUnsettled,
  openAttempt,
  PROVIDER_LABELS,
  REVIEW_CODE_LABELS,
} from '@/features/payments/labels'
import type { Payment } from '@/features/payments/types'
import { formatDateTime, formatMoney } from '@/lib/format'

function BackLink() {
  return (
    <ButtonLink to="/payments" variant="ghost" size="sm" className="-ml-2 w-fit">
      <ArrowLeft aria-hidden />
      Payments
    </ButtonLink>
  )
}

/** Also the page the checkout returns to (?result=success|cancelled): it reads the status, never assumes it. */
export function PaymentDetailPage() {
  const { paymentId = '' } = useParams()
  const { data, error, isPending } = usePayment(paymentId, { poll: true })

  if (isPending) {
    return (
      <div className="flex flex-col gap-6">
        <BackLink />
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="flex flex-col gap-6">
        <BackLink />
        <Alert variant="destructive">
          <CircleAlert aria-hidden />
          <AlertTitle>{error ? 'Could not load this payment' : 'Payment not found'}</AlertTitle>
          <AlertDescription>
            {error ? paymentErrorMessage(error) : 'It does not exist in your organization, or the link is wrong.'}
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  return <PaymentView payment={data} />
}

/** What the customer's return from the checkout page means, given what the provider has confirmed so far. */
function ReturnNotice({ payment: p, result }: { payment: Payment; result: string | null }) {
  if (result === 'success') {
    if (isUnsettled(p)) {
      return (
        <Alert>
          <Loader2 className="animate-spin" aria-hidden />
          <AlertTitle>Waiting for the payment provider</AlertTitle>
          <AlertDescription>
            The checkout was completed. The payment counts only once the provider confirms it; this page updates by itself.
          </AlertDescription>
        </Alert>
      )
    }
    if (p.status === 'SUCCEEDED') {
      return (
        <Alert>
          <CircleCheck aria-hidden />
          <AlertTitle>Payment confirmed</AlertTitle>
          <AlertDescription>The policy is activated once its effective date has come.</AlertDescription>
        </Alert>
      )
    }
  }
  if (result === 'cancelled' && p.status === 'PENDING') {
    return (
      <Alert>
        <Info aria-hidden />
        <AlertTitle>Checkout left without paying</AlertTitle>
        <AlertDescription>The payment stays open until {formatDateTime(p.expiresAt)}; the customer can pay later.</AlertDescription>
      </Alert>
    )
  }
  return null
}

function PaymentView({ payment: p }: { payment: Payment }) {
  const [params] = useSearchParams()
  const canReadPolicies = usePermission(PERMISSIONS.policyRead)
  const canReadCustomers = usePermission(PERMISSIONS.customerRead)
  const { data: customers } = useCustomerNames([p.customerId])
  const customer = customers?.[p.customerId]
  const open = openAttempt(p)

  const rows: [string, ReactNode][] = [
    ['Description', p.description],
    ['Created', formatDateTime(p.createdAt)],
    [p.status === 'PENDING' || p.status === 'PROCESSING' ? 'Payable until' : 'Payment window', formatDateTime(p.expiresAt)],
    ['Paid', formatDateTime(p.succeededAt)],
    ['Refunded', p.refundedAmount > 0 ? formatMoney(p.refundedAmount, p.currency) : '—'],
    ['Still refundable', formatMoney(p.refundableAmount, p.currency)],
  ]
  if (p.cancellationReason) rows.push(['Cancelled because', p.cancellationReason])

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <BackLink />
        <div className="flex items-center gap-3">
          <div className="flex size-12 items-center justify-center rounded-lg bg-primary/10 text-primary dark:bg-primary/30 dark:text-primary-foreground">
            <CreditCard className="size-6" aria-hidden />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight tabular-nums">{formatMoney(p.amount, p.currency)}</h1>
              <PaymentStatusBadge status={p.status} />
            </div>
            <p className="text-muted-foreground">
              Policy{' '}
              {canReadPolicies ? (
                <Link to={`/policies/${p.policyId}?tab=payments`} className="font-mono text-foreground hover:underline">
                  {p.businessReference}
                </Link>
              ) : (
                <span className="font-mono">{p.businessReference}</span>
              )}
              {' · '}
              {customer ? (
                canReadCustomers ? (
                  <Link to={`/customers/${customer.id}`} className="text-foreground hover:underline">
                    {customer.displayName}
                  </Link>
                ) : (
                  customer.displayName
                )
              ) : (
                'Customer'
              )}
            </p>
          </div>
        </div>
      </div>

      <ReturnNotice payment={p} result={params.get('result')} />

      {p.reviewCode && (
        <Alert variant="destructive">
          <CircleAlert aria-hidden />
          <AlertTitle>Needs review: {codeLabel(p.reviewCode)}</AlertTitle>
          <AlertDescription>
            {REVIEW_CODE_LABELS[p.reviewCode] ?? 'Money and records disagree.'} Nothing is refunded automatically: an operator
            decides.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex flex-col gap-6">
          {p.status === 'PENDING' && p.checkoutUrl && open && <CheckoutCard payment={p} url={p.checkoutUrl} />}
          {p.status === 'PROCESSING' && (
            <Alert>
              <Loader2 className="animate-spin" aria-hidden />
              <AlertTitle>Processing</AlertTitle>
              <AlertDescription>The customer paid with a method that takes time to clear. This page updates by itself.</AlertDescription>
            </Alert>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Details</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
                {rows.map(([label, value]) => (
                  <div key={label} className="contents">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="min-w-0 break-words">{value}</dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>

          <Card className="gap-0 pb-0">
            <CardHeader className="pb-4">
              <CardTitle>Attempts</CardTitle>
              <CardDescription>Each checkout page opened, or cash received, for this payment, oldest first.</CardDescription>
            </CardHeader>
            {p.attempts.length === 0 ? (
              <CardContent className="pb-6 text-sm text-muted-foreground">No checkout opened yet.</CardContent>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-6">Started</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead className="hidden md:table-cell">Reference</TableHead>
                    <TableHead className="pr-6">Completed</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {p.attempts.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="pl-6">{formatDateTime(a.startedAt)}</TableCell>
                      <TableCell>
                        <AttemptStatusBadge status={a.status} />
                        {a.failureCode && (
                          <div className="max-w-64 text-xs text-muted-foreground">
                            {codeLabel(a.failureCode)}
                            {a.failureMessage && `: ${a.failureMessage}`}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>{PROVIDER_LABELS[a.provider] ?? a.provider}</TableCell>
                      <TableCell className="hidden font-mono text-xs md:table-cell">
                        {a.provider === 'CASH' ? `Receipt ${a.receiptNumber ?? '—'}` : (a.providerPaymentId ?? '—')}
                      </TableCell>
                      <TableCell className="pr-6">{formatDateTime(a.completedAt)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Card>

          {p.refunds && (
            <Card className="gap-0 pb-0">
              <CardHeader className="pb-4">
                <CardTitle>Refunds</CardTitle>
              </CardHeader>
              {p.refunds.length === 0 ? (
                <CardContent className="pb-6 text-sm text-muted-foreground">No refunds.</CardContent>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="pl-6">Requested</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead className="hidden md:table-cell">Reason</TableHead>
                      <TableHead className="pr-6">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {p.refunds.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="pl-6">{formatDateTime(r.requestedAt)}</TableCell>
                        <TableCell className="text-right tabular-nums">{formatMoney(r.amount, r.currency)}</TableCell>
                        <TableCell className="hidden md:table-cell">{r.reason ?? '—'}</TableCell>
                        <TableCell className="pr-6">
                          <RefundStatusBadge status={r.status} />
                          {r.completedAt && <div className="text-xs text-muted-foreground">{formatDateTime(r.completedAt)}</div>}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </Card>
          )}
        </div>
        <div className="flex flex-col gap-6 xl:sticky xl:top-20">
          <PaymentActionsPanel payment={p} />
        </div>
      </div>
    </div>
  )
}

/** The hosted checkout page, to open or send to the customer. */
function CheckoutCard({ payment: p, url }: { payment: Payment; url: string }) {
  const simulated = isSimulatedCheckout(url)
  const declined = openAttempt(p)?.failureCode

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      toast.success('Checkout link copied.')
    } catch {
      toast.error('Could not copy the link.')
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Checkout</CardTitle>
        <CardDescription>
          Waiting for the customer to pay on the provider's page, until {formatDateTime(p.expiresAt)}.
          {declined && ` Last attempt declined (${codeLabel(declined)}); the customer can try another card on the same page.`}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="break-all rounded-md bg-muted px-3 py-2 font-mono text-xs">{url}</p>
        <div className="flex flex-wrap gap-2">
          {!simulated && (
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/80"
            >
              <ExternalLink className="size-4" aria-hidden />
              Open checkout
            </a>
          )}
          <Button variant="outline" onClick={() => void copy()}>
            <Copy aria-hidden />
            Copy link
          </Button>
        </div>
        {simulated && (
          <p className="text-sm text-muted-foreground">
            Stripe is simulated in this environment, so this page does not exist. Complete the payment from
            insurance-billing-service with <code className="font-mono">scripts/simulate-stripe.sh paid {p.id}</code>.
          </p>
        )}
      </CardContent>
    </Card>
  )
}
