import { Eye, ShieldAlert } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDate, formatDateTime, formatMoney } from '@/lib/format'
import { underwritingErrorMessage } from '../errors'
import { useCaseSnapshots } from '../hooks'
import { CHANNEL_LABELS, codeLabel, shortId } from '../labels'
import type { ApplicationSnapshot } from '../types'

/**
 * The risk information the rules ran on (personal and medical data). Hidden until the user asks:
 * the service audits every read.
 */
export function RiskSnapshotSection({ caseId }: { caseId: string }) {
  const [revealed, setRevealed] = useState(false)
  const { data, error, isPending } = useCaseSnapshots(caseId, revealed)
  const [version, setVersion] = useState<number | null>(null)

  if (!revealed) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Risk details</CardTitle>
          <CardDescription>
            The insureds' personal and medical information. Opening it is recorded in the audit trail.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" onClick={() => setRevealed(true)}>
            <Eye aria-hidden />
            Show risk details
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (isPending) return <Skeleton className="h-64 w-full" />
  if (error || !data) {
    return (
      <Alert variant="destructive">
        <ShieldAlert aria-hidden />
        <AlertDescription>{underwritingErrorMessage(error)}</AlertDescription>
      </Alert>
    )
  }

  const snapshots = [...data.snapshots].sort((a, b) => b.version - a.version)
  const snapshot = snapshots.find((s) => s.version === version) ?? data.currentSnapshot

  return (
    <Card className="gap-0 pb-0">
      <CardHeader className="pb-4">
        <CardTitle>Risk details · version {snapshot.version}</CardTitle>
        <CardDescription>
          {CHANNEL_LABELS[snapshot.channel]} {formatDateTime(snapshot.receivedAt)}
          {snapshot.receivedBy && ` by ${shortId(snapshot.receivedBy)}`}
        </CardDescription>
        {snapshots.length > 1 && (
          <CardAction>
            <NativeSelect
              aria-label="Risk details version"
              size="sm"
              value={snapshot.version}
              onChange={(event) => setVersion(Number(event.target.value))}
            >
              {snapshots.map((s) => (
                <NativeSelectOption key={s.version} value={s.version}>
                  Version {s.version}
                  {s.version === data.currentSnapshot.version ? ' (current)' : ''}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-4 px-0">
        <CoverageSummary data={snapshot.data} />
        {!snapshot.data.hasRiskDetails && (
          <p className="px-6 text-sm text-muted-foreground">No per-insured risk details were provided.</p>
        )}
        {snapshot.data.insureds.length > 0 && <InsuredsTable data={snapshot.data} />}
      </CardContent>
    </Card>
  )
}

function CoverageSummary({ data }: { data: ApplicationSnapshot }) {
  const currency = data.currency ?? 'USD'
  const items: [string, ReactNode][] = [
    ['Sum insured', formatMoney(data.sumInsured, currency)],
    ['Total premium', formatMoney(data.totalPremium, currency)],
    ['Cover', `${formatDate(data.coverageStartDate)} – ${formatDate(data.coverageEndDate)}`],
    ['Insured parties', data.insuredPartyCount],
  ]
  return (
    <div className="flex flex-col gap-3 px-6">
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {items.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-1 text-sm font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {data.coverageCodes.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {data.coverageCodes.map((code) => (
            <Badge key={code} variant="secondary" className="font-mono">
              {code}
            </Badge>
          ))}
        </div>
      )}
    </div>
  )
}

function yesNo(value: boolean | null): string {
  return value == null ? '—' : value ? 'Yes' : 'No'
}

function InsuredsTable({ data }: { data: ApplicationSnapshot }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-6">Insured</TableHead>
          <TableHead>Born</TableHead>
          <TableHead className="hidden sm:table-cell">Smoker</TableHead>
          <TableHead className="hidden sm:table-cell">Occupation</TableHead>
          <TableHead className="hidden lg:table-cell">Height / weight</TableHead>
          <TableHead className="hidden md:table-cell">BMI</TableHead>
          <TableHead className="pr-6">Medical declaration</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.insureds.map((insured) => (
          <TableRow key={insured.reference}>
            <TableCell className="pl-6 align-top">
              <div className="font-mono text-xs font-medium">{insured.reference}</div>
              <div className="text-xs text-muted-foreground">
                {[insured.gender, insured.countryOfResidence].filter(Boolean).join(' · ') || '—'}
              </div>
            </TableCell>
            <TableCell className="align-top">{formatDate(insured.dateOfBirth)}</TableCell>
            <TableCell className="hidden align-top sm:table-cell">{yesNo(insured.smoker)}</TableCell>
            <TableCell className="hidden align-top sm:table-cell">
              {insured.occupationClass != null ? `Class ${insured.occupationClass}` : '—'}
            </TableCell>
            <TableCell className="hidden align-top tabular-nums lg:table-cell">
              {insured.heightCm != null ? `${insured.heightCm} cm` : '—'} /{' '}
              {insured.weightKg != null ? `${insured.weightKg} kg` : '—'}
            </TableCell>
            <TableCell className="hidden align-top tabular-nums md:table-cell">
              {insured.bodyMassIndex != null ? insured.bodyMassIndex.toFixed(1) : '—'}
            </TableCell>
            <TableCell className="pr-6 align-top whitespace-normal">
              {!insured.medicalDeclaration ? (
                <span className="text-muted-foreground">Not provided</span>
              ) : !insured.medicalDeclaration.completed ? (
                <span className="text-amber-700 dark:text-amber-300">Not completed</span>
              ) : insured.medicalDeclaration.conditions.length === 0 ? (
                'No conditions'
              ) : (
                <div className="flex flex-wrap gap-1">
                  {insured.medicalDeclaration.conditions.map((c) => (
                    <Badge key={c} variant="outline">
                      {codeLabel(c)}
                    </Badge>
                  ))}
                </div>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
