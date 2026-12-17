import { Gauge } from 'lucide-react'
import { useState } from 'react'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDateTime } from '@/lib/format'
import { codeLabel, RULE_TYPE_LABELS } from '../labels'
import type { RiskAssessment } from '../types'
import { DecisionBadge, RiskLevelBadge, RuleResultBadge } from './badges'

/** The rule engine's assessments of a case: the current one by default, any earlier one on request. */
export function AssessmentSection({ assessments, currentId }: { assessments: RiskAssessment[]; currentId: string | null }) {
  const sorted = [...assessments].sort((a, b) => b.assessmentNumber - a.assessmentNumber)
  const [selectedId, setSelectedId] = useState(currentId ?? sorted[0]?.id ?? '')
  const assessment = sorted.find((a) => a.id === selectedId) ?? sorted[0]

  if (!assessment) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Risk assessment</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-2 py-6 text-center text-sm text-muted-foreground">
          <Gauge className="size-6" aria-hidden />
          The case has not been assessed yet.
        </CardContent>
      </Card>
    )
  }

  const ruleResults = [...assessment.ruleResults].sort((a, b) => b.score - a.score)

  return (
    <Card className="gap-0 pb-0">
      <CardHeader className="pb-4">
        <CardTitle>Risk assessment #{assessment.assessmentNumber}</CardTitle>
        <CardDescription>
          {formatDateTime(assessment.evaluatedAt)} · rule set {assessment.ruleSetVersion} · risk data version{' '}
          {assessment.snapshotVersion}
        </CardDescription>
        {sorted.length > 1 && (
          <CardAction>
            <NativeSelect
              aria-label="Assessment"
              size="sm"
              value={assessment.id}
              onChange={(event) => setSelectedId(event.target.value)}
            >
              {sorted.map((a) => (
                <NativeSelectOption key={a.id} value={a.id}>
                  #{a.assessmentNumber}
                  {a.id === currentId ? ' (current)' : ''}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-4 px-0">
        <dl className="grid grid-cols-2 gap-4 px-6 sm:grid-cols-3">
          <div>
            <dt className="text-xs text-muted-foreground">Outcome</dt>
            <dd className="mt-1">
              <DecisionBadge decision={assessment.outcome} />
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Risk level</dt>
            <dd className="mt-1">
              <RiskLevelBadge level={assessment.riskLevel} />
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Risk score</dt>
            <dd className="mt-1 text-lg font-semibold tabular-nums">{assessment.riskScore}</dd>
          </div>
        </dl>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-6">Rule</TableHead>
              <TableHead>Result</TableHead>
              <TableHead className="hidden md:table-cell">Details</TableHead>
              <TableHead className="pr-6 text-right">Score</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ruleResults.map((result) => (
              <TableRow key={result.id}>
                <TableCell className="pl-6 align-top">
                  <div className="font-medium">{RULE_TYPE_LABELS[result.ruleType]}</div>
                  <div className="font-mono text-xs text-muted-foreground">
                    {result.ruleCode} · v{result.ruleVersion}
                  </div>
                </TableCell>
                <TableCell className="align-top">
                  <RuleResultBadge result={result.result} />
                  {result.resultCode !== 'PASS' && result.resultCode !== result.result && (
                    <div className="mt-1 text-xs text-muted-foreground">{codeLabel(result.resultCode)}</div>
                  )}
                </TableCell>
                <TableCell className="hidden align-top whitespace-normal md:table-cell">
                  {result.details.length > 0 ? (
                    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs">
                      {result.details.map((d) => (
                        <div key={d.key} className="contents">
                          <dt className="text-muted-foreground">{d.key}</dt>
                          <dd className="font-mono break-all">{d.value}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell className="pr-6 text-right align-top tabular-nums">{result.score}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
