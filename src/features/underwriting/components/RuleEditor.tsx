import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { EnumOptions } from '@/components/form/fields'
import { NativeSelect } from '@/components/ui/native-select'
import { cn } from '@/lib/utils'
import {
  MEDICAL_CONDITIONS,
  PARAMETER_LABELS,
  REQUIRED_ITEM_LABELS,
  RULE_TYPE_DESCRIPTIONS,
  RULE_TYPE_LABELS,
  RULE_TYPE_PARAMETERS,
} from '../labels'
import { ruleProblems, splitList } from '../rules'
import type { RuleParameters, RuleParametersInput, RuleType, UnderwritingRuleInput } from '../types'

const LIST_PARAMETERS = new Set<keyof RuleParameters>(['declineConditions', 'referConditions', 'excludeConditions'])
const BOOLEAN_PARAMETERS = new Set<keyof RuleParameters>(['referUnlistedConditions', 'referSmokers'])

const PARAMETER_HINTS: Partial<Record<keyof RuleParameters, string>> = {
  declineConditions: 'Comma separated condition codes.',
  referConditions: 'Comma separated condition codes.',
  excludeConditions: 'Accepted with an exclusion. Comma separated.',
  autoApprovalLimit: 'Sums insured above it go to an underwriter.',
  maximumLimit: 'Sums insured above it are declined.',
  referAboveClass: 'Classes 1–4.',
  declineAboveClass: 'Classes 1–4.',
  scoreWeight: 'Points this rule adds to the risk score when it does not pass (0–1000). Empty: the default.',
}

/** One rule of a rule set being written: its identity, type, order and the parameters its type reads. */
export function RuleEditor({
  rule,
  index,
  count,
  onChange,
  onRemove,
  onMove,
}: {
  rule: UnderwritingRuleInput
  index: number
  count: number
  onChange: (rule: UnderwritingRuleInput) => void
  onRemove: () => void
  onMove: (offset: -1 | 1) => void
}) {
  const problems = ruleProblems(rule)
  const id = (name: string) => `rule-${index}-${name}`
  const setParameter = (key: keyof RuleParameters, value: unknown) =>
    onChange({ ...rule, parameters: { ...rule.parameters, [key]: value } as RuleParametersInput })

  return (
    <Card className={cn(!rule.isActive && 'opacity-70')}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <span className="text-muted-foreground tabular-nums">#{index + 1}</span>
          {rule.name || RULE_TYPE_LABELS[rule.ruleType]}
        </CardTitle>
        <CardAction className="flex gap-1">
          <Button type="button" variant="ghost" size="icon" aria-label="Move up" disabled={index === 0} onClick={() => onMove(-1)}>
            <ArrowUp aria-hidden />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Move down"
            disabled={index === count - 1}
            onClick={() => onMove(1)}
          >
            <ArrowDown aria-hidden />
          </Button>
          <Button type="button" variant="ghost" size="icon" aria-label="Remove rule" onClick={onRemove}>
            <Trash2 aria-hidden />
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-[12rem_1fr_6rem]">
          <Field>
            <FieldLabel htmlFor={id('code')}>Code</FieldLabel>
            <Input
              id={id('code')}
              value={rule.code}
              maxLength={50}
              className="font-mono uppercase"
              onChange={(event) => onChange({ ...rule, code: event.target.value.toUpperCase().replace(/\s+/g, '_') })}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor={id('name')}>Name</FieldLabel>
            <Input id={id('name')} value={rule.name} maxLength={200} onChange={(event) => onChange({ ...rule, name: event.target.value })} />
          </Field>
          <Field>
            <FieldLabel htmlFor={id('priority')}>Priority</FieldLabel>
            <Input
              id={id('priority')}
              type="number"
              value={rule.priority}
              onChange={(event) => onChange({ ...rule, priority: Number(event.target.value) || 0 })}
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-[16rem_1fr]">
          <Field>
            <FieldLabel htmlFor={id('type')}>Type</FieldLabel>
            <NativeSelect
              id={id('type')}
              value={rule.ruleType}
              className="w-full"
              onChange={(event) => onChange({ ...rule, ruleType: event.target.value as RuleType, parameters: {} })}
            >
              <EnumOptions labels={RULE_TYPE_LABELS} />
            </NativeSelect>
            <FieldDescription>{RULE_TYPE_DESCRIPTIONS[rule.ruleType]}</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor={id('description')}>
              Description <span className="font-normal text-muted-foreground">(optional)</span>
            </FieldLabel>
            <Input
              id={id('description')}
              value={rule.description ?? ''}
              onChange={(event) => onChange({ ...rule, description: event.target.value || null })}
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {RULE_TYPE_PARAMETERS[rule.ruleType].map((key) =>
            key === 'requiredItems' ? (
              <fieldset key={key} className="flex flex-col gap-2 sm:col-span-2">
                <legend className="mb-2 text-sm font-medium">{PARAMETER_LABELS[key]}</legend>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {Object.entries(REQUIRED_ITEM_LABELS).map(([code, label]) => {
                    const selected = rule.parameters.requiredItems ?? []
                    return (
                      <label key={code} className="flex items-center gap-2 text-sm">
                        <Checkbox
                          checked={selected.includes(code)}
                          onCheckedChange={(checked) =>
                            setParameter(key, checked ? [...selected, code] : selected.filter((c) => c !== code))
                          }
                        />
                        {label}
                      </label>
                    )
                  })}
                </div>
              </fieldset>
            ) : BOOLEAN_PARAMETERS.has(key) ? (
              <label key={key} className="flex items-center gap-2 self-end pb-2 text-sm">
                <Checkbox
                  checked={rule.parameters[key] === true}
                  onCheckedChange={(checked) => setParameter(key, checked === true ? true : null)}
                />
                {PARAMETER_LABELS[key]}
              </label>
            ) : LIST_PARAMETERS.has(key) ? (
              <ListParameter
                key={key}
                id={id(key)}
                label={PARAMETER_LABELS[key]}
                hint={PARAMETER_HINTS[key]}
                value={(rule.parameters[key] as string[] | null | undefined) ?? []}
                onChange={(value) => setParameter(key, value)}
              />
            ) : (
              <NumberParameter
                key={key}
                id={id(key)}
                label={PARAMETER_LABELS[key]}
                hint={PARAMETER_HINTS[key]}
                value={rule.parameters[key] as number | null | undefined}
                onChange={(value) => setParameter(key, value)}
              />
            ),
          )}
          <NumberParameter
            id={id('scoreWeight')}
            label={PARAMETER_LABELS.scoreWeight}
            hint={PARAMETER_HINTS.scoreWeight}
            optional
            value={rule.parameters.scoreWeight}
            onChange={(value) => setParameter('scoreWeight', value)}
          />
        </div>

        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={rule.isActive} onCheckedChange={(checked) => onChange({ ...rule, isActive: checked === true })} />
          Active: the engine runs this rule
        </label>

        {problems.length > 0 && (
          <ul className="list-disc pl-5 text-sm text-destructive">
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

function NumberParameter({
  id,
  label,
  hint,
  optional,
  value,
  onChange,
}: {
  id: string
  label: string
  hint?: string
  optional?: boolean
  value: number | null | undefined
  onChange: (value: number | null) => void
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>
        {label}
        {optional && <span className="font-normal text-muted-foreground">(optional)</span>}
      </FieldLabel>
      <Input
        id={id}
        type="number"
        step="any"
        min={0}
        value={value ?? ''}
        onChange={(event) => {
          const text = event.target.value
          onChange(text === '' ? null : Number(text))
        }}
      />
      {hint && <FieldDescription>{hint}</FieldDescription>}
    </Field>
  )
}

/** A list of codes typed comma separated; parsed when the field loses focus so typing a comma is not undone. */
function ListParameter({
  id,
  label,
  hint,
  value,
  onChange,
}: {
  id: string
  label: string
  hint?: string
  value: string[]
  onChange: (value: string[]) => void
}) {
  const [text, setText] = useState(value.join(', '))
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        value={text}
        list={`${id}-suggestions`}
        className="font-mono text-xs uppercase"
        onChange={(event) => setText(event.target.value)}
        onBlur={() => {
          const parsed = splitList(text, true)
          setText(parsed.join(', '))
          onChange(parsed)
        }}
      />
      <datalist id={`${id}-suggestions`}>
        {MEDICAL_CONDITIONS.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      {hint && <FieldDescription>{hint}</FieldDescription>}
    </Field>
  )
}
