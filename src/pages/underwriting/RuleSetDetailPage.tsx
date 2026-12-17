import { Archive, ArrowLeft, CircleAlert, Copy, Play } from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router'
import { toast } from 'sonner'
import { ButtonLink } from '@/components/button-link'
import { FormField } from '@/components/form/fields'
import { formReader } from '@/components/form/form-reader'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { useProductNames } from '@/features/products/hooks'
import { ConfirmDialog, FormDialog } from '@/features/quotations/components/dialogs'
import { RuleSetStatusBadge } from '@/features/underwriting/components/badges'
import { RulesTable } from '@/features/underwriting/components/RulesTable'
import { underwritingErrorMessage } from '@/features/underwriting/errors'
import { useActivateRuleSet, useRetireRuleSet, useRuleSet } from '@/features/underwriting/hooks'
import { shortId } from '@/features/underwriting/labels'
import type { UnderwritingRuleSet } from '@/features/underwriting/types'
import { formatDateTime } from '@/lib/format'

function BackLink({ productId }: { productId?: string | null }) {
  return (
    <ButtonLink
      to={`/admin/underwriting-rules${productId ? `?productId=${productId}` : ''}`}
      variant="ghost"
      size="sm"
      className="-ml-2 w-fit"
    >
      <ArrowLeft aria-hidden />
      Underwriting rules
    </ButtonLink>
  )
}

export function RuleSetDetailPage() {
  const { ruleSetId = '' } = useParams()
  const { data, error, isPending } = useRuleSet(ruleSetId)

  if (isPending) {
    return (
      <div className="flex flex-col gap-6">
        <BackLink />
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="flex flex-col gap-6">
        <BackLink />
        <Alert variant="destructive">
          <CircleAlert aria-hidden />
          <AlertTitle>{error ? 'Could not load this rule set' : 'Rule set not found'}</AlertTitle>
          <AlertDescription>
            {error ? underwritingErrorMessage(error) : 'It does not exist in your organization, or the link is wrong.'}
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  return <RuleSetView ruleSet={data} />
}

/** "2026-12-15T09:30" in the browser's time zone, for a datetime-local input. */
function localDateTimeNow(): string {
  const now = new Date()
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset())
  return now.toISOString().slice(0, 16)
}

function RuleSetView({ ruleSet }: { ruleSet: UnderwritingRuleSet }) {
  const canManage = usePermission(PERMISSIONS.underwritingRuleManage)
  const { data: products } = useProductNames()
  const activate = useActivateRuleSet()
  const retire = useRetireRuleSet()
  const [dialog, setDialog] = useState<'activate' | 'retire' | null>(null)
  const id = ruleSet.id!
  const scope = ruleSet.productId ? (products?.[ruleSet.productId]?.name ?? 'Product') : 'Organization default'
  const copyLink = `/admin/underwriting-rules/new?from=${id}${ruleSet.productId ? `&productId=${ruleSet.productId}` : ''}`

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <BackLink productId={ruleSet.productId} />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">{ruleSet.name}</h1>
              <RuleSetStatusBadge status={ruleSet.status} />
            </div>
            <p className="text-muted-foreground">
              {scope} · version {ruleSet.version} · created {formatDateTime(ruleSet.createdAt)}
              {ruleSet.createdBy && ` by ${shortId(ruleSet.createdBy)}`}
            </p>
          </div>
          {canManage && (
            <div className="flex flex-wrap gap-2">
              <ButtonLink to={copyLink} variant="outline">
                <Copy aria-hidden />
                Copy to new version
              </ButtonLink>
              {ruleSet.status === 'DRAFT' && (
                <Button onClick={() => setDialog('activate')}>
                  <Play aria-hidden />
                  Activate
                </Button>
              )}
              {ruleSet.status !== 'RETIRED' && (
                <Button variant="ghost" className="text-destructive" onClick={() => setDialog('retire')}>
                  <Archive aria-hidden />
                  Retire
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      <Card className="gap-0 pb-0">
        <CardHeader className="pb-4">
          <CardTitle>Rules</CardTitle>
          <CardDescription>
            {ruleSet.description ?? 'Run in priority order; each rule adds to the risk score and the strictest result wins.'}
            {ruleSet.effectiveFrom && ` In force from ${formatDateTime(ruleSet.effectiveFrom)}`}
            {ruleSet.effectiveTo && ` until ${formatDateTime(ruleSet.effectiveTo)}`}
            {ruleSet.effectiveFrom && '.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0">
          <RulesTable rules={ruleSet.rules} />
        </CardContent>
      </Card>

      <FormDialog
        open={dialog === 'activate'}
        onOpenChange={(open) => !open && setDialog(null)}
        title={`Activate ${ruleSet.name}?`}
        description="It replaces the version in force for this scope from the chosen time. Assessments before then keep the old version."
        submitLabel="Activate"
        errorMessage={underwritingErrorMessage}
        onSubmit={async (form) => {
          const from = formReader(form).text('effectiveFrom')
          await activate.mutateAsync({ id, effectiveFrom: from ? new Date(from).toISOString() : null })
          toast.success('Rule set activated.')
        }}
      >
        {(errors) => (
          <FormField
            id="effectiveFrom"
            label="Effective from"
            optional
            error={errors.effectivefrom}
            hint="Empty: now. A time in the past also means now."
          >
            <Input id="effectiveFrom" name="effectiveFrom" type="datetime-local" min={localDateTimeNow()} />
          </FormField>
        )}
      </FormDialog>

      <ConfirmDialog
        open={dialog === 'retire'}
        onOpenChange={(open) => !open && setDialog(null)}
        title={`Retire ${ruleSet.name}?`}
        description={
          ruleSet.status === 'ACTIVE'
            ? 'It stops applying now. Assessments then fall back to the next rule set in scope, or the built-in rules.'
            : 'The draft is abandoned. This cannot be undone.'
        }
        confirmLabel="Retire"
        errorMessage={underwritingErrorMessage}
        onConfirm={async () => {
          await retire.mutateAsync(id)
          toast.success('Rule set retired.')
        }}
      />
    </div>
  )
}
