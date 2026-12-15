import { Plus, Trash2, UserPlus } from 'lucide-react'
import { CountryInput, CountryList } from '@/components/form/country'
import { EnumOptions, FormField } from '@/components/form/fields'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Skeleton } from '@/components/ui/skeleton'
import { formatMoney, todayLocalDate } from '@/lib/format'
import { useQuotableProducts } from '../hooks'
import { GENDER_LABELS, OCCUPATION_CLASS_LABELS, PAYMENT_FREQUENCY_LABELS } from '../labels'
import { newInsured, newKey, type InsuredDraft, type TermsDraft } from '../terms-draft'
import type { PartyGender, PaymentFrequency } from '../types'

const MAX_INSUREDS = 10

/**
 * Edits quotation terms: product and plan on sale, optional coverages, insured people, period,
 * payment frequency, discount codes and risk attributes. `errors` are the server's field errors
 * (keys like "terms.insureds[0].dateofbirth").
 */
export function TermsEditor({
  value,
  onChange,
  productLocked,
  errors,
}: {
  value: TermsDraft
  onChange: (next: TermsDraft) => void
  /** A revision keeps the product of the quotation. */
  productLocked?: boolean
  errors: Record<string, string>
}) {
  const today = todayLocalDate()
  const { data: products, isPending, error } = useQuotableProducts(value.startDate || today)
  const offering = products?.find((p) => p.product.id === value.productId)
  const plan = offering?.version.plans.find((p) => p.id === value.planId)
  const optionalCoverages = plan?.coverages.filter((c) => c.isOptional) ?? []
  const set = (patch: Partial<TermsDraft>) => onChange({ ...value, ...patch })
  const err = (path: string) => errors[`terms.${path}`.toLowerCase()]

  function setInsured(key: number, patch: Partial<InsuredDraft>) {
    set({ insureds: value.insureds.map((i) => (i.key === key ? { ...i, ...patch } : i)) })
  }

  return (
    <div className="flex flex-col gap-6">
      <CountryList />

      <Card>
        <CardHeader>
          <CardTitle>Product and plan</CardTitle>
          <CardDescription>Products on sale on the cover start date.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {isPending ? (
            <Skeleton className="h-9 sm:col-span-2" />
          ) : error ? (
            <Alert variant="destructive" className="sm:col-span-2">
              <AlertDescription>Could not load the products on sale.</AlertDescription>
            </Alert>
          ) : (
            <>
              <FormField id="terms-product" label="Product" error={err('productId')}>
                <NativeSelect
                  id="terms-product"
                  value={value.productId}
                  disabled={productLocked}
                  onChange={(event) => set({ productId: event.target.value, planId: '', optionalCoverageCodes: [] })}
                  className="w-full"
                >
                  <NativeSelectOption value="">Choose a product…</NativeSelectOption>
                  {products?.map(({ product }) => (
                    <NativeSelectOption key={product.id} value={product.id}>
                      {product.name} ({product.code})
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </FormField>
              <FormField id="terms-plan" label="Plan" error={err('planId')}>
                <NativeSelect
                  id="terms-plan"
                  value={value.planId}
                  disabled={!offering}
                  onChange={(event) => set({ planId: event.target.value, optionalCoverageCodes: [] })}
                  className="w-full"
                >
                  <NativeSelectOption value="">Choose a plan…</NativeSelectOption>
                  {offering?.version.plans.map((p) => (
                    <NativeSelectOption key={p.id} value={p.id}>
                      {p.name}
                      {p.annualLimit != null ? ` · up to ${formatMoney(p.annualLimit, offering.version.currency)}` : ''}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </FormField>
              {value.productId && !offering && (
                <Alert className="sm:col-span-2">
                  <AlertDescription>
                    This product is not on sale on {value.startDate || 'the start date'}. Choose another start date
                    {productLocked ? '' : ' or another product'}.
                  </AlertDescription>
                </Alert>
              )}
              {plan && (
                <div className="sm:col-span-2">
                  <p className="mb-2 text-sm font-medium">Coverages</p>
                  <div className="flex flex-wrap gap-2">
                    {plan.coverages
                      .filter((c) => !c.isOptional)
                      .map((c) => (
                        <Badge key={c.id} variant="secondary" className="font-normal">
                          {c.name}
                        </Badge>
                      ))}
                  </div>
                  {optionalCoverages.length > 0 && (
                    <div className="mt-3 flex flex-col gap-2">
                      <p className="text-sm text-muted-foreground">Optional coverages</p>
                      {optionalCoverages.map((c) => (
                        <Field key={c.id} orientation="horizontal">
                          <Checkbox
                            id={`cov-${c.code}`}
                            checked={value.optionalCoverageCodes.includes(c.code)}
                            onCheckedChange={(checked) =>
                              set({
                                optionalCoverageCodes: checked
                                  ? [...value.optionalCoverageCodes, c.code]
                                  : value.optionalCoverageCodes.filter((code) => code !== c.code),
                              })
                            }
                          />
                          <FieldLabel htmlFor={`cov-${c.code}`} className="font-normal">
                            {c.name}
                          </FieldLabel>
                        </Field>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Insured people</CardTitle>
          <CardDescription>Everyone whose risk is priced. Age, smoking and occupation change the premium.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {err('insureds') && <p className="text-sm text-destructive">{err('insureds')}</p>}
          {value.insureds.map((insured, index) => (
            <fieldset key={insured.key} className="rounded-lg border p-4" aria-label={`Insured ${index + 1}`}>
              <div className="mb-3 flex items-center justify-between">
                <legend className="text-sm font-medium">Insured {index + 1}</legend>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Remove insured ${index + 1}`}
                  disabled={value.insureds.length === 1}
                  onClick={() => set({ insureds: value.insureds.filter((i) => i.key !== insured.key) })}
                >
                  <Trash2 aria-hidden />
                </Button>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <FormField id={`ins-${insured.key}-ref`} label="Reference" optional hint="e.g. self, spouse, child1.">
                  <Input
                    id={`ins-${insured.key}-ref`}
                    value={insured.reference}
                    maxLength={50}
                    onChange={(event) => setInsured(insured.key, { reference: event.target.value })}
                  />
                </FormField>
                <FormField id={`ins-${insured.key}-dob`} label="Date of birth" error={err(`insureds[${index}].dateOfBirth`)}>
                  <Input
                    id={`ins-${insured.key}-dob`}
                    type="date"
                    required
                    max={today}
                    value={insured.dateOfBirth}
                    onChange={(event) => setInsured(insured.key, { dateOfBirth: event.target.value })}
                  />
                </FormField>
                <FormField id={`ins-${insured.key}-gender`} label="Gender">
                  <NativeSelect
                    id={`ins-${insured.key}-gender`}
                    value={insured.gender}
                    onChange={(event) => setInsured(insured.key, { gender: event.target.value as PartyGender })}
                    className="w-full"
                  >
                    <EnumOptions labels={GENDER_LABELS} />
                  </NativeSelect>
                </FormField>
                <FormField id={`ins-${insured.key}-occ`} label="Occupation" error={err(`insureds[${index}].occupationClass`)}>
                  <NativeSelect
                    id={`ins-${insured.key}-occ`}
                    value={insured.occupationClass}
                    onChange={(event) => setInsured(insured.key, { occupationClass: event.target.value })}
                    className="w-full"
                  >
                    <EnumOptions labels={OCCUPATION_CLASS_LABELS} />
                  </NativeSelect>
                </FormField>
                <FormField id={`ins-${insured.key}-country`} label="Country of residence" optional>
                  <CountryInput
                    id={`ins-${insured.key}-country`}
                    name={`ins-${insured.key}-country`}
                    defaultValue={insured.countryOfResidence}
                    onValueChange={(country) => setInsured(insured.key, { countryOfResidence: country })}
                  />
                </FormField>
                <Field orientation="horizontal" className="self-end pb-2">
                  <Checkbox
                    id={`ins-${insured.key}-smoker`}
                    checked={insured.smoker}
                    onCheckedChange={(checked) => setInsured(insured.key, { smoker: checked === true })}
                  />
                  <FieldLabel htmlFor={`ins-${insured.key}-smoker`} className="font-normal">
                    Smoker
                  </FieldLabel>
                </Field>
              </div>
            </fieldset>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-fit"
            disabled={value.insureds.length >= MAX_INSUREDS}
            onClick={() => set({ insureds: [...value.insureds, newInsured()] })}
          >
            <UserPlus aria-hidden />
            Add insured person
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Period and payment</CardTitle>
          <CardDescription>Cover runs one year unless an end date is set; premiums are prorated by day.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <FormField id="terms-start" label="Cover starts" error={err('startDate')}>
            <Input
              id="terms-start"
              type="date"
              required
              min={today}
              value={value.startDate}
              onChange={(event) => set({ startDate: event.target.value })}
            />
          </FormField>
          <FormField id="terms-end" label="Cover ends" optional error={err('endDate')} hint="Exclusive. Empty = one year.">
            <Input
              id="terms-end"
              type="date"
              min={value.startDate || today}
              value={value.endDate}
              onChange={(event) => set({ endDate: event.target.value })}
            />
          </FormField>
          <FormField id="terms-frequency" label="Payment frequency" error={err('paymentFrequency')}>
            <NativeSelect
              id="terms-frequency"
              value={value.paymentFrequency}
              onChange={(event) => set({ paymentFrequency: event.target.value as PaymentFrequency })}
              className="w-full"
            >
              <EnumOptions labels={PAYMENT_FREQUENCY_LABELS} />
            </NativeSelect>
          </FormField>
          <div className="sm:col-span-3">
            <FormField
              id="terms-discounts"
              label="Discount codes"
              optional
              error={err('discountCodes')}
              hint="Separated by commas, e.g. WELCOME10."
            >
              <Input
                id="terms-discounts"
                value={value.discountCodes}
                className="uppercase"
                onChange={(event) => set({ discountCodes: event.target.value })}
              />
            </FormField>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Risk information</CardTitle>
          <CardDescription>Other facts the product asks for, kept with the quotation (e.g. vehicle make, sum insured).</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {value.riskAttributes.map((attribute, index) => (
            <div key={attribute.key} className="grid grid-cols-[1fr_1.5fr_auto] items-center gap-2">
              <Input
                aria-label={`Risk ${index + 1} name`}
                placeholder="Name"
                value={attribute.name}
                maxLength={100}
                onChange={(event) =>
                  set({
                    riskAttributes: value.riskAttributes.map((a) =>
                      a.key === attribute.key ? { ...a, name: event.target.value } : a,
                    ),
                  })
                }
              />
              <Input
                aria-label={`Risk ${index + 1} value`}
                placeholder="Value"
                value={attribute.value}
                maxLength={500}
                onChange={(event) =>
                  set({
                    riskAttributes: value.riskAttributes.map((a) =>
                      a.key === attribute.key ? { ...a, value: event.target.value } : a,
                    ),
                  })
                }
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove risk ${index + 1}`}
                onClick={() => set({ riskAttributes: value.riskAttributes.filter((a) => a.key !== attribute.key) })}
              >
                <Trash2 aria-hidden />
              </Button>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-fit"
            onClick={() => set({ riskAttributes: [...value.riskAttributes, { key: newKey(), name: '', value: '' }] })}
          >
            <Plus aria-hidden />
            Add risk information
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
