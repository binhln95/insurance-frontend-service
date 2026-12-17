import { useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { FormDialog } from '@/components/form/dialogs'
import { FormField } from '@/components/form/fields'
import { formReader } from '@/components/form/form-reader'
import { Input } from '@/components/ui/input'
import type { Policy } from '@/features/policies/types'
import { formatMoney } from '@/lib/format'
import { paymentErrorMessage } from '../errors'
import { useCreatePayment } from '../hooks'
import { newIdempotencyKey } from '../labels'

/**
 * Creates the payment of a policy waiting for payment and opens its checkout page. The amount is the policy's premium:
 * the billing service checks it with the policy service, so it is not editable.
 */
export function CreatePaymentDialog({
  policy,
  open,
  onOpenChange,
}: {
  policy: Policy
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const navigate = useNavigate()
  const create = useCreatePayment()
  // One key per dialog: submitting again after a timeout returns the same payment instead of a second one.
  const [idempotencyKey] = useState(() => newIdempotencyKey(`policy-${policy.id}`))

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Collect the premium"
      description={`Opens a ${formatMoney(policy.premiumAmount, policy.currency)} checkout page for the customer. The policy activates once the payment provider confirms the payment.`}
      submitLabel="Create payment"
      errorMessage={paymentErrorMessage}
      onSubmit={async (form) => {
        const payment = await create.mutateAsync({
          policyId: policy.id,
          customerId: policy.customerId,
          amount: policy.premiumAmount,
          currency: policy.currency,
          idempotencyKey,
          description: formReader(form).text('description'),
        })
        toast.success('Payment created. Send the customer the checkout link.')
        navigate(`/payments/${payment.id}`)
      }}
    >
      {(errors) => (
        <FormField
          id="description"
          label="Description"
          optional
          error={errors.description}
          hint="Shown to the customer on the checkout page."
        >
          <Input
            id="description"
            name="description"
            maxLength={500}
            placeholder={`Premium for policy ${policy.policyNumber}`}
          />
        </FormField>
      )}
    </FormDialog>
  )
}
