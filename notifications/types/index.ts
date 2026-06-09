import type {
  Notification as ExpoNotification,
  NotificationRequest as ExpoNotificationRequest,
  NotificationResponse as ExpoNotificationResponse,
  NotificationBehavior as ExpoNotificationBehavior,
} from 'expo-notifications';

export enum NotificationPriority {
  MIN = 'min',
  LOW = 'low',
  DEFAULT = 'default',
  HIGH = 'high',
  MAX = 'max',
}

export enum NotificationCategory {
  ALERT = 'alert',
  REMINDER = 'reminder',
  MESSAGE = 'message',
  SOCIAL = 'social',
  SYSTEM = 'system',
  PRODUCTIVITY = 'productivity',
  HEALTH = 'health',
  ENTERTAINMENT = 'entertainment',
  NEWS = 'news',
  PROMO = 'promo',
  TASK = 'task',
  EVENT = 'event',
  APPOINTMENT = 'appointment',
  HABIT = 'habit',
  GOAL = 'goal',
  CUSTOM = 'custom',
}

export enum NotificationStatus {
  SCHEDULED = 'scheduled',
  PENDING = 'pending',
  DELIVERED = 'delivered',
  PRESENTED = 'presented',
  INTERACTED = 'interacted',
  DISMISSED = 'dismissed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
  EXPIRED = 'expired',
}

export enum RepeatInterval {
  NONE = 'none',
  MINUTE = 'minute',
  HOUR = 'hour',
  DAY = 'day',
  WEEK = 'week',
  MONTH = 'month',
  YEAR = 'year',
  CUSTOM = 'custom',
}

export enum AndroidImportance {
  MIN = 1,
  LOW = 2,
  DEFAULT = 3,
  HIGH = 4,
  MAX = 5,
}

export enum IOSInterruptionLevel {
  PASSIVE = 'passive',
  ACTIVE = 'active',
  TIME_SENSITIVE = 'timeSensitive',
  CRITICAL = 'critical',
}

export type NotificationImportance = 'none' | 'min' | 'low' | 'default' | 'high' | 'max';
export type AndroidAudioContentType = 'unknown' | 'speech' | 'music' | 'movie' | 'sonification';
export type AndroidAudioUsage =
  | 'unknown'
  | 'media'
  | 'voice_communication'
  | 'voice_communication_signalling'
  | 'alarm'
  | 'notification'
  | 'notification_ringtone'
  | 'notification_communication_request'
  | 'notification_communication_instant'
  | 'notification_communication_delayed'
  | 'notification_event'
  | 'assistance_accessibility'
  | 'assistance_navigation_guidance'
  | 'assistance_sonification'
  | 'game'
  | 'assistant';
export type AndroidVisibility = 'public' | 'private' | 'secret';
export type PermissionState = 'granted' | 'denied' | 'undetermined';
export type AnalyticsTimeRange = 'today' | 'week' | 'month' | 'quarter' | 'year' | 'all';
export type ExportFormat = 'json' | 'csv';

export interface IOSNotificationPermissionSettings {
  alert?: boolean;
  badge?: boolean;
  sound?: boolean;
  criticalAlert?: boolean;
  carPlay?: boolean;
  lockScreen?: boolean;
  notificationCenter?: boolean;
  announcement?: boolean;
  showPreviews?: number | string;
  grouping?: number | string;
  providesAppNotificationSettings?: boolean;
  provisional?: boolean;
  alertStyle?: number | string;
  status?: number;
}

export interface AndroidNotificationPermissionSettings {
  importance?: number;
  interruptionFilter?: number;
}

export interface NotificationPermissionStatus {
  granted: boolean;
  canAskAgain: boolean;
  expires: string | number | 'never';
  status: PermissionState;
  ios?: IOSNotificationPermissionSettings;
  android?: AndroidNotificationPermissionSettings;
}

export type IOSNotificationSettings = IOSNotificationPermissionSettings;
export type AndroidNotificationSettings = AndroidNotificationPermissionSettings;
export type NotificationPermissionState = PermissionState;

export interface NotificationContent {
  title?: string;
  subtitle?: string;
  body?: string;
  data?: Record<string, any>;
  badge?: number;
  sound?: boolean | string;
  launchImageName?: string;
  sticky?: boolean;
  vibrate?: boolean | number[];
  priority?: NotificationPriority;
  channelId?: string;
  androidChannelId?: string;
  categoryIdentifier?: string;
  attachments?: Array<{ uri: string; mimeType?: string }>;
}

export interface ImmediateTrigger {
  type: 'immediate';
}

export interface TimeIntervalTrigger {
  type: 'interval' | 'timeInterval';
  seconds: number;
  repeats?: boolean;
}

export interface DateTrigger {
  type: 'date';
  date: Date;
  repeats?: boolean;
}

export interface DailyTrigger {
  type: 'daily';
  hour: number;
  minute: number;
  repeats?: boolean;
}

export interface WeeklyTrigger {
  type: 'weekly';
  weekday: number;
  hour: number;
  minute: number;
  repeats?: boolean;
}

export interface CalendarTrigger {
  type: 'calendar';
  year?: number;
  month?: number;
  day?: number;
  weekday?: number;
  hour?: number;
  minute?: number;
  second?: number;
  repeats?: boolean;
}

export interface MonthlyTrigger {
  type: 'monthly';
  date: Date;
  repeats?: boolean;
}

export interface YearlyTrigger {
  type: 'yearly';
  date: Date;
  repeats?: boolean;
}

export type NotificationTrigger =
  | ImmediateTrigger
  | TimeIntervalTrigger
  | DateTrigger
  | DailyTrigger
  | WeeklyTrigger
  | CalendarTrigger
  | MonthlyTrigger
  | YearlyTrigger;

export interface ScheduleOptions {
  type: NotificationTrigger['type'];
  date?: Date;
  intervalSeconds?: number;
  recurring?: boolean;
  hour?: number;
  minute?: number;
  weekday?: number;
  dayOfMonth?: number;
  second?: number;
  month?: number;
  year?: number;
}

export interface NotificationError {
  code: string;
  message: string;
  originalError?: any;
}

export interface ScheduledNotification {
  id: string;
  content: NotificationContent;
  trigger: NotificationTrigger;
  options?: ScheduleOptions;
  createdAt: Date | string;
  status: NotificationStatus;
}

export interface NotificationHistoryEntry {
  id: string;
  title?: string;
  subtitle?: string;
  body?: string;
  category?: string;
  groupKey?: string;
  timestamp?: number;
  deliveredAt?: Date | string | number;
  status?: NotificationStatus;
  isRead?: boolean;
  data?: Record<string, any>;
  content?: NotificationContent;
}

export interface NotificationSettings {
  enabled: boolean;
  categories?: NotificationCategory[];
  priority?: NotificationPriority;
}

export interface NotificationAnalyticsEvent {
  id: string;
  notificationId: string;
  eventType: 'sent' | 'delivered' | 'interacted' | 'dismissed' | 'error';
  timestamp: Date | string;
  category?: NotificationCategory;
  priority?: NotificationPriority;
  metadata?: Record<string, any>;
}

export interface CategoryMetrics {
  category: NotificationCategory;
  totalSent: number;
  totalDelivered: number;
  totalInteracted: number;
  totalDismissed: number;
  interactionRate: number;
  dismissalRate: number;
}

export interface PriorityMetrics {
  priority: NotificationPriority;
  totalSent: number;
  totalDelivered: number;
  totalInteracted: number;
  totalDismissed: number;
  interactionRate: number;
  dismissalRate: number;
}

export interface NotificationMetrics {
  totalSent: number;
  totalDelivered: number;
  totalInteracted: number;
  totalDismissed: number;
  totalErrors: number;
  deliveryRate: number;
  interactionRate: number;
  dismissalRate: number;
  byCategory: Map<NotificationCategory, CategoryMetrics>;
  byPriority: Map<NotificationPriority, PriorityMetrics>;
  lastUpdated: Date | string;
}

export interface SerializedNotificationMetrics extends Omit<
  NotificationMetrics,
  'byCategory' | 'byPriority'
> {
  byCategory: Record<string, CategoryMetrics>;
  byPriority: Record<string, PriorityMetrics>;
}

export interface DailyMetricsBreakdown {
  date: string;
  sent: number;
  delivered: number;
  interacted: number;
  dismissed: number;
  errors: number;
}

export interface TimeBasedMetrics {
  timeRange: AnalyticsTimeRange;
  startDate: Date;
  endDate: Date;
  totalSent: number;
  totalDelivered: number;
  totalInteracted: number;
  totalDismissed: number;
  totalErrors: number;
  deliveryRate?: number;
  interactionRate?: number;
  dismissalRate?: number;
  dailyBreakdown?: Map<string, DailyMetricsBreakdown>;
}

export interface NotificationAnalyticsData {
  delivered?: number;
  clicked?: number;
  dismissed?: number;
  events?: NotificationAnalyticsEvent[];
  metrics?: NotificationMetrics | SerializedNotificationMetrics;
}

export interface NotificationAudioAttributes {
  contentType?: AndroidAudioContentType;
  usage?: AndroidAudioUsage;
  flags?: {
    enforceAudibility?: boolean;
    requestHardwareAudioVideoSynchronization?: boolean;
  };
}

export interface NotificationChannelInput {
  id: string;
  name: string;
  importance?: NotificationImportance;
  description?: string;
  sound?: string | null;
  vibrationPattern?: number[];
  enableLights?: boolean;
  lightColor?: string;
  showBadge?: boolean;
  bypassDnd?: boolean;
  groupId?: string;
  enableVibrate?: boolean;
  audioAttributes?: NotificationAudioAttributes;
  lockscreenVisibility?: AndroidVisibility;
}

export interface NotificationChannel extends NotificationChannelInput {
  createdAt?: Date | string;
}

export interface NotificationChannelGroup {
  id: string;
  name: string;
  description?: string;
  channels?: Array<{ id: string; name?: string }>;
}

export interface NotificationQueueItem {
  id: string;
  content: NotificationContent;
  options: ScheduleOptions;
}

export type NotificationQueue = NotificationQueueItem[];

export interface StorageMigration {
  from: number;
  to: number;
  migrate: (data: any) => any;
}

export type StorageKey = string;

export type NotificationRequest = ExpoNotificationRequest;
export type NotificationResponse = ExpoNotificationResponse;
export type Notification = ExpoNotification;
export type NotificationBehavior = ExpoNotificationBehavior;

export type NotificationHistory = NotificationHistoryEntry;
export type NotificationHistoryList = NotificationHistoryEntry[];
export type NotificationBehaviorResult = NotificationBehavior;
export type NotificationHandler = (response: NotificationResponse) => void;
export type NotificationListener = (notification: Notification) => void;
