import { Check, ExternalLink, FileText, Lock, Upload, X } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog, FormDialog, ReasonField } from '@/components/form/dialogs'
import { FormField } from '@/components/form/fields'
import { formReader } from '@/components/form/form-reader'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { formatDateTime } from '@/lib/format'
import { claimErrorMessage } from '../errors'
import { useClaimMutation, useOpenClaimDocument, useUploadClaimDocument } from '../hooks'
import {
  ALLOWED_CONTENT_TYPES,
  CLOSED_STATUSES,
  DOCUMENT_TYPE_SUGGESTIONS,
  documentTypeLabel,
  formatFileSize,
  MAX_FILE_SIZE_BYTES,
  OPEN_FOR_EVIDENCE,
  SENSITIVE_DOCUMENT_TYPES,
} from '../labels'
import type { Claim, ClaimDocument } from '../types'
import { DocumentStatusBadge } from './badges'

/** The claim's evidence: upload, open, and verify or reject each file. */
export function ClaimDocumentsSection({ claim: c }: { claim: Claim }) {
  const canCreate = usePermission(PERMISSIONS.claimCreate)
  const canUpdate = usePermission(PERMISSIONS.claimUpdate)
  const canReview = usePermission(PERMISSIONS.claimReview)
  const [uploading, setUploading] = useState(false)
  const [verifying, setVerifying] = useState<ClaimDocument | null>(null)
  const [rejecting, setRejecting] = useState<ClaimDocument | null>(null)
  const open = useOpenClaimDocument(c.id)
  const verify = useClaimMutation('verifyClaimDocument')

  const canUpload = (canCreate || canUpdate) && OPEN_FOR_EVIDENCE.includes(c.status)
  const canVerify = canReview && !CLOSED_STATUSES.includes(c.status)
  const documents = [...c.documents].sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))
  const received = new Set(c.documents.filter((d) => d.verificationStatus !== 'PENDING_UPLOAD').map((d) => d.documentType))

  function openDocument(document: ClaimDocument) {
    open.mutate(document.id, { onError: (error) => toast.error(claimErrorMessage(error)) })
  }

  return (
    <div className="flex flex-col gap-4">
      {c.status === 'PENDING_DOCUMENTS' && c.requestedDocumentTypes.length > 0 && (
        <Alert>
          <FileText aria-hidden />
          <AlertTitle>Documents requested</AlertTitle>
          <AlertDescription>
            <ul className="mt-1 flex flex-col gap-0.5">
              {c.requestedDocumentTypes.map((type) => (
                <li key={type} className="flex items-center gap-2">
                  {received.has(type) ? (
                    <Check className="size-4 text-emerald-600" aria-label="Received" />
                  ) : (
                    <span className="size-4 text-center" aria-label="Missing">
                      ·
                    </span>
                  )}
                  {documentTypeLabel(type)}
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <Card className="gap-0 pb-0">
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 pb-4">
          <div>
            <CardTitle>Documents</CardTitle>
            <CardDescription>PDF, JPEG or PNG, up to {formatFileSize(MAX_FILE_SIZE_BYTES)} each.</CardDescription>
          </div>
          {canUpload && (
            <Button size="sm" onClick={() => setUploading(true)}>
              <Upload aria-hidden />
              Upload document
            </Button>
          )}
        </CardHeader>
        {documents.length === 0 ? (
          <CardContent className="pb-6 text-sm text-muted-foreground">No documents yet.</CardContent>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-6">Document</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden md:table-cell">Uploaded</TableHead>
                <TableHead className="pr-6 text-right">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {documents.map((d) => {
                const sensitive = SENSITIVE_DOCUMENT_TYPES.includes(d.documentType)
                const uploaded = d.verificationStatus !== 'PENDING_UPLOAD'
                return (
                  <TableRow key={d.id}>
                    <TableCell className="pl-6">
                      <div className="flex items-center gap-1.5 font-medium">
                        {d.fileName}
                        {sensitive && <Lock className="size-3.5 text-muted-foreground" aria-label="Sensitive" />}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {documentTypeLabel(d.documentType)} · {formatFileSize(d.fileSize)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <DocumentStatusBadge status={d.verificationStatus} />
                      {d.rejectionReason && <div className="max-w-64 text-xs text-muted-foreground">{d.rejectionReason}</div>}
                      {d.verificationStatus === 'PENDING_UPLOAD' && (
                        <div className="max-w-64 text-xs text-muted-foreground">The file never arrived: upload it again.</div>
                      )}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{formatDateTime(d.uploadedAt)}</TableCell>
                    <TableCell className="pr-6">
                      <div className="flex justify-end gap-1">
                        {uploaded && (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={(sensitive && !canReview) || open.isPending}
                            title={sensitive && !canReview ? 'Medical and identity documents need claim:review.' : undefined}
                            onClick={() => openDocument(d)}
                          >
                            <ExternalLink aria-hidden />
                            Open
                          </Button>
                        )}
                        {canVerify && d.verificationStatus === 'UPLOADED' && (
                          <>
                            <Button variant="ghost" size="sm" onClick={() => setVerifying(d)}>
                              <Check aria-hidden />
                              Verify
                            </Button>
                            <Button variant="ghost" size="sm" className="text-destructive" onClick={() => setRejecting(d)}>
                              <X aria-hidden />
                              Reject
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </Card>

      {uploading && <UploadDialog claim={c} onOpenChange={setUploading} />}

      <ConfirmDialog
        open={verifying != null}
        onOpenChange={(next) => !next && setVerifying(null)}
        title="Verify this document?"
        description={verifying ? `${verifying.fileName} is accepted as valid evidence.` : ''}
        confirmLabel="Verify"
        destructive={false}
        errorMessage={claimErrorMessage}
        onConfirm={async () => {
          if (!verifying) return
          await verify.mutateAsync({ input: { claimId: c.id, documentId: verifying.id, accepted: true, reason: null } })
          toast.success('Document verified.')
        }}
      />

      <FormDialog
        open={rejecting != null}
        onOpenChange={(next) => !next && setRejecting(null)}
        title="Reject this document?"
        description={rejecting ? `${rejecting.fileName} is not accepted. The customer can upload a replacement.` : undefined}
        submitLabel="Reject document"
        destructive
        errorMessage={claimErrorMessage}
        onSubmit={async (form) => {
          if (!rejecting) return
          await verify.mutateAsync({
            input: { claimId: c.id, documentId: rejecting.id, accepted: false, reason: formReader(form).required('reason') },
          })
          toast.success('Document rejected.')
        }}
      >
        {(errors) => <ReasonField error={errors.reason} hint="e.g. The photo is unreadable." />}
      </FormDialog>
    </div>
  )
}

function UploadDialog({ claim: c, onOpenChange }: { claim: Claim; onOpenChange: (open: boolean) => void }) {
  const upload = useUploadClaimDocument(c.id)
  // Requested types first, then the usual ones.
  const types = [...new Set([...c.requestedDocumentTypes, ...Object.keys(DOCUMENT_TYPE_SUGGESTIONS)])]

  return (
    <FormDialog
      open
      onOpenChange={onOpenChange}
      title="Upload a document"
      description="The file goes straight to the document storage; the claims service then checks its size and type."
      submitLabel="Upload"
      errorMessage={claimErrorMessage}
      onSubmit={async (form) => {
        const file = (form.elements.namedItem('file') as HTMLInputElement).files?.[0]
        if (!file) throw new Error('Choose a file.')
        if (!ALLOWED_CONTENT_TYPES.includes(file.type)) throw new Error('Only PDF, JPEG and PNG files are accepted.')
        if (file.size > MAX_FILE_SIZE_BYTES) throw new Error(`The file is larger than ${formatFileSize(MAX_FILE_SIZE_BYTES)}.`)
        await upload.mutateAsync({ file, documentType: formReader(form).required('documentType') })
        toast.success('Document uploaded.')
      }}
    >
      {(errors) => (
        <>
          <FormField id="documentType" label="Document type" error={errors.documenttype}>
            <NativeSelect id="documentType" name="documentType" className="w-full" defaultValue={types[0]} required>
              {types.map((type) => (
                <NativeSelectOption key={type} value={type}>
                  {documentTypeLabel(type)}
                  {c.requestedDocumentTypes.includes(type) ? ' (requested)' : ''}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </FormField>
          <FormField id="file" label="File" error={errors.filename ?? errors.contenttype}>
            <Input id="file" name="file" type="file" required accept={ALLOWED_CONTENT_TYPES.join(',')} />
          </FormField>
        </>
      )}
    </FormDialog>
  )
}
