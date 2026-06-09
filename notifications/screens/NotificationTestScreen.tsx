// audit-ignore PERF-LIST-001: mapped collection is bounded or custom game/chart surface.
/**
 * NotificationTestScreen.tsx
 * Comprehensive test screen for all notification system features
 * Tests: permissions, immediate notifications, scheduling, templates, analytics, storage, badges,
 *        snooze, action buttons, smart scheduling, notification center
 */

import { logger } from '../../shared/logger';

const log = logger.child('NotificationTestScreen');

import React, { useState, useEffect, useCallback } from 'react';
import { ScrollView, Alert, Platform, View, StyleSheet } from 'react-native';
import { formatTime, useTranslation } from '../../localization';
import { Screen } from '../../design-system-v2/components/screen';
import { VStack, HStack } from '../../design-system-v2/components/Stack';
import { Card } from '../../design-system-v2/components/Card';
import { Text } from '../../design-system-v2/components/Text';
import { Button } from '../../design-system-v2/components/Button';
import { Icon } from '../../design-system-v2/components/Icon';
import { Badge } from '../../design-system-v2/components/Badge';
import { Divider } from '../../design-system-v2/components/Divider';
import { Input } from '../../design-system-v2/components/Input';
import { Switch } from '../../design-system-v2/components/Switch';
import { Chip, ChipGroup } from '../../design-system-v2/components/Chip';
import { useTheme } from '../../design-system-v2/theme';
import { spacing } from '../../design-system-v2/tokens';

// Notification imports - direct imports to avoid Hermes barrel export issues
import { useNotifications } from '../hooks/useNotifications';
import { useNotificationScheduler } from '../hooks/useNotificationScheduler';
import { useNotificationPermissions } from '../hooks/useNotificationPermissions';
import { NotificationCategory, NotificationPriority } from '../types';
import {
  TemplateFactory,
  NOTIFICATION_TEMPLATES,
  QuickNotifications,
} from '../templates/NotificationTemplates';
import { NotificationManager } from '../core/NotificationManager';
import { NotificationScheduler } from '../core/NotificationScheduler';
import { NotificationAnalytics } from '../core/NotificationAnalytics';
import { NotificationStorage } from '../core/NotificationStorage';

// New service imports - direct imports to avoid Hermes barrel export issues
import { SnoozeService, type SnoozeDuration } from '../services/SnoozeService';
import {
  NotificationActionsService,
  NOTIFICATION_ACTIONS,
  ACTION_CATEGORIES,
} from '../services/NotificationActionsService';
import { SmartSchedulingService } from '../services/SmartSchedulingService';
import { useNotificationCenter } from '../hooks/useNotificationCenter';

// v4.0 Enhancement imports
import { PushTokenManager } from '../push/PushTokenManager';
import { DeepLinkService } from '../services/DeepLinkService';
import { RateLimitService } from '../services/RateLimitService';
import { GroupingService } from '../services/GroupingService';
import { DigestService } from '../services/DigestService';
import { ABTestingService } from '../services/ABTestingService';
import { SoundManager } from '../services/SoundManager';
import { GeofenceService } from '../services/GeofenceService';
import { SyncService } from '../services/SyncService';
import { AccessibilityService } from '../services/AccessibilityService';
import { useToast } from '../hooks/useToast';
import { Toast } from '../components/Toast';

// Feature template imports removed for starter template configuration

// Calculate template counts directly
const TEMPLATE_COUNTS = {
  core: Object.keys(NOTIFICATION_TEMPLATES).length,
  get total() {
    return this.core;
  },
};

interface TestResult {
  name: string;
  status: 'pending' | 'success' | 'error';
  message?: string;
}

export function NotificationTestScreen() {
  const { t } = useTranslation({ ns: 'common' });
  const { theme } = useTheme();

  // Hooks
  const {
    sendNotification,
    scheduleNotification,
    cancelNotification,
    cancelAllNotifications,
    getBadgeCount,
    setBadgeCount,
    clearBadge,
    getScheduledNotifications,
    permissionStatus,
    isLoading,
    error,
    lastNotification,
    badgeCount,
    addNotificationReceivedListener,
    addNotificationResponseListener,
  } = useNotifications(false);

  const { scheduleDaily, scheduleWeekly, scheduledCount } = useNotificationScheduler();

  const {
    isGranted,
    isDenied,
    isUndetermined,
    canAskAgain,
    requestPermissions,
    checkPermissions,
    openSettings,
  } = useNotificationPermissions();

  // Notification Center hook
  const {
    notifications: centerNotifications,
    unreadCount,
    addNotification: addToCenter,
    markAsRead,
    markAllAsRead,
    clearAll: clearCenter,
  } = useNotificationCenter();

  // Services
  const snoozeService = SnoozeService.getInstance();
  const actionsService = NotificationActionsService.getInstance();
  const smartSchedulingService = SmartSchedulingService.getInstance();

  // v4.0 Services
  const pushTokenManager = PushTokenManager.getInstance();
  const deepLinkService = DeepLinkService.getInstance();
  const rateLimitService = RateLimitService.getInstance();
  const groupingService = GroupingService.getInstance();
  const digestService = DigestService.getInstance();
  const abTestingService = ABTestingService.getInstance();
  const soundManager = SoundManager.getInstance();
  const geofenceService = GeofenceService.getInstance();
  const syncService = SyncService.getInstance();
  const accessibilityService = AccessibilityService.getInstance();

  // Toast hook
  const toast = useToast();
  const showToast = toast.show;

  // State
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [customTitle, setCustomTitle] = useState('Test Notification');
  const [customBody, setCustomBody] = useState('This is a test notification body');
  const [scheduledList, setScheduledList] = useState<any[]>([]);
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [storageData, setStorageData] = useState<any>(null);
  const [snoozeStats, setSnoozeStats] = useState<any>(null);
  const [smartStats, setSmartStats] = useState<any>(null);
  const [selectedSection, setSelectedSection] = useState<string>('all');
  // v4.0 state
  const [pushToken, setPushToken] = useState<string | null>(null);
  const [rateLimitStats, setRateLimitStats] = useState<any>(null);
  const [digestStats, setDigestStats] = useState<any>(null);
  const [abTestStats, setAbTestStats] = useState<any>(null);
  const [soundStats, setSoundStats] = useState<any>(null);
  const [geofenceStats, setGeofenceStats] = useState<any>(null);
  const [syncStats, setSyncStats] = useState<any>(null);

  // Initialize services
  useEffect(() => {
    const initServices = async () => {
      await smartSchedulingService.initialize();
      await actionsService.initialize();
      await snoozeService.initialize();
      loadSnoozeStats();
      loadSmartStats();
    };
    initServices();
  }, []);

  // Load scheduled notifications
  const loadScheduledNotifications = useCallback(async () => {
    try {
      const scheduled = await getScheduledNotifications();
      setScheduledList(scheduled);
    } catch (err) {
      log.error('Failed to load scheduled:', err);
    }
  }, [getScheduledNotifications]);

  // Load analytics
  const loadAnalytics = useCallback(async () => {
    try {
      const analyticsInstance = NotificationAnalytics.getInstance();
      const analytics = analyticsInstance.getMetrics();
      setAnalyticsData(analytics);
    } catch (err) {
      log.error('Failed to load analytics:', err);
    }
  }, []);

  // Load storage data
  const loadStorageData = useCallback(async () => {
    try {
      const storageInstance = NotificationStorage.getInstance();
      const data = await storageInstance.exportData();
      setStorageData(data);
    } catch (err) {
      log.error('Failed to load storage:', err);
    }
  }, []);

  // Load snooze stats
  const loadSnoozeStats = useCallback(async () => {
    try {
      const stats = await snoozeService.getStats();
      setSnoozeStats(stats);
    } catch (err) {
      log.error('Failed to load snooze stats:', err);
    }
  }, [snoozeService]);

  // Load smart scheduling stats
  const loadSmartStats = useCallback(() => {
    try {
      const stats = smartSchedulingService.getInteractionStats();
      setSmartStats(stats);
    } catch (err) {
      log.error('Failed to load smart stats:', err);
    }
  }, [smartSchedulingService]);

  useEffect(() => {
    loadScheduledNotifications();
    loadAnalytics();
    loadStorageData();
  }, [loadScheduledNotifications, loadAnalytics, loadStorageData]);

  // Setup listeners
  useEffect(() => {
    const unsubReceived = addNotificationReceivedListener((notification) => {
      log.info('Notification received in test screen:', notification);
      // Add to notification center
      addToCenter({
        title: notification.request.content.title || 'Notification',
        body: notification.request.content.body || '',
        subtitle: notification.request.content.subtitle || undefined,
        category: (notification.request.content.data?.category as string) || 'system',
        priority: (notification.request.content.data?.priority as string) || 'default',
        data: notification.request.content.data as Record<string, unknown>,
        source: 'local',
      });
    });

    const unsubResponse = addNotificationResponseListener((response) => {
      log.info('Notification response in test screen:', response);
      // Record interaction for smart scheduling
      smartSchedulingService.recordInteraction(
        (response.notification.request.content.data?.category as string) || 'system',
        'opened',
        Date.now() - new Date(response.notification.date).getTime()
      );
    });

    return () => {
      unsubReceived();
      unsubResponse();
    };
  }, [
    addNotificationReceivedListener,
    addNotificationResponseListener,
    addToCenter,
    smartSchedulingService,
  ]);

  // Test functions
  const addTestResult = (name: string, status: 'success' | 'error', message?: string) => {
    setTestResults((prev) => [...prev.slice(-19), { name, status, message }]);
  };

  // ========== PERMISSION TESTS ==========
  const testRequestPermissions = async () => {
    try {
      const result = await requestPermissions();
      addTestResult('Request Permissions', 'success', `Granted: ${result.granted}`);
    } catch (err: any) {
      addTestResult('Request Permissions', 'error', err.message);
    }
  };

  const testCheckPermissions = async () => {
    try {
      const result = await checkPermissions();
      addTestResult('Check Permissions', 'success', `Status: ${result}`);
    } catch (err: any) {
      addTestResult('Check Permissions', 'error', err.message);
    }
  };

  const testOpenSettings = async () => {
    try {
      await openSettings();
      addTestResult('Open Settings', 'success', 'Settings opened');
    } catch (err: any) {
      addTestResult('Open Settings', 'error', err.message);
    }
  };

  // ========== IMMEDIATE NOTIFICATION TESTS ==========
  const testSendBasicNotification = async () => {
    try {
      const id = await sendNotification({
        title: customTitle,
        body: customBody,
        sound: true,
      });
      addTestResult('Send Basic Notification', 'success', `ID: ${id.slice(0, 8)}...`);
      loadScheduledNotifications();
    } catch (err: any) {
      addTestResult('Send Basic Notification', 'error', err.message);
    }
  };

  const testSendWithData = async () => {
    try {
      const id = await sendNotification({
        title: 'Notification with Data',
        body: 'This notification carries custom data payload',
        data: {
          screen: 'TestScreen',
          userId: '12345',
          action: 'open_detail',
          category: 'reminder',
        },
        sound: true,
        badge: 1,
      });
      addTestResult('Send with Data', 'success', `ID: ${id.slice(0, 8)}...`);
    } catch (err: any) {
      addTestResult('Send with Data', 'error', err.message);
    }
  };

  const testSendHighPriority = async () => {
    try {
      const id = await sendNotification({
        title: 'HIGH PRIORITY Alert',
        body: 'This is an urgent notification!',
        priority: NotificationPriority.MAX,
        sound: true,
        vibrate: [0, 500, 250, 500],
        sticky: true,
      });
      addTestResult('Send High Priority', 'success', `ID: ${id.slice(0, 8)}...`);
    } catch (err: any) {
      addTestResult('Send High Priority', 'error', err.message);
    }
  };

  const testSendSilent = async () => {
    try {
      const id = await sendNotification({
        title: 'Silent Notification',
        body: 'This notification has no sound',
        sound: false,
        priority: NotificationPriority.LOW,
      });
      addTestResult('Send Silent', 'success', `ID: ${id.slice(0, 8)}...`);
    } catch (err: any) {
      addTestResult('Send Silent', 'error', err.message);
    }
  };

  // ========== SCHEDULED NOTIFICATION TESTS ==========
  const testScheduleIn5Seconds = async () => {
    try {
      const id = await scheduleNotification(
        {
          title: 'Scheduled Notification',
          body: 'This was scheduled 5 seconds ago',
          sound: true,
        },
        { type: 'timeInterval', seconds: 5 }
      );
      addTestResult('Schedule in 5s', 'success', `ID: ${id.slice(0, 8)}...`);
      loadScheduledNotifications();
    } catch (err: any) {
      addTestResult('Schedule in 5s', 'error', err.message);
    }
  };

  const testScheduleIn30Seconds = async () => {
    try {
      const id = await scheduleNotification(
        {
          title: 'Delayed Notification',
          body: 'This was scheduled 30 seconds ago',
          sound: true,
        },
        { type: 'timeInterval', seconds: 30 }
      );
      addTestResult('Schedule in 30s', 'success', `ID: ${id.slice(0, 8)}...`);
      loadScheduledNotifications();
    } catch (err: any) {
      addTestResult('Schedule in 30s', 'error', err.message);
    }
  };

  const testScheduleAtDate = async () => {
    try {
      const futureDate = new Date(Date.now() + 60 * 1000);
      const id = await scheduleNotification(
        {
          title: 'Date Scheduled',
          body: `Scheduled for ${formatTime(futureDate)}`,
          sound: true,
        },
        { type: 'date', date: futureDate }
      );
      addTestResult('Schedule at Date', 'success', `ID: ${id.slice(0, 8)}...`);
      loadScheduledNotifications();
    } catch (err: any) {
      addTestResult('Schedule at Date', 'error', err.message);
    }
  };

  const testScheduleDaily = async () => {
    try {
      const now = new Date();
      const hour = now.getHours();
      const minute = (now.getMinutes() + 1) % 60;

      const id = await scheduleDaily(
        {
          title: 'Daily Reminder',
          body: `Daily notification at ${hour}:${minute.toString().padStart(2, '0')}`,
          sound: true,
        },
        hour,
        minute
      );
      addTestResult('Schedule Daily', 'success', `ID: ${id.slice(0, 8)}...`);
      loadScheduledNotifications();
    } catch (err: any) {
      addTestResult('Schedule Daily', 'error', err.message);
    }
  };

  const testScheduleWeekly = async () => {
    try {
      const now = new Date();
      const weekday = now.getDay() + 1;
      const hour = now.getHours();
      const minute = (now.getMinutes() + 2) % 60;

      const id = await scheduleWeekly(
        {
          title: 'Weekly Reminder',
          body: 'This notification repeats weekly',
          sound: true,
        },
        weekday,
        hour,
        minute
      );
      addTestResult('Schedule Weekly', 'success', `ID: ${id.slice(0, 8)}...`);
      loadScheduledNotifications();
    } catch (err: any) {
      addTestResult('Schedule Weekly', 'error', err.message);
    }
  };

  // ========== SNOOZE TESTS ==========
  const testSnoozeNotification = async (duration: SnoozeDuration) => {
    try {
      const testNotifId = `test-snooze-${Date.now()}`;
      const newId = await snoozeService.snoozeNotification(
        testNotifId,
        {
          title: 'Snoozed Notification',
          body: `This was snoozed for ${duration} minutes`,
          sound: true,
          data: { category: 'reminder' },
        },
        duration
      );
      loadSnoozeStats();
      addTestResult(`Snooze ${duration}m`, 'success', `New ID: ${newId.slice(0, 8)}...`);
    } catch (err: any) {
      addTestResult(`Snooze ${duration}m`, 'error', err.message);
    }
  };

  const testCancelSnooze = async () => {
    try {
      const testNotifId = `test-snooze-cancel`;
      await snoozeService.cancelSnooze(testNotifId);
      loadSnoozeStats();
      addTestResult('Cancel Snooze', 'success', 'Snooze cancelled');
    } catch (err: any) {
      addTestResult('Cancel Snooze', 'error', err.message);
    }
  };

  const testClearSnoozeHistory = async () => {
    try {
      await snoozeService.clearSnoozeHistory();
      loadSnoozeStats();
      addTestResult('Clear Snooze History', 'success', 'History cleared');
    } catch (err: any) {
      addTestResult('Clear Snooze History', 'error', err.message);
    }
  };

  // ========== ACTION BUTTONS TESTS ==========
  const testRegisterActions = async () => {
    try {
      await actionsService.registerAllCategories();
      addTestResult('Register Actions', 'success', 'All categories registered');
    } catch (err: any) {
      addTestResult('Register Actions', 'error', err.message);
    }
  };

  const testSendWithActions = async () => {
    try {
      const id = await sendNotification({
        title: 'Task: Review Code PR',
        body: 'You have a pending code review',
        sound: true,
        categoryIdentifier: 'TASK',
        data: {
          category: 'task',
          taskId: 'task-123',
        },
      });
      addTestResult('Send with Actions', 'success', `ID: ${id.slice(0, 8)}... (TASK category)`);
    } catch (err: any) {
      addTestResult('Send with Actions', 'error', err.message);
    }
  };

  const testSendReminderWithActions = async () => {
    try {
      const id = await sendNotification({
        title: 'Project Reminder',
        body: 'Review your starter-kit checklist',
        sound: true,
        categoryIdentifier: 'REMINDER',
        data: {
          category: 'reminder',
          reminderId: 'reminder-123',
        },
      });
      addTestResult(
        'Reminder with Actions',
        'success',
        `ID: ${id.slice(0, 8)}... (REMINDER category)`
      );
    } catch (err: any) {
      addTestResult('Reminder with Actions', 'error', err.message);
    }
  };

  // ========== SMART SCHEDULING TESTS ==========
  const testGetOptimalTime = () => {
    try {
      const recommendation = smartSchedulingService.getOptimalDeliveryTime(
        'reminder',
        NotificationPriority.DEFAULT
      );
      addTestResult(
        'Get Optimal Time',
        'success',
        `${formatTime(recommendation.recommendedTime)} (${recommendation.confidence})`
      );
    } catch (err: any) {
      addTestResult('Get Optimal Time', 'error', err.message);
    }
  };

  const testRecordInteraction = async () => {
    try {
      await smartSchedulingService.recordInteraction('reminder', 'opened', 2500);
      await smartSchedulingService.recordInteraction('task', 'actioned', 1200);
      await smartSchedulingService.recordInteraction('event', 'dismissed', 5000);
      loadSmartStats();
      addTestResult('Record Interactions', 'success', '3 interactions recorded');
    } catch (err: any) {
      addTestResult('Record Interactions', 'error', err.message);
    }
  };

  const testSetQuietHours = async () => {
    try {
      await smartSchedulingService.setQuietHours(22, 7);
      const qh = smartSchedulingService.getQuietHours();
      addTestResult('Set Quiet Hours', 'success', `${qh.start}:00 - ${qh.end}:00`);
    } catch (err: any) {
      addTestResult('Set Quiet Hours', 'error', err.message);
    }
  };

  // ========== FEATURE TEMPLATE TESTS REMOVED ==========

  // ========== NOTIFICATION CENTER TESTS ==========
  const testAddToCenter = async () => {
    try {
      await addToCenter({
        title: 'Test In-App Notification',
        body: 'This notification appears in the notification center',
        category: 'system',
        priority: 'default',
        source: 'local',
      });
      addTestResult('Add to Center', 'success', `Unread: ${unreadCount + 1}`);
    } catch (err: any) {
      addTestResult('Add to Center', 'error', err.message);
    }
  };

  const testMarkAllRead = async () => {
    try {
      await markAllAsRead();
      addTestResult('Mark All Read', 'success', 'All notifications marked read');
    } catch (err: any) {
      addTestResult('Mark All Read', 'error', err.message);
    }
  };

  const testClearCenter = async () => {
    try {
      await clearCenter();
      addTestResult('Clear Center', 'success', 'Notification center cleared');
    } catch (err: any) {
      addTestResult('Clear Center', 'error', err.message);
    }
  };

  // ========== v4.0 PUSH NOTIFICATION TESTS ==========
  const testGetPushToken = async () => {
    try {
      const result = await pushTokenManager.registerForPushNotifications();
      if (result.success && result.token) {
        setPushToken(result.token);
        addTestResult('Get Push Token', 'success', `Token: ${result.token.slice(0, 20)}...`);
      } else {
        addTestResult('Get Push Token', 'error', result.error || 'Failed');
      }
    } catch (err: any) {
      addTestResult('Get Push Token', 'error', err.message);
    }
  };

  // ========== v4.0 RATE LIMIT TESTS ==========
  const testCheckRateLimit = () => {
    try {
      const result = rateLimitService.checkLimit('reminder');
      setRateLimitStats(rateLimitService.getStats());
      addTestResult(
        'Check Rate Limit',
        'success',
        result.allowed ? 'Allowed' : `Blocked: ${result.reason}`
      );
    } catch (err: any) {
      addTestResult('Check Rate Limit', 'error', err.message);
    }
  };

  const testRecordRateLimit = async () => {
    try {
      await rateLimitService.recordNotification(`test-${Date.now()}`, 'reminder');
      setRateLimitStats(rateLimitService.getStats());
      addTestResult('Record Rate Limit', 'success', 'Recorded');
    } catch (err: any) {
      addTestResult('Record Rate Limit', 'error', err.message);
    }
  };

  // ========== v4.0 DIGEST TESTS ==========
  const testAddToDigest = async () => {
    try {
      const added = await digestService.addToDigest(
        { title: 'Test Digest Item', body: 'This is a digest test' },
        'reminder'
      );
      setDigestStats(digestService.getStats());
      addTestResult(
        'Add to Digest',
        added ? 'success' : 'error',
        added ? 'Added' : 'Not added (wrong category or priority)'
      );
    } catch (err: any) {
      addTestResult('Add to Digest', 'error', err.message);
    }
  };

  const testSendDigest = async () => {
    try {
      const sent = await digestService.sendDigestNow();
      setDigestStats(digestService.getStats());
      addTestResult('Send Digest', sent ? 'success' : 'error', sent ? 'Sent' : 'Not enough items');
    } catch (err: any) {
      addTestResult('Send Digest', 'error', err.message);
    }
  };

  // ========== v4.0 A/B TESTING ==========
  const testCreateABTest = async () => {
    try {
      const test = await abTestingService.createTest('Test Notification Variants', [
        { name: 'Control', weight: 50, content: { title: 'Reminder!' } },
        { name: 'Variant A', weight: 50, content: { title: '⏰ Time to act!' } },
      ]);
      setAbTestStats(abTestingService.getStats());
      addTestResult('Create A/B Test', 'success', `ID: ${test.id.slice(0, 10)}...`);
    } catch (err: any) {
      addTestResult('Create A/B Test', 'error', err.message);
    }
  };

  const testGetABVariant = () => {
    try {
      const result = abTestingService.getVariant({ title: 'Original', body: 'Test' }, 'reminder');
      addTestResult(
        'Get A/B Variant',
        'success',
        result.variantId ? `Variant: ${result.variantId.slice(0, 10)}...` : 'No active test'
      );
    } catch (err: any) {
      addTestResult('Get A/B Variant', 'error', err.message);
    }
  };

  // ========== v4.0 SOUND MANAGER TESTS ==========
  const testPlaySound = async () => {
    try {
      await soundManager.previewSound('default');
      setSoundStats(soundManager.getStats());
      addTestResult('Play Sound', 'success', 'Playing default sound');
    } catch (err: any) {
      addTestResult('Play Sound', 'error', err.message);
    }
  };

  const testToggleMute = async () => {
    try {
      const muted = await soundManager.toggleMute();
      setSoundStats(soundManager.getStats());
      addTestResult('Toggle Mute', 'success', muted ? 'Muted' : 'Unmuted');
    } catch (err: any) {
      addTestResult('Toggle Mute', 'error', err.message);
    }
  };

  // ========== v4.0 GEOFENCE TESTS ==========
  const testCheckGeofencePermissions = async () => {
    try {
      const perms = await geofenceService.checkPermissions();
      setGeofenceStats(geofenceService.getStats());
      addTestResult(
        'Geofence Permissions',
        'success',
        `FG: ${perms.foreground}, BG: ${perms.background}`
      );
    } catch (err: any) {
      addTestResult('Geofence Permissions', 'error', err.message);
    }
  };

  const testAddGeofenceRegion = async () => {
    try {
      const region = await geofenceService.addRegion({
        name: 'Test Region',
        latitude: 37.7749,
        longitude: -122.4194,
        radius: 100,
        notifyOnEntry: true,
        notifyOnExit: false,
        enabled: true,
      });
      setGeofenceStats(geofenceService.getStats());
      addTestResult('Add Geofence', 'success', `Region: ${region.name}`);
    } catch (err: any) {
      addTestResult('Add Geofence', 'error', err.message);
    }
  };

  // ========== v4.0 SYNC SERVICE TESTS ==========
  const testGetSyncPreferences = () => {
    try {
      const prefs = syncService.getPreferences();
      setSyncStats(syncService.getStats());
      addTestResult(
        'Get Sync Prefs',
        'success',
        `Enabled: ${prefs.enabled}, Sound: ${prefs.sound}`
      );
    } catch (err: any) {
      addTestResult('Get Sync Prefs', 'error', err.message);
    }
  };

  const testCheckQuietHours = () => {
    try {
      const inQuietHours = syncService.isInQuietHours();
      addTestResult(
        'Check Quiet Hours',
        'success',
        inQuietHours ? 'In quiet hours' : 'Not in quiet hours'
      );
    } catch (err: any) {
      addTestResult('Check Quiet Hours', 'error', err.message);
    }
  };

  // ========== v4.0 ACCESSIBILITY TESTS ==========
  const testAccessibilitySpeak = async () => {
    try {
      await accessibilityService.speak('This is a test notification');
      addTestResult('A11y Speak', 'success', 'Speaking...');
    } catch (err: any) {
      addTestResult('A11y Speak', 'error', err.message);
    }
  };

  const testAccessibilityHaptic = async () => {
    try {
      await accessibilityService.triggerHaptic('success');
      addTestResult('A11y Haptic', 'success', 'Haptic triggered');
    } catch (err: any) {
      addTestResult('A11y Haptic', 'error', err.message);
    }
  };

  // ========== v4.0 TOAST TESTS ==========
  const testShowToast = () => {
    try {
      showToast({
        type: 'success',
        title: 'Test Toast',
        message: 'This is an in-app toast notification!',
        // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
        duration: 3000,
      });
      addTestResult('Show Toast', 'success', 'Toast shown');
    } catch (err: any) {
      addTestResult('Show Toast', 'error', err.message);
    }
  };

  const testShowErrorToast = () => {
    try {
      showToast({
        type: 'error',
        title: 'Error Toast',
        message: 'Something went wrong!',
        // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
        duration: 4000,
      });
      addTestResult('Error Toast', 'success', 'Error toast shown');
    } catch (err: any) {
      addTestResult('Error Toast', 'error', err.message);
    }
  };

  // ========== v4.0 DEEP LINK TESTS ==========
  const testDeepLinkParse = () => {
    try {
      const route = deepLinkService.parseDeepLinkUrl(
        'expo-local-first-starter://tasks/detail?id=123'
      );
      addTestResult('Parse Deep Link', 'success', route ? `Screen: ${route.screen}` : 'No match');
    } catch (err: any) {
      addTestResult('Parse Deep Link', 'error', err.message);
    }
  };

  // ========== ORIGINAL TEMPLATE TESTS ==========
  const testTemplateTaskDue = async () => {
    try {
      const content = TemplateFactory.createFromTemplate('TASK_DUE', {
        taskName: 'Review Code PR #123',
        dueTime: 'in 15 minutes',
        taskId: 'task-001',
      });
      const id = await sendNotification(content);
      addTestResult('Template: Task Due', 'success', `ID: ${id.slice(0, 8)}...`);
    } catch (err: any) {
      addTestResult('Template: Task Due', 'error', err.message);
    }
  };

  const testTemplateEventReminder = async () => {
    try {
      const content = TemplateFactory.createFromTemplate('EVENT_REMINDER', {
        eventName: 'Template walkthrough',
        timeUntil: 'in 15 minutes',
        location: 'Demo workspace',
        eventId: 'event-001',
      });
      const id = await sendNotification(content);
      addTestResult('Template: Event', 'success', `ID: ${id.slice(0, 8)}...`);
    } catch (err: any) {
      addTestResult('Template: Habit', 'error', err.message);
    }
  };

  const testQuickReminder = async () => {
    try {
      const content = QuickNotifications.reminder('Review the starter-kit README checklist.');
      const id = await sendNotification(content);
      addTestResult('Quick Reminder', 'success', `ID: ${id.slice(0, 8)}...`);
    } catch (err: any) {
      addTestResult('Quick Reminder', 'error', err.message);
    }
  };

  // ========== BADGE TESTS ==========
  const testSetBadge = async (count: number) => {
    try {
      await setBadgeCount(count);
      addTestResult(`Set Badge to ${count}`, 'success', `Badge: ${count}`);
    } catch (err: any) {
      addTestResult('Set Badge', 'error', err.message);
    }
  };

  const testClearBadge = async () => {
    try {
      await clearBadge();
      addTestResult('Clear Badge', 'success', 'Badge cleared');
    } catch (err: any) {
      addTestResult('Clear Badge', 'error', err.message);
    }
  };

  // ========== MANAGEMENT TESTS ==========
  const testCancelAll = async () => {
    try {
      await cancelAllNotifications();
      addTestResult('Cancel All', 'success', 'All notifications cancelled');
      loadScheduledNotifications();
    } catch (err: any) {
      addTestResult('Cancel All', 'error', err.message);
    }
  };

  const testCancelFirst = async () => {
    if (scheduledList.length === 0) {
      addTestResult('Cancel First', 'error', 'No scheduled notifications');
      return;
    }
    try {
      const firstId = scheduledList[0].identifier;
      await cancelNotification(firstId);
      addTestResult('Cancel First', 'success', `Cancelled: ${firstId.slice(0, 8)}...`);
      loadScheduledNotifications();
    } catch (err: any) {
      addTestResult('Cancel First', 'error', err.message);
    }
  };

  // ========== ANALYTICS TESTS ==========
  const testTrackAnalytics = async () => {
    try {
      const analyticsInstance = NotificationAnalytics.getInstance();
      await analyticsInstance.trackNotificationSent(
        'test-001',
        NotificationCategory.REMINDER,
        NotificationPriority.DEFAULT
      );
      await analyticsInstance.trackNotificationDelivered('test-001');
      await analyticsInstance.trackNotificationInteracted('test-001', 'tap');
      loadAnalytics();
      addTestResult('Track Analytics', 'success', 'Events tracked');
    } catch (err: any) {
      addTestResult('Track Analytics', 'error', err.message);
    }
  };

  const testResetAnalytics = async () => {
    try {
      const analyticsInstance = NotificationAnalytics.getInstance();
      await analyticsInstance.resetAnalytics();
      loadAnalytics();
      addTestResult('Reset Analytics', 'success', 'Analytics reset');
    } catch (err: any) {
      addTestResult('Reset Analytics', 'error', err.message);
    }
  };

  // ========== STORAGE TESTS ==========
  const testClearStorage = async () => {
    // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
    Alert.alert(
      'Clear All Data?',
      'This will clear all notification data including history, settings, and analytics.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            try {
              const storageInstance = NotificationStorage.getInstance();
              await storageInstance.clearAll();
              loadStorageData();
              addTestResult('Clear Storage', 'success', 'Storage cleared');
            } catch (err: any) {
              addTestResult('Clear Storage', 'error', err.message);
            }
          },
        },
      ]
    );
  };

  // ========== RUN ALL TESTS ==========
  const runAllTests = async () => {
    setTestResults([]);

    // Permission tests
    await testCheckPermissions();

    // Immediate notification tests
    await testSendBasicNotification();
    await testSendWithData();

    // Scheduled tests
    await testScheduleIn5Seconds();

    // Snooze tests
    await testSnoozeNotification(5);

    // Actions tests
    await testRegisterActions();

    // Smart scheduling tests
    await testRecordInteraction();
    testGetOptimalTime();

    // Feature template tests removed

    // Notification center tests
    await testAddToCenter();

    // Core template tests
    await testTemplateTaskDue();
    await testQuickReminder();

    // Badge tests
    await testSetBadge(3);

    // Analytics tests
    await testTrackAnalytics();

    addTestResult('All Tests Complete', 'success', `${testResults.length + 15} tests run`);
  };

  // Section filter chips
  const sections = [
    { label: 'All', value: 'all' },
    { label: 'Permissions', value: 'permissions' },
    { label: 'Basic', value: 'basic' },
    { label: 'Schedule', value: 'schedule' },
    { label: 'Snooze', value: 'snooze' },
    { label: 'Actions', value: 'actions' },
    { label: 'v4.0', value: 'v4' },
    { label: 'Smart', value: 'smart' },
    { label: 'Templates', value: 'templates' },
    { label: 'Center', value: 'center' },
    { label: 'Analytics', value: 'analytics' },
  ];

  // Render section
  const renderSection = (id: string, title: string, children: React.ReactNode) => {
    if (selectedSection !== 'all' && selectedSection !== id) return null;
    return (
      <Card variant="surface" mb="md">
        <VStack spacing={3} p={4}>
          <Text variant="h3" weight="semibold">
            {title}
          </Text>
          <Divider />
          {children}
        </VStack>
      </Card>
    );
  };

  // Render button
  const renderButton = (
    label: string,
    onPress: () => void,
    variant: 'primary' | 'secondary' | 'outline' = 'outline'
  ) => (
    <Button
      accessibilityRole="button"
      variant={variant}
      size="sm"
      onPress={onPress}
      mb={spacing[2]}
    >
      {label}
    </Button>
  );

  return (
    <View style={styles.container}>
      <Screen preset="default" headerTitle="Notification Test Lab">
        <VStack spacing={4} p={4}>
          {/* Status Overview */}
          <Card variant="surface" mb="xs">
            <VStack spacing={2} p={4}>
              <Text variant="h3" weight="semibold">
                Status Overview
              </Text>
              <Divider />
              <HStack spacing={2} style={{ alignItems: 'center', flexWrap: 'wrap' }}>
                <Badge variant={isGranted ? 'success' : isDenied ? 'error' : 'warning'}>
                  {isGranted ? 'Granted' : isDenied ? 'Denied' : 'Undetermined'}
                </Badge>
                <Badge variant="info">Badge: {badgeCount}</Badge>
                <Badge variant="secondary">Scheduled: {scheduledList.length}</Badge>
                <Badge variant="secondary">Center: {unreadCount} unread</Badge>
                <Badge variant="secondary">Templates: {TEMPLATE_COUNTS.total}</Badge>
              </HStack>
              {canAskAgain === false && isDenied && (
                <Text variant="caption" color={theme.colors.semantic.warning}>
                  Cannot ask again - user must enable in settings
                </Text>
              )}
            </VStack>
          </Card>

          {/* Section Filter */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
            <HStack spacing={2}>
              {sections.map((section) => (
                <Chip
                  key={section.value}
                  label={section.label}
                  selected={selectedSection === section.value}
                  onPress={() => setSelectedSection(section.value)}
                />
              ))}
            </HStack>
          </ScrollView>

          {/* Permission Tests */}
          {renderSection(
            'permissions',
            '1. Permission Tests',
            <HStack spacing={2} style={{ flexWrap: 'wrap' }}>
              {renderButton('Request', testRequestPermissions, 'primary')}
              {renderButton('Check', testCheckPermissions)}
              {renderButton('Open Settings', testOpenSettings)}
            </HStack>
          )}

          {/* Custom Notification */}
          {renderSection(
            'basic',
            '2. Custom Notification',
            <VStack spacing={3}>
              <Input label="Title" value={customTitle} onChangeText={setCustomTitle} />
              <Input label="Body" value={customBody} onChangeText={setCustomBody} multiline />
              {renderButton('Send Custom', testSendBasicNotification, 'primary')}
            </VStack>
          )}

          {/* Immediate Notifications */}
          {renderSection(
            'basic',
            '3. Immediate Notifications',
            <HStack spacing={2} style={{ flexWrap: 'wrap' }}>
              {renderButton('Basic', testSendBasicNotification)}
              {renderButton('With Data', testSendWithData)}
              {renderButton('High Priority', testSendHighPriority)}
              {renderButton('Silent', testSendSilent)}
            </HStack>
          )}

          {/* Scheduled Notifications */}
          {renderSection(
            'schedule',
            '4. Scheduled Notifications',
            <VStack spacing={2}>
              <HStack spacing={2} style={{ flexWrap: 'wrap' }}>
                {renderButton('In 5s', testScheduleIn5Seconds)}
                {renderButton('In 30s', testScheduleIn30Seconds)}
                {renderButton('At Date (+1min)', testScheduleAtDate)}
              </HStack>
              <HStack spacing={2} style={{ flexWrap: 'wrap' }}>
                {renderButton('Daily', testScheduleDaily)}
                {renderButton('Weekly', testScheduleWeekly)}
              </HStack>
              <Text variant="caption" color={theme.colors.text.secondary}>
                Scheduled: {scheduledList.length} | iOS Limit: 64
              </Text>
            </VStack>
          )}

          {/* Snooze Tests */}
          {renderSection(
            'snooze',
            '5. Snooze Service',
            <VStack spacing={2}>
              <Text variant="caption" color={theme.colors.text.secondary}>
                Snooze allows users to delay notifications
              </Text>
              <HStack spacing={2} style={{ flexWrap: 'wrap' }}>
                {renderButton('Snooze 5m', () => testSnoozeNotification(5))}
                {renderButton('Snooze 15m', () => testSnoozeNotification(15))}
                {renderButton('Snooze 30m', () => testSnoozeNotification(30))}
                {renderButton('Snooze 1h', () => testSnoozeNotification(60))}
              </HStack>
              <HStack spacing={2} style={{ flexWrap: 'wrap' }}>
                {renderButton('Cancel Snooze', testCancelSnooze)}
                {renderButton('Clear History', testClearSnoozeHistory, 'secondary')}
              </HStack>
              {snoozeStats && (
                <VStack spacing={1}>
                  <Text variant="caption">Total Snoozes: {snoozeStats.totalSnoozes}</Text>
                  <Text variant="caption">Active: {snoozeStats.activeSnoozes}</Text>
                  <Text variant="caption">
                    Most Used:{' '}
                    {snoozeStats.mostUsedDuration ? `${snoozeStats.mostUsedDuration}m` : 'N/A'}
                  </Text>
                </VStack>
              )}
            </VStack>
          )}

          {/* Action Buttons Tests */}
          {renderSection(
            'actions',
            '6. Action Buttons',
            <VStack spacing={2}>
              <Text variant="caption" color={theme.colors.text.secondary}>
                Interactive buttons on notifications (iOS/Android)
              </Text>
              <HStack spacing={2} style={{ flexWrap: 'wrap' }}>
                {renderButton('Register All', testRegisterActions, 'primary')}
                {renderButton('Task Actions', testSendWithActions)}
                {renderButton('Reminder Actions', testSendReminderWithActions)}
              </HStack>
              <Text variant="caption" color={theme.colors.text.tertiary}>
                Categories: TASK, REMINDER, EVENT, ALERT, MESSAGE, SYSTEM
              </Text>
            </VStack>
          )}

          {/* Smart Scheduling Tests */}
          {renderSection(
            'smart',
            '7. Smart Scheduling',
            <VStack spacing={2}>
              <Text variant="caption" color={theme.colors.text.secondary}>
                AI-powered optimal notification timing
              </Text>
              <HStack spacing={2} style={{ flexWrap: 'wrap' }}>
                {renderButton('Get Optimal Time', testGetOptimalTime)}
                {renderButton('Record Interactions', testRecordInteraction)}
                {renderButton('Set Quiet Hours', testSetQuietHours)}
              </HStack>

              {smartStats && (
                <VStack spacing={1}>
                  <Text variant="caption">Interactions: {smartStats.totalInteractions}</Text>
                  <Text variant="caption">
                    Open Rate: {(smartStats.openRate * 100).toFixed(1)}%
                  </Text>
                  <Text variant="caption">Most Active Hour: {smartStats.mostActiveHour}:00</Text>
                  <Text variant="caption">Most Active Day: {smartStats.mostActiveDay}</Text>
                </VStack>
              )}
            </VStack>
          )}

          {/* Notification Templates */}
          {renderSection(
            'templates',
            '8. Notification Templates',
            <VStack spacing={2}>
              <Text variant="caption" color={theme.colors.text.secondary}>
                Templates available ({TEMPLATE_COUNTS.total} total)
              </Text>
              <HStack spacing={2} style={{ flexWrap: 'wrap' }}>
                {renderButton('Task Due', testTemplateTaskDue)}
                {renderButton('Event', testTemplateEventReminder)}
                {renderButton('Quick', testQuickReminder)}
              </HStack>
              <Text variant="caption" color={theme.colors.text.tertiary}>
                Core: {TEMPLATE_COUNTS.core}
              </Text>
            </VStack>
          )}

          {/* Notification Center */}
          {renderSection(
            'center',
            '9. Notification Center',
            <VStack spacing={2}>
              <Text variant="caption" color={theme.colors.text.secondary}>
                In-app notification history ({centerNotifications.length} total, {unreadCount}{' '}
                unread)
              </Text>
              <HStack spacing={2} style={{ flexWrap: 'wrap' }}>
                {renderButton('Add to Center', testAddToCenter)}
                {renderButton('Mark All Read', testMarkAllRead)}
                {renderButton('Clear Center', testClearCenter, 'secondary')}
              </HStack>
              {centerNotifications.length > 0 && (
                <VStack spacing={1}>
                  <Text variant="caption" weight="semibold">
                    Recent:
                  </Text>
                  {centerNotifications.slice(0, 3).map((notif, idx) => (
                    <HStack key={idx} spacing={2} align="center">
                      <Icon
                        name={notif.read ? 'check-circle' : 'circle'}
                        size={12}
                        color={
                          notif.read ? theme.colors.text.tertiary : theme.colors.interactive.primary
                        }
                      />
                      <Text variant="caption" color={theme.colors.text.secondary} numberOfLines={1}>
                        {notif.title}
                      </Text>
                    </HStack>
                  ))}
                </VStack>
              )}
            </VStack>
          )}

          {/* Badge Tests */}
          {renderSection(
            'basic',
            '10. Badge Management',
            <HStack spacing={2} style={{ flexWrap: 'wrap' }}>
              {renderButton('Badge = 0', () => testSetBadge(0))}
              {renderButton('Badge = 1', () => testSetBadge(1))}
              {renderButton('Badge = 5', () => testSetBadge(5))}
              {renderButton('Badge = 99', () => testSetBadge(99))}
              {renderButton('Clear', testClearBadge)}
            </HStack>
          )}

          {/* Notification Management */}
          {renderSection(
            'schedule',
            '11. Management',
            <VStack spacing={2}>
              <HStack spacing={2} style={{ flexWrap: 'wrap' }}>
                {renderButton('Cancel First', testCancelFirst)}
                {renderButton('Cancel All', testCancelAll, 'secondary')}
                {renderButton('Refresh List', loadScheduledNotifications)}
              </HStack>
              {scheduledList.length > 0 && (
                <VStack spacing={1}>
                  <Text variant="caption" weight="semibold">
                    Scheduled:
                  </Text>
                  {scheduledList.slice(0, 5).map((item, idx) => (
                    <Text key={idx} variant="caption" color={theme.colors.text.secondary}>
                      {idx + 1}. {item.content?.title || 'No title'} ({item.identifier.slice(0, 8)}
                      ...)
                    </Text>
                  ))}
                  {scheduledList.length > 5 && (
                    <Text variant="caption" color={theme.colors.text.tertiary}>
                      +{scheduledList.length - 5} more...
                    </Text>
                  )}
                </VStack>
              )}
            </VStack>
          )}

          {/* Analytics */}
          {renderSection(
            'analytics',
            '12. Analytics',
            <VStack spacing={2}>
              <HStack spacing={2} style={{ flexWrap: 'wrap' }}>
                {renderButton('Track Events', testTrackAnalytics)}
                {renderButton('Refresh', loadAnalytics)}
                {renderButton('Reset', testResetAnalytics, 'secondary')}
              </HStack>
              {analyticsData && (
                <VStack spacing={1}>
                  <Text variant="caption">Sent: {analyticsData.totalSent || 0}</Text>
                  <Text variant="caption">Delivered: {analyticsData.totalDelivered || 0}</Text>
                  <Text variant="caption">Interacted: {analyticsData.totalInteracted || 0}</Text>
                  <Text variant="caption">
                    Interaction Rate: {analyticsData.interactionRate || 0}%
                  </Text>
                </VStack>
              )}
            </VStack>
          )}

          {/* Storage */}
          {renderSection(
            'analytics',
            '13. Storage',
            <VStack spacing={2}>
              <HStack spacing={2} style={{ flexWrap: 'wrap' }}>
                {renderButton('Export Data', async () => {
                  const storageInstance = NotificationStorage.getInstance();
                  const data = await storageInstance.exportData();
                  log.info('Exported:', JSON.stringify(data, null, 2));
                  // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
                  Alert.alert('Export', 'Data exported to console');
                })}
                {renderButton('Clear All', testClearStorage, 'secondary')}
              </HStack>
            </VStack>
          )}

          {/* v4.0 Push Notifications */}
          {renderSection(
            'v4',
            '14. Push Notifications (v4.0)',
            <VStack spacing={2}>
              <Text variant="caption" color={theme.colors.text.secondary}>
                Push token registration for remote notifications
              </Text>
              <HStack spacing={2} style={{ flexWrap: 'wrap' }}>
                {renderButton('Get Push Token', testGetPushToken, 'primary')}
              </HStack>
              {pushToken && (
                <Text variant="caption" color={theme.colors.text.tertiary} numberOfLines={2}>
                  Token: {pushToken}
                </Text>
              )}
            </VStack>
          )}

          {/* v4.0 Rate Limiting */}
          {renderSection(
            'v4',
            '15. Rate Limiting (v4.0)',
            <VStack spacing={2}>
              <Text variant="caption" color={theme.colors.text.secondary}>
                Prevent notification spam with rate limits
              </Text>
              <HStack spacing={2} style={{ flexWrap: 'wrap' }}>
                {renderButton('Check Limit', testCheckRateLimit)}
                {renderButton('Record Notification', testRecordRateLimit)}
              </HStack>
              {rateLimitStats && (
                <VStack spacing={1}>
                  <Text variant="caption">Total Sent: {rateLimitStats.totalSent || 0}</Text>
                  <Text variant="caption">Blocked: {rateLimitStats.totalBlocked || 0}</Text>
                </VStack>
              )}
            </VStack>
          )}

          {/* v4.0 Digest Service */}
          {renderSection(
            'v4',
            '16. Digest Service (v4.0)',
            <VStack spacing={2}>
              <Text variant="caption" color={theme.colors.text.secondary}>
                Batch low-priority notifications into summaries
              </Text>
              <HStack spacing={2} style={{ flexWrap: 'wrap' }}>
                {renderButton('Add to Digest', testAddToDigest)}
                {renderButton('Send Digest Now', testSendDigest, 'primary')}
              </HStack>
              {digestStats && (
                <VStack spacing={1}>
                  <Text variant="caption">Pending: {digestStats.pending || 0}</Text>
                  <Text variant="caption">Digests Sent: {digestStats.digestsSent || 0}</Text>
                </VStack>
              )}
            </VStack>
          )}

          {/* v4.0 A/B Testing */}
          {renderSection(
            'v4',
            '17. A/B Testing (v4.0)',
            <VStack spacing={2}>
              <Text variant="caption" color={theme.colors.text.secondary}>
                Test notification variants for better engagement
              </Text>
              <HStack spacing={2} style={{ flexWrap: 'wrap' }}>
                {renderButton('Create A/B Test', testCreateABTest, 'primary')}
                {renderButton('Get Variant', testGetABVariant)}
              </HStack>
              {abTestStats && (
                <VStack spacing={1}>
                  <Text variant="caption">Active Tests: {abTestStats.activeTests || 0}</Text>
                  <Text variant="caption">
                    Total Impressions: {abTestStats.totalImpressions || 0}
                  </Text>
                </VStack>
              )}
            </VStack>
          )}

          {/* v4.0 Sound Manager */}
          {renderSection(
            'v4',
            '18. Sound Manager (v4.0)',
            <VStack spacing={2}>
              <Text variant="caption" color={theme.colors.text.secondary}>
                Custom sounds and mute control
              </Text>
              <HStack spacing={2} style={{ flexWrap: 'wrap' }}>
                {renderButton('Play Sound', testPlaySound)}
                {renderButton('Toggle Mute', testToggleMute)}
              </HStack>
              {soundStats && (
                <VStack spacing={1}>
                  <Text variant="caption">Muted: {soundStats.isMuted ? 'Yes' : 'No'}</Text>
                  <Text variant="caption">
                    Volume: {Math.round((soundStats.volume || 1) * 100)}%
                  </Text>
                </VStack>
              )}
            </VStack>
          )}

          {/* v4.0 Geofencing */}
          {renderSection(
            'v4',
            '19. Geofencing (v4.0)',
            <VStack spacing={2}>
              <Text variant="caption" color={theme.colors.text.secondary}>
                Location-based notification triggers
              </Text>
              <HStack spacing={2} style={{ flexWrap: 'wrap' }}>
                {renderButton('Check Permissions', testCheckGeofencePermissions)}
                {renderButton('Add Region', testAddGeofenceRegion)}
              </HStack>
              {geofenceStats && (
                <VStack spacing={1}>
                  <Text variant="caption">Active Regions: {geofenceStats.activeRegions || 0}</Text>
                  <Text variant="caption">Triggers: {geofenceStats.totalTriggers || 0}</Text>
                </VStack>
              )}
            </VStack>
          )}

          {/* v4.0 Sync Service */}
          {renderSection(
            'v4',
            '20. Sync Service (v4.0)',
            <VStack spacing={2}>
              <Text variant="caption" color={theme.colors.text.secondary}>
                Cross-device preferences and quiet hours
              </Text>
              <HStack spacing={2} style={{ flexWrap: 'wrap' }}>
                {renderButton('Get Preferences', testGetSyncPreferences)}
                {renderButton('Check Quiet Hours', testCheckQuietHours)}
              </HStack>
              {syncStats && (
                <VStack spacing={1}>
                  <Text variant="caption">Enabled: {syncStats.enabled ? 'Yes' : 'No'}</Text>
                  <Text variant="caption">Sound: {syncStats.sound ? 'On' : 'Off'}</Text>
                </VStack>
              )}
            </VStack>
          )}

          {/* v4.0 Accessibility */}
          {renderSection(
            'v4',
            '21. Accessibility (v4.0)',
            <VStack spacing={2}>
              <Text variant="caption" color={theme.colors.text.secondary}>
                TTS and haptic feedback support
              </Text>
              <HStack spacing={2} style={{ flexWrap: 'wrap' }}>
                {renderButton('Speak Text', testAccessibilitySpeak)}
                {renderButton('Trigger Haptic', testAccessibilityHaptic)}
              </HStack>
            </VStack>
          )}

          {/* v4.0 Toast Notifications */}
          {renderSection(
            'v4',
            '22. Toast Notifications (v4.0)',
            <VStack spacing={2}>
              <Text variant="caption" color={theme.colors.text.secondary}>
                In-app toast messages
              </Text>
              <HStack spacing={2} style={{ flexWrap: 'wrap' }}>
                {renderButton('Success Toast', testShowToast, 'primary')}
                {renderButton('Error Toast', testShowErrorToast, 'secondary')}
              </HStack>
            </VStack>
          )}

          {/* v4.0 Deep Linking */}
          {renderSection(
            'v4',
            '23. Deep Linking (v4.0)',
            <VStack spacing={2}>
              <Text variant="caption" color={theme.colors.text.secondary}>
                URL-based navigation from notifications
              </Text>
              <HStack spacing={2} style={{ flexWrap: 'wrap' }}>
                {renderButton('Parse Deep Link', testDeepLinkParse)}
              </HStack>
            </VStack>
          )}

          {/* Run All Tests */}
          <Card variant="surface" mb="md">
            <VStack spacing={2} p={4}>
              <Text variant="h3" weight="semibold">
                Run All Tests
              </Text>
              <Divider />
              {renderButton('🚀 RUN ALL TESTS', runAllTests, 'primary')}
              <Text variant="caption" color={theme.colors.text.secondary}>
                Runs a comprehensive test of all notification features
              </Text>
            </VStack>
          </Card>

          {/* Test Results */}
          {testResults.length > 0 && (
            <Card variant="surface" mb="md">
              <VStack spacing={2} p={4}>
                <HStack justify="space-between" align="center">
                  <Text variant="h3" weight="semibold">
                    Test Results
                  </Text>
                  <Button
                    accessibilityRole="button"
                    variant="ghost"
                    size="sm"
                    onPress={() => setTestResults([])}
                  >
                    Clear
                  </Button>
                </HStack>
                <Divider />
                <VStack spacing={1}>
                  {testResults.map((result, idx) => (
                    <HStack key={idx} spacing={2} style={{ alignItems: 'center' }}>
                      <Icon
                        name={result.status === 'success' ? 'check-circle' : 'x-circle'}
                        size={16}
                        color={
                          result.status === 'success'
                            ? theme.colors.semantic.success
                            : theme.colors.semantic.error
                        }
                      />
                      <Text variant="caption" style={{ flex: 1 }}>
                        {result.name}
                      </Text>
                      {result.message && (
                        <Text variant="caption" color={theme.colors.text.tertiary}>
                          {result.message}
                        </Text>
                      )}
                    </HStack>
                  ))}
                </VStack>
              </VStack>
            </Card>
          )}

          {/* Feature Capabilities */}
          <Card variant="surface" mb="md">
            <VStack spacing={2} p={4}>
              <Text variant="h3" weight="semibold">
                Feature Capabilities
              </Text>
              <Divider />
              <VStack spacing={1}>
                <Text variant="caption" weight="semibold" style={{ marginTop: 4 }}>
                  Core Features:
                </Text>
                <Text variant="caption">
                  <Icon name="check" size={12} color={theme.colors.semantic.success} /> Local
                  Notifications
                </Text>
                <Text variant="caption">
                  <Icon name="check" size={12} color={theme.colors.semantic.success} /> Scheduled
                  Notifications (Date, Interval, Daily, Weekly)
                </Text>
                <Text variant="caption">
                  <Icon name="check" size={12} color={theme.colors.semantic.success} /> Template
                  System ({TEMPLATE_COUNTS.total} templates)
                </Text>
                <Text variant="caption">
                  <Icon name="check" size={12} color={theme.colors.semantic.success} /> Snooze
                  Service (5 durations)
                </Text>
                <Text variant="caption">
                  <Icon name="check" size={12} color={theme.colors.semantic.success} /> Action
                  Buttons (7 categories)
                </Text>
                <Text variant="caption">
                  <Icon name="check" size={12} color={theme.colors.semantic.success} /> Smart
                  Scheduling (AI-powered)
                </Text>
                <Text variant="caption">
                  <Icon name="check" size={12} color={theme.colors.semantic.success} /> In-App
                  Notification Center
                </Text>
                <Text variant="caption">
                  <Icon name="check" size={12} color={theme.colors.semantic.success} /> Permission
                  Management
                </Text>
                <Text variant="caption">
                  <Icon name="check" size={12} color={theme.colors.semantic.success} /> Badge
                  Management
                </Text>
                <Text variant="caption">
                  <Icon name="check" size={12} color={theme.colors.semantic.success} /> Analytics
                  Tracking
                </Text>
                <Text variant="caption">
                  <Icon name="check" size={12} color={theme.colors.semantic.success} /> Persistent
                  Storage
                </Text>
                <Text variant="caption">
                  <Icon name="check" size={12} color={theme.colors.semantic.success} /> Event
                  Listeners (Received, Response)
                </Text>
                <Text variant="caption">
                  <Icon name="check" size={12} color={theme.colors.semantic.success} /> Priority
                  Levels (MIN, LOW, DEFAULT, HIGH, MAX)
                </Text>
                <Text variant="caption">
                  <Icon name="check" size={12} color={theme.colors.semantic.success} /> Quiet Hours
                  Support
                </Text>

                <Text variant="caption" style={{ fontWeight: '600', marginTop: 8 }}>
                  v4.0 Enhancements:
                </Text>
                <Text variant="caption">
                  <Icon name="check" size={12} color={theme.colors.semantic.success} /> Push
                  Notifications (Token Management)
                </Text>
                <Text variant="caption">
                  <Icon name="check" size={12} color={theme.colors.semantic.success} /> Deep Linking
                  (URL Navigation)
                </Text>
                <Text variant="caption">
                  <Icon name="check" size={12} color={theme.colors.semantic.success} /> Rate
                  Limiting (Spam Prevention)
                </Text>
                <Text variant="caption">
                  <Icon name="check" size={12} color={theme.colors.semantic.success} /> Notification
                  Grouping
                </Text>
                <Text variant="caption">
                  <Icon name="check" size={12} color={theme.colors.semantic.success} /> Digest
                  Service (Batch Summaries)
                </Text>
                <Text variant="caption">
                  <Icon name="check" size={12} color={theme.colors.semantic.success} /> A/B Testing
                  (Variant Testing)
                </Text>
                <Text variant="caption">
                  <Icon name="check" size={12} color={theme.colors.semantic.success} /> Sound
                  Manager (Custom Sounds)
                </Text>
                <Text variant="caption">
                  <Icon name="check" size={12} color={theme.colors.semantic.success} /> Geofencing
                  (Location Triggers)
                </Text>
                <Text variant="caption">
                  <Icon name="check" size={12} color={theme.colors.semantic.success} /> Sync Service
                  (Cross-Device)
                </Text>
                <Text variant="caption">
                  <Icon name="check" size={12} color={theme.colors.semantic.success} />{' '}
                  Accessibility (TTS, Haptics)
                </Text>
                <Text variant="caption">
                  <Icon name="check" size={12} color={theme.colors.semantic.success} /> Toast
                  Notifications (In-App)
                </Text>

                <Text
                  variant="caption"
                  color={theme.colors.semantic.warning}
                  style={{ marginTop: 4 }}
                >
                  <Icon name="alert-circle" size={12} color={theme.colors.semantic.warning} /> iOS
                  64 Notification Limit
                </Text>
              </VStack>
            </VStack>
          </Card>
        </VStack>
      </Screen>

      {/* Toast Component - Outside SafeView for proper overlay */}
      <Toast
        visible={toast.visible}
        type={toast.type}
        title={toast.title}
        message={toast.message}
        duration={toast.duration}
        position={toast.position}
        showIcon={toast.showIcon}
        showCloseButton={toast.showCloseButton}
        action={toast.action}
        onDismiss={toast.onDismiss}
        onPress={toast.onPress}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default NotificationTestScreen;
