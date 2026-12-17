import { CircleAlert, ListChecks, Plus } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router'
import { ButtonLink } from '@/components/button-link'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { useProductNames } from '@/features/products/hooks'
import { RuleSetStatusBadge } from '@/features/underwriting/components/badges'
import { RulesTable } from '@/features/underwriting/components/RulesTable'
import { underwritingErrorMessage } from '@/features/underwriting/errors'
import { useRuleSetInForce, useRuleSets } from '@/features/underwriting/hooks'
import { formatDateTime } from '@/lib/format'

/**
 * Underwriting rule sets by scope: the tenant default (no product) or one product. A product's
 * assessments use its own active version, else the tenant default, else the service's built-in rules.
 */
export function UnderwritingRulesPage() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const canManage = usePermission(PERMISSIONS.underwritingRuleManage)
  const productId = params.get('productId') || undefined
  const { data: products } = useProductNames()
  const { data: ruleSets, error, isPending } = useRuleSets({ productId, includeTenantDefault: !productId })
  const inForce = useRuleSetInForce(productId ?? null)

  const newLink = `/admin/underwriting-rules/new${productId ? `?productId=${productId}` : ''}`

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Underwriting rules</h1>
          <p className="text-muted-foreground">
            The rules that assess each application. A product uses its own active rule set, else the organization
            default, else the built-in rules.
          </p>
        </div>
        {canManage && (
          <ButtonLink to={newLink}>
            <Plus aria-hidden />
            New version
          </ButtonLink>
        )}
      </div>

      <Card>
        <CardContent>
          <NativeSelect
            aria-label="Scope"
            value={productId ?? ''}
            onChange={(event) => setParams(event.target.value ? { productId: event.target.value } : {})}
            className="w-full sm:w-96"
          >
            <NativeSelectOption value="">Organization default (all products)</NativeSelectOption>
            {Object.entries(products ?? {}).map(([id, p]) => (
              <NativeSelectOption key={id} value={id}>
                {p.name} ({p.code})
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </CardContent>
      </Card>

      {productId && inForce.data && (
        <Card className="gap-0 pb-0">
          <CardHeader className="pb-4">
            <CardTitle className="flex flex-wrap items-center gap-2">
              In force now: {inForce.data.name}
              {inForce.data.isBuiltIn ? (
                <Badge variant="secondary">Built-in</Badge>
              ) : inForce.data.productId ? (
                <Badge variant="secondary">Product</Badge>
              ) : (
                <Badge variant="secondary">Organization default</Badge>
              )}
            </CardTitle>
            <CardDescription>
              Version {inForce.data.version}
              {inForce.data.effectiveFrom && ` · since ${formatDateTime(inForce.data.effectiveFrom)}`}
              {inForce.data.effectiveTo && ` · until ${formatDateTime(inForce.data.effectiveTo)}`}
            </CardDescription>
          </CardHeader>
          <CardContent className="px-0">
            <RulesTable rules={inForce.data.rules} />
          </CardContent>
        </Card>
      )}

      {isPending ? (
        <Skeleton className="h-64 w-full" />
      ) : error || !ruleSets ? (
        <Alert variant="destructive">
          <CircleAlert aria-hidden />
          <AlertTitle>Could not load the rule sets</AlertTitle>
          <AlertDescription>{underwritingErrorMessage(error)}</AlertDescription>
        </Alert>
      ) : (
        <Card className="gap-0 pb-0">
          <CardHeader className="pb-4">
            <CardTitle>Versions</CardTitle>
            <CardDescription>Newest first. A draft takes effect once activated.</CardDescription>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-6">Rule set</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden md:table-cell">Effective</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Rules</TableHead>
                <TableHead className="hidden pr-6 lg:table-cell">Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ruleSets.map((ruleSet) => (
                <TableRow
                  key={ruleSet.id ?? ruleSet.version}
                  className={ruleSet.id ? 'cursor-pointer' : undefined}
                  onClick={() => ruleSet.id && navigate(`/admin/underwriting-rules/${ruleSet.id}`)}
                >
                  <TableCell className="pl-6">
                    <div className="font-medium">{ruleSet.name}</div>
                    <div className="text-xs text-muted-foreground">
                      Version {ruleSet.version}
                      {ruleSet.productId
                        ? ` · ${products?.[ruleSet.productId]?.name ?? 'product'}`
                        : ' · organization default'}
                    </div>
                  </TableCell>
                  <TableCell>
                    <RuleSetStatusBadge status={ruleSet.status} />
                  </TableCell>
                  <TableCell className="hidden text-sm md:table-cell">
                    {ruleSet.effectiveFrom ? formatDateTime(ruleSet.effectiveFrom) : '—'}
                    {ruleSet.effectiveTo && <span className="text-muted-foreground"> → {formatDateTime(ruleSet.effectiveTo)}</span>}
                  </TableCell>
                  <TableCell className="hidden text-right tabular-nums sm:table-cell">{ruleSet.rules.length}</TableCell>
                  <TableCell className="hidden pr-6 text-sm lg:table-cell">{formatDateTime(ruleSet.createdAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {ruleSets.length === 0 && (
            <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
              <ListChecks className="size-8 text-muted-foreground" aria-hidden />
              <p className="font-medium">No rule sets in this scope</p>
              <p className="text-sm text-muted-foreground">
                {productId
                  ? 'Assessments of this product use the rule set shown above.'
                  : 'Assessments use the built-in rules until a version is activated.'}
              </p>
            </div>
          )}
        </Card>
      )}
    </div>
  )
}
