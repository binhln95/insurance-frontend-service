import { ArrowLeft, Building2, Calculator, CircleAlert, Info, UserRound } from 'lucide-react'
import { useParams } from 'react-router'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { ButtonLink } from '@/components/button-link'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { AddressesSection } from '@/features/customers/components/AddressesSection'
import { AuditTrailSection } from '@/features/customers/components/AuditTrailSection'
import { ContactsSection } from '@/features/customers/components/ContactsSection'
import { CustomerStatusBadge } from '@/features/customers/components/CustomerStatusBadge'
import { IdentificationsSection } from '@/features/customers/components/IdentificationsSection'
import { LifecycleActions } from '@/features/customers/components/LifecycleActions'
import { ProfileSection } from '@/features/customers/components/ProfileSection'
import { customerErrorMessage } from '@/features/customers/errors'
import { useCustomer } from '@/features/customers/hooks'
import { CUSTOMER_TYPE_LABELS, formatDateTime } from '@/features/customers/labels'
import { activationGaps } from '@/features/customers/rules'

function BackLink() {
  return (
    <ButtonLink to="/customers" variant="ghost" size="sm" className="-ml-2 w-fit">
      <ArrowLeft aria-hidden />
      Customers
    </ButtonLink>
  )
}

export function CustomerDetailPage() {
  const { customerId = '' } = useParams()
  const { data: customer, error, isPending } = useCustomer(customerId)
  const canUpdate = usePermission(PERMISSIONS.customerUpdate)
  const canReadAudit = usePermission(PERMISSIONS.auditRead)
  const canQuote = usePermission(PERMISSIONS.quotationCreate)
  const canReadQuotes = usePermission(PERMISSIONS.quotationRead)

  if (isPending) {
    return (
      <div className="flex flex-col gap-6">
        <BackLink />
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-48 w-full" />
      </div>
    )
  }

  if (error || !customer) {
    return (
      <div className="flex flex-col gap-6">
        <BackLink />
        <Alert variant="destructive">
          <CircleAlert aria-hidden />
          <AlertTitle>{error ? 'Could not load this customer' : 'Customer not found'}</AlertTitle>
          <AlertDescription>
            {error
              ? customerErrorMessage(error)
              : 'It does not exist in your organization, or the link is wrong.'}
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  // An inactive customer is read-only until it is reactivated.
  const editable = canUpdate && customer.status !== 'INACTIVE'
  const gaps = activationGaps(customer)
  const TypeIcon = customer.type === 'CORPORATE' ? Building2 : UserRound

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <BackLink />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex size-12 items-center justify-center rounded-lg bg-primary/10 text-primary dark:bg-primary/30 dark:text-primary-foreground">
              <TypeIcon className="size-6" aria-hidden />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-tight">{customer.displayName}</h1>
                <CustomerStatusBadge status={customer.status} />
              </div>
              <p className="text-sm text-muted-foreground">
                <span className="font-mono">{customer.customerNumber}</span> ·{' '}
                {CUSTOMER_TYPE_LABELS[customer.type]}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {canReadQuotes && (
              <ButtonLink to={`/quotations?customerId=${customer.id}`} variant="outline">
                Quotations
              </ButtonLink>
            )}
            {canQuote && customer.status === 'ACTIVE' && (
              <ButtonLink to={`/quotations/new?customerId=${customer.id}`} variant="outline">
                <Calculator aria-hidden />
                New quotation
              </ButtonLink>
            )}
            <LifecycleActions customer={customer} />
          </div>
        </div>
      </div>

      {customer.status === 'REGISTERED' && gaps.length > 0 && (
        <Alert>
          <Info aria-hidden />
          <AlertTitle>Not active yet</AlertTitle>
          <AlertDescription>
            Add {gaps.join(' and ')} before activating this customer.
          </AlertDescription>
        </Alert>
      )}
      {customer.status === 'INACTIVE' && (
        <Alert>
          <Info aria-hidden />
          <AlertTitle>Deactivated {formatDateTime(customer.deactivatedAt)}</AlertTitle>
          <AlertDescription>
            {customer.deactivationReason ? `Reason: ${customer.deactivationReason}. ` : ''}
            It cannot be used for new business or edited until it is reactivated.
          </AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="documents">
            Documents
            <span className="text-muted-foreground">{customer.identifications.length}</span>
          </TabsTrigger>
          {canReadAudit && <TabsTrigger value="history">History</TabsTrigger>}
        </TabsList>
        <TabsContent value="overview" className="mt-4 flex flex-col gap-6">
          <ProfileSection customer={customer} editable={editable} />
          <div className="grid gap-6 lg:grid-cols-2">
            <ContactsSection customer={customer} editable={editable} />
            <AddressesSection customer={customer} editable={editable} />
          </div>
        </TabsContent>
        <TabsContent value="documents" className="mt-4">
          <IdentificationsSection customer={customer} editable={editable} />
        </TabsContent>
        {canReadAudit && (
          <TabsContent value="history" className="mt-4">
            <AuditTrailSection customerId={customer.id} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  )
}
