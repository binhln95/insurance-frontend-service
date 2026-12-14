import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/features/auth/auth-context'
import { customerErrorMessage } from '../errors'
import { useCustomerAuditTrail } from '../hooks'
import { auditActionLabel, formatDateTime } from '../labels'

/** Field names come as PascalCase paths ("Contacts", "Profile.LastName"); show them as words. */
function fieldLabel(field: string): string {
  const last = field.split('.').pop() ?? field
  return last.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()
}

export function AuditTrailSection({ customerId }: { customerId: string }) {
  const { user } = useAuth()
  const [page, setPage] = useState(1)
  const { data, error, isPending, isFetching } = useCustomerAuditTrail(customerId, page, true)

  return (
    <Card>
      <CardHeader>
        <CardTitle>History</CardTitle>
        <CardDescription>
          Who changed what, when and why. Values are not recorded, only the names of the changed
          fields.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{customerErrorMessage(error)}</AlertDescription>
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
              {data.items.map((record) => (
                <li key={record.id} className="relative">
                  <span
                    className="absolute top-1.5 -left-[29px] size-2.5 rounded-full bg-primary ring-4 ring-background"
                    aria-hidden
                  />
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <span className="text-sm font-medium">{auditActionLabel(record.action)}</span>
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
                  {record.changedFields.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {record.changedFields.map((field) => (
                        <Badge key={field} variant="outline" className="font-normal">
                          {fieldLabel(field)}
                        </Badge>
                      ))}
                    </div>
                  )}
                  {record.reason && (
                    <p className="mt-1.5 text-sm text-muted-foreground">“{record.reason}”</p>
                  )}
                </li>
              ))}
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
