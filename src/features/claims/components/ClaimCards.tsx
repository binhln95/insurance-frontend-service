import { Copy, RefreshCw, ShieldCheck, ShieldX, Terminal } from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/form/dialogs'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useAuth } from '@/features/auth/auth-context'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { actorLabel } from '@/features/policies/labels'
import { formatDate, formatDateTime, formatMoney } from '@/lib/format'
import { claimErrorMessage } from '../errors'
import { useClaimMutation } from '../hooks'
import {
  ASSESSMENT_STATUS_LABELS,
  codeLabel,
  DECISION_LABELS,
  INELIGIBILITY_LABELS,
  RECOMMENDATION_LABELS,
  REJECTION_REASON_CODES,
} from '../labels'
import type { Claim, ClaimPolicyCheck, ClaimSettlement } from '../types'
import { SettlementStatusBadge } from './badges'

function Rows({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="min-w-0 break-words">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** What Policy said about cover on the incident date. Approval needs an eligible check. */
export function PolicyCheckCard({ claim: c }: { claim: Claim }) {
  const canReadPolicies = usePermission(PERMISSIONS.policyRead)
  const check: ClaimPolicyCheck | null = c.policyCheck

  if (!check) {
    return (
      <Alert>
        <ShieldX aria-hidden />
        <AlertTitle>Policy not checked</AlertTitle>
        <AlertDescription>
          The policy service could not be asked when the claim was submitted. Run the policy check before approving.
        </AlertDescription>
      </Alert>
    )
  }

  const policy = canReadPolicies ? (
    <Link to={`/policies/${c.policyId}?tab=claims`} className="font-mono hover:underline">
      {check.policyNumber}
    </Link>
  ) : (
    <span className="font-mono">{check.policyNumber}</span>
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {check.eligible ? (
            <ShieldCheck className="size-5 text-emerald-600" aria-hidden />
          ) : (
            <ShieldX className="size-5 text-destructive" aria-hidden />
          )}
          {check.eligible ? 'Covered on the incident date' : 'Not covered on the incident date'}
        </CardTitle>
        {!check.eligible && check.ineligibilityCode && (
          <CardDescription className="text-destructive">
            {INELIGIBILITY_LABELS[check.ineligibilityCode] ?? codeLabel(check.ineligibilityCode)}
          </CardDescription>
        )}
      </CardHeader>
      <CardContent>
        <Rows
          rows={[
            ['Policy', <span key="p">{policy} · {codeLabel(check.policyStatus)}</span>],
            ['Term', `${formatDate(check.effectiveDate)} – ${formatDate(check.expirationDate)}`],
            ...(check.cancellationEffectiveDate
              ? ([['Cancelled from', formatDate(check.cancellationEffectiveDate)]] as [string, ReactNode][])
              : []),
            ['Incident day', formatDate(check.incidentDate)],
            [
              'Coverages',
              check.coverageCodes.length > 0 ? (
                <span key="c" className="flex flex-wrap gap-1">
                  {check.coverageCodes.map((code) => (
                    <Badge key={code} variant="outline" className="font-normal">
                      {codeLabel(code)}
                    </Badge>
                  ))}
                </span>
              ) : (
                '—'
              ),
            ],
            ['Checked', formatDateTime(check.checkedAt)],
          ]}
        />
      </CardContent>
    </Card>
  )
}

/** The payout of an approved claim, executed by the Payment service. */
export function SettlementCard({ claim: c, settlement: s }: { claim: Claim; settlement: ClaimSettlement }) {
  const { user } = useAuth()
  const canSettle = usePermission(PERMISSIONS.claimApprove)
  const [retrying, setRetrying] = useState(false)
  const retry = useClaimMutation('retryClaimPayout')
  const command = `make payout SETTLEMENT=${s.id} TENANT=${c.tenantId} AMOUNT=${s.settlementAmount} CURRENCY=${s.currency} ATTEMPT=${s.payoutAttempt}`

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          Settlement <span className="font-mono text-base">{s.settlementNumber}</span>
          <SettlementStatusBadge status={s.status} />
        </CardTitle>
        <CardDescription>
          {s.status === 'PAID'
            ? `Paid ${formatDateTime(s.paidAt)}.`
            : s.status === 'PAYOUT_FAILED'
              ? `The payout failed${s.lastFailureCode ? ` (${codeLabel(s.lastFailureCode)})` : ''}. Check the payee, then request it again.`
              : 'Waiting for the Payment service to confirm the payout.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Rows
          rows={[
            ['Amount', <span key="a" className="tabular-nums">{formatMoney(s.settlementAmount, s.currency)}</span>],
            ['Payee', s.payeeReference],
            ['Attempt', String(s.payoutAttempt)],
            ['Payment reference', s.paymentReference ? <span key="r" className="font-mono text-xs">{s.paymentReference}</span> : '—'],
            ['Requested', `${formatDateTime(s.requestedAt)} · by ${actorLabel(s.createdBy, user?.id)}`],
          ]}
        />
        {s.status === 'PAYOUT_FAILED' && canSettle && (
          <Button className="w-fit" onClick={() => setRetrying(true)}>
            <RefreshCw aria-hidden />
            Request the payout again
          </Button>
        )}
        {s.status === 'PAYOUT_REQUESTED' && import.meta.env.DEV && (
          <div className="flex flex-col gap-2 rounded-md border border-dashed p-3 text-sm">
            <p className="flex items-center gap-2 font-medium">
              <Terminal className="size-4" aria-hidden />
              Local development
            </p>
            <p className="text-muted-foreground">
              No Payment service executes claim payouts locally. Play its answer from insurance-claims-service (add{' '}
              <code>FAIL=ACCOUNT_CLOSED</code> for a failure):
            </p>
            <div className="flex items-start gap-2">
              <code className="min-w-0 flex-1 break-all rounded bg-muted px-2 py-1 font-mono text-xs">{command}</code>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Copy command"
                onClick={() => void navigator.clipboard.writeText(command).then(() => toast.success('Command copied.'))}
              >
                <Copy aria-hidden />
              </Button>
            </div>
          </div>
        )}
      </CardContent>

      <ConfirmDialog
        open={retrying}
        onOpenChange={setRetrying}
        title="Request the payout again?"
        description={`Sends payout attempt ${s.payoutAttempt + 1} of ${formatMoney(s.settlementAmount, s.currency)} to ${s.payeeReference}.`}
        confirmLabel="Request payout"
        destructive={false}
        errorMessage={claimErrorMessage}
        onConfirm={async () => {
          await retry.mutateAsync({ settlementId: s.id })
          toast.success('Payout requested again.')
        }}
      />
    </Card>
  )
}

/** Assessments (newest first) and the decisions taken on them. */
export function AssessmentsSection({ claim: c }: { claim: Claim }) {
  const { user } = useAuth()
  const assessments = [...c.assessments].sort((a, b) => b.assessmentNumber - a.assessmentNumber)
  const decisions = [...c.decisions].sort((a, b) => b.decidedAt.localeCompare(a.decidedAt))
  const money = (amount: number | null) => formatMoney(amount, c.currency)

  return (
    <div className="flex flex-col gap-6">
      <Card className="gap-0 pb-0">
        <CardHeader className="pb-4">
          <CardTitle>Assessments</CardTitle>
          <CardDescription>A new assessment supersedes the previous one, which is kept.</CardDescription>
        </CardHeader>
        {assessments.length === 0 ? (
          <CardContent className="pb-6 text-sm text-muted-foreground">Not assessed yet.</CardContent>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-6">#</TableHead>
                <TableHead className="text-right">Assessed</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Deductible</TableHead>
                <TableHead className="text-right">Recommended</TableHead>
                <TableHead className="pr-6">Recommendation</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {assessments.map((a) => (
                <TableRow key={a.id} className={a.status === 'SUPERSEDED' ? 'text-muted-foreground' : undefined}>
                  <TableCell className="pl-6 align-top">
                    <div className="font-medium tabular-nums">#{a.assessmentNumber}</div>
                    <div className="text-xs text-muted-foreground">{ASSESSMENT_STATUS_LABELS[a.status]}</div>
                  </TableCell>
                  <TableCell className="text-right align-top tabular-nums">{money(a.assessedAmount)}</TableCell>
                  <TableCell className="hidden text-right align-top tabular-nums sm:table-cell">{money(a.deductibleAmount)}</TableCell>
                  <TableCell className="text-right align-top font-medium tabular-nums">{money(a.recommendedAmount)}</TableCell>
                  <TableCell className="max-w-80 pr-6 align-top whitespace-normal">
                    <div>{RECOMMENDATION_LABELS[a.recommendation]}</div>
                    <div className="text-xs text-muted-foreground">
                      {formatDateTime(a.assessedAt)} · by {actorLabel(a.assessorId, user?.id)}
                    </div>
                    {a.assessmentNotes && <p className="mt-1 text-sm">{a.assessmentNotes}</p>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Decisions</CardTitle>
        </CardHeader>
        <CardContent>
          {decisions.length === 0 ? (
            <p className="text-sm text-muted-foreground">No decision yet.</p>
          ) : (
            <ol className="flex flex-col gap-4">
              {decisions.map((d) => (
                <li key={d.id} className="flex flex-col gap-0.5">
                  <p className="font-medium">
                    {DECISION_LABELS[d.decision]}
                    {d.approvedAmount != null && <span className="tabular-nums"> · {money(d.approvedAmount)}</span>}
                    {d.reasonCode && (
                      <span className="font-normal text-muted-foreground">
                        {' · '}
                        {REJECTION_REASON_CODES[d.reasonCode] ?? codeLabel(d.reasonCode)}
                      </span>
                    )}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {formatDateTime(d.decidedAt)} · by {actorLabel(d.decidedBy, user?.id)}
                    {d.assessmentNumber != null && ` · on assessment #${d.assessmentNumber}`}
                  </p>
                  <p className="text-sm">{d.decisionReason}</p>
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
