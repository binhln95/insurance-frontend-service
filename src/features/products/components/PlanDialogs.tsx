import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { CheckboxField, EnumOptions, FormField } from '@/components/form/fields'
import { formReader } from '@/components/form/form-reader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import { useVersionMutation } from '../hooks'
import { LIMIT_PERIOD_LABELS, LIMIT_TYPE_LABELS, PREMIUM_BASIS_LABELS } from '../labels'
import type {
  Benefit,
  BenefitLimitType,
  Coverage,
  CoverageTermsInput,
  LimitPeriod,
  Plan,
  PremiumAgeBand,
  PremiumRatingBasis,
  ProductVersion,
} from '../types'
import { FormDialog } from './dialogs'

type DialogProps = { open: boolean; onOpenChange: (open: boolean) => void; version: ProductVersion }

function CodeInput({ id, error }: { id: string; error?: string }) {
  return (
    <FormField id={id} label="Code" error={error} hint="Unique here; cannot be changed later.">
      <Input
        id={id}
        name="code"
        required
        maxLength={30}
        className="font-mono uppercase"
        aria-invalid={!!error || undefined}
        onInput={(event) => {
          event.currentTarget.value = event.currentTarget.value.toUpperCase()
        }}
      />
    </FormField>
  )
}

function MoneyInput({
  id,
  name,
  defaultValue,
  required,
  invalid,
}: {
  id: string
  name: string
  defaultValue?: number | null
  required?: boolean
  invalid?: boolean
}) {
  return (
    <Input
      id={id}
      name={name}
      type="number"
      inputMode="decimal"
      min={0}
      step="0.01"
      required={required}
      defaultValue={defaultValue ?? ''}
      aria-invalid={invalid || undefined}
    />
  )
}

// ---- Plan ---------------------------------------------------------------------------------------

/** Adds a plan, or edits `plan` when given. */
export function PlanDialog({ open, onOpenChange, version, plan }: DialogProps & { plan?: Plan }) {
  const add = useVersionMutation('addPlan')
  const update = useVersionMutation('updatePlan')

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={plan ? `Edit plan ${plan.name}` : 'Add plan'}
      description="A plan is a tier the customer picks, such as Basic, Standard or Premium."
      submitLabel={plan ? 'Save' : 'Add plan'}
      onSubmit={async (form) => {
        const f = formReader(form)
        const fields = {
          name: f.required('name'),
          description: f.text('description'),
          annualLimit: f.number('annualLimit'),
        }
        if (plan) {
          await update.mutateAsync({ versionId: version.id, planId: plan.id, ...fields })
          toast.success('Plan saved.')
        } else {
          await add.mutateAsync({ versionId: version.id, code: f.upper('code') ?? '', ...fields })
          toast.success('Plan added. Add its coverages next.')
        }
      }}
    >
      {(errors) => (
        <div className="grid gap-4 sm:grid-cols-2">
          {!plan && <CodeInput id="plan-code" error={errors.code} />}
          <div className={plan ? 'sm:col-span-2' : undefined}>
            <FormField id="plan-name" label="Name" error={errors.name}>
              <Input id="plan-name" name="name" defaultValue={plan?.name} required maxLength={200} autoFocus={!!plan} />
            </FormField>
          </div>
          <div className="sm:col-span-2">
            <FormField id="plan-description" label="Description" optional error={errors.description}>
              <Textarea id="plan-description" name="description" defaultValue={plan?.description ?? ''} rows={2} maxLength={2000} />
            </FormField>
          </div>
          <div className="sm:col-span-2">
            <FormField
              id="plan-limit"
              label={`Annual limit (${version.currency})`}
              optional
              error={errors.annuallimit}
              hint="The most paid in a year across all coverages. Empty = no overall limit."
            >
              <MoneyInput id="plan-limit" name="annualLimit" defaultValue={plan?.annualLimit} invalid={!!errors.annuallimit} />
            </FormField>
          </div>
        </div>
      )}
    </FormDialog>
  )
}

// ---- Premium ------------------------------------------------------------------------------------

type BandRow = { key: number; minAge: string; maxAge: string; annualPremium: string }

let nextBandKey = 0
const toRow = (band?: PremiumAgeBand): BandRow => ({
  key: nextBandKey++,
  minAge: band ? String(band.minAge) : '',
  maxAge: band ? String(band.maxAge) : '',
  annualPremium: band ? String(band.annualPremium) : '',
})

/** Sets a plan's premium: one flat annual amount, or a table of contiguous age bands. */
export function PremiumDialog({ open, onOpenChange, version, plan }: DialogProps & { plan: Plan }) {
  const setPremium = useVersionMutation('setPlanPremium')
  const current = plan.premium
  const [basis, setBasis] = useState<PremiumRatingBasis>(current?.basis ?? 'FLAT')
  const [bands, setBands] = useState<BandRow[]>(() =>
    current?.ageBands.length ? current.ageBands.map(toRow) : [toRow({ minAge: 0, maxAge: 17, annualPremium: 0 }), toRow()],
  )

  function addBand() {
    setBands((rows) => {
      const last = rows.at(-1)
      const start = last?.maxAge ? String(Number(last.maxAge) + 1) : ''
      return [...rows, { ...toRow(), minAge: start }]
    })
  }

  function updateBand(key: number, field: keyof Omit<BandRow, 'key'>, value: string) {
    setBands((rows) => rows.map((row) => (row.key === key ? { ...row, [field]: value } : row)))
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Premium of ${plan.name}`}
      description={`Annual premium in ${version.currency}. Age bands must run without gaps or overlaps, and cover every entry age the eligibility rules allow.`}
      submitLabel="Save premium"
      wide
      onSubmit={async (form) => {
        const f = formReader(form)
        await setPremium.mutateAsync({
          versionId: version.id,
          planId: plan.id,
          basis,
          flatAnnualPremium: basis === 'FLAT' ? f.number('flatAnnualPremium') : null,
          ageBands:
            basis === 'AGE_BANDED'
              ? bands.map((row) => ({
                  minAge: Number(row.minAge),
                  maxAge: Number(row.maxAge),
                  annualPremium: Number(row.annualPremium),
                }))
              : null,
        })
        toast.success('Premium saved.')
      }}
    >
      {(errors) => (
        <div className="grid gap-4">
          <FormField id="premium-basis" label="Rating basis" error={errors.basis}>
            <NativeSelect
              id="premium-basis"
              value={basis}
              onChange={(event) => setBasis(event.target.value as PremiumRatingBasis)}
              className="w-full"
            >
              <EnumOptions labels={PREMIUM_BASIS_LABELS} />
            </NativeSelect>
          </FormField>

          {basis === 'FLAT' ? (
            <FormField id="premium-flat" label={`Annual premium (${version.currency})`} error={errors.flatannualpremium}>
              <MoneyInput
                id="premium-flat"
                name="flatAnnualPremium"
                defaultValue={current?.flatAnnualPremium}
                required
                invalid={!!errors.flatannualpremium}
              />
            </FormField>
          ) : (
            <div className="flex flex-col gap-2">
              <div className="grid grid-cols-[1fr_1fr_2fr_auto] gap-2 text-sm font-medium">
                <span>From age</span>
                <span>To age</span>
                <span>Annual premium ({version.currency})</span>
                <span className="w-8" />
              </div>
              {bands.map((row, index) => (
                <div key={row.key} className="grid grid-cols-[1fr_1fr_2fr_auto] items-center gap-2">
                  <Input
                    type="number"
                    min={0}
                    max={120}
                    required
                    aria-label={`Band ${index + 1} from age`}
                    value={row.minAge}
                    onChange={(event) => updateBand(row.key, 'minAge', event.target.value)}
                  />
                  <Input
                    type="number"
                    min={0}
                    max={120}
                    required
                    aria-label={`Band ${index + 1} to age`}
                    value={row.maxAge}
                    onChange={(event) => updateBand(row.key, 'maxAge', event.target.value)}
                  />
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    aria-label={`Band ${index + 1} annual premium`}
                    value={row.annualPremium}
                    onChange={(event) => updateBand(row.key, 'annualPremium', event.target.value)}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Remove band ${index + 1}`}
                    disabled={bands.length === 1}
                    onClick={() => setBands((rows) => rows.filter((r) => r.key !== row.key))}
                  >
                    <Trash2 aria-hidden />
                  </Button>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" className="w-fit" onClick={addBand} disabled={bands.length >= 30}>
                <Plus aria-hidden />
                Add age band
              </Button>
              {errors.agebands && <p className="text-sm text-destructive">{errors.agebands}</p>}
            </div>
          )}
        </div>
      )}
    </FormDialog>
  )
}

// ---- Coverage -----------------------------------------------------------------------------------

function readTerms(form: HTMLFormElement): CoverageTermsInput {
  const f = formReader(form)
  return {
    name: f.required('name'),
    description: f.text('description'),
    isOptional: f.checked('isOptional'),
    waitingPeriodDays: f.number('waitingPeriodDays'),
    deductibleAmount: f.number('deductibleAmount'),
    coPaymentPercentage: f.number('coPaymentPercentage'),
    exclusions: (f.text('exclusions') ?? '')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean),
  }
}

/** Adds a coverage to `plan`, or edits `coverage` when given. */
export function CoverageDialog({
  open,
  onOpenChange,
  version,
  plan,
  coverage,
}: DialogProps & { plan: Plan; coverage?: Coverage }) {
  const add = useVersionMutation('addCoverage')
  const update = useVersionMutation('updateCoverage')
  const ref = { versionId: version.id, planId: plan.id }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={coverage ? `Edit coverage ${coverage.name}` : `Add coverage to ${plan.name}`}
      description="The scope of risk insured, e.g. Inpatient treatment. Its benefits say what exactly is paid."
      submitLabel={coverage ? 'Save' : 'Add coverage'}
      wide
      onSubmit={async (form) => {
        const terms = readTerms(form)
        if (coverage) {
          await update.mutateAsync({ ...ref, coverageId: coverage.id, terms })
          toast.success('Coverage saved.')
        } else {
          await add.mutateAsync({ ...ref, code: formReader(form).upper('code') ?? '', terms })
          toast.success('Coverage added. Add its benefits next.')
        }
      }}
    >
      {(errors) => (
        <div className="grid gap-4 sm:grid-cols-3">
          {!coverage && <CodeInput id="coverage-code" error={errors.code} />}
          <div className={coverage ? 'sm:col-span-3' : 'sm:col-span-2'}>
            <FormField id="coverage-name" label="Name" error={errors['terms.name']}>
              <Input id="coverage-name" name="name" defaultValue={coverage?.name} required maxLength={200} />
            </FormField>
          </div>
          <div className="sm:col-span-3">
            <FormField id="coverage-description" label="Description" optional error={errors['terms.description']}>
              <Textarea id="coverage-description" name="description" defaultValue={coverage?.description ?? ''} rows={2} maxLength={2000} />
            </FormField>
          </div>
          <FormField id="coverage-waiting" label="Waiting period (days)" optional error={errors['terms.waitingperioddays']}>
            <Input
              id="coverage-waiting"
              name="waitingPeriodDays"
              type="number"
              min={0}
              max={3650}
              defaultValue={coverage?.waitingPeriodDays ?? ''}
            />
          </FormField>
          <FormField
            id="coverage-deductible"
            label={`Deductible (${version.currency})`}
            optional
            error={errors['terms.deductibleamount']}
            hint="Borne by the insured per claim."
          >
            <MoneyInput id="coverage-deductible" name="deductibleAmount" defaultValue={coverage?.deductibleAmount} />
          </FormField>
          <FormField
            id="coverage-copay"
            label="Co-payment (%)"
            optional
            error={errors['terms.copaymentpercentage']}
            hint="Share of each claim borne by the insured."
          >
            <Input
              id="coverage-copay"
              name="coPaymentPercentage"
              type="number"
              min={0}
              max={100}
              step="0.01"
              defaultValue={coverage?.coPaymentPercentage ?? ''}
            />
          </FormField>
          <div className="sm:col-span-3">
            <FormField
              id="coverage-exclusions"
              label="Exclusions"
              optional
              error={errors['terms.exclusions']}
              hint="One per line: what this coverage does not pay for."
            >
              <Textarea
                id="coverage-exclusions"
                name="exclusions"
                defaultValue={coverage?.exclusions.join('\n') ?? ''}
                rows={3}
                placeholder={'Cosmetic surgery\nPre-existing conditions in the first year'}
              />
            </FormField>
          </div>
          <div className="sm:col-span-3">
            <CheckboxField
              id="coverage-optional"
              name="isOptional"
              label="Optional"
              description="The customer may leave this coverage out of the plan."
              defaultChecked={coverage?.isOptional}
            />
          </div>
        </div>
      )}
    </FormDialog>
  )
}

// ---- Benefit ------------------------------------------------------------------------------------

/** Adds a benefit to `coverage`, or edits `benefit` when given. */
export function BenefitDialog({
  open,
  onOpenChange,
  version,
  plan,
  coverage,
  benefit,
}: DialogProps & { plan: Plan; coverage: Coverage; benefit?: Benefit }) {
  const add = useVersionMutation('addBenefit')
  const update = useVersionMutation('updateBenefit')
  const ref = { versionId: version.id, planId: plan.id, coverageId: coverage.id }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={benefit ? `Edit benefit ${benefit.name}` : `Add benefit to ${coverage.name}`}
      description="A specific entitlement, e.g. Hospital room, with the limit on what is paid."
      submitLabel={benefit ? 'Save' : 'Add benefit'}
      wide
      onSubmit={async (form) => {
        const f = formReader(form)
        const fields = {
          name: f.required('name'),
          description: f.text('description'),
          limit: {
            type: (f.text('limitType') ?? 'AMOUNT') as BenefitLimitType,
            value: f.number('limitValue') ?? 0,
            period: (f.text('limitPeriod') ?? 'PER_YEAR') as LimitPeriod,
          },
        }
        if (benefit) {
          await update.mutateAsync({ ...ref, benefitId: benefit.id, ...fields })
          toast.success('Benefit saved.')
        } else {
          await add.mutateAsync({ ...ref, code: f.upper('code') ?? '', ...fields })
          toast.success('Benefit added.')
        }
      }}
    >
      {(errors) => (
        <div className="grid gap-4 sm:grid-cols-3">
          {!benefit && <CodeInput id="benefit-code" error={errors.code} />}
          <div className={benefit ? 'sm:col-span-3' : 'sm:col-span-2'}>
            <FormField id="benefit-name" label="Name" error={errors.name}>
              <Input id="benefit-name" name="name" defaultValue={benefit?.name} required maxLength={200} />
            </FormField>
          </div>
          <div className="sm:col-span-3">
            <FormField id="benefit-description" label="Description" optional error={errors.description}>
              <Textarea id="benefit-description" name="description" defaultValue={benefit?.description ?? ''} rows={2} maxLength={2000} />
            </FormField>
          </div>
          <FormField id="benefit-limit-type" label="Limit on" error={errors['limit.type']}>
            <NativeSelect id="benefit-limit-type" name="limitType" defaultValue={benefit?.limit.type ?? 'AMOUNT'} className="w-full">
              <EnumOptions labels={LIMIT_TYPE_LABELS} />
            </NativeSelect>
          </FormField>
          <FormField
            id="benefit-limit-value"
            label="Limit"
            error={errors['limit.value']}
            hint={`Amounts in ${version.currency}.`}
          >
            <Input
              id="benefit-limit-value"
              name="limitValue"
              type="number"
              min={0}
              step="0.01"
              required
              defaultValue={benefit?.limit.value ?? ''}
              aria-invalid={!!errors['limit.value'] || undefined}
            />
          </FormField>
          <FormField id="benefit-limit-period" label="Per" error={errors['limit.period']}>
            <NativeSelect
              id="benefit-limit-period"
              name="limitPeriod"
              defaultValue={benefit?.limit.period ?? 'PER_YEAR'}
              className="w-full"
            >
              <EnumOptions labels={LIMIT_PERIOD_LABELS} />
            </NativeSelect>
          </FormField>
        </div>
      )}
    </FormDialog>
  )
}
