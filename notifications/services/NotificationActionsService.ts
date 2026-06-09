// audit-ignore PERF-ASYNC-001: async IO is ordered or bounded by transaction/service semantics.
/**
 * NotificationActionsService.ts
 * Service for managing interactive notification action buttons
 * Supports "Mark Complete", "Snooze", "View", "Dismiss" and custom actions
 */

import { logger } from '../../shared/logger';

const log = logger.child('NotificationActionsService');

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { NotificationManager } from '../core/NotificationManager';
import { NotificationCategory as AppNotificationCategory } from '../types';

// ═══════════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════════

export interface NotificationAction {
  id: string;
  title: string;
  options?: {
    opensAppToForeground?: boolean;
    isDestructive?: boolean;
    isAuthenticationRequired?: boolean;
  };
  // iOS specific
  textInput?: {
    submitButtonTitle: string;
    placeholder: string;
  };
}

export interface NotificationActionCategory {
  id: string;
  actions: NotificationAction[];
  options?: {
    intentIdentifiers?: string[];
    previewPlaceholder?: string;
    // iOS specific
    allowInCarPlay?: boolean;
    showTitle?: boolean;
    showSubtitle?: boolean;
    allowAnnouncement?: boolean;
  };
}

export interface ActionHandlerContext {
  notificationId: string;
  actionId: string;
  categoryId: string;
  userText?: string; // For text input actions
  data?: Record<string, any>;
}

export type ActionHandler = (context: ActionHandlerContext) => void | Promise<void>;

// ═══════════════════════════════════════════════════════════════════════════════
// PREDEFINED ACTIONS
// ═══════════════════════════════════════════════════════════════════════════════

export const NOTIFICATION_ACTIONS = {
  // Task Actions
  MARK_COMPLETE: {
    id: 'mark_complete',
    title: 'Mark Complete',
    options: { opensAppToForeground: false },
  } as NotificationAction,

  MARK_DONE: {
    id: 'mark_done',
    title: 'Done',
    options: { opensAppToForeground: false },
  } as NotificationAction,

  // Snooze Actions
  SNOOZE_5: {
    id: 'snooze_5',
    title: 'Snooze 5m',
    options: { opensAppToForeground: false },
  } as NotificationAction,

  SNOOZE_15: {
    id: 'snooze_15',
    title: 'Snooze 15m',
    options: { opensAppToForeground: false },
  } as NotificationAction,

  SNOOZE_30: {
    id: 'snooze_30',
    title: 'Snooze 30m',
    options: { opensAppToForeground: false },
  } as NotificationAction,

  SNOOZE_1H: {
    id: 'snooze_60',
    title: 'Snooze 1h',
    options: { opensAppToForeground: false },
  } as NotificationAction,

  SNOOZE_TOMORROW: {
    id: 'snooze_1440',
    title: 'Tomorrow',
    options: { opensAppToForeground: false },
  } as NotificationAction,

  // Navigation Actions
  VIEW: {
    id: 'view',
    title: 'View',
    options: { opensAppToForeground: true },
  } as NotificationAction,

  OPEN: {
    id: 'open',
    title: 'Open',
    options: { opensAppToForeground: true },
  } as NotificationAction,

  VIEW_DETAILS: {
    id: 'view_details',
    title: 'View Details',
    options: { opensAppToForeground: true },
  } as NotificationAction,

  // Dismissive Actions
  DISMISS: {
    id: 'dismiss',
    title: 'Dismiss',
    options: { opensAppToForeground: false, isDestructive: true },
  } as NotificationAction,

  SKIP: {
    id: 'skip',
    title: 'Skip',
    options: { opensAppToForeground: false },
  } as NotificationAction,

  IGNORE: {
    id: 'ignore',
    title: 'Ignore',
    options: { opensAppToForeground: false },
  } as NotificationAction,

  // Quick Reply (iOS)
  QUICK_REPLY: {
    id: 'quick_reply',
    title: 'Reply',
    options: { opensAppToForeground: false },
    textInput: {
      submitButtonTitle: 'Send',
      placeholder: 'Type your reply...',
    },
  } as NotificationAction,

  // Quick Note
  ADD_NOTE: {
    id: 'add_note',
    title: 'Add Note',
    options: { opensAppToForeground: false },
    textInput: {
      submitButtonTitle: 'Save',
      placeholder: 'Type a note...',
    },
  } as NotificationAction,
};

// ═══════════════════════════════════════════════════════════════════════════════
// PREDEFINED CATEGORIES
// ═══════════════════════════════════════════════════════════════════════════════

export const ACTION_CATEGORIES: Record<string, NotificationActionCategory> = {
  // Task Category - Mark Complete, Snooze, View
  TASK: {
    id: 'task',
    actions: [
      NOTIFICATION_ACTIONS.MARK_COMPLETE,
      NOTIFICATION_ACTIONS.SNOOZE_15,
      NOTIFICATION_ACTIONS.VIEW,
    ],
  },

  // Task Due - More urgent actions
  TASK_DUE: {
    id: 'task_due',
    actions: [
      NOTIFICATION_ACTIONS.MARK_COMPLETE,
      NOTIFICATION_ACTIONS.SNOOZE_5,
      NOTIFICATION_ACTIONS.VIEW_DETAILS,
    ],
  },

  // Reminder Category - Snooze options
  REMINDER: {
    id: 'reminder',
    actions: [
      NOTIFICATION_ACTIONS.SNOOZE_15,
      NOTIFICATION_ACTIONS.SNOOZE_1H,
      NOTIFICATION_ACTIONS.DISMISS,
    ],
  },

  // Event Category - View, Snooze
  EVENT: {
    id: 'event',
    actions: [
      NOTIFICATION_ACTIONS.VIEW_DETAILS,
      NOTIFICATION_ACTIONS.SNOOZE_15,
      NOTIFICATION_ACTIONS.DISMISS,
    ],
  },

  // General Snooze Category
  SNOOZEABLE: {
    id: 'snoozeable',
    actions: [
      NOTIFICATION_ACTIONS.SNOOZE_5,
      NOTIFICATION_ACTIONS.SNOOZE_15,
      NOTIFICATION_ACTIONS.SNOOZE_1H,
    ],
  },

  // Simple Category - View, Dismiss
  SIMPLE: {
    id: 'simple',
    actions: [NOTIFICATION_ACTIONS.VIEW, NOTIFICATION_ACTIONS.DISMISS],
  },

  // With Notes
  WITH_NOTE: {
    id: 'with_note',
    actions: [
      NOTIFICATION_ACTIONS.ADD_NOTE,
      NOTIFICATION_ACTIONS.VIEW,
      NOTIFICATION_ACTIONS.DISMISS,
    ],
  },
};

// ═══════════════════════════════════════════════════════════════════════════════
// SERVICE CLASS
// ═══════════════════════════════════════════════════════════════════════════════

export class NotificationActionsService {
  private static instance: NotificationActionsService | null = null;
  private actionHandlers: Map<string, ActionHandler> = new Map();
  private registeredCategories: Set<string> = new Set();
  private isInitialized: boolean = false;
  private readonly responseListenerId = 'notification_actions_service_response';

  private constructor() {
    this.initialize();
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): NotificationActionsService {
    if (!NotificationActionsService.instance) {
      NotificationActionsService.instance = new NotificationActionsService();
    }
    return NotificationActionsService.instance;
  }

  /**
   * Initialize the service
   */
  public async initialize(): Promise<void> {
    try {
      // Register all predefined categories
      await this.registerAllCategories();

      // Setup response listener
      this.setupResponseListener();

      this.isInitialized = true;
      log.info('[NotificationActionsService] Initialized successfully');
    } catch (error) {
      log.error('[NotificationActionsService] Initialization error:', error);
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════════
  // PUBLIC API
  // ═══════════════════════════════════════════════════════════════════════════════

  /**
   * Register an action handler
   */
  public registerActionHandler(actionId: string, handler: ActionHandler): void {
    this.actionHandlers.set(actionId, handler);
    log.info(`[NotificationActionsService] Handler registered for action: ${actionId}`);
  }

  /**
   * Unregister an action handler
   */
  public unregisterActionHandler(actionId: string): void {
    this.actionHandlers.delete(actionId);
    log.info(`[NotificationActionsService] Handler unregistered for action: ${actionId}`);
  }

  /**
   * Register all predefined action handlers
   */
  public registerDefaultHandlers(handlers: {
    onMarkComplete?: (context: ActionHandlerContext) => void;
    onSnooze?: (context: ActionHandlerContext) => void;
    onView?: (context: ActionHandlerContext) => void;
    onDismiss?: (context: ActionHandlerContext) => void;
    onAddNote?: (context: ActionHandlerContext) => void;
  }): void {
    if (handlers.onMarkComplete) {
      this.registerActionHandler('mark_complete', handlers.onMarkComplete);
      this.registerActionHandler('mark_done', handlers.onMarkComplete);
    }

    if (handlers.onSnooze) {
      ['snooze_5', 'snooze_15', 'snooze_30', 'snooze_60', 'snooze_1440'].forEach((id) => {
        this.registerActionHandler(id, handlers.onSnooze!);
      });
    }

    if (handlers.onView) {
      this.registerActionHandler('view', handlers.onView);
      this.registerActionHandler('view_details', handlers.onView);
      this.registerActionHandler('open', handlers.onView);
    }

    if (handlers.onDismiss) {
      this.registerActionHandler('dismiss', handlers.onDismiss);
      this.registerActionHandler('ignore', handlers.onDismiss);
    }

    if (handlers.onAddNote) {
      this.registerActionHandler('add_note', handlers.onAddNote);
      this.registerActionHandler('quick_reply', handlers.onAddNote);
    }
  }

  /**
   * Get category for app notification category
   */
  public getCategoryForType(type: AppNotificationCategory): string {
    const categoryMap: Partial<Record<AppNotificationCategory, string>> = {
      [AppNotificationCategory.TASK]: 'task',
      [AppNotificationCategory.REMINDER]: 'reminder',
      [AppNotificationCategory.EVENT]: 'event',
      [AppNotificationCategory.APPOINTMENT]: 'event',
    };

    return categoryMap[type] || 'simple';
  }

  /**
   * Get all available action categories
   */
  public getAvailableCategories(): NotificationActionCategory[] {
    return Object.values(ACTION_CATEGORIES);
  }

  /**
   * Get category by ID
   */
  public getCategory(categoryId: string): NotificationActionCategory | undefined {
    return (
      ACTION_CATEGORIES[categoryId.toUpperCase()] ||
      Object.values(ACTION_CATEGORIES).find((c) => c.id === categoryId)
    );
  }

  /**
   * Check if category is registered
   */
  public isCategoryRegistered(categoryId: string): boolean {
    return this.registeredCategories.has(categoryId);
  }

  /**
   * Create custom category
   */
  public async createCustomCategory(category: NotificationActionCategory): Promise<void> {
    try {
      await this.registerCategory(category);
      ACTION_CATEGORIES[category.id.toUpperCase()] = category;
      log.info(`[NotificationActionsService] Custom category created: ${category.id}`);
    } catch (error) {
      log.error('[NotificationActionsService] Create custom category error:', error);
      throw error;
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════════
  // PRIVATE METHODS
  // ═══════════════════════════════════════════════════════════════════════════════

  public async registerAllCategories(): Promise<void> {
    const categories = Object.values(ACTION_CATEGORIES);

    for (const category of categories) {
      await this.registerCategory(category);
    }

    log.info(`[NotificationActionsService] Registered ${categories.length} action categories`);
  }

  private async registerCategory(category: NotificationActionCategory): Promise<void> {
    try {
      // Convert to Expo format
      const expoCategory: Notifications.NotificationCategory = {
        identifier: category.id,
        actions: category.actions.map((action) => ({
          identifier: action.id,
          buttonTitle: action.title,
          options: {
            opensAppToForeground: action.options?.opensAppToForeground ?? true,
            isDestructive: action.options?.isDestructive ?? false,
            isAuthenticationRequired: action.options?.isAuthenticationRequired ?? false,
          },
          textInput: action.textInput
            ? {
                submitButtonTitle: action.textInput.submitButtonTitle,
                placeholder: action.textInput.placeholder,
              }
            : undefined,
        })),
        options: category.options,
      };

      await Notifications.setNotificationCategoryAsync(
        expoCategory.identifier,
        expoCategory.actions,
        expoCategory.options
      );

      this.registeredCategories.add(category.id);
    } catch (error) {
      log.error(`[NotificationActionsService] Register category error for ${category.id}:`, error);
    }
  }

  private setupResponseListener(): void {
    NotificationManager.getInstance().registerResponseHandler(
      this.responseListenerId,
      async (response) => {
        try {
          const actionId = response.actionIdentifier;
          const notification = response.notification;
          const data = notification.request.content.data || {};

          // Skip if it's just opening the notification (default action)
          if (actionId === Notifications.DEFAULT_ACTION_IDENTIFIER) {
            return;
          }

          const handler = this.actionHandlers.get(actionId);
          if (handler) {
            const context: ActionHandlerContext = {
              notificationId: notification.request.identifier,
              actionId,
              categoryId: (notification.request.content as any).categoryIdentifier || '',
              userText: (response as any).userText,
              data,
            };

            await handler(context);
            log.info(`[NotificationActionsService] Action handled: ${actionId}`);
          } else {
            log.info(`[NotificationActionsService] No handler for action: ${actionId}`);
          }
        } catch (error) {
          log.error('[NotificationActionsService] Response handler error:', error);
        }
      }
    );
  }
}

// Export singleton
export const notificationActionsService = NotificationActionsService.getInstance();
export default NotificationActionsService;
