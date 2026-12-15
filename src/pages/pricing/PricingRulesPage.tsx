import { CircleAlert, Plus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { FormField } from '@/components/form/fields'
import { formReader, type FormReader } from '@/components/form/form-reader'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { FormDialog } from '@/features/quotations/components/dialogs'
import { quotationErrorMessage } from '@/features/quotations/errors'
import { useCreatePricingRuleSet, usePricingRuleSets } from '@/features/quotations/hooks'
import { formatRate, OCCUPATION_CLASS_LABELS, PAYMENT_FREQUENCY_LABELS } from '@/features/quotations/labels'
import type { PaymentFrequency, PricingRules, PricingRuleSet } from '@/features/quotations/types'
import { formatDate, todayLocalDate } from '@/lib/format'

const FREQUENCIES = Object.keys(PAYMENT_FREQUENCY_LABELS) as PaymentFrequency[]
const OCCUPATION_CLASSES = [1, 2, 3, 4]

export function PricingRulesPage() {
  const canManage = usePermission(PERMISSIONS.pricingManage)
  const { data, error, isPending } = usePricingRuleSets()
  const [creating, setCreating] = useState(false)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Pricing rules</h1>
          <p className="text-muted-foreground">
            Loadings, surcharges, discounts and tax applied on top of each plan's base premium. Each quote keeps the
            version it was priced with.
          </p>
        </div>
        {canManage && data && (
          <Button onClick={() => setCreating(true)}>
            <Plus aria-hidden />
            New version
          </Button>
        )}
      </div>

      {isPending ? (
        <Skeleton className="h-96 w-full" />
      ) : error || !data ? (
        <Alert variant="destructive">
          <CircleAlert aria-hidden />
          <AlertTitle>Could not load the pricing rules</AlertTitle>
          <AlertDescription>{quotationErrorMessage(error)}</AlertDescription>
        </Alert>
      ) : (
        <>
          <RuleSetCard ruleSet={data.inForce} inForce />
          <Card className="gap-0 pb-0">
            <CardHeader className="pb-4">
              <CardTitle>Versions</CardTitle>
              <CardDescription>The latest version whose start date has come is in force.</CardDescription>
            </CardHeader>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Version</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>In force from</TableHead>
                  <TableHead className="hidden md:table-cell pr-6">Tax · smoker · max discount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {/* The built-in default is not stored, so it is not in the list: show it too. */}
                {(data.all.some((set) => set.version === data.inForce.version) ? data.all : [data.inForce, ...data.all]).map((set) => (
                  <TableRow key={set.version}>
                    <TableCell className="pl-6 font-mono text-xs">
                      {set.version}
                      {set.version === data.inForce.version && (
                        <Badge variant="secondary" className="ml-2">In force</Badge>
                      )}
                    </TableCell>
                    <TableCell>{set.name}</TableCell>
                    <TableCell>{set.isDefault ? 'Built-in default' : formatDate(set.effectiveFrom)}</TableCell>
                    <TableCell className="hidden md:table-cell pr-6 tabular-nums">
                      {formatRate(set.rules.taxRate)} · {formatRate(set.rules.smokerLoadingRate)} ·{' '}
                      {formatRate(set.rules.maxDiscountRate)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
          {canManage && <NewRuleSetDialog base={data.inForce} open={creating} onOpenChange={setCreating} />}
        </>
      )}
    </div>
  )
}

function Rate({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 tabular-nums">{value}</dd>
    </div>
  )
}

function RuleSetCard({ ruleSet, inForce }: { ruleSet: PricingRuleSet; inForce?: boolean }) {
  const r = ruleSet.rules
  return (
    <Card>
      <CardHeader>
        <CardTitle>{ruleSet.name}</CardTitle>
        <CardDescription>
          Version <span className="font-mono">{ruleSet.version}</span>
          {ruleSet.effectiveFrom && `, from ${formatDate(ruleSet.effectiveFrom)}`}
        </CardDescription>
        {inForce && (
          <CardAction>
            <Badge>In force</Badge>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Rate label="Tax" value={formatRate(r.taxRate)} />
          <Rate label="Smoker loading" value={formatRate(r.smokerLoadingRate)} />
          <Rate label={`Senior loading (age ${r.seniorAgeThreshold}+)`} value={formatRate(r.seniorLoadingRate)} />
          <Rate label="Minimum premium" value={r.minimumPremium.toLocaleString()} />
          <Rate
            label={`Multi-insured discount (${r.multiInsuredDiscountMinInsureds}+ people)`}
            value={formatRate(r.multiInsuredDiscountRate)}
          />
          <Rate label="Maximum total discount" value={formatRate(r.maxDiscountRate)} />
        </dl>
        <Separator />
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          <RateList
            title="Occupation loadings"
            items={r.occupationClassLoadings.map((l) => [OCCUPATION_CLASS_LABELS[String(l.occupationClass)] ?? `Class ${l.occupationClass}`, l.rate])}
          />
          <RateList
            title="Payment surcharges"
            items={r.paymentFrequencySurcharges.map((s) => [PAYMENT_FREQUENCY_LABELS[s.paymentFrequency], s.rate])}
          />
          <RateList title="Discount codes" items={r.discountCodes.map((d) => [d.code, d.rate])} />
          <RateList title="Optional coverage loadings" items={r.optionalCoverageLoadings.map((o) => [o.coverageCode, o.rate])} />
        </div>
      </CardContent>
    </Card>
  )
}

function RateList({ title, items }: { title: string; items: [string, number][] }) {
  return (
    <div>
      <h3 className="mb-2 text-sm font-medium">{title}</h3>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">None</p>
      ) : (
        <ul className="flex flex-col gap-1 text-sm">
          {items.map(([label, rate]) => (
            <li key={label} className="flex justify-between gap-4">
              <span className="text-muted-foreground">{label}</span>
              <span className="tabular-nums">{formatRate(rate)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

// ---- New version --------------------------------------------------------------------------------

const pct = (rate: number) => String(Number((rate * 100).toFixed(4)))

/** "CODE = 10" per line, as percentages. */
function linesFrom(items: { code: string; rate: number }[]): string {
  return items.map((i) => `${i.code} = ${pct(i.rate)}`).join('\n')
}

function parseLines(text: string | null, what: string): { code: string; rate: number }[] {
  return (text ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const match = /^([A-Za-z0-9_-]+)\s*[=:]\s*(-?\d+(?:\.\d+)?)\s*%?$/.exec(line)
      if (!match) throw new Error(`${what}: "${line}" should look like CODE = 10`)
      return { code: match[1]!.toUpperCase(), rate: Number(match[2]) / 100 }
    })
}

function rateOf(read: FormReader, name: string): number {
  return (read.number(name) ?? 0) / 100
}

function NewRuleSetDialog({
  base,
  open,
  onOpenChange,
}: {
  base: PricingRuleSet
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const create = useCreatePricingRuleSet()
  const r = base.rules
  const percent = (name: string, label: string, value: number, error?: string) => (
    <FormField key={name} id={name} label={`${label} (%)`} error={error}>
      <Input id={name} name={name} type="number" step="0.01" min="0" max="100" required defaultValue={pct(value)} />
    </FormField>
  )

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="New pricing rules version"
      description={`Starts from version ${base.version}. Quotes made from its start date are priced with it; existing quotes keep their price.`}
      submitLabel="Create version"
      wide
      onSubmit={async (form) => {
        const read = formReader(form)
        const rules: PricingRules = {
          taxRate: rateOf(read, 'taxRate'),
          smokerLoadingRate: rateOf(read, 'smokerLoadingRate'),
          seniorAgeThreshold: read.number('seniorAgeThreshold') ?? 0,
          seniorLoadingRate: rateOf(read, 'seniorLoadingRate'),
          multiInsuredDiscountMinInsureds: read.number('multiInsuredDiscountMinInsureds') ?? 0,
          multiInsuredDiscountRate: rateOf(read, 'multiInsuredDiscountRate'),
          maxDiscountRate: rateOf(read, 'maxDiscountRate'),
          minimumPremium: read.number('minimumPremium') ?? 0,
          occupationClassLoadings: OCCUPATION_CLASSES.map((c) => ({ occupationClass: c, rate: rateOf(read, `occ${c}`) })),
          paymentFrequencySurcharges: FREQUENCIES.map((f) => ({ paymentFrequency: f, rate: rateOf(read, `freq-${f}`) })),
          discountCodes: parseLines(read.text('discountCodes'), 'Discount codes'),
          optionalCoverageLoadings: parseLines(read.text('optionalCoverageLoadings'), 'Optional coverage loadings').map(
            (l) => ({ coverageCode: l.code, rate: l.rate }),
          ),
        }
        const created = await create.mutateAsync({
          name: read.required('name'),
          effectiveFrom: read.text('effectiveFrom'),
          rules,
        })
        toast.success(`Pricing rules ${created.version} created`)
      }}
    >
      {(errors) => {
        const e = (key: string) => errors[`rules.${key}`.toLowerCase()]
        return (
          <div className="flex max-h-[60vh] flex-col gap-4 overflow-y-auto px-1">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="name" label="Name" error={errors.name}>
                <Input id="name" name="name" required maxLength={100} defaultValue={`${base.name} (copy)`} />
              </FormField>
              <FormField id="effectiveFrom" label="In force from" optional error={errors.effectivefrom} hint="Empty = from now.">
                <Input id="effectiveFrom" name="effectiveFrom" type="date" min={todayLocalDate()} />
              </FormField>
            </div>
            <Separator />
            <div className="grid gap-4 sm:grid-cols-3">
              {percent('taxRate', 'Tax', r.taxRate, e('taxRate'))}
              {percent('smokerLoadingRate', 'Smoker loading', r.smokerLoadingRate, e('smokerLoadingRate'))}
              {percent('maxDiscountRate', 'Max total discount', r.maxDiscountRate, e('maxDiscountRate'))}
              <FormField id="seniorAgeThreshold" label="Senior from age" error={e('seniorAgeThreshold')}>
                <Input id="seniorAgeThreshold" name="seniorAgeThreshold" type="number" min="0" max="120" required defaultValue={r.seniorAgeThreshold} />
              </FormField>
              {percent('seniorLoadingRate', 'Senior loading', r.seniorLoadingRate, e('seniorLoadingRate'))}
              <FormField id="minimumPremium" label="Minimum premium" error={e('minimumPremium')}>
                <Input id="minimumPremium" name="minimumPremium" type="number" step="0.01" min="0" required defaultValue={r.minimumPremium} />
              </FormField>
              <FormField id="multiInsuredDiscountMinInsureds" label="Multi-insured from (people)" error={e('multiInsuredDiscountMinInsureds')}>
                <Input id="multiInsuredDiscountMinInsureds" name="multiInsuredDiscountMinInsureds" type="number" min="2" required defaultValue={r.multiInsuredDiscountMinInsureds} />
              </FormField>
              {percent('multiInsuredDiscountRate', 'Multi-insured discount', r.multiInsuredDiscountRate, e('multiInsuredDiscountRate'))}
            </div>
            <Separator />
            <p className="text-sm font-medium">Occupation loadings</p>
            <div className="grid gap-4 sm:grid-cols-4">
              {OCCUPATION_CLASSES.map((c) =>
                percent(`occ${c}`, `Class ${c}`, r.occupationClassLoadings.find((l) => l.occupationClass === c)?.rate ?? 0),
              )}
            </div>
            <p className="text-sm font-medium">Payment surcharges</p>
            <div className="grid gap-4 sm:grid-cols-4">
              {FREQUENCIES.map((f) =>
                percent(`freq-${f}`, PAYMENT_FREQUENCY_LABELS[f], r.paymentFrequencySurcharges.find((s) => s.paymentFrequency === f)?.rate ?? 0),
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="discountCodes" label="Discount codes" error={e('discountCodes')} hint="One per line: CODE = percent.">
                <Textarea id="discountCodes" name="discountCodes" rows={4} className="font-mono" defaultValue={linesFrom(r.discountCodes)} />
              </FormField>
              <FormField
                id="optionalCoverageLoadings"
                label="Optional coverage loadings"
                error={e('optionalCoverageLoadings')}
                hint="One per line: COVERAGE_CODE = percent."
              >
                <Textarea
                  id="optionalCoverageLoadings"
                  name="optionalCoverageLoadings"
                  rows={4}
                  className="font-mono"
                  defaultValue={linesFrom(r.optionalCoverageLoadings.map((o) => ({ code: o.coverageCode, rate: o.rate })))}
                />
              </FormField>
            </div>
          </div>
        )
      }}
    </FormDialog>
  )
}
