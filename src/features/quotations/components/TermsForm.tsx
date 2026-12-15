import { Calculator, CircleAlert, Loader2 } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { fieldErrors } from '@/lib/api-errors'
import { formatDate } from '@/lib/format'
import { quotationErrorMessage } from '../errors'
import { usePremiumPreview } from '../hooks'
import { PAYMENT_FREQUENCY_LABELS } from '../labels'
import { missingTerms, termsToInput, type TermsDraft } from '../terms-draft'
import type { PremiumPreview, QuotationTermsInput } from '../types'
import { PremiumBreakdownView } from './PremiumBreakdownView'
import { TermsEditor } from './TermsEditor'

/**
 * The terms editor with a premium preview beside it, for creating and revising a quotation.
 * The preview is a simulation: nothing is stored until `onSubmit` runs.
 */
export function TermsForm({
  initial,
  productLocked,
  before,
  after,
  blockers = [],
  submitLabel,
  onSubmit,
}: {
  initial: TermsDraft
  productLocked?: boolean
  /** Rendered above the terms (e.g. the customer picker). */
  before?: ReactNode
  /** Rendered below the terms (e.g. the reason for a revision). */
  after?: ReactNode
  /** What else must be filled in before submitting, besides the terms. */
  blockers?: string[]
  submitLabel: string
  /** Throws on failure; its error is shown above the button. */
  onSubmit: (terms: QuotationTermsInput, form: HTMLFormElement) => Promise<void>
}) {
  const [draft, setDraft] = useState(initial)
  const preview = usePremiumPreview()
  const [priced, setPriced] = useState<{ key: string; result: PremiumPreview } | null>(null)
  const [submitError, setSubmitError] = useState<unknown>(null)
  const [submitting, setSubmitting] = useState(false)

  const input = termsToInput(draft)
  const key = JSON.stringify(input)
  const missing = missingTerms(draft)
  const stale = priced != null && priced.key !== key
  const error = submitError ?? preview.error
  const errors = fieldErrors(error)

  function calculate() {
    setSubmitError(null)
    preview.mutate(input, { onSuccess: (result) => setPriced({ key, result }) })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitError(null)
    setSubmitting(true)
    try {
      await onSubmit(input, event.currentTarget)
    } catch (err) {
      setSubmitError(err)
    } finally {
      setSubmitting(false)
    }
  }

  const allMissing = [...blockers, ...missing]

  return (
    <form onSubmit={handleSubmit} className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="flex flex-col gap-6">
        {before}
        <TermsEditor value={draft} onChange={setDraft} productLocked={productLocked} errors={errors} />
        {after}
      </div>

      <Card className="xl:sticky xl:top-20">
        <CardHeader>
          <CardTitle>Premium</CardTitle>
          <CardDescription>
            {priced
              ? `${formatDate(priced.result.period.startDate)} – ${formatDate(priced.result.period.endDate)} · ${priced.result.period.days} days · ${PAYMENT_FREQUENCY_LABELS[priced.result.paymentFrequency]}`
              : 'Calculate to see the price before saving.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {priced && (
            <div className={stale ? 'opacity-50' : undefined}>
              <PremiumBreakdownView
                premium={priced.result.premium}
                paymentFrequency={priced.result.paymentFrequency}
                pricingRuleVersion={priced.result.pricingRuleVersion}
              />
            </div>
          )}
          {stale && <p className="text-sm text-muted-foreground">The terms changed: calculate again.</p>}
          {missing.length > 0 && (
            <p className="text-sm text-muted-foreground">To price this, add {missing.join(', ')}.</p>
          )}
          <Button
            type="button"
            variant="secondary"
            disabled={missing.length > 0 || preview.isPending}
            onClick={calculate}
          >
            {preview.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Calculator aria-hidden />}
            Calculate premium
          </Button>

          {error != null && (
            <Alert variant="destructive">
              <CircleAlert aria-hidden />
              <AlertTitle>{submitError ? 'Could not save' : 'Could not price these terms'}</AlertTitle>
              <AlertDescription>
                {Object.keys(errors).length > 0 ? (
                  <ul className="list-disc pl-4">
                    {[...new Set(Object.values(errors))].map((message) => (
                      <li key={message}>{message}</li>
                    ))}
                  </ul>
                ) : (
                  quotationErrorMessage(error)
                )}
              </AlertDescription>
            </Alert>
          )}

          {blockers.length > 0 && missing.length === 0 && (
            <p className="text-sm text-muted-foreground">Still needed: {blockers.join(', ')}.</p>
          )}
          <Button type="submit" disabled={allMissing.length > 0 || submitting}>
            {submitting && <Loader2 className="animate-spin" aria-hidden />}
            {submitLabel}
          </Button>
          <p className="text-xs text-muted-foreground">
            Saving prices the terms again with the rules in force, and the quote stays valid for 30 days.
          </p>
        </CardContent>
      </Card>
    </form>
  )
}
