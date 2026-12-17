import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDateTime } from '@/lib/format'
import { CONDITION_TYPE_LABELS, codeLabel, DECISION_SOURCE_LABELS, shortId } from '../labels'
import type { UnderwritingDecision } from '../types'
import { DecisionBadge } from './badges'

/** Every decision on the case, newest first: automated outcomes and underwriters' manual decisions. */
export function DecisionsSection({ decisions }: { decisions: UnderwritingDecision[] }) {
  if (decisions.length === 0) return null
  const sorted = [...decisions].sort((a, b) => b.decidedAt.localeCompare(a.decidedAt))

  return (
    <Card>
      <CardHeader>
        <CardTitle>Decisions</CardTitle>
        <CardDescription>Automated outcomes of the rules and underwriters' manual decisions, newest first.</CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="flex flex-col divide-y">
          {sorted.map((decision) => (
            <li key={decision.id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-center gap-2">
                <DecisionBadge decision={decision.decisionType} />
                <span className="text-sm text-muted-foreground">
                  {DECISION_SOURCE_LABELS[decision.decisionSource]} · {formatDateTime(decision.decidedAt)}
                  {decision.decidedBy && ` · by ${shortId(decision.decidedBy)}`}
                </span>
              </div>
              {decision.reasonCodes.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {decision.reasonCodes.map((code) => (
                    <Badge key={code} variant="outline">
                      {codeLabel(code)}
                    </Badge>
                  ))}
                </div>
              )}
              {decision.conditions.length > 0 && (
                <ul className="flex flex-col gap-1 text-sm">
                  {decision.conditions.map((condition) => (
                    <li key={condition.id}>
                      <span className="font-medium">{CONDITION_TYPE_LABELS[condition.conditionType]}</span>{' '}
                      <span className="font-mono text-xs text-muted-foreground">{condition.code}</span>
                      <span> — {condition.description}</span>
                      {condition.metadata.length > 0 && (
                        <span className="text-muted-foreground">
                          {' '}
                          ({condition.metadata.map((m) => `${m.key}: ${m.value}`).join(', ')})
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {decision.requestedItems.length > 0 && (
                <div className="text-sm">
                  <span className="text-muted-foreground">Requested: </span>
                  {decision.requestedItems.map(codeLabel).join(', ')}
                </div>
              )}
              {decision.note && <p className="text-sm whitespace-pre-line">{decision.note}</p>}
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  )
}
