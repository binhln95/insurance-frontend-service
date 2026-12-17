import { ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { FormDialog } from '@/components/form/dialogs'
import { FormField } from '@/components/form/fields'
import { formReader } from '@/components/form/form-reader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import type { Application, PartyAddress } from '@/features/applications/types'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { useCaseSearch } from '@/features/underwriting/hooks'
import { formatDate, formatMoney } from '@/lib/format'
import { policyErrorMessage } from '../errors'
import { useApplicationPolicy, useIssuePolicy } from '../hooks'
import { PAYMENT_FREQUENCY_LABELS } from '../labels'
import type { IssuePolicyInput } from '../types'
import { PolicyStatusBadge } from './badges'

const APPROVALS = ['APPROVED', 'APPROVED_WITH_CONDITIONS']

/**
 * On an approved application: the policy issued from it, or (when the automatic issuance has not happened)
 * a way to issue it manually.
 */
export function ApplicationPolicyPanel({ application }: { application: Application }) {
  const canRead = usePermission(PERMISSIONS.policyRead)
  const canIssue = usePermission(PERMISSIONS.policyIssue)
  const approved = application.status === 'APPROVED'
  const { data, isPending } = useApplicationPolicy(application.id, approved)
  const [open, setOpen] = useState(false)

  if (!approved || !canRead) return null
  if (isPending) return <Skeleton className="h-32 w-full" />

  const policy = data?.items[0]
  if (policy) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Policy</CardTitle>
          <CardDescription>Issued from this application.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <Link to={`/policies/${policy.id}`} className="font-mono font-medium hover:underline">
              {policy.policyNumber}
            </Link>
            <PolicyStatusBadge status={policy.status} />
          </div>
          <p className="text-muted-foreground">
            {formatDate(policy.effectiveDate)} – {formatDate(policy.expirationDate)} ·{' '}
            {formatMoney(policy.premiumAmount, policy.currency)}
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>No policy yet</CardTitle>
        <CardDescription>
          The policy is issued automatically once the approval reaches the policy service. If it does not arrive, it can be
          issued here.
        </CardDescription>
      </CardHeader>
      {canIssue && (
        <CardContent>
          <Button className="w-full" onClick={() => setOpen(true)}>
            <ShieldCheck aria-hidden />
            Issue policy
          </Button>
          {open && <IssuePolicyDialog application={application} open={open} onOpenChange={setOpen} />}
        </CardContent>
      )}
    </Card>
  )
}

function formatAddress(address: PartyAddress | null): string | null {
  if (!address) return null
  return [address.line1, address.line2, address.city, address.state, address.postalCode, address.countryCode]
    .filter(Boolean)
    .join(', ')
}

/** The issuance request from the application's accepted terms and parties, with the approving decision. */
function issueInput(application: Application, decisionId: string, effectiveDate: string, expirationDate: string): IssuePolicyInput {
  const quote = application.acceptedQuotation
  const applicant = application.applicant
  return {
    applicationId: application.id,
    underwritingDecisionId: decisionId,
    customerId: application.customerId,
    productId: application.productId,
    effectiveDate,
    expirationDate,
    premiumAmount: quote.premium.totalPremium,
    currency: quote.premium.currency,
    paymentFrequency: quote.paymentFrequency,
    coverages: quote.coverages.map((c) => ({ coverageCode: c.code, coverageName: c.name, sumInsured: null, premiumAmount: null })),
    // Stable per application: sending the request again returns the policy it created.
    idempotencyKey: `application-${application.id}`,
    applicationNumber: application.applicationNumber,
    quotationId: quote.quotationId,
    productVersionId: quote.product.versionId,
    planId: quote.product.planId,
    policyholder: applicant && {
      partyType: applicant.type,
      fullName: applicant.name,
      dateOfBirth: applicant.dateOfBirthOrIncorporation,
      identificationNumber: applicant.identification?.number ?? null,
      email: applicant.email,
      phoneNumber: applicant.phone,
      address: formatAddress(applicant.address),
    },
    insuredParties: application.insuredParties.map((p) => ({
      fullName: p.information.name,
      relationship: p.relationship ?? 'OTHER',
      customerId: null,
      dateOfBirth: p.information.dateOfBirth,
      gender: p.information.gender,
      identificationNumber: p.information.identification?.number ?? null,
    })),
    beneficiaries: null,
  }
}

function IssuePolicyDialog({
  application,
  open,
  onOpenChange,
}: {
  application: Application
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const navigate = useNavigate()
  const issue = useIssuePolicy()
  const canReadUnderwriting = usePermission(PERMISSIONS.underwritingRead)
  const cases = useCaseSearch({ applicationId: application.id }, { page: 1, pageSize: 20 })
  const approving = cases.data?.items.find((c) => c.decision && APPROVALS.includes(c.decision.decisionType))
  const quote = application.acceptedQuotation

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Issue the policy"
      description="From the accepted quote and the application's parties. Underwriting confirms the approval before the policy is created."
      submitLabel="Issue policy"
      errorMessage={policyErrorMessage}
      onSubmit={async (form) => {
        if (!approving?.decision) throw new Error('No approving underwriting decision was found for this application.')
        const read = formReader(form)
        const effectiveDate = read.required('effectiveDate')
        const expirationDate = read.required('expirationDate')
        if (expirationDate <= effectiveDate) throw new Error('The end date must be after the start date.')
        const policy = await issue.mutateAsync(issueInput(application, approving.decision.id, effectiveDate, expirationDate))
        toast.success(`Policy ${policy.policyNumber} issued.`)
        navigate(`/policies/${policy.id}`)
      }}
    >
      {(errors) => (
        <>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted-foreground">Product</dt>
            <dd>
              {quote.product.productName} · {quote.product.planName}
            </dd>
            <dt className="text-muted-foreground">Premium</dt>
            <dd className="tabular-nums">
              {formatMoney(quote.premium.totalPremium, quote.premium.currency)} ·{' '}
              {PAYMENT_FREQUENCY_LABELS[quote.paymentFrequency].toLowerCase()}
            </dd>
            <dt className="text-muted-foreground">Coverages</dt>
            <dd>{quote.coverages.map((c) => c.name).join(', ')}</dd>
            <dt className="text-muted-foreground">Insured</dt>
            <dd>{application.insuredParties.length} part{application.insuredParties.length === 1 ? 'y' : 'ies'}</dd>
            <dt className="text-muted-foreground">Underwriting</dt>
            <dd>
              {!canReadUnderwriting
                ? 'You need underwriting:read to confirm the approval.'
                : cases.isPending
                  ? 'Looking for the approval…'
                  : approving
                    ? `Approved (case ${approving.applicationNumber ?? approving.id.slice(0, 8)})`
                    : 'No approving decision found.'}
            </dd>
          </dl>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField id="effectiveDate" label="Starts" error={errors.effectivedate}>
              <Input id="effectiveDate" name="effectiveDate" type="date" required defaultValue={quote.period.startDate} />
            </FormField>
            <FormField id="expirationDate" label="Ends" error={errors.expirationdate}>
              <Input id="expirationDate" name="expirationDate" type="date" required defaultValue={quote.period.endDate} />
            </FormField>
          </div>
        </>
      )}
    </FormDialog>
  )
}
