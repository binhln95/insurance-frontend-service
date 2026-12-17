import { useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { FormDialog } from '@/components/form/dialogs'
import { FormField } from '@/components/form/fields'
import { formReader } from '@/components/form/form-reader'
import { Input } from '@/components/ui/input'
import { formatMoney } from '@/lib/format'
import { paymentErrorMessage } from '../errors'
import { useRecordCashPayment } from '../hooks'
import { newIdempotencyKey, openAttempt } from '../labels'
import type { Payment } from '../types'

/** What is owed: a policy's premium, or the amount of its open payment (which must be the same). */
export type CashTarget = {
  policyId: string
  customerId: string
  policyNumber: string
  amount: number
  currency: string
}

/**
 * Records the full premium as received in cash: the payment succeeds at once and the policy is told. Staff only (the
 * billing service refuses customers). If the customer has an unpaid online payment, its checkout is closed first and the
 * cash completes that same payment. A cash payment recorded by mistake cannot be cancelled, only refunded.
 */
export function RecordCashPaymentDialog({
  target,
  existing,
  open,
  onOpenChange,
}: {
  target: CashTarget
  /** The policy's unpaid payment, which the cash completes; null to create one. */
  existing: Payment | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const navigate = useNavigate()
  const record = useRecordCashPayment()
  // One key per dialog: submitting again after a timeout returns the same payment instead of recording the cash twice.
  const [idempotencyKey] = useState(() => newIdempotencyKey(`cash-${target.policyId}`))
  const amount = formatMoney(target.amount, target.currency)
  // The customer must not also pay on the checkout page: the billing service closes it first.
  const closesCheckout = !!existing && !!openAttempt(existing)

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Record a cash payment"
      description={
        `Only once you hold the full ${amount} in cash. The payment is marked paid at once and the policy is told.` +
        (closesCheckout ? ' The customer’s online checkout is closed first.' : '') +
        ' A cash payment recorded by mistake cannot be cancelled, only refunded.'
      }
      submitLabel={`Record ${amount} cash`}
      errorMessage={paymentErrorMessage}
      onSubmit={async (form) => {
        const read = formReader(form)
        const payment = await record.mutateAsync({
          policyId: target.policyId,
          customerId: target.customerId,
          amount: target.amount,
          currency: target.currency,
          receiptNumber: read.required('receiptNumber'),
          idempotencyKey,
          description: existing ? null : read.text('description'),
        })
        toast.success('Cash payment recorded.')
        navigate(`/payments/${payment.id}`)
      }}
    >
      {(errors) => (
        <>
          <FormField
            id="receiptNumber"
            label="Receipt number"
            error={errors.receiptnumber}
            hint="The number on the receipt handed to the customer. A receipt can be used for one payment only."
          >
            <Input id="receiptNumber" name="receiptNumber" required maxLength={100} autoComplete="off" placeholder="e.g. R-0001" />
          </FormField>
          {!existing && (
            <FormField id="description" label="Description" optional error={errors.description}>
              <Input
                id="description"
                name="description"
                maxLength={500}
                placeholder={`Premium for policy ${target.policyNumber}`}
              />
            </FormField>
          )}
        </>
      )}
    </FormDialog>
  )
}
