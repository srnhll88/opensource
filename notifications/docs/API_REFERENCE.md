# Notification System API Reference

Complete API documentation for all notification system methods, hooks, types, and utilities.

## Table of Contents

- [Core Services](#core-services)
  - [NotificationService](#notificationservice)
  - [NotificationScheduler](#notificationscheduler)
  - [NotificationTemplateManager](#notificationtemplatemanager)
  - [NotificationAnalytics](#notificationanalytics)
- [React Hooks](#react-hooks)
  - [useNotifications](#usenotifications)
  - [useNotificationScheduler](#usenotificationscheduler)
  - [useNotificationTemplates](#usenotificationtemplates)
  - [useNotificationHandlers](#usenotificationhandlers)
  - [useNotificationPermissions](#usenotificationpermissions)
  - [useNotificationAnalytics](#usenotificationanalytics)
- [Types and Interfaces](#types-and-interfaces)
  - [Core Types](#core-types)
  - [Trigger Types](#trigger-types)
  - [Configuration Types](#configuration-types)
  - [Handler Types](#handler-types)
  - [Analytics Types](#analytics-types)
- [Template System](#template-system)
  - [Template Definition](#template-definition)
  - [Template Variables](#template-variables)
  - [Template Registry](#template-registry)
- [Utility Functions](#utility-functions)
  - [Formatters](#formatters)
  - [Validators](#validators)
  - [Helpers](#helpers)
- [Constants and Enums](#constants-and-enums)

## Core Services

### NotificationService

The main service for handling all notification operations.

#### Constructor

```typescript
constructor(config?: NotificationConfig)
```

**Parameters:**

- `config` (optional): Initial configuration object

**Example:**

```typescript
const notificationService = new NotificationService({
  defaultChannel: 'general',
  requestPermissionOnMount: true,
});
```

#### Methods

##### sendNotification

Sends an immediate notification.

```typescript
sendNotification(request: NotificationRequest): Promise<string>
```

**Parameters:**

- `request`: Notification request object

**Returns:**

- Promise resolving to notification ID

**Example:**

```typescript
const notificationId = await notificationService.sendNotification({
  title: 'Hello',
  body: 'This is a notification',
  data: { userId: '123' },
});
```

##### scheduleNotification

Schedules a notification for future delivery.

```typescript
scheduleNotification(request: NotificationScheduleRequest): Promise<string>
```

**Parameters:**

- `request`: Schedule request with trigger

**Returns:**

- Promise resolving to scheduled notification ID

**Example:**

```typescript
const id = await notificationService.scheduleNotification({
  title: 'Reminder',
  body: "Don't forget!",
  trigger: {
    type: 'date',
    date: '2024-12-01T10:00:00Z',
  },
});
```

##### cancelNotification

Cancels a pending or displayed notification.

```typescript
cancelNotification(notificationId: string): Promise<void>
```

**Parameters:**

- `notificationId`: ID of notification to cancel

**Example:**

```typescript
await notificationService.cancelNotification('notification_123');
```

##### cancelAllNotifications

Cancels all notifications.

```typescript
cancelAllNotifications(): Promise<void>
```

**Example:**

```typescript
await notificationService.cancelAllNotifications();
```

##### getScheduledNotifications

Gets all scheduled notifications.

```typescript
getScheduledNotifications(): Promise<NotificationSchedule[]>
```

**Returns:**

- Array of scheduled notifications

**Example:**

```typescript
const scheduled = await notificationService.getScheduledNotifications();
scheduled.forEach((notification) => {
  console.log(notification.id, notification.trigger);
});
```

##### getDisplayedNotifications

Gets currently displayed notifications.

```typescript
getDisplayedNotifications(): Promise<NotificationDisplay[]>
```

**Returns:**

- Array of displayed notifications

**Example:**

```typescript
const displayed = await notificationService.getDisplayedNotifications();
```

##### updateNotification

Updates an existing notification.

```typescript
updateNotification(
  notificationId: string,
  updates: Partial<NotificationRequest>
): Promise<void>
```

**Parameters:**

- `notificationId`: ID of notification to update
- `updates`: Partial notification object with updates

**Example:**

```typescript
await notificationService.updateNotification('notification_123', {
  body: 'Updated message',
});
```

##### setBadgeCount

Sets the application badge count.

```typescript
setBadgeCount(count: number): Promise<void>
```

**Parameters:**

- `count`: Badge count (0 to clear)

**Example:**

```typescript
await notificationService.setBadgeCount(5);
```

##### getBadgeCount

Gets the current badge count.

```typescript
getBadgeCount(): Promise<number>
```

**Returns:**

- Current badge count

**Example:**

```typescript
const count = await notificationService.getBadgeCount();
```

##### requestPermissions

Requests notification permissions.

```typescript
requestPermissions(options?: PermissionOptions): Promise<PermissionStatus>
```

**Parameters:**

- `options` (optional): Permission request options

**Returns:**

- Permission status

**Example:**

```typescript
const status = await notificationService.requestPermissions({
  alert: true,
  badge: true,
  sound: true,
});
```

##### checkPermissions

Checks current permission status.

```typescript
checkPermissions(): Promise<PermissionStatus>
```

**Returns:**

- Current permission status

**Example:**

```typescript
const status = await notificationService.checkPermissions();
if (status !== 'granted') {
  // Request permissions
}
```

### NotificationScheduler

Handles scheduling and managing timed notifications.

#### Methods

##### schedule

Schedules a single notification.

```typescript
schedule(request: ScheduleRequest): Promise<string>
```

**Parameters:**

- `request`: Schedule request with trigger

**Returns:**

- Scheduled notification ID

**Example:**

```typescript
const id = await scheduler.schedule({
  notification: {
    title: 'Daily Reminder',
    body: 'Time for your daily task',
  },
  trigger: {
    type: 'daily',
    hour: 9,
    minute: 0,
  },
});
```

##### scheduleMultiple

Schedules multiple notifications at once.

```typescript
scheduleMultiple(requests: ScheduleRequest[]): Promise<string[]>
```

**Parameters:**

- `requests`: Array of schedule requests

**Returns:**

- Array of scheduled notification IDs

**Example:**

```typescript
const ids = await scheduler.scheduleMultiple([
  {
    notification: { title: 'Morning', body: 'Good morning!' },
    trigger: { type: 'daily', hour: 8, minute: 0 },
  },
  {
    notification: { title: 'Evening', body: 'Good evening!' },
    trigger: { type: 'daily', hour: 20, minute: 0 },
  },
]);
```

##### scheduleSeries

Schedules a series of notifications with intervals.

```typescript
scheduleSeries(options: SeriesOptions): Promise<string[]>
```

**Parameters:**

- `options`: Series configuration

**Returns:**

- Array of scheduled notification IDs

**Example:**

```typescript
const ids = await scheduler.scheduleSeries({
  baseNotification: {
    title: 'Water Reminder',
    body: 'Time to drink water!',
  },
  interval: 2 * 60 * 60 * 1000, // 2 hours
  count: 5,
  startTime: new Date(),
});
```

##### reschedule

Reschedules an existing notification.

```typescript
reschedule(
  notificationId: string,
  newTrigger: NotificationTrigger
): Promise<void>
```

**Parameters:**

- `notificationId`: ID of notification to reschedule
- `newTrigger`: New trigger configuration

**Example:**

```typescript
await scheduler.reschedule('notification_123', {
  type: 'date',
  date: '2024-12-02T10:00:00Z',
});
```

##### getNextTriggerTime

Gets the next trigger time for a scheduled notification.

```typescript
getNextTriggerTime(notificationId: string): Promise<Date | null>
```

**Parameters:**

- `notificationId`: ID of scheduled notification

**Returns:**

- Next trigger date or null

**Example:**

```typescript
const nextTime = await scheduler.getNextTriggerTime('notification_123');
```

##### cancelScheduled

Cancels a scheduled notification.

```typescript
cancelScheduled(notificationId: string): Promise<void>
```

**Parameters:**

- `notificationId`: ID to cancel

**Example:**

```typescript
await scheduler.cancelScheduled('notification_123');
```

##### cancelAllScheduled

Cancels all scheduled notifications.

```typescript
cancelAllScheduled(): Promise<void>
```

**Example:**

```typescript
await scheduler.cancelAllScheduled();
```

### NotificationTemplateManager

Manages notification templates for reusable configurations.

#### Methods

##### registerTemplate

Registers a new notification template.

```typescript
registerTemplate(
  templateId: string,
  template: NotificationTemplate
): void
```

**Parameters:**

- `templateId`: Unique template identifier
- `template`: Template configuration

**Example:**

```typescript
templateManager.registerTemplate('task-reminder', {
  title: 'Task: {taskName}',
  body: 'Due in {timeLeft}',
  priority: 'high',
  actions: [{ id: 'complete', title: 'Complete' }],
});
```

##### getTemplate

Gets a registered template.

```typescript
getTemplate(templateId: string): NotificationTemplate | null
```

**Parameters:**

- `templateId`: Template identifier

**Returns:**

- Template or null if not found

**Example:**

```typescript
const template = templateManager.getTemplate('task-reminder');
```

##### sendFromTemplate

Sends a notification using a template.

```typescript
sendFromTemplate(
  templateId: string,
  variables: Record<string, any>,
  overrides?: Partial<NotificationRequest>
): Promise<string>
```

**Parameters:**

- `templateId`: Template identifier
- `variables`: Template variable values
- `overrides` (optional): Override template properties

**Returns:**

- Notification ID

**Example:**

```typescript
const id = await templateManager.sendFromTemplate(
  'task-reminder',
  {
    taskName: 'Review PR',
    timeLeft: '30 minutes',
  },
  {
    data: { taskId: '123' },
  }
);
```

##### scheduleFromTemplate

Schedules a notification using a template.

```typescript
scheduleFromTemplate(
  templateId: string,
  variables: Record<string, any>,
  trigger: NotificationTrigger,
  overrides?: Partial<NotificationRequest>
): Promise<string>
```

**Parameters:**

- `templateId`: Template identifier
- `variables`: Template variable values
- `trigger`: Schedule trigger
- `overrides` (optional): Override template properties

**Returns:**

- Scheduled notification ID

**Example:**

```typescript
const id = await templateManager.scheduleFromTemplate(
  'event-reminder',
  {
    eventName: 'Team Meeting',
    location: 'Conference Room A',
  },
  {
    type: 'date',
    date: '2024-12-01T14:00:00Z',
  }
);
```

##### updateTemplate

Updates an existing template.

```typescript
updateTemplate(
  templateId: string,
  updates: Partial<NotificationTemplate>
): void
```

**Parameters:**

- `templateId`: Template identifier
- `updates`: Partial template updates

**Example:**

```typescript
templateManager.updateTemplate('task-reminder', {
  sound: 'new_sound.mp3',
});
```

##### deleteTemplate

Deletes a template.

```typescript
deleteTemplate(templateId: string): void
```

**Parameters:**

- `templateId`: Template identifier

**Example:**

```typescript
templateManager.deleteTemplate('old-template');
```

##### listTemplates

Lists all registered templates.

```typescript
listTemplates(): TemplateInfo[]
```

**Returns:**

- Array of template information

**Example:**

```typescript
const templates = templateManager.listTemplates();
templates.forEach((template) => {
  console.log(template.id, template.name);
});
```

### NotificationAnalytics

Tracks and analyzes notification metrics.

#### Methods

##### trackSent

Tracks a notification being sent.

```typescript
trackSent(
  notificationId: string,
  metadata?: Record<string, any>
): void
```

**Parameters:**

- `notificationId`: Notification ID
- `metadata` (optional): Additional tracking data

**Example:**

```typescript
analytics.trackSent('notification_123', {
  category: 'task',
  userId: 'user_456',
});
```

##### trackOpened

Tracks a notification being opened.

```typescript
trackOpened(
  notificationId: string,
  metadata?: Record<string, any>
): void
```

**Parameters:**

- `notificationId`: Notification ID
- `metadata` (optional): Additional tracking data

**Example:**

```typescript
analytics.trackOpened('notification_123', {
  timeToOpen: 5000,
});
```

##### trackDismissed

Tracks a notification being dismissed.

```typescript
trackDismissed(
  notificationId: string,
  metadata?: Record<string, any>
): void
```

**Parameters:**

- `notificationId`: Notification ID
- `metadata` (optional): Additional tracking data

**Example:**

```typescript
analytics.trackDismissed('notification_123');
```

##### trackActionTaken

Tracks an action being taken on a notification.

```typescript
trackActionTaken(
  notificationId: string,
  actionId: string,
  metadata?: Record<string, any>
): void
```

**Parameters:**

- `notificationId`: Notification ID
- `actionId`: Action identifier
- `metadata` (optional): Additional tracking data

**Example:**

```typescript
analytics.trackActionTaken('notification_123', 'complete', {
  responseTime: 3000,
});
```

##### getStats

Gets notification statistics for a time period.

```typescript
getStats(options: StatsOptions): Promise<NotificationStats>
```

**Parameters:**

- `options`: Statistics query options

**Returns:**

- Notification statistics

**Example:**

```typescript
const stats = await analytics.getStats({
  startDate: new Date('2024-01-01'),
  endDate: new Date('2024-01-31'),
  groupBy: 'category',
});
```

##### getEngagementRate

Gets the engagement rate for notifications.

```typescript
getEngagementRate(
  period: 'day' | 'week' | 'month' | 'all'
): Promise<number>
```

**Parameters:**

- `period`: Time period for calculation

**Returns:**

- Engagement rate percentage

**Example:**

```typescript
const rate = await analytics.getEngagementRate('month');
console.log(`Monthly engagement: ${rate}%`);
```

## React Hooks

### useNotifications

Main hook for notification functionality.

```typescript
function useNotifications(): NotificationHookReturn;
```

**Returns:**

```typescript
interface NotificationHookReturn {
  // State
  permissionStatus: PermissionStatus;
  isInitialized: boolean;
  error: Error | null;

  // Methods
  sendNotification: (request: NotificationRequest) => Promise<string>;
  cancelNotification: (id: string) => Promise<void>;
  cancelAllNotifications: () => Promise<void>;
  requestPermissions: () => Promise<PermissionStatus>;
  checkPermissions: () => Promise<PermissionStatus>;
  setBadgeCount: (count: number) => Promise<void>;
  getBadgeCount: () => Promise<number>;
}
```

**Example:**

```typescript
function MyComponent() {
  const {
    sendNotification,
    permissionStatus,
    requestPermissions
  } = useNotifications();

  const handleSend = async () => {
    if (permissionStatus !== 'granted') {
      await requestPermissions();
    }

    await sendNotification({
      title: 'Hello',
      body: 'Notification from hook'
    });
  };

  return <Button onPress={handleSend} title="Send" />;
}
```

### useNotificationScheduler

Hook for scheduling notifications.

```typescript
function useNotificationScheduler(): SchedulerHookReturn;
```

**Returns:**

```typescript
interface SchedulerHookReturn {
  scheduleNotification: (request: ScheduleRequest) => Promise<string>;
  scheduleMultiple: (requests: ScheduleRequest[]) => Promise<string[]>;
  scheduleSeries: (options: SeriesOptions) => Promise<string[]>;
  cancelScheduled: (id: string) => Promise<void>;
  cancelAllScheduled: () => Promise<void>;
  getScheduledNotifications: () => Promise<NotificationSchedule[]>;
  reschedule: (id: string, trigger: NotificationTrigger) => Promise<void>;
}
```

**Example:**

```typescript
function SchedulerComponent() {
  const {
    scheduleNotification,
    getScheduledNotifications
  } = useNotificationScheduler();

  const scheduleDaily = async () => {
    await scheduleNotification({
      notification: {
        title: 'Daily Reminder',
        body: 'Don\'t forget your tasks!'
      },
      trigger: {
        type: 'daily',
        hour: 9,
        minute: 0
      }
    });
  };

  return <Button onPress={scheduleDaily} title="Schedule Daily" />;
}
```

### useNotificationTemplates

Hook for template management.

```typescript
function useNotificationTemplates(): TemplateHookReturn;
```

**Returns:**

```typescript
interface TemplateHookReturn {
  registerTemplate: (id: string, template: NotificationTemplate) => void;
  getTemplate: (id: string) => NotificationTemplate | null;
  sendFromTemplate: (id: string, variables: Record<string, any>) => Promise<string>;
  scheduleFromTemplate: (
    id: string,
    variables: Record<string, any>,
    trigger: NotificationTrigger
  ) => Promise<string>;
  updateTemplate: (id: string, updates: Partial<NotificationTemplate>) => void;
  deleteTemplate: (id: string) => void;
  listTemplates: () => TemplateInfo[];
}
```

**Example:**

```typescript
function TemplateComponent() {
  const {
    registerTemplate,
    sendFromTemplate
  } = useNotificationTemplates();

  useEffect(() => {
    registerTemplate('welcome', {
      title: 'Welcome {name}!',
      body: 'Thanks for joining'
    });
  }, []);

  const sendWelcome = () => {
    sendFromTemplate('welcome', { name: 'John' });
  };

  return <Button onPress={sendWelcome} title="Send Welcome" />;
}
```

### useNotificationHandlers

Hook for handling notification events.

```typescript
function useNotificationHandlers(handlers: NotificationHandlers): void;
```

**Parameters:**

```typescript
interface NotificationHandlers {
  onNotificationReceived?: (notification: NotificationResponse) => void;
  onNotificationOpened?: (notification: NotificationResponse) => void;
  onActionPressed?: (notification: NotificationResponse, actionId: string) => void;
  onNotificationDismissed?: (notification: NotificationResponse) => void;
  onRegistrationError?: (error: Error) => void;
}
```

**Example:**

```typescript
function HandlerComponent() {
  const navigation = useNavigation();

  useNotificationHandlers({
    onNotificationReceived: (notification) => {
      console.log('Received:', notification);
    },

    onNotificationOpened: (notification) => {
      if (notification.data?.screen) {
        navigation.navigate(notification.data.screen);
      }
    },

    onActionPressed: (notification, actionId) => {
      if (actionId === 'reply') {
        // Handle reply action
      }
    }
  });

  return <View />;
}
```

### useNotificationPermissions

Hook for managing permissions.

```typescript
function useNotificationPermissions(): PermissionHookReturn;
```

**Returns:**

```typescript
interface PermissionHookReturn {
  status: PermissionStatus;
  isChecking: boolean;
  request: () => Promise<PermissionStatus>;
  check: () => Promise<PermissionStatus>;
  openSettings: () => void;
  canRequestPermission: boolean;
}
```

**Example:**

```typescript
function PermissionComponent() {
  const {
    status,
    request,
    openSettings,
    canRequestPermission
  } = useNotificationPermissions();

  const handlePermission = async () => {
    if (canRequestPermission) {
      await request();
    } else {
      openSettings();
    }
  };

  return (
    <View>
      <Text>Status: {status}</Text>
      <Button
        onPress={handlePermission}
        title={canRequestPermission ? 'Request' : 'Open Settings'}
      />
    </View>
  );
}
```

### useNotificationAnalytics

Hook for analytics tracking.

```typescript
function useNotificationAnalytics(): AnalyticsHookReturn;
```

**Returns:**

```typescript
interface AnalyticsHookReturn {
  trackSent: (id: string, metadata?: any) => void;
  trackOpened: (id: string, metadata?: any) => void;
  trackDismissed: (id: string, metadata?: any) => void;
  trackActionTaken: (id: string, actionId: string, metadata?: any) => void;
  getStats: (options: StatsOptions) => Promise<NotificationStats>;
  getEngagementRate: (period: string) => Promise<number>;
  clearAnalytics: () => Promise<void>;
}
```

**Example:**

```typescript
function AnalyticsComponent() {
  const {
    trackSent,
    trackOpened,
    getStats
  } = useNotificationAnalytics();

  const sendTrackedNotification = async () => {
    const id = await sendNotification({
      title: 'Tracked',
      body: 'This is tracked'
    });

    trackSent(id, { category: 'test' });
  };

  const showStats = async () => {
    const stats = await getStats({
      startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      endDate: new Date()
    });
    console.log('Weekly stats:', stats);
  };

  return (
    <View>
      <Button onPress={sendTrackedNotification} title="Send Tracked" />
      <Button onPress={showStats} title="Show Stats" />
    </View>
  );
}
```

## Types and Interfaces

### Core Types

#### NotificationRequest

```typescript
interface NotificationRequest {
  // Required
  title: string;
  body: string;

  // Optional
  id?: string;
  subtitle?: string;
  badge?: number;
  sound?: string | boolean;
  vibration?: boolean | number[];
  silent?: boolean;

  // Behavior
  priority?: NotificationPriority;
  visibility?: NotificationVisibility;
  importance?: number;
  autoCancel?: boolean;
  ongoing?: boolean;
  onlyAlertOnce?: boolean;

  // Content
  largeIcon?: string;
  smallIcon?: string;
  color?: string;
  picture?: string;
  bigText?: string;

  // Actions
  actions?: NotificationAction[];
  category?: string;

  // Data
  data?: Record<string, any>;
  userInfo?: Record<string, any>;

  // Platform specific
  android?: AndroidNotificationOptions;
  ios?: IOSNotificationOptions;
}
```

#### NotificationResponse

```typescript
interface NotificationResponse {
  id: string;
  title?: string;
  body?: string;
  data?: Record<string, any>;
  userInfo?: Record<string, any>;
  action?: string;
  foreground: boolean;
  userInteraction: boolean;
  finish: (result: string) => void;
}
```

#### NotificationSchedule

```typescript
interface NotificationSchedule {
  id: string;
  notification: NotificationRequest;
  trigger: NotificationTrigger;
  status: 'pending' | 'delivered' | 'failed';
  scheduledTime?: Date;
  nextTriggerTime?: Date;
}
```

#### NotificationAction

```typescript
interface NotificationAction {
  id: string;
  title: string;
  options?: {
    foreground?: boolean;
    destructive?: boolean;
    authentication?: boolean;
  };
  input?: {
    allowFreeFormInput?: boolean;
    placeholder?: string;
    buttonTitle?: string;
  };
}
```

#### NotificationChannel

```typescript
interface NotificationChannel {
  id: string;
  name: string;
  description?: string;
  importance: 1 | 2 | 3 | 4 | 5;
  sound?: string;
  vibration?: boolean | number[];
  lights?: boolean;
  lightColor?: string;
  showBadge?: boolean;
  bypassDnd?: boolean;
  lockscreenVisibility?: number;
  group?: string;
}
```

### Trigger Types

#### NotificationTrigger

```typescript
type NotificationTrigger =
  | DateTrigger
  | TimeIntervalTrigger
  | DailyTrigger
  | WeeklyTrigger
  | MonthlyTrigger
  | YearlyTrigger
  | CalendarTrigger
  | LocationTrigger;
```

#### DateTrigger

```typescript
interface DateTrigger {
  type: 'date';
  date: string | Date;
  repeats?: boolean;
}
```

#### TimeIntervalTrigger

```typescript
interface TimeIntervalTrigger {
  type: 'timeInterval';
  seconds: number;
  repeats?: boolean;
}
```

#### DailyTrigger

```typescript
interface DailyTrigger {
  type: 'daily';
  hour: number;
  minute: number;
  repeats?: boolean;
}
```

#### WeeklyTrigger

```typescript
interface WeeklyTrigger {
  type: 'weekly';
  weekday: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  hour: number;
  minute: number;
  repeats?: boolean;
}
```

#### MonthlyTrigger

```typescript
interface MonthlyTrigger {
  type: 'monthly';
  day: number;
  hour: number;
  minute: number;
  repeats?: boolean;
}
```

#### YearlyTrigger

```typescript
interface YearlyTrigger {
  type: 'yearly';
  month: number;
  day: number;
  hour: number;
  minute: number;
  repeats?: boolean;
}
```

#### CalendarTrigger

```typescript
interface CalendarTrigger {
  type: 'calendar';
  year?: number;
  month?: number;
  day?: number;
  hour?: number;
  minute?: number;
  second?: number;
  weekday?: number;
  repeats?: boolean;
}
```

#### LocationTrigger

```typescript
interface LocationTrigger {
  type: 'location';
  latitude: number;
  longitude: number;
  radius: number;
  notifyOnEntry?: boolean;
  notifyOnExit?: boolean;
  repeats?: boolean;
}
```

### Configuration Types

#### NotificationConfig

```typescript
interface NotificationConfig {
  // General
  defaultChannel?: string;
  requestPermissionOnMount?: boolean;
  showInForeground?: boolean;
  popInitialNotification?: boolean;

  // Permissions
  permissions?: {
    ios?: IOSPermissionOptions;
    android?: AndroidPermissionOptions;
  };

  // Channels
  channels?: NotificationChannel[];

  // Defaults
  defaults?: Partial<NotificationRequest>;

  // Sound
  sounds?: Record<string, string>;

  // Templates
  templates?: Record<string, NotificationTemplate>;

  // Analytics
  analytics?: {
    enabled?: boolean;
    trackingEvents?: string[];
    retentionDays?: number;
  };

  // Handlers
  onNotificationReceived?: (notification: NotificationResponse) => void;
  onNotificationOpened?: (notification: NotificationResponse) => void;
  onPermissionDenied?: () => void;
  onError?: (error: Error) => void;

  // Development
  debug?: boolean;
  mockNotifications?: boolean;
}
```

#### PermissionOptions

```typescript
interface PermissionOptions {
  alert?: boolean;
  badge?: boolean;
  sound?: boolean;
  provisional?: boolean;
  criticalAlert?: boolean;
  carPlay?: boolean;
  announcement?: boolean;
}
```

#### PermissionStatus

```typescript
type PermissionStatus = 'granted' | 'denied' | 'notDetermined' | 'provisional';
```

### Handler Types

#### NotificationHandler

```typescript
type NotificationHandler = (notification: NotificationResponse) => void;
```

#### NotificationListener

```typescript
interface NotificationListener {
  remove: () => void;
}
```

#### NotificationResponseHandler

```typescript
type NotificationResponseHandler = (
  notification: NotificationResponse,
  completion: () => void
) => void;
```

#### NotificationErrorHandler

```typescript
type NotificationErrorHandler = (error: NotificationError) => void;
```

### Analytics Types

#### NotificationStats

```typescript
interface NotificationStats {
  totalSent: number;
  totalOpened: number;
  totalDismissed: number;
  totalFailed: number;
  openRate: number;
  dismissRate: number;
  actionRate: number;
  averageTimeToOpen: number;
  byCategory?: Record<string, CategoryStats>;
  byDay?: Record<string, DayStats>;
}
```

#### CategoryStats

```typescript
interface CategoryStats {
  sent: number;
  opened: number;
  dismissed: number;
  actions: Record<string, number>;
}
```

#### StatsOptions

```typescript
interface StatsOptions {
  startDate: Date;
  endDate: Date;
  groupBy?: 'day' | 'week' | 'month' | 'category';
  categories?: string[];
}
```

## Template System

### Template Definition

#### NotificationTemplate

```typescript
interface NotificationTemplate {
  // Content
  title: string;
  body: string;
  subtitle?: string;

  // Style
  priority?: NotificationPriority;
  category?: string;
  sound?: string;
  badge?: number;

  // Actions
  actions?: NotificationAction[];

  // Data
  defaultData?: Record<string, any>;

  // Platform specific
  android?: Partial<AndroidNotificationOptions>;
  ios?: Partial<IOSNotificationOptions>;

  // Metadata
  description?: string;
  tags?: string[];
}
```

### Template Variables

Templates support variable substitution using `{variableName}` syntax.

**Example:**

```typescript
const template: NotificationTemplate = {
  title: 'Hello {userName}!',
  body: 'You have {count} new messages from {senderName}',
};

// Usage
sendFromTemplate('greeting', {
  userName: 'John',
  count: 5,
  senderName: 'Jane',
});
// Results in: "Hello John!" / "You have 5 new messages from Jane"
```

### Template Registry

#### TemplateRegistry

```typescript
class TemplateRegistry {
  register(id: string, template: NotificationTemplate): void;
  get(id: string): NotificationTemplate | null;
  update(id: string, updates: Partial<NotificationTemplate>): void;
  delete(id: string): void;
  list(): TemplateInfo[];
  clear(): void;
}
```

#### TemplateInfo

```typescript
interface TemplateInfo {
  id: string;
  name: string;
  description?: string;
  tags?: string[];
  createdAt: Date;
  updatedAt: Date;
}
```

## Utility Functions

### Formatters

#### formatNotificationTime

Formats a date for notification display.

```typescript
function formatNotificationTime(date: Date): string;
```

**Example:**

```typescript
const formatted = formatNotificationTime(new Date());
// "2:30 PM" or "14:30" depending on locale
```

#### formatRelativeTime

Formats a relative time string.

```typescript
function formatRelativeTime(date: Date): string;
```

**Example:**

```typescript
const formatted = formatRelativeTime(futureDate);
// "in 5 minutes", "in 2 hours", "tomorrow", etc.
```

#### interpolateTemplate

Interpolates variables in a template string.

```typescript
function interpolateTemplate(template: string, variables: Record<string, any>): string;
```

**Example:**

```typescript
const result = interpolateTemplate('Hello {name}, you have {count} messages', {
  name: 'John',
  count: 3,
});
// "Hello John, you have 3 messages"
```

### Validators

#### validateNotificationRequest

Validates a notification request.

```typescript
function validateNotificationRequest(request: NotificationRequest): ValidationResult;
```

**Example:**

```typescript
const result = validateNotificationRequest({
  title: '',
  body: 'Message',
});
// { valid: false, errors: ['Title is required'] }
```

#### validateTrigger

Validates a notification trigger.

```typescript
function validateTrigger(trigger: NotificationTrigger): ValidationResult;
```

**Example:**

```typescript
const result = validateTrigger({
  type: 'daily',
  hour: 25,
  minute: 0,
});
// { valid: false, errors: ['Hour must be between 0-23'] }
```

#### validateChannel

Validates a notification channel.

```typescript
function validateChannel(channel: NotificationChannel): ValidationResult;
```

**Example:**

```typescript
const result = validateChannel({
  id: 'test',
  name: 'Test Channel',
  importance: 6,
});
// { valid: false, errors: ['Importance must be between 1-5'] }
```

### Helpers

#### generateNotificationId

Generates a unique notification ID.

```typescript
function generateNotificationId(): string;
```

**Example:**

```typescript
const id = generateNotificationId();
// "notif_1234567890_abcd"
```

#### parseScheduleExpression

Parses a cron-like schedule expression.

```typescript
function parseScheduleExpression(expression: string): NotificationTrigger;
```

**Example:**

```typescript
const trigger = parseScheduleExpression('0 9 * * MON-FRI');
// Daily trigger for weekdays at 9 AM
```

#### mergeNotificationData

Merges notification data with defaults.

```typescript
function mergeNotificationData(
  notification: Partial<NotificationRequest>,
  defaults: Partial<NotificationRequest>
): NotificationRequest;
```

**Example:**

```typescript
const merged = mergeNotificationData(
  { title: 'Custom Title' },
  { title: 'Default', body: 'Default Body', priority: 'high' }
);
// { title: 'Custom Title', body: 'Default Body', priority: 'high' }
```

#### isNotificationScheduled

Checks if a notification is scheduled.

```typescript
function isNotificationScheduled(notificationId: string): Promise<boolean>;
```

**Example:**

```typescript
const isScheduled = await isNotificationScheduled('notif_123');
```

#### getDeviceNotificationSettings

Gets device-specific notification settings.

```typescript
function getDeviceNotificationSettings(): Promise<DeviceSettings>;
```

**Example:**

```typescript
const settings = await getDeviceNotificationSettings();
console.log('Sound enabled:', settings.soundEnabled);
console.log('Badge enabled:', settings.badgeEnabled);
```

## Constants and Enums

### NotificationPriority

```typescript
enum NotificationPriority {
  MIN = 'min',
  LOW = 'low',
  DEFAULT = 'default',
  HIGH = 'high',
  MAX = 'max',
}
```

### NotificationCategory

```typescript
enum NotificationCategory {
  ALARM = 'alarm',
  CALL = 'call',
  EMAIL = 'email',
  ERROR = 'error',
  EVENT = 'event',
  MESSAGE = 'message',
  PROGRESS = 'progress',
  PROMO = 'promo',
  RECOMMENDATION = 'recommendation',
  REMINDER = 'reminder',
  SERVICE = 'service',
  SOCIAL = 'social',
  STATUS = 'status',
  SYSTEM = 'system',
  TRANSPORT = 'transport',
}
```

### NotificationVisibility

```typescript
enum NotificationVisibility {
  PRIVATE = 'private',
  PUBLIC = 'public',
  SECRET = 'secret',
}
```

### RepeatInterval

```typescript
enum RepeatInterval {
  MINUTE = 'minute',
  HOUR = 'hour',
  DAY = 'day',
  WEEK = 'week',
  MONTH = 'month',
  YEAR = 'year',
}
```

### ChannelImportance

```typescript
enum ChannelImportance {
  NONE = 0,
  MIN = 1,
  LOW = 2,
  DEFAULT = 3,
  HIGH = 4,
  MAX = 5,
}
```

### AndroidNotificationPriority

```typescript
enum AndroidNotificationPriority {
  MIN = -2,
  LOW = -1,
  DEFAULT = 0,
  HIGH = 1,
  MAX = 2,
}
```

### NotificationStatus

```typescript
enum NotificationStatus {
  PENDING = 'pending',
  DELIVERED = 'delivered',
  OPENED = 'opened',
  DISMISSED = 'dismissed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}
```

### Default Values

```typescript
const NOTIFICATION_DEFAULTS = {
  priority: NotificationPriority.DEFAULT,
  visibility: NotificationVisibility.PRIVATE,
  autoCancel: true,
  showInForeground: true,
  importance: 3,
  sound: 'default',
  vibration: true,
};

const CHANNEL_DEFAULTS = {
  importance: ChannelImportance.DEFAULT,
  showBadge: true,
  lights: false,
  vibration: true,
};

const SCHEDULE_DEFAULTS = {
  repeats: false,
  allowWhileIdle: true,
  exactTime: true,
};
```

## Error Handling

### NotificationError

```typescript
class NotificationError extends Error {
  code: string;
  details?: any;

  constructor(message: string, code: string, details?: any) {
    super(message);
    this.code = code;
    this.details = details;
  }
}
```

### Error Codes

```typescript
enum NotificationErrorCode {
  PERMISSION_DENIED = 'PERMISSION_DENIED',
  INVALID_REQUEST = 'INVALID_REQUEST',
  CHANNEL_NOT_FOUND = 'CHANNEL_NOT_FOUND',
  TEMPLATE_NOT_FOUND = 'TEMPLATE_NOT_FOUND',
  SCHEDULE_FAILED = 'SCHEDULE_FAILED',
  NOTIFICATION_FAILED = 'NOTIFICATION_FAILED',
  PLATFORM_NOT_SUPPORTED = 'PLATFORM_NOT_SUPPORTED',
  SERVICE_UNAVAILABLE = 'SERVICE_UNAVAILABLE',
  QUOTA_EXCEEDED = 'QUOTA_EXCEEDED',
}
```

### Error Handling Example

```typescript
try {
  await notificationService.sendNotification(request);
} catch (error) {
  if (error instanceof NotificationError) {
    switch (error.code) {
      case NotificationErrorCode.PERMISSION_DENIED:
        // Handle permission denial
        break;
      case NotificationErrorCode.CHANNEL_NOT_FOUND:
        // Create channel and retry
        break;
      default:
      // Handle other errors
    }
  }
}
```

## Platform-Specific APIs

### iOS-Specific

```typescript
interface IOSNotificationOptions {
  // Alert
  alertAction?: string;
  hasAction?: boolean;

  // Sound
  sound?: string | IOSSound;
  isCritical?: boolean;
  criticalSoundVolume?: number;

  // Badge
  badge?: number;

  // Thread
  threadIdentifier?: string;

  // Category
  category?: string;

  // Attachments
  attachments?: IOSAttachment[];

  // Launch image
  launchImageName?: string;

  // Interruption level
  interruptionLevel?: 'passive' | 'active' | 'timeSensitive' | 'critical';
}

interface IOSSound {
  name: string;
  critical?: boolean;
  volume?: number;
}

interface IOSAttachment {
  url: string;
  options?: {
    typeHint?: string;
    thumbnailHidden?: boolean;
    thumbnailClippingRect?: object;
    thumbnailTime?: number;
  };
}
```

### Android-Specific

```typescript
interface AndroidNotificationOptions {
  // Channel
  channelId: string;

  // Icons
  smallIcon?: string;
  largeIcon?: string;

  // Style
  style?: AndroidStyle;

  // Colors
  color?: string;
  colorized?: boolean;

  // Lights
  lights?: boolean;
  lightColor?: string;

  // Vibration
  vibration?: boolean | number[];

  // Sound
  sound?: string;
  soundUsage?: number;

  // Progress
  progress?: {
    max: number;
    current: number;
    indeterminate?: boolean;
  };

  // Group
  group?: string;
  groupSummary?: boolean;
  sortKey?: string;

  // Actions
  actions?: AndroidAction[];

  // Behavior
  autoCancel?: boolean;
  ongoing?: boolean;
  onlyAlertOnce?: boolean;

  // Time
  showWhen?: boolean;
  when?: number;
  usesChronometer?: boolean;

  // Tag
  tag?: string;

  // Ticker
  ticker?: string;

  // Visibility
  visibility?: number;

  // Priority
  priority?: number;

  // Defaults
  defaults?: number;
}

interface AndroidStyle {
  type: 'bigtext' | 'bigpicture' | 'inbox' | 'messaging';
  // Type-specific properties
  [key: string]: any;
}

interface AndroidAction {
  title: string;
  pressAction: {
    id: string;
    launchActivity?: string;
  };
  icon?: string;
  semanticAction?: number;
  showUserInterface?: boolean;
  input?: {
    allowFreeFormInput?: boolean;
    choices?: string[];
    placeholder?: string;
    label?: string;
  };
}
```

## Migration Notes

For upgrading from previous versions, see [Migration Guide](./MIGRATION_GUIDE.md).

## Additional Resources

- [Integration Guide](./INTEGRATION_GUIDE.md)
- [Examples](./EXAMPLES.md)
- [Best Practices](../README.md#best-practices)
- [Troubleshooting](../README.md#troubleshooting)
