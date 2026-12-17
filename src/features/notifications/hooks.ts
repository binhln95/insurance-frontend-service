import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useGraphQL } from '@/features/auth/use-graphql'
import * as api from './api'
import type {
  CreateTemplateInput,
  NotificationFilter,
  NotificationPreference,
  SendNotificationInput,
  TemplateFilter,
  UpdateTemplateInput,
  UpsertRecipientInput,
} from './types'

export const notificationKeys = {
  all: ['notifications'] as const,
  search: (filter: NotificationFilter, page: number) => ['notifications', 'search', filter, page] as const,
  detail: (id: string) => ['notifications', 'detail', id] as const,
  statistics: (from: string, to: string) => ['notifications', 'statistics', from, to] as const,
  templates: ['notification-templates'] as const,
  templateSearch: (filter: TemplateFilter, page: number) => ['notification-templates', 'search', filter, page] as const,
  template: (id: string) => ['notification-templates', 'detail', id] as const,
  recipients: ['notification-recipients'] as const,
  recipient: (id: string) => ['notification-recipients', 'recipient', id] as const,
  preferences: (id: string) => ['notification-recipients', 'preferences', id] as const,
}

const PAGE_SIZE = 20
/** How often to read a notification that is still on its way: only the delivery worker moves it on. */
const POLL_MS = 5000

export function useNotificationSearch(filter: NotificationFilter, page: number) {
  const request = useGraphQL()
  return useQuery({
    queryKey: notificationKeys.search(filter, page),
    queryFn: () => api.searchNotifications(request, filter, { page, pageSize: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  })
}

export function useNotification(id: string) {
  const request = useGraphQL()
  return useQuery({
    queryKey: notificationKeys.detail(id),
    queryFn: () => api.getNotification(request, id),
    refetchInterval: (query) => {
      const status = query.state.data?.status
      return status === 'PENDING' || status === 'PROCESSING' || status === 'SENT' ? POLL_MS : false
    },
  })
}

export function useNotificationStatistics(from: string, to: string, enabled: boolean) {
  const request = useGraphQL()
  return useQuery({
    queryKey: notificationKeys.statistics(from, to),
    queryFn: () => api.getStatistics(request, from, to),
    enabled,
  })
}

function useInvalidate(...keys: (readonly string[])[]) {
  const queryClient = useQueryClient()
  return () => {
    for (const queryKey of keys) void queryClient.invalidateQueries({ queryKey })
  }
}

export function useSendNotification() {
  const request = useGraphQL()
  const refresh = useInvalidate(notificationKeys.all)
  return useMutation({ mutationFn: (input: SendNotificationInput) => api.sendNotification(request, input), onSettled: refresh })
}

export function useRetryNotification() {
  const request = useGraphQL()
  const refresh = useInvalidate(notificationKeys.all)
  return useMutation({
    mutationFn: (input: { notificationId: string; recipientAddress: string | null }) => api.retryNotification(request, input),
    onSettled: refresh,
  })
}

export function useCancelNotification() {
  const request = useGraphQL()
  const refresh = useInvalidate(notificationKeys.all)
  return useMutation({
    mutationFn: (input: { notificationId: string; reason: string }) => api.cancelNotification(request, input),
    onSettled: refresh,
  })
}

export function useTemplateSearch(filter: TemplateFilter, page: number) {
  const request = useGraphQL()
  return useQuery({
    queryKey: notificationKeys.templateSearch(filter, page),
    queryFn: () => api.searchTemplates(request, filter, { page, pageSize: 50 }),
    placeholderData: keepPreviousData,
  })
}

/** Every version of one template family (code, channel, language), newest first: the tenant's own and the default. */
export function useTemplateVersions(template: { code: string; channel: TemplateFilter['channel']; language: string } | null) {
  const request = useGraphQL()
  const filter: TemplateFilter = {
    code: template?.code,
    channel: template?.channel,
    language: template?.language,
    includePlatformDefaults: true,
  }
  return useQuery({
    queryKey: notificationKeys.templateSearch(filter, 1),
    queryFn: () => api.searchTemplates(request, filter, { page: 1, pageSize: 100 }),
    enabled: !!template,
    select: (page) => [...page.items].sort((a, b) => Number(a.isPlatformDefault) - Number(b.isPlatformDefault) || b.version - a.version),
  })
}

export function useTemplate(id: string) {
  const request = useGraphQL()
  return useQuery({ queryKey: notificationKeys.template(id), queryFn: () => api.getTemplate(request, id) })
}

export function useCreateTemplate() {
  const request = useGraphQL()
  const refresh = useInvalidate(notificationKeys.templates)
  return useMutation({ mutationFn: (input: CreateTemplateInput) => api.createTemplate(request, input), onSettled: refresh })
}

export function useUpdateTemplate() {
  const request = useGraphQL()
  const refresh = useInvalidate(notificationKeys.templates)
  return useMutation({ mutationFn: (input: UpdateTemplateInput) => api.updateTemplate(request, input), onSettled: refresh })
}

export function useSetTemplateActive() {
  const request = useGraphQL()
  const refresh = useInvalidate(notificationKeys.templates)
  return useMutation({
    mutationFn: ({ templateId, active }: { templateId: string; active: boolean }) => api.setTemplateActive(request, templateId, active),
    onSettled: refresh,
  })
}

export function useRecipient(recipientId: string | null) {
  const request = useGraphQL()
  return useQuery({
    queryKey: notificationKeys.recipient(recipientId ?? ''),
    queryFn: () => api.getRecipient(request, recipientId!),
    enabled: !!recipientId,
  })
}

export function useUpsertRecipient() {
  const request = useGraphQL()
  const refresh = useInvalidate(notificationKeys.recipients)
  return useMutation({ mutationFn: (input: UpsertRecipientInput) => api.upsertRecipient(request, input), onSettled: refresh })
}

export function usePreferences(recipientId: string | null) {
  const request = useGraphQL()
  return useQuery({
    queryKey: notificationKeys.preferences(recipientId ?? ''),
    queryFn: () => api.getPreferences(request, recipientId!),
    enabled: !!recipientId,
  })
}

export function useUpdatePreference() {
  const request = useGraphQL()
  const refresh = useInvalidate(notificationKeys.recipients)
  return useMutation({
    mutationFn: (input: Pick<NotificationPreference, 'recipientId' | 'notificationType' | 'channel' | 'isEnabled'>) =>
      api.updatePreference(request, input),
    onSettled: refresh,
  })
}
