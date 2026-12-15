import { CircleCheck, CircleDashed, Send, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { formReader } from '@/components/form/form-reader'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { GraphQLRequestError } from '@/lib/graphql'
import { errorReason } from '@/lib/api-errors'
import { cn } from '@/lib/utils'
import { useApplicationMutation } from '../hooks'
import { FINAL_STATUSES } from '../labels'
import { describeProblems, submissionChecklist } from '../rules'
import type { Application } from '../types'
import { ConfirmDialog, FormDialog, ReasonField } from './dialogs'

/** The submission checklist, Submit (from DRAFT) and Withdraw (until underwriting decides). */
export function SubmissionPanel({ application }: { application: Application }) {
  const canSubmit = usePermission(PERMISSIONS.applicationSubmit)
  const canWithdraw = usePermission(PERMISSIONS.applicationWithdraw)
  const [dialog, setDialog] = useState<'submit' | 'withdraw' | null>(null)
  const [problems, setProblems] = useState<string[]>([])
  const submit = useApplicationMutation('submitApplication')
  const withdraw = useApplicationMutation('withdrawApplication')

  const isDraft = application.status === 'DRAFT'
  const checklist = submissionChecklist(application)
  const ready = checklist.every((item) => item.done)
  const withdrawable = !FINAL_STATUSES.includes(application.status)
  if (!isDraft && !(canWithdraw && withdrawable)) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle>{isDraft ? 'Ready to submit?' : 'Application'}</CardTitle>
        {isDraft && <CardDescription>Underwriting assesses it once it is submitted.</CardDescription>}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {isDraft && (
          <ul className="flex flex-col gap-2" aria-label="Submission checklist">
            {checklist.map((item) => (
              <li key={item.code} className={cn('flex items-start gap-2 text-sm', !item.done && 'text-muted-foreground')}>
                {item.done ? (
                  <CircleCheck className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-label="Done" />
                ) : (
                  <CircleDashed className="mt-0.5 size-4 shrink-0" aria-label="To do" />
                )}
                {item.label}
              </li>
            ))}
          </ul>
        )}
        {problems.length > 0 && (
          <Alert variant="destructive">
            <AlertTitle>Not submitted: the application is incomplete</AlertTitle>
            <AlertDescription>
              <ul className="list-disc pl-4">
                {problems.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}
        {isDraft && canSubmit && (
          <Button onClick={() => setDialog('submit')} disabled={!ready}>
            <Send aria-hidden />
            Submit for underwriting
          </Button>
        )}
        {canWithdraw && withdrawable && (
          <Button variant="ghost" className="text-destructive" onClick={() => setDialog('withdraw')}>
            <Undo2 aria-hidden />
            Withdraw application
          </Button>
        )}
      </CardContent>

      <ConfirmDialog
        open={dialog === 'submit'}
        onOpenChange={(open) => !open && setDialog(null)}
        title={`Submit ${application.applicationNumber}?`}
        description="It can no longer be changed unless underwriting asks for more information."
        confirmLabel="Submit"
        destructive={false}
        onConfirm={async () => {
          setProblems([])
          try {
            await submit.mutateAsync({ applicationId: application.id })
          } catch (error) {
            // The server lists what is missing, including required documents the checklist cannot know.
            if (errorReason(error) === 'application.incomplete' && error instanceof GraphQLRequestError) {
              setProblems(describeProblems(error.message))
              setDialog(null)
              return
            }
            throw error
          }
          toast.success('Submitted for underwriting.')
        }}
      />
      <FormDialog
        open={dialog === 'withdraw'}
        onOpenChange={(open) => !open && setDialog(null)}
        title={`Withdraw ${application.applicationNumber}?`}
        description="The customer no longer wants the cover. This cannot be undone."
        submitLabel="Withdraw"
        destructive
        onSubmit={async (form) => {
          await withdraw.mutateAsync({ applicationId: application.id, reason: formReader(form).text('reason') })
          toast.success('Application withdrawn.')
        }}
      >
        {(errors) => <ReasonField error={errors.reason} required={false} />}
      </FormDialog>
    </Card>
  )
}
