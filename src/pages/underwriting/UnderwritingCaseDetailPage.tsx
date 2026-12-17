import { ArrowLeft, CircleAlert, ClipboardCheck, Info } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { ButtonLink } from '@/components/button-link'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { useCustomerNames } from '@/features/customers/hooks'
import { useProductNames } from '@/features/products/hooks'
import { AssessmentSection } from '@/features/underwriting/components/AssessmentSection'
import { CaseActionsPanel } from '@/features/underwriting/components/CaseActionsPanel'
import { CaseStatusBadge, DecisionBadge } from '@/features/underwriting/components/badges'
import { DecisionsSection } from '@/features/underwriting/components/DecisionsSection'
import { RiskSnapshotSection } from '@/features/underwriting/components/RiskSnapshotSection'
import { underwritingErrorMessage } from '@/features/underwriting/errors'
import { useUnderwritingCase } from '@/features/underwriting/hooks'
import { CASE_STATUS_LABELS, CHANNEL_LABELS, historyActionLabel, shortId } from '@/features/underwriting/labels'
import type { UnderwritingCase } from '@/features/underwriting/types'
import { formatDateTime } from '@/lib/format'

function BackLink() {
  return (
    <ButtonLink to="/underwriting" variant="ghost" size="sm" className="-ml-2 w-fit">
      <ArrowLeft aria-hidden />
      Underwriting
    </ButtonLink>
  )
}

export function UnderwritingCaseDetailPage() {
  const { caseId = '' } = useParams()
  const { data, error, isPending } = useUnderwritingCase(caseId)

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
          <AlertTitle>{error ? 'Could not load this case' : 'Case not found'}</AlertTitle>
          <AlertDescription>
            {error ? underwritingErrorMessage(error) : 'It does not exist in your organization, or the link is wrong.'}
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  return <CaseView underwritingCase={data} />
}

const STATUS_NOTES: Partial<Record<UnderwritingCase['status'], string>> = {
  SUBMITTED: 'Submitted and waiting to be assessed.',
  ASSESSING: 'The rules are assessing the case.',
  PENDING_INFORMATION: 'Waiting for the application to provide the requested information. The rules run again when it arrives.',
  CANCELLED: 'The case was cancelled.',
}

function CaseView({ underwritingCase: c }: { underwritingCase: UnderwritingCase }) {
  const canReview = usePermission(PERMISSIONS.underwritingReview)
  const canReadApplications = usePermission(PERMISSIONS.applicationRead)
  const canReadQuotations = usePermission(PERMISSIONS.quotationRead)
  const canReadCustomers = usePermission(PERMISSIONS.customerRead)
  const { data: customers } = useCustomerNames([c.customerId])
  const { data: products } = useProductNames()
  const customer = customers?.[c.customerId]
  const product = products?.[c.productId]
  const note = STATUS_NOTES[c.status]
  const pendingRequest =
    c.status === 'PENDING_INFORMATION' ? c.decision?.requestedItems ?? [] : []

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <BackLink />
        <div className="flex items-center gap-3">
          <div className="flex size-12 items-center justify-center rounded-lg bg-primary/10 text-primary dark:bg-primary/30 dark:text-primary-foreground">
            <ClipboardCheck className="size-6" aria-hidden />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-mono text-2xl font-semibold tracking-tight">{c.applicationNumber ?? shortId(c.id)}</h1>
              <CaseStatusBadge status={c.status} />
              {c.status === 'COMPLETED' && c.decision && <DecisionBadge decision={c.decision.decisionType} />}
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
              )}
              {' · '}
              {product?.name ?? 'Product'} · attempt {c.attemptNumber} · {CHANNEL_LABELS[c.channel].toLowerCase()}{' '}
              {formatDateTime(c.submittedAt)}
            </p>
            <p className="flex flex-wrap gap-x-3 text-sm">
              {c.applicationId && canReadApplications && (
                <Link to={`/applications/${c.applicationId}`} className="hover:underline">
                  Open application
                </Link>
              )}
              {canReadQuotations && (
                <Link to={`/quotations/${c.quotationId}`} className="hover:underline">
                  Open quotation
                </Link>
              )}
            </p>
          </div>
        </div>
      </div>

      {note && (
        <Alert>
          <Info aria-hidden />
          <AlertTitle>{CASE_STATUS_LABELS[c.status]}</AlertTitle>
          <AlertDescription>
            {note}
            {pendingRequest.length > 0 && ` Requested: ${pendingRequest.join(', ')}.`}
          </AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="assessment">
        <TabsList>
          <TabsTrigger value="assessment">Assessment</TabsTrigger>
          {canReview && <TabsTrigger value="risk">Risk details</TabsTrigger>}
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="assessment" className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="flex flex-col gap-6">
            <AssessmentSection
              key={c.currentAssessment?.id ?? 'none'}
              assessments={c.assessments}
              currentId={c.currentAssessment?.id ?? null}
            />
            <DecisionsSection decisions={c.decisions} />
          </div>
          <div className="flex flex-col gap-6 xl:sticky xl:top-20">
            <CaseActionsPanel underwritingCase={c} />
          </div>
        </TabsContent>

        {canReview && (
          <TabsContent value="risk">
            <RiskSnapshotSection caseId={c.id} />
          </TabsContent>
        )}

        <TabsContent value="history">
          <Card>
            <CardContent>
              <ol className="flex flex-col gap-4">
                {[...c.history]
                  .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))
                  .map((entry) => (
                    <li key={entry.id} className="flex gap-3">
                      <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" aria-hidden />
                      <div>
                        <p className="font-medium">
                          {historyActionLabel(entry.action)}
                          {entry.fromStatus !== entry.toStatus && (
                            <span className="font-normal text-muted-foreground">
                              {' · '}
                              {entry.fromStatus
                                ? `${CASE_STATUS_LABELS[entry.fromStatus]} → ${CASE_STATUS_LABELS[entry.toStatus]}`
                                : CASE_STATUS_LABELS[entry.toStatus]}
                            </span>
                          )}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {formatDateTime(entry.occurredAt)}
                          {entry.actorId && ` · by ${shortId(entry.actorId)}`}
                        </p>
                        {entry.note && <p className="mt-1 text-sm">{entry.note}</p>}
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
