import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/features/auth/auth-context'
import { formatDateTime } from '@/lib/format'
import { productErrorMessage } from '../errors'
import { useProductAuditTrail } from '../hooks'
import { productAuditActionLabel } from '../labels'

function parseDetails(details: string): Record<string, unknown> {
  try {
    const data: unknown = JSON.parse(details)
    return data && typeof data === 'object' && !Array.isArray(data) ? (data as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

/** "Plan added", "Premium updated" for draft edits; otherwise the event type as words. */
function recordLabel(action: string, data: Record<string, unknown>): string {
  if (action === 'ProductVersionDraftChanged' && typeof data.section === 'string' && typeof data.change === 'string') {
    return `${data.section} ${data.change.toLowerCase()}`
  }
  return productAuditActionLabel(action)
}

/** Event data worth showing: plain values, not ids, timestamps or what the label already says. */
function detailChips(action: string, data: Record<string, unknown>): string[] {
  const shown = action === 'ProductVersionDraftChanged' ? ['section', 'change'] : []
  return Object.entries(data)
    .filter(([key, value]) => !/id$/i.test(key) && !/^(occurredAt|occurredOn|tenant|versionNumber)/i.test(key) && value != null && value !== '')
    .filter(([key]) => !shown.includes(key))
    .filter(([, value]) => ['string', 'number', 'boolean'].includes(typeof value) || Array.isArray(value))
    .slice(0, 6)
    .map(([key, value]) => {
      const label = key.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()
      const text = Array.isArray(value) ? value.join(', ') : String(value)
      return `${label}: ${text.length > 40 ? `${text.slice(0, 40)}…` : text}`
    })
}

/**
 * Who changed, submitted, approved and published what, newest first. With `versionId`, only that
 * version's records; `versionNumbers` labels records of other versions on the product page.
 */
export function ProductAuditTrail({
  productId,
  versionId = null,
  versionNumbers,
}: {
  productId: string
  versionId?: string | null
  versionNumbers?: Record<string, number>
}) {
  const { user } = useAuth()
  const [page, setPage] = useState(1)
  const { data, error, isPending, isFetching } = useProductAuditTrail(productId, versionId, page)

  return (
    <Card>
      <CardHeader>
        <CardTitle>History</CardTitle>
        <CardDescription>
          Every change, submission, approval and publication, with who made it and why.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{productErrorMessage(error)}</AlertDescription>
          </Alert>
        ) : isPending ? (
          <div className="flex flex-col gap-3">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : data.items.length === 0 ? (
          <p className="text-sm text-muted-foreground">No changes recorded yet.</p>
        ) : (
          <>
            <ol className={`relative flex flex-col gap-5 border-l pl-6 ${isFetching ? 'opacity-60' : ''}`}>
              {data.items.map((record) => {
                const versionNumber = record.productVersionId ? versionNumbers?.[record.productVersionId] : undefined
                const data = parseDetails(record.details)
                const chips = detailChips(record.action, data)
                return (
                  <li key={record.id} className="relative">
                    <span
                      className="absolute top-1.5 -left-[29px] size-2.5 rounded-full bg-primary ring-4 ring-background"
                      aria-hidden
                    />
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                      <span className="text-sm font-medium">{recordLabel(record.action, data)}</span>
                      {versionNumber != null && <Badge variant="secondary">v{versionNumber}</Badge>}
                      <time className="text-xs text-muted-foreground" dateTime={record.occurredAt}>
                        {formatDateTime(record.occurredAt)}
                      </time>
                      <span className="text-xs text-muted-foreground">
                        by{' '}
                        {record.actorId == null
                          ? 'the system'
                          : record.actorId === user?.id
                            ? 'you'
                            : <span className="font-mono">{record.actorId.slice(0, 8)}</span>}
                      </span>
                    </div>
                    {chips.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {chips.map((chip) => (
                          <Badge key={chip} variant="outline" className="font-normal">
                            {chip}
                          </Badge>
                        ))}
                      </div>
                    )}
                    {record.reason && <p className="mt-1.5 text-sm text-muted-foreground">“{record.reason}”</p>}
                  </li>
                )
              })}
            </ol>
            {data.totalPages > 1 && (
              <div className="mt-6 flex items-center justify-between text-sm">
                <span className="text-muted-foreground">
                  Page {data.page} of {data.totalPages}
                </span>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" disabled={!data.hasPreviousPage} onClick={() => setPage(page - 1)}>
                    <ChevronLeft aria-hidden />
                    Newer
                  </Button>
                  <Button variant="outline" size="sm" disabled={!data.hasNextPage} onClick={() => setPage(page + 1)}>
                    Older
                    <ChevronRight aria-hidden />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
