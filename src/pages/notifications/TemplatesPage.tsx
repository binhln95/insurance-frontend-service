import { FileText, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { EnumOptions } from '@/components/form/fields'
import { Pager } from '@/components/Pager'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { TemplateStatusBadge } from '@/features/notifications/components/badges'
import { NotificationsHeader } from '@/features/notifications/components/NotificationsHeader'
import { TemplateFormDialog } from '@/features/notifications/components/TemplateFormDialog'
import { notificationErrorMessage } from '@/features/notifications/errors'
import { useTemplateSearch } from '@/features/notifications/hooks'
import { CATEGORY_LABELS, CHANNEL_LABELS, TEMPLATE_STATUS_LABELS } from '@/features/notifications/labels'
import type { NotificationChannel, TemplateFilter, TemplateStatus } from '@/features/notifications/types'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'

function filterFromParams(params: URLSearchParams): TemplateFilter {
  const filter: TemplateFilter = { includePlatformDefaults: params.get('defaults') !== 'no' }
  const channel = params.get('channel')
  if (channel && channel in CHANNEL_LABELS) filter.channel = channel as NotificationChannel
  const status = params.get('status')
  if (status && status in TEMPLATE_STATUS_LABELS) filter.status = status as TemplateStatus
  const code = params.get('code')
  if (code) filter.code = code
  const language = params.get('language')
  if (language) filter.language = language
  return filter
}

export function TemplatesPage() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const canManage = usePermission(PERMISSIONS.notificationManage)
  const [creating, setCreating] = useState(false)
  const filter = useMemo(() => filterFromParams(params), [params])
  const page = Math.max(1, Number(params.get('page')) || 1)
  const { data, error, isPending, isFetching } = useTemplateSearch(filter, page)

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    next.delete('page')
    setParams(next)
  }

  function goToPage(next: number) {
    const updated = new URLSearchParams(params)
    updated.set('page', String(next))
    setParams(updated)
  }

  return (
    <div className="flex flex-col gap-6">
      <NotificationsHeader
        title="Templates"
        description="The versioned messages notifications are rendered from. Platform defaults apply until you customize them."
        actions={
          canManage && (
            <Button onClick={() => setCreating(true)}>
              <Plus aria-hidden />
              New template
            </Button>
          )
        }
      />

      <Card>
        <CardContent className="grid items-center gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Input
            key={filter.code ?? ''}
            aria-label="Code"
            placeholder="Code, e.g. ClaimApproved"
            defaultValue={filter.code ?? ''}
            onKeyDown={(event) => {
              if (event.key === 'Enter') setParam('code', event.currentTarget.value.trim())
            }}
            onBlur={(event) => setParam('code', event.currentTarget.value.trim())}
          />
          <NativeSelect
            aria-label="Channel"
            value={filter.channel ?? ''}
            onChange={(event) => setParam('channel', event.target.value)}
            className="w-full"
          >
            <NativeSelectOption value="">All channels</NativeSelectOption>
            <EnumOptions labels={CHANNEL_LABELS} />
          </NativeSelect>
          <NativeSelect
            aria-label="Status"
            value={filter.status ?? ''}
            onChange={(event) => setParam('status', event.target.value)}
            className="w-full"
          >
            <NativeSelectOption value="">Any status</NativeSelectOption>
            <EnumOptions labels={TEMPLATE_STATUS_LABELS} />
          </NativeSelect>
          <Input
            key={filter.language ?? ''}
            aria-label="Language"
            placeholder="Language, e.g. en"
            defaultValue={filter.language ?? ''}
            onBlur={(event) => setParam('language', event.currentTarget.value.trim())}
          />
          <div className="flex items-center gap-2">
            <Checkbox
              id="include-defaults"
              checked={filter.includePlatformDefaults}
              onCheckedChange={(checked) => setParam('defaults', checked === true ? '' : 'no')}
            />
            <Label htmlFor="include-defaults" className="text-sm font-normal">
              Platform defaults
            </Label>
          </div>
        </CardContent>
      </Card>

      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{notificationErrorMessage(error)}</AlertDescription>
        </Alert>
      ) : (
        <Card className="gap-0 py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Template</TableHead>
                <TableHead>Channel</TableHead>
                <TableHead className="hidden md:table-cell">Version</TableHead>
                <TableHead className="hidden lg:table-cell">Updated</TableHead>
                <TableHead className="pr-4">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className={cn(isFetching && !isPending && 'opacity-60')}>
              {isPending &&
                Array.from({ length: 5 }, (_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={5} className="px-4">
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  </TableRow>
                ))}
              {data?.items.map((t) => (
                <TableRow key={t.id} className="cursor-pointer" onClick={() => navigate(`/notifications/templates/${t.id}`)}>
                  <TableCell className="pl-4">
                    <Link
                      to={`/notifications/templates/${t.id}`}
                      className="font-medium hover:underline"
                      onClick={(event) => event.stopPropagation()}
                    >
                      {t.name}
                    </Link>
                    <div className="font-mono text-xs text-muted-foreground">{t.code}</div>
                  </TableCell>
                  <TableCell>
                    {CHANNEL_LABELS[t.channel]} · {t.language}
                    <div className="text-xs text-muted-foreground">{CATEGORY_LABELS[t.category]}</div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    <span className="tabular-nums">v{t.version}</span>
                    {t.isPlatformDefault && (
                      <Badge variant="outline" className="ml-2 font-normal">
                        Platform default
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell whitespace-nowrap">{formatDateTime(t.updatedAt)}</TableCell>
                  <TableCell className="pr-4">
                    <TemplateStatusBadge status={t.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {data && data.items.length === 0 && (
            <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
              <FileText className="size-8 text-muted-foreground" aria-hidden />
              <p className="font-medium">No templates match these filters</p>
            </div>
          )}

          {data && data.totalCount > data.pageSize && (
            <Pager page={data.page} totalPages={data.totalPages} totalCount={data.totalCount} noun="template" onPage={goToPage} />
          )}
        </Card>
      )}

      {creating && <TemplateFormDialog onOpenChange={setCreating} />}
    </div>
  )
}
