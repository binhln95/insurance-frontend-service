import { MessageSquareReply } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { formReader } from '@/components/form/form-reader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { formatDateTime } from '@/lib/format'
import { useApplicationMutation } from '../hooks'
import type { Application } from '../types'
import { FormDialog, ReasonField } from './dialogs'

/**
 * What underwriting asked for. While information is requested, the applicant, insured parties and
 * documents can be corrected above; replying sends the answer and returns the application to
 * underwriting.
 */
export function InformationRequestsSection({ application }: { application: Application }) {
  const canReply = usePermission(PERMISSIONS.applicationSubmit)
  const [open, setOpen] = useState(false)
  const provide = useApplicationMutation('provideAdditionalInformation')
  const requests = [...application.informationRequests].sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))
  const waiting = application.status === 'MORE_INFORMATION_REQUIRED'
  if (requests.length === 0) return null

  return (
    <Card className={waiting ? 'border-amber-500/50' : undefined}>
      <CardHeader>
        <CardTitle>Underwriting requests</CardTitle>
        {waiting && (
          <CardDescription>
            Update the details below if needed, then reply to send the application back to underwriting.
          </CardDescription>
        )}
        {waiting && canReply && (
          <CardAction>
            <Button size="sm" onClick={() => setOpen(true)}>
              <MessageSquareReply aria-hidden />
              Reply
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        <ol className="flex flex-col gap-4">
          {requests.map((r) => (
            <li key={r.id} className="rounded-lg border p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm text-muted-foreground">
                  {formatDateTime(r.requestedAt)}
                  {r.underwritingReference && ` · ${r.underwritingReference}`}
                </span>
                <Badge variant="outline">{r.respondedAt ? 'Answered' : 'Open'}</Badge>
              </div>
              {r.message && <p className="mt-2">{r.message}</p>}
              {r.requestedItems.length > 0 && (
                <ul className="mt-2 list-disc pl-5 text-sm">
                  {r.requestedItems.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
              {r.response && (
                <p className="mt-2 border-l-2 pl-3 text-sm text-muted-foreground">
                  Reply {formatDateTime(r.respondedAt)}: {r.response}
                </p>
              )}
            </li>
          ))}
        </ol>
      </CardContent>
      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title="Reply to underwriting"
        description="Your changes to the applicant, insured parties and documents are already saved. The reply goes with them."
        submitLabel="Send reply"
        onSubmit={async (form) => {
          await provide.mutateAsync({ applicationId: application.id, response: formReader(form).text('response') })
          toast.success('Reply sent to underwriting.')
        }}
      >
        {(errors) => (
          <ReasonField name="response" label="Reply" required={false} error={errors.response} hint="What was provided or changed." />
        )}
      </FormDialog>
    </Card>
  )
}
