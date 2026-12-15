import { ArrowLeft, CircleAlert } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { ButtonLink } from '@/components/button-link'
import { formReader } from '@/components/form/form-reader'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { ReasonField } from '@/features/quotations/components/dialogs'
import { isExpired } from '@/features/quotations/rules'
import { TermsForm } from '@/features/quotations/components/TermsForm'
import { quotationErrorMessage } from '@/features/quotations/errors'
import { useQuotation, useQuotationMutation } from '@/features/quotations/hooks'
import { termsFromRevision } from '@/features/quotations/terms-draft'
import type { Quotation } from '@/features/quotations/types'

export function ReviseQuotationPage() {
  const { quotationId = '' } = useParams()
  const { data: quotation, error, isPending } = useQuotation(quotationId)

  const back = (
    <ButtonLink to={`/quotations/${quotationId}`} variant="ghost" size="sm" className="-ml-2 w-fit">
      <ArrowLeft aria-hidden />
      {quotation?.quoteNumber ?? 'Quotation'}
    </ButtonLink>
  )

  if (isPending) {
    return (
      <div className="flex flex-col gap-6">
        {back}
        <Skeleton className="h-96 w-full" />
      </div>
    )
  }

  const blocked = !quotation
    ? error
      ? quotationErrorMessage(error)
      : 'This quotation does not exist in your organization.'
    : quotation.status !== 'QUOTED'
      ? 'Only a quoted, unexpired quotation can be revised.'
      : isExpired(quotation.expiresAt)
        ? 'This quote has expired and can no longer be revised. Create a new quotation instead.'
        : null

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        {back}
        <h1 className="text-2xl font-semibold tracking-tight">Revise {quotation?.quoteNumber}</h1>
        <p className="text-muted-foreground">
          Change the plan, people, period or payment. The product stays the same; the new revision is priced
          again and the quote is valid for another 30 days.
        </p>
      </div>
      {blocked || !quotation ? (
        <Alert variant="destructive">
          <CircleAlert aria-hidden />
          <AlertTitle>Cannot revise</AlertTitle>
          <AlertDescription>{blocked}</AlertDescription>
        </Alert>
      ) : (
        <ReviseForm quotation={quotation} />
      )}
    </div>
  )
}

function ReviseForm({ quotation }: { quotation: Quotation }) {
  const navigate = useNavigate()
  const revise = useQuotationMutation('reviseQuotation')
  const [initial] = useState(() => termsFromRevision(quotation.currentRevision))

  return (
    <TermsForm
      initial={initial}
      productLocked
      submitLabel="Save revision"
      after={
        <Card>
          <CardHeader>
            <CardTitle>Why it changed</CardTitle>
            <CardDescription>Shown in the quotation's revision list.</CardDescription>
          </CardHeader>
          <CardContent>
            <ReasonField required={false} hint="e.g. Customer asked for the Gold plan." />
          </CardContent>
        </Card>
      }
      onSubmit={async (terms, form) => {
        const revised = await revise.mutateAsync({
          quotationId: quotation.id,
          terms,
          reason: formReader(form).text('reason'),
        })
        toast.success(`Revision ${revised.currentRevisionNumber} saved`)
        navigate(`/quotations/${quotation.id}`)
      }}
    />
  )
}
