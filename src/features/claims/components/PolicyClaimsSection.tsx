import { Plus } from 'lucide-react'
import { Link } from 'react-router'
import { ButtonLink } from '@/components/button-link'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card, CardDescription, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import type { Policy } from '@/features/policies/types'
import { formatDate, formatMoney } from '@/lib/format'
import { claimErrorMessage } from '../errors'
import { useClaimSearch } from '../hooks'
import { claimTypeLabel } from '../labels'
import { ClaimStatusBadge } from './badges'

/** The claims filed on a policy, newest first, with a shortcut to file another. */
export function PolicyClaimsSection({ policy }: { policy: Policy }) {
  const canCreate = usePermission(PERMISSIONS.claimCreate)
  const canSubmit = usePermission(PERMISSIONS.claimSubmit)
  const { data, error, isPending } = useClaimSearch({ policyId: policy.id }, 1)

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{claimErrorMessage(error)}</AlertDescription>
      </Alert>
    )
  }

  return (
    <Card className="gap-0 pb-0">
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 pb-4">
        <div>
          <CardTitle>Claims</CardTitle>
          <CardDescription>
            {data && data.totalCount > 20 ? (
              <Link to={`/claims?policyId=${policy.id}`} className="hover:underline">
                Showing the latest 20 of {data.totalCount}: see all
              </Link>
            ) : (
              'Incidents claimed on this policy.'
            )}
          </CardDescription>
        </div>
        {(canCreate || canSubmit) && (
          <ButtonLink to={`/claims/new?customerId=${policy.customerId}&policyId=${policy.id}`} size="sm">
            <Plus aria-hidden />
            File a claim
          </ButtonLink>
        )}
      </CardHeader>
      {isPending ? (
        <CardContent className="pb-6">
          <Skeleton className="h-16 w-full" />
        </CardContent>
      ) : !data || data.items.length === 0 ? (
        <CardContent className="pb-6 text-sm text-muted-foreground">No claims on this policy.</CardContent>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-6">Claim</TableHead>
              <TableHead>Incident</TableHead>
              <TableHead className="text-right">Claimed</TableHead>
              <TableHead className="pr-6">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((c) => (
              <TableRow key={c.id}>
                <TableCell className="pl-6">
                  <Link to={`/claims/${c.id}`} className="font-mono text-xs font-medium hover:underline">
                    {c.claimNumber}
                  </Link>
                  <div className="text-xs text-muted-foreground">{claimTypeLabel(c.claimType)}</div>
                </TableCell>
                <TableCell>{formatDate(c.incidentDate)}</TableCell>
                <TableCell className="text-right tabular-nums">{formatMoney(c.claimedAmount, c.currency)}</TableCell>
                <TableCell className="pr-6">
                  <ClaimStatusBadge status={c.status} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Card>
  )
}
