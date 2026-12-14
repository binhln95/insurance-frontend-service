import { BadgeDollarSign, Layers, Pencil, Plus, ShieldPlus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { ItemMenu } from '@/components/form/ItemMenu'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { formatMoney } from '@/lib/format'
import { useVersionMutation } from '../hooks'
import { formatLimit, PREMIUM_BASIS_LABELS } from '../labels'
import type { Benefit, Coverage, Plan, ProductVersion } from '../types'
import { ConfirmDialog } from './dialogs'
import { BenefitDialog, CoverageDialog, PlanDialog, PremiumDialog } from './PlanDialogs'

type DialogState =
  | { kind: 'addPlan' }
  | { kind: 'editPlan'; plan: Plan }
  | { kind: 'removePlan'; plan: Plan }
  | { kind: 'premium'; plan: Plan }
  | { kind: 'addCoverage'; plan: Plan }
  | { kind: 'editCoverage'; plan: Plan; coverage: Coverage }
  | { kind: 'removeCoverage'; plan: Plan; coverage: Coverage }
  | { kind: 'addBenefit'; plan: Plan; coverage: Coverage }
  | { kind: 'editBenefit'; plan: Plan; coverage: Coverage; benefit: Benefit }
  | { kind: 'removeBenefit'; plan: Plan; coverage: Coverage; benefit: Benefit }
  | null

const MAX_PLANS = 20

export function PlansSection({ version, editable }: { version: ProductVersion; editable: boolean }) {
  const canReadPricing = usePermission(PERMISSIONS.productPricingRead)
  const canManagePricing = usePermission(PERMISSIONS.productPricingManage) && version.status === 'DRAFT'
  const removePlan = useVersionMutation('removePlan')
  const removeCoverage = useVersionMutation('removeCoverage')
  const removeBenefit = useVersionMutation('removeBenefit')
  const [dialog, setDialog] = useState<DialogState>(null)
  const close = (open: boolean) => !open && setDialog(null)
  const currency = version.currency

  return (
    <Card>
      <CardHeader>
        <CardTitle>Plans</CardTitle>
        <CardDescription>
          The tiers a customer picks from. Each needs at least one coverage with a benefit
          {canReadPricing ? ', and a premium' : ''}.
        </CardDescription>
        {editable && (
          <CardAction>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDialog({ kind: 'addPlan' })}
              disabled={version.plans.length >= MAX_PLANS}
            >
              <Plus aria-hidden />
              Add plan
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {version.plans.length === 0 && (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed px-4 py-10 text-center">
            <Layers className="size-8 text-muted-foreground" aria-hidden />
            <p className="font-medium">No plans yet</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              {editable
                ? 'Add a plan, such as Basic or Premium, then its coverages and benefits.'
                : 'This version has no plans.'}
            </p>
          </div>
        )}

        {version.plans.map((plan) => (
          <section key={plan.id} aria-label={`Plan ${plan.name}`} className="rounded-lg border">
            <header className="flex flex-wrap items-start gap-3 border-b px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold">{plan.name}</h3>
                  <Badge variant="outline" className="font-mono font-normal">
                    {plan.code}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  {plan.annualLimit != null
                    ? `Annual limit ${formatMoney(plan.annualLimit, currency)}`
                    : 'No overall annual limit'}
                  {plan.description ? ` · ${plan.description}` : ''}
                </p>
              </div>
              {editable && (
                <ItemMenu
                  label={plan.name}
                  actions={[
                    { label: 'Edit plan', icon: Pencil, onSelect: () => setDialog({ kind: 'editPlan', plan }) },
                    { label: 'Add coverage', icon: ShieldPlus, onSelect: () => setDialog({ kind: 'addCoverage', plan }) },
                    {
                      label: 'Remove plan',
                      icon: Trash2,
                      destructive: true,
                      onSelect: () => setDialog({ kind: 'removePlan', plan }),
                    },
                  ]}
                />
              )}
            </header>

            {canReadPricing && (
              <div className="flex flex-wrap items-start gap-3 border-b bg-muted/30 px-4 py-3">
                <BadgeDollarSign className="mt-0.5 size-4 text-muted-foreground" aria-hidden />
                <div className="min-w-0 flex-1 text-sm">
                  {!plan.premium ? (
                    <span className="text-muted-foreground">No premium set yet.</span>
                  ) : plan.premium.basis === 'FLAT' ? (
                    <span>
                      <span className="font-medium">{formatMoney(plan.premium.flatAnnualPremium, currency)}</span>{' '}
                      <span className="text-muted-foreground">per year, flat</span>
                    </span>
                  ) : (
                    <div className="flex flex-col gap-1">
                      <span className="text-muted-foreground">{PREMIUM_BASIS_LABELS.AGE_BANDED}, per year</span>
                      <div className="flex flex-wrap gap-1">
                        {plan.premium.ageBands.map((band) => (
                          <Badge key={band.minAge} variant="secondary" className="font-normal">
                            {band.minAge}–{band.maxAge}: {formatMoney(band.annualPremium, currency)}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                {canManagePricing && (
                  <Button variant="outline" size="sm" onClick={() => setDialog({ kind: 'premium', plan })}>
                    {plan.premium ? 'Change premium' : 'Set premium'}
                  </Button>
                )}
              </div>
            )}

            <div className="flex flex-col gap-3 p-4">
              {plan.coverages.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No coverages yet.
                  {editable && (
                    <Button variant="link" size="sm" className="h-auto px-1" onClick={() => setDialog({ kind: 'addCoverage', plan })}>
                      Add one
                    </Button>
                  )}
                </p>
              ) : (
                plan.coverages.map((coverage) => (
                  <CoverageBlock
                    key={coverage.id}
                    coverage={coverage}
                    currency={currency}
                    editable={editable}
                    onEdit={() => setDialog({ kind: 'editCoverage', plan, coverage })}
                    onRemove={() => setDialog({ kind: 'removeCoverage', plan, coverage })}
                    onAddBenefit={() => setDialog({ kind: 'addBenefit', plan, coverage })}
                    onEditBenefit={(benefit) => setDialog({ kind: 'editBenefit', plan, coverage, benefit })}
                    onRemoveBenefit={(benefit) => setDialog({ kind: 'removeBenefit', plan, coverage, benefit })}
                  />
                ))
              )}
            </div>
          </section>
        ))}
      </CardContent>

      {/* Dialogs mount when opened, so their fields start from the item being edited. */}
      {(dialog?.kind === 'addPlan' || dialog?.kind === 'editPlan') && (
        <PlanDialog open onOpenChange={close} version={version} plan={dialog.kind === 'editPlan' ? dialog.plan : undefined} />
      )}
      {dialog?.kind === 'premium' && <PremiumDialog open onOpenChange={close} version={version} plan={dialog.plan} />}
      {(dialog?.kind === 'addCoverage' || dialog?.kind === 'editCoverage') && (
        <CoverageDialog
          open
          onOpenChange={close}
          version={version}
          plan={dialog.plan}
          coverage={dialog.kind === 'editCoverage' ? dialog.coverage : undefined}
        />
      )}
      {(dialog?.kind === 'addBenefit' || dialog?.kind === 'editBenefit') && (
        <BenefitDialog
          open
          onOpenChange={close}
          version={version}
          plan={dialog.plan}
          coverage={dialog.coverage}
          benefit={dialog.kind === 'editBenefit' ? dialog.benefit : undefined}
        />
      )}

      <ConfirmDialog
        open={dialog?.kind === 'removePlan'}
        onOpenChange={close}
        title="Remove plan?"
        description={
          dialog?.kind === 'removePlan'
            ? `${dialog.plan.name} is removed with its coverages, benefits, premium and plan-specific eligibility rules.`
            : ''
        }
        confirmLabel="Remove"
        onConfirm={async () => {
          if (dialog?.kind !== 'removePlan') return
          await removePlan.mutateAsync({ versionId: version.id, planId: dialog.plan.id })
          toast.success('Plan removed.')
        }}
      />
      <ConfirmDialog
        open={dialog?.kind === 'removeCoverage'}
        onOpenChange={close}
        title="Remove coverage?"
        description={
          dialog?.kind === 'removeCoverage' ? `${dialog.coverage.name} is removed from ${dialog.plan.name}, with its benefits.` : ''
        }
        confirmLabel="Remove"
        onConfirm={async () => {
          if (dialog?.kind !== 'removeCoverage') return
          await removeCoverage.mutateAsync({ versionId: version.id, planId: dialog.plan.id, coverageId: dialog.coverage.id })
          toast.success('Coverage removed.')
        }}
      />
      <ConfirmDialog
        open={dialog?.kind === 'removeBenefit'}
        onOpenChange={close}
        title="Remove benefit?"
        description={dialog?.kind === 'removeBenefit' ? `${dialog.benefit.name} is removed from ${dialog.coverage.name}.` : ''}
        confirmLabel="Remove"
        onConfirm={async () => {
          if (dialog?.kind !== 'removeBenefit') return
          await removeBenefit.mutateAsync({
            versionId: version.id,
            planId: dialog.plan.id,
            coverageId: dialog.coverage.id,
            benefitId: dialog.benefit.id,
          })
          toast.success('Benefit removed.')
        }}
      />
    </Card>
  )
}

function CoverageBlock({
  coverage,
  currency,
  editable,
  onEdit,
  onRemove,
  onAddBenefit,
  onEditBenefit,
  onRemoveBenefit,
}: {
  coverage: Coverage
  currency: string
  editable: boolean
  onEdit: () => void
  onRemove: () => void
  onAddBenefit: () => void
  onEditBenefit: (benefit: Benefit) => void
  onRemoveBenefit: (benefit: Benefit) => void
}) {
  const terms = [
    coverage.waitingPeriodDays ? `${coverage.waitingPeriodDays}-day waiting period` : null,
    coverage.deductibleAmount != null ? `${formatMoney(coverage.deductibleAmount, currency)} deductible` : null,
    coverage.coPaymentPercentage != null ? `${coverage.coPaymentPercentage}% co-payment` : null,
  ].filter(Boolean)

  return (
    <div className="rounded-md border bg-card">
      <div className="flex items-start gap-3 px-3 py-2.5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium">{coverage.name}</span>
            <span className="font-mono text-xs text-muted-foreground">{coverage.code}</span>
            {coverage.isOptional && <Badge variant="secondary">Optional</Badge>}
          </div>
          {(terms.length > 0 || coverage.description) && (
            <p className="text-xs text-muted-foreground">
              {[coverage.description, ...terms].filter(Boolean).join(' · ')}
            </p>
          )}
          {coverage.exclusions.length > 0 && (
            <p className="mt-1 text-xs text-muted-foreground">
              <span className="font-medium">Excludes:</span> {coverage.exclusions.join('; ')}
            </p>
          )}
        </div>
        {editable && (
          <ItemMenu
            label={coverage.name}
            actions={[
              { label: 'Edit coverage', icon: Pencil, onSelect: onEdit },
              { label: 'Add benefit', icon: Plus, onSelect: onAddBenefit },
              { label: 'Remove coverage', icon: Trash2, destructive: true, onSelect: onRemove },
            ]}
          />
        )}
      </div>
      {coverage.benefits.length === 0 ? (
        <p className="border-t px-3 py-2 text-xs text-muted-foreground">
          No benefits yet.
          {editable && (
            <Button variant="link" size="sm" className="h-auto px-1 text-xs" onClick={onAddBenefit}>
              Add one
            </Button>
          )}
        </p>
      ) : (
        <ul className="divide-y border-t">
          {coverage.benefits.map((benefit) => (
            <li key={benefit.id} className="flex items-center gap-3 px-3 py-2 text-sm">
              <span className="min-w-0 flex-1">
                {benefit.name}
                {benefit.description && <span className="text-muted-foreground"> · {benefit.description}</span>}
              </span>
              <span className="shrink-0 text-right font-medium tabular-nums">{formatLimit(benefit.limit, currency)}</span>
              {editable && (
                <ItemMenu
                  label={benefit.name}
                  actions={[
                    { label: 'Edit benefit', icon: Pencil, onSelect: () => onEditBenefit(benefit) },
                    { label: 'Remove benefit', icon: Trash2, destructive: true, onSelect: () => onRemoveBenefit(benefit) },
                  ]}
                />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
