import { CircleCheck, CircleX, Globe, Plus, ShieldQuestion, Trash2, UserRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { EnumOptions, FormField } from '@/components/form/fields'
import { formReader } from '@/components/form/form-reader'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { CountryInput, CountryList } from '@/components/form/country'
import { todayLocalDate } from '@/lib/format'
import { productErrorMessage } from '../errors'
import { useCheckEligibility, useVersionMutation } from '../hooks'
import { RULE_TYPE_LABELS } from '../labels'
import type { EligibilityRule, EligibilityRuleType, ProductVersion } from '../types'
import { ConfirmDialog, FormDialog } from './dialogs'

const MAX_RULES = 20

function describeRule(rule: EligibilityRule): string {
  if (rule.type === 'ENTRY_AGE') {
    if (rule.minAge != null && rule.maxAge != null) return `Aged ${rule.minAge} to ${rule.maxAge} at entry`
    if (rule.minAge != null) return `Aged ${rule.minAge} or over at entry`
    if (rule.maxAge != null) return `Aged ${rule.maxAge} or under at entry`
    return 'Any entry age'
  }
  return `Lives in ${rule.countries.join(', ')}`
}

export function EligibilitySection({ version, editable }: { version: ProductVersion; editable: boolean }) {
  const add = useVersionMutation('addEligibilityRule')
  const remove = useVersionMutation('removeEligibilityRule')
  const [dialog, setDialog] = useState<{ kind: 'add' } | { kind: 'remove'; rule: EligibilityRule } | null>(null)
  const [ruleType, setRuleType] = useState<EligibilityRuleType>('ENTRY_AGE')
  const close = (open: boolean) => !open && setDialog(null)
  const planName = (planId: string | null) =>
    planId ? (version.plans.find((p) => p.id === planId)?.name ?? 'Removed plan') : 'All plans'

  return (
    <Card>
      <CardHeader>
        <CardTitle>Eligibility</CardTitle>
        <CardDescription>
          Who may join: entry conditions only. Assessing an applicant's risk is underwriting, not
          part of the product.
        </CardDescription>
        {editable && (
          <CardAction>
            <Button
              variant="outline"
              size="sm"
              disabled={version.eligibilityRules.length >= MAX_RULES}
              onClick={() => {
                setRuleType('ENTRY_AGE')
                setDialog({ kind: 'add' })
              }}
            >
              <Plus aria-hidden />
              Add rule
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        {version.eligibilityRules.length === 0 ? (
          <p className="text-sm text-muted-foreground">No rules: anyone may join.</p>
        ) : (
          <ul className="divide-y rounded-lg border">
            {version.eligibilityRules.map((rule) => {
              const Icon = rule.type === 'ENTRY_AGE' ? UserRound : Globe
              return (
                <li key={rule.id} className="flex items-center gap-3 px-4 py-2.5">
                  <Icon className="size-4 shrink-0 text-muted-foreground" aria-label={RULE_TYPE_LABELS[rule.type]} />
                  <span className="min-w-0 flex-1 text-sm">{describeRule(rule)}</span>
                  <Badge variant={rule.planId ? 'secondary' : 'outline'} className="font-normal">
                    {planName(rule.planId)}
                  </Badge>
                  {editable && (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Remove rule: ${describeRule(rule)}`}
                      onClick={() => setDialog({ kind: 'remove', rule })}
                    >
                      <Trash2 aria-hidden />
                    </Button>
                  )}
                </li>
              )
            })}
          </ul>
        )}

        {version.plans.length > 0 && <EligibilityChecker version={version} />}
      </CardContent>

      <FormDialog
        open={dialog?.kind === 'add'}
        onOpenChange={close}
        title="Add eligibility rule"
        submitLabel="Add rule"
        onSubmit={async (form) => {
          const f = formReader(form)
          await add.mutateAsync({
            versionId: version.id,
            planId: f.text('planId'),
            type: ruleType,
            minAge: ruleType === 'ENTRY_AGE' ? f.number('minAge') : null,
            maxAge: ruleType === 'ENTRY_AGE' ? f.number('maxAge') : null,
            countries:
              ruleType === 'RESIDENCE_COUNTRY'
                ? (f.text('countries') ?? '')
                    .split(/[\s,;]+/)
                    .map((code) => code.trim().toUpperCase())
                    .filter(Boolean)
                : null,
          })
          toast.success('Eligibility rule added.')
        }}
      >
        {(errors) => (
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="rule-type" label="Rule" error={errors.type}>
              <NativeSelect
                id="rule-type"
                value={ruleType}
                onChange={(event) => setRuleType(event.target.value as EligibilityRuleType)}
                className="w-full"
              >
                <EnumOptions labels={RULE_TYPE_LABELS} />
              </NativeSelect>
            </FormField>
            <FormField id="rule-plan" label="Applies to" error={errors.planid}>
              <NativeSelect id="rule-plan" name="planId" defaultValue="" className="w-full">
                <NativeSelectOption value="">All plans</NativeSelectOption>
                {version.plans.map((plan) => (
                  <NativeSelectOption key={plan.id} value={plan.id}>
                    {plan.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>
            {ruleType === 'ENTRY_AGE' ? (
              <>
                <FormField id="rule-min" label="Minimum age" optional error={errors.minage}>
                  <Input id="rule-min" name="minAge" type="number" min={0} max={120} />
                </FormField>
                <FormField id="rule-max" label="Maximum age" optional error={errors.maxage}>
                  <Input id="rule-max" name="maxAge" type="number" min={0} max={120} />
                </FormField>
              </>
            ) : (
              <div className="sm:col-span-2">
                <FormField
                  id="rule-countries"
                  label="Countries"
                  error={errors.countries}
                  hint="Two-letter codes, separated by commas, e.g. SG, MY, VN."
                >
                  <Input id="rule-countries" name="countries" required className="uppercase" placeholder="SG, MY" />
                </FormField>
              </div>
            )}
          </div>
        )}
      </FormDialog>

      <ConfirmDialog
        open={dialog?.kind === 'remove'}
        onOpenChange={close}
        title="Remove eligibility rule?"
        description={dialog?.kind === 'remove' ? `“${describeRule(dialog.rule)}” for ${planName(dialog.rule.planId).toLowerCase()}.` : ''}
        confirmLabel="Remove"
        onConfirm={async () => {
          if (dialog?.kind !== 'remove') return
          await remove.mutateAsync({ versionId: version.id, ruleId: dialog.rule.id })
          toast.success('Eligibility rule removed.')
        }}
      />
    </Card>
  )
}

/** Tries the rules on an applicant, as a sales channel would before quoting. */
function EligibilityChecker({ version }: { version: ProductVersion }) {
  const check = useCheckEligibility()

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const f = formReader(event.currentTarget)
    check.mutate({
      versionId: version.id,
      planId: f.required('planId'),
      dateOfBirth: f.text('dateOfBirth'),
      countryOfResidence: f.upper('country'),
      asOf: f.text('asOf'),
    })
  }

  return (
    <div className="rounded-lg border bg-muted/30 p-4">
      <div className="mb-3 flex items-center gap-2">
        <ShieldQuestion className="size-4 text-muted-foreground" aria-hidden />
        <h3 className="text-sm font-medium">Check an applicant</h3>
      </div>
      <form onSubmit={handleSubmit} className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_0.7fr_1fr_auto]">
        <CountryList />
        <FormField id="check-plan" label="Plan">
          <NativeSelect id="check-plan" name="planId" defaultValue={version.plans[0]?.id} className="w-full">
            {version.plans.map((plan) => (
              <NativeSelectOption key={plan.id} value={plan.id}>
                {plan.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </FormField>
        <FormField id="check-dob" label="Date of birth">
          <Input id="check-dob" name="dateOfBirth" type="date" max={todayLocalDate()} />
        </FormField>
        <FormField id="check-country" label="Country">
          <CountryInput id="check-country" name="country" />
        </FormField>
        <FormField id="check-asof" label="Joining on">
          <Input id="check-asof" name="asOf" type="date" defaultValue={todayLocalDate()} />
        </FormField>
        <Button type="submit" variant="outline" disabled={check.isPending}>
          {check.isPending ? 'Checking…' : 'Check'}
        </Button>
      </form>

      {check.error && (
        <Alert variant="destructive" className="mt-3">
          <AlertDescription>{productErrorMessage(check.error)}</AlertDescription>
        </Alert>
      )}
      {check.data && (
        <Alert className="mt-3" role="status">
          {check.data.isEligible ? (
            <CircleCheck className="text-emerald-600 dark:text-emerald-400" aria-hidden />
          ) : (
            <CircleX className="text-destructive" aria-hidden />
          )}
          <AlertTitle>{check.data.isEligible ? 'Eligible' : 'Not eligible'}</AlertTitle>
          {check.data.failures.length > 0 && (
            <AlertDescription>
              <ul className="list-disc pl-4">
                {check.data.failures.map((failure) => (
                  <li key={failure.ruleId}>{failure.message}</li>
                ))}
              </ul>
            </AlertDescription>
          )}
        </Alert>
      )}
    </div>
  )
}
