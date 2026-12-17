import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Skeleton } from '@/components/ui/skeleton'
import { notificationErrorMessage } from '../errors'
import { useNotificationStatistics } from '../hooks'
import { CHANNEL_LABELS, NOTIFICATION_STATUS_LABELS, typeLabel } from '../labels'
import type { NotificationStatus } from '../types'

const PERIODS = { 1: 'Last 24 hours', 7: 'Last 7 days', 30: 'Last 30 days', 90: 'Last 90 days' } as const
type Days = keyof typeof PERIODS

/** The period as instants, fixed when it is chosen so the query key stays stable between renders. */
function period(days: Days) {
  const to = new Date()
  return { days, from: new Date(to.getTime() - days * 86_400_000).toISOString(), to: to.toISOString() }
}

const percent = (value: number | null) => (value == null ? '—' : `${(value * 100).toFixed(1)}%`)

/** Counts by status, channel and type over a period, with the success rate. Needs notification:manage. */
export function StatisticsPanel() {
  const [range, setRange] = useState(() => period(7))
  const { data, error, isPending } = useNotificationStatistics(range.from, range.to, true)
  const count = (status: NotificationStatus) => data?.byStatus.find((s) => s.status === status)?.count ?? 0
  const tiles: [string, string, string?][] = data
    ? [
        ['Total', String(data.total)],
        ['Success rate', percent(data.successRate), 'Sent or delivered, of those finished'],
        ['Failed', String(count('FAILED')), count('FAILED') > 0 ? 'Open the failed ones to retry' : undefined],
        ['Waiting', String(count('PENDING') + count('PROCESSING')), 'Pending or being sent'],
      ]
    : []

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle>Overview</CardTitle>
          <CardDescription>{error ? notificationErrorMessage(error) : 'Notifications created in the period.'}</CardDescription>
        </div>
        <NativeSelect
          aria-label="Period"
          value={String(range.days)}
          onChange={(event) => setRange(period(Number(event.target.value) as Days))}
        >
          {Object.entries(PERIODS).map(([days, label]) => (
            <NativeSelectOption key={days} value={days}>
              {label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        {isPending && !error ? (
          <Skeleton className="h-20 w-full" />
        ) : (
          data && (
            <>
              <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {tiles.map(([label, value, hint]) => (
                  <div key={label} className="rounded-lg border p-4">
                    <dt className="text-sm text-muted-foreground">{label}</dt>
                    <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
                    {hint && <dd className="text-xs text-muted-foreground">{hint}</dd>}
                  </div>
                ))}
              </dl>
              <div className="grid gap-6 lg:grid-cols-3">
                <Breakdown
                  title="By status"
                  rows={data.byStatus.map((s) => ({ label: NOTIFICATION_STATUS_LABELS[s.status], count: s.count }))}
                  total={data.total}
                />
                <Breakdown
                  title="By channel"
                  rows={data.byChannel.map((c) => ({ label: CHANNEL_LABELS[c.channel], count: c.count, failed: c.failed }))}
                  total={data.total}
                />
                <Breakdown
                  title="By type"
                  rows={[...data.byType]
                    .sort((a, b) => b.count - a.count)
                    .map((t) => ({ label: typeLabel(t.notificationType), count: t.count, failed: t.failed }))}
                  total={data.total}
                />
              </div>
            </>
          )
        )}
      </CardContent>
    </Card>
  )
}

function Breakdown({ title, rows, total }: { title: string; rows: { label: string; count: number; failed?: number }[]; total: number }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-medium">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">None.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {rows.map((row) => (
            <li key={row.label} className="flex flex-col gap-1">
              <div className="flex justify-between gap-2 text-sm">
                <span className="truncate">{row.label}</span>
                <span className="shrink-0 tabular-nums text-muted-foreground">
                  {row.count}
                  {row.failed ? <span className="text-destructive"> · {row.failed} failed</span> : null}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-muted" aria-hidden>
                <div className="h-full rounded-full bg-primary" style={{ width: `${total ? (row.count / total) * 100 : 0}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
