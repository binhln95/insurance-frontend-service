import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { EnumOptions, FormField } from '@/components/form/fields'
import { formReader } from '@/components/form/form-reader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { FormDialog, ReasonField } from '@/features/quotations/components/dialogs'
import { underwritingErrorMessage } from '../errors'
import { useCaseMutation } from '../hooks'
import { codeLabel, CONDITION_TYPE_LABELS, DECISION_LABELS, DECISION_REASON_CODES } from '../labels'
import { splitList } from '../rules'
import type { ConditionInput, ConditionType, UnderwritingCase } from '../types'

type FinalDecision = 'APPROVED' | 'APPROVED_WITH_CONDITIONS' | 'DECLINED'

type ConditionDraft = { key: number; type: ConditionType; code: string; description: string }

/** Codes the rules raised on this case, offered first as reasons. */
function suggestedReasons(underwritingCase: UnderwritingCase): string[] {
  const raised = underwritingCase.referral?.reasonCodes ?? []
  return [...new Set([...raised, ...DECISION_REASON_CODES])]
}

/**
 * The underwriter's decision on a referred case. The server requires conditions to approve with
 * conditions and a reason code to decline; requesting information has its own dialog.
 */
export function DecisionDialog({
  open,
  onOpenChange,
  underwritingCase,
  allowed,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  underwritingCase: UnderwritingCase
  allowed: { approve: boolean; reject: boolean }
}) {
  const options: FinalDecision[] = [
    ...(allowed.approve ? (['APPROVED', 'APPROVED_WITH_CONDITIONS'] as const) : []),
    ...(allowed.reject ? (['DECLINED'] as const) : []),
  ]
  const [decisionType, setDecisionType] = useState<FinalDecision>(options[0] ?? 'APPROVED')
  const [conditions, setConditions] = useState<ConditionDraft[]>([])
  const [nextKey, setNextKey] = useState(1)
  const decide = useCaseMutation('submitManualUnderwritingDecision')
  const reasons = suggestedReasons(underwritingCase)

  function addCondition() {
    setConditions((list) => [...list, { key: nextKey, type: 'EXCLUSION', code: '', description: '' }])
    setNextKey((k) => k + 1)
  }

  function updateCondition(key: number, change: Partial<ConditionDraft>) {
    setConditions((list) => list.map((c) => (c.key === key ? { ...c, ...change } : c)))
  }

  function handleOpenChange(next: boolean) {
    if (!next) {
      setConditions([])
      setDecisionType(options[0] ?? 'APPROVED')
    }
    onOpenChange(next)
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={handleOpenChange}
      title="Decide this case"
      description="The decision completes the case and is sent to the application."
      submitLabel={decisionType === 'DECLINED' ? 'Decline' : 'Approve'}
      destructive={decisionType === 'DECLINED'}
      wide
      errorMessage={underwritingErrorMessage}
      onSubmit={async (form) => {
        const read = formReader(form)
        const reasonCodes = [...read.all('reasonCode'), ...splitList(read.text('otherReasons'), true)]
        const attached: ConditionInput[] =
          decisionType === 'APPROVED_WITH_CONDITIONS'
            ? conditions.map((c) => ({ type: c.type, code: c.code.trim().toUpperCase(), description: c.description.trim() }))
            : []
        if (decisionType === 'DECLINED' && reasonCodes.length === 0) {
          throw new Error('Choose or type at least one reason for declining.')
        }
        if (decisionType === 'APPROVED_WITH_CONDITIONS') {
          if (attached.length === 0) throw new Error('Add at least one condition.')
          if (attached.some((c) => !c.code || !c.description)) throw new Error('Every condition needs a code and a description.')
        }
        await decide.mutateAsync({
          underwritingCaseId: underwritingCase.id,
          decisionType,
          reasonCodes,
          conditions: attached.length > 0 ? attached : undefined,
          note: read.text('note'),
        })
        toast.success(`Decision recorded: ${DECISION_LABELS[decisionType].toLowerCase()}.`)
      }}
    >
      {(errors) => (
        <>
          <FormField id="decisionType" label="Decision" error={errors.decisiontype}>
            <NativeSelect
              id="decisionType"
              value={decisionType}
              onChange={(event) => {
                const next = event.target.value as FinalDecision
                setDecisionType(next)
                if (next === 'APPROVED_WITH_CONDITIONS' && conditions.length === 0) addCondition()
              }}
              className="w-full"
            >
              {options.map((option) => (
                <NativeSelectOption key={option} value={option}>
                  {DECISION_LABELS[option]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </FormField>

          {decisionType === 'APPROVED_WITH_CONDITIONS' && (
            <fieldset className="flex flex-col gap-3">
              <legend className="mb-2 text-sm font-medium">Conditions</legend>
              {conditions.map((condition, index) => (
                <div key={condition.key} className="grid gap-2 rounded-lg border p-3 sm:grid-cols-[10rem_8rem_1fr_auto]">
                  <NativeSelect
                    aria-label={`Condition ${index + 1} type`}
                    value={condition.type}
                    onChange={(event) => updateCondition(condition.key, { type: event.target.value as ConditionType })}
                    className="w-full"
                  >
                    <EnumOptions labels={CONDITION_TYPE_LABELS} />
                  </NativeSelect>
                  <Input
                    aria-label={`Condition ${index + 1} code`}
                    placeholder="Code"
                    maxLength={100}
                    className="font-mono uppercase placeholder:font-sans placeholder:normal-case"
                    value={condition.code}
                    onChange={(event) => updateCondition(condition.key, { code: event.target.value })}
                  />
                  <Input
                    aria-label={`Condition ${index + 1} description`}
                    placeholder="Description, e.g. Excludes treatment of asthma"
                    maxLength={1000}
                    value={condition.description}
                    onChange={(event) => updateCondition(condition.key, { description: event.target.value })}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove condition ${index + 1}`}
                    onClick={() => setConditions((list) => list.filter((c) => c.key !== condition.key))}
                  >
                    <Trash2 aria-hidden />
                  </Button>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" className="w-fit" onClick={addCondition}>
                <Plus aria-hidden />
                Add condition
              </Button>
            </fieldset>
          )}

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-medium">
              Reasons
              {decisionType !== 'DECLINED' && <span className="font-normal text-muted-foreground"> (optional)</span>}
            </legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {reasons.map((code) => (
                <label key={code} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="reasonCode" value={code} className="size-4 accent-primary" />
                  {codeLabel(code)}
                </label>
              ))}
            </div>
            <Input name="otherReasons" aria-label="Other reason codes" placeholder="Other codes, comma separated" />
          </fieldset>

          <ReasonField name="note" label="Note" required={false} error={errors.note} hint="Why you decided this way." />
        </>
      )}
    </FormDialog>
  )
}
