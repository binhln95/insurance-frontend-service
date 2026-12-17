import { CreditCard } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { Policy } from '@/features/policies/types'
import { formatDateTime, formatMoney } from '@/lib/format'
import { paymentErrorMessage } from '../errors'
import { useCanCollect, usePolicyPayments } from '../hooks'
import { PaymentStatusBadge } from './badges'
import { CreatePaymentDialog } from './CreatePaymentDialog'

/** The policy's payments, newest first, and creating one when the policy waits for payment. */
export function PolicyPaymentsSection({ policy }: { policy: Policy }) {
  const navigate = useNavigate()
  const { data, error, isPending } = usePolicyPayments(policy.id)
  const { canCollect } = useCanCollect(policy)
  const [open, setOpen] = useState(false)

  if (isPending) return <Skeleton className="h-32 w-full" />
  if (error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{paymentErrorMessage(error)}</AlertDescription>
      </Alert>
    )
  }

  const collect = canCollect && (
    <>
      <Button onClick={() => setOpen(true)}>
        <CreditCard aria-hidden />
        Collect payment
      </Button>
      {open && <CreatePaymentDialog policy={policy} open={open} onOpenChange={setOpen} />}
    </>
  )

  if (!data || data.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <CreditCard className="size-8 text-muted-foreground" aria-hidden />
          <div>
            <p className="font-medium">No payments</p>
            <p className="text-sm text-muted-foreground">
              {policy.status === 'PENDING_PAYMENT'
                ? 'The policy waits for its premium. Create a payment to send the customer a checkout page.'
                : 'Premium payments collected for this policy appear here.'}
            </p>
          </div>
          {collect}
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {canCollect && <div className="flex justify-end">{collect}</div>}
      <Card className="gap-0 py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-4">Created</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="hidden md:table-cell text-right">Refunded</TableHead>
              <TableHead className="pr-4">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((p) => (
              <TableRow key={p.id} className="cursor-pointer" onClick={() => navigate(`/payments/${p.id}`)}>
                <TableCell className="pl-4">
                  {formatDateTime(p.createdAt)}
                  <div className="text-xs text-muted-foreground">{p.description}</div>
                </TableCell>
                <TableCell className="text-right tabular-nums">{formatMoney(p.amount, p.currency)}</TableCell>
                <TableCell className="hidden md:table-cell text-right tabular-nums">
                  {p.refundedAmount > 0 ? formatMoney(p.refundedAmount, p.currency) : '—'}
                </TableCell>
                <TableCell className="pr-4">
                  <PaymentStatusBadge status={p.status} />
                  {p.reviewCode && <div className="text-xs text-destructive">Needs review</div>}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  )
}
