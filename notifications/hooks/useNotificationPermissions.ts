/**
 * useNotificationPermissions.ts
 * React hook for managing notification permissions
 * Provides permission status, request, and monitoring capabilities
 */

import { logger } from '../../shared/logger';

const log = logger.child('useNotificationPermissions');

import { useState, useEffect, useCallback, useRef, type ReactElement, type ReactNode } from 'react';
import { Platform, Linking, AppState, AppStateStatus } from 'react-native';
import { NotificationPermissions } from '../core/NotificationPermissions';
import { NotificationPermissionStatus, NotificationError } from '../types';

/**
 * Permission hook configuration
 */
export interface UseNotificationPermissionsConfig {
  autoCheck?: boolean;
  monitorChanges?: boolean;
  checkInterval?: number;
}

/**
 * Hook return type for useNotificationPermissions
 */
export interface UseNotificationPermissionsReturn {
  // Permission Status
  permissionStatus: NotificationPermissionStatus | null;
  isGranted: boolean;
  isDenied: boolean;
  isUndetermined: boolean;
  canAskAgain: boolean;

  // Permission Actions
  requestPermissions: () => Promise<NotificationPermissionStatus>;
  checkPermissions: () => Promise<NotificationPermissionStatus>;
  openSettings: () => Promise<void>;

  // iOS Specific
  iosPermissions: {
    alert?: boolean;
    badge?: boolean;
    sound?: boolean;
    carPlay?: boolean;
    criticalAlert?: boolean;
    provisional?: boolean;
    announcement?: boolean;
  } | null;

  // Android Specific
  androidPermissions: {
    importance?: number;
    interruptionFilter?: number;
  } | null;

  // State
  isLoading: boolean;
  error: NotificationError | null;
  lastChecked: Date | null;
}

/**
 * Hook for managing notification permissions
 * @param config - Hook configuration options
 * @returns {UseNotificationPermissionsReturn} Permission operations and state
 */
export function useNotificationPermissions(
  config: UseNotificationPermissionsConfig = {}
): UseNotificationPermissionsReturn {
  const {
    autoCheck = true,
    monitorChanges = true,
    checkInterval = 30000, // 30 seconds
  } = config;

  // State management
  const [permissionStatus, setPermissionStatus] = useState<NotificationPermissionStatus | null>(
    null
  );
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<NotificationError | null>(null);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);
  const [appState, setAppState] = useState<AppStateStatus>(AppState.currentState);

  // Refs
  const permissionsRef = useRef<NotificationPermissions | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  /**
   * Initialize permissions manager
   */
  useEffect(() => {
    permissionsRef.current = NotificationPermissions.getInstance();

    if (autoCheck) {
      checkPermissions();
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  /**
   * Monitor app state changes to recheck permissions
   */
  useEffect(() => {
    if (!monitorChanges) return;

    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      // Check permissions when app comes to foreground
      if (appState.match(/inactive|background/) && nextAppState === 'active') {
        checkPermissions();
      }
      setAppState(nextAppState);
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      subscription.remove();
    };
  }, [appState, monitorChanges]);

  /**
   * Set up periodic permission checking
   */
  useEffect(() => {
    if (!monitorChanges || checkInterval <= 0) return;

    intervalRef.current = setInterval(() => {
      checkPermissions();
    }, checkInterval);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [monitorChanges, checkInterval]);

  /**
   * Check notification permissions
   */
  const checkPermissions = useCallback(async (): Promise<NotificationPermissionStatus> => {
    try {
      setError(null);

      if (!permissionsRef.current) {
        throw new Error('Permissions manager not initialized');
      }

      const status = await permissionsRef.current.getPermissionStatus();
      setPermissionStatus(status);
      setLastChecked(new Date());

      log.info('[useNotificationPermissions] Permission status:', {
        granted: status.granted,
        ios: status.ios,
        android: status.android,
      });

      return status;
    } catch (err) {
      const notificationError: NotificationError = {
        code: 'PERMISSION_CHECK_ERROR',
        message: 'Failed to check permissions',
        originalError: err,
      };
      setError(notificationError);
      throw notificationError;
    }
  }, []);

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
      setLastChecked(new Date());

      log.info('[useNotificationPermissions] Permission request result:', {
        granted: status.granted,
        ios: status.ios,
        android: status.android,
      });

      return status;
    } catch (err) {
      const notificationError: NotificationError = {
        code: 'PERMISSION_REQUEST_ERROR',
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
   * Open system settings for notification permissions
   */
  const openSettings = useCallback(async (): Promise<void> => {
    try {
      setError(null);

      if (Platform.OS === 'ios') {
        // Open iOS Settings -> App -> Notifications
        await Linking.openURL('app-settings:');
      } else if (Platform.OS === 'android') {
        // Open Android App Info settings
        await Linking.openSettings();
      } else {
        throw new Error('Platform not supported');
      }

      log.info('[useNotificationPermissions] Opened system settings');
    } catch (err) {
      const notificationError: NotificationError = {
        code: 'SETTINGS_ERROR',
        message: 'Failed to open settings',
        originalError: err,
      };
      setError(notificationError);
      throw notificationError;
    }
  }, []);

  /**
   * Computed permission states
   */
  const isGranted = permissionStatus?.granted === true;
  const isDenied = permissionStatus?.status === 'denied';
  const isUndetermined = permissionStatus === null || permissionStatus.status === 'undetermined';

  /**
   * Check if we can ask for permissions again
   */
  const canAskAgain = permissionStatus?.canAskAgain ?? true;

  /**
   * iOS specific permissions
   */
  const iosPermissions =
    Platform.OS === 'ios' && permissionStatus?.ios
      ? {
          alert: permissionStatus.ios.alert,
          badge: permissionStatus.ios.badge,
          sound: permissionStatus.ios.sound,
          carPlay: permissionStatus.ios.carPlay,
          criticalAlert: permissionStatus.ios.criticalAlert,
          provisional: permissionStatus.ios.provisional,
          announcement: permissionStatus.ios.announcement,
        }
      : null;

  /**
   * Android specific permissions
   */
  const androidPermissions =
    Platform.OS === 'android' && permissionStatus?.android
      ? {
          importance: permissionStatus.android.importance,
          interruptionFilter: permissionStatus.android.interruptionFilter,
        }
      : null;

  return {
    // Permission Status
    permissionStatus,
    isGranted,
    isDenied,
    isUndetermined,
    canAskAgain,

    // Permission Actions
    requestPermissions,
    checkPermissions,
    openSettings,

    // Platform Specific
    iosPermissions,
    androidPermissions,

    // State
    isLoading,
    error,
    lastChecked,
  };
}

/**
 * Permission guard component props
 */
export interface NotificationPermissionGuardProps {
  children: ReactNode;
  fallback?: ReactNode;
  onPermissionDenied?: () => void;
  autoRequest?: boolean;
}

/**
 * Component to guard notification features behind permission check
 * Usage: Wrap components that require notification permissions
 *
 * @example
 * ```tsx
 * import { NotificationPermissionGuard } from './hooks/useNotificationPermissions';
 *
 * function MyComponent() {
 *   return (
 *     <NotificationPermissionGuard
 *       fallback={<PermissionRequest />}
 *       autoRequest={true}
 *     >
 *       <NotificationFeatures />
 *     </NotificationPermissionGuard>
 *   );
 * }
 * ```
 */
export function NotificationPermissionGuard({
  children,
  fallback = null,
  onPermissionDenied,
  autoRequest = false,
}: NotificationPermissionGuardProps): ReactElement | null {
  const { isGranted, isDenied, isLoading, requestPermissions } = useNotificationPermissions({
    autoCheck: true,
    monitorChanges: true,
  });

  useEffect(() => {
    if (autoRequest && !isGranted && !isDenied && !isLoading) {
      requestPermissions();
    }
  }, [autoRequest, isGranted, isDenied, isLoading, requestPermissions]);

  useEffect(() => {
    if (isDenied && onPermissionDenied) {
      onPermissionDenied();
    }
  }, [isDenied, onPermissionDenied]);

  if (isLoading) {
    return null; // Or a loading spinner
  }

  if (!isGranted) {
    return fallback as ReactElement | null;
  }

  return children as ReactElement;
}

export default useNotificationPermissions;
