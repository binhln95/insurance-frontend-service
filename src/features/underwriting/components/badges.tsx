import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import {
  CASE_STATUS_LABELS,
  DECISION_LABELS,
  RISK_LEVEL_LABELS,
  RULE_RESULT_LABELS,
  RULE_SET_STATUS_LABELS,
} from '../labels'
import type { DecisionType, RiskLevel, RuleResult, RuleSetStatus, UnderwritingCaseStatus } from '../types'

const MUTED = 'border-transparent bg-muted text-muted-foreground'
const SKY = 'border-transparent bg-sky-500/15 text-sky-700 dark:text-sky-300'
const INDIGO = 'border-transparent bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
const AMBER = 'border-transparent bg-amber-500/15 text-amber-700 dark:text-amber-300'
const ORANGE = 'border-transparent bg-orange-500/15 text-orange-700 dark:text-orange-300'
const GREEN = 'border-transparent bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
const TEAL = 'border-transparent bg-teal-500/15 text-teal-700 dark:text-teal-300'
const RED = 'border-transparent bg-red-500/15 text-red-700 dark:text-red-300'

const STATUS_CLASSES: Record<UnderwritingCaseStatus, string> = {
  DRAFT: MUTED,
  SUBMITTED: SKY,
  ASSESSING: INDIGO,
  PENDING_INFORMATION: AMBER,
  REFERRED: ORANGE,
  COMPLETED: GREEN,
  CANCELLED: cn(MUTED, 'line-through decoration-1'),
}

const DECISION_CLASSES: Record<DecisionType, string> = {
  APPROVED: GREEN,
  APPROVED_WITH_CONDITIONS: TEAL,
  DECLINED: RED,
  MORE_INFORMATION_REQUIRED: AMBER,
  REFERRED: ORANGE,
}

const RISK_CLASSES: Record<RiskLevel, string> = {
  LOW: GREEN,
  MODERATE: AMBER,
  HIGH: ORANGE,
  VERY_HIGH: RED,
}

const RESULT_CLASSES: Record<RuleResult, string> = {
  PASS: GREEN,
  NOT_APPLICABLE: MUTED,
  CONDITION: TEAL,
  REFER: ORANGE,
  MORE_INFORMATION: AMBER,
  DECLINE: RED,
}

const RULE_SET_CLASSES: Record<RuleSetStatus, string> = {
  DRAFT: SKY,
  ACTIVE: GREEN,
  RETIRED: MUTED,
}

export function CaseStatusBadge({ status, className }: { status: UnderwritingCaseStatus; className?: string }) {
  return (
    <Badge variant="outline" className={cn(STATUS_CLASSES[status], className)}>
      {CASE_STATUS_LABELS[status]}
    </Badge>
  )
}

export function DecisionBadge({ decision, className }: { decision: DecisionType; className?: string }) {
  return (
    <Badge variant="outline" className={cn(DECISION_CLASSES[decision], className)}>
      {DECISION_LABELS[decision]}
    </Badge>
  )
}

export function RiskLevelBadge({ level, score, className }: { level: RiskLevel; score?: number; className?: string }) {
  return (
    <Badge variant="outline" className={cn(RISK_CLASSES[level], className)}>
      {RISK_LEVEL_LABELS[level]}
      {score != null && <span className="tabular-nums opacity-80">· {score}</span>}
    </Badge>
  )
}

export function RuleResultBadge({ result, className }: { result: RuleResult; className?: string }) {
  return (
    <Badge variant="outline" className={cn(RESULT_CLASSES[result], className)}>
      {RULE_RESULT_LABELS[result]}
    </Badge>
  )
}

export function RuleSetStatusBadge({ status, className }: { status: RuleSetStatus; className?: string }) {
  return (
    <Badge variant="outline" className={cn(RULE_SET_CLASSES[status], className)}>
      {RULE_SET_STATUS_LABELS[status]}
    </Badge>
  )
}
