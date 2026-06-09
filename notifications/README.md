# 🔔 Enterprise-Grade Notifications System

> **Production-ready notification system for React Native with Expo** - Comprehensive, type-safe, and battle-tested.

[![TypeScript](https://img.shields.io/badge/TypeScript-100%25-blue)](https://www.typescriptlang.org/)
[![Expo](https://img.shields.io/badge/Expo-Compatible-000020.svg)](https://expo.dev/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Installation](#installation)
- [Quick Start](#quick-start)
- [Core Concepts](#core-concepts)
- [API Documentation](#api-documentation)
- [Advanced Usage](#advanced-usage)
- [Best Practices](#best-practices)
- [Troubleshooting](#troubleshooting)
- [Architecture](#architecture)

---

## 🎯 Overview

An **enterprise-grade notification system** built specifically for React Native applications using **Expo Notifications**. This system provides a unified, type-safe, and highly scalable solution for managing all notification needs in your application.

### Why This System?

- ✅ **100% TypeScript** - Maximum type safety and IntelliSense support
- ✅ **Expo-Only** - Zero native dependencies, works perfectly with Expo
- ✅ **Production-Ready** - Comprehensive error handling and edge case management
- ✅ **Feature-Complete** - Scheduling, templates, analytics, permissions, and more
- ✅ **Developer-Friendly** - Intuitive APIs and extensive documentation
- ✅ **Performance Optimized** - Efficient caching, batching, and queue management

---

## ✨ Features

### Core Features

- ✅ **Local Notifications** - Display immediate notifications
- ✅ **Advanced Scheduling** - Date-based, interval-based, recurring
- ✅ **Permission Management** - iOS & Android permission handling
- ✅ **Badge Management** - Set, update, and clear badge counts
- ✅ **Notification Channels** - Android notification channels (8.0+)
- ✅ **Rich Notifications** - Images, actions, sounds, vibrations
- ✅ **Deep Linking** - Navigate to specific screens from notifications
- ✅ **Event Handling** - Comprehensive notification lifecycle events

### Advanced Features

- ✅ **Template System** - Reusable notification templates
- ✅ **Analytics Tracking** - Comprehensive metrics and reporting
- ✅ **Storage & Persistence** - AsyncStorage-based data persistence
- ✅ **Recurring Notifications** - Daily, weekly, monthly schedules
- ✅ **Smart Scheduling** - Timezone-aware, respects iOS 64 notification limit
- ✅ **Batch Operations** - Schedule multiple notifications efficiently
- ✅ **History Tracking** - Complete notification history
- ✅ **Custom Actions** - Interactive notification buttons

---

## 📦 Installation

### Prerequisites

- **React Native** 0.60+ (for autolinking)
- **Expo** SDK 45+ recommended
- **iOS** 10+ / **Android** 5.0+ (API 21+)
- **Node.js** 14+

### Step 1: Install Expo Notifications

```bash
# Using Expo CLI
expo install expo-notifications

# Or with npm
npm install expo-notifications
```

### Step 2: Install AsyncStorage (for persistence)

```bash
expo install @react-native-async-storage/async-storage
```

### Step 3: Configure app.json

Add notification configuration to your `app.json`:

```json
{
  "expo": {
    "notification": {
      "icon": "./assets/notification-icon.png",
      "color": "#000000",
      "androidMode": "default",
      "androidCollapsedTitle": "{{unread_count}} new notifications"
    },
    "android": {
      "adaptiveIcon": {
        "foregroundImage": "./assets/adaptive-icon.png",
        "backgroundColor": "#FFFFFF"
      },
      "permissions": ["android.permission.VIBRATE", "android.permission.SCHEDULE_EXACT_ALARM"]
    },
    "ios": {
      "infoPlist": {
        "UIBackgroundModes": ["remote-notification"]
      }
    }
  }
}
```

### Step 4: Copy the Notification System

The notification system is already in your project at:

```
features/notifications/
```

---

## 🚀 Quick Start

### 1. Wrap Your App with NotificationProvider

```tsx
import { NotificationProvider } from './features/notifications';

export default function App() {
  return (
    <NotificationProvider>
      <YourApp />
    </NotificationProvider>
  );
}
```

### 2. Use Notifications in Your Components

```tsx
import { useNotifications } from './features/notifications';

function MyComponent() {
  const { sendNotification, requestPermissions, permissionStatus } = useNotifications();

  // Request permissions on mount
  useEffect(() => {
    requestPermissions();
  }, []);

  // Send a notification
  const handlePress = async () => {
    await sendNotification({
      content: {
        title: 'Hello World! 👋',
        body: 'Your first notification',
        data: { screen: 'Home' },
      },
    });
  };

  return (
    <View>
      <Text>Permission: {permissionStatus.granted ? '✅' : '❌'}</Text>
      <Button title="Send Notification" onPress={handlePress} />
    </View>
  );
}
```

### 3. Schedule a Notification

```tsx
import { useNotificationScheduler } from './features/notifications';

function ScheduleExample() {
  const { scheduleDaily } = useNotificationScheduler();

  const scheduleDailyReminder = async () => {
    await scheduleDaily(
      {
        title: 'Daily Reminder',
        body: 'Time to check your tasks!',
      },
      9, // 9 AM
      0 // 0 minutes
    );
  };

  return <Button title="Schedule Daily 9AM" onPress={scheduleDailyReminder} />;
}
```

---

## 💡 Core Concepts

### Notification Content

```typescript
interface NotificationContent {
  title: string; // Notification title
  body: string; // Notification body
  subtitle?: string; // iOS subtitle
  badge?: number; // Badge count
  sound?: string | boolean | null; // Sound (true = default, false/null = silent)
  data?: Record<string, any>; // Custom data payload
  categoryIdentifier?: string; // Category for actions
}
```

### Notification Triggers

```typescript
// Date trigger - fire at specific time
{
  type: 'date',
  date: new Date('2024-12-25T09:00:00'),
}

// Time interval - fire after X seconds
{
  type: 'timeInterval',
  seconds: 60,  // 1 minute
  repeats: false,
}

// Daily trigger - fire every day at specific time
{
  type: 'daily',
  hour: 9,
  minute: 0,
  repeats: true,
}

// Weekly trigger - fire every week on specific day
{
  type: 'weekly',
  weekday: 1,  // 1 = Sunday, 2 = Monday, etc.
  hour: 10,
  minute: 30,
  repeats: true,
}
```

### Notification Priorities

```typescript
enum NotificationPriority {
  MIN = 'min', // Lowest priority
  LOW = 'low', // Low priority
  DEFAULT = 'default', // Standard priority
  HIGH = 'high', // High priority (sound/vibration)
  MAX = 'max', // Maximum priority (heads-up)
}
```

### Notification Categories

```typescript
enum NotificationCategory {
  ALERT = 'alert',
  REMINDER = 'reminder',
  MESSAGE = 'message',
  SOCIAL = 'social',
  SYSTEM = 'system',
  PRODUCTIVITY = 'productivity',
  HEALTH = 'health',
  TASK = 'task',
  EVENT = 'event',
  // ... and more
}
```

---

## 📚 API Documentation

### Hooks

#### `useNotifications()`

Main hook for notification operations.

**Returns:**

```typescript
{
  // State
  isInitialized: boolean;
  isLoading: boolean;
  error: Error | null;
  badgeCount: number;
  permissionStatus: NotificationPermissionsStatus;
  lastNotification: Notification | null;

  // Operations
  sendNotification: (payload: NotificationPayload) => Promise<string>;
  scheduleNotification: (payload: NotificationPayload) => Promise<string>;
  cancelNotification: (id: string) => Promise<void>;
  cancelAllNotifications: () => Promise<void>;

  // Permissions
  requestPermissions: () => Promise<NotificationPermissionsStatus>;
  checkPermissions: () => Promise<NotificationPermissionsStatus>;

  // Badge
  setBadgeCount: (count: number) => Promise<void>;
  updateBadgeCount: (increment: number) => Promise<void>;
  clearBadge: () => Promise<void>;

  // History
  getNotificationHistory: (filter?: NotificationFilter) => Promise<NotificationHistoryEntry[]>;
  getScheduledNotifications: () => Promise<ScheduledNotification[]>;

  // Events
  addNotificationReceivedListener: (handler: NotificationReceivedHandler) => void;
  addNotificationResponseListener: (handler: NotificationResponseHandler) => void;
}
```

#### `useNotificationScheduler()`

Advanced scheduling operations.

**Returns:**

```typescript
{
  // Basic scheduling
  schedule: (payload: NotificationPayload) => Promise<string>;
  scheduleAt: (content: NotificationContent, date: Date) => Promise<string>;
  scheduleIn: (content: NotificationContent, seconds: number) => Promise<string>;

  // Recurring
  scheduleDaily: (content: NotificationContent, hour: number, minute: number) => Promise<string>;
  scheduleWeekly: (content: NotificationContent, weekday: number, hour: number, minute: number) =>
    Promise<string>;
  scheduleMonthly: (content: NotificationContent, day: number, hour: number, minute: number) =>
    Promise<string>;

  // Batch
  scheduleBatch: (notifications: NotificationPayload[]) => Promise<string[]>;

  // Management
  getScheduledNotifications: () => Promise<ScheduledNotification[]>;
  cancelScheduledNotification: (id: string) => Promise<void>;
  updateScheduledNotification: (id: string, payload: Partial<NotificationPayload>) => Promise<void>;

  // State
  isLoading: boolean;
  error: Error | null;
  scheduledCount: number;
}
```

#### `useNotificationPermissions()`

Permission management.

**Returns:**

```typescript
{
  // Status
  isGranted: boolean;
  isDenied: boolean;
  isUndetermined: boolean;
  canAskAgain: boolean;
  permissionStatus: NotificationPermissionsStatus;

  // Actions
  requestPermissions: () => Promise<NotificationPermissionsStatus>;
  checkPermissions: () => Promise<NotificationPermissionsStatus>;
  openSettings: () => Promise<void>;

  // Platform-specific
  iosPermissions: IOSPermissionStatus;
  androidPermissions: AndroidPermissionStatus;
}
```

### Core Services

#### `NotificationManager`

Singleton service for managing notifications.

```typescript
import NotificationManager from './features/notifications/core/NotificationManager';

// Get instance
const manager = NotificationManager.getInstance();

// Initialize
await manager.initialize();

// Send notification
const id = await manager.sendNotification(payload);

// Schedule notification
const scheduleId = await manager.scheduleNotification(payload);

// Cancel notifications
await manager.cancelNotification(id);
await manager.cancelAllNotifications();

// Badge management
await manager.setBadgeCount(5);
await manager.clearBadge();

// Get status
const isInitialized = manager.isInitialized();
```

#### `NotificationScheduler`

Advanced scheduling service.

```typescript
import NotificationScheduler from './features/notifications/core/NotificationScheduler';

// Schedule daily
await NotificationScheduler.scheduleDaily(content, 9, 0);

// Schedule weekly
await NotificationScheduler.scheduleWeekly(content, 1, 10, 0); // Every Monday 10:00 AM

// Get scheduled
const scheduled = await NotificationScheduler.getAllScheduled();

// Cancel scheduled
await NotificationScheduler.cancelScheduled(id);
```

#### `NotificationAnalytics`

Analytics and tracking.

```typescript
import NotificationAnalytics from './features/notifications/core/NotificationAnalytics';

// Track events
await NotificationAnalytics.trackNotificationSent(id, category, priority);
await NotificationAnalytics.trackNotificationDelivered(id);
await NotificationAnalytics.trackNotificationInteracted(id, action);

// Get analytics
const analytics = await NotificationAnalytics.getAnalytics();
console.log('Interaction rate:', analytics.interactionRate);

// Export data
const data = await NotificationAnalytics.exportAnalytics('json');
```

---

## 🔥 Advanced Usage

### Using Templates

```typescript
import { TemplateFactory, NOTIFICATION_TEMPLATES } from './features/notifications';

// Create from template
const notification = TemplateFactory.createFromTemplate(NOTIFICATION_TEMPLATES.TASK_REMINDER, {
  taskName: 'Review PR #123',
  dueTime: '3:00 PM',
});

await sendNotification(notification);

// Register custom template
TemplateFactory.registerTemplate({
  id: 'custom-reminder',
  name: 'Custom Reminder',
  category: NotificationCategory.REMINDER,
  content: {
    title: 'Reminder: {title}',
    body: '{message}',
  },
  priority: NotificationPriority.HIGH,
});

// Use custom template
const customNotif = TemplateFactory.createFromTemplate('custom-reminder', {
  title: 'Meeting',
  message: 'Team standup in 10 minutes',
});
```

### Event Handling

```typescript
import { useNotifications } from './features/notifications';

function MyComponent() {
  const { addNotificationReceivedListener, addNotificationResponseListener } = useNotifications();

  useEffect(() => {
    // Handle notification received (app in foreground)
    const unsubscribe1 = addNotificationReceivedListener((notification) => {
      console.log('Received:', notification.request.content.title);
      // Show in-app banner, update UI, etc.
    });

    // Handle notification tapped (user interaction)
    const unsubscribe2 = addNotificationResponseListener((response) => {
      const { notification, actionIdentifier } = response;
      const data = notification.request.content.data;

      // Navigate based on data
      if (data?.screen) {
        navigation.navigate(data.screen, data.params);
      }

      // Handle action
      if (actionIdentifier === 'reply') {
        // Open reply screen
      }
    });

    return () => {
      unsubscribe1();
      unsubscribe2();
    };
  }, []);

  return <View>{/* ... */}</View>;
}
```

### Complex Scheduling

```typescript
import { useNotificationScheduler } from './features/notifications';

function ComplexScheduling() {
  const { scheduleBatch, scheduleRecurring } = useNotificationScheduler();

  // Schedule multiple notifications
  const scheduleWeeklyMeetings = async () => {
    await scheduleBatch([
      {
        content: { title: 'Standup', body: 'Daily standup in 10 min' },
        trigger: { type: 'weekly', weekday: 1, hour: 9, minute: 50 },
      },
      {
        content: { title: 'Review', body: 'Code review session' },
        trigger: { type: 'weekly', weekday: 3, hour: 14, minute: 0 },
      },
      {
        content: { title: 'Retrospective', body: 'Sprint retrospective' },
        trigger: { type: 'weekly', weekday: 5, hour: 16, minute: 0 },
      },
    ]);
  };

  return <Button title="Schedule Meetings" onPress={scheduleWeeklyMeetings} />;
}
```

### Analytics Integration

```typescript
import { NotificationAnalytics } from './features/notifications';

// Track custom events
await NotificationAnalytics.trackCustomEvent('notification_snoozed', {
  notificationId: id,
  snoozeMinutes: 15,
});

// Get detailed analytics
const analytics = await NotificationAnalytics.getDetailedAnalytics({
  startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // Last 7 days
  endDate: new Date(),
});

console.log('Last 7 days:', {
  sent: analytics.totalSent,
  delivered: analytics.totalDelivered,
  interacted: analytics.totalInteracted,
  interactionRate: analytics.interactionRate,
  byCategory: analytics.byCategory,
});

// Export for analysis
const csvData = await NotificationAnalytics.exportAnalytics('csv');
```

---

## 🎨 Best Practices

### 1. Always Request Permissions Early

```tsx
function App() {
  const { requestPermissions } = useNotifications();

  useEffect(() => {
    requestPermissions();
  }, []);

  return <YourApp />;
}
```

### 2. Use Templates for Consistency

```tsx
// Define once
TemplateFactory.registerTemplate(TASK_REMINDER_TEMPLATE);

// Use everywhere
const notif = TemplateFactory.createFromTemplate('task-reminder', { taskName, dueTime });
```

### 3. Handle Permission Denial Gracefully

```tsx
const { permissionStatus, openSettings } = useNotificationPermissions();

if (permissionStatus.isDenied) {
  return (
    <View>
      <Text>Notifications are disabled</Text>
      <Button title="Open Settings" onPress={openSettings} />
    </View>
  );
}
```

### 4. Validate Before Scheduling

```tsx
import { validateNotificationTrigger } from './features/notifications';

const result = validateNotificationTrigger(trigger);
if (!result.valid) {
  console.error('Invalid trigger:', result.errors);
  return;
}

await scheduleNotification(payload);
```

### 5. Respect iOS 64 Notification Limit

The system automatically handles this, but you can check:

```tsx
const scheduled = await getScheduledNotifications();
if (scheduled.length >= 64) {
  console.warn('Approaching iOS notification limit');
  // Cancel old notifications or batch them
}
```

### 6. Use Appropriate Priorities

```tsx
// Critical alerts (time-sensitive)
priority: NotificationPriority.MAX;

// Important but not urgent
priority: NotificationPriority.HIGH;

// Informational
priority: NotificationPriority.DEFAULT;

// Low priority updates
priority: NotificationPriority.LOW;
```

### 7. Clean Up Cancelled Notifications

```tsx
// Cancel old notifications
const scheduled = await getScheduledNotifications();
const old = scheduled.filter((n) => n.scheduledAt < oldDate);
await Promise.all(old.map((n) => cancelNotification(n.id)));
```

---

## 🐛 Troubleshooting

### Notifications Not Appearing

**Check permissions:**

```tsx
const { permissionStatus } = useNotificationPermissions();
console.log('Granted:', permissionStatus.granted);
```

**Check notification settings:**

```tsx
const { canShowAlerts, canPlaySounds } = permissionStatus;
console.log('Can show alerts:', canShowAlerts);
console.log('Can play sounds:', canPlaySounds);
```

**Verify trigger:**

```tsx
const trigger = { type: 'date', date: myDate };
const validation = validateNotificationTrigger(trigger);
if (!validation.valid) {
  console.error('Errors:', validation.errors);
}
```

### Scheduled Notifications Not Firing

**Check exact alarm permission (Android 12+):**

```tsx
// Android 12+ requires special permission for exact alarms
// This is handled automatically, but verify in device settings
```

**Verify scheduled notifications:**

```tsx
const scheduled = await getScheduledNotifications();
console.log('Scheduled count:', scheduled.length);
scheduled.forEach((n) => {
  console.log(`ID: ${n.id}, Time: ${n.scheduledAt}`);
});
```

**Check timezone:**

```tsx
// Ensure dates are in correct timezone
const date = new Date();
console.log('Local:', date.toLocaleString());
console.log('ISO:', date.toISOString());
```

### Badge Not Updating

**iOS requires explicit permission:**

```tsx
const { ios } = permissionStatus;
console.log('Can set badges:', ios?.allowsBadge);
```

**Clear badge after viewing:**

```tsx
useEffect(() => {
  // Clear badge when app opens
  clearBadge();
}, []);
```

### Deep Links Not Working

**Verify data payload:**

```tsx
await sendNotification({
  content: {
    title: 'New Message',
    body: 'You have a new message',
    data: {
      screen: 'Messages',
      messageId: '123',
    },
  },
});
```

**Handle in listener:**

```tsx
addNotificationResponseListener((response) => {
  const { screen, messageId } = response.notification.request.content.data || {};
  if (screen) {
    navigation.navigate(screen, { messageId });
  }
});
```

---

## 🏗️ Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                      Application Layer                       │
│              (React Components & Screens)                     │
└───────────────────────────┬─────────────────────────────────┘
                            │
┌───────────────────────────┴─────────────────────────────────┐
│                   React Integration Layer                     │
│  ┌──────────────┬─────────────────┬─────────────────────┐  │
│  │    Hooks     │     Context     │      Templates       │  │
│  │              │                 │                       │  │
│  │ useNotific…  │ NotificationPr… │  TemplateFactory     │  │
│  │ useScheduler │                 │  TEMPLATES           │  │
│  │ usePermissi… │                 │                       │  │
│  └──────────────┴─────────────────┴─────────────────────┘  │
└───────────────────────────┬─────────────────────────────────┘
                            │
┌───────────────────────────┴─────────────────────────────────┐
│                      Core Services Layer                      │
│  ┌──────────────┬─────────────────┬─────────────────────┐  │
│  │  Manager     │   Scheduler     │    Permissions       │  │
│  │              │                 │                       │  │
│  │  Channels    │   Storage       │    Analytics         │  │
│  └──────────────┴─────────────────┴─────────────────────┘  │
└───────────────────────────┬─────────────────────────────────┘
                            │
┌───────────────────────────┴─────────────────────────────────┐
│                    Expo Notifications API                     │
│              (expo-notifications package)                     │
└───────────────────────────┬─────────────────────────────────┘
                            │
┌───────────────────────────┴─────────────────────────────────┐
│                  Native Platform APIs                         │
│              (iOS / Android Notification APIs)                │
└─────────────────────────────────────────────────────────────┘
```

### File Structure

```
features/notifications/
├── core/                          # Core services
│   ├── NotificationManager.ts     # Main manager (Singleton)
│   ├── NotificationScheduler.ts   # Scheduling logic
│   ├── NotificationChannels.ts    # Android channels
│   ├── NotificationPermissions.ts # Permission handling
│   ├── NotificationStorage.ts     # Persistence layer
│   └── NotificationAnalytics.ts   # Analytics tracking
│
├── hooks/                         # React hooks
│   ├── useNotifications.ts        # Main notification hook
│   ├── useNotificationScheduler.ts
│   └── useNotificationPermissions.ts
│
├── context/                       # React context
│   └── NotificationContext.tsx    # Provider & context
│
├── templates/                     # Notification templates
│   └── NotificationTemplates.ts   # Template factory
│
├── types/                         # TypeScript definitions
│   └── index.ts                   # All type definitions
│
├── utils/                         # Utilities
│   ├── helpers.ts                 # Helper functions
│   └── validators.ts              # Validation utilities
│
├── docs/                          # Documentation
│   ├── API_REFERENCE.md           # Complete API docs
│   └── INTEGRATION_GUIDE.md       # Integration guide
│
├── index.ts                       # Main export file
└── README.md                      # This file
```

---

## 📖 Additional Resources

- [**API Reference**](./docs/API_REFERENCE.md) - Complete API documentation
- [**Integration Guide**](./docs/INTEGRATION_GUIDE.md) - Step-by-step integration
- [**Expo Notifications**](https://docs.expo.dev/versions/latest/sdk/notifications/) - Official Expo docs

---

## 📝 License

MIT

---

## 🤝 Support

For questions, issues, or feature requests:

- Check the [Troubleshooting](#troubleshooting) section
- Review the [API Reference](./docs/API_REFERENCE.md)
- File an issue on GitHub
- Contact the development team

---

**Built with ❤️ using Expo Notifications**
