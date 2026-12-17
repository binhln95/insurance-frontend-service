import { ArrowLeft, CircleAlert, FileText, Info, ShieldCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { ButtonLink } from '@/components/button-link'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAuth } from '@/features/auth/auth-context'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { PolicyClaimsSection } from '@/features/claims/components/PolicyClaimsSection'
import { useCustomerNames } from '@/features/customers/hooks'
import { PolicyPaymentsSection } from '@/features/payments/components/PolicyPaymentsSection'
import { PolicyStatusBadge } from '@/features/policies/components/badges'
import { EndorsementsSection } from '@/features/policies/components/EndorsementsSection'
import { PartiesSection } from '@/features/policies/components/PartiesSection'
import { CoveragesTable } from '@/features/policies/components/PartyTables'
import { PolicyActionsPanel } from '@/features/policies/components/PolicyActionsPanel'
import { RenewalsSection } from '@/features/policies/components/RenewalsSection'
import { policyErrorMessage } from '@/features/policies/errors'
import { useEndorsements, usePolicy, useRenewals } from '@/features/policies/hooks'
import {
  actorLabel,
  CHANNEL_LABELS,
  codeLabel,
  historyActionLabel,
  PAYMENT_FREQUENCY_LABELS,
  POLICY_STATUS_LABELS,
} from '@/features/policies/labels'
import type { Policy } from '@/features/policies/types'
import { useProductNames } from '@/features/products/hooks'
import { formatDate, formatDateTime, formatMoney } from '@/lib/format'

function BackLink() {
  return (
    <ButtonLink to="/policies" variant="ghost" size="sm" className="-ml-2 w-fit">
      <ArrowLeft aria-hidden />
      Policies
    </ButtonLink>
  )
}

export function PolicyDetailPage() {
  const { policyId = '' } = useParams()
  const { data, error, isPending } = usePolicy(policyId)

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
          <AlertTitle>{error ? 'Could not load this policy' : 'Policy not found'}</AlertTitle>
          <AlertDescription>
            {error ? policyErrorMessage(error) : 'It does not exist in your organization, or the link is wrong.'}
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  return <PolicyView policy={data} />
}

/** An explanation of the status, when it needs one. */
function statusNote(p: Policy): string | null {
  switch (p.status) {
    case 'PENDING_PAYMENT':
      return 'Issued, waiting for the required payment. It is recorded when Payments confirms it, or by an administrator.'
    case 'PENDING_ACTIVATION':
      return `Waiting for coverage to start on ${formatDate(p.effectiveDate)}; it then activates automatically.`
    case 'SUSPENDED':
      return `Suspended ${formatDateTime(p.suspendedAt)}. Coverage is not in force; a policy suspended too long lapses.`
    case 'CANCELLED':
      return `Cancelled ${formatDateTime(p.cancelledAt)}, effective ${formatDate(p.cancellationEffectiveDate)}: ${p.cancellationReason ?? ''}`
    case 'EXPIRED':
      return `The term ended on ${formatDate(p.expirationDate)}. An expired policy can still be renewed.`
    case 'LAPSED':
      return 'Coverage lapsed after a suspension. The policy cannot return to force.'
    case 'REJECTED':
      return 'Issuance was rejected.'
    default:
      return null
  }
}

const TABS = ['contract', 'parties', 'payments', 'claims', 'endorsements', 'renewals', 'documents', 'history']

function PolicyView({ policy: p }: { policy: Policy }) {
  const { user } = useAuth()
  const [params] = useSearchParams()
  const tab = params.get('tab')
  const canReadCustomers = usePermission(PERMISSIONS.customerRead)
  const canReadApplications = usePermission(PERMISSIONS.applicationRead)
  const canReadQuotations = usePermission(PERMISSIONS.quotationRead)
  const canReadPayments = usePermission(PERMISSIONS.paymentRead)
  const canReadClaims = usePermission(PERMISSIONS.claimRead)
  const { data: customers } = useCustomerNames([p.customerId])
  const { data: products } = useProductNames()
  const endorsements = useEndorsements(p.id)
  const renewals = useRenewals(p.id)
  const customer = customers?.[p.customerId]
  const product = products?.[p.productId]
  const note = statusNote(p)
  const pendingEndorsements = endorsements.data?.filter((e) => e.status === 'PENDING_APPROVAL').length ?? 0
  const openRenewals = renewals.data?.filter((r) => r.status === 'OFFERED').length ?? 0
  const renewedAs = renewals.data?.find((r) => r.status === 'COMPLETED')

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <BackLink />
        <div className="flex items-center gap-3">
          <div className="flex size-12 items-center justify-center rounded-lg bg-primary/10 text-primary dark:bg-primary/30 dark:text-primary-foreground">
            <ShieldCheck className="size-6" aria-hidden />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-mono text-2xl font-semibold tracking-tight">{p.policyNumber}</h1>
              <PolicyStatusBadge status={p.status} />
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
              {product?.name ?? 'Product'} · {formatDate(p.effectiveDate)} – {formatDate(p.expirationDate)}
            </p>
            <p className="flex flex-wrap gap-x-3 text-sm">
              {p.previousPolicyId && (
                <Link to={`/policies/${p.previousPolicyId}`} className="hover:underline">
                  Renews the previous policy
                </Link>
              )}
              {renewedAs?.renewedPolicyId && (
                <Link to={`/policies/${renewedAs.renewedPolicyId}`} className="hover:underline">
                  Renewed as {renewedAs.renewedPolicyNumber}
                </Link>
              )}
              {p.applicationId && canReadApplications && (
                <Link to={`/applications/${p.applicationId}`} className="hover:underline">
                  Open application
                </Link>
              )}
              {p.quotationId && canReadQuotations && (
                <Link to={`/quotations/${p.quotationId}`} className="hover:underline">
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
          <AlertTitle>{POLICY_STATUS_LABELS[p.status]}</AlertTitle>
          <AlertDescription>{note}</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue={tab && TABS.includes(tab) ? tab : 'contract'}>
        <TabsList className="flex-wrap">
          <TabsTrigger value="contract">Contract</TabsTrigger>
          <TabsTrigger value="parties">Parties</TabsTrigger>
          {canReadPayments && <TabsTrigger value="payments">Payments</TabsTrigger>}
          {canReadClaims && <TabsTrigger value="claims">Claims</TabsTrigger>}
          <TabsTrigger value="endorsements">
            Endorsements
            {pendingEndorsements > 0 && <CountBadge count={pendingEndorsements} />}
          </TabsTrigger>
          <TabsTrigger value="renewals">
            Renewals
            {openRenewals > 0 && <CountBadge count={openRenewals} />}
          </TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="contract" className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="flex flex-col gap-6">
            <TermsCard policy={p} />
            <Card className="gap-0 pb-0">
              <CardHeader className="pb-4">
                <CardTitle>Coverages</CardTitle>
              </CardHeader>
              <CoveragesTable coverages={p.coverages} currency={p.currency} />
            </Card>
          </div>
          <div className="flex flex-col gap-6 xl:sticky xl:top-20">
            <PolicyActionsPanel policy={p} endorsements={endorsements.data} renewals={renewals.data} />
          </div>
        </TabsContent>

        <TabsContent value="parties">
          <PartiesSection policyId={p.id} />
        </TabsContent>

        {canReadPayments && (
          <TabsContent value="payments">
            <PolicyPaymentsSection policy={p} />
          </TabsContent>
        )}

        {canReadClaims && (
          <TabsContent value="claims">
            <PolicyClaimsSection policy={p} />
          </TabsContent>
        )}

        <TabsContent value="endorsements">
          {endorsements.error ? (
            <Alert variant="destructive">
              <AlertDescription>{policyErrorMessage(endorsements.error)}</AlertDescription>
            </Alert>
          ) : (
            <EndorsementsSection endorsements={endorsements.data} currency={p.currency} isPending={endorsements.isPending} />
          )}
        </TabsContent>

        <TabsContent value="renewals">
          {renewals.error ? (
            <Alert variant="destructive">
              <AlertDescription>{policyErrorMessage(renewals.error)}</AlertDescription>
            </Alert>
          ) : (
            <RenewalsSection renewals={renewals.data} isPending={renewals.isPending} />
          )}
        </TabsContent>

        <TabsContent value="documents">
          <DocumentsCard policy={p} />
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardContent>
              <ol className="flex flex-col gap-4">
                {[...p.history]
                  .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                  .map((entry) => (
                    <li key={entry.id} className="flex gap-3">
                      <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" aria-hidden />
                      <div className="min-w-0">
                        <p className="font-medium">
                          {historyActionLabel(entry.action)}
                          {entry.previousStatus !== entry.newStatus && (
                            <span className="font-normal text-muted-foreground">
                              {' · '}
                              {entry.previousStatus
                                ? `${POLICY_STATUS_LABELS[entry.previousStatus]} → ${POLICY_STATUS_LABELS[entry.newStatus]}`
                                : POLICY_STATUS_LABELS[entry.newStatus]}
                            </span>
                          )}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {formatDateTime(entry.createdAt)} · by {actorLabel(entry.performedBy, user?.id)}
                        </p>
                        {entry.reason && <p className="mt-1 text-sm">{entry.reason}</p>}
                        {entry.changes.length > 0 && (
                          <p className="mt-1 flex flex-wrap gap-1">
                            {entry.changes.map((change) => (
                              <Badge key={change.key} variant="outline" className="font-normal">
                                {codeLabel(change.key.replace(/([a-z])([A-Z])/g, '$1_$2'))}: {change.value}
                              </Badge>
                            ))}
                          </p>
                        )}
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

function TermsCard({ policy: p }: { policy: Policy }) {
  const { user } = useAuth()
  const rows: [string, ReactNode][] = [
    ['Period', `${formatDate(p.effectiveDate)} – ${formatDate(p.expirationDate)}`],
    [
      'Premium',
      <span key="premium" className="tabular-nums">
        {formatMoney(p.premiumAmount, p.currency)} · {PAYMENT_FREQUENCY_LABELS[p.paymentFrequency].toLowerCase()}
      </span>,
    ],
    [
      'Payment',
      p.paymentConfirmedAt
        ? `Confirmed ${formatDateTime(p.paymentConfirmedAt)} · ${p.paymentReference}`
        : p.paymentRequired
          ? 'Required before activation, not yet confirmed'
          : 'Not required before activation',
    ],
    ['Issued', `${formatDateTime(p.issuedAt)} · ${CHANNEL_LABELS[p.channel].toLowerCase()} · by ${actorLabel(p.issuedBy, user?.id)}`],
    ['Activated', formatDateTime(p.activatedAt)],
    ['Application', p.applicationNumber ?? '—'],
    ['Underwriting', p.underwritingReference ? <span className="font-mono text-xs">{p.underwritingReference}</span> : '—'],
  ]
  if (p.terminatedAt) rows.push(['Terminated', formatDateTime(p.terminatedAt)])

  return (
    <Card>
      <CardHeader>
        <CardTitle>Terms</CardTitle>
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
  )
}

function DocumentsCard({ policy: p }: { policy: Policy }) {
  if (p.documents.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
          <FileText className="size-8 text-muted-foreground" aria-hidden />
          <p className="font-medium">No documents</p>
          <p className="text-sm text-muted-foreground">Generated policy documents are registered here with their S3 location.</p>
        </CardContent>
      </Card>
    )
  }
  return (
    <Card className="gap-0 py-0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-4">Document</TableHead>
            <TableHead>Version</TableHead>
            <TableHead className="hidden md:table-cell">Storage key</TableHead>
            <TableHead className="pr-4">Generated</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {[...p.documents]
            .sort((a, b) => b.generatedAt.localeCompare(a.generatedAt))
            .map((d) => (
              <TableRow key={d.id}>
                <TableCell className="pl-4">
                  <div className="font-medium">{d.fileName}</div>
                  <div className="text-xs text-muted-foreground">{codeLabel(d.documentType)}</div>
                </TableCell>
                <TableCell className="tabular-nums">v{d.documentVersion}</TableCell>
                <TableCell className="hidden max-w-80 truncate font-mono text-xs md:table-cell" title={d.storageKey}>
                  {d.storageKey}
                </TableCell>
                <TableCell className="pr-4">{formatDateTime(d.generatedAt)}</TableCell>
              </TableRow>
            ))}
        </TableBody>
      </Table>
    </Card>
  )
}
