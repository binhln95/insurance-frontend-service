import { ArrowLeft, CircleAlert, Plus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { ButtonLink } from '@/components/button-link'
import { FormField } from '@/components/form/fields'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { EnumOptions } from '@/components/form/fields'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { useProductNames } from '@/features/products/hooks'
import { RuleEditor } from '@/features/underwriting/components/RuleEditor'
import { underwritingErrorMessage } from '@/features/underwriting/errors'
import { useCreateRuleSet, useRuleSet, useRuleSetInForce, useRuleSets } from '@/features/underwriting/hooks'
import { RULE_TYPE_LABELS } from '@/features/underwriting/labels'
import { BUILT_IN_RULES, emptyRule, ruleProblems, ruleSetProblems, ruleToInput } from '@/features/underwriting/rules'
import type { RuleType, UnderwritingRuleInput, UnderwritingRuleSet } from '@/features/underwriting/types'

/**
 * A new rule set version for a scope, as a draft. It starts from the version given in `from`, else what is in
 * force for the product, else the latest organization default, else the built-in rules.
 */
export function NewRuleSetPage() {
  const [params] = useSearchParams()
  const productId = params.get('productId') || null
  const fromId = params.get('from')
  const from = useRuleSet(fromId ?? '', !!fromId)
  const inForce = useRuleSetInForce(fromId ? null : productId)
  const defaults = useRuleSets({ includeTenantDefault: true, status: 'ACTIVE' }, !fromId && !productId)

  const backTo = `/admin/underwriting-rules${productId ? `?productId=${productId}` : ''}`
  const back = (
    <ButtonLink to={backTo} variant="ghost" size="sm" className="-ml-2 w-fit">
      <ArrowLeft aria-hidden />
      Underwriting rules
    </ButtonLink>
  )

  let source: UnderwritingRuleSet | null | undefined
  let loading = false
  let error: unknown = null
  if (fromId) {
    ;({ data: source, isPending: loading, error } = from)
  } else if (productId) {
    ;({ data: source, isPending: loading, error } = inForce)
  } else {
    loading = defaults.isPending
    source = defaults.data?.find((r) => !r.productId) ?? null
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-6">
        {back}
        <Skeleton className="h-96 w-full" />
      </div>
    )
  }
  if (error) {
    return (
      <div className="flex flex-col gap-6">
        {back}
        <Alert variant="destructive">
          <CircleAlert aria-hidden />
          <AlertTitle>Could not load the starting rules</AlertTitle>
          <AlertDescription>{underwritingErrorMessage(error)}</AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {back}
      <RuleSetForm productId={productId} source={source ?? null} backTo={backTo} />
    </div>
  )
}

function RuleSetForm({
  productId,
  source,
  backTo,
}: {
  productId: string | null
  source: UnderwritingRuleSet | null
  backTo: string
}) {
  const navigate = useNavigate()
  const { data: products } = useProductNames()
  const create = useCreateRuleSet()
  const initial = source ? [...source.rules].sort((a, b) => a.priority - b.priority).map(ruleToInput) : BUILT_IN_RULES
  // Each drafted rule keeps a local key, so its editor keeps its state when rules move or are removed.
  const [drafts, setDrafts] = useState(() => initial.map((rule, i) => ({ key: i, rule })))
  const [nextKey, setNextKey] = useState(initial.length)
  const rules = drafts.map((d) => d.rule)
  const [newType, setNewType] = useState<RuleType>('MAXIMUM_AGE')
  const [submitError, setSubmitError] = useState<unknown>(null)
  const scope = productId ? (products?.[productId]?.name ?? 'this product') : 'the organization default'

  const problems = [...ruleSetProblems(rules), ...rules.flatMap((r, i) => ruleProblems(r).map((p) => `Rule ${i + 1}: ${p}`))]

  function update(index: number, rule: UnderwritingRuleInput) {
    setDrafts((list) => list.map((d, i) => (i === index ? { ...d, rule } : d)))
  }

  /** Swaps two neighbouring rules, and their priorities, so the order on screen stays the order they run. */
  function move(index: number, offset: -1 | 1) {
    setDrafts((list) => {
      const other = index + offset
      if (other < 0 || other >= list.length) return list
      const next = [...list]
      const a = next[index]!
      const b = next[other]!
      next[index] = { key: b.key, rule: { ...b.rule, priority: a.rule.priority } }
      next[other] = { key: a.key, rule: { ...a.rule, priority: b.rule.priority } }
      return next
    })
  }

  function addRule() {
    const priority = Math.max(0, ...rules.map((r) => r.priority)) + 10
    setDrafts((list) => [...list, { key: nextKey, rule: emptyRule(newType, priority) }])
    setNextKey((k) => k + 1)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const name = String(data.get('name') ?? '').trim()
    const description = String(data.get('description') ?? '').trim() || null
    setSubmitError(null)
    try {
      const created = await create.mutateAsync({
        name,
        description,
        productId,
        rules: rules.map((r) => ({ ...r, code: r.code.trim(), name: r.name.trim() })),
      })
      toast.success('Draft rule set created. Activate it to put it in force.')
      navigate(created.id ? `/admin/underwriting-rules/${created.id}` : backTo)
    } catch (err) {
      setSubmitError(err)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">New rule set version</h1>
        <p className="text-muted-foreground">
          For {scope}. Starts from {source ? `${source.name} (version ${source.version})` : 'the built-in rules'}; it is saved
          as a draft and takes effect once activated.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Details</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <FormField id="name" label="Name">
            <Input id="name" name="name" required maxLength={200} defaultValue={source?.name ?? 'Underwriting rules'} />
          </FormField>
          <FormField id="description" label="Description" optional>
            <Textarea id="description" name="description" rows={2} maxLength={2000} defaultValue={source?.description ?? ''} />
          </FormField>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-4">
        {drafts.map(({ key, rule }, index) => (
          <RuleEditor
            key={`${key}-${rule.ruleType}`}
            rule={rule}
            index={index}
            count={rules.length}
            onChange={(next) => update(index, next)}
            onRemove={() => setDrafts((list) => list.filter((_, i) => i !== index))}
            onMove={(offset) => move(index, offset)}
          />
        ))}
      </div>

      <Card>
        <CardContent className="flex flex-wrap items-center gap-2">
          <NativeSelect aria-label="Type of the new rule" value={newType} onChange={(event) => setNewType(event.target.value as RuleType)}>
            <EnumOptions labels={RULE_TYPE_LABELS} />
          </NativeSelect>
          <Button type="button" variant="outline" onClick={addRule}>
            <Plus aria-hidden />
            Add rule
          </Button>
        </CardContent>
      </Card>

      {submitError != null && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{underwritingErrorMessage(submitError)}</AlertDescription>
        </Alert>
      )}
      {problems.length > 0 && (
        <Alert variant="destructive">
          <AlertTitle>Fix these before saving</AlertTitle>
          <AlertDescription>
            <ul className="list-disc pl-4">
              {problems.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <div className="flex justify-end gap-2">
        <ButtonLink to={backTo} variant="outline">
          Cancel
        </ButtonLink>
        <Button type="submit" disabled={problems.length > 0 || create.isPending}>
          {create.isPending ? 'Saving…' : 'Save draft'}
        </Button>
      </div>
    </form>
  )
}
