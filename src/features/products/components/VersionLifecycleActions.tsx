import { Archive, CircleCheck, CirclePause, Rocket, RotateCcw, Send, Undo2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { formReader } from '@/components/form/form-reader'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useAuth } from '@/features/auth/auth-context'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { formatDate } from '@/lib/format'
import { useVersionMutation } from '../hooks'
import type { ProductVersion } from '../types'
import { ConfirmDialog, FormDialog, ReasonField } from './dialogs'

type DialogKind = 'submit' | 'approve' | 'reject' | 'publish' | 'suspend' | 'reactivate' | 'retire'

/**
 * The lifecycle buttons a version's status and the user's permissions allow:
 * Draft → submit → Pending approval → approve (or reject back to Draft) → Approved → publish →
 * Active ⇄ Suspended; Approved, Active and Suspended can be retired.
 */
export function VersionLifecycleActions({ version }: { version: ProductVersion }) {
  const { user } = useAuth()
  const canSubmit = usePermission(PERMISSIONS.productSubmit)
  const canApprove = usePermission(PERMISSIONS.productApprove)
  const canPublish = usePermission(PERMISSIONS.productPublish)
  const canSuspend = usePermission(PERMISSIONS.productSuspend)
  const canRetire = usePermission(PERMISSIONS.productRetire)

  const submit = useVersionMutation('submitProductVersion')
  const approve = useVersionMutation('approveProductVersion')
  const reject = useVersionMutation('rejectProductVersion')
  const publish = useVersionMutation('publishProductVersion')
  const suspend = useVersionMutation('suspendProductVersion')
  const reactivate = useVersionMutation('reactivateProductVersion')
  const retire = useVersionMutation('retireProductVersion')

  const [dialog, setDialog] = useState<DialogKind | null>(null)
  const close = (open: boolean) => !open && setDialog(null)
  const ref = { versionId: version.id }
  const label = `version ${version.versionNumber}`
  const isMaker = !!user && version.submittedBy === user.id
  const { status } = version

  const buttons: ReactNode[] = []

  if (status === 'DRAFT' && canSubmit) {
    const problems = version.validationProblems.length
    const button = (
      <Button key="submit" onClick={() => setDialog('submit')} disabled={problems > 0}>
        <Send aria-hidden />
        Submit for approval
      </Button>
    )
    buttons.push(
      problems > 0 ? (
        <Tooltip key="submit">
          <TooltipTrigger render={<span tabIndex={0} />}>{button}</TooltipTrigger>
          <TooltipContent>
            {problems} item{problems === 1 ? '' : 's'} to complete first: see the checklist below.
          </TooltipContent>
        </Tooltip>
      ) : (
        button
      ),
    )
  }

  if (status === 'PENDING_APPROVAL' && canApprove) {
    buttons.push(
      <Button key="reject" variant="outline" onClick={() => setDialog('reject')}>
        <Undo2 aria-hidden />
        Reject
      </Button>,
      <Button key="approve" onClick={() => setDialog('approve')}>
        <CircleCheck aria-hidden />
        Approve
      </Button>,
    )
  }

  if (status === 'APPROVED' && canPublish) {
    buttons.push(
      <Button key="publish" onClick={() => setDialog('publish')}>
        <Rocket aria-hidden />
        Publish
      </Button>,
    )
  }

  if (status === 'ACTIVE' && canSuspend) {
    buttons.push(
      <Button key="suspend" variant="outline" onClick={() => setDialog('suspend')}>
        <CirclePause aria-hidden />
        Suspend
      </Button>,
    )
  }

  if (status === 'SUSPENDED' && canSuspend) {
    buttons.push(
      <Button key="reactivate" onClick={() => setDialog('reactivate')}>
        <RotateCcw aria-hidden />
        Reactivate
      </Button>,
    )
  }

  if ((status === 'APPROVED' || status === 'ACTIVE' || status === 'SUSPENDED') && canRetire) {
    buttons.push(
      <Button key="retire" variant="outline" className="text-destructive" onClick={() => setDialog('retire')}>
        <Archive aria-hidden />
        Retire
      </Button>,
    )
  }

  if (buttons.length === 0) return null

  const makerCheckerNote = isMaker
    ? ' You submitted this version: unless maker-checker is turned off, someone else must decide.'
    : ''

  return (
    <div className="flex flex-wrap gap-2">
      {buttons}

      <ConfirmDialog
        open={dialog === 'submit'}
        onOpenChange={close}
        title={`Submit ${label} for approval?`}
        description="Its terms are frozen while it waits. An approver can approve it, or reject it back to draft with a reason."
        confirmLabel="Submit"
        destructive={false}
        onConfirm={async () => {
          await submit.mutateAsync(ref)
          toast.success('Submitted for approval.')
        }}
      />

      <FormDialog
        open={dialog === 'approve'}
        onOpenChange={close}
        title={`Approve ${label}?`}
        description={`An approved version can then be published to go on sale.${makerCheckerNote}`}
        submitLabel="Approve"
        onSubmit={async (form) => {
          await approve.mutateAsync({ ...ref, comment: formReader(form).text('comment') })
          toast.success('Version approved.')
        }}
      >
        {(errors) => (
          <ReasonField
            name="comment"
            label="Comment"
            required={false}
            hint="Recorded with the approval."
            error={errors.comment}
          />
        )}
      </FormDialog>

      <FormDialog
        open={dialog === 'reject'}
        onOpenChange={close}
        title={`Reject ${label}?`}
        description={`It goes back to draft so the maker can change it.${makerCheckerNote}`}
        submitLabel="Reject"
        destructive
        onSubmit={async (form) => {
          await reject.mutateAsync({ ...ref, reason: formReader(form).required('reason') })
          toast.success('Version rejected and returned to draft.')
        }}
      >
        {(errors) => <ReasonField error={errors.reason} hint="What must change before it can be approved." />}
      </FormDialog>

      <ConfirmDialog
        open={dialog === 'publish'}
        onOpenChange={close}
        title={`Publish ${label}?`}
        description={
          <>
            It goes on sale from {formatDate(version.effectiveFrom)}
            {version.effectiveTo ? ` until ${formatDate(version.effectiveTo)}` : ''}. If an older version
            is on sale, its sales end the day this one starts; its policies keep their terms.
          </>
        }
        confirmLabel="Publish"
        destructive={false}
        onConfirm={async () => {
          await publish.mutateAsync(ref)
          toast.success('Version published.')
        }}
      />

      <FormDialog
        open={dialog === 'suspend'}
        onOpenChange={close}
        title={`Suspend ${label}?`}
        description="No new sales until it is reactivated. Issued policies are not affected."
        submitLabel="Suspend"
        destructive
        onSubmit={async (form) => {
          await suspend.mutateAsync({ ...ref, reason: formReader(form).required('reason') })
          toast.success('Version suspended.')
        }}
      >
        {(errors) => <ReasonField error={errors.reason} />}
      </FormDialog>

      <ConfirmDialog
        open={dialog === 'reactivate'}
        onOpenChange={close}
        title={`Reactivate ${label}?`}
        description="It is on sale again, within its effective dates and channels."
        confirmLabel="Reactivate"
        destructive={false}
        onConfirm={async () => {
          await reactivate.mutateAsync(ref)
          toast.success('Version reactivated.')
        }}
      />

      <FormDialog
        open={dialog === 'retire'}
        onOpenChange={close}
        title={`Retire ${label}?`}
        description="It is no longer offered for new business, for good. Nothing is deleted: policies issued under it keep their terms."
        submitLabel="Retire"
        destructive
        onSubmit={async (form) => {
          await retire.mutateAsync({ ...ref, reason: formReader(form).required('reason') })
          toast.success('Version retired.')
        }}
      >
        {(errors) => <ReasonField error={errors.reason} />}
      </FormDialog>
    </div>
  )
}
