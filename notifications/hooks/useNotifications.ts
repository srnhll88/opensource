/**
 * useNotifications.ts
 * Main React hook for comprehensive notification management
 * Provides all notification operations with proper TypeScript typing
 */

import { logger } from '../../shared/logger';

const log = logger.child('useNotifications');

import { useState, useEffect, useCallback, useRef } from 'react';
import * as Notifications from 'expo-notifications';
import { NotificationManager } from '../core/NotificationManager';
import { NotificationScheduler } from '../core/NotificationScheduler';
import { NotificationPermissions } from '../core/NotificationPermissions';
import { NotificationStorage } from '../core/NotificationStorage';
import {
  NotificationContent,
  NotificationTrigger,
  NotificationRequest,
  NotificationHistoryEntry,
  NotificationListener,
  NotificationHandler,
  NotificationPermissionStatus,
  NotificationError,
} from '../types';

function createFallbackPermissionStatus(): NotificationPermissionStatus {
  return {
    granted: false,
    canAskAgain: true,
    expires: 'never',
    status: 'undetermined',
    ios: {},
    android: {},
  };
}

/**
 * Hook return type for useNotifications
 */
export interface UseNotificationsReturn {
  // Operations
  sendNotification: (content: NotificationContent) => Promise<string>;
  scheduleNotification: (
    content: NotificationContent,
    trigger: NotificationTrigger
  ) => Promise<string>;
  cancelNotification: (identifier: string) => Promise<void>;
  cancelAllNotifications: () => Promise<void>;
  dismissNotification: (identifier: string) => Promise<void>;
  dismissAllNotifications: () => Promise<void>;

  // Badge Management
  getBadgeCount: () => Promise<number>;
  setBadgeCount: (count: number) => Promise<void>;
  clearBadge: () => Promise<void>;

  // Permission Management
  permissionStatus: NotificationPermissionStatus | null;
  requestPermissions: () => Promise<NotificationPermissionStatus>;
  checkPermissions: () => Promise<NotificationPermissionStatus>;

  // History & Scheduled
  getNotificationHistory: (limit?: number) => Promise<NotificationHistoryEntry[]>;
  getScheduledNotifications: () => Promise<NotificationRequest[]>;
  clearNotificationHistory: () => Promise<void>;

  // State
  isLoading: boolean;
  error: NotificationError | null;
  lastNotification: Notifications.Notification | null;
  badgeCount: number;

  // Event Listeners
  addNotificationReceivedListener: (listener: NotificationListener) => () => void;
  addNotificationResponseListener: (handler: NotificationHandler) => () => void;

  // Toast (Simple fallback using console)
  showToast: (options: { type: 'success' | 'error' | 'warning' | 'info'; message: string }) => void;

  // Alias for requestPermissions (without 's')
  requestPermission: () => Promise<NotificationPermissionStatus>;
}

/**
 * Main notification hook providing comprehensive notification management
 * @param autoRequestPermissions - Automatically request permissions on mount
 * @returns {UseNotificationsReturn} Notification operations and state
 */
export function useNotifications(autoRequestPermissions: boolean = true): UseNotificationsReturn {
  // State management
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<NotificationError | null>(null);
  const [permissionStatus, setPermissionStatus] = useState<NotificationPermissionStatus | null>(
    null
  );
  const [lastNotification, setLastNotification] = useState<Notifications.Notification | null>(null);
  const [badgeCount, setBadgeCountState] = useState<number>(0);

  // Refs for manager instances
  const notificationManagerRef = useRef<NotificationManager | null>(null);
  const schedulerRef = useRef<NotificationScheduler | null>(null);
  const permissionsRef = useRef<NotificationPermissions | null>(null);

  // Subscriptions
  const receivedListenerIdRef = useRef<string | null>(null);
  const responseListenerIdRef = useRef<string | null>(null);

  /**
   * Initialize notification services
   */
  useEffect(() => {
    const initializeServices = async () => {
      try {
        setIsLoading(true);

        // Initialize managers
        notificationManagerRef.current = NotificationManager.getInstance();
        schedulerRef.current = NotificationScheduler.getInstance();
        permissionsRef.current = NotificationPermissions.getInstance();

        // Check initial permissions
        const status = await permissionsRef.current.getPermissionStatus();
        setPermissionStatus(status);

        // Request permissions if needed
        if (autoRequestPermissions && !status.granted) {
          const newStatus = await permissionsRef.current.requestPermissions();
          setPermissionStatus(newStatus);
        }

        // Get initial badge count
        const count = await Notifications.getBadgeCountAsync();
        setBadgeCountState(count);

        // Setup global listeners through the shared manager to avoid duplicate Expo subscriptions.
        receivedListenerIdRef.current = `use_notifications_received_${Math.random().toString(36).slice(2)}`;
        responseListenerIdRef.current = `use_notifications_response_${Math.random().toString(36).slice(2)}`;

        notificationManagerRef.current.registerNotificationListener(
          receivedListenerIdRef.current,
          (notification) => {
            setLastNotification(notification);
            log.info('[useNotifications] Notification received:', notification.request.identifier);
          }
        );

        notificationManagerRef.current.registerResponseHandler(
          responseListenerIdRef.current,
          (response) => {
            log.info(
              '[useNotifications] Notification response:',
              response.notification.request.identifier
            );
          }
        );
      } catch (err) {
        log.error('[useNotifications] Initialization error:', err);
        setError({
          code: 'INIT_ERROR',
          message: 'Failed to initialize notification services',
          originalError: err,
        } as NotificationError);
      } finally {
        setIsLoading(false);
      }
    };

    initializeServices();

    // Cleanup
    return () => {
      if (notificationManagerRef.current && receivedListenerIdRef.current) {
        notificationManagerRef.current.unregisterNotificationListener(
          receivedListenerIdRef.current
        );
      }
      if (notificationManagerRef.current && responseListenerIdRef.current) {
        notificationManagerRef.current.unregisterResponseHandler(responseListenerIdRef.current);
      }
    };
  }, [autoRequestPermissions]);

  /**
   * Send an immediate notification
   */
  const sendNotification = useCallback(async (content: NotificationContent): Promise<string> => {
    try {
      setError(null);
      setIsLoading(true);

      if (!notificationManagerRef.current) {
        throw new Error('Notification manager not initialized');
      }

      const identifier = await notificationManagerRef.current.sendNotification(content);
      return identifier;
    } catch (err) {
      const notificationError: NotificationError = {
        code: 'SEND_ERROR',
        message: 'Failed to send notification',
        originalError: err,
      };
      setError(notificationError);
      throw notificationError;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Schedule a notification with trigger
   */
  const scheduleNotification = useCallback(
    async (content: NotificationContent, trigger: NotificationTrigger): Promise<string> => {
      try {
        setError(null);
        setIsLoading(true);

        if (!notificationManagerRef.current) {
          throw new Error('Notification manager not initialized');
        }

        const identifier = await notificationManagerRef.current.scheduleNotification(
          content,
          trigger
        );
        return identifier;
      } catch (err) {
        const notificationError: NotificationError = {
          code: 'SCHEDULE_ERROR',
          message: 'Failed to schedule notification',
          originalError: err,
        };
        setError(notificationError);
        throw notificationError;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  /**
   * Cancel a scheduled notification
   */
  const cancelNotification = useCallback(async (identifier: string): Promise<void> => {
    try {
      setError(null);
      await Notifications.cancelScheduledNotificationAsync(identifier);
      log.info(`[useNotifications] Cancelled notification: ${identifier}`);
    } catch (err) {
      const notificationError: NotificationError = {
        code: 'CANCEL_ERROR',
        message: 'Failed to cancel notification',
        originalError: err,
      };
      setError(notificationError);
      throw notificationError;
    }
  }, []);

  /**
   * Cancel all scheduled notifications
   */
  const cancelAllNotifications = useCallback(async (): Promise<void> => {
    try {
      setError(null);
      await Notifications.cancelAllScheduledNotificationsAsync();
      log.info('[useNotifications] Cancelled all scheduled notifications');
    } catch (err) {
      const notificationError: NotificationError = {
        code: 'CANCEL_ALL_ERROR',
        message: 'Failed to cancel all notifications',
        originalError: err,
      };
      setError(notificationError);
      throw notificationError;
    }
  }, []);

  /**
   * Dismiss a delivered notification
   */
  const dismissNotification = useCallback(async (identifier: string): Promise<void> => {
    try {
      setError(null);
      await Notifications.dismissNotificationAsync(identifier);
      log.info(`[useNotifications] Dismissed notification: ${identifier}`);
    } catch (err) {
      const notificationError: NotificationError = {
        code: 'DISMISS_ERROR',
        message: 'Failed to dismiss notification',
        originalError: err,
      };
      setError(notificationError);
      throw notificationError;
    }
  }, []);

  /**
   * Dismiss all delivered notifications
   */
  const dismissAllNotifications = useCallback(async (): Promise<void> => {
    try {
      setError(null);
      await Notifications.dismissAllNotificationsAsync();
      log.info('[useNotifications] Dismissed all notifications');
    } catch (err) {
      const notificationError: NotificationError = {
        code: 'DISMISS_ALL_ERROR',
        message: 'Failed to dismiss all notifications',
        originalError: err,
      };
      setError(notificationError);
      throw notificationError;
    }
  }, []);

  /**
   * Get badge count
   */
  const getBadgeCount = useCallback(async (): Promise<number> => {
    try {
      const count = await Notifications.getBadgeCountAsync();
      setBadgeCountState(count);
      return count;
    } catch (err) {
      log.error('[useNotifications] Failed to get badge count:', err);
      return 0;
    }
  }, []);

  /**
   * Set badge count
   */
  const setBadgeCount = useCallback(async (count: number): Promise<void> => {
    try {
      setError(null);
      await Notifications.setBadgeCountAsync(count);
      setBadgeCountState(count);
      log.info(`[useNotifications] Badge count set to: ${count}`);
    } catch (err) {
      const notificationError: NotificationError = {
        code: 'BADGE_ERROR',
        message: 'Failed to set badge count',
        originalError: err,
      };
      setError(notificationError);
      throw notificationError;
    }
  }, []);

  /**
   * Clear badge
   */
  const clearBadge = useCallback(async (): Promise<void> => {
    try {
      await setBadgeCount(0);
    } catch (err) {
      log.error('[useNotifications] Failed to clear badge:', err);
    }
  }, [setBadgeCount]);

  /**
   * Request notification permissions
   */
  const requestPermissions = useCallback(async (): Promise<NotificationPermissionStatus> => {
    try {
      setError(null);
      setIsLoading(true);

      if (!permissionsRef.current) {
        throw new Error('Permissions manager not initialized');
      }

      const status = await permissionsRef.current.requestPermissions();
      setPermissionStatus(status);
      return status;
    } catch (err) {
      const notificationError: NotificationError = {
        code: 'PERMISSION_ERROR',
        message: 'Failed to request permissions',
        originalError: err,
      };
      setError(notificationError);
      throw notificationError;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Check notification permissions
   */
  const checkPermissions = useCallback(async (): Promise<NotificationPermissionStatus> => {
    try {
      if (!permissionsRef.current) {
        throw new Error('Permissions manager not initialized');
      }

      const status = await permissionsRef.current.getPermissionStatus();
      setPermissionStatus(status);
      return status;
    } catch (err) {
      log.error('[useNotifications] Failed to check permissions:', err);
      return createFallbackPermissionStatus();
    }
  }, []);

  /**
   * Get notification history
   */
  const getNotificationHistory = useCallback(
    async (limit?: number): Promise<NotificationHistoryEntry[]> => {
      try {
        const storage = NotificationStorage.getInstance();
        const history = await storage.getNotificationHistory(limit);
        return history;
      } catch (err) {
        log.error('[useNotifications] Failed to get history:', err);
        return [];
      }
    },
    []
  );

  /**
   * Get scheduled notifications
   */
  const getScheduledNotifications = useCallback(async (): Promise<NotificationRequest[]> => {
    try {
      const scheduled = await Notifications.getAllScheduledNotificationsAsync();
      return scheduled;
    } catch (err) {
      log.error('[useNotifications] Failed to get scheduled notifications:', err);
      return [];
    }
  }, []);

  /**
   * Clear notification history
   */
  const clearNotificationHistory = useCallback(async (): Promise<void> => {
    try {
      const storage = NotificationStorage.getInstance();
      await storage.clearNotificationHistory();
      log.info('[useNotifications] Notification history cleared');
    } catch (err) {
      log.error('[useNotifications] Failed to clear history:', err);
    }
  }, []);

  /**
   * Add notification received listener
   */
  const addNotificationReceivedListener = useCallback(
    (listener: NotificationListener): (() => void) => {
      if (!notificationManagerRef.current) {
        const subscription = Notifications.addNotificationReceivedListener(listener);
        return () => subscription.remove();
      }

      const listenerId = `use_notifications_listener_${Math.random().toString(36).slice(2)}`;
      notificationManagerRef.current.registerNotificationListener(listenerId, listener);
      return () => notificationManagerRef.current?.unregisterNotificationListener(listenerId);
    },
    []
  );

  /**
   * Add notification response listener
   */
  const addNotificationResponseListener = useCallback(
    (handler: NotificationHandler): (() => void) => {
      if (!notificationManagerRef.current) {
        const subscription = Notifications.addNotificationResponseReceivedListener(handler);
        return () => subscription.remove();
      }

      const handlerId = `use_notifications_handler_${Math.random().toString(36).slice(2)}`;
      notificationManagerRef.current.registerResponseHandler(handlerId, handler);
      return () => notificationManagerRef.current?.unregisterResponseHandler(handlerId);
    },
    []
  );

  /**
   * Show toast message (simple console fallback)
   */
  const showToast = useCallback(
    (options: { type: 'success' | 'error' | 'warning' | 'info'; message: string }): void => {
      const emoji = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' }[options.type];
      log.info(`${emoji} [Toast] ${options.message}`);
      // TODO: Integrate with a proper toast library like react-native-toast-message
    },
    []
  );

  /**
   * Request permission (alias for requestPermissions)
   */
  const requestPermission = useCallback(async (): Promise<NotificationPermissionStatus> => {
    return requestPermissions();
  }, [requestPermissions]);

  return {
    // Operations
    sendNotification,
    scheduleNotification,
    cancelNotification,
    cancelAllNotifications,
    dismissNotification,
    dismissAllNotifications,

    // Badge Management
    getBadgeCount,
    setBadgeCount,
    clearBadge,

    // Permission Management
    permissionStatus,
    requestPermissions,
    checkPermissions,

    // History & Scheduled
    getNotificationHistory,
    getScheduledNotifications,
    clearNotificationHistory,

    // State
    isLoading,
    error,
    lastNotification,
    badgeCount,

    // Event Listeners
    addNotificationReceivedListener,
    addNotificationResponseListener,

    // Toast & Aliases
    showToast,
    requestPermission,
  };
}

export default useNotifications;
