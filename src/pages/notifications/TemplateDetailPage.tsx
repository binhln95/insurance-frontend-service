import { ArrowLeft, CircleAlert, FilePen, FileText, Power, PowerOff } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { toast } from 'sonner'
import { ButtonLink } from '@/components/button-link'
import { ConfirmDialog } from '@/components/form/dialogs'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PERMISSIONS, usePermission } from '@/features/auth/permissions'
import { TemplateStatusBadge } from '@/features/notifications/components/badges'
import { ContentPreview } from '@/features/notifications/components/NotificationsHeader'
import { TemplateFormDialog } from '@/features/notifications/components/TemplateFormDialog'
import { notificationErrorMessage } from '@/features/notifications/errors'
import { useSetTemplateActive, useTemplate, useTemplateVersions } from '@/features/notifications/hooks'
import { CATEGORY_LABELS, CHANNEL_LABELS } from '@/features/notifications/labels'
import type { NotificationTemplate } from '@/features/notifications/types'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'

function BackLink() {
  return (
    <ButtonLink to="/notifications/templates" variant="ghost" size="sm" className="-ml-2 w-fit">
      <ArrowLeft aria-hidden />
      Templates
    </ButtonLink>
  )
}

export function TemplateDetailPage() {
  const { templateId = '' } = useParams()
  const { data, error, isPending } = useTemplate(templateId)

  if (isPending) {
    return (
      <div className="flex flex-col gap-6">
        <BackLink />
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="flex flex-col gap-6">
        <BackLink />
        <Alert variant="destructive">
          <CircleAlert aria-hidden />
          <AlertTitle>{error ? 'Could not load this template' : 'Template not found'}</AlertTitle>
          <AlertDescription>{error ? notificationErrorMessage(error) : 'The link is wrong.'}</AlertDescription>
        </Alert>
      </div>
    )
  }

  return <TemplateView key={data.id} template={data} />
}

function TemplateView({ template: t }: { template: NotificationTemplate }) {
  const canManage = usePermission(PERMISSIONS.notificationManage)
  const versions = useTemplateVersions(t)
  const setActive = useSetTemplateActive()
  const [dialog, setDialog] = useState<'edit' | 'toggle' | null>(null)
  const activate = t.status !== 'ACTIVE'
  const ownActive = versions.data?.find((v) => !v.isPlatformDefault && v.status === 'ACTIVE')

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <BackLink />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex size-12 items-center justify-center rounded-lg bg-primary/10 text-primary dark:bg-primary/30 dark:text-primary-foreground">
              <FileText className="size-6" aria-hidden />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-tight">{t.name}</h1>
                <TemplateStatusBadge status={t.status} />
                {t.isPlatformDefault && <Badge variant="outline">Platform default</Badge>}
              </div>
              <p className="text-muted-foreground">
                <span className="font-mono">{t.code}</span> · {CHANNEL_LABELS[t.channel]} · {t.language} · v{t.version} ·{' '}
                {CATEGORY_LABELS[t.category].toLowerCase()}
              </p>
            </div>
          </div>
          {canManage && (
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => setDialog('edit')}>
                <FilePen aria-hidden />
                {t.isPlatformDefault ? 'Customize' : 'Edit'}
              </Button>
              {!t.isPlatformDefault && (
                <Button variant="outline" onClick={() => setDialog('toggle')}>
                  {activate ? <Power aria-hidden /> : <PowerOff aria-hidden />}
                  {activate ? 'Activate' : 'Deactivate'}
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {t.isPlatformDefault && ownActive && (
        <Alert>
          <AlertTitle>Not in use for your organization</AlertTitle>
          <AlertDescription>
            Your own{' '}
            <Link to={`/notifications/templates/${ownActive.id}`} className="underline">
              version {ownActive.version}
            </Link>{' '}
            is active and takes precedence over this default.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <Card>
          <CardHeader>
            <CardTitle>Message</CardTitle>
            {t.subjectTemplate && <CardDescription>Subject: {t.subjectTemplate}</CardDescription>}
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="preview">
              <TabsList>
                <TabsTrigger value="preview">Preview</TabsTrigger>
                <TabsTrigger value="source">Source</TabsTrigger>
              </TabsList>
              <TabsContent value="preview">
                <ContentPreview content={t.bodyTemplate} html={t.channel === 'EMAIL'} />
              </TabsContent>
              <TabsContent value="source">
                <pre className="max-h-[28rem] overflow-auto rounded-md bg-muted p-4 font-mono text-xs whitespace-pre-wrap">
                  {t.bodyTemplate}
                </pre>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Placeholders</CardTitle>
              <CardDescription>Filled from the event’s fields, plus RecipientName.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-1">
              {t.variables.length === 0 ? (
                <span className="text-sm text-muted-foreground">None.</span>
              ) : (
                t.variables.map((name) => (
                  <Badge key={name} variant="outline" className="font-mono font-normal">
                    {name}
                  </Badge>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Versions</CardTitle>
            </CardHeader>
            <CardContent>
              {versions.isPending ? (
                <Skeleton className="h-16 w-full" />
              ) : (
                <ol className="flex flex-col gap-2 text-sm">
                  {versions.data?.map((v) => (
                    <li key={v.id}>
                      <Link
                        to={`/notifications/templates/${v.id}`}
                        className={cn(
                          'flex items-center justify-between gap-2 rounded-md px-2 py-1 hover:bg-muted',
                          v.id === t.id && 'bg-muted font-medium',
                        )}
                      >
                        <span>
                          v{v.version}
                          {v.isPlatformDefault && <span className="text-muted-foreground"> · default</span>}
                          <span className="block text-xs font-normal text-muted-foreground">{formatDateTime(v.createdAt)}</span>
                        </span>
                        <TemplateStatusBadge status={v.status} />
                      </Link>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {dialog === 'edit' && <TemplateFormDialog source={t} onOpenChange={(open) => !open && setDialog(null)} />}

      <ConfirmDialog
        open={dialog === 'toggle'}
        onOpenChange={(open) => !open && setDialog(null)}
        title={activate ? `Activate version ${t.version}?` : `Deactivate version ${t.version}?`}
        description={
          activate
            ? 'It becomes the version used for new notifications; the version active now is deactivated.'
            : 'New notifications fall back to the platform default, if there is one; without it they fail until a version is active.'
        }
        confirmLabel={activate ? 'Activate' : 'Deactivate'}
        destructive={!activate}
        errorMessage={notificationErrorMessage}
        onConfirm={async () => {
          await setActive.mutateAsync({ templateId: t.id, active: activate })
          toast.success(activate ? 'Version activated.' : 'Version deactivated.')
        }}
      />
    </div>
  )
}
