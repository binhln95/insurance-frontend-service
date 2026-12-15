import { Pencil, UserRound, Wand2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { CountryList } from '@/components/form/country'
import { EnumOptions, FormField } from '@/components/form/fields'
import { formReader } from '@/components/form/form-reader'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { Separator } from '@/components/ui/separator'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { useCustomer } from '@/features/customers/hooks'
import { formatDate } from '@/lib/format'
import { useApplicationMutation } from '../hooks'
import { APPLICANT_TYPE_LABELS, isEditable } from '../labels'
import { applicantFromCustomer } from '../rules'
import type { ApplicantInput, ApplicantType, Application } from '../types'
import { FormDialog } from './dialogs'
import { readAddress, readIdentification } from '../form'
import { AddressFields, IdentificationFields } from './party-fields'

function Item({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-0.5">{value || <span className="text-muted-foreground">—</span>}</dd>
    </div>
  )
}

/** The person or organization applying: the policyholder to be. */
export function ApplicantSection({ application }: { application: Application }) {
  const canEdit = usePermission(PERMISSIONS.applicationUpdate) && isEditable(application.status)
  const [open, setOpen] = useState(false)
  const applicant = application.applicant
  const isOrg = applicant?.type === 'ORGANIZATION'

  return (
    <Card>
      <CardHeader>
        <CardTitle>Applicant</CardTitle>
        <CardDescription>Who applies for the cover and will hold the policy.</CardDescription>
        {canEdit && (
          <CardAction>
            <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
              <Pencil aria-hidden />
              {applicant ? 'Edit' : 'Add applicant'}
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        {applicant ? (
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Item label="Name" value={`${applicant.name} (${APPLICANT_TYPE_LABELS[applicant.type]})`} />
            <Item
              label={isOrg ? 'Incorporated' : 'Date of birth'}
              value={applicant.dateOfBirthOrIncorporation && formatDate(applicant.dateOfBirthOrIncorporation)}
            />
            <Item label="Email" value={applicant.email} />
            <Item label="Phone" value={applicant.phone} />
            <Item
              label="Identification"
              value={
                applicant.identification &&
                `${applicant.identification.type} ${applicant.identification.number}${applicant.identification.issuingCountry ? ` (${applicant.identification.issuingCountry})` : ''}`
              }
            />
            <Item
              label="Address"
              value={
                applicant.address &&
                [
                  applicant.address.line1,
                  applicant.address.line2,
                  applicant.address.city,
                  applicant.address.state,
                  applicant.address.postalCode,
                  applicant.address.countryCode,
                ]
                  .filter(Boolean)
                  .join(', ')
              }
            />
          </dl>
        ) : (
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <UserRound className="size-5" aria-hidden />
            No applicant yet.{canEdit && ' Add one, or fill it in from the customer record.'}
          </div>
        )}
      </CardContent>
      {canEdit && <ApplicantDialog application={application} open={open} onOpenChange={setOpen} />}
    </Card>
  )
}

function ApplicantDialog({
  application,
  open,
  onOpenChange,
}: {
  application: Application
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const update = useApplicationMutation('updateApplication')
  const canReadCustomer = usePermission(PERMISSIONS.customerRead)
  const { data: customer } = useCustomer(application.customerId, open && canReadCustomer)
  // Changing `prefill` remounts the fields with the customer's details as their defaults.
  const [prefill, setPrefill] = useState<{ value: ApplicantInput | null; version: number }>({
    value: application.applicant,
    version: 0,
  })
  const [type, setType] = useState<ApplicantType>(application.applicant?.type ?? 'INDIVIDUAL')
  const value = prefill.value

  function fillFromCustomer() {
    if (!customer) return
    const next = applicantFromCustomer(customer)
    setType(next.type)
    setPrefill((p) => ({ value: next, version: p.version + 1 }))
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={application.applicant ? 'Edit applicant' : 'Add applicant'}
      description="All of it is needed to submit: birth or incorporation date, an email or phone, an address and an identification."
      submitLabel="Save applicant"
      wide
      onSubmit={async (form) => {
        const read = formReader(form)
        await update.mutateAsync({
          applicationId: application.id,
          applicant: {
            type,
            name: read.required('applicant.name'),
            dateOfBirthOrIncorporation: read.text('applicant.date'),
            email: read.text('applicant.email'),
            phone: read.text('applicant.phone'),
            identification: readIdentification(read, 'applicant.identification'),
            address: readAddress(read, 'applicant.address'),
            attributes: application.applicant?.attributes ?? [],
          },
        })
        toast.success('Applicant saved.')
      }}
    >
      {(errors) => (
        <div key={prefill.version} className="flex max-h-[60vh] flex-col gap-4 overflow-y-auto px-1">
          <CountryList />
          {canReadCustomer && (
            <Button type="button" variant="secondary" size="sm" className="w-fit" disabled={!customer} onClick={fillFromCustomer}>
              <Wand2 aria-hidden />
              Fill in from customer {customer ? customer.customerNumber : ''}
            </Button>
          )}
          <div className="grid gap-4 sm:grid-cols-[10rem_1fr_12rem]">
            <FormField id="applicant.type" label="Type">
              <NativeSelect
                id="applicant.type"
                value={type}
                onChange={(event) => setType(event.target.value as ApplicantType)}
                className="w-full"
              >
                <EnumOptions labels={APPLICANT_TYPE_LABELS} />
              </NativeSelect>
            </FormField>
            <FormField id="applicant.name" label={type === 'ORGANIZATION' ? 'Legal name' : 'Full name'} error={errors['applicant.name']}>
              <Input id="applicant.name" name="applicant.name" required maxLength={200} defaultValue={value?.name} />
            </FormField>
            <FormField
              id="applicant.date"
              label={type === 'ORGANIZATION' ? 'Incorporated' : 'Date of birth'}
              error={errors['applicant.dateofbirthorincorporation']}
            >
              <Input
                id="applicant.date"
                name="applicant.date"
                type="date"
                defaultValue={value?.dateOfBirthOrIncorporation ?? ''}
              />
            </FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="applicant.email" label="Email" optional error={errors['applicant.email']}>
              <Input id="applicant.email" name="applicant.email" type="email" defaultValue={value?.email ?? ''} />
            </FormField>
            <FormField id="applicant.phone" label="Phone" optional error={errors['applicant.phone']} hint="With country code, e.g. +6591234567.">
              <Input id="applicant.phone" name="applicant.phone" type="tel" defaultValue={value?.phone ?? ''} />
            </FormField>
          </div>
          <Separator />
          <IdentificationFields
            prefix="applicant.identification"
            value={value?.identification ?? null}
            errors={errors}
            errorPrefix="applicant"
          />
          <Separator />
          <AddressFields prefix="applicant.address" value={value?.address ?? null} errors={errors} />
        </div>
      )}
    </FormDialog>
  )
}
