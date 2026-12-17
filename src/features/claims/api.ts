import type { GraphQLRequest } from '@/features/auth/use-graphql'
import type {
  Claim,
  ClaimDocument,
  ClaimDocumentDownload,
  ClaimDocumentUpload,
  ClaimFilter,
  ClaimPage,
  SubmitClaimInput,
} from './types'

const PAGE_FIELDS = 'page pageSize totalCount totalPages hasNextPage hasPreviousPage'
const SUMMARY_FIELDS =
  'id claimNumber claimType status customerId policyId incidentDate claimedAmount approvedAmount currency submittedAt assessorId'
const DOCUMENT_FIELDS =
  'id claimId documentType fileName contentType fileSize verificationStatus uploadedBy requestedAt uploadedAt verifiedBy verifiedAt rejectionReason'
const SETTLEMENT_FIELDS = `
  id claimId claimNumber settlementNumber settlementAmount currency payeeReference status payoutAttempt paymentReference
  lastFailureCode createdAt createdBy requestedAt paidAt
`
const CLAIM_FIELDS = `
  ${SUMMARY_FIELDS} tenantId incidentDescription submittedBy settlementId requestedDocumentTypes
  policyCheck {
    eligible ineligibilityCode incidentDate policyNumber policyStatus effectiveDate expirationDate cancellationEffectiveDate
    coverageCodes checkedAt
  }
  documents { ${DOCUMENT_FIELDS} }
  assessments {
    id assessmentNumber assessorId assessedAmount deductibleAmount recommendedAmount currency recommendation
    assessmentNotes status assessedAt
  }
  decisions { id decision assessmentNumber approvedAmount reasonCode decisionReason decidedBy decidedAt policyCheckedAt }
  history { id previousStatus newStatus changedBy reason createdAt }
  settlement { ${SETTLEMENT_FIELDS} }
`

export async function searchClaims(
  request: GraphQLRequest,
  filter: ClaimFilter,
  pagination: { page: number; pageSize: number },
): Promise<ClaimPage> {
  const data = await request<{ getClaims: ClaimPage }>(
    `query Claims($filter: ClaimFilterInput, $pagination: PaginationInput) {
      getClaims(filter: $filter, pagination: $pagination) { items { ${SUMMARY_FIELDS} } ${PAGE_FIELDS} }
    }`,
    { filter, pagination },
  )
  return data.getClaims
}

export async function getClaim(request: GraphQLRequest, id: string): Promise<Claim | null> {
  const data = await request<{ getClaim: Claim | null }>(
    `query Claim($id: UUID!) { getClaim(id: $id) { ${CLAIM_FIELDS} } }`,
    { id },
  )
  return data.getClaim
}

export async function getClaimByNumber(request: GraphQLRequest, claimNumber: string): Promise<{ id: string } | null> {
  const data = await request<{ getClaimByNumber: { id: string } | null }>(
    `query ClaimByNumber($claimNumber: String!) { getClaimByNumber(claimNumber: $claimNumber) { id } }`,
    { claimNumber },
  )
  return data.getClaimByNumber
}

export async function submitClaim(request: GraphQLRequest, input: SubmitClaimInput): Promise<{ id: string }> {
  const data = await request<{ submitClaim: { id: string } }>(
    `mutation SubmitClaim($input: SubmitClaimInput!) { submitClaim(input: $input) { id } }`,
    { input },
  )
  return data.submitClaim
}

export async function requestDocumentUpload(
  request: GraphQLRequest,
  input: { claimId: string; documentType: string; fileName: string; contentType: string },
): Promise<ClaimDocumentUpload> {
  const data = await request<{ requestClaimDocumentUpload: ClaimDocumentUpload }>(
    `mutation RequestClaimDocumentUpload($input: RequestClaimDocumentUploadInput!) {
      requestClaimDocumentUpload(input: $input) { document { ${DOCUMENT_FIELDS} } uploadUrl contentType expiresAt }
    }`,
    { input },
  )
  return data.requestClaimDocumentUpload
}

export async function completeDocumentUpload(
  request: GraphQLRequest,
  input: { claimId: string; documentId: string },
): Promise<ClaimDocument> {
  const data = await request<{ completeClaimDocumentUpload: ClaimDocument }>(
    `mutation CompleteClaimDocumentUpload($input: CompleteClaimDocumentUploadInput!) {
      completeClaimDocumentUpload(input: $input) { ${DOCUMENT_FIELDS} }
    }`,
    { input },
  )
  return data.completeClaimDocumentUpload
}

/** A short-lived link to the file. Staff need claim:review for medical and identity documents. */
export async function getDocumentDownloadUrl(
  request: GraphQLRequest,
  claimId: string,
  documentId: string,
): Promise<ClaimDocumentDownload> {
  const data = await request<{ getClaimDocumentDownloadUrl: ClaimDocumentDownload }>(
    `query ClaimDocumentDownload($claimId: UUID!, $documentId: UUID!) {
      getClaimDocumentDownloadUrl(claimId: $claimId, documentId: $documentId) { documentId fileName url expiresAt }
    }`,
    { claimId, documentId },
  )
  return data.getClaimDocumentDownloadUrl
}

/**
 * The workflow mutations on one claim, with their variables. Each returns the claim (or its document or settlement),
 * which is then refetched, so only the id is asked for.
 */
export type ClaimMutations = {
  startClaimReview: { claimId: string }
  checkClaimPolicy: { claimId: string }
  resumeClaimReview: { claimId: string }
  assignClaimAssessor: { input: { claimId: string; assessorId: string } }
  startClaimAssessment: { input: { claimId: string; assessorId: string | null } }
  requestAdditionalDocuments: { input: { claimId: string; documentTypes: string[]; reason: string } }
  submitClaimAssessment: {
    input: {
      claimId: string
      assessedAmount: number
      deductibleAmount: number
      recommendation: 'APPROVE' | 'REJECT'
      recommendedAmount: number | null
      notes: string | null
    }
  }
  approveClaim: { input: { claimId: string; reason: string; approvedAmount: number | null } }
  rejectClaim: { input: { claimId: string; reason: string; reasonCode: string | null } }
  withdrawClaim: { input: { claimId: string; reason: string | null } }
  verifyClaimDocument: { input: { claimId: string; documentId: string; accepted: boolean; reason: string | null } }
  createClaimSettlement: { input: { claimId: string; payeeReference: string } }
  retryClaimPayout: { settlementId: string }
}

export type ClaimMutationName = keyof ClaimMutations

const byClaimId = (name: string) =>
  `mutation ${name[0]!.toUpperCase()}${name.slice(1)}($claimId: UUID!) { ${name}(claimId: $claimId) { id } }`
const byInput = (name: string, inputType: string) =>
  `mutation ${name[0]!.toUpperCase()}${name.slice(1)}($input: ${inputType}!) { ${name}(input: $input) { id } }`

const MUTATION_DOCUMENTS: Record<ClaimMutationName, string> = {
  startClaimReview: byClaimId('startClaimReview'),
  checkClaimPolicy: byClaimId('checkClaimPolicy'),
  resumeClaimReview: byClaimId('resumeClaimReview'),
  assignClaimAssessor: byInput('assignClaimAssessor', 'AssignClaimAssessorInput'),
  startClaimAssessment: byInput('startClaimAssessment', 'StartClaimAssessmentInput'),
  requestAdditionalDocuments: byInput('requestAdditionalDocuments', 'RequestAdditionalDocumentsInput'),
  submitClaimAssessment: byInput('submitClaimAssessment', 'SubmitClaimAssessmentInput'),
  approveClaim: byInput('approveClaim', 'ApproveClaimInput'),
  rejectClaim: byInput('rejectClaim', 'RejectClaimInput'),
  withdrawClaim: byInput('withdrawClaim', 'WithdrawClaimInput'),
  verifyClaimDocument: byInput('verifyClaimDocument', 'VerifyClaimDocumentInput'),
  createClaimSettlement: byInput('createClaimSettlement', 'CreateClaimSettlementInput'),
  retryClaimPayout: `mutation RetryClaimPayout($settlementId: UUID!) { retryClaimPayout(settlementId: $settlementId) { id } }`,
}

export async function mutateClaim<TName extends ClaimMutationName>(
  request: GraphQLRequest,
  name: TName,
  variables: ClaimMutations[TName],
): Promise<void> {
  await request(MUTATION_DOCUMENTS[name], variables)
}
