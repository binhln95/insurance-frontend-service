import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDate } from '@/lib/format'
import { GENDER_LABELS, OCCUPATION_CLASS_LABELS, PAYMENT_FREQUENCY_LABELS } from '../labels'
import type { QuotationRevision } from '../types'

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  )
}

/** The priced terms of one revision: product, cover, period, insured people and risk facts. */
export function RevisionTerms({ revision }: { revision: QuotationRevision }) {
  const { product, period } = revision
  return (
    <div className="flex flex-col gap-6">
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Item label="Product">
          {product.productName}{' '}
          <span className="text-sm text-muted-foreground">
            ({product.productCode} v{product.versionNumber})
          </span>
        </Item>
        <Item label="Plan">{product.planName}</Item>
        <Item label="Cover">
          {formatDate(period.startDate)} – {formatDate(period.endDate)}{' '}
          <span className="text-sm text-muted-foreground">({period.days} days)</span>
        </Item>
        <Item label="Payment">{PAYMENT_FREQUENCY_LABELS[revision.paymentFrequency]}</Item>
        <Item label="Discount codes">{revision.discountCodes.length ? revision.discountCodes.join(', ') : '—'}</Item>
        <Item label="Coverages">
          <div className="flex flex-wrap gap-1">
            {revision.coverages.map((c) => (
              <Badge key={c.coverageId} variant={c.isOptional ? 'outline' : 'secondary'} className="font-normal">
                {c.name}
                {c.isOptional && ' (optional)'}
              </Badge>
            ))}
          </div>
        </Item>
      </dl>

      <div>
        <h3 className="mb-2 text-sm font-medium">Insured people</h3>
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-3">Reference</TableHead>
                <TableHead>Date of birth</TableHead>
                <TableHead className="hidden sm:table-cell">Gender</TableHead>
                <TableHead>Smoker</TableHead>
                <TableHead className="hidden md:table-cell">Occupation</TableHead>
                <TableHead className="hidden md:table-cell pr-3">Country</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {revision.insureds.map((insured, index) => (
                <TableRow key={index}>
                  <TableCell className="pl-3">{insured.reference ?? `Insured ${index + 1}`}</TableCell>
                  <TableCell>{formatDate(insured.dateOfBirth)}</TableCell>
                  <TableCell className="hidden sm:table-cell">{GENDER_LABELS[insured.gender]}</TableCell>
                  <TableCell>{insured.smoker ? 'Yes' : 'No'}</TableCell>
                  <TableCell className="hidden md:table-cell">
                    {OCCUPATION_CLASS_LABELS[String(insured.occupationClass)] ?? insured.occupationClass}
                  </TableCell>
                  <TableCell className="hidden md:table-cell pr-3">{insured.countryOfResidence ?? '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {revision.riskAttributes.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-medium">Risk information</h3>
          <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
            {revision.riskAttributes.map((a) => (
              <div key={a.key} className="flex gap-2 text-sm">
                <dt className="text-muted-foreground">{a.key}:</dt>
                <dd>{a.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  )
}
