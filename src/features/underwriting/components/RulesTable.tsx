import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { RULE_TYPE_LABELS } from '../labels'
import { describeParameters } from '../rules'
import type { UnderwritingRule } from '../types'

/** The rules of a rule set, in the order the engine runs them (priority). */
export function RulesTable({ rules }: { rules: UnderwritingRule[] }) {
  const sorted = [...rules].sort((a, b) => a.priority - b.priority)
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-16 pl-6">Priority</TableHead>
          <TableHead>Rule</TableHead>
          <TableHead className="hidden md:table-cell">Parameters</TableHead>
          <TableHead className="pr-6">State</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {sorted.map((rule) => (
          <TableRow key={rule.code} className={rule.isActive ? undefined : 'text-muted-foreground'}>
            <TableCell className="pl-6 align-top tabular-nums">{rule.priority}</TableCell>
            <TableCell className="align-top whitespace-normal">
              <div className="font-medium">{rule.name}</div>
              <div className="text-xs text-muted-foreground">
                <span className="font-mono">{rule.code}</span> · {RULE_TYPE_LABELS[rule.ruleType]}
              </div>
              {rule.description && <div className="mt-1 text-xs text-muted-foreground">{rule.description}</div>}
            </TableCell>
            <TableCell className="hidden align-top whitespace-normal md:table-cell">
              <ul className="text-xs">
                {describeParameters(rule).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </TableCell>
            <TableCell className="pr-6 align-top">
              {rule.isActive ? <Badge variant="secondary">Active</Badge> : <Badge variant="outline">Off</Badge>}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
