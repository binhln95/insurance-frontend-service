import { MapPin, Pencil, Plus, Star, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldLabel } from '@/components/ui/field'
import { useCustomerMutation } from '../hooks'
import { ADDRESS_TYPE_LABELS } from '../labels'
import type { Address, Customer } from '../types'
import { ConfirmDialog, FormDialog } from './dialogs'
import { AddressFields, CountryList } from './form'
import { formReader } from './form-reader'
import { ItemMenu } from '@/components/form/ItemMenu'

type DialogState =
  | { kind: 'add' }
  | { kind: 'edit'; address: Address }
  | { kind: 'remove'; address: Address }
  | null

function formatAddress(address: Address): string[] {
  return [
    address.line1,
    address.line2,
    [address.city, address.region, address.postalCode].filter(Boolean).join(', '),
    address.countryCode,
  ].filter((line): line is string => !!line)
}

export function AddressesSection({ customer, editable }: { customer: Customer; editable: boolean }) {
  const [dialog, setDialog] = useState<DialogState>(null)
  const [makePrimary, setMakePrimary] = useState(false)
  const add = useCustomerMutation('addCustomerAddress')
  const update = useCustomerMutation('updateCustomerAddress')
  const remove = useCustomerMutation('removeCustomerAddress')
  const setPrimary = useCustomerMutation('setPrimaryCustomerAddress')
  const close = (open: boolean) => !open && setDialog(null)

  async function makeAddressPrimary(address: Address) {
    try {
      await setPrimary.mutateAsync({ customerId: customer.id, addressId: address.id })
      toast.success('Primary address changed.')
    } catch {
      toast.error('Could not change the primary address. Try again.')
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Addresses</CardTitle>
        <CardDescription>
          The primary address comes first.
          {customer.type === 'CORPORATE' && ' An active company needs a Registered address.'}
        </CardDescription>
        {editable && (
          <CardAction>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setMakePrimary(false)
                setDialog({ kind: 'add' })
              }}
            >
              <Plus aria-hidden />
              Add address
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        {customer.addresses.length === 0 ? (
          <p className="text-sm text-muted-foreground">No addresses yet.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {customer.addresses.map((address) => (
              <li key={address.id} className="flex gap-3 rounded-lg border p-4">
                <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-medium">{ADDRESS_TYPE_LABELS[address.type]}</span>
                    {address.isPrimary && <Badge variant="secondary">Primary</Badge>}
                  </div>
                  <address className="text-sm text-muted-foreground not-italic">
                    {formatAddress(address).map((line) => (
                      <div key={line}>{line}</div>
                    ))}
                  </address>
                </div>
                {editable && (
                  <ItemMenu
                    label={`${ADDRESS_TYPE_LABELS[address.type]} address`}
                    actions={[
                      { label: 'Edit', icon: Pencil, onSelect: () => setDialog({ kind: 'edit', address }) },
                      {
                        label: 'Make primary',
                        icon: Star,
                        hidden: address.isPrimary,
                        onSelect: () => void makeAddressPrimary(address),
                      },
                      {
                        label: 'Remove',
                        icon: Trash2,
                        destructive: true,
                        onSelect: () => setDialog({ kind: 'remove', address }),
                      },
                    ]}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      <FormDialog
        open={dialog?.kind === 'add' || dialog?.kind === 'edit'}
        onOpenChange={close}
        title={dialog?.kind === 'edit' ? 'Edit address' : 'Add address'}
        submitLabel={dialog?.kind === 'edit' ? 'Save' : 'Add'}
        wide
        onSubmit={async (form) => {
          const address = formReader(form).address('address')
          if (dialog?.kind === 'edit') {
            await update.mutateAsync({ customerId: customer.id, addressId: dialog.address.id, address })
            toast.success('Address saved.')
          } else {
            await add.mutateAsync({ customerId: customer.id, address, makePrimary })
            toast.success('Address added.')
          }
        }}
      >
        {(errors) => (
          <div className="grid gap-4">
            <CountryList />
            <AddressFields
              name="address"
              errorPrefix="address."
              errors={errors}
              defaultValue={dialog?.kind === 'edit' ? dialog.address : null}
              defaultType={customer.type === 'CORPORATE' ? 'REGISTERED' : 'RESIDENTIAL'}
            />
            {dialog?.kind === 'add' && customer.addresses.length > 0 && (
              <Field orientation="horizontal">
                <Checkbox
                  id="address-primary"
                  checked={makePrimary}
                  onCheckedChange={(checked) => setMakePrimary(checked === true)}
                />
                <FieldLabel htmlFor="address-primary">Make it the primary address</FieldLabel>
              </Field>
            )}
          </div>
        )}
      </FormDialog>

      <ConfirmDialog
        open={dialog?.kind === 'remove'}
        onOpenChange={close}
        title="Remove address?"
        description="An active customer must keep at least one address (a company, its Registered address)."
        confirmLabel="Remove"
        onConfirm={async () => {
          if (dialog?.kind !== 'remove') return
          await remove.mutateAsync({ customerId: customer.id, addressId: dialog.address.id })
          toast.success('Address removed.')
        }}
      />
    </Card>
  )
}
