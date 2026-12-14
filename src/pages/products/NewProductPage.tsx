import { ArrowLeft } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { ButtonLink } from '@/components/button-link'
import { EnumOptions, FormField } from '@/components/form/fields'
import { formReader } from '@/components/form/form-reader'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import { ChannelPicker } from '@/features/products/components/ChannelPicker'
import { productErrorMessage } from '@/features/products/errors'
import { useCreateProduct } from '@/features/products/hooks'
import { LINE_OF_BUSINESS_LABELS } from '@/features/products/labels'
import type { DistributionChannel, LineOfBusiness } from '@/features/products/types'
import { fieldErrors } from '@/lib/api-errors'

export function NewProductPage() {
  const navigate = useNavigate()
  const create = useCreateProduct()
  const [error, setError] = useState<unknown>(null)
  const errors = fieldErrors(error)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const f = formReader(event.currentTarget)
    setError(null)
    try {
      const result = await create.mutateAsync({
        code: f.upper('code') ?? '',
        name: f.required('name'),
        description: f.text('description'),
        lineOfBusiness: (f.text('lineOfBusiness') ?? 'HEALTH') as LineOfBusiness,
        targetMarket: f.text('targetMarket'),
        issuingInsurer: f.text('issuingInsurer'),
        currency: f.upper('currency') ?? '',
        effectiveFrom: f.text('effectiveFrom'),
        effectiveTo: f.text('effectiveTo'),
        distributionChannels: f.all('channels') as DistributionChannel[],
        changeNotes: f.text('changeNotes'),
      })
      toast.success('Product created. Add its plans to complete version 1.')
      navigate(`/products/${result.product.id}/versions/${result.version.id}`)
    } catch (err) {
      setError(err)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-2">
        <ButtonLink to="/products" variant="ghost" size="sm" className="-ml-2 w-fit">
          <ArrowLeft aria-hidden />
          Products
        </ButtonLink>
        <h1 className="text-2xl font-semibold tracking-tight">New product</h1>
        <p className="text-muted-foreground">
          Creates the product and its first version as a draft. Plans, coverages, eligibility and
          pricing are added to the draft next, before it is submitted for approval.
        </p>
      </div>

      {error != null && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{productErrorMessage(error)}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Product</CardTitle>
            <CardDescription>The offering itself. Its code and line of business never change.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <FormField id="code" label="Code" error={errors.code} hint="Letters, digits and dashes, e.g. HEALTH-PLUS.">
              <Input
                id="code"
                name="code"
                required
                maxLength={30}
                autoFocus
                className="font-mono uppercase"
                aria-invalid={!!errors.code || undefined}
                onInput={(event) => {
                  event.currentTarget.value = event.currentTarget.value.toUpperCase()
                }}
              />
            </FormField>
            <FormField id="lineOfBusiness" label="Line of business" error={errors.lineofbusiness}>
              <NativeSelect id="lineOfBusiness" name="lineOfBusiness" defaultValue="HEALTH" className="w-full">
                <EnumOptions labels={LINE_OF_BUSINESS_LABELS} />
              </NativeSelect>
            </FormField>
            <div className="sm:col-span-2">
              <FormField id="name" label="Name" error={errors.name}>
                <Input id="name" name="name" required maxLength={200} aria-invalid={!!errors.name || undefined} />
              </FormField>
            </div>
            <div className="sm:col-span-2">
              <FormField id="description" label="Description" optional error={errors.description}>
                <Textarea id="description" name="description" rows={3} maxLength={4000} />
              </FormField>
            </div>
            <FormField id="targetMarket" label="Target market" optional error={errors.targetmarket}>
              <Input id="targetMarket" name="targetMarket" maxLength={500} placeholder="e.g. Families in Singapore" />
            </FormField>
            <FormField id="issuingInsurer" label="Issuing insurer" optional error={errors.issuinginsurer}>
              <Input id="issuingInsurer" name="issuingInsurer" maxLength={200} />
            </FormField>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Version 1</CardTitle>
            <CardDescription>
              Terms of the first version. Everything except the currency can be completed later,
              while the version is a draft.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <FormField id="currency" label="Currency" error={errors.currency} hint="ISO 4217, e.g. USD.">
              <Input
                id="currency"
                name="currency"
                required
                defaultValue="USD"
                maxLength={3}
                pattern="[A-Za-z]{3}"
                className="uppercase"
                aria-invalid={!!errors.currency || undefined}
              />
            </FormField>
            <FormField id="effectiveFrom" label="On sale from" optional error={errors.effectivefrom}>
              <Input id="effectiveFrom" name="effectiveFrom" type="date" />
            </FormField>
            <FormField id="effectiveTo" label="Sales end" optional error={errors.effectiveto} hint="Exclusive. Empty = open-ended.">
              <Input id="effectiveTo" name="effectiveTo" type="date" />
            </FormField>
            <div className="sm:col-span-3">
              <ChannelPicker error={errors.distributionchannels} />
            </div>
            <div className="sm:col-span-3">
              <FormField id="changeNotes" label="Notes" optional error={errors.changenotes}>
                <Textarea id="changeNotes" name="changeNotes" rows={2} maxLength={2000} placeholder="What this version offers." />
              </FormField>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-2">
          <ButtonLink to="/products" variant="outline">
            Cancel
          </ButtonLink>
          <Button type="submit" disabled={create.isPending}>
            {create.isPending ? 'Creating…' : 'Create product'}
          </Button>
        </div>
      </form>
    </div>
  )
}
