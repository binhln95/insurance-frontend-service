import { ArrowLeft } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { ButtonLink } from '@/components/button-link'
import { FormField } from '@/components/form/fields'
import { formReader } from '@/components/form/form-reader'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { claimErrorMessage } from '@/features/claims/errors'
import { useSubmitClaim } from '@/features/claims/hooks'
import { CLAIM_TYPE_LABELS, isInFuture, newIdempotencyKey, toDateTimeLocal } from '@/features/claims/labels'
import { CustomerPicker, type PickedCustomer } from '@/features/customers/components/CustomerPicker'
import { useCustomer } from '@/features/customers/hooks'
import { usePolicySearch } from '@/features/policies/hooks'
import { POLICY_STATUS_LABELS } from '@/features/policies/labels'
import type { PolicyStatus } from '@/features/policies/types'
import { fieldErrors } from '@/lib/api-errors'
import { formatDate, formatMoney } from '@/lib/format'

/** Policies that can have covered an incident; others are listed last, as the incident may predate their end. */
const IN_FORCE: readonly PolicyStatus[] = ['ACTIVE', 'SUSPENDED']

export function NewClaimPage() {
  const [params] = useSearchParams()
  const presetCustomerId = params.get('customerId') ?? ''
  const { data: presetCustomer, isLoading } = useCustomer(presetCustomerId)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <ButtonLink to="/claims" variant="ghost" size="sm" className="-ml-2 w-fit">
          <ArrowLeft aria-hidden />
          Claims
        </ButtonLink>
        <h1 className="text-2xl font-semibold tracking-tight">New claim</h1>
        <p className="text-muted-foreground">
          Record the incident on the customer’s policy. Evidence is uploaded on the claim once it is submitted.
        </p>
      </div>
      {isLoading ? (
        <Skeleton className="h-96 w-full" />
      ) : (
        <NewClaimForm initialCustomer={presetCustomer ?? null} initialPolicyId={params.get('policyId') ?? ''} />
      )}
    </div>
  )
}

function NewClaimForm({ initialCustomer, initialPolicyId }: { initialCustomer: PickedCustomer | null; initialPolicyId: string }) {
  const navigate = useNavigate()
  const submit = useSubmitClaim()
  const [customer, setCustomer] = useState<PickedCustomer | null>(initialCustomer)
  const [policyId, setPolicyId] = useState(initialPolicyId)
  const [error, setError] = useState<unknown>(null)
  const [pending, setPending] = useState(false)
  // One key per form: if the response is lost and the user submits again, the service returns the same claim.
  const [idempotencyKey] = useState(() => newIdempotencyKey('claim'))
  const [now] = useState(() => toDateTimeLocal(new Date()))

  const policies = usePolicySearch({ customerId: customer?.id }, { page: 1, pageSize: 50 }, !!customer)
  const options = [...(policies.data?.items ?? [])].sort(
    (a, b) => Number(IN_FORCE.includes(b.status)) - Number(IN_FORCE.includes(a.status)),
  )
  const policy = options.find((p) => p.id === policyId) ?? null
  const errors = fieldErrors(error)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!customer || !policy) return
    const read = formReader(event.currentTarget)
    const incident = read.required('incidentDate')
    setPending(true)
    setError(null)
    try {
      if (isInFuture(incident)) throw new Error('The incident date cannot be in the future.')
      const amount = read.number('claimedAmount')
      if (amount == null || amount <= 0) throw new Error('The claimed amount must be more than 0.')
      const claim = await submit.mutateAsync({
        customerId: customer.id,
        policyId: policy.id,
        claimType: read.required('claimType'),
        incidentDate: new Date(incident).toISOString(),
        incidentDescription: read.required('incidentDescription'),
        claimedAmount: amount,
        currency: policy.currency,
        idempotencyKey,
      })
      toast.success('Claim submitted. Upload the evidence now.')
      navigate(`/claims/${claim.id}?tab=documents`)
    } catch (err) {
      setError(err)
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="flex max-w-3xl flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Policy</CardTitle>
          <CardDescription>The claim is checked against this policy’s cover on the incident date.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <FormField id="claim-customer" label="Customer" error={errors.customerid}>
            <CustomerPicker
              id="claim-customer"
              value={customer}
              onChange={(next) => {
                setCustomer(next)
                setPolicyId('')
              }}
            />
          </FormField>
          {customer && (
            <FormField
              id="policyId"
              label="Policy"
              error={errors.policyid}
              hint={policies.data && options.length === 0 ? 'This customer has no policies.' : undefined}
            >
              <NativeSelect
                id="policyId"
                value={policyId}
                onChange={(event) => setPolicyId(event.target.value)}
                className="w-full"
                required
                disabled={policies.isPending}
              >
                <NativeSelectOption value="">{policies.isPending ? 'Loading…' : 'Choose a policy'}</NativeSelectOption>
                {options.map((p) => (
                  <NativeSelectOption key={p.id} value={p.id}>
                    {p.policyNumber} · {POLICY_STATUS_LABELS[p.status]} · {formatDate(p.effectiveDate)} – {formatDate(p.expirationDate)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>
          )}
          {policy && !IN_FORCE.includes(policy.status) && (
            <p className="text-sm text-muted-foreground">
              This policy is {POLICY_STATUS_LABELS[policy.status].toLowerCase()}. The claim is accepted, but it can be approved
              only if the policy covered the incident date.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Incident</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="claimType" label="Claim type" error={errors.claimtype}>
              <NativeSelect id="claimType" name="claimType" className="w-full" required defaultValue="">
                <NativeSelectOption value="" disabled>
                  Choose a type
                </NativeSelectOption>
                {Object.entries(CLAIM_TYPE_LABELS).map(([code, label]) => (
                  <NativeSelectOption key={code} value={code}>
                    {label}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>
            <FormField id="incidentDate" label="When it happened" error={errors.incidentdate}>
              <Input id="incidentDate" name="incidentDate" type="datetime-local" max={now} required />
            </FormField>
          </div>
          <FormField id="incidentDescription" label="What happened" error={errors.incidentdescription}>
            <Textarea
              id="incidentDescription"
              name="incidentDescription"
              rows={5}
              maxLength={4000}
              required
              placeholder="Where and how the incident happened, and what was damaged or lost."
            />
          </FormField>
          <FormField
            id="claimedAmount"
            label={`Claimed amount${policy ? ` (${policy.currency})` : ''}`}
            error={errors.claimedamount}
            hint={policy ? `In the policy’s currency. Premium ${formatMoney(policy.premiumAmount, policy.currency)}.` : undefined}
          >
            <Input id="claimedAmount" name="claimedAmount" type="number" min="0.01" step="0.01" required className="max-w-60" />
          </FormField>
        </CardContent>
      </Card>

      {error != null && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{claimErrorMessage(error)}</AlertDescription>
        </Alert>
      )}

      <div className="flex gap-2">
        <Button type="submit" disabled={pending || !customer || !policy}>
          {pending ? 'Submitting…' : 'Submit claim'}
        </Button>
        <ButtonLink to="/claims" variant="outline">
          Cancel
        </ButtonLink>
      </div>
    </form>
  )
}
