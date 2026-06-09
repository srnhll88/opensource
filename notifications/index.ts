/**
 * index.ts
 * Main export file for the notification system
 * Provides centralized exports for all notification modules
 */

// Import enums for use in convenience exports
import { NotificationPriority, NotificationCategory, RepeatInterval } from './types';
import { NotificationManager } from './core/NotificationManager';
import { NotificationScheduler } from './core/NotificationScheduler';
import { NotificationPermissions } from './core/NotificationPermissions';
import { NotificationChannels } from './core/NotificationChannels';
import { NotificationStorage } from './core/NotificationStorage';
import { NotificationAnalytics } from './core/NotificationAnalytics';
import { QuickNotifications, TemplateFactory } from './templates/NotificationTemplates';
import {
  PlatformSupport,
  generateNotificationId,
  formatNotificationTime,
  formatRelativeTime,
  sanitizeNotificationContent,
  truncateText,
} from './utils/helpers';
import {
  validateNotificationContent,
  validateNotificationTrigger,
  validatePermissions,
  checkNotificationLimits,
  validateNotificationChannel,
  validateNotificationRequest,
} from './utils/validators';

// ═══════════════════════════════════════════════════════════════════════════════
// TYPE EXPORTS
// ═══════════════════════════════════════════════════════════════════════════════

export * from './types';

// ═══════════════════════════════════════════════════════════════════════════════
// CORE SERVICE EXPORTS
// ═══════════════════════════════════════════════════════════════════════════════

export { NotificationManager } from './core/NotificationManager';
export { NotificationScheduler } from './core/NotificationScheduler';
export { NotificationPermissions } from './core/NotificationPermissions';
export { NotificationChannels } from './core/NotificationChannels';
export { NotificationStorage } from './core/NotificationStorage';
export { NotificationAnalytics } from './core/NotificationAnalytics';

// ═══════════════════════════════════════════════════════════════════════════════
// REACT HOOK EXPORTS
// ═══════════════════════════════════════════════════════════════════════════════

export { useNotifications, type UseNotificationsReturn } from './hooks/useNotifications';

export {
  useNotificationScheduler,
  type UseNotificationSchedulerReturn,
  type ScheduleOptions,
} from './hooks/useNotificationScheduler';

export {
  useNotificationPermissions,
  NotificationPermissionGuard,
  type UseNotificationPermissionsReturn,
  type UseNotificationPermissionsConfig,
  type NotificationPermissionGuardProps,
} from './hooks/useNotificationPermissions';

// ═══════════════════════════════════════════════════════════════════════════════
// CONTEXT EXPORTS
// ═══════════════════════════════════════════════════════════════════════════════

export {
  NotificationProvider,
  NotificationContext,
  useNotificationContext,
  withNotificationContext,
  type NotificationContextValue,
  type NotificationProviderProps,
  type NotificationProviderConfig,
} from './context/NotificationContext';

// ═══════════════════════════════════════════════════════════════════════════════
// TEMPLATE EXPORTS
// ═══════════════════════════════════════════════════════════════════════════════

export {
  NOTIFICATION_TEMPLATES,
  TemplateFactory,
  QuickNotifications,
  addCustomTemplates,
  type NotificationTemplate,
  type TemplateVariables,
} from './templates/NotificationTemplates';
export {
  SnoozeService,
  type SnoozeDuration,
  type SnoozeOptions,
  type SnoozeRecord,
  type SnoozeStats,
} from './services/SnoozeService';

export {
  NotificationActionsService,
  NOTIFICATION_ACTIONS,
  ACTION_CATEGORIES,
  type NotificationAction as ActionButton,
  type NotificationActionCategory as ActionCategory,
} from './services/NotificationActionsService';

export {
  SmartSchedulingService,
  type DeliveryRecommendation,
} from './services/SmartSchedulingService';

// ═══════════════════════════════════════════════════════════════════════════════
// ADVANCED SERVICE EXPORTS (v4.0 enhancements)
// ═══════════════════════════════════════════════════════════════════════════════

export {
  DeepLinkService,
  type DeepLinkRoute,
  type DeepLinkResult,
} from './services/DeepLinkService';

export {
  RateLimitService,
  type RateLimitConfig,
  type CategoryLimit,
  type RateLimitResult,
} from './services/RateLimitService';

export {
  GroupingService,
  type NotificationGroup,
  type GroupedNotification,
  type GroupSummary,
  type GroupingRule,
} from './services/GroupingService';

export {
  DigestService,
  type DigestFrequency,
  type DigestConfig,
  type DigestItem,
  type DigestNotification,
} from './services/DigestService';

export {
  ABTestingService,
  type TestVariant,
  type ABTest,
  type TestMetrics,
} from './services/ABTestingService';

export {
  SoundManager,
  type SoundConfig,
  type CategorySoundMapping,
  type PlaybackOptions,
} from './services/SoundManager';

export {
  GeofenceService,
  type GeofenceRegion,
  type GeofenceEvent,
  type GeofenceTriggerCallback,
} from './services/GeofenceService';

export {
  SyncService,
  type NotificationSyncData,
  type NotificationPreferences,
  type CategoryPreference,
  type QuietHoursConfig,
  type SyncStatus,
} from './services/SyncService';

export {
  AccessibilityService,
  type AccessibilitySettings,
  type HapticType,
  type SpeechOptions,
  type AccessibilityLabel,
} from './services/AccessibilityService';

// ═══════════════════════════════════════════════════════════════════════════════
// PUSH NOTIFICATION EXPORTS
// ═══════════════════════════════════════════════════════════════════════════════

export { PushTokenManager, type TokenRegistrationResult } from './push/PushTokenManager';

export {
  PushNotificationService,
  type ExpoPushMessage,
  type SendPushResult,
  type BatchSendResult,
} from './push/PushNotificationService';

export { PushNotificationHandler, type PushHandlerConfig } from './push/PushNotificationHandler';

// ═══════════════════════════════════════════════════════════════════════════════
// NOTIFICATION CENTER EXPORTS
// ═══════════════════════════════════════════════════════════════════════════════

export {
  useNotificationCenter,
  NotificationCenterManager,
  type InAppNotification,
  type NotificationFilter as CenterFilter,
} from './hooks/useNotificationCenter';

// IMPORTANT: Component exports are intentionally commented out due to Hermes
// "property is not configurable" barrel export issue in React Native.
// Import directly from individual component files:
//   import { NotificationCenter } from './components/NotificationCenter';

// ═══════════════════════════════════════════════════════════════════════════════
// QUEUE & BATCHING SERVICE EXPORTS
// ═══════════════════════════════════════════════════════════════════════════════

export {
  NotificationQueueService,
  type QueueNotificationInput,
  type QueueResult,
  type BatchQueueInput,
} from './services/NotificationQueueService';

export { SmartBatchingService, type GroupingConfig } from './services/SmartBatchingService';

// ═══════════════════════════════════════════════════════════════════════════════
// UTILITY EXPORTS
// ═══════════════════════════════════════════════════════════════════════════════

// Helper utilities
export {
  generateNotificationId,
  generateNotificationIds,
  formatNotificationTime,
  formatRelativeTime,
  calculateNextTriggerDate,
  formatDuration,
  sanitizeNotificationContent,
  sanitizeText,
  sanitizeObject,
  getNextOccurrenceOfTime,
  getNextOccurrenceOfWeekday,
  getTriggerDate,
  isDateInPast,
  getCategoryDisplayName,
  getPriorityDisplayName,
  getPriorityColor,
  truncateText,
  delay,
  withRetry,
  debounceAsync,
  createNotificationHash,
  PlatformSupport,
} from './utils/helpers';

// Validation utilities
export {
  validateNotificationContent,
  validateNotificationTrigger,
  validatePermissions,
  checkNotificationLimits,
  validateNotificationChannel,
  validateNotificationRequest,
  getValidationMessage,
  NOTIFICATION_LIMITS,
  type ValidationResult,
} from './utils/validators';

// ═══════════════════════════════════════════════════════════════════════════════
// COMPONENT EXPORTS (v4.0 enhancements)
// ═══════════════════════════════════════════════════════════════════════════════

// IMPORTANT: Component exports are intentionally commented out due to Hermes
// "property is not configurable" barrel export issue. Import directly:
//   import { Toast } from './components/Toast';
//   import { ToastProvider } from './components/ToastProvider';
//   import { NotificationCard } from './components/NotificationCard';
//   import { NotificationBadge } from './components/NotificationBadge';
//   import { NotificationPreferenceRow } from './components/NotificationPreferenceRow';

// export {
//   Toast,
//   type ToastType,
//   type ToastPosition,
//   type ToastProps,
// } from './components/Toast';

// export {
//   ToastProvider,
//   useToastContext,
//   type ToastConfig,
// } from './components/ToastProvider';

// export {
//   NotificationCard,
//   type NotificationCardPriority,
//   type NotificationCardProps,
// } from './components/NotificationCard';

// export {
//   NotificationBadge,
//   type BadgeSize,
//   type BadgeVariant,
//   type NotificationBadgeProps,
// } from './components/NotificationBadge';

// export {
//   NotificationPreferenceRow,
//   PreferenceSectionHeader,
//   PreferenceGroup,
//   type PreferenceRowVariant,
//   type NotificationPreferenceRowProps,
// } from './components/NotificationPreferenceRow';

// ═══════════════════════════════════════════════════════════════════════════════
// HOOK EXPORTS (v4.0 enhancements)
// ═══════════════════════════════════════════════════════════════════════════════

export { useToast, type ToastConfig as UseToastConfig, type ToastState } from './hooks/useToast';

// ═══════════════════════════════════════════════════════════════════════════════
// SCREEN EXPORTS
// ═══════════════════════════════════════════════════════════════════════════════

// IMPORTANT: Screen exports are intentionally commented out due to Hermes
// "property is not configurable" barrel export issue. Import directly:
//   import { NotificationTestScreen } from './screens/NotificationTestScreen';
//   import { NotificationSettingsScreen } from './screens/NotificationSettingsScreen';
//   import { NotificationHistoryScreen } from './screens/NotificationHistoryScreen';
//   import { NotificationCenterScreen } from './screens/NotificationCenterScreen';

// export { NotificationTestScreen } from './screens/NotificationTestScreen';
// export { NotificationSettingsScreen } from './screens/NotificationSettingsScreen';
// export { NotificationHistoryScreen } from './screens/NotificationHistoryScreen';
// export { NotificationCenterScreen } from './screens/NotificationCenterScreen';

// ═══════════════════════════════════════════════════════════════════════════════
// NAVIGATION EXPORTS
// ═══════════════════════════════════════════════════════════════════════════════

// IMPORTANT: Navigation exports are intentionally commented out due to Hermes
// barrel export issue. Import directly:
//   import { NotificationNavigator } from './navigation/NotificationNavigator';

// export {
//   NotificationNavigator,
//   type NotificationStackParamList,
// } from './navigation/NotificationNavigator';

// ═══════════════════════════════════════════════════════════════════════════════
// DEFAULT EXPORTS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Default notification system instance
 * Provides singleton access to the notification manager
 */
const notificationSystem = {
  /**
   * Get the singleton NotificationManager instance
   */
  getManager: () => NotificationManager.getInstance(),

  /**
   * Get the singleton NotificationScheduler instance
   */
  getScheduler: () => NotificationScheduler.getInstance(),

  /**
   * Get the singleton NotificationPermissions instance
   */
  getPermissions: () => NotificationPermissions.getInstance(),

  /**
   * Get the singleton NotificationChannels instance
   */
  getChannels: () => NotificationChannels.getInstance(),

  /**
   * Get the singleton NotificationStorage instance
   */
  getStorage: () => NotificationStorage.getInstance(),

  /**
   * Get the singleton NotificationAnalytics instance
   */
  getAnalytics: () => NotificationAnalytics.getInstance(),

  /**
   * Quick access to common operations
   */
  get quick() {
    return QuickNotifications;
  },

  /**
   * Template factory for creating notifications from templates
   */
  get templates() {
    return TemplateFactory;
  },

  /**
   * Platform support utilities
   */
  get platform() {
    return PlatformSupport;
  },

  /**
   * Validation utilities
   */
  get validators() {
    return {
      validateContent: validateNotificationContent,
      validateTrigger: validateNotificationTrigger,
      validatePermissions,
      checkLimits: checkNotificationLimits,
      validateChannel: validateNotificationChannel,
      validateRequest: validateNotificationRequest,
    };
  },

  /**
   * Helper utilities
   */
  get helpers() {
    return {
      generateId: generateNotificationId,
      formatTime: formatNotificationTime,
      formatRelative: formatRelativeTime,
      sanitize: sanitizeNotificationContent,
      truncate: truncateText,
    };
  },
};

export default notificationSystem;

// ═══════════════════════════════════════════════════════════════════════════════
// CONVENIENCE EXPORTS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Pre-configured notification priorities
 */
export const Priorities = {
  MIN: NotificationPriority.MIN,
  LOW: NotificationPriority.LOW,
  DEFAULT: NotificationPriority.DEFAULT,
  HIGH: NotificationPriority.HIGH,
  MAX: NotificationPriority.MAX,
};

/**
 * Pre-configured notification categories
 */
export const Categories = {
  ALERT: NotificationCategory.ALERT,
  REMINDER: NotificationCategory.REMINDER,
  MESSAGE: NotificationCategory.MESSAGE,
  TASK: NotificationCategory.TASK,
  EVENT: NotificationCategory.EVENT,
  APPOINTMENT: NotificationCategory.APPOINTMENT,
  HABIT: NotificationCategory.HABIT,
  GOAL: NotificationCategory.GOAL,
  HEALTH: NotificationCategory.HEALTH,
  PRODUCTIVITY: NotificationCategory.PRODUCTIVITY,
  SYSTEM: NotificationCategory.SYSTEM,
};

/**
 * Pre-configured repeat intervals
 */
export const Intervals = {
  NONE: RepeatInterval.NONE,
  MINUTE: RepeatInterval.MINUTE,
  HOUR: RepeatInterval.HOUR,
  DAY: RepeatInterval.DAY,
  WEEK: RepeatInterval.WEEK,
  MONTH: RepeatInterval.MONTH,
  YEAR: RepeatInterval.YEAR,
};

// ═══════════════════════════════════════════════════════════════════════════════
// VERSION AND METADATA
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Notification system version and metadata
 */
export const NOTIFICATION_SYSTEM_INFO = {
  version: '4.0.0',
  name: 'React Native Notification System',
  description:
    'Enterprise-grade notification system for React Native with Expo - includes Push Notifications, Deep Linking, A/B Testing, Geofencing, and 100+ templates',
  features: [
    // Core Features
    'Local & Scheduled Notifications',
    'Template System (100+ templates)',
    'Permission Management',
    'Badge Management',
    'Analytics Tracking',

    // v3.0 Features
    'Snooze Service (5 durations)',
    'Action Buttons (7 categories)',
    'Smart Scheduling (AI-powered)',
    'In-App Notification Center',
    'Quiet Hours Support',

    // v4.0 Features
    'Push Notifications (Expo Push)',
    'Deep Linking Service',
    'Rate Limiting & Throttling',
    'Notification Grouping/Stacking',
    'Digest Service (Daily/Weekly)',
    'A/B Testing Service',
    'Custom Sound Manager',
    'Geofence Notifications',
    'Cross-Device Sync',
    'Accessibility Enhancements',
    'Toast Notifications',
    'Full Settings UI',
    'Notification History',
  ],
  author: 'Expo Local-First Starter Kit Contributors',
  license: 'MIT',
  repository: 'https://github.com/srnhll88/opensource',
  documentation: 'https://github.com/srnhll88/opensource/tree/main/notifications',
};
