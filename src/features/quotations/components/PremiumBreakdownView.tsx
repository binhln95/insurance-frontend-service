import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatMoney } from '@/lib/format'
import { cn } from '@/lib/utils'
import { installmentLabel, PREMIUM_COMPONENT_LABELS } from '../labels'
import type { PaymentFrequency, PremiumBreakdown } from '../types'

/** The total, the installment, and every line the pricing engine produced. */
export function PremiumBreakdownView({
  premium,
  paymentFrequency,
  pricingRuleVersion,
}: {
  premium: PremiumBreakdown
  paymentFrequency: PaymentFrequency
  pricingRuleVersion?: string
}) {
  const money = (value: number) => formatMoney(value, premium.currency)
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-x-8 gap-y-2">
        <div>
          <p className="text-sm text-muted-foreground">Total premium</p>
          <p className="text-3xl font-semibold tabular-nums" data-testid="premium-total">
            {money(premium.totalPremium)}
          </p>
        </div>
        {premium.installmentCount > 1 && (
          <div>
            <p className="text-sm text-muted-foreground">
              {premium.installmentCount} installments
            </p>
            <p className="text-xl font-medium tabular-nums">
              {money(premium.installmentPremium)}{' '}
              <span className="text-sm font-normal text-muted-foreground">{installmentLabel(paymentFrequency)}</span>
            </p>
          </div>
        )}
        {pricingRuleVersion && (
          <p className="text-xs text-muted-foreground">Pricing rules {pricingRuleVersion}</p>
        )}
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Item</TableHead>
            <TableHead className="hidden sm:table-cell">Type</TableHead>
            <TableHead className="text-right">Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {premium.lines.map((line, index) => {
            const negative = line.component === 'DISCOUNT'
            return (
              <TableRow key={`${line.code}-${index}`}>
                <TableCell className="whitespace-normal">{line.description}</TableCell>
                <TableCell className="hidden text-muted-foreground sm:table-cell">
                  {PREMIUM_COMPONENT_LABELS[line.component] ?? line.component}
                </TableCell>
                <TableCell
                  className={cn('text-right tabular-nums', negative && 'text-emerald-600 dark:text-emerald-400')}
                >
                  {negative ? '−' : ''}
                  {money(Math.abs(line.amount))}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell className="font-medium">Total</TableCell>
            <TableCell className="hidden sm:table-cell" />
            <TableCell className="text-right font-semibold tabular-nums">{money(premium.totalPremium)}</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </div>
  )
}
