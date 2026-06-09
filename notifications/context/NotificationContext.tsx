/**
 * NotificationContext.tsx
 * React Context Provider for global notification state management
 * Provides centralized notification system initialization and state
 */

import { logger } from '../../shared/logger';

const log = logger.child('NotificationContext');

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  type ComponentType,
  type ReactElement,
  type ReactNode,
} from 'react';
import * as Notifications from 'expo-notifications';
import { NotificationManager } from '../core/NotificationManager';
import { NotificationScheduler } from '../core/NotificationScheduler';
import { NotificationPermissions } from '../core/NotificationPermissions';
import { NotificationChannels } from '../core/NotificationChannels';
import { NotificationStorage } from '../core/NotificationStorage';
import { NotificationAnalytics } from '../core/NotificationAnalytics';
import {
  NotificationContent,
  NotificationTrigger,
  NotificationResponse,
  NotificationListener,
  NotificationHandler,
  NotificationPermissionStatus,
  NotificationError,
  NotificationStatus,
} from '../types';

/**
 * Notification context value type
 */
export interface NotificationContextValue {
  // Manager instances
  notificationManager: NotificationManager | null;
  scheduler: NotificationScheduler | null;
  permissions: NotificationPermissions | null;
  channels: NotificationChannels | null;
  storage: NotificationStorage | null;
  analytics: NotificationAnalytics | null;

  // Global state
  isInitialized: boolean;
  permissionStatus: NotificationPermissionStatus | null;
  badgeCount: number;
  lastNotification: Notifications.Notification | null;
  lastResponse: NotificationResponse | null;

  // Global operations
  sendNotification: (content: NotificationContent) => Promise<string>;
  scheduleNotification: (
    content: NotificationContent,
    trigger: NotificationTrigger
  ) => Promise<string>;
  setBadgeCount: (count: number) => Promise<void>;
  clearBadge: () => Promise<void>;
  requestPermissions: () => Promise<NotificationPermissionStatus>;

  // Event handlers
  onNotificationReceived: (listener: NotificationListener) => () => void;
  onNotificationResponse: (handler: NotificationHandler) => () => void;

  // Error state
  error: NotificationError | null;
  clearError: () => void;
}

/**
 * Notification provider props
 */
export interface NotificationProviderProps {
  children: ReactNode;
  config?: NotificationProviderConfig;
}

/**
 * Provider configuration
 */
export interface NotificationProviderConfig {
  autoInitialize?: boolean;
  autoRequestPermissions?: boolean;
  defaultBehavior?: Notifications.NotificationBehavior;
  enableAnalytics?: boolean;
  enableStorage?: boolean;
  storageLimit?: number;
  debugMode?: boolean;
}

/**
 * Create the NotificationContext
 */
const NotificationContext = createContext<NotificationContextValue | undefined>(undefined);

/**
 * NotificationProvider component
 * Initializes and provides global notification system access
 */
export function NotificationProvider({
  children,
  config = {},
}: NotificationProviderProps): ReactElement {
  const {
    autoInitialize = true,
    autoRequestPermissions = false,
    defaultBehavior,
    enableAnalytics = true,
    enableStorage = true,
    storageLimit = 100,
    debugMode = false,
  } = config;

  // State
  const [isInitialized, setIsInitialized] = useState<boolean>(false);
  const [permissionStatus, setPermissionStatus] = useState<NotificationPermissionStatus | null>(
    null
  );
  const [badgeCount, setBadgeCountState] = useState<number>(0);
  const [lastNotification, setLastNotification] = useState<Notifications.Notification | null>(null);
  const [lastResponse, setLastResponse] = useState<NotificationResponse | null>(null);
  const [error, setError] = useState<NotificationError | null>(null);

  // Manager refs
  const notificationManagerRef = useRef<NotificationManager | null>(null);
  const schedulerRef = useRef<NotificationScheduler | null>(null);
  const permissionsRef = useRef<NotificationPermissions | null>(null);
  const channelsRef = useRef<NotificationChannels | null>(null);
  const storageRef = useRef<NotificationStorage | null>(null);
  const analyticsRef = useRef<NotificationAnalytics | null>(null);

  // Subscription refs
  const receivedListenerIdRef = useRef<string | null>(null);
  const responseListenerIdRef = useRef<string | null>(null);
  const listenersRef = useRef<Map<string, NotificationListener>>(new Map());
  const handlersRef = useRef<Map<string, NotificationHandler>>(new Map());

  /**
   * Initialize notification system
   */
  useEffect(() => {
    if (!autoInitialize) return;

    const initialize = async () => {
      try {
        if (debugMode) {
          log.info('[NotificationContext] Initializing notification system...');
        }

        // Set default notification handler
        if (defaultBehavior) {
          Notifications.setNotificationHandler({
            handleNotification: async () => defaultBehavior,
          });
        } else {
          Notifications.setNotificationHandler({
            handleNotification: async () => ({
              shouldShowAlert: true,
              shouldShowBanner: true,
              shouldShowList: true,
              shouldPlaySound: true,
              shouldSetBadge: true,
            }),
          });
        }

        // Initialize managers
        notificationManagerRef.current = NotificationManager.getInstance();
        schedulerRef.current = NotificationScheduler.getInstance();
        permissionsRef.current = NotificationPermissions.getInstance();
        channelsRef.current = NotificationChannels.getInstance();

        if (enableStorage) {
          storageRef.current = NotificationStorage.getInstance();
          // Note: initialization is handled internally by getInstance()
        }

        if (enableAnalytics) {
          analyticsRef.current = NotificationAnalytics.getInstance();
        }

        // Check initial permissions
        const status = await permissionsRef.current.getPermissionStatus();
        setPermissionStatus(status);

        // Request permissions if configured
        if (autoRequestPermissions && !status.granted) {
          const newStatus = await permissionsRef.current.requestPermissions();
          setPermissionStatus(newStatus);
        }

        // Get initial badge count
        const count = await Notifications.getBadgeCountAsync();
        setBadgeCountState(count);

        // Subscribe through the shared manager to avoid stacking duplicate Expo listeners.
        receivedListenerIdRef.current = `notification_context_received_${Math.random().toString(36).slice(2)}`;
        responseListenerIdRef.current = `notification_context_response_${Math.random().toString(36).slice(2)}`;
        notificationManagerRef.current.registerNotificationListener(
          receivedListenerIdRef.current,
          handleNotificationReceived
        );
        notificationManagerRef.current.registerResponseHandler(
          responseListenerIdRef.current,
          handleNotificationResponse
        );

        setIsInitialized(true);

        if (debugMode) {
          log.info('[NotificationContext] Initialization complete', {
            permissionGranted: status.granted,
            badgeCount: count,
            storage: enableStorage,
            analytics: enableAnalytics,
          });
        }
      } catch (err) {
        log.error('[NotificationContext] Initialization error:', err);
        setError({
          code: 'CONTEXT_INIT_ERROR',
          message: 'Failed to initialize notification context',
          originalError: err,
        } as NotificationError);
      }
    };

    initialize();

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
  }, [
    autoInitialize,
    autoRequestPermissions,
    defaultBehavior,
    enableAnalytics,
    enableStorage,
    debugMode,
  ]);

  /**
   * Handle notification received
   */
  const handleNotificationReceived = useCallback(
    (notification: Notifications.Notification) => {
      setLastNotification(notification);

      // Update badge count
      Notifications.getBadgeCountAsync().then((count) => {
        setBadgeCountState(count);
      });

      // Store notification if storage is enabled
      if (storageRef.current) {
        void storageRef.current
          .saveNotificationHistory({
            id: notification.request.identifier,
            title: notification.request.content.title || '',
            subtitle: notification.request.content.subtitle || '',
            body: notification.request.content.body || '',
            category: (notification.request.content.data?.category as string) || 'system',
            timestamp: new Date().getTime(),
            deliveredAt: new Date().toISOString(),
            status: NotificationStatus.DELIVERED,
            isRead: false,
            data: notification.request.content.data as Record<string, any>,
            content: {
              title: notification.request.content.title || undefined,
              subtitle: notification.request.content.subtitle || undefined,
              body: notification.request.content.body || undefined,
              data: notification.request.content.data as Record<string, any>,
              badge: notification.request.content.badge ?? undefined,
              sound: notification.request.content.sound ?? undefined,
              categoryIdentifier:
                (notification.request.content as any).categoryIdentifier || undefined,
            },
          })
          .catch((storageError) => {
            log.error('[NotificationContext] Failed to store notification history:', storageError);
          });
      }

      // Track analytics if enabled
      if (analyticsRef.current) {
        void analyticsRef.current.trackNotificationDelivered(notification.request.identifier);
      }

      // Call registered listeners
      listenersRef.current.forEach((listener) => {
        try {
          listener(notification);
        } catch (err) {
          log.error('[NotificationContext] Listener error:', err);
        }
      });

      if (debugMode) {
        log.info('[NotificationContext] Notification received:', notification.request.identifier);
      }
    },
    [debugMode]
  );

  /**
   * Handle notification response
   */
  const handleNotificationResponse = useCallback(
    (response: NotificationResponse) => {
      setLastResponse(response);

      // Track analytics if enabled
      if (analyticsRef.current) {
        void analyticsRef.current.trackNotificationInteracted(
          response.notification.request.identifier,
          response.actionIdentifier || 'default'
        );
      }

      if (storageRef.current) {
        void storageRef.current
          .markNotificationHistoryRead(response.notification.request.identifier)
          .catch((storageError) => {
            log.error('[NotificationContext] Failed to mark history entry as read:', storageError);
          });
      }

      // Call registered handlers
      handlersRef.current.forEach((handler) => {
        try {
          handler(response);
        } catch (err) {
          log.error('[NotificationContext] Handler error:', err);
        }
      });

      if (debugMode) {
        log.info('[NotificationContext] Notification response:', {
          id: response.notification.request.identifier,
          action: response.actionIdentifier,
        });
      }
    },
    [debugMode]
  );

  /**
   * Send notification through context
   */
  const sendNotification = useCallback(async (content: NotificationContent): Promise<string> => {
    if (!notificationManagerRef.current) {
      throw new Error('Notification manager not initialized');
    }

    try {
      const identifier = await notificationManagerRef.current.sendNotification(content);

      // Track analytics
      if (analyticsRef.current) {
        const category = (content as any).data?.category || 'system';
        const priority = (content as any).priority || 'default';
        analyticsRef.current.trackNotificationSent(identifier, category, priority);
      }

      return identifier;
    } catch (err) {
      setError({
        code: 'SEND_ERROR',
        message: 'Failed to send notification',
        originalError: err,
      } as NotificationError);
      throw err;
    }
  }, []);

  /**
   * Schedule notification through context
   */
  const scheduleNotification = useCallback(
    async (content: NotificationContent, trigger: NotificationTrigger): Promise<string> => {
      if (!schedulerRef.current) {
        throw new Error('Notification scheduler not initialized');
      }

      try {
        const identifier = await schedulerRef.current.scheduleWithTrigger(content, trigger);

        // Track analytics
        if (analyticsRef.current) {
          const category = (content as any).data?.category || 'system';
          const priority = (content as any).priority || 'default';
          analyticsRef.current.trackNotificationSent(identifier, category, priority);
        }

        return identifier;
      } catch (err) {
        setError({
          code: 'SCHEDULE_ERROR',
          message: 'Failed to schedule notification',
          originalError: err,
        } as NotificationError);
        throw err;
      }
    },
    []
  );

  /**
   * Set badge count
   */
  const setBadgeCount = useCallback(async (count: number): Promise<void> => {
    try {
      await Notifications.setBadgeCountAsync(count);
      setBadgeCountState(count);
    } catch (err) {
      log.error('[NotificationContext] Failed to set badge count:', err);
      throw err;
    }
  }, []);

  /**
   * Clear badge
   */
  const clearBadge = useCallback(async (): Promise<void> => {
    await setBadgeCount(0);
  }, [setBadgeCount]);

  /**
   * Request permissions through context
   */
  const requestPermissions = useCallback(async (): Promise<NotificationPermissionStatus> => {
    if (!permissionsRef.current) {
      throw new Error('Permissions manager not initialized');
    }

    try {
      const status = await permissionsRef.current.requestPermissions();
      setPermissionStatus(status);
      return status;
    } catch (err) {
      setError({
        code: 'PERMISSION_ERROR',
        message: 'Failed to request permissions',
        originalError: err,
      } as NotificationError);
      throw err;
    }
  }, []);

  /**
   * Register notification received listener
   */
  const onNotificationReceived = useCallback((listener: NotificationListener): (() => void) => {
    const id = Math.random().toString(36);
    listenersRef.current.set(id, listener);

    return () => {
      listenersRef.current.delete(id);
    };
  }, []);

  /**
   * Register notification response handler
   */
  const onNotificationResponse = useCallback((handler: NotificationHandler): (() => void) => {
    const id = Math.random().toString(36);
    handlersRef.current.set(id, handler);

    return () => {
      handlersRef.current.delete(id);
    };
  }, []);

  /**
   * Clear error state
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Context value
  const contextValue: NotificationContextValue = {
    // Manager instances
    notificationManager: notificationManagerRef.current,
    scheduler: schedulerRef.current,
    permissions: permissionsRef.current,
    channels: channelsRef.current,
    storage: storageRef.current,
    analytics: analyticsRef.current,

    // Global state
    isInitialized,
    permissionStatus,
    badgeCount,
    lastNotification,
    lastResponse,

    // Global operations
    sendNotification,
    scheduleNotification,
    setBadgeCount,
    clearBadge,
    requestPermissions,

    // Event handlers
    onNotificationReceived,
    onNotificationResponse,

    // Error state
    error,
    clearError,
  };

  return (
    <NotificationContext.Provider value={contextValue}>{children}</NotificationContext.Provider>
  );
}

/**
 * Hook to use notification context
 * @throws {Error} If used outside of NotificationProvider
 */
export function useNotificationContext(): NotificationContextValue {
  const context = useContext(NotificationContext);

  if (!context) {
    throw new Error('useNotificationContext must be used within NotificationProvider');
  }

  return context;
}

/**
 * HOC to inject notification context props
 * @param Component - Component to wrap
 * @returns Wrapped component with notification props
 */
export function withNotificationContext<P extends object>(
  Component: ComponentType<P & NotificationContextValue>
): ComponentType<P> {
  return (props: P) => {
    const notificationProps = useNotificationContext();
    return <Component {...props} {...notificationProps} />;
  };
}

export { NotificationContext };
export default NotificationProvider;
