import { FileCheck2, FileClock, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { FormField } from '@/components/form/fields'
import { formReader } from '@/components/form/form-reader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { useApplicationMutation } from '../hooks'
import { isEditable } from '../labels'
import { documentsToInput } from '../rules'
import type { Application } from '../types'
import { ConfirmDialog, FormDialog } from './dialogs'

const DOCUMENT_TYPES = ['PROOF_OF_IDENTITY', 'PROOF_OF_ADDRESS', 'MEDICAL_REPORT', 'BUSINESS_REGISTRATION', 'SIGNED_DECLARATION']

/**
 * References to the documents supporting the application (the files themselves live in a document
 * store). A document with a reference counts as provided; one without is still pending.
 */
export function DocumentsSection({ application }: { application: Application }) {
  const canEdit = usePermission(PERMISSIONS.applicationUpdate) && isEditable(application.status)
  const [adding, setAdding] = useState(false)
  const [removing, setRemoving] = useState<number | null>(null)
  const update = useApplicationMutation('updateApplication')
  const documents = application.documents

  return (
    <Card>
      <CardHeader>
        <CardTitle>Documents</CardTitle>
        <CardDescription>Supporting documents, by type and reference in the document store.</CardDescription>
        {canEdit && (
          <CardAction>
            <Button variant="outline" size="sm" onClick={() => setAdding(true)}>
              <Plus aria-hidden />
              Add
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        {documents.length === 0 ? (
          <p className="text-sm text-muted-foreground">No documents.</p>
        ) : (
          <ul className="divide-y rounded-lg border">
            {documents.map((doc, index) => (
              <li key={doc.id} className="flex items-center gap-3 px-3 py-2">
                {doc.status === 'PROVIDED' ? (
                  <FileCheck2 className="size-4 text-emerald-600 dark:text-emerald-400" aria-hidden />
                ) : (
                  <FileClock className="size-4 text-amber-600 dark:text-amber-400" aria-hidden />
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium">{doc.documentType}</div>
                  <div className="truncate font-mono text-xs text-muted-foreground">{doc.documentReference ?? 'No reference yet'}</div>
                </div>
                <Badge variant="outline">{doc.status === 'PROVIDED' ? 'Provided' : 'Pending'}</Badge>
                {canEdit && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Remove ${doc.documentType}`}
                    onClick={() => setRemoving(index)}
                  >
                    <Trash2 aria-hidden />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      {canEdit && (
        <>
          <FormDialog
            open={adding}
            onOpenChange={setAdding}
            title="Add document"
            submitLabel="Add"
            onSubmit={async (form) => {
              const read = formReader(form)
              await update.mutateAsync({
                applicationId: application.id,
                documents: [
                  ...documentsToInput(application),
                  { documentType: read.upper('documentType') ?? '', documentReference: read.text('documentReference') },
                ],
              })
              toast.success('Document added.')
            }}
          >
            {(errors) => {
              const i = documents.length
              return (
                <div className="flex flex-col gap-4">
                  <datalist id="document-types">
                    {DOCUMENT_TYPES.map((t) => (
                      <option key={t} value={t} />
                    ))}
                  </datalist>
                  <FormField id="documentType" label="Type" error={errors[`documents[${i}].documenttype`]}>
                    <Input
                      id="documentType"
                      name="documentType"
                      list="document-types"
                      required
                      maxLength={50}
                      className="uppercase placeholder:normal-case"
                      placeholder="PROOF_OF_ADDRESS"
                    />
                  </FormField>
                  <FormField
                    id="documentReference"
                    label="Reference"
                    optional
                    error={errors[`documents[${i}].documentreference`]}
                    hint="Its id or link in the document store. Without one the document stays pending."
                  >
                    <Input id="documentReference" name="documentReference" maxLength={500} />
                  </FormField>
                </div>
              )
            }}
          </FormDialog>
          <ConfirmDialog
            open={removing != null}
            onOpenChange={(open) => !open && setRemoving(null)}
            title={`Remove ${removing != null ? documents[removing]?.documentType : ''}?`}
            description="Only the reference is removed from the application, not the file in the document store."
            confirmLabel="Remove"
            onConfirm={async () => {
              await update.mutateAsync({
                applicationId: application.id,
                documents: documentsToInput(application).filter((_, i) => i !== removing),
              })
              toast.success('Document removed.')
            }}
          />
        </>
      )}
    </Card>
  )
}
