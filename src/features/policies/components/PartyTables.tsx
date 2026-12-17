import type { ReactNode } from 'react'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDate, formatMoney } from '@/lib/format'
import { codeLabel, PARTY_TYPE_LABELS } from '../labels'
import type { EndorsementValues, Policyholder } from '../types'

/** Read-only views of the contract's parts, shared by the policy page and endorsement before/after views. */

export function PolicyholderView({ holder }: { holder: Omit<Policyholder, 'customerId'> }) {
  const rows: [string, string | null][] = [
    ['Type', PARTY_TYPE_LABELS[holder.partyType]],
    ['Name', holder.fullName],
    [holder.partyType === 'ORGANIZATION' ? 'Incorporated' : 'Date of birth', holder.dateOfBirth && formatDate(holder.dateOfBirth)],
    ['Identification', holder.identificationNumber],
    ['Email', holder.email],
    ['Phone', holder.phoneNumber],
    ['Address', holder.address],
  ]
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="break-words">{value || <span className="text-muted-foreground">—</span>}</dd>
        </div>
      ))}
    </dl>
  )
}

type Insured = NonNullable<EndorsementValues['insuredParties']>[number]
type Beneficiary = NonNullable<EndorsementValues['beneficiaries']>[number]
type Coverage = NonNullable<EndorsementValues['coverages']>[number]

function Empty({ text }: { text: string }) {
  return <p className="text-sm text-muted-foreground">{text}</p>
}

export function InsuredPartiesTable({ parties }: { parties: Insured[] }) {
  if (parties.length === 0) return <Empty text="No insured parties recorded." />
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Relationship</TableHead>
          <TableHead>Date of birth</TableHead>
          <TableHead className="hidden sm:table-cell">Gender</TableHead>
          <TableHead className="hidden md:table-cell">Identification</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {parties.map((p, i) => (
          <TableRow key={i}>
            <TableCell className="font-medium">{p.fullName}</TableCell>
            <TableCell>{codeLabel(p.relationship)}</TableCell>
            <TableCell>{formatDate(p.dateOfBirth)}</TableCell>
            <TableCell className="hidden sm:table-cell">{p.gender ? codeLabel(p.gender) : '—'}</TableCell>
            <TableCell className="hidden md:table-cell">{p.identificationNumber ?? '—'}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export function BeneficiariesTable({ beneficiaries }: { beneficiaries: Beneficiary[] }) {
  if (beneficiaries.length === 0) return <Empty text="No beneficiaries named." />
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Relationship</TableHead>
          <TableHead className="hidden md:table-cell">Identification</TableHead>
          <TableHead className="text-right">Allocation</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {beneficiaries.map((b, i) => (
          <TableRow key={i}>
            <TableCell className="font-medium">{b.fullName}</TableCell>
            <TableCell>{codeLabel(b.relationship)}</TableCell>
            <TableCell className="hidden md:table-cell">{b.identificationNumber ?? '—'}</TableCell>
            <TableCell className="text-right tabular-nums">{b.allocationPercentage}%</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export function CoveragesTable({ coverages, currency }: { coverages: Coverage[]; currency: string }) {
  if (coverages.length === 0) return <Empty text="No coverages." />
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Coverage</TableHead>
          <TableHead className="text-right">Sum insured</TableHead>
          <TableHead className="text-right">Premium</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {coverages.map((c) => (
          <TableRow key={c.coverageCode}>
            <TableCell>
              <div className="font-medium">{c.coverageName ?? codeLabel(c.coverageCode)}</div>
              <div className="font-mono text-xs text-muted-foreground">{c.coverageCode}</div>
            </TableCell>
            <TableCell className="text-right tabular-nums">{formatMoney(c.sumInsured, currency)}</TableCell>
            <TableCell className="text-right tabular-nums">{formatMoney(c.premiumAmount, currency)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

/** Each part an endorsement changes, before and after. */
export function EndorsementChangesView({
  previous,
  next,
  currency,
}: {
  previous: EndorsementValues
  next: EndorsementValues
  currency: string
}) {
  const parts: { label: string; before: ReactNode; after: ReactNode }[] = []
  if (next.policyholder) {
    parts.push({
      label: 'Policyholder',
      before: previous.policyholder ? <PolicyholderView holder={previous.policyholder} /> : null,
      after: <PolicyholderView holder={next.policyholder} />,
    })
  }
  if (next.insuredParties) {
    parts.push({
      label: 'Insured parties',
      before: <InsuredPartiesTable parties={previous.insuredParties ?? []} />,
      after: <InsuredPartiesTable parties={next.insuredParties} />,
    })
  }
  if (next.beneficiaries) {
    parts.push({
      label: 'Beneficiaries',
      before: <BeneficiariesTable beneficiaries={previous.beneficiaries ?? []} />,
      after: <BeneficiariesTable beneficiaries={next.beneficiaries} />,
    })
  }
  if (next.coverages) {
    parts.push({
      label: 'Coverages',
      before: <CoveragesTable coverages={previous.coverages ?? []} currency={currency} />,
      after: <CoveragesTable coverages={next.coverages} currency={currency} />,
    })
  }
  if (next.premiumAmount != null) {
    parts.push({
      label: 'Premium',
      before: <p className="text-sm tabular-nums">{formatMoney(previous.premiumAmount, currency)}</p>,
      after: <p className="text-sm font-medium tabular-nums">{formatMoney(next.premiumAmount, currency)}</p>,
    })
  }

  return (
    <div className="flex flex-col gap-4">
      {parts.map((part) => (
        <section key={part.label} className="flex flex-col gap-2">
          <h4 className="text-sm font-medium">{part.label}</h4>
          <div className="grid gap-3 lg:grid-cols-2">
            <div className="min-w-0 rounded-md border border-dashed p-3">
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Before</p>
              {part.before ?? <Empty text="—" />}
            </div>
            <div className="min-w-0 rounded-md border border-primary/40 bg-primary/5 p-3">
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-primary">After</p>
              {part.after}
            </div>
          </div>
        </section>
      ))}
    </div>
  )
}
