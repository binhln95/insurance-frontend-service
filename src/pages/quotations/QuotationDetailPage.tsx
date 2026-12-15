import { ArrowLeft, ArrowRight, CircleAlert, Clock, FileSignature, FileText } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { ButtonLink } from '@/components/button-link'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { useCustomerNames } from '@/features/customers/hooks'
import { PremiumBreakdownView } from '@/features/quotations/components/PremiumBreakdownView'
import { QuotationActions } from '@/features/quotations/components/QuotationActions'
import { QuotationStatusBadge } from '@/features/quotations/components/QuotationStatusBadge'
import { RevisionTerms } from '@/features/quotations/components/RevisionTerms'
import { quotationErrorMessage } from '@/features/quotations/errors'
import { useQuotation } from '@/features/quotations/hooks'
import { QUOTATION_STATUS_LABELS } from '@/features/quotations/labels'
import { daysUntil, isExpired } from '@/features/quotations/rules'
import type { Quotation } from '@/features/quotations/types'
import { formatDate, formatDateTime, formatMoney } from '@/lib/format'

function BackLink() {
  return (
    <ButtonLink to="/quotations" variant="ghost" size="sm" className="-ml-2 w-fit">
      <ArrowLeft aria-hidden />
      Quotations
    </ButtonLink>
  )
}

export function QuotationDetailPage() {
  const { quotationId = '' } = useParams()
  const { data: quotation, error, isPending } = useQuotation(quotationId)

  if (isPending) {
    return (
      <div className="flex flex-col gap-6">
        <BackLink />
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (error || !quotation) {
    return (
      <div className="flex flex-col gap-6">
        <BackLink />
        <Alert variant="destructive">
          <CircleAlert aria-hidden />
          <AlertTitle>{error ? 'Could not load this quotation' : 'Quotation not found'}</AlertTitle>
          <AlertDescription>
            {error ? quotationErrorMessage(error) : 'It does not exist in your organization, or the link is wrong.'}
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  return <QuotationView quotation={quotation} />
}

function QuotationView({ quotation }: { quotation: Quotation }) {
  const canReadCustomers = usePermission(PERMISSIONS.customerRead)
  const { data: customers } = useCustomerNames([quotation.customerId])
  const customer = customers?.[quotation.customerId]
  const revision = quotation.currentRevision
  const live = quotation.status === 'QUOTED' || quotation.status === 'DRAFT'
  const expired = live && isExpired(quotation.expiresAt)
  const daysLeft = daysUntil(quotation.expiresAt)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <BackLink />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex size-12 items-center justify-center rounded-lg bg-primary/10 text-primary dark:bg-primary/30 dark:text-primary-foreground">
              <FileText className="size-6" aria-hidden />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-mono text-2xl font-semibold tracking-tight">{quotation.quoteNumber}</h1>
                <QuotationStatusBadge status={quotation.status} expiresAt={quotation.expiresAt} />
                {quotation.currentRevisionNumber > 1 && (
                  <span className="text-sm text-muted-foreground">revision {quotation.currentRevisionNumber}</span>
                )}
              </div>
              <p className="text-muted-foreground">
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
                )}{' '}
                · {revision.product.productName} · {revision.product.planName}
              </p>
            </div>
          </div>
          <QuotationActions quotation={quotation} />
        </div>
      </div>

      {expired ? (
        <Alert>
          <Clock aria-hidden />
          <AlertTitle>This quote expired on {formatDate(quotation.expiresAt)}</AlertTitle>
          <AlertDescription>It can no longer be accepted or revised. Create a new quotation for the customer.</AlertDescription>
        </Alert>
      ) : (
        live && (
          <Alert>
            <Clock aria-hidden />
            <AlertTitle>
              Valid until {formatDateTime(quotation.expiresAt)}
              {daysLeft <= 7 && ` · ${daysLeft} day${daysLeft === 1 ? '' : 's'} left`}
            </AlertTitle>
            <AlertDescription>Revising the quote prices it again and restarts the 30 days.</AlertDescription>
          </Alert>
        )
      )}

      {quotation.status === 'ACCEPTED' && (
        <Alert>
          <FileSignature aria-hidden />
          <AlertTitle>Accepted {formatDateTime(quotation.acceptedAt)}</AlertTitle>
          <AlertDescription>
            {quotation.application ? (
              <Link to={`/applications/${quotation.application.id}`} className="inline-flex items-center gap-1 hover:underline">
                Continue with application {quotation.application.applicationNumber}
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            ) : (
              'An application was opened from this quotation.'
            )}
          </AlertDescription>
        </Alert>
      )}

      {(quotation.status === 'REJECTED' || quotation.status === 'CANCELLED') && quotation.statusReason && (
        <Alert>
          <AlertTitle>
            {QUOTATION_STATUS_LABELS[quotation.status]} {formatDateTime(quotation.closedAt)}
          </AlertTitle>
          <AlertDescription>{quotation.statusReason}</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="revisions">Revisions ({quotation.revisions.length})</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
          <Card>
            <CardHeader>
              <CardTitle>Terms</CardTitle>
              <CardDescription>Revision {revision.revisionNumber}, priced {formatDateTime(revision.createdAt)}.</CardDescription>
            </CardHeader>
            <CardContent>
              <RevisionTerms revision={revision} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Premium</CardTitle>
            </CardHeader>
            <CardContent>
              <PremiumBreakdownView
                premium={revision.premium}
                paymentFrequency={revision.paymentFrequency}
                pricingRuleVersion={revision.pricingRuleVersion}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="revisions">
          <Card className="gap-0 py-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Revision</TableHead>
                  <TableHead>Priced</TableHead>
                  <TableHead className="hidden md:table-cell">Cover</TableHead>
                  <TableHead className="text-right">Premium</TableHead>
                  <TableHead className="pr-4">Reason</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...quotation.revisions]
                  .sort((a, b) => b.revisionNumber - a.revisionNumber)
                  .map((r) => (
                    <TableRow key={r.revisionNumber}>
                      <TableCell className="pl-4 font-medium">
                        {r.revisionNumber}
                        {r.revisionNumber === quotation.currentRevisionNumber && (
                          <span className="ml-1 text-xs font-normal text-muted-foreground">(current)</span>
                        )}
                      </TableCell>
                      <TableCell>{formatDateTime(r.createdAt)}</TableCell>
                      <TableCell className="hidden md:table-cell">
                        {r.product.planName} · {formatDate(r.period.startDate)} – {formatDate(r.period.endDate)} ·{' '}
                        {r.insureds.length} insured
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatMoney(r.premium.totalPremium, r.premium.currency)}
                      </TableCell>
                      <TableCell className="pr-4 whitespace-normal text-muted-foreground">
                        {r.changeReason ?? (r.revisionNumber === 1 ? 'First quote' : '—')}
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardContent>
              <ol className="flex flex-col gap-4">
                {[...quotation.statusHistory]
                  .sort((a, b) => b.sequence - a.sequence)
                  .map((change) => (
                    <li key={change.sequence} className="flex gap-3">
                      <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" aria-hidden />
                      <div>
                        <p className="font-medium">
                          {change.fromStatus
                            ? `${QUOTATION_STATUS_LABELS[change.fromStatus]} → ${QUOTATION_STATUS_LABELS[change.toStatus]}`
                            : QUOTATION_STATUS_LABELS[change.toStatus]}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {formatDateTime(change.occurredAt)}
                          {change.actorId && ` · by ${change.actorId.slice(0, 8)}`}
                        </p>
                        {change.reason && <p className="mt-1 text-sm">{change.reason}</p>}
                      </div>
                    </li>
                  ))}
              </ol>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
