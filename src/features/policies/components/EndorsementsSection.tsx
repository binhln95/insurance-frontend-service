import { Check, ChevronDown, FilePen, X } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog, FormDialog, ReasonField } from '@/components/form/dialogs'
import { formReader } from '@/components/form/form-reader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/features/auth/auth-context'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { formatDate, formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { policyErrorMessage } from '../errors'
import { useDecision } from '../hooks'
import { actorLabel, ENDORSEMENT_TYPE_LABELS } from '../labels'
import type { PolicyEndorsement } from '../types'
import { EndorsementStatusBadge } from './badges'
import { EndorsementChangesView } from './PartyTables'

/** The policy's endorsements, newest first, each with its before/after values; approve or reject a pending one. */
export function EndorsementsSection({
  endorsements,
  currency,
  isPending,
}: {
  endorsements: PolicyEndorsement[] | undefined
  currency: string
  isPending: boolean
}) {
  if (isPending) return <Skeleton className="h-40 w-full" />
  if (!endorsements || endorsements.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
          <FilePen className="size-8 text-muted-foreground" aria-hidden />
          <p className="font-medium">No endorsements</p>
          <p className="text-sm text-muted-foreground">Changes to the contract after issuance are requested and approved here.</p>
        </CardContent>
      </Card>
    )
  }
  return (
    <div className="flex flex-col gap-4">
      {endorsements.map((e) => (
        <EndorsementCard key={e.id} endorsement={e} currency={currency} />
      ))}
    </div>
  )
}

function EndorsementCard({ endorsement: e, currency }: { endorsement: PolicyEndorsement; currency: string }) {
  const { user } = useAuth()
  const canApprove = usePermission(PERMISSIONS.policyApprove)
  const pending = e.status === 'PENDING_APPROVAL'
  const [open, setOpen] = useState(pending)
  const [dialog, setDialog] = useState<'approve' | 'reject' | null>(null)
  const approve = useDecision('approveEndorsement')
  const reject = useDecision('rejectEndorsement')
  // Four-eyes: the requester cannot approve their own request.
  const ownRequest = !!e.requestedBy && e.requestedBy === user?.id
  const close = (next: boolean) => !next && setDialog(null)

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle className="flex flex-wrap items-center gap-2">
              {ENDORSEMENT_TYPE_LABELS[e.endorsementType]}
              <EndorsementStatusBadge status={e.status} />
            </CardTitle>
            <CardDescription>
              <span className="font-mono">{e.endorsementNumber}</span> · effective {formatDate(e.effectiveDate)} · requested by{' '}
              {actorLabel(e.requestedBy, user?.id)} {formatDateTime(e.requestedAt)}
            </CardDescription>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setOpen(!open)} aria-expanded={open}>
            {open ? 'Hide changes' : 'Show changes'}
            <ChevronDown className={cn('transition-transform', open && 'rotate-180')} aria-hidden />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-sm">{e.reason}</p>
        {e.status === 'APPROVED' && (
          <p className="text-sm text-muted-foreground">
            Approved by {actorLabel(e.decidedBy, user?.id)} {formatDateTime(e.approvedAt)} and applied to the policy.
          </p>
        )}
        {e.status === 'REJECTED' && (
          <p className="text-sm text-muted-foreground">
            Rejected by {actorLabel(e.decidedBy, user?.id)} {formatDateTime(e.rejectedAt)}
            {e.rejectionReason && `: ${e.rejectionReason}`}
          </p>
        )}
        {open && <EndorsementChangesView previous={e.previousValues} next={e.newValues} currency={currency} />}

        {pending && canApprove && (
          <div className="flex flex-col gap-2 border-t pt-4">
            {ownRequest ? (
              <p className="text-sm text-muted-foreground">You requested this change, so someone else must approve it.</p>
            ) : (
              <p className="text-sm text-muted-foreground">Approving applies the change to the policy now.</p>
            )}
            <div className="flex flex-wrap gap-2">
              {!ownRequest && (
                <Button onClick={() => setDialog('approve')}>
                  <Check aria-hidden />
                  Approve
                </Button>
              )}
              <Button variant="outline" onClick={() => setDialog('reject')}>
                <X aria-hidden />
                Reject
              </Button>
            </div>
          </div>
        )}
      </CardContent>

      <ConfirmDialog
        open={dialog === 'approve'}
        onOpenChange={close}
        title={`Approve ${e.endorsementNumber}?`}
        description="The change is applied to the policy and recorded in its history."
        confirmLabel="Approve and apply"
        destructive={false}
        errorMessage={policyErrorMessage}
        onConfirm={async () => {
          await approve.mutateAsync({ endorsementId: e.id })
          toast.success('Endorsement approved and applied.')
        }}
      />
      <FormDialog
        open={dialog === 'reject'}
        onOpenChange={close}
        title={`Reject ${e.endorsementNumber}?`}
        description="The policy stays as it is."
        submitLabel="Reject"
        destructive
        errorMessage={policyErrorMessage}
        onSubmit={async (form) => {
          await reject.mutateAsync({ endorsementId: e.id, reason: formReader(form).required('reason') })
          toast.success('Endorsement rejected.')
        }}
      >
        {(errors) => <ReasonField error={errors.reason} />}
      </FormDialog>
    </Card>
  )
}
