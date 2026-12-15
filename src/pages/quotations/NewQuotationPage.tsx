import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { ButtonLink } from '@/components/button-link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { CustomerPicker, type PickedCustomer } from '@/features/customers/components/CustomerPicker'
import { useCustomer } from '@/features/customers/hooks'
import { TermsForm } from '@/features/quotations/components/TermsForm'
import { useQuotationMutation } from '@/features/quotations/hooks'
import { emptyTerms } from '@/features/quotations/terms-draft'

export function NewQuotationPage() {
  const [params] = useSearchParams()
  const presetCustomerId = params.get('customerId') ?? ''
  const { data: presetCustomer, isLoading } = useCustomer(presetCustomerId)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <ButtonLink to="/quotations" variant="ghost" size="sm" className="-ml-2 w-fit">
          <ArrowLeft aria-hidden />
          Quotations
        </ButtonLink>
        <h1 className="text-2xl font-semibold tracking-tight">New quotation</h1>
        <p className="text-muted-foreground">
          Choose the customer and the cover, check the price, then save the quote.
        </p>
      </div>
      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <NewQuotationForm
          initialCustomer={presetCustomer?.status === 'ACTIVE' ? presetCustomer : null}
        />
      )}
    </div>
  )
}

function NewQuotationForm({ initialCustomer }: { initialCustomer: PickedCustomer | null }) {
  const navigate = useNavigate()
  const [customer, setCustomer] = useState<PickedCustomer | null>(initialCustomer)
  // One id per form: if the response is lost and the user saves again, the service returns the
  // quotation it already created instead of a second one.
  const [clientRequestId] = useState(() => crypto.randomUUID())
  const create = useQuotationMutation('createQuotation')
  const [initial] = useState(() => emptyTerms())

  return (
    <TermsForm
      initial={initial}
      blockers={customer ? [] : ['a customer']}
      submitLabel="Create quotation"
      before={
        <Card>
          <CardHeader>
            <CardTitle>Customer</CardTitle>
            <CardDescription>Only active customers can be quoted.</CardDescription>
          </CardHeader>
          <CardContent>
            <CustomerPicker id="quotation-customer" value={customer} onChange={setCustomer} />
          </CardContent>
        </Card>
      }
      onSubmit={async (terms) => {
        const quotation = await create.mutateAsync({ customerId: customer!.id, terms, clientRequestId })
        toast.success(`Quotation ${quotation.quoteNumber} created`)
        navigate(`/quotations/${quotation.id}`)
      }}
    />
  )
}
