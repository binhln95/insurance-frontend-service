import { ArrowLeft, Building2, ExternalLink, TriangleAlert, UserRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { ButtonLink } from '@/components/button-link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { CustomerStatusBadge } from '@/features/customers/components/CustomerStatusBadge'
import {
  AddressFields,
  CountryInput,
  CountryList,
  EnumOptions,
  FormField,
} from '@/features/customers/components/form'
import { formReader } from '@/features/customers/components/form-reader'
import {
  customerErrorMessage,
  domainReason,
  duplicateMatches,
  fieldErrors,
} from '@/features/customers/errors'
import { useCustomerMutation } from '@/features/customers/hooks'
import {
  CUSTOMER_TYPE_LABELS,
  DUPLICATE_REASON_LABELS,
  GENDER_LABELS,
  IDENTIFICATION_TYPE_LABELS,
} from '@/features/customers/labels'
import type {
  ContactInput,
  Customer,
  CustomerType,
  DuplicateMatch,
  Gender,
  IdentificationType,
  RegisterCorporateInput,
  RegisterIndividualInput,
} from '@/features/customers/types'

type Registration =
  | { type: 'INDIVIDUAL'; input: RegisterIndividualInput }
  | { type: 'CORPORATE'; input: RegisterCorporateInput }

const today = () => new Date().toISOString().slice(0, 10)

/** Builds the registration input from the form; optional sections are left out when empty. */
function readRegistration(
  type: CustomerType,
  form: HTMLFormElement,
  activate: boolean,
): { registration: Registration; contactPaths: Record<'email' | 'phone', string> } {
  const f = formReader(form)

  const contacts: ContactInput[] = []
  const contactPaths = { email: 'email', phone: 'phone' }
  const email = f.text('email')
  if (email) {
    contactPaths.email = `contacts[${contacts.length}].value`
    contacts.push({ type: 'EMAIL', value: email })
  }
  const phone = f.text('phone')
  if (phone) {
    contactPaths.phone = `contacts[${contacts.length}].value`
    contacts.push({ type: 'PHONE', value: phone })
  }

  const extras = {
    contacts,
    addresses: f.hasAddress('address') ? [f.address('address')] : [],
    identifications: f.text('idNumber')
      ? [
          {
            type: (f.text('idType') ?? 'OTHER') as IdentificationType,
            number: f.required('idNumber'),
            issuingCountry: f.upper('idCountry') ?? '',
            expiryDate: f.text('idExpiry'),
          },
        ]
      : [],
    activate,
    acknowledgePotentialDuplicates: false,
  }

  const registration: Registration =
    type === 'INDIVIDUAL'
      ? {
          type,
          input: {
            firstName: f.required('firstName'),
            middleName: f.text('middleName'),
            lastName: f.required('lastName'),
            dateOfBirth: f.required('dateOfBirth'),
            gender: (f.text('gender') ?? 'UNSPECIFIED') as Gender,
            nationality: f.upper('nationality'),
            ...extras,
          },
        }
      : {
          type,
          input: {
            legalName: f.required('legalName'),
            tradingName: f.text('tradingName'),
            registrationNumber: f.required('registrationNumber'),
            registrationCountry: f.upper('registrationCountry') ?? '',
            taxIdentificationNumber: f.text('taxIdentificationNumber'),
            incorporationDate: f.text('incorporationDate'),
            ...extras,
          },
        }
  return { registration, contactPaths }
}

export function NewCustomerPage() {
  const navigate = useNavigate()
  const [type, setType] = useState<CustomerType>('INDIVIDUAL')
  const [activate, setActivate] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [contactPaths, setContactPaths] = useState({ email: 'email', phone: 'phone' })
  /** The registration that found likely duplicates, kept to resubmit it after review. */
  const [review, setReview] = useState<{ registration: Registration; matches: DuplicateMatch[] } | null>(
    null,
  )
  const registerIndividual = useCustomerMutation('registerIndividualCustomer')
  const registerCorporate = useCustomerMutation('registerCorporateCustomer')
  const pending = registerIndividual.isPending || registerCorporate.isPending

  async function register(registration: Registration) {
    setError(null)
    try {
      const customer: Customer =
        registration.type === 'INDIVIDUAL'
          ? await registerIndividual.mutateAsync(registration.input)
          : await registerCorporate.mutateAsync(registration.input)
      toast.success(`${customer.displayName} registered as ${customer.customerNumber}.`)
      navigate(`/customers/${customer.id}`, { replace: true })
    } catch (err) {
      const matches = duplicateMatches(err)
      if (matches) {
        setReview({ registration, matches })
      } else {
        setReview(null)
        setError(err)
      }
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const read = readRegistration(type, event.currentTarget, activate)
    setContactPaths(read.contactPaths)
    void register(read.registration)
  }

  function registerAnyway() {
    if (!review) return
    const { registration } = review
    void register({
      ...registration,
      input: { ...registration.input, acknowledgePotentialDuplicates: true },
    } as Registration)
  }

  function switchType(next: CustomerType) {
    setType(next)
    setError(null)
    setReview(null)
  }

  const errors = fieldErrors(error)
  // The phone format is a business rule (DOMAIN_ERROR), not input validation: show it on the field too.
  if (domainReason(error) === 'customer.phone_invalid') {
    errors[contactPaths.phone.toLowerCase()] = 'Use international format, e.g. +6561234567.'
  }
  const err = (path: string) => errors[path.toLowerCase()]
  const individual = type === 'INDIVIDUAL'

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <div>
        <ButtonLink to="/customers" variant="ghost" size="sm" className="-ml-2 mb-2">
          <ArrowLeft aria-hidden />
          Customers
        </ButtonLink>
        <h1 className="text-2xl font-semibold tracking-tight">New customer</h1>
        <p className="text-muted-foreground">
          Register an individual or a company. Contact, address and identification are optional now
          and can be added later.
        </p>
      </div>

      {review && (
        <DuplicateReview
          matches={review.matches}
          pending={pending}
          onRegisterAnyway={registerAnyway}
          onEdit={() => setReview(null)}
        />
      )}

      {error != null && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{customerErrorMessage(error)}</AlertDescription>
        </Alert>
      )}

      <Tabs value={type} onValueChange={(value) => switchType(value as CustomerType)}>
        <TabsList>
          <TabsTrigger value="INDIVIDUAL" disabled={pending}>
            <UserRound aria-hidden />
            {CUSTOMER_TYPE_LABELS.INDIVIDUAL}
          </TabsTrigger>
          <TabsTrigger value="CORPORATE" disabled={pending}>
            <Building2 aria-hidden />
            {CUSTOMER_TYPE_LABELS.CORPORATE}
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {/* key: switching type starts a fresh form. */}
      <form key={type} onSubmit={handleSubmit} className="flex flex-col gap-6" hidden={!!review}>
        <CountryList />

        <Card>
          <CardHeader>
            <CardTitle>{individual ? 'Personal details' : 'Company details'}</CardTitle>
            <CardDescription>
              {individual
                ? 'As shown on the identification document.'
                : 'As registered with the business registry.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            {individual ? (
              <>
                <FormField id="firstName" label="First name" error={err('firstName')}>
                  <Input id="firstName" name="firstName" required autoComplete="given-name" autoFocus aria-invalid={!!err('firstName') || undefined} />
                </FormField>
                <FormField id="lastName" label="Last name" error={err('lastName')}>
                  <Input id="lastName" name="lastName" required autoComplete="family-name" aria-invalid={!!err('lastName') || undefined} />
                </FormField>
                <FormField id="middleName" label="Middle name" optional error={err('middleName')}>
                  <Input id="middleName" name="middleName" autoComplete="additional-name" />
                </FormField>
                <FormField id="dateOfBirth" label="Date of birth" error={err('dateOfBirth')}>
                  <Input id="dateOfBirth" name="dateOfBirth" type="date" required max={today()} autoComplete="bday" aria-invalid={!!err('dateOfBirth') || undefined} />
                </FormField>
                <FormField id="gender" label="Gender" error={err('gender')}>
                  <NativeSelect id="gender" name="gender" defaultValue="UNSPECIFIED" className="w-full">
                    <EnumOptions labels={GENDER_LABELS} />
                  </NativeSelect>
                </FormField>
                <FormField id="nationality" label="Nationality" optional error={err('nationality')}>
                  <CountryInput id="nationality" name="nationality" invalid={!!err('nationality')} />
                </FormField>
              </>
            ) : (
              <>
                <FormField id="legalName" label="Legal name" error={err('legalName')}>
                  <Input id="legalName" name="legalName" required autoComplete="organization" autoFocus aria-invalid={!!err('legalName') || undefined} />
                </FormField>
                <FormField id="tradingName" label="Trading name" optional error={err('tradingName')}>
                  <Input id="tradingName" name="tradingName" />
                </FormField>
                <FormField id="registrationNumber" label="Registration number" error={err('registrationNumber')} hint="e.g. UEN 201912345A">
                  <Input id="registrationNumber" name="registrationNumber" required aria-invalid={!!err('registrationNumber') || undefined} />
                </FormField>
                <FormField id="registrationCountry" label="Registration country" error={err('registrationCountry')}>
                  <CountryInput id="registrationCountry" name="registrationCountry" required invalid={!!err('registrationCountry')} />
                </FormField>
                <FormField id="taxIdentificationNumber" label="Tax identification number" optional error={err('taxIdentificationNumber')}>
                  <Input id="taxIdentificationNumber" name="taxIdentificationNumber" />
                </FormField>
                <FormField id="incorporationDate" label="Incorporation date" optional error={err('incorporationDate')}>
                  <Input id="incorporationDate" name="incorporationDate" type="date" max={today()} />
                </FormField>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Contact</CardTitle>
            <CardDescription>The first email and phone become the primary ones.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <FormField id="email" label="Email" optional error={err(contactPaths.email)}>
              <Input id="email" name="email" type="email" autoComplete="email" aria-invalid={!!err(contactPaths.email) || undefined} />
            </FormField>
            <FormField id="phone" label="Phone" optional error={err(contactPaths.phone)} hint="International format, e.g. +6561234567">
              <Input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="+65…" aria-invalid={!!err(contactPaths.phone) || undefined} />
            </FormField>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Address</CardTitle>
            <CardDescription>
              {individual
                ? 'Optional. Leave it empty to add addresses later.'
                : 'Optional now; activation needs a Registered address.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AddressFields
              name="address"
              errorPrefix="addresses[0]."
              errors={errors}
              defaultType={individual ? 'RESIDENTIAL' : 'REGISTERED'}
              required={false}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Identification</CardTitle>
            <CardDescription>
              Optional. The number is masked for users without access to sensitive data.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <FormField id="idType" label="Document type" error={err('identifications[0].type')}>
              <NativeSelect id="idType" name="idType" defaultValue={individual ? 'NATIONAL_ID' : 'OTHER'} className="w-full">
                <EnumOptions labels={IDENTIFICATION_TYPE_LABELS} />
              </NativeSelect>
            </FormField>
            <FormField id="idNumber" label="Document number" optional error={err('identifications[0].number')}>
              <Input id="idNumber" name="idNumber" autoComplete="off" aria-invalid={!!err('identifications[0].number') || undefined} />
            </FormField>
            <FormField id="idCountry" label="Issuing country" error={err('identifications[0].issuingCountry')} hint="Needed when a number is given.">
              <CountryInput id="idCountry" name="idCountry" invalid={!!err('identifications[0].issuingCountry')} />
            </FormField>
            <FormField id="idExpiry" label="Expiry date" optional error={err('identifications[0].expiryDate')}>
              <Input id="idExpiry" name="idExpiry" type="date" />
            </FormField>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Field orientation="horizontal">
              <Checkbox id="activate" checked={activate} onCheckedChange={(checked) => setActivate(checked === true)} />
              <div className="grid gap-1">
                <FieldLabel htmlFor="activate">Activate immediately</FieldLabel>
                <FieldDescription>
                  An active customer can be used in applications and policies. It needs at least one
                  contact and one address{individual ? '' : ', including a Registered address'}.
                  Otherwise it stays Registered and can be activated later.
                </FieldDescription>
              </div>
            </Field>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-2">
          <ButtonLink to="/customers" variant="outline">
            Cancel
          </ButtonLink>
          <Button type="submit" disabled={pending}>
            {pending ? 'Registering…' : 'Register customer'}
          </Button>
        </div>
      </form>
    </div>
  )
}

function DuplicateReview({
  matches,
  pending,
  onRegisterAnyway,
  onEdit,
}: {
  matches: DuplicateMatch[]
  pending: boolean
  onRegisterAnyway: () => void
  onEdit: () => void
}) {
  return (
    <Card className="border-amber-500/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TriangleAlert className="size-5 text-amber-500" aria-hidden />
          Possible duplicates
        </CardTitle>
        <CardDescription>
          These customers look like the one you are registering. Open them to check. If this is a
          different person or company, register anyway: the matches are recorded in the audit trail.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <ul className="divide-y rounded-lg border">
          {matches.map((match) => (
            <li key={match.customerId} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <a
                href={`/customers/${match.customerId}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-mono text-sm font-medium hover:underline"
              >
                {match.customerNumber}
                <ExternalLink className="size-3.5" aria-label="opens in a new tab" />
              </a>
              <span className="text-sm text-muted-foreground">{CUSTOMER_TYPE_LABELS[match.type]}</span>
              <CustomerStatusBadge status={match.status} />
              <div className="flex flex-wrap gap-1.5 sm:ml-auto">
                {match.reasons.map((reason) => (
                  <Badge key={reason} variant="outline">
                    {DUPLICATE_REASON_LABELS[reason] ?? reason}
                  </Badge>
                ))}
              </div>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={onEdit} disabled={pending}>
            Edit details
          </Button>
          <Button onClick={onRegisterAnyway} disabled={pending}>
            {pending ? 'Registering…' : 'Register anyway'}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
