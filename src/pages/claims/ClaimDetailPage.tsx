import { ArrowLeft, CircleAlert, Info, ShieldAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { ButtonLink } from '@/components/button-link'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAuth } from '@/features/auth/auth-context'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { ClaimStatusBadge } from '@/features/claims/components/badges'
import { ClaimActionsPanel } from '@/features/claims/components/ClaimActionsPanel'
import { AssessmentsSection, PolicyCheckCard, SettlementCard } from '@/features/claims/components/ClaimCards'
import { ClaimDocumentsSection } from '@/features/claims/components/ClaimDocumentsSection'
import { claimErrorMessage } from '@/features/claims/errors'
import { useClaim } from '@/features/claims/hooks'
import { CLAIM_STATUS_LABELS, claimTypeLabel, currentAssessment, documentTypeLabel } from '@/features/claims/labels'
import type { Claim } from '@/features/claims/types'
import { useCustomerNames } from '@/features/customers/hooks'
import { actorLabel } from '@/features/policies/labels'
import { formatDateTime, formatMoney } from '@/lib/format'

function BackLink() {
  return (
    <ButtonLink to="/claims" variant="ghost" size="sm" className="-ml-2 w-fit">
      <ArrowLeft aria-hidden />
      Claims
    </ButtonLink>
  )
}

export function ClaimDetailPage() {
  const { claimId = '' } = useParams()
  const { data, error, isPending } = useClaim(claimId)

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
          <AlertTitle>{error ? 'Could not load this claim' : 'Claim not found'}</AlertTitle>
          <AlertDescription>
            {error ? claimErrorMessage(error) : 'It does not exist in your organization, or the link is wrong.'}
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  return <ClaimView claim={data} />
}

/** An explanation of the status, when it needs one. */
function statusNote(c: Claim): string | null {
  const lastReason = [...c.history].reverse().find((h) => h.newStatus === c.status)?.reason
  switch (c.status) {
    case 'SUBMITTED':
      return 'New claim, waiting for a claims officer to start the review.'
    case 'PENDING_DOCUMENTS':
      return `Waiting for: ${c.requestedDocumentTypes.map(documentTypeLabel).join(', ') || 'documents'}.${lastReason ? ` ${lastReason}` : ''}`
    case 'APPROVED':
      return `Approved for ${formatMoney(c.approvedAmount, c.currency)}. Create the settlement to pay it out.`
    case 'PENDING_PAYOUT':
      return 'The payout was requested from the Payment service.'
    case 'SETTLED':
      return `Paid out ${formatMoney(c.approvedAmount, c.currency)}. The claim is closed.`
    case 'REJECTED':
      return `Rejected${lastReason ? `: ${lastReason}` : '.'} Rejection is final.`
    case 'WITHDRAWN':
      return `Withdrawn${lastReason ? `: ${lastReason}` : '.'}`
    default:
      return null
  }
}

const TABS = ['overview', 'documents', 'assessments', 'history']

function ClaimView({ claim: c }: { claim: Claim }) {
  const { user } = useAuth()
  const [params] = useSearchParams()
  const tab = params.get('tab')
  const canReadCustomers = usePermission(PERMISSIONS.customerRead)
  const canReadPolicies = usePermission(PERMISSIONS.policyRead)
  const { data: customers } = useCustomerNames([c.customerId])
  const customer = customers?.[c.customerId]
  const note = statusNote(c)
  const toVerify = c.documents.filter((d) => d.verificationStatus === 'UPLOADED').length
  const assessment = currentAssessment(c)

  const rows: [string, ReactNode][] = [
    ['Type', claimTypeLabel(c.claimType)],
    ['Incident', formatDateTime(c.incidentDate)],
    ['Claimed', <span key="claimed" className="tabular-nums">{formatMoney(c.claimedAmount, c.currency)}</span>],
    ['Recommended', assessment ? <span key="rec" className="tabular-nums">{formatMoney(assessment.recommendedAmount, c.currency)}</span> : '—'],
    ['Approved', c.approvedAmount != null ? <span key="app" className="tabular-nums">{formatMoney(c.approvedAmount, c.currency)}</span> : '—'],
    ['Submitted', `${formatDateTime(c.submittedAt)} · by ${actorLabel(c.submittedBy, user?.id)}`],
    ['Assessor', c.assessorId ? actorLabel(c.assessorId, user?.id) : 'Not assigned'],
  ]

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <BackLink />
        <div className="flex items-center gap-3">
          <div className="flex size-12 items-center justify-center rounded-lg bg-primary/10 text-primary dark:bg-primary/30 dark:text-primary-foreground">
            <ShieldAlert className="size-6" aria-hidden />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-mono text-2xl font-semibold tracking-tight">{c.claimNumber}</h1>
              <ClaimStatusBadge status={c.status} />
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
              {claimTypeLabel(c.claimType)}
              {' · '}
              {canReadPolicies ? (
                <Link to={`/policies/${c.policyId}?tab=claims`} className="font-mono text-foreground hover:underline">
                  {c.policyCheck?.policyNumber ?? 'Policy'}
                </Link>
              ) : (
                <span className="font-mono">{c.policyCheck?.policyNumber ?? 'Policy'}</span>
              )}
            </p>
          </div>
        </div>
      </div>

      {note && (
        <Alert>
          <Info aria-hidden />
          <AlertTitle>{CLAIM_STATUS_LABELS[c.status]}</AlertTitle>
          <AlertDescription>{note}</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue={tab && TABS.includes(tab) ? tab : 'overview'}>
        <TabsList className="flex-wrap">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="documents">
            Documents
            {toVerify > 0 && <CountBadge count={toVerify} />}
          </TabsTrigger>
          <TabsTrigger value="assessments">Assessments</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="flex flex-col gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Claim</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
                  {rows.map(([label, value]) => (
                    <div key={label} className="contents">
                      <dt className="text-muted-foreground">{label}</dt>
                      <dd className="min-w-0 break-words">{value}</dd>
                    </div>
                  ))}
                </dl>
                <div>
                  <p className="text-sm text-muted-foreground">What happened</p>
                  <p className="mt-1 whitespace-pre-wrap">{c.incidentDescription}</p>
                </div>
              </CardContent>
            </Card>
            {c.settlement && <SettlementCard claim={c} settlement={c.settlement} />}
            <PolicyCheckCard claim={c} />
          </div>
          <div className="flex flex-col gap-6 xl:sticky xl:top-20">
            <ClaimActionsPanel claim={c} />
          </div>
        </TabsContent>

        <TabsContent value="documents">
          <ClaimDocumentsSection claim={c} />
        </TabsContent>

        <TabsContent value="assessments">
          <AssessmentsSection claim={c} />
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardContent>
              <ol className="flex flex-col gap-4">
                {[...c.history]
                  .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                  .map((entry) => (
                    <li key={entry.id} className="flex gap-3">
                      <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" aria-hidden />
                      <div className="min-w-0">
                        <p className="font-medium">
                          {entry.previousStatus
                            ? `${CLAIM_STATUS_LABELS[entry.previousStatus]} → ${CLAIM_STATUS_LABELS[entry.newStatus]}`
                            : CLAIM_STATUS_LABELS[entry.newStatus]}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {formatDateTime(entry.createdAt)} · by {actorLabel(entry.changedBy, user?.id)}
                        </p>
                        {entry.reason && <p className="mt-1 text-sm">{entry.reason}</p>}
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

function CountBadge({ count }: { count: number }) {
  return (
    <span className="ml-1 rounded-full bg-amber-500/20 px-1.5 text-xs tabular-nums text-amber-700 dark:text-amber-300">
      {count}
    </span>
  )
}
