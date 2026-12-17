/** Types of the notification service (subgraph `notification`). */

export type NotificationStatus = 'PENDING' | 'PROCESSING' | 'SENT' | 'DELIVERED' | 'FAILED' | 'CANCELLED'
export type NotificationChannel = 'EMAIL' | 'SMS' | 'PUSH'
export type NotificationCategory = 'TRANSACTIONAL' | 'MARKETING'
export type DeliveryStatus = 'ACCEPTED' | 'DELIVERED' | 'TRANSIENT_FAILURE' | 'PERMANENT_FAILURE'
export type TemplateStatus = 'ACTIVE' | 'INACTIVE'

export type NotificationDelivery = {
  id: string
  attemptNumber: number
  /** e.g. ses, sns-sms, development. */
  provider: string
  providerMessageId: string | null
  status: DeliveryStatus
  errorCode: string | null
  errorMessage: string | null
  attemptedAt: string
  completedAt: string | null
}

/** A row of the notifications list. */
export type NotificationSummary = {
  id: string
  notificationType: string
  category: NotificationCategory
  channel: NotificationChannel
  status: NotificationStatus
  recipientId: string | null
  /** Email, E.164 phone number or push token; null when it could not be resolved. */
  recipientAddress: string | null
  subject: string | null
  priority: number
  attemptCount: number
  failureCode: string | null
  createdAt: string
  sentAt: string | null
  deliveredAt: string | null
}

export type Notification = NotificationSummary & {
  tenantId: string
  templateId: string | null
  templateVersion: number | null
  language: string | null
  /** The rendered message (HTML for email). */
  content: string | null
  /** The event that caused it, or manual:<idempotencyKey> for sendNotification. */
  sourceEventId: string
  sourceEventType: string | null
  correlationId: string | null
  requestedBy: string | null
  /** PENDING: when the next attempt is due. */
  nextAttemptAt: string | null
  failureReason: string | null
  deliveries: NotificationDelivery[]
}

export type Page<T> = {
  items: T[]
  page: number
  pageSize: number
  totalCount: number
  totalPages: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

export type NotificationFilter = {
  status?: NotificationStatus
  channel?: NotificationChannel
  notificationType?: string
  recipientId?: string
  sourceEventId?: string
  correlationId?: string
  createdFrom?: string
  createdTo?: string
}

export type NotificationStatistics = {
  from: string
  to: string
  total: number
  /** (SENT + DELIVERED) / (SENT + DELIVERED + FAILED); null when none finished. */
  successRate: number | null
  byStatus: { status: NotificationStatus; count: number }[]
  byChannel: { channel: NotificationChannel; count: number; failed: number }[]
  byType: { notificationType: string; count: number; failed: number }[]
}

/** One immutable version of a template. Placeholders are written {{Name}}. */
export type NotificationTemplate = {
  id: string
  tenantId: string | null
  /** Platform default: read-only, used by tenants without their own active version. */
  isPlatformDefault: boolean
  code: string
  name: string
  channel: NotificationChannel
  category: NotificationCategory
  language: string
  version: number
  subjectTemplate: string | null
  /** HTML for email, plain text otherwise. */
  bodyTemplate: string
  variables: string[]
  status: TemplateStatus
  createdAt: string
  updatedAt: string
}

export type TemplateFilter = {
  code?: string
  channel?: NotificationChannel
  language?: string
  status?: TemplateStatus
  includePlatformDefaults: boolean
}

export type NotificationPreference = {
  id: string
  recipientId: string
  /** A notification type, or * for every type on the channel. */
  notificationType: string
  channel: NotificationChannel
  isEnabled: boolean
  updatedAt: string
  updatedBy: string | null
}

/** Where a customer or user receives notifications. The push token itself is never returned. */
export type NotificationRecipient = {
  id: string
  recipientId: string
  displayName: string | null
  email: string | null
  phone: string | null
  hasPushToken: boolean
  language: string | null
  updatedAt: string
}

export type SendNotificationInput = {
  notificationType: string
  idempotencyKey: string
  channel: NotificationChannel
  recipientId: string | null
  recipientAddress: string | null
  templateCode: string | null
  language: string | null
  variables: { name: string; value: string | null }[]
  priority: number
}

export type CreateTemplateInput = {
  code: string
  name: string
  bodyTemplate: string
  channel: NotificationChannel
  category: NotificationCategory
  language: string
  subjectTemplate: string | null
  activate: boolean
}

export type UpdateTemplateInput = {
  templateId: string
  bodyTemplate: string
  subjectTemplate: string | null
  name: string | null
  category: NotificationCategory | null
  activate: boolean
}

export type UpsertRecipientInput = {
  recipientId: string
  displayName: string | null
  email: string | null
  phone: string | null
  pushToken: string | null
  language: string | null
}
