/**
 * Notifications Schema - PowerSync
 *
 * PowerSync schema definitions for Push Notifications feature
 * Synced from Supabase PostgreSQL tables
 *
 * Tables:
 * - push_tokens: Device push notification tokens
 * - notification_queue: Central queue for batched processing
 * - user_notification_preferences: User notification settings
 *
 * NOTE: All timestamp fields are stored as ISO strings in SQLite
 * JSON fields are stored as stringified JSON
 */

import { column, Table } from '@powersync/common';
import { safeJsonParseOrDefault } from '../utils/safeJson';

// ============================================================================
// PUSH TOKENS
// ============================================================================

/**
 * Push Tokens - Stores Expo push notification tokens for each user device
 */
export const push_tokens = new Table(
  {
    user_id: column.text,
    device_id: column.text,
    token: column.text,
    platform: column.text, // 'ios' | 'android' | 'web'
    device_name: column.text,
    app_version: column.text,
    is_active: column.integer, // 0 or 1 (boolean)
    last_used_at: column.text,
    created_at: column.text,
    updated_at: column.text,
  },
  {
    indexes: {
      user_id: ['user_id'],
      user_device: ['user_id', 'device_id'],
      active_tokens: ['is_active'],
    },
  }
);

/**
 * TypeScript interface for push_tokens row
 */
export interface PushTokenRow {
  id: string;
  user_id: string;
  device_id: string;
  token: string;
  platform: 'ios' | 'android' | 'web';
  device_name: string | null;
  app_version: string | null;
  is_active: number; // 0 or 1
  last_used_at: string | null;
  created_at: string;
  updated_at: string;
}

// ============================================================================
// NOTIFICATION QUEUE
// ============================================================================

/**
 * Notification Queue - Central queue for all notifications to be processed
 */
export const notification_queue = new Table(
  {
    user_id: column.text,
    notification_type: column.text,
    priority: column.integer,
    title: column.text,
    body: column.text,
    data: column.text, // JSON string
    scheduled_for: column.text,
    expires_at: column.text,
    status: column.text, // 'pending' | 'processing' | 'sent' | 'failed' | 'expired' | 'cancelled'
    processed_at: column.text,
    error_message: column.text,
    retry_count: column.integer,
    max_retries: column.integer,
    group_key: column.text,
    deep_link: column.text,
    created_at: column.text,
    updated_at: column.text,
  },
  {
    indexes: {
      user_id: ['user_id'],
      user_status: ['user_id', 'status'],
      pending: ['status', 'scheduled_for'],
      type_status: ['notification_type', 'status'],
      group_key: ['group_key'],
    },
  }
);

/**
 * Notification types enum
 */
export type NotificationQueueType = 'task_deadline' | 'system' | 'digest';

/**
 * Notification status enum
 */
export type NotificationQueueStatus =
  | 'pending'
  | 'processing'
  | 'sent'
  | 'failed'
  | 'expired'
  | 'cancelled';

/**
 * TypeScript interface for notification_queue row
 */
export interface NotificationQueueRow {
  id: string;
  user_id: string;
  notification_type: NotificationQueueType;
  priority: number;
  title: string;
  body: string;
  data: string; // JSON string
  scheduled_for: string;
  expires_at: string;
  status: NotificationQueueStatus;
  processed_at: string | null;
  error_message: string | null;
  retry_count: number;
  max_retries: number;
  group_key: string | null;
  deep_link: string | null;
  created_at: string;
  updated_at: string;
}

// ============================================================================
// USER NOTIFICATION PREFERENCES
// ============================================================================

/**
 * User Notification Preferences - Global notification settings per user
 */
export const user_notification_preferences = new Table(
  {
    user_id: column.text,
    // Global settings
    notifications_enabled: column.integer, // 0 or 1
    push_enabled: column.integer, // 0 or 1
    in_app_enabled: column.integer, // 0 or 1
    email_enabled: column.integer, // 0 or 1
    // Quiet hours
    quiet_hours_enabled: column.integer, // 0 or 1
    quiet_hours_start: column.text, // TIME as string "HH:MM"
    quiet_hours_end: column.text, // TIME as string "HH:MM"
    quiet_hours_timezone: column.text,
    quiet_hours_override_urgent: column.integer, // 0 or 1
    // Category preferences (JSON)
    category_preferences: column.text, // JSON string
    // Digest preferences
    daily_digest_enabled: column.integer, // 0 or 1
    daily_digest_time: column.text, // TIME as string "HH:MM"
    weekly_digest_enabled: column.integer, // 0 or 1
    weekly_digest_day: column.integer, // 0-6 (Sunday-Saturday)
    weekly_digest_time: column.text, // TIME as string "HH:MM"
    // Sound preferences
    default_sound: column.text,
    custom_sounds: column.text, // JSON string
    // Vibration preferences
    vibration_enabled: column.integer, // 0 or 1
    vibration_pattern: column.text,
    // Snooze preferences
    default_snooze_duration: column.integer, // minutes
    max_snoozes_per_notification: column.integer,
    // Rate limiting
    max_notifications_per_hour: column.integer,
    max_notifications_per_day: column.integer,
    // Smart scheduling
    smart_scheduling_enabled: column.integer, // 0 or 1
    preferred_notification_times: column.text, // JSON string
    // Timestamps
    created_at: column.text,
    updated_at: column.text,
  },
  {
    indexes: {
      user_id: ['user_id'],
    },
  }
);

/**
 * Category preference structure
 */
export interface CategoryPreference {
  enabled: boolean;
  push: boolean;
  sound: boolean;
  vibrate: boolean;
}

/**
 * TypeScript interface for user_notification_preferences row
 */
export interface UserNotificationPreferencesRow {
  id: string;
  user_id: string;
  // Global settings
  notifications_enabled: number; // 0 or 1
  push_enabled: number; // 0 or 1
  in_app_enabled: number; // 0 or 1
  email_enabled: number; // 0 or 1
  // Quiet hours
  quiet_hours_enabled: number; // 0 or 1
  quiet_hours_start: string | null;
  quiet_hours_end: string | null;
  quiet_hours_timezone: string;
  quiet_hours_override_urgent: number; // 0 or 1
  // Category preferences
  category_preferences: string; // JSON string of Record<string, CategoryPreference>
  // Digest preferences
  daily_digest_enabled: number; // 0 or 1
  daily_digest_time: string | null;
  weekly_digest_enabled: number; // 0 or 1
  weekly_digest_day: number;
  weekly_digest_time: string | null;
  // Sound preferences
  default_sound: string;
  custom_sounds: string; // JSON string
  // Vibration preferences
  vibration_enabled: number; // 0 or 1
  vibration_pattern: string;
  // Snooze preferences
  default_snooze_duration: number;
  max_snoozes_per_notification: number;
  // Rate limiting
  max_notifications_per_hour: number;
  max_notifications_per_day: number;
  // Smart scheduling
  smart_scheduling_enabled: number; // 0 or 1
  preferred_notification_times: string; // JSON string
  // Timestamps
  created_at: string;
  updated_at: string;
}

// ============================================================================
// HELPER TYPES
// ============================================================================

/**
 * Parsed notification data
 */
export interface NotificationData {
  taskId?: string;
  deepLink?: string;
  [key: string]: any;
}

/**
 * Parse notification data from JSON string
 */
export function parseNotificationData(dataString: string): NotificationData {
  return safeJsonParseOrDefault<NotificationData>(dataString, {});
}

/**
 * Parse category preferences from JSON string
 */
export function parseCategoryPreferences(prefsString: string): Record<string, CategoryPreference> {
  return safeJsonParseOrDefault<Record<string, CategoryPreference>>(prefsString, {});
}
