import { Plus, Trash2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import { EnumOptions } from '@/components/form/fields'
import { formatMoney } from '@/lib/format'
import { PARTY_TYPE_LABELS, RELATIONSHIPS } from '../labels'
import {
  emptyBeneficiary,
  emptyCoverage,
  emptyInsured,
  type BeneficiaryDraft,
  type CoverageDraft,
  type InsuredDraft,
  type PolicyholderDraft,
} from '../rules'
import type { PartyType } from '../types'

/** Controlled editors for each part of a contract an endorsement can replace. */

function Cell({ id, label, children, className }: { id: string; label: string; children: ReactNode; className?: string }) {
  return (
    <div className={className ?? 'flex flex-col gap-1'}>
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        {label}
      </Label>
      {children}
    </div>
  )
}

function RelationshipList() {
  return (
    <datalist id="policy-relationships">
      {RELATIONSHIPS.map((r) => (
        <option key={r} value={r} />
      ))}
    </datalist>
  )
}

export function PolicyholderEditor({
  value,
  onChange,
}: {
  value: PolicyholderDraft
  onChange: (value: PolicyholderDraft) => void
}) {
  const set = <K extends keyof PolicyholderDraft>(key: K, next: PolicyholderDraft[K]) => onChange({ ...value, [key]: next })
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Cell id="ph-partyType" label="Type">
        <NativeSelect
          id="ph-partyType"
          value={value.partyType}
          onChange={(e) => set('partyType', e.target.value as PartyType)}
          className="w-full"
        >
          <EnumOptions labels={PARTY_TYPE_LABELS} />
        </NativeSelect>
      </Cell>
      <Cell id="ph-fullName" label="Name">
        <Input id="ph-fullName" value={value.fullName} maxLength={255} onChange={(e) => set('fullName', e.target.value)} />
      </Cell>
      <Cell id="ph-dateOfBirth" label={value.partyType === 'ORGANIZATION' ? 'Incorporated on' : 'Date of birth'}>
        <Input id="ph-dateOfBirth" type="date" value={value.dateOfBirth} onChange={(e) => set('dateOfBirth', e.target.value)} />
      </Cell>
      <Cell id="ph-identification" label="Identification number">
        <Input
          id="ph-identification"
          value={value.identificationNumber}
          maxLength={100}
          onChange={(e) => set('identificationNumber', e.target.value)}
        />
      </Cell>
      <Cell id="ph-email" label="Email">
        <Input id="ph-email" type="email" value={value.email} maxLength={255} onChange={(e) => set('email', e.target.value)} />
      </Cell>
      <Cell id="ph-phone" label="Phone">
        <Input id="ph-phone" type="tel" value={value.phoneNumber} maxLength={50} onChange={(e) => set('phoneNumber', e.target.value)} />
      </Cell>
      <Cell id="ph-address" label="Address" className="flex flex-col gap-1 sm:col-span-2">
        <Textarea id="ph-address" rows={2} value={value.address} maxLength={1000} onChange={(e) => set('address', e.target.value)} />
      </Cell>
    </div>
  )
}

/** Shared behaviour of the list editors: change, remove and add rows, keyed by their draft key. */
function useRows<T extends { key: string }>(rows: T[], onChange: (rows: T[]) => void) {
  return {
    update: (key: string, patch: Partial<T>) => onChange(rows.map((row) => (row.key === key ? { ...row, ...patch } : row))),
    remove: (key: string) => onChange(rows.filter((row) => row.key !== key)),
    add: (row: T) => onChange([...rows, row]),
  }
}

function RowFrame({ index, label, onRemove, children }: { index: number; label: string; onRemove: () => void; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 rounded-md border p-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">
          {label} {index + 1}
        </span>
        <Button type="button" variant="ghost" size="icon-sm" onClick={onRemove} aria-label={`Remove ${label.toLowerCase()} ${index + 1}`}>
          <Trash2 aria-hidden />
        </Button>
      </div>
      {children}
    </div>
  )
}

export function InsuredPartiesEditor({ value, onChange }: { value: InsuredDraft[]; onChange: (value: InsuredDraft[]) => void }) {
  const rows = useRows(value, onChange)
  return (
    <div className="flex flex-col gap-3">
      <RelationshipList />
      {value.map((p, i) => (
        <RowFrame key={p.key} index={i} label="Insured party" onRemove={() => rows.remove(p.key)}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Cell id={`${p.key}-name`} label="Name">
              <Input id={`${p.key}-name`} value={p.fullName} maxLength={255} onChange={(e) => rows.update(p.key, { fullName: e.target.value })} />
            </Cell>
            <Cell id={`${p.key}-relationship`} label="Relationship">
              <Input
                id={`${p.key}-relationship`}
                list="policy-relationships"
                value={p.relationship}
                maxLength={50}
                onChange={(e) => rows.update(p.key, { relationship: e.target.value })}
              />
            </Cell>
            <Cell id={`${p.key}-dob`} label="Date of birth">
              <Input id={`${p.key}-dob`} type="date" value={p.dateOfBirth} onChange={(e) => rows.update(p.key, { dateOfBirth: e.target.value })} />
            </Cell>
            <Cell id={`${p.key}-gender`} label="Gender">
              <NativeSelect
                id={`${p.key}-gender`}
                value={p.gender.toUpperCase()}
                onChange={(e) => rows.update(p.key, { gender: e.target.value })}
                className="w-full"
              >
                <NativeSelectOption value="">Not recorded</NativeSelectOption>
                <NativeSelectOption value="MALE">Male</NativeSelectOption>
                <NativeSelectOption value="FEMALE">Female</NativeSelectOption>
                <NativeSelectOption value="OTHER">Other</NativeSelectOption>
              </NativeSelect>
            </Cell>
            <Cell id={`${p.key}-identification`} label="Identification number">
              <Input
                id={`${p.key}-identification`}
                value={p.identificationNumber}
                maxLength={100}
                onChange={(e) => rows.update(p.key, { identificationNumber: e.target.value })}
              />
            </Cell>
          </div>
        </RowFrame>
      ))}
      <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => rows.add(emptyInsured())}>
        <Plus aria-hidden />
        Add insured party
      </Button>
    </div>
  )
}

export function BeneficiariesEditor({
  value,
  onChange,
}: {
  value: BeneficiaryDraft[]
  onChange: (value: BeneficiaryDraft[]) => void
}) {
  const rows = useRows(value, onChange)
  const total = value.reduce((sum, b) => sum + (Number(b.allocationPercentage) || 0), 0)
  return (
    <div className="flex flex-col gap-3">
      <RelationshipList />
      {value.map((b, i) => (
        <RowFrame key={b.key} index={i} label="Beneficiary" onRemove={() => rows.remove(b.key)}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Cell id={`${b.key}-name`} label="Name">
              <Input id={`${b.key}-name`} value={b.fullName} maxLength={255} onChange={(e) => rows.update(b.key, { fullName: e.target.value })} />
            </Cell>
            <Cell id={`${b.key}-relationship`} label="Relationship">
              <Input
                id={`${b.key}-relationship`}
                list="policy-relationships"
                value={b.relationship}
                maxLength={50}
                onChange={(e) => rows.update(b.key, { relationship: e.target.value })}
              />
            </Cell>
            <Cell id={`${b.key}-identification`} label="Identification number">
              <Input
                id={`${b.key}-identification`}
                value={b.identificationNumber}
                maxLength={100}
                onChange={(e) => rows.update(b.key, { identificationNumber: e.target.value })}
              />
            </Cell>
            <Cell id={`${b.key}-allocation`} label="Allocation (%)">
              <Input
                id={`${b.key}-allocation`}
                type="number"
                min="0.01"
                max="100"
                step="0.01"
                value={b.allocationPercentage}
                onChange={(e) => rows.update(b.key, { allocationPercentage: e.target.value })}
              />
            </Cell>
          </div>
        </RowFrame>
      ))}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => rows.add(emptyBeneficiary())}>
          <Plus aria-hidden />
          Add beneficiary
        </Button>
        {value.length > 0 && (
          <span className={total === 100 ? 'text-sm text-muted-foreground' : 'text-sm text-destructive'}>
            Total allocation: <span className="tabular-nums">{+total.toFixed(2)}%</span> of 100%
          </span>
        )}
      </div>
      {value.length === 0 && <p className="text-sm text-muted-foreground">No beneficiaries: the policy will name none.</p>}
    </div>
  )
}

export function CoveragesEditor({
  value,
  onChange,
  currency,
}: {
  value: CoverageDraft[]
  onChange: (value: CoverageDraft[]) => void
  currency: string
}) {
  const rows = useRows(value, onChange)
  return (
    <div className="flex flex-col gap-3">
      {value.map((c, i) => (
        <RowFrame key={c.key} index={i} label="Coverage" onRemove={() => rows.remove(c.key)}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Cell id={`${c.key}-code`} label="Code">
              <Input
                id={`${c.key}-code`}
                className="font-mono uppercase"
                value={c.coverageCode}
                maxLength={50}
                onChange={(e) => rows.update(c.key, { coverageCode: e.target.value })}
              />
            </Cell>
            <Cell id={`${c.key}-name`} label="Name">
              <Input id={`${c.key}-name`} value={c.coverageName} maxLength={255} onChange={(e) => rows.update(c.key, { coverageName: e.target.value })} />
            </Cell>
            <Cell id={`${c.key}-sum`} label={`Sum insured (${currency})`}>
              <Input
                id={`${c.key}-sum`}
                type="number"
                min="0"
                step="0.01"
                value={c.sumInsured}
                onChange={(e) => rows.update(c.key, { sumInsured: e.target.value })}
              />
            </Cell>
            <Cell id={`${c.key}-premium`} label={`Premium (${currency})`}>
              <Input
                id={`${c.key}-premium`}
                type="number"
                min="0"
                step="0.01"
                value={c.premiumAmount}
                onChange={(e) => rows.update(c.key, { premiumAmount: e.target.value })}
              />
            </Cell>
          </div>
        </RowFrame>
      ))}
      <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => rows.add(emptyCoverage())}>
        <Plus aria-hidden />
        Add coverage
      </Button>
    </div>
  )
}

export function PremiumEditor({
  value,
  onChange,
  current,
  currency,
}: {
  value: string
  onChange: (value: string) => void
  current: number
  currency: string
}) {
  return (
    <div className="flex flex-col gap-1 sm:max-w-xs">
      <Label htmlFor="endorsement-premium" className="text-xs text-muted-foreground">
        New premium ({currency})
      </Label>
      <Input
        id="endorsement-premium"
        type="number"
        min="0.01"
        step="0.01"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <p className="text-xs text-muted-foreground">Now {formatMoney(current, currency)}.</p>
    </div>
  )
}
