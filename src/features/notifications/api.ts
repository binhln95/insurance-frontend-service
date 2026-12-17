import type { GraphQLRequest } from '@/features/auth/use-graphql'
import type {
  CreateTemplateInput,
  Notification,
  NotificationFilter,
  NotificationPreference,
  NotificationRecipient,
  NotificationStatistics,
  NotificationSummary,
  NotificationTemplate,
  Page,
  SendNotificationInput,
  TemplateFilter,
  UpdateTemplateInput,
  UpsertRecipientInput,
} from './types'

const PAGE_FIELDS = 'page pageSize totalCount totalPages hasNextPage hasPreviousPage'
const SUMMARY_FIELDS = `
  id notificationType category channel status recipientId recipientAddress subject priority attemptCount failureCode
  createdAt sentAt deliveredAt
`
const NOTIFICATION_FIELDS = `
  ${SUMMARY_FIELDS} tenantId templateId templateVersion language content sourceEventId sourceEventType correlationId
  requestedBy nextAttemptAt failureReason
  deliveries { id attemptNumber provider providerMessageId status errorCode errorMessage attemptedAt completedAt }
`
const TEMPLATE_FIELDS = `
  id tenantId isPlatformDefault code name channel category language version subjectTemplate bodyTemplate variables status
  createdAt updatedAt
`
const PREFERENCE_FIELDS = 'id recipientId notificationType channel isEnabled updatedAt updatedBy'
const RECIPIENT_FIELDS = 'id recipientId displayName email phone hasPushToken language updatedAt'

// ------------------------------------------------------------------------------------------------- notifications

export async function searchNotifications(
  request: GraphQLRequest,
  filter: NotificationFilter,
  pagination: { page: number; pageSize: number },
): Promise<Page<NotificationSummary>> {
  const data = await request<{ getNotifications: Page<NotificationSummary> }>(
    `query Notifications($filter: NotificationFilterInput, $pagination: PaginationInput) {
      getNotifications(filter: $filter, pagination: $pagination) { items { ${SUMMARY_FIELDS} } ${PAGE_FIELDS} }
    }`,
    { filter, pagination },
  )
  return data.getNotifications
}

export async function getNotification(request: GraphQLRequest, id: string): Promise<Notification | null> {
  const data = await request<{ getNotification: Notification | null }>(
    `query Notification($id: UUID!) { getNotification(id: $id) { ${NOTIFICATION_FIELDS} } }`,
    { id },
  )
  return data.getNotification
}

export async function getStatistics(request: GraphQLRequest, from: string, to: string): Promise<NotificationStatistics> {
  const data = await request<{ getNotificationStatistics: NotificationStatistics }>(
    `query NotificationStatistics($from: DateTime, $to: DateTime) {
      getNotificationStatistics(from: $from, to: $to) {
        from to total successRate
        byStatus { status count }
        byChannel { channel count failed }
        byType { notificationType count failed }
      }
    }`,
    { from, to },
  )
  return data.getNotificationStatistics
}

export async function sendNotification(request: GraphQLRequest, input: SendNotificationInput): Promise<{ id: string }> {
  const data = await request<{ sendNotification: { id: string } }>(
    `mutation SendNotification($input: SendNotificationInput!) { sendNotification(input: $input) { id } }`,
    { input },
  )
  return data.sendNotification
}

export async function retryNotification(
  request: GraphQLRequest,
  input: { notificationId: string; recipientAddress: string | null },
): Promise<void> {
  await request(`mutation RetryNotification($input: RetryNotificationInput!) { retryNotification(input: $input) { id } }`, {
    input,
  })
}

export async function cancelNotification(request: GraphQLRequest, input: { notificationId: string; reason: string }): Promise<void> {
  await request(`mutation CancelNotification($input: CancelNotificationInput!) { cancelNotification(input: $input) { id } }`, {
    input,
  })
}

// ------------------------------------------------------------------------------------------------- templates

export async function searchTemplates(
  request: GraphQLRequest,
  filter: TemplateFilter,
  pagination: { page: number; pageSize: number },
): Promise<Page<NotificationTemplate>> {
  const data = await request<{ getNotificationTemplates: Page<NotificationTemplate> }>(
    `query NotificationTemplates($filter: NotificationTemplateFilterInput, $pagination: PaginationInput) {
      getNotificationTemplates(filter: $filter, pagination: $pagination) { items { ${TEMPLATE_FIELDS} } ${PAGE_FIELDS} }
    }`,
    { filter, pagination },
  )
  return data.getNotificationTemplates
}

export async function getTemplate(request: GraphQLRequest, id: string): Promise<NotificationTemplate | null> {
  const data = await request<{ getNotificationTemplate: NotificationTemplate | null }>(
    `query NotificationTemplate($id: UUID!) { getNotificationTemplate(id: $id) { ${TEMPLATE_FIELDS} } }`,
    { id },
  )
  return data.getNotificationTemplate
}

export async function createTemplate(request: GraphQLRequest, input: CreateTemplateInput): Promise<NotificationTemplate> {
  const data = await request<{ createNotificationTemplate: NotificationTemplate }>(
    `mutation CreateNotificationTemplate($input: CreateNotificationTemplateInput!) {
      createNotificationTemplate(input: $input) { ${TEMPLATE_FIELDS} }
    }`,
    { input },
  )
  return data.createNotificationTemplate
}

/** Creates the next version (or, from a platform default, the tenant's own copy): versions are immutable. */
export async function updateTemplate(request: GraphQLRequest, input: UpdateTemplateInput): Promise<NotificationTemplate> {
  const data = await request<{ updateNotificationTemplate: NotificationTemplate }>(
    `mutation UpdateNotificationTemplate($input: UpdateNotificationTemplateInput!) {
      updateNotificationTemplate(input: $input) { ${TEMPLATE_FIELDS} }
    }`,
    { input },
  )
  return data.updateNotificationTemplate
}

export async function setTemplateActive(request: GraphQLRequest, templateId: string, active: boolean): Promise<void> {
  const name = active ? 'activateNotificationTemplate' : 'deactivateNotificationTemplate'
  await request(
    `mutation ${active ? 'Activate' : 'Deactivate'}NotificationTemplate($templateId: UUID!) { ${name}(templateId: $templateId) { id } }`,
    { templateId },
  )
}

// ------------------------------------------------------------------------------------------------- recipients

export async function getRecipient(request: GraphQLRequest, recipientId: string): Promise<NotificationRecipient | null> {
  const data = await request<{ getNotificationRecipient: NotificationRecipient | null }>(
    `query NotificationRecipient($recipientId: UUID!) { getNotificationRecipient(recipientId: $recipientId) { ${RECIPIENT_FIELDS} } }`,
    { recipientId },
  )
  return data.getNotificationRecipient
}

export async function upsertRecipient(request: GraphQLRequest, input: UpsertRecipientInput): Promise<NotificationRecipient> {
  const data = await request<{ upsertNotificationRecipient: NotificationRecipient }>(
    `mutation UpsertNotificationRecipient($input: UpsertNotificationRecipientInput!) {
      upsertNotificationRecipient(input: $input) { ${RECIPIENT_FIELDS} }
    }`,
    { input },
  )
  return data.upsertNotificationRecipient
}

export async function getPreferences(request: GraphQLRequest, recipientId: string): Promise<NotificationPreference[]> {
  const data = await request<{ getNotificationPreferences: NotificationPreference[] }>(
    `query NotificationPreferences($recipientId: UUID!) { getNotificationPreferences(recipientId: $recipientId) { ${PREFERENCE_FIELDS} } }`,
    { recipientId },
  )
  return data.getNotificationPreferences
}

export async function updatePreference(
  request: GraphQLRequest,
  input: Pick<NotificationPreference, 'recipientId' | 'notificationType' | 'channel' | 'isEnabled'>,
): Promise<void> {
  await request(
    `mutation UpdateNotificationPreference($input: UpdateNotificationPreferenceInput!) { updateNotificationPreference(input: $input) { id } }`,
    { input },
  )
}
