/**
 * PowerSync Schema Definition
 *
 * Main schema that registers all core system tables.
 * This must match your PostgreSQL tables in Supabase.
 */

import { Schema } from '@powersync/common';

// Import core schemas
import { user_profiles } from './schemas/auth.schema';
import {
  push_tokens,
  notification_queue,
  user_notification_preferences,
} from './schemas/notifications.schema';
import { tasks } from './schemas/tasks.schema';
import { feature_flags } from './schemas/featureFlags.schema';

/**
 * App Schema
 * Register all core system tables here
 */
export const AppSchema = new Schema({
  user_profiles,
  push_tokens,
  notification_queue,
  user_notification_preferences,
  tasks,
  feature_flags,
});

// Re-export row types and helpers
export type { UserProfileRow } from './schemas/auth.schema';
export type { TaskRow } from './schemas/tasks.schema';
export type { FeatureFlagRow } from './schemas/featureFlags.schema';

export type {
  PushTokenRow,
  NotificationQueueRow,
  NotificationQueueType,
  NotificationQueueStatus,
  UserNotificationPreferencesRow,
  CategoryPreference,
} from './schemas/notifications.schema';
export { parseNotificationData, parseCategoryPreferences } from './schemas/notifications.schema';
