import { Pencil } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { useCustomerMutation } from '../hooks'
import { formatDate, formatDateTime, GENDER_LABELS } from '../labels'
import type { CorporateProfile, Customer, Gender, IndividualProfile } from '../types'
import { FormDialog, ReasonField } from './dialogs'
import { CountryInput, CountryList, EnumOptions, FormField } from './form'
import { formReader } from './form-reader'

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium">{children || '—'}</dd>
    </div>
  )
}

export function ProfileSection({ customer, editable }: { customer: Customer; editable: boolean }) {
  const [editing, setEditing] = useState(false)

  return (
    <Card>
      <CardHeader>
        <CardTitle>{customer.type === 'INDIVIDUAL' ? 'Personal details' : 'Company details'}</CardTitle>
        {editable && (
          <CardAction>
            <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
              <Pencil aria-hidden />
              Edit
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {customer.individual && <IndividualDetails profile={customer.individual} />}
          {customer.corporate && <CorporateDetails profile={customer.corporate} />}
          <Detail label="Customer number">
            <span className="font-mono">{customer.customerNumber}</span>
          </Detail>
          <Detail label="Activated">{customer.activatedAt && formatDateTime(customer.activatedAt)}</Detail>
          {customer.deactivatedAt && (
            <Detail label="Deactivated">{formatDateTime(customer.deactivatedAt)}</Detail>
          )}
        </dl>
      </CardContent>
      {customer.individual && (
        <EditIndividualDialog
          customerId={customer.id}
          profile={customer.individual}
          open={editing}
          onOpenChange={setEditing}
        />
      )}
      {customer.corporate && (
        <EditCorporateDialog
          customerId={customer.id}
          profile={customer.corporate}
          open={editing}
          onOpenChange={setEditing}
        />
      )}
    </Card>
  )
}

function IndividualDetails({ profile }: { profile: IndividualProfile }) {
  return (
    <>
      <Detail label="Full name">{profile.fullName}</Detail>
      <Detail label="Date of birth">{formatDate(profile.dateOfBirth)}</Detail>
      <Detail label="Gender">{GENDER_LABELS[profile.gender]}</Detail>
      <Detail label="Nationality">{profile.nationality}</Detail>
    </>
  )
}

function CorporateDetails({ profile }: { profile: CorporateProfile }) {
  return (
    <>
      <Detail label="Legal name">{profile.legalName}</Detail>
      <Detail label="Trading name">{profile.tradingName}</Detail>
      <Detail label="Registration number">
        {profile.registrationNumber} ({profile.registrationCountry})
      </Detail>
      <Detail label="Tax identification number">{profile.taxIdentificationNumber}</Detail>
      <Detail label="Incorporation date">
        {profile.incorporationDate && formatDate(profile.incorporationDate)}
      </Detail>
    </>
  )
}

const REASON_HINT = 'Required when changing a name, date of birth, registration or tax number.'

function EditIndividualDialog({
  customerId,
  profile,
  open,
  onOpenChange,
}: {
  customerId: string
  profile: IndividualProfile
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const update = useCustomerMutation('updateIndividualProfile')
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Edit personal details"
      submitLabel="Save"
      wide
      onSubmit={async (form) => {
        const f = formReader(form)
        await update.mutateAsync({
          customerId,
          firstName: f.required('firstName'),
          middleName: f.text('middleName'),
          lastName: f.required('lastName'),
          dateOfBirth: f.required('dateOfBirth'),
          gender: (f.text('gender') ?? 'UNSPECIFIED') as Gender,
          nationality: f.upper('nationality'),
          reason: f.text('reason'),
        })
        toast.success('Personal details saved.')
      }}
    >
      {(errors) => (
        <div className="grid gap-4 sm:grid-cols-2">
          <CountryList />
          <FormField id="firstName" label="First name" error={errors.firstname}>
            <Input id="firstName" name="firstName" defaultValue={profile.firstName} required />
          </FormField>
          <FormField id="lastName" label="Last name" error={errors.lastname}>
            <Input id="lastName" name="lastName" defaultValue={profile.lastName} required />
          </FormField>
          <FormField id="middleName" label="Middle name" optional error={errors.middlename}>
            <Input id="middleName" name="middleName" defaultValue={profile.middleName ?? undefined} />
          </FormField>
          <FormField id="dateOfBirth" label="Date of birth" error={errors.dateofbirth}>
            <Input id="dateOfBirth" name="dateOfBirth" type="date" defaultValue={profile.dateOfBirth} required />
          </FormField>
          <FormField id="gender" label="Gender" error={errors.gender}>
            <NativeSelect id="gender" name="gender" defaultValue={profile.gender} className="w-full">
              <EnumOptions labels={GENDER_LABELS} />
            </NativeSelect>
          </FormField>
          <FormField id="nationality" label="Nationality" optional error={errors.nationality}>
            <CountryInput id="nationality" name="nationality" defaultValue={profile.nationality} />
          </FormField>
          <div className="sm:col-span-2">
            <ReasonField required={false} hint={REASON_HINT} error={errors.reason} />
          </div>
        </div>
      )}
    </FormDialog>
  )
}

function EditCorporateDialog({
  customerId,
  profile,
  open,
  onOpenChange,
}: {
  customerId: string
  profile: CorporateProfile
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const update = useCustomerMutation('updateCorporateProfile')
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Edit company details"
      submitLabel="Save"
      wide
      onSubmit={async (form) => {
        const f = formReader(form)
        await update.mutateAsync({
          customerId,
          legalName: f.required('legalName'),
          tradingName: f.text('tradingName'),
          registrationNumber: f.required('registrationNumber'),
          registrationCountry: f.upper('registrationCountry') ?? '',
          taxIdentificationNumber: f.text('taxIdentificationNumber'),
          incorporationDate: f.text('incorporationDate'),
          reason: f.text('reason'),
        })
        toast.success('Company details saved.')
      }}
    >
      {(errors) => (
        <div className="grid gap-4 sm:grid-cols-2">
          <CountryList />
          <FormField id="legalName" label="Legal name" error={errors.legalname}>
            <Input id="legalName" name="legalName" defaultValue={profile.legalName} required />
          </FormField>
          <FormField id="tradingName" label="Trading name" optional error={errors.tradingname}>
            <Input id="tradingName" name="tradingName" defaultValue={profile.tradingName ?? undefined} />
          </FormField>
          <FormField id="registrationNumber" label="Registration number" error={errors.registrationnumber}>
            <Input id="registrationNumber" name="registrationNumber" defaultValue={profile.registrationNumber} required />
          </FormField>
          <FormField id="registrationCountry" label="Registration country" error={errors.registrationcountry}>
            <CountryInput id="registrationCountry" name="registrationCountry" defaultValue={profile.registrationCountry} required />
          </FormField>
          <FormField id="taxIdentificationNumber" label="Tax identification number" optional error={errors.taxidentificationnumber}>
            <Input id="taxIdentificationNumber" name="taxIdentificationNumber" defaultValue={profile.taxIdentificationNumber ?? undefined} />
          </FormField>
          <FormField id="incorporationDate" label="Incorporation date" optional error={errors.incorporationdate}>
            <Input id="incorporationDate" name="incorporationDate" type="date" defaultValue={profile.incorporationDate ?? undefined} />
          </FormField>
          <div className="sm:col-span-2">
            <ReasonField required={false} hint={REASON_HINT} error={errors.reason} />
          </div>
        </div>
      )}
    </FormDialog>
  )
}
