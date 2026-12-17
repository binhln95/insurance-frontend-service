import { Check, RefreshCcw, X } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { ConfirmDialog, FormDialog, ReasonField } from '@/components/form/dialogs'
import { formReader } from '@/components/form/form-reader'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useAuth } from '@/features/auth/auth-context'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { useGraphQL } from '@/features/auth/use-graphql'
import { formatDate, formatDateTime, formatMoney } from '@/lib/format'
import { getRenewals } from '../api'
import { policyErrorMessage } from '../errors'
import { useDecision } from '../hooks'
import { actorLabel } from '../labels'
import type { PolicyRenewal } from '../types'
import { RenewalStatusBadge } from './badges'

/** The policy's renewal offers, newest first; approve (issues the renewal policy) or decline an open one. */
export function RenewalsSection({ renewals, isPending }: { renewals: PolicyRenewal[] | undefined; isPending: boolean }) {
  const { user } = useAuth()
  const canIssue = usePermission(PERMISSIONS.policyIssue)
  const canRenew = usePermission(PERMISSIONS.policyRenew)
  const [dialog, setDialog] = useState<{ kind: 'approve' | 'decline'; renewal: PolicyRenewal } | null>(null)
  const approve = useDecision('approveRenewal')
  const decline = useDecision('declineRenewal')
  const request = useGraphQL()
  const navigate = useNavigate()

  if (isPending) return <Skeleton className="h-32 w-full" />
  if (!renewals || renewals.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
          <RefreshCcw className="size-8 text-muted-foreground" aria-hidden />
          <p className="font-medium">No renewal offers</p>
          <p className="text-sm text-muted-foreground">An active or expired policy can be offered a renewal for its next period.</p>
        </CardContent>
      </Card>
    )
  }

  const close = (open: boolean) => !open && setDialog(null)
  const target = dialog?.renewal

  return (
    <Card className="gap-0 py-0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-4">Period</TableHead>
            <TableHead className="text-right">Premium</TableHead>
            <TableHead className="hidden md:table-cell">Offered</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="pr-4 text-right">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {renewals.map((r) => (
            <TableRow key={r.id}>
              <TableCell className="pl-4">
                {formatDate(r.effectiveDate)} – {formatDate(r.expirationDate)}
              </TableCell>
              <TableCell className="text-right tabular-nums">{formatMoney(r.premiumAmount, r.currency)}</TableCell>
              <TableCell className="hidden md:table-cell">
                {formatDateTime(r.offeredAt)}
                <div className="text-xs text-muted-foreground">by {actorLabel(r.requestedBy, user?.id)}</div>
              </TableCell>
              <TableCell>
                <RenewalStatusBadge status={r.status} />
                {r.status === 'COMPLETED' && r.renewedPolicyId && (
                  <div className="text-xs">
                    <Link to={`/policies/${r.renewedPolicyId}`} className="font-mono hover:underline">
                      {r.renewedPolicyNumber ?? 'Renewal policy'}
                    </Link>
                  </div>
                )}
                {r.status === 'DECLINED' && r.declineReason && (
                  <div className="max-w-56 text-xs text-muted-foreground">{r.declineReason}</div>
                )}
              </TableCell>
              <TableCell className="pr-4 text-right">
                {r.status === 'OFFERED' && (
                  <div className="flex justify-end gap-1">
                    {canIssue && (
                      <Button size="sm" onClick={() => setDialog({ kind: 'approve', renewal: r })}>
                        <Check aria-hidden />
                        Approve
                      </Button>
                    )}
                    {canRenew && (
                      <Button size="sm" variant="outline" onClick={() => setDialog({ kind: 'decline', renewal: r })}>
                        <X aria-hidden />
                        Decline
                      </Button>
                    )}
                  </div>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <ConfirmDialog
        open={dialog?.kind === 'approve'}
        onOpenChange={close}
        title="Approve this renewal?"
        description={
          target &&
          `A new policy is issued for ${formatDate(target.effectiveDate)} – ${formatDate(target.expirationDate)} at ${formatMoney(
            target.premiumAmount,
            target.currency,
          )}, with this policy's parties and coverages. Approving stands for the customer's acceptance.`
        }
        confirmLabel="Issue renewal policy"
        destructive={false}
        errorMessage={policyErrorMessage}
        onConfirm={async () => {
          if (!target) return
          await approve.mutateAsync({ renewalId: target.id })
          // The decision returns only the id: read the offer again to find the policy it issued.
          const renewed = (await getRenewals(request, target.policyId)).find((r) => r.id === target.id)
          toast.success(
            renewed?.renewedPolicyNumber ? `Renewal policy ${renewed.renewedPolicyNumber} issued.` : 'Renewal policy issued.',
          )
          if (renewed?.renewedPolicyId) navigate(`/policies/${renewed.renewedPolicyId}`)
        }}
      />
      <FormDialog
        open={dialog?.kind === 'decline'}
        onOpenChange={close}
        title="Decline this renewal?"
        description="The policy is not renewed by this offer. A new offer can be made later."
        submitLabel="Decline"
        destructive
        errorMessage={policyErrorMessage}
        onSubmit={async (form) => {
          if (!target) return
          await decline.mutateAsync({ renewalId: target.id, reason: formReader(form).required('reason') })
          toast.success('Renewal declined.')
        }}
      >
        {(errors) => <ReasonField error={errors.reason} />}
      </FormDialog>
    </Card>
  )
}
