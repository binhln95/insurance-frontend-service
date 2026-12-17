import { Ban, Banknote, RefreshCw, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { FormDialog, ReasonField } from '@/components/form/dialogs'
import { FormField } from '@/components/form/fields'
import { formReader } from '@/components/form/form-reader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { formatDateTime, formatMoney } from '@/lib/format'
import { paymentErrorMessage } from '../errors'
import { usePaymentMutation } from '../hooks'
import { isCancellable, isPaidInCash, isRefundable, isRetryable, newIdempotencyKey, openAttempt } from '../labels'
import type { Payment } from '../types'
import { RecordCashPaymentDialog } from './RecordCashPaymentDialog'

type DialogName = 'retry' | 'cash' | 'cancel' | 'refund'

/** Open a new checkout, take the money in cash, cancel an unpaid payment, or refund a paid one. */
export function PaymentActionsPanel({ payment: p }: { payment: Payment }) {
  const canRecord = usePermission(PERMISSIONS.paymentRecord)
  const canRefund = usePermission(PERMISSIONS.refundCreate)
  const [dialog, setDialog] = useState<DialogName | null>(null)
  // A new key each time a dialog opens; a resubmission from the same dialog reuses it.
  const [key, setKey] = useState('')
  const retry = usePaymentMutation('retryPayment')
  const cancel = usePaymentMutation('cancelPayment')
  const refund = usePaymentMutation('refundPayment')

  const actions = {
    retry: canRecord && isRetryable(p),
    // Allowed even past the window: the money is already in hand.
    cash: canRecord && p.status === 'PENDING',
    cancel: canRecord && isCancellable(p),
    refund: canRefund && isRefundable(p),
  }
  const waitingOnCheckout = p.status === 'PENDING' && !!openAttempt(p)
  const windowOver = p.status === 'PENDING' && !openAttempt(p) && !actions.retry && canRecord
  const cash = isPaidInCash(p)
  if (!Object.values(actions).some(Boolean) && !windowOver) return null

  function openDialog(name: DialogName) {
    setKey(newIdempotencyKey(`${name}-${p.id}`))
    setDialog(name)
  }
  const close = (open: boolean) => !open && setDialog(null)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Actions</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {windowOver && (
          <p className="text-sm text-muted-foreground">The payment window is closing: record cash, or cancel this payment and create a new one.</p>
        )}
        <div className="flex flex-col gap-2">
          {actions.retry && (
            <Button onClick={() => openDialog('retry')}>
              <RefreshCw aria-hidden />
              Open a new checkout
            </Button>
          )}
          {actions.cash && (
            <Button variant="outline" onClick={() => setDialog('cash')}>
              <Banknote aria-hidden />
              Record cash payment
            </Button>
          )}
          {actions.refund && (
            <Button variant="outline" onClick={() => openDialog('refund')}>
              <Undo2 aria-hidden />
              Refund
            </Button>
          )}
          {actions.cancel && (
            <Button variant="ghost" className="text-destructive" onClick={() => openDialog('cancel')}>
              <Ban aria-hidden />
              Cancel payment
            </Button>
          )}
        </div>
      </CardContent>

      <FormDialog
        open={dialog === 'retry'}
        onOpenChange={close}
        title="Open a new checkout?"
        description={`The previous attempt did not collect the money. The customer can pay on a new page until ${formatDateTime(p.expiresAt)}.`}
        submitLabel="Open checkout"
        errorMessage={paymentErrorMessage}
        onSubmit={async () => {
          await retry.mutateAsync({ paymentId: p.id, idempotencyKey: key })
          toast.success('New checkout opened. Send the customer the new link.')
        }}
      >
        {() => null}
      </FormDialog>

      {dialog === 'cash' && (
        <RecordCashPaymentDialog
          target={{
            policyId: p.policyId,
            customerId: p.customerId,
            policyNumber: p.businessReference,
            amount: p.amount,
            currency: p.currency,
          }}
          existing={p}
          open
          onOpenChange={close}
        />
      )}

      <FormDialog
        open={dialog === 'cancel'}
        onOpenChange={close}
        title="Cancel this payment?"
        description={
          waitingOnCheckout
            ? 'Its checkout page is closed first, so the customer can no longer pay. This cannot be undone.'
            : 'The customer can no longer pay it. This cannot be undone.'
        }
        submitLabel="Cancel payment"
        destructive
        errorMessage={paymentErrorMessage}
        onSubmit={async (form) => {
          await cancel.mutateAsync({ paymentId: p.id, reason: formReader(form).required('reason') })
          toast.success('Payment cancelled.')
        }}
      >
        {(errors) => <ReasonField error={errors.reason} />}
      </FormDialog>

      <FormDialog
        open={dialog === 'refund'}
        onOpenChange={close}
        title="Refund this payment"
        description={
          cash
            ? `Paid in cash: hand the money back to the customer first. The refund is recorded at once. Up to ${formatMoney(p.refundableAmount, p.currency)}.`
            : `Up to ${formatMoney(p.refundableAmount, p.currency)} can be refunded. The money goes back to the customer's card.`
        }
        submitLabel="Refund"
        destructive
        errorMessage={paymentErrorMessage}
        onSubmit={async (form) => {
          const read = formReader(form)
          const amount = read.number('amount')
          if (amount == null || amount <= 0 || amount > p.refundableAmount) {
            throw new Error(`The refund must be more than 0 and at most ${formatMoney(p.refundableAmount, p.currency)}.`)
          }
          await refund.mutateAsync({ paymentId: p.id, amount, idempotencyKey: key, reason: read.text('reason') })
          toast.success(cash ? 'Cash refund recorded.' : 'Refund requested.')
        }}
      >
        {(errors) => (
          <>
            <FormField
              id="amount"
              label={`Amount (${p.currency})`}
              error={errors.amount}
              hint="A partial refund leaves the rest refundable later."
            >
              <Input
                id="amount"
                name="amount"
                type="number"
                min="0.01"
                step="0.01"
                max={p.refundableAmount}
                required
                defaultValue={p.refundableAmount}
              />
            </FormField>
            <FormField id="reason" label="Reason" optional error={errors.reason} hint="Up to 100 characters.">
              <Input id="reason" name="reason" maxLength={100} placeholder="e.g. Policy cancelled" />
            </FormField>
          </>
        )}
      </FormDialog>
    </Card>
  )
}
