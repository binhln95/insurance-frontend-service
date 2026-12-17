import { Ban, Gavel, MessageSquareMore, RefreshCw, UserCheck } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { formReader } from '@/components/form/form-reader'
import { FormField } from '@/components/form/fields'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/features/auth/auth-context'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { ConfirmDialog, FormDialog, ReasonField } from '@/features/quotations/components/dialogs'
import { formatDateTime } from '@/lib/format'
import { underwritingErrorMessage } from '../errors'
import { useCaseMutation } from '../hooks'
import { codeLabel, isCancellable, isReassessable, REFERRAL_STATUS_LABELS, REQUIRED_ITEM_LABELS, shortId } from '../labels'
import { splitList } from '../rules'
import type { UnderwritingCase } from '../types'
import { DecisionDialog } from './DecisionDialog'

type DialogName = 'assign' | 'decide' | 'request' | 'reassess' | 'cancel'

/** The referral and what the user may do with the case now: assign, decide, ask for information, reassess, cancel. */
export function CaseActionsPanel({ underwritingCase }: { underwritingCase: UnderwritingCase }) {
  const { user } = useAuth()
  const canAssign = usePermission(PERMISSIONS.underwritingAssign)
  const canReview = usePermission(PERMISSIONS.underwritingReview)
  const canApprove = usePermission(PERMISSIONS.underwritingApprove)
  const canReject = usePermission(PERMISSIONS.underwritingReject)
  const canRequest = usePermission(PERMISSIONS.underwritingRequestInformation)
  const canAssess = usePermission(PERMISSIONS.underwritingAssess)
  const canCancel = usePermission(PERMISSIONS.underwritingCancel)
  const [dialog, setDialog] = useState<DialogName | null>(null)

  const assign = useCaseMutation('assignUnderwriter')
  const request = useCaseMutation('requestAdditionalInformation')
  const reassess = useCaseMutation('reassessUnderwritingCase')
  const cancel = useCaseMutation('cancelUnderwritingCase')

  const c = underwritingCase
  const referral = c.status === 'REFERRED' ? c.referral : null
  const openReferral = referral && (referral.reviewStatus === 'PENDING_ASSIGNMENT' || referral.reviewStatus === 'ASSIGNED')
  const assignee = referral?.assignedUnderwriterId ?? null
  const assignedToMe = !!assignee && assignee === user?.id
  // Only the assignee decides, unless the user may assign (a supervisor).
  const mayWorkOnIt = !assignee || assignedToMe || canAssign

  const actions = {
    assign: !!openReferral && canAssign && !assignedToMe,
    decide: !!openReferral && canReview && (canApprove || canReject) && mayWorkOnIt,
    request: !!openReferral && canRequest && mayWorkOnIt,
    reassess: isReassessable(c.status) && canAssess,
    cancel: isCancellable(c.status) && canCancel,
  }
  const hasActions = Object.values(actions).some(Boolean)
  if (!referral && !hasActions) return null

  const close = (open: boolean) => !open && setDialog(null)

  return (
    <Card>
      <CardHeader>
        <CardTitle>{referral ? 'Referred to an underwriter' : 'Actions'}</CardTitle>
        {referral && (
          <CardDescription>
            {referral.referralReason} · {formatDateTime(referral.referredAt)}
          </CardDescription>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {referral && (
          <div className="flex flex-col gap-3 text-sm">
            {referral.reasonCodes.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {referral.reasonCodes.map((code) => (
                  <Badge key={code} variant="outline">
                    {codeLabel(code)}
                  </Badge>
                ))}
              </div>
            )}
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
              <dt className="text-muted-foreground">Review</dt>
              <dd>{REFERRAL_STATUS_LABELS[referral.reviewStatus]}</dd>
              <dt className="text-muted-foreground">Underwriter</dt>
              <dd>
                {assignedToMe ? 'You' : assignee ? <span className="font-mono">{shortId(assignee)}</span> : 'Not assigned'}
                {referral.assignedAt && (
                  <span className="text-muted-foreground"> · {formatDateTime(referral.assignedAt)}</span>
                )}
              </dd>
            </dl>
            {assignee && !assignedToMe && !canAssign && (
              <p className="text-muted-foreground">Only the assigned underwriter or a supervisor can decide this case.</p>
            )}
          </div>
        )}

        {hasActions && (
          <div className="flex flex-col gap-2">
            {actions.assign && (
              <Button variant={assignee ? 'outline' : 'default'} onClick={() => setDialog('assign')}>
                <UserCheck aria-hidden />
                {assignee ? 'Reassign' : 'Assign underwriter'}
              </Button>
            )}
            {actions.decide && (
              <Button onClick={() => setDialog('decide')}>
                <Gavel aria-hidden />
                Decide
              </Button>
            )}
            {actions.request && (
              <Button variant="outline" onClick={() => setDialog('request')}>
                <MessageSquareMore aria-hidden />
                Request information
              </Button>
            )}
            {actions.reassess && (
              <Button variant="outline" onClick={() => setDialog('reassess')}>
                <RefreshCw aria-hidden />
                Run the rules again
              </Button>
            )}
            {actions.cancel && (
              <Button variant="ghost" className="text-destructive" onClick={() => setDialog('cancel')}>
                <Ban aria-hidden />
                Cancel case
              </Button>
            )}
          </div>
        )}
      </CardContent>

      <FormDialog
        open={dialog === 'assign'}
        onOpenChange={close}
        title="Assign an underwriter"
        description="The assigned underwriter decides the case. Leave the field empty to take it yourself."
        submitLabel="Assign"
        errorMessage={underwritingErrorMessage}
        onSubmit={async (form) => {
          const underwriterId = formReader(form).text('underwriterId')
          await assign.mutateAsync({ underwritingCaseId: c.id, underwriterId })
          toast.success(underwriterId ? 'Underwriter assigned.' : 'The case is assigned to you.')
        }}
      >
        {(errors) => (
          <FormField
            id="underwriterId"
            label="Underwriter user id"
            optional
            error={errors.underwriterid}
            hint={`Your user id is ${user?.id ?? '—'}.`}
          >
            <Input id="underwriterId" name="underwriterId" maxLength={100} placeholder="Empty: assign to me" />
          </FormField>
        )}
      </FormDialog>

      <DecisionDialog
        open={dialog === 'decide'}
        onOpenChange={close}
        underwritingCase={c}
        allowed={{ approve: canApprove, reject: canReject }}
      />

      <FormDialog
        open={dialog === 'request'}
        onOpenChange={close}
        title="Request more information"
        description="The case waits until the application provides it; the rules then run again."
        submitLabel="Send request"
        errorMessage={underwritingErrorMessage}
        onSubmit={async (form) => {
          const read = formReader(form)
          const requestedItems = [...read.all('requestedItem'), ...splitList(read.text('otherItems'), false)]
          if (requestedItems.length === 0) throw new Error('Choose or type at least one item to request.')
          await request.mutateAsync({ underwritingCaseId: c.id, requestedItems, note: read.text('note') })
          toast.success('Information requested.')
        }}
      >
        {(errors) => (
          <>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-sm font-medium">Items</legend>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(REQUIRED_ITEM_LABELS).map(([code, label]) => (
                  <label key={code} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="requestedItem" value={code} className="size-4 accent-primary" />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
            <FormField
              id="otherItems"
              label="Other items"
              optional
              error={errors.requesteditems}
              hint="One per line, e.g. Latest blood test results."
            >
              <Textarea id="otherItems" name="otherItems" rows={3} />
            </FormField>
            <ReasonField name="note" label="Note" required={false} error={errors.note} hint="Recorded with the request." />
          </>
        )}
      </FormDialog>

      <ConfirmDialog
        open={dialog === 'reassess'}
        onOpenChange={close}
        title="Run the rules again?"
        description={
          c.status === 'PENDING_INFORMATION'
            ? 'The case is resubmitted with its current risk details and assessed by the rule set in force.'
            : 'The rule set in force assesses the current risk details again. A clear result can complete the case.'
        }
        confirmLabel="Run the rules"
        destructive={false}
        errorMessage={underwritingErrorMessage}
        onConfirm={async () => {
          await reassess.mutateAsync({ underwritingCaseId: c.id })
          toast.success('The case was assessed again.')
        }}
      />

      <FormDialog
        open={dialog === 'cancel'}
        onOpenChange={close}
        title="Cancel this case?"
        description="An open referral is withdrawn. This cannot be undone."
        submitLabel="Cancel case"
        destructive
        errorMessage={underwritingErrorMessage}
        onSubmit={async (form) => {
          await cancel.mutateAsync({ underwritingCaseId: c.id, reason: formReader(form).text('reason') })
          toast.success('Case cancelled.')
        }}
      >
        {(errors) => <ReasonField error={errors.reason} required={false} />}
      </FormDialog>
    </Card>
  )
}
