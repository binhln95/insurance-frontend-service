import { CircleAlert, Eye, ShieldAlert } from 'lucide-react'
import { useState } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { policyErrorMessage } from '../errors'
import { usePolicyParties } from '../hooks'
import { BeneficiariesTable, InsuredPartiesTable, PolicyholderView } from './PartyTables'

/**
 * The policyholder, insured parties and beneficiaries as snapshotted in the contract. Personal data: loaded
 * only when the user asks, because the service audits every read.
 */
export function PartiesSection({ policyId }: { policyId: string }) {
  const [shown, setShown] = useState(false)
  const { data, error, isPending } = usePolicyParties(policyId, shown)

  if (!shown) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <ShieldAlert className="size-8 text-muted-foreground" aria-hidden />
          <div>
            <p className="font-medium">Personal data</p>
            <p className="max-w-md text-sm text-muted-foreground">
              Names, dates of birth and identification of the people on this policy. Viewing them is recorded in the audit log.
            </p>
          </div>
          <Button onClick={() => setShown(true)}>
            <Eye aria-hidden />
            Show parties
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (isPending) return <Skeleton className="h-64 w-full" />
  if (error || !data) {
    return (
      <Alert variant="destructive">
        <CircleAlert aria-hidden />
        <AlertDescription>{error ? policyErrorMessage(error) : 'The policy no longer exists.'}</AlertDescription>
      </Alert>
    )
  }

  const allocated = data.beneficiaries.reduce((sum, b) => sum + b.allocationPercentage, 0)
  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Policyholder</CardTitle>
          <CardDescription>Owns the policy and is contractually responsible for it.</CardDescription>
        </CardHeader>
        <CardContent>
          <PolicyholderView holder={data.policyholder} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Insured parties</CardTitle>
          <CardDescription>Who the policy covers.</CardDescription>
        </CardHeader>
        <CardContent>
          <InsuredPartiesTable parties={data.insuredParties} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Beneficiaries</CardTitle>
          <CardDescription>
            Entitled to the benefits when contractual conditions are met
            {data.beneficiaries.length > 0 && ` · ${allocated}% allocated`}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <BeneficiariesTable beneficiaries={data.beneficiaries} />
        </CardContent>
      </Card>
    </div>
  )
}
