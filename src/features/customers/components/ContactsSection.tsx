import { Mail, Pencil, Phone, Plus, Star, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { useCustomerMutation } from '../hooks'
import { CONTACT_TYPE_LABELS } from '../labels'
import type { Contact, ContactType, Customer } from '../types'
import { ConfirmDialog, FormDialog } from './dialogs'
import { EnumOptions, FormField } from './form'
import { formReader } from './form-reader'
import { ItemMenu } from '@/components/form/ItemMenu'

type DialogState =
  | { kind: 'add' }
  | { kind: 'edit'; contact: Contact }
  | { kind: 'remove'; contact: Contact }
  | null

export function ContactsSection({ customer, editable }: { customer: Customer; editable: boolean }) {
  const [dialog, setDialog] = useState<DialogState>(null)
  const [makePrimary, setMakePrimary] = useState(false)
  const add = useCustomerMutation('addCustomerContact')
  const update = useCustomerMutation('updateCustomerContact')
  const remove = useCustomerMutation('removeCustomerContact')
  const setPrimary = useCustomerMutation('setPrimaryCustomerContact')
  const close = (open: boolean) => !open && setDialog(null)

  async function makeContactPrimary(contact: Contact) {
    try {
      await setPrimary.mutateAsync({ customerId: customer.id, contactId: contact.id })
      toast.success(`${contact.value} is now the primary ${contact.type === 'EMAIL' ? 'email' : 'phone'}.`)
    } catch {
      toast.error('Could not change the primary contact. Try again.')
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Contacts</CardTitle>
        <CardDescription>Up to 10 emails and phones; one primary of each type.</CardDescription>
        {editable && (
          <CardAction>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setMakePrimary(false)
                setDialog({ kind: 'add' })
              }}
              disabled={customer.contacts.length >= 10}
            >
              <Plus aria-hidden />
              Add contact
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        {customer.contacts.length === 0 ? (
          <p className="text-sm text-muted-foreground">No contacts yet.</p>
        ) : (
          <ul className="divide-y rounded-lg border">
            {customer.contacts.map((contact) => {
              const Icon = contact.type === 'EMAIL' ? Mail : Phone
              return (
                <li key={contact.id} className="flex items-center gap-3 px-4 py-2.5">
                  <Icon className="size-4 shrink-0 text-muted-foreground" aria-label={CONTACT_TYPE_LABELS[contact.type]} />
                  <span className="min-w-0 truncate text-sm">{contact.value}</span>
                  {contact.isPrimary && <Badge variant="secondary">Primary</Badge>}
                  <div className="ml-auto">
                    {editable && (
                      <ItemMenu
                        label={contact.value}
                        actions={[
                          { label: 'Edit', icon: Pencil, onSelect: () => setDialog({ kind: 'edit', contact }) },
                          {
                            label: 'Make primary',
                            icon: Star,
                            hidden: contact.isPrimary,
                            onSelect: () => void makeContactPrimary(contact),
                          },
                          {
                            label: 'Remove',
                            icon: Trash2,
                            destructive: true,
                            onSelect: () => setDialog({ kind: 'remove', contact }),
                          },
                        ]}
                      />
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>

      <FormDialog
        open={dialog?.kind === 'add'}
        onOpenChange={close}
        title="Add contact"
        submitLabel="Add"
        onSubmit={async (form) => {
          const f = formReader(form)
          await add.mutateAsync({
            customerId: customer.id,
            contact: { type: (f.text('type') ?? 'EMAIL') as ContactType, value: f.required('value') },
            makePrimary,
          })
          toast.success('Contact added.')
        }}
      >
        {(errors) => (
          <div className="grid gap-4">
            <FormField id="contact-type" label="Type" error={errors['contact.type']}>
              <NativeSelect id="contact-type" name="type" defaultValue="EMAIL" className="w-full">
                <EnumOptions labels={CONTACT_TYPE_LABELS} />
              </NativeSelect>
            </FormField>
            <FormField
              id="contact-value"
              label="Email or phone"
              error={errors['contact.value']}
              hint="Phones in international format, e.g. +6561234567."
            >
              <Input id="contact-value" name="value" required autoComplete="off" autoFocus />
            </FormField>
            <Field orientation="horizontal">
              <Checkbox
                id="contact-primary"
                checked={makePrimary}
                onCheckedChange={(checked) => setMakePrimary(checked === true)}
              />
              <FieldLabel htmlFor="contact-primary">Make it the primary contact of its type</FieldLabel>
            </Field>
          </div>
        )}
      </FormDialog>

      <FormDialog
        open={dialog?.kind === 'edit'}
        onOpenChange={close}
        title={dialog?.kind === 'edit' ? `Edit ${CONTACT_TYPE_LABELS[dialog.contact.type].toLowerCase()}` : 'Edit contact'}
        submitLabel="Save"
        onSubmit={async (form) => {
          if (dialog?.kind !== 'edit') return
          await update.mutateAsync({
            customerId: customer.id,
            contactId: dialog.contact.id,
            value: formReader(form).required('value'),
          })
          toast.success('Contact saved.')
        }}
      >
        {(errors) =>
          dialog?.kind === 'edit' && (
            <FormField id="contact-edit-value" label={CONTACT_TYPE_LABELS[dialog.contact.type]} error={errors.value}>
              <Input
                id="contact-edit-value"
                name="value"
                type={dialog.contact.type === 'EMAIL' ? 'email' : 'tel'}
                defaultValue={dialog.contact.value}
                required
                autoFocus
              />
            </FormField>
          )
        }
      </FormDialog>

      <ConfirmDialog
        open={dialog?.kind === 'remove'}
        onOpenChange={close}
        title="Remove contact?"
        description={
          dialog?.kind === 'remove'
            ? `${dialog.contact.value} will be removed from this customer. An active customer must keep at least one contact.`
            : ''
        }
        confirmLabel="Remove"
        onConfirm={async () => {
          if (dialog?.kind !== 'remove') return
          await remove.mutateAsync({ customerId: customer.id, contactId: dialog.contact.id })
          toast.success('Contact removed.')
        }}
      />
    </Card>
  )
}
