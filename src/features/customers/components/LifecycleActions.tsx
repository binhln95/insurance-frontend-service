import { CircleCheck, CirclePause, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { useCustomerMutation } from '../hooks'
import { activationGaps } from '../rules'
import type { Customer } from '../types'
import { formReader } from './form-reader'
import { ConfirmDialog, FormDialog, ReasonField } from './dialogs'

/** Activate (Registered → Active), deactivate (Active → Inactive) and reactivate (Inactive → Active). */
export function LifecycleActions({ customer }: { customer: Customer }) {
  const canUpdate = usePermission(PERMISSIONS.customerUpdate)
  const canDeactivate = usePermission(PERMISSIONS.customerDeactivate)
  const activate = useCustomerMutation('activateCustomer')
  const deactivate = useCustomerMutation('deactivateCustomer')
  const reactivate = useCustomerMutation('reactivateCustomer')
  const [dialog, setDialog] = useState<'activate' | 'deactivate' | 'reactivate' | null>(null)
  const gaps = activationGaps(customer)
  const close = (open: boolean) => !open && setDialog(null)

  if (customer.status === 'REGISTERED' && canUpdate) {
    const button = (
      <Button onClick={() => setDialog('activate')} disabled={gaps.length > 0}>
        <CircleCheck aria-hidden />
        Activate
      </Button>
    )
    return (
      <>
        {gaps.length > 0 ? (
          <Tooltip>
            <TooltipTrigger render={<span tabIndex={0} />}>{button}</TooltipTrigger>
            <TooltipContent>Add {gaps.join(' and ')} first.</TooltipContent>
          </Tooltip>
        ) : (
          button
        )}
        <ConfirmDialog
          open={dialog === 'activate'}
          onOpenChange={close}
          title={`Activate ${customer.displayName}?`}
          description="An active customer can be used in applications, policies and claims."
          confirmLabel="Activate"
          onConfirm={async () => {
            await activate.mutateAsync({ customerId: customer.id })
            toast.success('Customer activated.')
          }}
        />
      </>
    )
  }

  if (customer.status === 'ACTIVE' && canDeactivate) {
    return (
      <>
        <Button variant="outline" onClick={() => setDialog('deactivate')}>
          <CirclePause aria-hidden />
          Deactivate
        </Button>
        <FormDialog
          open={dialog === 'deactivate'}
          onOpenChange={close}
          title={`Deactivate ${customer.displayName}?`}
          description="The customer is kept, with its history, but cannot be used for new business. Existing policies are not cancelled."
          submitLabel="Deactivate"
          destructive
          onSubmit={async (form) => {
            await deactivate.mutateAsync({
              customerId: customer.id,
              reason: formReader(form).required('reason'),
            })
            toast.success('Customer deactivated.')
          }}
        >
          {(errors) => <ReasonField error={errors.reason} />}
        </FormDialog>
      </>
    )
  }

  if (customer.status === 'INACTIVE' && canDeactivate) {
    return (
      <>
        <Button variant="outline" onClick={() => setDialog('reactivate')}>
          <RotateCcw aria-hidden />
          Reactivate
        </Button>
        <FormDialog
          open={dialog === 'reactivate'}
          onOpenChange={close}
          title={`Reactivate ${customer.displayName}?`}
          description="The customer becomes active again. It must still have a contact and an address."
          submitLabel="Reactivate"
          onSubmit={async (form) => {
            await reactivate.mutateAsync({
              customerId: customer.id,
              reason: formReader(form).required('reason'),
            })
            toast.success('Customer reactivated.')
          }}
        >
          {(errors) => <ReasonField error={errors.reason} />}
        </FormDialog>
      </>
    )
  }

  return null
}
