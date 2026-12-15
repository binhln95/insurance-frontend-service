import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { CountryList } from '@/components/form/country'
import { EnumOptions, FormField } from '@/components/form/fields'
import { formReader } from '@/components/form/form-reader'
import { ItemMenu } from '@/components/form/ItemMenu'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { Separator } from '@/components/ui/separator'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { GENDER_LABELS } from '@/features/quotations/labels'
import type { PartyGender } from '@/features/quotations/types'
import { formatDate } from '@/lib/format'
import { useApplicationMutation } from '../hooks'
import { INSURED_PARTY_TYPE_LABELS, isEditable } from '../labels'
import { partyToInput } from '../rules'
import type { Application, InsuredParty, InsuredPartyInput, InsuredPartyType } from '../types'
import { ConfirmDialog, FormDialog } from './dialogs'
import { readIdentification } from '../form'
import { IdentificationFields } from './party-fields'

const MAX_PARTIES = 20

/**
 * The people (or things) covered. Each quoted person starts here with a birth date; names and
 * identification are completed before submission. Saving sends the whole list.
 */
export function InsuredPartiesSection({ application }: { application: Application }) {
  const canEdit = usePermission(PERMISSIONS.applicationUpdate) && isEditable(application.status)
  const [editing, setEditing] = useState<{ index: number | null } | null>(null)
  const [removing, setRemoving] = useState<number | null>(null)
  const update = useApplicationMutation('updateApplication')
  const parties = application.insuredParties

  async function save(list: InsuredPartyInput[]) {
    await update.mutateAsync({ applicationId: application.id, insuredParties: list })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Insured parties</CardTitle>
        <CardDescription>
          Every insured person needs a date of birth and an identification, and the people must match the{' '}
          {application.acceptedQuotation.insureds.length} quoted.
        </CardDescription>
        {canEdit && parties.length < MAX_PARTIES && (
          <CardAction>
            <Button variant="outline" size="sm" onClick={() => setEditing({ index: null })}>
              <Plus aria-hidden />
              Add
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        {parties.length === 0 ? (
          <p className="text-sm text-muted-foreground">No insured parties.</p>
        ) : (
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-3">Name</TableHead>
                  <TableHead className="hidden sm:table-cell">Type</TableHead>
                  <TableHead>Date of birth</TableHead>
                  <TableHead>Identification</TableHead>
                  <TableHead className="w-10 pr-3" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {parties.map((party, index) => {
                  const info = party.information
                  const isPerson = party.partyType === 'PERSON'
                  return (
                    <TableRow key={party.id}>
                      <TableCell className="pl-3">
                        <div className="font-medium">{info.name}</div>
                        {party.relationship && (
                          <div className="text-xs text-muted-foreground">{party.relationship}</div>
                        )}
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        {INSURED_PARTY_TYPE_LABELS[party.partyType]}
                      </TableCell>
                      <TableCell>
                        {info.dateOfBirth ? (
                          formatDate(info.dateOfBirth)
                        ) : isPerson ? (
                          <Badge variant="outline" className="text-amber-700 dark:text-amber-300">Missing</Badge>
                        ) : (
                          '—'
                        )}
                      </TableCell>
                      <TableCell>
                        {info.identification ? (
                          <span className="text-sm">
                            {info.identification.type} {info.identification.number}
                          </span>
                        ) : isPerson ? (
                          <Badge variant="outline" className="text-amber-700 dark:text-amber-300">Missing</Badge>
                        ) : (
                          '—'
                        )}
                      </TableCell>
                      <TableCell className="pr-3">
                        {canEdit && (
                          <ItemMenu
                            label={info.name}
                            actions={[
                              { label: 'Edit', icon: Pencil, onSelect: () => setEditing({ index }) },
                              { label: 'Remove', icon: Trash2, destructive: true, onSelect: () => setRemoving(index) },
                            ]}
                          />
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      {canEdit && (
        <>
          <PartyDialog
            key={editing ? `${editing.index ?? 'new'}` : 'closed'}
            open={editing != null}
            onOpenChange={(open) => !open && setEditing(null)}
            party={editing?.index != null ? parties[editing.index]! : null}
            onSave={async (input) => {
              const list = parties.map(partyToInput)
              if (editing?.index != null) list[editing.index] = input
              else list.push(input)
              await save(list)
              toast.success(editing?.index != null ? 'Insured party updated.' : 'Insured party added.')
            }}
            errorIndex={editing?.index ?? parties.length}
          />
          <ConfirmDialog
            open={removing != null}
            onOpenChange={(open) => !open && setRemoving(null)}
            title={`Remove ${removing != null ? parties[removing]?.information.name : ''}?`}
            description="If this person was quoted, the application can only be submitted once the insured people match the quote again."
            confirmLabel="Remove"
            onConfirm={async () => {
              await save(parties.filter((_, i) => i !== removing).map(partyToInput))
              toast.success('Insured party removed.')
            }}
          />
        </>
      )}
    </Card>
  )
}

function PartyDialog({
  open,
  onOpenChange,
  party,
  onSave,
  errorIndex,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  party: InsuredParty | null
  onSave: (input: InsuredPartyInput) => Promise<void>
  /** The party's position in the list sent, to find its errors. */
  errorIndex: number
}) {
  const [type, setType] = useState<InsuredPartyType>(party?.partyType ?? 'PERSON')
  const info = party?.information
  const isPerson = type === 'PERSON'

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={party ? `Edit ${info?.name}` : 'Add insured party'}
      submitLabel={party ? 'Save' : 'Add'}
      wide
      onSubmit={async (form) => {
        const read = formReader(form)
        await onSave({
          name: read.required('name'),
          partyType: type,
          relationship: read.upper('relationship'),
          dateOfBirth: isPerson ? read.text('dateOfBirth') : null,
          gender: isPerson ? ((read.text('gender') ?? 'UNKNOWN') as PartyGender) : null,
          identification: readIdentification(read, 'identification'),
          description: read.text('description'),
          attributes: info?.attributes ?? [],
        })
      }}
    >
      {(allErrors) => {
        // Errors of this party only, keyed without the list position.
        const prefix = `insuredparties[${errorIndex}].`
        const errors = Object.fromEntries(
          Object.entries(allErrors)
            .filter(([key]) => key.startsWith(prefix))
            .map(([key, message]) => [key.slice(prefix.length), message]),
        )
        return (
          <div className="flex max-h-[60vh] flex-col gap-4 overflow-y-auto px-1">
            <CountryList />
            <div className="grid gap-4 sm:grid-cols-[10rem_1fr_12rem]">
              <FormField id="party-type" label="Type">
                <NativeSelect
                  id="party-type"
                  value={type}
                  onChange={(event) => setType(event.target.value as InsuredPartyType)}
                  className="w-full"
                >
                  <EnumOptions labels={INSURED_PARTY_TYPE_LABELS} />
                </NativeSelect>
              </FormField>
              <FormField id="name" label={isPerson ? 'Full name' : 'Name'} error={errors['name'] ?? errors['information.name']}>
                <Input id="name" name="name" required maxLength={200} defaultValue={info?.name} />
              </FormField>
              <FormField id="relationship" label="Relationship" optional hint="e.g. SELF, SPOUSE, CHILD.">
                <Input
                  id="relationship"
                  name="relationship"
                  maxLength={50}
                  defaultValue={party?.relationship ?? ''}
                  className="uppercase"
                />
              </FormField>
            </div>
            {isPerson ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField id="dateOfBirth" label="Date of birth" error={errors['dateofbirth']} hint="Must match the quoted birth date.">
                  <Input id="dateOfBirth" name="dateOfBirth" type="date" defaultValue={info?.dateOfBirth ?? ''} />
                </FormField>
                <FormField id="gender" label="Gender">
                  <NativeSelect id="gender" name="gender" defaultValue={info?.gender ?? 'UNKNOWN'} className="w-full">
                    <EnumOptions labels={GENDER_LABELS} />
                  </NativeSelect>
                </FormField>
              </div>
            ) : (
              <FormField id="description" label="Description" optional hint="What is covered, e.g. the property address.">
                <Input id="description" name="description" maxLength={500} defaultValue={info?.description ?? ''} />
              </FormField>
            )}
            <Separator />
            <IdentificationFields
              prefix="identification"
              value={info?.identification ?? null}
              errors={errors}
              errorPrefix=""
            />
          </div>
        )
      }}
    </FormDialog>
  )
}
