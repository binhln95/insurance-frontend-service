import {
  Ban,
  BadgeCheck,
  ClipboardList,
  FileQuestion,
  Play,
  RotateCcw,
  SearchCheck,
  UserPlus,
  Wallet,
  XCircle,
} from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog, FormDialog, ReasonField } from '@/components/form/dialogs'
import { FormField } from '@/components/form/fields'
import { formReader } from '@/components/form/form-reader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/features/auth/auth-context'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { formatMoney } from '@/lib/format'
import type { ClaimMutations } from '../api'
import { claimErrorMessage } from '../errors'
import { useClaimMutation } from '../hooks'
import {
  ASSIGNABLE,
  currentAssessment,
  DOCUMENT_TYPE_SUGGESTIONS,
  DOCUMENTS_REQUESTABLE,
  REJECTABLE,
  REJECTION_REASON_CODES,
  WITHDRAWABLE,
} from '../labels'
import type { Claim } from '../types'

type DialogName =
  | 'review'
  | 'check'
  | 'assign'
  | 'startAssessment'
  | 'requestDocuments'
  | 'resume'
  | 'assess'
  | 'approve'
  | 'reject'
  | 'withdraw'
  | 'settle'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Reads an optional assessor id; throws a readable error when it is not a UUID. */
function readAssessor(value: string | null): string | null {
  if (value == null) return null
  if (!UUID.test(value)) throw new Error('The assessor must be a user id (UUID).')
  return value
}

/** The workflow steps the user may take on the claim now, given its status and their permissions. */
export function ClaimActionsPanel({ claim: c }: { claim: Claim }) {
  const { user } = useAuth()
  const canReview = usePermission(PERMISSIONS.claimReview)
  const canRequestInfo = usePermission(PERMISSIONS.claimRequestInformation)
  const canApprove = usePermission(PERMISSIONS.claimApprove)
  const canReject = usePermission(PERMISSIONS.claimReject)
  const canSubmit = usePermission(PERMISSIONS.claimSubmit)
  const canUpdate = usePermission(PERMISSIONS.claimUpdate)
  const canWithdraw = canSubmit || canUpdate
  const [dialog, setDialog] = useState<DialogName | null>(null)

  const startReview = useClaimMutation('startClaimReview')
  const checkPolicy = useClaimMutation('checkClaimPolicy')
  const assign = useClaimMutation('assignClaimAssessor')
  const startAssessment = useClaimMutation('startClaimAssessment')
  const requestDocuments = useClaimMutation('requestAdditionalDocuments')
  const resume = useClaimMutation('resumeClaimReview')
  const assess = useClaimMutation('submitClaimAssessment')
  const approve = useClaimMutation('approveClaim')
  const reject = useClaimMutation('rejectClaim')
  const withdraw = useClaimMutation('withdrawClaim')
  const settle = useClaimMutation('createClaimSettlement')

  const assessment = currentAssessment(c)
  const closed = c.status === 'REJECTED' || c.status === 'SETTLED' || c.status === 'WITHDRAWN'
  const eligible = c.policyCheck?.eligible === true
  const assignedToOther = !!c.assessorId && c.assessorId !== user?.id
  const assessedByMe = !!assessment && assessment.assessorId === user?.id

  const actions = {
    review: canReview && c.status === 'SUBMITTED',
    check: canReview && !closed,
    resume: canReview && c.status === 'PENDING_DOCUMENTS',
    startAssessment: canReview && c.status === 'UNDER_REVIEW',
    assign: canReview && ASSIGNABLE.includes(c.status),
    assess: canReview && c.status === 'UNDER_ASSESSMENT',
    requestDocuments: canRequestInfo && DOCUMENTS_REQUESTABLE.includes(c.status),
    approve: canApprove && c.status === 'UNDER_ASSESSMENT' && !!assessment && eligible,
    reject: canReject && REJECTABLE.includes(c.status),
    settle: canApprove && c.status === 'APPROVED' && !c.settlementId,
    withdraw: canWithdraw && WITHDRAWABLE.includes(c.status),
  }

  const notes: string[] = []
  if (c.status === 'UNDER_ASSESSMENT' && canApprove) {
    if (!assessment) notes.push('Approval needs an assessment first.')
    else if (!c.policyCheck) notes.push('Approval needs a policy check: run it first.')
    else if (!eligible) notes.push('The policy did not cover the incident, so the claim cannot be approved.')
    else if (assessedByMe) notes.push('You assessed this claim: another claims manager must approve it.')
  }
  if (actions.assess && assignedToOther) notes.push('Only the assigned assessor can submit an assessment.')
  if (c.status === 'PENDING_PAYOUT') notes.push('Waiting for the Payment service to confirm the payout.')

  if (!Object.values(actions).some(Boolean) && notes.length === 0) return null

  const close = (open: boolean) => !open && setDialog(null)
  const money = (amount: number) => formatMoney(amount, c.currency)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Actions</CardTitle>
        {c.status === 'APPROVED' && c.approvedAmount != null && (
          <CardDescription>{money(c.approvedAmount)} approved: create the settlement to pay it out.</CardDescription>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {notes.length > 0 && (
          <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
            {notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        )}
        <div className="flex flex-col gap-2">
          {actions.review && (
            <Button onClick={() => setDialog('review')}>
              <Play aria-hidden />
              Start review
            </Button>
          )}
          {actions.resume && (
            <Button onClick={() => setDialog('resume')}>
              <RotateCcw aria-hidden />
              Documents received: resume
            </Button>
          )}
          {actions.startAssessment && (
            <Button onClick={() => setDialog('startAssessment')}>
              <ClipboardList aria-hidden />
              Send to assessment
            </Button>
          )}
          {actions.assess && (
            <Button variant={assignedToOther ? 'outline' : 'default'} onClick={() => setDialog('assess')}>
              <ClipboardList aria-hidden />
              {assessment ? 'Submit a new assessment' : 'Submit assessment'}
            </Button>
          )}
          {actions.approve && (
            <Button onClick={() => setDialog('approve')}>
              <BadgeCheck aria-hidden />
              Approve
            </Button>
          )}
          {actions.settle && (
            <Button onClick={() => setDialog('settle')}>
              <Wallet aria-hidden />
              Create settlement
            </Button>
          )}
          {actions.check && (
            <Button variant="outline" onClick={() => setDialog('check')}>
              <SearchCheck aria-hidden />
              {c.policyCheck ? 'Check the policy again' : 'Check the policy'}
            </Button>
          )}
          {actions.assign && (
            <Button variant="outline" onClick={() => setDialog('assign')}>
              <UserPlus aria-hidden />
              {c.assessorId ? 'Reassign assessor' : 'Assign assessor'}
            </Button>
          )}
          {actions.requestDocuments && (
            <Button variant="outline" onClick={() => setDialog('requestDocuments')}>
              <FileQuestion aria-hidden />
              Request documents
            </Button>
          )}
          {actions.reject && (
            <Button variant="ghost" className="text-destructive" onClick={() => setDialog('reject')}>
              <XCircle aria-hidden />
              Reject
            </Button>
          )}
          {actions.withdraw && (
            <Button variant="ghost" className="text-destructive" onClick={() => setDialog('withdraw')}>
              <Ban aria-hidden />
              Withdraw claim
            </Button>
          )}
        </div>
      </CardContent>

      <ConfirmDialog
        open={dialog === 'review'}
        onOpenChange={close}
        title="Start reviewing this claim?"
        description="The claim moves to Under review. From there it can be sent to assessment, asked for documents, or rejected."
        confirmLabel="Start review"
        destructive={false}
        errorMessage={claimErrorMessage}
        onConfirm={async () => {
          await startReview.mutateAsync({ claimId: c.id })
          toast.success('Review started.')
        }}
      />

      <ConfirmDialog
        open={dialog === 'check'}
        onOpenChange={close}
        title="Check the policy?"
        description="Asks the policy service whether the policy covered the incident date, and keeps its answer on the claim. Approval needs an eligible check."
        confirmLabel="Check policy"
        destructive={false}
        errorMessage={claimErrorMessage}
        onConfirm={async () => {
          await checkPolicy.mutateAsync({ claimId: c.id })
          toast.success('Policy checked.')
        }}
      />

      <ConfirmDialog
        open={dialog === 'resume'}
        onOpenChange={close}
        title="Resume the claim?"
        description="The requested documents are in: the claim returns to the stage that asked for them."
        confirmLabel="Resume"
        destructive={false}
        errorMessage={claimErrorMessage}
        onConfirm={async () => {
          await resume.mutateAsync({ claimId: c.id })
          toast.success('Claim resumed.')
        }}
      />

      <FormDialog
        open={dialog === 'assign'}
        onOpenChange={close}
        title={c.assessorId ? 'Reassign the assessor' : 'Assign an assessor'}
        description="Only the assigned assessor can submit an assessment."
        submitLabel="Assign"
        errorMessage={claimErrorMessage}
        onSubmit={async (form) => {
          const assessorId = readAssessor(formReader(form).text('assessorId'))
          if (!assessorId) throw new Error('Enter the assessor’s user id.')
          await assign.mutateAsync({ input: { claimId: c.id, assessorId } })
          toast.success('Assessor assigned.')
        }}
      >
        {(errors) => <AssessorField error={errors.assessorid} defaultValue={c.assessorId ?? user?.id ?? ''} required />}
      </FormDialog>

      <FormDialog
        open={dialog === 'startAssessment'}
        onOpenChange={close}
        title="Send to assessment?"
        description="The claim moves to Under assessment, where the loss is valued."
        submitLabel="Send to assessment"
        errorMessage={claimErrorMessage}
        onSubmit={async (form) => {
          const assessorId = readAssessor(formReader(form).text('assessorId'))
          await startAssessment.mutateAsync({ input: { claimId: c.id, assessorId } })
          toast.success('Claim sent to assessment.')
        }}
      >
        {(errors) => (
          <AssessorField
            error={errors.assessorid}
            defaultValue={c.assessorId ?? ''}
            hint="Optional. Without one, whoever submits the first assessment becomes the assessor."
          />
        )}
      </FormDialog>

      <FormDialog
        open={dialog === 'requestDocuments'}
        onOpenChange={close}
        title="Request more documents"
        description="The claim waits in Pending documents until you resume it. The customer is told which documents are needed."
        submitLabel="Request documents"
        wide
        errorMessage={claimErrorMessage}
        onSubmit={async (form) => {
          const read = formReader(form)
          const extra = (read.text('otherTypes') ?? '')
            .split(',')
            .map((t) => t.trim().toUpperCase().replace(/\s+/g, '_'))
            .filter(Boolean)
          const documentTypes = [...new Set([...read.all('documentTypes'), ...extra])]
          if (documentTypes.length === 0) throw new Error('Choose at least one document type.')
          await requestDocuments.mutateAsync({ input: { claimId: c.id, documentTypes, reason: read.required('reason') } })
          toast.success('Documents requested.')
        }}
      >
        {(errors) => (
          <>
            <fieldset className="grid gap-3 sm:grid-cols-2">
              <legend className="mb-2 text-sm font-medium">Documents needed</legend>
              {Object.entries(DOCUMENT_TYPE_SUGGESTIONS)
                .filter(([code]) => code !== 'OTHER')
                .map(([code, label]) => (
                  <label key={code} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="documentTypes" value={code} className="size-4 accent-primary" />
                    {label}
                  </label>
                ))}
            </fieldset>
            <FormField
              id="otherTypes"
              label="Other document types"
              optional
              error={errors.documenttypes}
              hint="Codes separated by commas, e.g. WITNESS_STATEMENT."
            >
              <Input id="otherTypes" name="otherTypes" />
            </FormField>
            <ReasonField error={errors.reason} hint="What is missing and why. Shown in the claim history." />
          </>
        )}
      </FormDialog>

      {dialog === 'assess' && <AssessmentDialog claim={c} onOpenChange={close} submit={assess.mutateAsync} />}

      <FormDialog
        open={dialog === 'approve'}
        onOpenChange={close}
        title="Approve this claim"
        description={
          assessment
            ? `Assessment #${assessment.assessmentNumber} recommends ${money(assessment.recommendedAmount)}. The approved amount cannot exceed it.`
            : undefined
        }
        submitLabel="Approve"
        errorMessage={claimErrorMessage}
        onSubmit={async (form) => {
          const read = formReader(form)
          const amount = read.number('approvedAmount')
          if (amount != null && assessment && (amount <= 0 || amount > assessment.recommendedAmount)) {
            throw new Error(`The approved amount must be more than 0 and at most ${money(assessment.recommendedAmount)}.`)
          }
          await approve.mutateAsync({ input: { claimId: c.id, reason: read.required('reason'), approvedAmount: amount } })
          toast.success('Claim approved.')
        }}
      >
        {(errors) => (
          <>
            <FormField id="approvedAmount" label={`Approved amount (${c.currency})`} error={errors.approvedamount}>
              <Input
                id="approvedAmount"
                name="approvedAmount"
                type="number"
                min="0.01"
                step="0.01"
                max={assessment?.recommendedAmount}
                defaultValue={assessment?.recommendedAmount}
                required
              />
            </FormField>
            <ReasonField error={errors.reason} />
          </>
        )}
      </FormDialog>

      <FormDialog
        open={dialog === 'reject'}
        onOpenChange={close}
        title="Reject this claim?"
        description="Rejection is final: the claim cannot be reopened."
        submitLabel="Reject claim"
        destructive
        errorMessage={claimErrorMessage}
        onSubmit={async (form) => {
          const read = formReader(form)
          await reject.mutateAsync({
            input: { claimId: c.id, reason: read.required('reason'), reasonCode: read.text('reasonCode') },
          })
          toast.success('Claim rejected.')
        }}
      >
        {(errors) => (
          <>
            <FormField id="reasonCode" label="Reason code" optional error={errors.reasoncode}>
              <NativeSelect id="reasonCode" name="reasonCode" className="w-full" defaultValue="">
                <NativeSelectOption value="">None</NativeSelectOption>
                {Object.entries(REJECTION_REASON_CODES).map(([code, label]) => (
                  <NativeSelectOption key={code} value={code}>
                    {label}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>
            <ReasonField error={errors.reason} hint="Why the claim is rejected. Shown in the claim history." />
          </>
        )}
      </FormDialog>

      <FormDialog
        open={dialog === 'withdraw'}
        onOpenChange={close}
        title="Withdraw this claim?"
        description="Withdrawal is final: the claim cannot be reopened."
        submitLabel="Withdraw claim"
        destructive
        errorMessage={claimErrorMessage}
        onSubmit={async (form) => {
          await withdraw.mutateAsync({ input: { claimId: c.id, reason: formReader(form).text('reason') } })
          toast.success('Claim withdrawn.')
        }}
      >
        {(errors) => <ReasonField error={errors.reason} required={false} hint="e.g. The customer no longer wants to claim." />}
      </FormDialog>

      <FormDialog
        open={dialog === 'settle'}
        onOpenChange={close}
        title="Create the settlement"
        description={`Asks the Payment service to pay ${c.approvedAmount != null ? money(c.approvedAmount) : 'the approved amount'} to the payee. The claim waits in Pending payout until the payout is confirmed.`}
        submitLabel="Request payout"
        errorMessage={claimErrorMessage}
        onSubmit={async (form) => {
          await settle.mutateAsync({ input: { claimId: c.id, payeeReference: formReader(form).required('payeeReference') } })
          toast.success('Settlement created and payout requested.')
        }}
      >
        {(errors) => (
          <FormField
            id="payeeReference"
            label="Payee reference"
            error={errors.payeereference}
            hint="Who receives the money, e.g. the customer’s bank account reference or a repairer’s id."
          >
            <Input id="payeeReference" name="payeeReference" required maxLength={100} />
          </FormField>
        )}
      </FormDialog>
    </Card>
  )
}

function AssessorField({
  error,
  defaultValue,
  hint,
  required,
}: {
  error?: string
  defaultValue: string
  hint?: string
  required?: boolean
}) {
  return (
    <FormField
      id="assessorId"
      label="Assessor"
      optional={!required}
      error={error}
      hint={hint ?? 'The assessor’s user id. Your own id is filled in.'}
    >
      <Input
        id="assessorId"
        name="assessorId"
        required={required}
        defaultValue={defaultValue}
        className="font-mono text-xs"
        placeholder="00000000-0000-0000-0000-000000000000"
      />
    </FormField>
  )
}

/**
 * Values the loss. The recommended amount defaults to assessed − deductible; it cannot exceed the assessed loss or the
 * claimed amount, and recommending approval needs it above zero (Claim.SubmitAssessment).
 */
function AssessmentDialog({
  claim: c,
  onOpenChange,
  submit,
}: {
  claim: Claim
  onOpenChange: (open: boolean) => void
  submit: (variables: ClaimMutations['submitClaimAssessment']) => Promise<void>
}) {
  const previous = currentAssessment(c)
  const [assessed, setAssessed] = useState<string>(String(previous?.assessedAmount ?? c.claimedAmount))
  const [deductible, setDeductible] = useState<string>(String(previous?.deductibleAmount ?? 0))
  const suggested = Math.max(0, (Number(assessed) || 0) - (Number(deductible) || 0))
  const money = (amount: number) => formatMoney(amount, c.currency)

  return (
    <FormDialog
      open
      onOpenChange={onOpenChange}
      title={previous ? 'Submit a new assessment' : 'Submit the assessment'}
      description={
        previous
          ? `Assessment #${previous.assessmentNumber} is superseded by this one and kept in the record.`
          : `The customer claims ${money(c.claimedAmount)}.`
      }
      submitLabel="Submit assessment"
      wide
      errorMessage={claimErrorMessage}
      onSubmit={async (form) => {
        const read = formReader(form)
        const assessedAmount = read.number('assessedAmount') ?? 0
        const deductibleAmount = read.number('deductibleAmount') ?? 0
        const recommendedAmount = read.number('recommendedAmount')
        const recommendation = read.required('recommendation') as 'APPROVE' | 'REJECT'
        const recommended = recommendedAmount ?? Math.max(0, assessedAmount - deductibleAmount)
        if (recommended > assessedAmount) throw new Error('The recommended amount cannot exceed the assessed loss.')
        if (recommended > c.claimedAmount) {
          throw new Error(`The recommended amount cannot exceed the claimed ${money(c.claimedAmount)}.`)
        }
        if (recommendation === 'APPROVE' && recommended <= 0) {
          throw new Error('Recommending approval needs a payable amount above zero.')
        }
        await submit({
          input: {
            claimId: c.id,
            assessedAmount,
            deductibleAmount,
            recommendation,
            recommendedAmount,
            notes: read.text('notes'),
          },
        })
        toast.success('Assessment submitted.')
      }}
    >
      {(errors) => (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField id="assessedAmount" label={`Assessed loss (${c.currency})`} error={errors.assessedamount}>
              <Input
                id="assessedAmount"
                name="assessedAmount"
                type="number"
                min="0"
                step="0.01"
                required
                value={assessed}
                onChange={(event) => setAssessed(event.target.value)}
              />
            </FormField>
            <FormField id="deductibleAmount" label="Deductible" error={errors.deductibleamount}>
              <Input
                id="deductibleAmount"
                name="deductibleAmount"
                type="number"
                min="0"
                step="0.01"
                required
                value={deductible}
                onChange={(event) => setDeductible(event.target.value)}
              />
            </FormField>
            <FormField
              id="recommendedAmount"
              label="Recommended"
              optional
              error={errors.recommendedamount}
              hint={`Default ${money(suggested)}`}
            >
              <Input id="recommendedAmount" name="recommendedAmount" type="number" min="0" step="0.01" placeholder={String(suggested)} />
            </FormField>
          </div>
          <FormField id="recommendation" label="Recommendation" error={errors.recommendation}>
            <NativeSelect id="recommendation" name="recommendation" className="w-full" defaultValue="APPROVE">
              <NativeSelectOption value="APPROVE">Approve</NativeSelectOption>
              <NativeSelectOption value="REJECT">Reject</NativeSelectOption>
            </NativeSelect>
          </FormField>
          <FormField id="notes" label="Notes" optional error={errors.notes} hint="Internal: customers do not see assessors’ notes.">
            <Textarea id="notes" name="notes" rows={4} maxLength={4000} />
          </FormField>
        </>
      )}
    </FormDialog>
  )
}
