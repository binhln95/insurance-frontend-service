import { Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { useCustomerMutation } from '../hooks'
import { formatDate, IDENTIFICATION_TYPE_LABELS } from '../labels'
import type { Customer, Identification, IdentificationType } from '../types'
import { FormDialog, ReasonField } from './dialogs'
import { CountryInput, CountryList, EnumOptions, FormField } from './form'
import { formReader } from './form-reader'
import { ItemMenu } from '@/components/form/ItemMenu'

type DialogState =
  | { kind: 'add' }
  | { kind: 'edit'; identification: Identification }
  | { kind: 'remove'; identification: Identification }
  | null

function isExpired(date: string | null): boolean {
  return !!date && date < new Date().toISOString().slice(0, 10)
}

export function IdentificationsSection({
  customer,
  editable,
}: {
  customer: Customer
  editable: boolean
}) {
  const canSeeNumbers = usePermission(PERMISSIONS.customerReadSensitive)
  const [revealed, setRevealed] = useState(false)
  const [dialog, setDialog] = useState<DialogState>(null)
  const add = useCustomerMutation('addCustomerIdentification')
  const update = useCustomerMutation('updateCustomerIdentification')
  const remove = useCustomerMutation('removeCustomerIdentification')
  const close = (open: boolean) => !open && setDialog(null)
  const shownNumber = (identification: Identification) =>
    revealed && identification.number ? identification.number : identification.maskedNumber

  return (
    <Card>
      <CardHeader>
        <CardTitle>Identification documents</CardTitle>
        <CardDescription>
          {canSeeNumbers
            ? 'Numbers are hidden until you show them.'
            : 'Numbers are masked: seeing them needs access to sensitive data.'}
        </CardDescription>
        <CardAction className="flex gap-2">
          {canSeeNumbers && customer.identifications.length > 0 && (
            <Button variant="ghost" size="sm" onClick={() => setRevealed((value) => !value)}>
              {revealed ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
              {revealed ? 'Hide numbers' : 'Show numbers'}
            </Button>
          )}
          {editable && (
            <Button variant="outline" size="sm" onClick={() => setDialog({ kind: 'add' })}>
              <Plus aria-hidden />
              Add document
            </Button>
          )}
        </CardAction>
      </CardHeader>
      <CardContent>
        {customer.identifications.length === 0 ? (
          <p className="text-sm text-muted-foreground">No identification documents yet.</p>
        ) : (
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Document</TableHead>
                  <TableHead>Number</TableHead>
                  <TableHead>Issued by</TableHead>
                  <TableHead>Expires</TableHead>
                  <TableHead className="w-10 pr-4">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customer.identifications.map((identification) => (
                  <TableRow key={identification.id}>
                    <TableCell className="pl-4 font-medium">
                      {IDENTIFICATION_TYPE_LABELS[identification.type]}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{shownNumber(identification)}</TableCell>
                    <TableCell>{identification.issuingCountry}</TableCell>
                    <TableCell className={isExpired(identification.expiryDate) ? 'text-destructive' : undefined}>
                      {formatDate(identification.expiryDate)}
                      {isExpired(identification.expiryDate) && ' (expired)'}
                    </TableCell>
                    <TableCell className="pr-4">
                      {editable && (
                        <ItemMenu
                          label={IDENTIFICATION_TYPE_LABELS[identification.type]}
                          actions={[
                            {
                              label: 'Edit',
                              icon: Pencil,
                              onSelect: () => setDialog({ kind: 'edit', identification }),
                            },
                            {
                              label: 'Remove',
                              icon: Trash2,
                              destructive: true,
                              onSelect: () => setDialog({ kind: 'remove', identification }),
                            },
                          ]}
                        />
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      <FormDialog
        open={dialog?.kind === 'add'}
        onOpenChange={close}
        title="Add identification document"
        submitLabel="Add"
        onSubmit={async (form) => {
          const f = formReader(form)
          await add.mutateAsync({
            customerId: customer.id,
            identification: {
              type: (f.text('type') ?? 'OTHER') as IdentificationType,
              number: f.required('number'),
              issuingCountry: f.upper('issuingCountry') ?? '',
              expiryDate: f.text('expiryDate'),
            },
          })
          toast.success('Document added.')
        }}
      >
        {(errors) => (
          <div className="grid gap-4">
            <CountryList />
            <FormField id="id-type" label="Document type" error={errors['identification.type']}>
              <NativeSelect id="id-type" name="type" defaultValue="NATIONAL_ID" className="w-full">
                <EnumOptions labels={IDENTIFICATION_TYPE_LABELS} />
              </NativeSelect>
            </FormField>
            <IdentificationFields errors={errors} errorPrefix="identification." />
          </div>
        )}
      </FormDialog>

      <FormDialog
        open={dialog?.kind === 'edit'}
        onOpenChange={close}
        title="Edit identification document"
        description="Changes to identification details are recorded with their reason."
        submitLabel="Save"
        onSubmit={async (form) => {
          if (dialog?.kind !== 'edit') return
          const f = formReader(form)
          await update.mutateAsync({
            customerId: customer.id,
            identificationId: dialog.identification.id,
            number: f.required('number'),
            issuingCountry: f.upper('issuingCountry') ?? '',
            expiryDate: f.text('expiryDate'),
            reason: f.required('reason'),
          })
          toast.success('Document saved.')
        }}
      >
        {(errors) =>
          dialog?.kind === 'edit' && (
            <div className="grid gap-4">
              <CountryList />
              <IdentificationFields
                errors={errors}
                errorPrefix=""
                identification={dialog.identification}
              />
              <ReasonField error={errors.reason} />
            </div>
          )
        }
      </FormDialog>

      <FormDialog
        open={dialog?.kind === 'remove'}
        onOpenChange={close}
        title="Remove identification document?"
        description={
          dialog?.kind === 'remove'
            ? `The ${IDENTIFICATION_TYPE_LABELS[dialog.identification.type].toLowerCase()} ${dialog.identification.maskedNumber} will be removed.`
            : undefined
        }
        submitLabel="Remove"
        destructive
        onSubmit={async (form) => {
          if (dialog?.kind !== 'remove') return
          await remove.mutateAsync({
            customerId: customer.id,
            identificationId: dialog.identification.id,
            reason: formReader(form).required('reason'),
          })
          toast.success('Document removed.')
        }}
      >
        {(errors) => <ReasonField error={errors.reason} />}
      </FormDialog>
    </Card>
  )
}

function IdentificationFields({
  errors,
  errorPrefix,
  identification,
}: {
  errors: Record<string, string>
  errorPrefix: string
  identification?: Identification
}) {
  const error = (field: string) => errors[`${errorPrefix}${field}`.toLowerCase()]
  return (
    <>
      <FormField
        id="id-number"
        label="Document number"
        error={error('number')}
        hint={
          identification && !identification.number
            ? `Enter the full number again (currently ${identification.maskedNumber}).`
            : undefined
        }
      >
        <Input
          id="id-number"
          name="number"
          required
          autoComplete="off"
          autoFocus
          defaultValue={identification?.number}
        />
      </FormField>
      <FormField id="id-country" label="Issuing country" error={error('issuingCountry')}>
        <CountryInput
          id="id-country"
          name="issuingCountry"
          required
          defaultValue={identification?.issuingCountry}
        />
      </FormField>
      <FormField id="id-expiry" label="Expiry date" optional error={error('expiryDate')}>
        <Input
          id="id-expiry"
          name="expiryDate"
          type="date"
          defaultValue={identification?.expiryDate ?? undefined}
        />
      </FormField>
    </>
  )
}
