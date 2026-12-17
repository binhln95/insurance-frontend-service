import { Ban, Banknote, CirclePause, CirclePlay, CreditCard, FilePlus2, FilePen, RefreshCcw, Wallet } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { ButtonLink } from '@/components/button-link'
import { ConfirmDialog, FormDialog, ReasonField } from '@/components/form/dialogs'
import { FormField } from '@/components/form/fields'
import { formReader } from '@/components/form/form-reader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { CreatePaymentDialog } from '@/features/payments/components/CreatePaymentDialog'
import { RecordCashPaymentDialog } from '@/features/payments/components/RecordCashPaymentDialog'
import { useCanCollect } from '@/features/payments/hooks'
import { PAYMENT_STATUS_LABELS } from '@/features/payments/labels'
import { formatDate, formatMoney, todayLocalDate } from '@/lib/format'
import { policyErrorMessage } from '../errors'
import { usePolicyMutation } from '../hooks'
import { DOCUMENT_TYPES, isCancellable, isEndorsable, isRenewable } from '../labels'
import { addDays, clampDate, defaultRenewal } from '../rules'
import type { Policy, PolicyEndorsement, PolicyRenewal } from '../types'

type DialogName = 'collect' | 'cash' | 'payment' | 'activate' | 'suspend' | 'reinstate' | 'cancel' | 'renew' | 'document'

/** What the user may do with the policy now, given its status, dates and pending endorsement or renewal. */
export function PolicyActionsPanel({
  policy,
  endorsements,
  renewals,
}: {
  policy: Policy
  endorsements: PolicyEndorsement[] | undefined
  renewals: PolicyRenewal[] | undefined
}) {
  const canUpdate = usePermission(PERMISSIONS.policyUpdate)
  const canCancel = usePermission(PERMISSIONS.policyCancel)
  const canEndorse = usePermission(PERMISSIONS.policyEndorse)
  const canRenew = usePermission(PERMISSIONS.policyRenew)
  const [dialog, setDialog] = useState<DialogName | null>(null)
  const { canCollect, canCollectCash, active: activePayment } = useCanCollect(policy)

  const activate = usePolicyMutation('activatePolicy')
  const suspend = usePolicyMutation('suspendPolicy')
  const reinstate = usePolicyMutation('reinstatePolicy')
  const cancel = usePolicyMutation('cancelPolicy')
  const renew = usePolicyMutation('createRenewal')
  const addDocument = usePolicyMutation('addPolicyDocument')

  const p = policy
  const today = todayLocalDate()
  const termEnded = today > p.expirationDate
  const notYetEffective = today < p.effectiveDate
  const pendingEndorsement = endorsements?.find((e) => e.status === 'PENDING_APPROVAL')
  // A policy is renewed at most once: an open or completed offer blocks a new one.
  const blockingRenewal = renewals?.find((r) => r.status !== 'DECLINED')

  const actions = {
    collect: canCollect,
    cash: canCollectCash,
    openPayment: p.status === 'PENDING_PAYMENT' && !!activePayment,
    payment: p.status === 'PENDING_PAYMENT' && canUpdate,
    activate: p.status === 'PENDING_ACTIVATION' && canUpdate && !notYetEffective && !termEnded,
    suspend: p.status === 'ACTIVE' && canUpdate,
    reinstate: p.status === 'SUSPENDED' && canUpdate && !termEnded,
    endorse: isEndorsable(p.status) && canEndorse && endorsements != null && !pendingEndorsement,
    renew: isRenewable(p.status) && canRenew && renewals != null && !blockingRenewal,
    document: canUpdate,
    cancel: isCancellable(p.status) && canCancel,
  }

  const notes: string[] = []
  if (p.status === 'PENDING_ACTIVATION' && notYetEffective) {
    notes.push(`Activates automatically on ${formatDate(p.effectiveDate)}, when coverage starts.`)
  }
  if (p.status === 'SUSPENDED' && termEnded) notes.push('The term has ended: renew the policy instead of reinstating it.')
  if (isEndorsable(p.status) && canEndorse && pendingEndorsement) {
    notes.push(`Endorsement ${pendingEndorsement.endorsementNumber} is waiting for approval; one can be pending at a time.`)
  }
  if (isRenewable(p.status) && canRenew && blockingRenewal) {
    notes.push(
      blockingRenewal.status === 'OFFERED'
        ? 'A renewal offer is waiting for a decision.'
        : `Already renewed as ${blockingRenewal.renewedPolicyNumber ?? 'a new policy'}.`,
    )
  }

  if (!Object.values(actions).some(Boolean) && notes.length === 0) return null

  const close = (open: boolean) => !open && setDialog(null)
  const renewal = defaultRenewal(p)
  const cancelDefault = clampDate(today, p.effectiveDate, p.expirationDate)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Actions</CardTitle>
        {p.status === 'PENDING_PAYMENT' && (
          <CardDescription>Payment of {formatMoney(p.premiumAmount, p.currency)} is required before activation.</CardDescription>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {notes.length > 0 && (
          <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
            {notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        )}
        <div className="flex flex-col gap-2">
          {actions.collect && (
            <Button onClick={() => setDialog('collect')}>
              <CreditCard aria-hidden />
              Collect payment online
            </Button>
          )}
          {actions.cash && (
            <Button variant="outline" onClick={() => setDialog('cash')}>
              <Banknote aria-hidden />
              Record cash payment
            </Button>
          )}
          {actions.openPayment && activePayment && (
            <ButtonLink to={`/payments/${activePayment.id}`}>
              <CreditCard aria-hidden />
              Open payment · {PAYMENT_STATUS_LABELS[activePayment.status].toLowerCase()}
            </ButtonLink>
          )}
          {actions.payment && (
            <Button variant="outline" onClick={() => setDialog('payment')}>
              <Wallet aria-hidden />
              Record external payment
            </Button>
          )}
          {actions.activate && (
            <Button onClick={() => setDialog('activate')}>
              <CirclePlay aria-hidden />
              Activate
            </Button>
          )}
          {actions.reinstate && (
            <Button onClick={() => setDialog('reinstate')}>
              <CirclePlay aria-hidden />
              Reinstate
            </Button>
          )}
          {actions.endorse && (
            <ButtonLink to={`/policies/${p.id}/endorse`} variant="outline">
              <FilePen aria-hidden />
              Request endorsement
            </ButtonLink>
          )}
          {actions.renew && (
            <Button variant="outline" onClick={() => setDialog('renew')}>
              <RefreshCcw aria-hidden />
              Offer renewal
            </Button>
          )}
          {actions.document && (
            <Button variant="outline" onClick={() => setDialog('document')}>
              <FilePlus2 aria-hidden />
              Register document
            </Button>
          )}
          {actions.suspend && (
            <Button variant="outline" onClick={() => setDialog('suspend')}>
              <CirclePause aria-hidden />
              Suspend
            </Button>
          )}
          {actions.cancel && (
            <Button variant="ghost" className="text-destructive" onClick={() => setDialog('cancel')}>
              <Ban aria-hidden />
              Cancel policy
            </Button>
          )}
        </div>
      </CardContent>

      {dialog === 'collect' && <CreatePaymentDialog policy={p} open onOpenChange={close} />}
      {dialog === 'cash' && (
        <RecordCashPaymentDialog
          target={{
            policyId: p.id,
            customerId: p.customerId,
            policyNumber: p.policyNumber,
            amount: p.premiumAmount,
            currency: p.currency,
          }}
          existing={activePayment?.status === 'PENDING' ? activePayment : null}
          open
          onOpenChange={close}
        />
      )}

      <FormDialog
        open={dialog === 'payment'}
        onOpenChange={close}
        title="Record the payment"
        description={
          notYetEffective
            ? `For a payment collected outside the platform (no billing record, so it cannot be refunded here). The policy then waits for its effective date, ${formatDate(p.effectiveDate)}, and activates automatically.`
            : 'For a payment collected outside the platform (no billing record, so it cannot be refunded here). The policy is activated once it is recorded.'
        }
        submitLabel="Record payment"
        errorMessage={policyErrorMessage}
        onSubmit={async (form) => {
          await activate.mutateAsync({ policyId: p.id, paymentReference: formReader(form).required('paymentReference') })
          toast.success(notYetEffective ? 'Payment recorded.' : 'Payment recorded and policy activated.')
        }}
      >
        {(errors) => (
          <FormField
            id="paymentReference"
            label="Payment reference"
            error={errors.paymentreference}
            hint="The transaction reference from the payment provider."
          >
            <Input id="paymentReference" name="paymentReference" required maxLength={100} />
          </FormField>
        )}
      </FormDialog>

      <ConfirmDialog
        open={dialog === 'activate'}
        onOpenChange={close}
        title="Activate this policy?"
        description={`Coverage is in force from ${formatDate(p.effectiveDate)} to ${formatDate(p.expirationDate)}.`}
        confirmLabel="Activate"
        destructive={false}
        errorMessage={policyErrorMessage}
        onConfirm={async () => {
          await activate.mutateAsync({ policyId: p.id, paymentReference: null })
          toast.success('Policy activated.')
        }}
      />

      <FormDialog
        open={dialog === 'suspend'}
        onOpenChange={close}
        title="Suspend this policy?"
        description="Coverage is not in force while suspended. A policy suspended too long lapses."
        submitLabel="Suspend"
        destructive
        errorMessage={policyErrorMessage}
        onSubmit={async (form) => {
          await suspend.mutateAsync({ policyId: p.id, reason: formReader(form).required('reason') })
          toast.success('Policy suspended.')
        }}
      >
        {(errors) => <ReasonField error={errors.reason} />}
      </FormDialog>

      <FormDialog
        open={dialog === 'reinstate'}
        onOpenChange={close}
        title="Reinstate this policy?"
        description="Coverage is in force again from now."
        submitLabel="Reinstate"
        errorMessage={policyErrorMessage}
        onSubmit={async (form) => {
          await reinstate.mutateAsync({ policyId: p.id, reason: formReader(form).required('reason') })
          toast.success('Policy reinstated.')
        }}
      >
        {(errors) => <ReasonField error={errors.reason} />}
      </FormDialog>

      <FormDialog
        open={dialog === 'cancel'}
        onOpenChange={close}
        title="Cancel this policy?"
        description="The contract ends on the effective date. Any refund is handled by Payments. This cannot be undone."
        submitLabel="Cancel policy"
        destructive
        errorMessage={policyErrorMessage}
        onSubmit={async (form) => {
          const read = formReader(form)
          await cancel.mutateAsync({
            policyId: p.id,
            cancellationReason: read.required('reason'),
            effectiveDate: read.required('effectiveDate'),
          })
          toast.success('Policy cancelled.')
        }}
      >
        {(errors) => (
          <>
            <FormField
              id="effectiveDate"
              label="Effective date"
              error={errors.effectivedate}
              hint={`Within the policy period, ${formatDate(p.effectiveDate)} – ${formatDate(p.expirationDate)}.`}
            >
              <Input
                id="effectiveDate"
                name="effectiveDate"
                type="date"
                required
                min={p.effectiveDate}
                max={p.expirationDate}
                defaultValue={cancelDefault}
              />
            </FormField>
            <ReasonField error={errors.cancellationreason} label="Cancellation reason" />
          </>
        )}
      </FormDialog>

      <FormDialog
        open={dialog === 'renew'}
        onOpenChange={close}
        title="Offer a renewal"
        description="Approving the offer issues a new policy for the next period, linked to this one, with the same parties and coverages."
        submitLabel="Create offer"
        errorMessage={policyErrorMessage}
        onSubmit={async (form) => {
          const read = formReader(form)
          const effectiveDate = read.text('effectiveDate')
          const expirationDate = read.text('expirationDate')
          if (effectiveDate && expirationDate && expirationDate <= effectiveDate) {
            throw new Error('The end date must be after the start date.')
          }
          await renew.mutateAsync({
            policyId: p.id,
            premiumAmount: read.number('premiumAmount'),
            effectiveDate,
            expirationDate,
          })
          toast.success('Renewal offered.')
        }}
      >
        {(errors) => (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField id="effectiveDate" label="Starts" error={errors.effectivedate}>
                <Input
                  id="effectiveDate"
                  name="effectiveDate"
                  type="date"
                  min={addDays(p.effectiveDate, 1)}
                  defaultValue={renewal.effectiveDate}
                />
              </FormField>
              <FormField id="expirationDate" label="Ends" error={errors.expirationdate}>
                <Input id="expirationDate" name="expirationDate" type="date" defaultValue={renewal.expirationDate} />
              </FormField>
            </div>
            <FormField
              id="premiumAmount"
              label={`Premium (${p.currency})`}
              error={errors.premiumamount}
              hint="The renewal premium as recalculated; defaults to the current premium."
            >
              <Input
                id="premiumAmount"
                name="premiumAmount"
                type="number"
                min="0.01"
                step="0.01"
                required
                defaultValue={p.premiumAmount}
              />
            </FormField>
          </>
        )}
      </FormDialog>

      <FormDialog
        open={dialog === 'document'}
        onOpenChange={close}
        title="Register a document"
        description="Records a document already stored in S3. Versions count up per document type."
        submitLabel="Register"
        errorMessage={policyErrorMessage}
        onSubmit={async (form) => {
          const read = formReader(form)
          const generatedAt = read.text('generatedAt')
          await addDocument.mutateAsync({
            policyId: p.id,
            documentType: read.required('documentType').toUpperCase(),
            fileName: read.required('fileName'),
            storageKey: read.required('storageKey'),
            generatedAt: generatedAt ? new Date(generatedAt).toISOString() : null,
          })
          toast.success('Document registered.')
        }}
      >
        {(errors) => (
          <>
            <FormField id="documentType" label="Type" error={errors.documenttype} hint="A code, e.g. POLICY_SCHEDULE.">
              <Input id="documentType" name="documentType" required maxLength={50} list="policy-document-types" />
              <datalist id="policy-document-types">
                {DOCUMENT_TYPES.map((type) => (
                  <option key={type} value={type} />
                ))}
              </datalist>
            </FormField>
            <FormField id="fileName" label="File name" error={errors.filename}>
              <Input id="fileName" name="fileName" required maxLength={255} placeholder="policy-schedule.pdf" />
            </FormField>
            <FormField id="storageKey" label="S3 object key" error={errors.storagekey}>
              <Input
                id="storageKey"
                name="storageKey"
                required
                maxLength={500}
                placeholder={`policies/${p.policyNumber}/policy-schedule.pdf`}
              />
            </FormField>
            <FormField id="generatedAt" label="Generated at" optional error={errors.generatedat} hint="Empty: now.">
              <Input id="generatedAt" name="generatedAt" type="datetime-local" />
            </FormField>
          </>
        )}
      </FormDialog>
    </Card>
  )
}
