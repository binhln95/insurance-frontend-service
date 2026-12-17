import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { useGraphQL } from '@/features/auth/use-graphql'
import {
  completeDocumentUpload,
  getClaim,
  getDocumentDownloadUrl,
  mutateClaim,
  requestDocumentUpload,
  searchClaims,
  submitClaim,
  type ClaimMutationName,
  type ClaimMutations,
} from './api'
import type { ClaimFilter, SubmitClaimInput } from './types'

export const claimKeys = {
  all: ['claims'] as const,
  search: (filter: ClaimFilter, page: number) => ['claims', 'search', filter, page] as const,
  detail: (id: string) => ['claims', 'detail', id] as const,
}

const PAGE_SIZE = 20

export function useClaimSearch(filter: ClaimFilter, page: number, enabled = true) {
  const request = useGraphQL()
  const canRead = usePermission(PERMISSIONS.claimRead)
  return useQuery({
    queryKey: claimKeys.search(filter, page),
    queryFn: () => searchClaims(request, filter, { page, pageSize: PAGE_SIZE }),
    placeholderData: keepPreviousData,
    enabled: enabled && canRead,
  })
}

export function useClaim(id: string) {
  const request = useGraphQL()
  return useQuery({ queryKey: claimKeys.detail(id), queryFn: () => getClaim(request, id) })
}

/** Refetches every claim query: a change moves the claim in lists too. Also after a failure: the claim may have moved on. */
function useRefreshClaims() {
  const queryClient = useQueryClient()
  return () => void queryClient.invalidateQueries({ queryKey: claimKeys.all })
}

export function useSubmitClaim() {
  const request = useGraphQL()
  const refresh = useRefreshClaims()
  return useMutation({ mutationFn: (input: SubmitClaimInput) => submitClaim(request, input), onSettled: refresh })
}

export function useClaimMutation<TName extends ClaimMutationName>(name: TName) {
  const request = useGraphQL()
  const refresh = useRefreshClaims()
  return useMutation({
    mutationFn: (variables: ClaimMutations[TName]) => mutateClaim(request, name, variables),
    onSettled: refresh,
  })
}

/**
 * Uploads one file as evidence: the claims service hands out a pre-signed URL, the browser PUTs the file straight to
 * storage, and the service then checks its size and signature (an invalid file is deleted and the call fails).
 */
export function useUploadClaimDocument(claimId: string) {
  const request = useGraphQL()
  const refresh = useRefreshClaims()
  return useMutation({
    mutationFn: async ({ file, documentType }: { file: File; documentType: string }) => {
      const upload = await requestDocumentUpload(request, {
        claimId,
        documentType,
        fileName: file.name,
        contentType: file.type,
      })
      let response: Response
      try {
        response = await fetch(upload.uploadUrl, {
          method: 'PUT',
          headers: { 'Content-Type': upload.contentType },
          body: file,
        })
      } catch {
        throw new Error('The file could not be sent to the document storage. Check your connection and upload it again.')
      }
      if (!response.ok) {
        throw new Error(`The document storage refused the file (HTTP ${response.status}). Upload it again.`)
      }
      return completeDocumentUpload(request, { claimId, documentId: upload.document.id })
    },
    onSettled: refresh,
  })
}

/** Opens a document in a new tab through a short-lived link. */
export function useOpenClaimDocument(claimId: string) {
  const request = useGraphQL()
  return useMutation({
    mutationFn: async (documentId: string) => {
      // Opened before the request, so the browser does not treat it as an unrequested pop-up.
      const tab = window.open('', '_blank')
      try {
        const download = await getDocumentDownloadUrl(request, claimId, documentId)
        if (tab) tab.location.href = download.url
        else window.location.assign(download.url)
      } catch (error) {
        tab?.close()
        throw error
      }
    },
  })
}
