import { ArrowLeft, CircleAlert } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { ButtonLink } from '@/components/button-link'
import { FormField } from '@/components/form/fields'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import {
  BeneficiariesEditor,
  CoveragesEditor,
  InsuredPartiesEditor,
  PolicyholderEditor,
  PremiumEditor,
} from '@/features/policies/components/EndorsementEditors'
import { policyErrorMessage } from '@/features/policies/errors'
import { useEndorsements, usePolicy, usePolicyMutation, usePolicyParties } from '@/features/policies/hooks'
import {
  ENDORSEMENT_TYPE_DESCRIPTIONS,
  ENDORSEMENT_TYPE_LABELS,
  isEndorsable,
  POLICY_STATUS_LABELS,
} from '@/features/policies/labels'
import {
  changesFromDraft,
  clampDate,
  draftFromPolicy,
  endorsementProblems,
  PART_LABELS,
  TYPE_PARTS,
  unchangedParts,
  type EndorsementDraft,
  type EndorsementPart,
} from '@/features/policies/rules'
import type { EndorsementType, Policy, PolicyParties } from '@/features/policies/types'
import { fieldErrors } from '@/lib/api-errors'
import { formatDate, todayLocalDate } from '@/lib/format'
import { cn } from '@/lib/utils'

export function NewEndorsementPage() {
  const { policyId = '' } = useParams()
  const policy = usePolicy(policyId)
  // The current parties prefill the editors. Opening this page is an explicit request for them (audited read).
  const parties = usePolicyParties(policyId, true)
  const endorsements = useEndorsements(policyId)

  const back = (
    <ButtonLink to={`/policies/${policyId}`} variant="ghost" size="sm" className="-ml-2 w-fit">
      <ArrowLeft aria-hidden />
      {policy.data?.policyNumber ?? 'Policy'}
    </ButtonLink>
  )

  if (policy.isPending || parties.isPending || endorsements.isPending) {
    return (
      <div className="flex flex-col gap-6">
        {back}
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-96 w-full" />
      </div>
    )
  }

  const error = policy.error ?? parties.error ?? endorsements.error
  const pending = endorsements.data?.find((e) => e.status === 'PENDING_APPROVAL')
  const blocker = error
    ? policyErrorMessage(error)
    : !policy.data || !parties.data
      ? 'The policy does not exist in your organization, or the link is wrong.'
      : !isEndorsable(policy.data.status)
        ? `A ${POLICY_STATUS_LABELS[policy.data.status].toLowerCase()} policy cannot be endorsed.`
        : pending
          ? `Endorsement ${pending.endorsementNumber} is waiting for approval. A policy can have one pending endorsement at a time.`
          : null

  if (blocker || !policy.data || !parties.data) {
    return (
      <div className="flex flex-col gap-6">
        {back}
        <Alert variant="destructive">
          <CircleAlert aria-hidden />
          <AlertTitle>Cannot request an endorsement</AlertTitle>
          <AlertDescription>{blocker}</AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {back}
      <EndorsementForm policy={policy.data} parties={parties.data} />
    </div>
  )
}

const TYPES = Object.keys(ENDORSEMENT_TYPE_LABELS) as EndorsementType[]

function EndorsementForm({ policy, parties }: { policy: Policy; parties: PolicyParties }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const create = usePolicyMutation('createEndorsement')
  const initialType = params.get('type')
  const [type, setType] = useState<EndorsementType>(
    TYPES.includes(initialType as EndorsementType) ? (initialType as EndorsementType) : 'POLICYHOLDER_DETAILS_CHANGE',
  )
  const [current] = useState(() => draftFromPolicy(policy, parties))
  const [draft, setDraft] = useState<EndorsementDraft>(() => draftFromPolicy(policy, parties))
  const [optional, setOptional] = useState<ReadonlySet<EndorsementPart>>(new Set())
  const [effectiveDate, setEffectiveDate] = useState(() => clampDate(todayLocalDate(), policy.effectiveDate, policy.expirationDate))
  const [reason, setReason] = useState('')
  const [submitError, setSubmitError] = useState<unknown>(null)
  const [showProblems, setShowProblems] = useState(false)

  const { required, optional: allowed } = TYPE_PARTS[type]
  const parts = new Set<EndorsementPart>([...required, ...allowed.filter((part) => optional.has(part))])
  const problems = [
    ...endorsementProblems(draft, parts),
    ...unchangedParts(draft, current, parts).map((part) => `${PART_LABELS[part]}: nothing is changed yet.`),
  ]
  if (!reason.trim()) problems.push('Give a reason for the change.')
  if (effectiveDate < policy.effectiveDate || effectiveDate > policy.expirationDate) {
    problems.push(`The effective date must be within the policy period (${formatDate(policy.effectiveDate)} – ${formatDate(policy.expirationDate)}).`)
  }
  const errors = fieldErrors(submitError)

  function toggle(part: EndorsementPart, on: boolean) {
    const next = new Set(optional)
    if (on) next.add(part)
    else next.delete(part)
    setOptional(next)
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setShowProblems(true)
    if (problems.length > 0) return
    setSubmitError(null)
    try {
      await create.mutateAsync({
        policyId: policy.id,
        endorsementType: type,
        effectiveDate,
        reason: reason.trim(),
        changes: changesFromDraft(draft, parts),
      })
      toast.success('Endorsement requested. It waits for approval by a policy manager.')
      navigate(`/policies/${policy.id}?tab=endorsements`)
    } catch (error) {
      setSubmitError(error)
    }
  }

  const editors: Record<EndorsementPart, ReactNode> = {
    policyholder: <PolicyholderEditor value={draft.policyholder} onChange={(policyholder) => setDraft({ ...draft, policyholder })} />,
    insuredParties: (
      <InsuredPartiesEditor value={draft.insuredParties} onChange={(insuredParties) => setDraft({ ...draft, insuredParties })} />
    ),
    beneficiaries: (
      <BeneficiariesEditor value={draft.beneficiaries} onChange={(beneficiaries) => setDraft({ ...draft, beneficiaries })} />
    ),
    coverages: (
      <CoveragesEditor value={draft.coverages} currency={policy.currency} onChange={(coverages) => setDraft({ ...draft, coverages })} />
    ),
    premiumAmount: (
      <PremiumEditor
        value={draft.premiumAmount}
        current={policy.premiumAmount}
        currency={policy.currency}
        onChange={(premiumAmount) => setDraft({ ...draft, premiumAmount })}
      />
    ),
  }
  const shown = [...required, ...allowed]

  return (
    <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Request an endorsement</h1>
        <p className="text-muted-foreground">
          A controlled change to <span className="font-mono">{policy.policyNumber}</span>. It is applied once a policy manager
          other than you approves it. Lists you change replace the whole list.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>What changes</CardTitle>
        </CardHeader>
        <CardContent>
          <div role="radiogroup" aria-label="Endorsement type" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {TYPES.map((t) => (
              <label
                key={t}
                className={cn(
                  'flex cursor-pointer flex-col gap-1 rounded-md border p-3 text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
                  type === t ? 'border-primary bg-primary/5' : 'hover:bg-muted/50',
                )}
              >
                <span className="flex items-center gap-2 font-medium">
                  <input
                    type="radio"
                    name="endorsementType"
                    value={t}
                    checked={type === t}
                    onChange={() => {
                      setType(t)
                      setOptional(new Set())
                    }}
                    className="size-4 accent-primary"
                  />
                  {ENDORSEMENT_TYPE_LABELS[t]}
                </span>
                <span className="text-muted-foreground">{ENDORSEMENT_TYPE_DESCRIPTIONS[t]}</span>
              </label>
            ))}
          </div>
        </CardContent>
      </Card>

      {shown.map((part) => {
        const isRequired = required.includes(part)
        const included = parts.has(part)
        return (
          <Card key={part}>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>{PART_LABELS[part]}</CardTitle>
                {!isRequired && (
                  <div className="flex items-center gap-2">
                    <Checkbox id={`include-${part}`} checked={included} onCheckedChange={(on) => toggle(part, on === true)} />
                    <Label htmlFor={`include-${part}`}>{part === 'premiumAmount' ? 'Adjust the premium too' : 'Change this'}</Label>
                  </div>
                )}
              </div>
              {included && part !== 'premiumAmount' && <CardDescription>Prefilled with the policy's current values.</CardDescription>}
            </CardHeader>
            {included && <CardContent>{editors[part]}</CardContent>}
          </Card>
        )
      })}

      <Card>
        <CardHeader>
          <CardTitle>Request</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <FormField
            id="effectiveDate"
            label="Effective date"
            error={errors.effectivedate}
            hint={`Within the policy period, ${formatDate(policy.effectiveDate)} – ${formatDate(policy.expirationDate)}. The change is applied when approved.`}
          >
            <Input
              id="effectiveDate"
              type="date"
              required
              min={policy.effectiveDate}
              max={policy.expirationDate}
              value={effectiveDate}
              onChange={(e) => setEffectiveDate(e.target.value)}
              className="sm:max-w-xs"
            />
          </FormField>
          <FormField id="reason" label="Reason" error={errors.reason} hint="Recorded with the endorsement and in the policy history.">
            <Textarea id="reason" rows={3} maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} />
          </FormField>
        </CardContent>
      </Card>

      {submitError != null && (
        <Alert variant="destructive" role="alert">
          <CircleAlert aria-hidden />
          <AlertDescription>{policyErrorMessage(submitError)}</AlertDescription>
        </Alert>
      )}
      {showProblems && problems.length > 0 && (
        <Alert variant="destructive" role="alert">
          <CircleAlert aria-hidden />
          <AlertTitle>Fix these before sending</AlertTitle>
          <AlertDescription>
            <ul className="list-disc pl-4">
              {problems.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-wrap justify-end gap-2">
        <ButtonLink to={`/policies/${policy.id}`} variant="outline">
          Cancel
        </ButtonLink>
        <Button type="submit" disabled={create.isPending}>
          {create.isPending ? 'Sending…' : 'Request endorsement'}
        </Button>
      </div>
    </form>
  )
}
