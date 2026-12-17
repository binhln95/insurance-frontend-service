import { ArrowLeft, CircleAlert, FileSignature, Info } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { ButtonLink } from '@/components/button-link'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ApplicantSection } from '@/features/applications/components/ApplicantSection'
import { ApplicationStatusBadge } from '@/features/applications/components/ApplicationStatusBadge'
import { DocumentsSection } from '@/features/applications/components/DocumentsSection'
import { InformationRequestsSection } from '@/features/applications/components/InformationRequestsSection'
import { InsuredPartiesSection } from '@/features/applications/components/InsuredPartiesSection'
import { SubmissionPanel } from '@/features/applications/components/SubmissionPanel'
import { ApplicationPolicyPanel } from '@/features/policies/components/ApplicationPolicyPanel'
import { useApplication } from '@/features/applications/hooks'
import { APPLICATION_STATUS_LABELS } from '@/features/applications/labels'
import type { Application } from '@/features/applications/types'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { useCustomerNames } from '@/features/customers/hooks'
import { PremiumBreakdownView } from '@/features/quotations/components/PremiumBreakdownView'
import { RevisionTerms } from '@/features/quotations/components/RevisionTerms'
import { quotationErrorMessage } from '@/features/quotations/errors'
import { formatDateTime } from '@/lib/format'

function BackLink() {
  return (
    <ButtonLink to="/applications" variant="ghost" size="sm" className="-ml-2 w-fit">
      <ArrowLeft aria-hidden />
      Applications
    </ButtonLink>
  )
}

export function ApplicationDetailPage() {
  const { applicationId = '' } = useParams()
  const { data: application, error, isPending } = useApplication(applicationId)

  if (isPending) {
    return (
      <div className="flex flex-col gap-6">
        <BackLink />
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (error || !application) {
    return (
      <div className="flex flex-col gap-6">
        <BackLink />
        <Alert variant="destructive">
          <CircleAlert aria-hidden />
          <AlertTitle>{error ? 'Could not load this application' : 'Application not found'}</AlertTitle>
          <AlertDescription>
            {error ? quotationErrorMessage(error) : 'It does not exist in your organization, or the link is wrong.'}
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  return <ApplicationView application={application} />
}

const STATUS_NOTES: Partial<Record<Application['status'], string>> = {
  SUBMITTED: 'Submitted for underwriting. It can no longer be changed unless underwriting asks for more information.',
  UNDER_REVIEW: 'Underwriting is assessing the application.',
  APPROVED: 'Underwriting approved the application. The policy is issued from it.',
  REJECTED: 'Underwriting declined the application.',
  WITHDRAWN: 'The application was withdrawn.',
}

function ApplicationView({ application }: { application: Application }) {
  const canReadQuotations = usePermission(PERMISSIONS.quotationRead)
  const canReadCustomers = usePermission(PERMISSIONS.customerRead)
  const { data: customers } = useCustomerNames([application.customerId])
  const customer = customers?.[application.customerId]
  const quote = application.acceptedQuotation
  const note = STATUS_NOTES[application.status]

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <BackLink />
        <div className="flex items-center gap-3">
          <div className="flex size-12 items-center justify-center rounded-lg bg-primary/10 text-primary dark:bg-primary/30 dark:text-primary-foreground">
            <FileSignature className="size-6" aria-hidden />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-mono text-2xl font-semibold tracking-tight">{application.applicationNumber}</h1>
              <ApplicationStatusBadge status={application.status} />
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
              · {quote.product.productName} · {quote.product.planName} · from{' '}
              {canReadQuotations ? (
                <Link to={`/quotations/${quote.quotationId}`} className="font-mono text-foreground hover:underline">
                  {quote.quoteNumber}
                </Link>
              ) : (
                <span className="font-mono">{quote.quoteNumber}</span>
              )}
            </p>
          </div>
        </div>
      </div>

      {note && (
        <Alert>
          <Info aria-hidden />
          <AlertTitle>
            {APPLICATION_STATUS_LABELS[application.status]}
            {application.decidedAt && ` ${formatDateTime(application.decidedAt)}`}
            {!application.decidedAt && application.submittedAt && ` ${formatDateTime(application.submittedAt)}`}
          </AlertTitle>
          <AlertDescription>
            {application.statusReason ?? note}
            {application.underwritingReference && ` Underwriting reference: ${application.underwritingReference}.`}
          </AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="details">
        <TabsList>
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="quote">Accepted quote</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="details" className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="flex flex-col gap-6">
            <InformationRequestsSection application={application} />
            <ApplicantSection application={application} />
            <InsuredPartiesSection application={application} />
            <DocumentsSection application={application} />
          </div>
          <div className="flex flex-col gap-6 xl:sticky xl:top-20">
            <SubmissionPanel application={application} />
            <ApplicationPolicyPanel application={application} />
          </div>
        </TabsContent>

        <TabsContent value="quote" className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
          <Card>
            <CardHeader>
              <CardTitle>
                {quote.quoteNumber} revision {quote.revisionNumber}
              </CardTitle>
              <CardDescription>
                Accepted {formatDateTime(quote.acceptedAt)}. These terms are kept as accepted and never change.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <RevisionTerms revision={{ ...quote, riskAttributes: [], changeReason: null, createdBy: null, createdAt: quote.acceptedAt }} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Premium</CardTitle>
            </CardHeader>
            <CardContent>
              <PremiumBreakdownView
                premium={quote.premium}
                paymentFrequency={quote.paymentFrequency}
                pricingRuleVersion={quote.pricingRuleVersion}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardContent>
              <ol className="flex flex-col gap-4">
                {[...application.statusHistory]
                  .sort((a, b) => b.sequence - a.sequence)
                  .map((change) => (
                    <li key={change.sequence} className="flex gap-3">
                      <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" aria-hidden />
                      <div>
                        <p className="font-medium">
                          {change.fromStatus
                            ? `${APPLICATION_STATUS_LABELS[change.fromStatus]} → ${APPLICATION_STATUS_LABELS[change.toStatus]}`
                            : APPLICATION_STATUS_LABELS[change.toStatus]}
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
