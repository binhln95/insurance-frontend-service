import { Ban, Check, Pencil, ThumbsDown } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { ButtonLink } from '@/components/button-link'
import { formReader } from '@/components/form/form-reader'
import { Button } from '@/components/ui/button'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { formatDate, formatMoney } from '@/lib/format'
import { useQuotationMutation } from '../hooks'
import type { Quotation } from '../types'
import { ConfirmDialog, FormDialog, ReasonField } from './dialogs'
import { isExpired } from '../rules'

type DialogKind = 'accept' | 'reject' | 'cancel'

/**
 * What the quotation's status allows: a valid QUOTED quote can be revised, accepted or rejected;
 * a DRAFT or QUOTED one (even expired) can be cancelled with a reason.
 */
export function QuotationActions({ quotation }: { quotation: Quotation }) {
  const canUpdate = usePermission(PERMISSIONS.quotationUpdate)
  const canReadApplications = usePermission(PERMISSIONS.applicationRead)
  const navigate = useNavigate()
  const [dialog, setDialog] = useState<DialogKind | null>(null)
  const accept = useQuotationMutation('acceptQuotation')
  const reject = useQuotationMutation('rejectQuotation')
  const cancel = useQuotationMutation('cancelQuotation')

  if (!canUpdate) return null
  const open = quotation.status === 'QUOTED' && !isExpired(quotation.expiresAt)
  const cancellable = quotation.status === 'QUOTED' || quotation.status === 'DRAFT'
  if (!open && !cancellable) return null

  const close = (next: boolean) => !next && setDialog(null)
  const revision = quotation.currentRevision

  return (
    <div className="flex flex-wrap gap-2">
      {open && (
        <>
          <Button onClick={() => setDialog('accept')}>
            <Check aria-hidden />
            Accept
          </Button>
          <ButtonLink to={`/quotations/${quotation.id}/revise`} variant="outline">
            <Pencil aria-hidden />
            Revise
          </ButtonLink>
          <Button variant="outline" onClick={() => setDialog('reject')}>
            <ThumbsDown aria-hidden />
            Reject
          </Button>
        </>
      )}
      {cancellable && (
        <Button variant="ghost" className="text-destructive" onClick={() => setDialog('cancel')}>
          <Ban aria-hidden />
          Cancel quotation
        </Button>
      )}

      <ConfirmDialog
        open={dialog === 'accept'}
        onOpenChange={close}
        title={`Accept ${quotation.quoteNumber}?`}
        description={
          <>
            The customer accepts revision {revision.revisionNumber}: {revision.product.productName} ·{' '}
            {revision.product.planName}, cover from {formatDate(revision.period.startDate)} for{' '}
            {formatMoney(revision.premium.totalPremium, revision.premium.currency)}. The quotation can no longer
            change, and an application is opened from it.
          </>
        }
        confirmLabel="Accept quotation"
        destructive={false}
        onConfirm={async () => {
          // The revision number guards against accepting terms someone revised meanwhile.
          const accepted = await accept.mutateAsync({
            quotationId: quotation.id,
            revisionNumber: quotation.currentRevisionNumber,
          })
          const application = accepted.application
          toast.success(
            application ? `Accepted. Application ${application.applicationNumber} opened.` : 'Quotation accepted.',
          )
          if (application && canReadApplications) navigate(`/applications/${application.id}`)
        }}
      />

      <FormDialog
        open={dialog === 'reject'}
        onOpenChange={close}
        title={`Reject ${quotation.quoteNumber}?`}
        description="The customer declined the offer. The quotation is closed and cannot be accepted later."
        submitLabel="Reject quotation"
        destructive
        onSubmit={async (form) => {
          await reject.mutateAsync({ quotationId: quotation.id, reason: formReader(form).text('reason') })
          toast.success('Quotation rejected.')
        }}
      >
        {(errors) => <ReasonField error={errors.reason} required={false} hint="Why the customer declined." />}
      </FormDialog>

      <FormDialog
        open={dialog === 'cancel'}
        onOpenChange={close}
        title={`Cancel ${quotation.quoteNumber}?`}
        description="Withdraw the offer, for example if it was made in error. The quotation is closed."
        submitLabel="Cancel quotation"
        destructive
        onSubmit={async (form) => {
          await cancel.mutateAsync({ quotationId: quotation.id, reason: formReader(form).required('reason') })
          toast.success('Quotation cancelled.')
        }}
      >
        {(errors) => <ReasonField error={errors.reason} />}
      </FormDialog>
    </div>
  )
}
