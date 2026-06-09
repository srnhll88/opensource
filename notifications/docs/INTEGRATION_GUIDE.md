# Notification System Integration Guide

Complete guide for integrating the notification system into your React Native application.

## Table of Contents

- [Overview](#overview)
- [Basic Integration](#basic-integration)
- [Setting Up NotificationProvider](#setting-up-notificationprovider)
- [Using Hooks in Components](#using-hooks-in-components)
- [Module Integration](#module-integration)
  - [Agenda Integration](#agenda-integration)
  - [Tasks Integration](#tasks-integration)
  - [Habits Integration](#habits-integration)
  - [Events Integration](#events-integration)
- [Platform-Specific Setup](#platform-specific-setup)
  - [iOS Configuration](#ios-configuration)
  - [Android Configuration](#android-configuration)
- [Configuration Options](#configuration-options)
- [Common Use Cases](#common-use-cases)
- [Testing Integration](#testing-integration)
- [Troubleshooting](#troubleshooting)

## Overview

This guide provides step-by-step instructions for integrating the notification system into your existing React Native application. The integration process involves setting up the provider, configuring platform-specific settings, and connecting with your app's modules.

## Basic Integration

### Step 1: Install Required Dependencies

```bash
# Core dependencies
npm install react-native-push-notification
npm install @react-native-community/push-notification-ios
npm install @notifee/react-native
npm install react-native-permissions

# Additional utilities
npm install @react-native-async-storage/async-storage
npm install react-native-device-info
```

### Step 2: Import Notification System

```tsx
// Import from the notifications feature
import {
  NotificationProvider,
  NotificationService,
  useNotifications,
  useNotificationScheduler,
} from './features/notifications';
```

### Step 3: Wrap Your App

```tsx
import React from 'react';
import { NotificationProvider } from './features/notifications';
import { NavigationContainer } from '@react-navigation/native';

function App() {
  return (
    <NotificationProvider>
      <NavigationContainer>{/* Your app content */}</NavigationContainer>
    </NotificationProvider>
  );
}

export default App;
```

## Setting Up NotificationProvider

### Basic Configuration

```tsx
import { NotificationProvider } from './features/notifications';

function App() {
  const notificationConfig = {
    // General configuration
    defaultChannel: 'general',
    requestPermissionOnMount: true,
    showInForeground: true,

    // Sound configuration
    soundEnabled: true,
    defaultSound: 'default',

    // Badge configuration
    badgeEnabled: true,
    autoClearBadge: false,

    // Analytics
    analyticsEnabled: true,
    trackingEnabled: true,
  };

  return <NotificationProvider config={notificationConfig}>{/* Your app */}</NotificationProvider>;
}
```

### Advanced Provider Setup

```tsx
import { NotificationProvider } from './features/notifications';
import { useAuth } from './hooks/useAuth';
import { useAnalytics } from './hooks/useAnalytics';

function App() {
  const { user } = useAuth();
  const { track } = useAnalytics();

  const notificationConfig = {
    // User context
    userId: user?.id,
    userPreferences: user?.notificationPreferences,

    // Channels configuration
    channels: [
      {
        id: 'tasks',
        name: 'Task Notifications',
        description: 'Notifications for task reminders',
        importance: 4,
        vibration: true,
        sound: 'task_sound.mp3',
      },
      {
        id: 'messages',
        name: 'Messages',
        description: 'Chat and message notifications',
        importance: 5,
        vibration: true,
        lights: true,
        lightColor: '#FF0000',
      },
      {
        id: 'events',
        name: 'Event Reminders',
        description: 'Calendar event notifications',
        importance: 3,
        vibration: false,
      },
    ],

    // Template configuration
    templates: {
      taskReminder: {
        title: 'Task: {taskName}',
        body: 'Due in {time}',
        channel: 'tasks',
        priority: 'high',
      },
      eventReminder: {
        title: 'Event: {eventName}',
        body: 'Starting in {time} at {location}',
        channel: 'events',
        priority: 'default',
      },
    },

    // Event handlers
    onNotificationReceived: (notification) => {
      console.log('Notification received:', notification);
      track('notification_received', {
        id: notification.id,
        category: notification.category,
      });
    },

    onNotificationOpened: (notification) => {
      console.log('Notification opened:', notification);
      track('notification_opened', {
        id: notification.id,
        category: notification.category,
      });
    },

    onPermissionDenied: () => {
      console.log('Permission denied');
      // Show custom UI to explain why notifications are important
    },

    // Error handling
    onError: (error) => {
      console.error('Notification error:', error);
      track('notification_error', {
        error: error.message,
        code: error.code,
      });
    },
  };

  return <NotificationProvider config={notificationConfig}>{/* Your app */}</NotificationProvider>;
}
```

### Provider with Navigation Integration

```tsx
import { NotificationProvider } from './features/notifications';
import { NavigationContainer } from '@react-navigation/native';
import { useNavigation } from '@react-navigation/native';

function NotificationNavigator({ children }) {
  const navigation = useNavigation();

  const handleNotificationOpen = (notification) => {
    const { data } = notification;

    // Navigate based on notification data
    if (data?.screen) {
      navigation.navigate(data.screen, data.params || {});
    } else if (data?.deepLink) {
      // Handle deep link
      Linking.openURL(data.deepLink);
    }
  };

  return (
    <NotificationProvider onNotificationOpened={handleNotificationOpen}>
      {children}
    </NotificationProvider>
  );
}

function App() {
  return (
    <NavigationContainer>
      <NotificationNavigator>{/* Your app screens */}</NotificationNavigator>
    </NavigationContainer>
  );
}
```

## Using Hooks in Components

### Basic Hook Usage

```tsx
import React from 'react';
import { View, Button, Text } from 'react-native';
import { useNotifications } from './features/notifications/hooks';

function MyComponent() {
  const { sendNotification, permissionStatus, requestPermissions, isInitialized } =
    useNotifications();

  const handleSendNotification = () => {
    if (permissionStatus !== 'granted') {
      requestPermissions();
      return;
    }

    sendNotification({
      title: 'Hello',
      body: 'This is a notification from MyComponent',
      data: { componentId: 'MyComponent' },
    });
  };

  if (!isInitialized) {
    return <Text>Loading notifications...</Text>;
  }

  return (
    <View>
      <Text>Permission Status: {permissionStatus}</Text>
      <Button title="Send Notification" onPress={handleSendNotification} />
    </View>
  );
}
```

### Scheduler Hook Usage

```tsx
import React, { useState } from 'react';
import { View, Button, DatePickerIOS } from 'react-native';
import { useNotificationScheduler } from './features/notifications/hooks';

function SchedulerComponent() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const { scheduleNotification, cancelScheduled, getScheduledNotifications } =
    useNotificationScheduler();

  const handleSchedule = async () => {
    const notificationId = await scheduleNotification({
      title: 'Scheduled Reminder',
      body: 'This is your scheduled notification',
      trigger: {
        type: 'date',
        date: selectedDate.toISOString(),
      },
    });

    console.log('Scheduled notification:', notificationId);
  };

  const handleViewScheduled = async () => {
    const scheduled = await getScheduledNotifications();
    console.log('Scheduled notifications:', scheduled);
  };

  return (
    <View>
      <DatePickerIOS date={selectedDate} onDateChange={setSelectedDate} />
      <Button title="Schedule" onPress={handleSchedule} />
      <Button title="View Scheduled" onPress={handleViewScheduled} />
    </View>
  );
}
```

### Template Hook Usage

```tsx
import React from 'react';
import { View, Button } from 'react-native';
import { useNotificationTemplates } from './features/notifications/hooks';

function TemplateComponent() {
  const { sendFromTemplate, registerTemplate, getTemplate, listTemplates } =
    useNotificationTemplates();

  React.useEffect(() => {
    // Register custom templates
    registerTemplate('welcome', {
      title: 'Welcome {userName}!',
      body: 'Thanks for joining our app',
      image: 'welcome_banner.png',
      actions: [
        { id: 'get-started', title: 'Get Started' },
        { id: 'skip', title: 'Skip' },
      ],
    });

    registerTemplate('task-complete', {
      title: 'Task Completed!',
      body: 'You completed: {taskName}',
      sound: 'success.mp3',
      category: 'task',
    });
  }, []);

  const sendWelcome = () => {
    sendFromTemplate('welcome', {
      userName: 'John Doe',
    });
  };

  const sendTaskComplete = () => {
    sendFromTemplate('task-complete', {
      taskName: 'Review pull request',
    });
  };

  return (
    <View>
      <Button title="Send Welcome" onPress={sendWelcome} />
      <Button title="Send Task Complete" onPress={sendTaskComplete} />
    </View>
  );
}
```

### Analytics Hook Usage

```tsx
import React, { useEffect } from 'react';
import { View, Text } from 'react-native';
import { useNotificationAnalytics } from './features/notifications/hooks';

function AnalyticsComponent() {
  const { trackSent, trackOpened, trackDismissed, getStats, getEngagementRate } =
    useNotificationAnalytics();

  const [stats, setStats] = useState(null);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    const weeklyStats = await getStats({
      startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      endDate: new Date(),
    });

    const engagementRate = await getEngagementRate('last_30_days');

    setStats({
      weekly: weeklyStats,
      engagement: engagementRate,
    });
  };

  return (
    <View>
      <Text>Weekly Notifications Sent: {stats?.weekly.totalSent}</Text>
      <Text>Weekly Open Rate: {stats?.weekly.openRate}%</Text>
      <Text>30-Day Engagement: {stats?.engagement}%</Text>
    </View>
  );
}
```

## Module Integration

### Agenda Integration

```tsx
// features/agenda/AgendaNotifications.tsx
import { useNotifications } from '../notifications/hooks';
import { useAgenda } from './hooks/useAgenda';

export function AgendaNotificationManager() {
  const { scheduleNotification } = useNotifications();
  const { events, meetings } = useAgenda();

  useEffect(() => {
    // Schedule notifications for upcoming events
    events.forEach((event) => {
      // 15 minutes before
      const reminderTime = new Date(event.startTime);
      reminderTime.setMinutes(reminderTime.getMinutes() - 15);

      scheduleNotification({
        id: `event_${event.id}`,
        title: `Event Reminder: ${event.title}`,
        body: `Starting in 15 minutes at ${event.location}`,
        trigger: {
          type: 'date',
          date: reminderTime.toISOString(),
        },
        data: {
          type: 'event',
          eventId: event.id,
          screen: 'EventDetails',
          params: { eventId: event.id },
        },
        category: 'event',
      });
    });

    // Schedule notifications for meetings
    meetings.forEach((meeting) => {
      // 5 minutes before
      const reminderTime = new Date(meeting.startTime);
      reminderTime.setMinutes(reminderTime.getMinutes() - 5);

      scheduleNotification({
        id: `meeting_${meeting.id}`,
        title: `Meeting: ${meeting.title}`,
        body: `Starting in 5 minutes. ${meeting.attendees.length} attendees`,
        trigger: {
          type: 'date',
          date: reminderTime.toISOString(),
        },
        actions: [
          { id: 'join', title: 'Join Meeting' },
          { id: 'snooze', title: 'Snooze 5 min' },
        ],
        data: {
          type: 'meeting',
          meetingId: meeting.id,
          meetingUrl: meeting.url,
        },
        priority: 'high',
        category: 'meeting',
      });
    });
  }, [events, meetings]);

  return null; // This is a manager component
}
```

### Tasks Integration

```tsx
// features/tasks/TaskNotifications.tsx
import { useNotificationScheduler } from '../notifications/hooks';
import { useTasks } from './hooks/useTasks';

export function TaskNotificationIntegration() {
  const { scheduleNotification, cancelScheduled } = useNotificationScheduler();
  const { tasks, updateTask } = useTasks();

  const scheduleTaskReminder = (task) => {
    if (!task.dueDate || task.completed) return;

    const notificationId = `task_${task.id}`;

    // Cancel existing reminder if any
    cancelScheduled(notificationId);

    // Schedule based on priority
    const minutesBefore = task.priority === 'high' ? 60 : 30;
    const reminderTime = new Date(task.dueDate);
    reminderTime.setMinutes(reminderTime.getMinutes() - minutesBefore);

    scheduleNotification({
      id: notificationId,
      title: `Task Due: ${task.title}`,
      body: task.description || 'Task is due soon',
      trigger: {
        type: 'date',
        date: reminderTime.toISOString(),
      },
      actions: [
        { id: 'complete', title: 'Mark Complete' },
        { id: 'snooze', title: 'Snooze 30 min' },
        { id: 'view', title: 'View Task' },
      ],
      data: {
        type: 'task',
        taskId: task.id,
        screen: 'TaskDetails',
        params: { taskId: task.id },
      },
      priority: task.priority,
      category: 'task',
    });
  };

  // Schedule reminders for all tasks
  useEffect(() => {
    tasks.forEach((task) => {
      scheduleTaskReminder(task);
    });
  }, [tasks]);

  // Handle notification actions
  useNotificationHandlers({
    onActionPressed: async (notification, actionId) => {
      if (notification.data?.type === 'task') {
        const taskId = notification.data.taskId;

        switch (actionId) {
          case 'complete':
            await updateTask(taskId, { completed: true });
            break;
          case 'snooze':
            const task = tasks.find((t) => t.id === taskId);
            if (task) {
              const newDueDate = new Date(task.dueDate);
              newDueDate.setMinutes(newDueDate.getMinutes() + 30);
              await updateTask(taskId, { dueDate: newDueDate });
              scheduleTaskReminder({ ...task, dueDate: newDueDate });
            }
            break;
        }
      }
    },
  });

  return null;
}
```

### Habits Integration

```tsx
// features/habits/HabitNotifications.tsx
import { useNotificationScheduler, useNotificationTemplates } from '../notifications/hooks';
import { useHabits } from './hooks/useHabits';

export function HabitNotificationManager() {
  const { scheduleNotification } = useNotificationScheduler();
  const { sendFromTemplate, registerTemplate } = useNotificationTemplates();
  const { habits, logHabitCompletion } = useHabits();

  useEffect(() => {
    // Register habit templates
    registerTemplate('habit-reminder', {
      title: 'Habit Reminder: {habitName}',
      body: 'Time for your daily habit! {motivationalQuote}',
      actions: [
        { id: 'complete', title: 'Done!' },
        { id: 'skip', title: 'Skip Today' },
      ],
      sound: 'gentle_reminder.mp3',
      category: 'habit',
    });

    registerTemplate('habit-streak', {
      title: 'Streak Achievement!',
      body: "You've maintained {habitName} for {days} days!",
      image: 'streak_celebration.png',
      sound: 'achievement.mp3',
      category: 'achievement',
    });
  }, []);

  // Schedule daily habit reminders
  useEffect(() => {
    habits.forEach((habit) => {
      if (!habit.isActive || !habit.reminderTime) return;

      const [hour, minute] = habit.reminderTime.split(':').map(Number);

      // Schedule daily reminder
      scheduleNotification({
        id: `habit_daily_${habit.id}`,
        title: `Habit: ${habit.name}`,
        body: habit.description || 'Time to complete your habit!',
        trigger: {
          type: 'daily',
          hour,
          minute,
          repeats: true,
        },
        data: {
          type: 'habit',
          habitId: habit.id,
          screen: 'HabitDetails',
          params: { habitId: habit.id },
        },
        category: 'habit',
      });

      // Schedule weekly progress reminder
      if (habit.weeklyReview) {
        scheduleNotification({
          id: `habit_weekly_${habit.id}`,
          title: 'Weekly Habit Review',
          body: `Review your progress for ${habit.name}`,
          trigger: {
            type: 'weekly',
            weekday: 0, // Sunday
            hour: 19,
            minute: 0,
            repeats: true,
          },
          data: {
            type: 'habit-review',
            habitId: habit.id,
            screen: 'HabitStats',
            params: { habitId: habit.id },
          },
        });
      }
    });
  }, [habits]);

  // Send streak notifications
  const sendStreakNotification = (habit, streakDays) => {
    const milestones = [7, 30, 60, 100, 365];

    if (milestones.includes(streakDays)) {
      sendFromTemplate('habit-streak', {
        habitName: habit.name,
        days: streakDays,
      });
    }
  };

  return null;
}
```

### Events Integration

```tsx
// features/events/EventNotifications.tsx
import { useNotifications, useNotificationScheduler } from '../notifications/hooks';
import { useEvents } from './hooks/useEvents';

export function EventNotificationSystem() {
  const { sendNotification, scheduleNotification } = useNotifications();
  const { events, rsvpStatus } = useEvents();

  const scheduleEventNotifications = (event) => {
    const notifications = [];

    // Day before reminder
    const dayBefore = new Date(event.startTime);
    dayBefore.setDate(dayBefore.getDate() - 1);
    dayBefore.setHours(19, 0, 0, 0);

    notifications.push({
      id: `event_day_before_${event.id}`,
      title: 'Event Tomorrow',
      body: `${event.title} is tomorrow at ${event.startTime}`,
      trigger: {
        type: 'date',
        date: dayBefore.toISOString(),
      },
      data: {
        eventId: event.id,
        type: 'event-reminder',
      },
    });

    // Hour before reminder
    const hourBefore = new Date(event.startTime);
    hourBefore.setHours(hourBefore.getHours() - 1);

    notifications.push({
      id: `event_hour_before_${event.id}`,
      title: `Event Starting Soon: ${event.title}`,
      body: `Starting in 1 hour at ${event.location}`,
      trigger: {
        type: 'date',
        date: hourBefore.toISOString(),
      },
      actions: [
        { id: 'directions', title: 'Get Directions' },
        { id: 'details', title: 'View Details' },
      ],
      priority: 'high',
      data: {
        eventId: event.id,
        location: event.location,
        type: 'event-imminent',
      },
    });

    // Schedule all notifications
    notifications.forEach((notification) => {
      scheduleNotification(notification);
    });
  };

  // Schedule notifications for all confirmed events
  useEffect(() => {
    events
      .filter((event) => rsvpStatus[event.id] === 'going')
      .forEach((event) => {
        scheduleEventNotifications(event);
      });
  }, [events, rsvpStatus]);

  // Handle real-time event updates
  const handleEventUpdate = (event, changeType) => {
    if (changeType === 'cancelled') {
      sendNotification({
        title: 'Event Cancelled',
        body: `${event.title} has been cancelled`,
        priority: 'high',
        data: {
          eventId: event.id,
          type: 'event-cancelled',
        },
      });
    } else if (changeType === 'rescheduled') {
      sendNotification({
        title: 'Event Rescheduled',
        body: `${event.title} has been moved to ${event.newTime}`,
        priority: 'high',
        actions: [
          { id: 'acknowledge', title: 'Got it' },
          { id: 'view', title: 'View Details' },
        ],
        data: {
          eventId: event.id,
          type: 'event-rescheduled',
        },
      });

      // Reschedule notifications
      scheduleEventNotifications(event);
    }
  };

  return null;
}
```

## Platform-Specific Setup

### iOS Configuration

#### 1. Configure Capabilities (Xcode)

```xml
<!-- Enable in Xcode > Signing & Capabilities -->
- Push Notifications
- Background Modes:
  - Remote notifications
  - Background fetch
```

#### 2. Update Info.plist

```xml
<key>UIBackgroundModes</key>
<array>
    <string>fetch</string>
    <string>remote-notification</string>
</array>

<key>NSUserNotificationUsageDescription</key>
<string>We use notifications to remind you about tasks and events</string>
```

#### 3. AppDelegate Configuration

```objc
// AppDelegate.m
#import <UserNotifications/UserNotifications.h>
#import <RNCPushNotificationIOS.h>

@implementation AppDelegate

- (BOOL)application:(UIApplication *)application didFinishLaunchingWithOptions:(NSDictionary *)launchOptions
{
  // Configure notification center
  UNUserNotificationCenter *center = [UNUserNotificationCenter currentNotificationCenter];
  center.delegate = self;

  // Request authorization
  UNAuthorizationOptions authOptions =
    UNAuthorizationOptionAlert |
    UNAuthorizationOptionSound |
    UNAuthorizationOptionBadge |
    UNAuthorizationOptionProvisional;

  [center requestAuthorizationWithOptions:authOptions
                        completionHandler:^(BOOL granted, NSError * _Nullable error) {
    if (granted) {
      dispatch_async(dispatch_get_main_queue(), ^{
        [application registerForRemoteNotifications];
      });
    }
  }];

  return YES;
}

// Handle notification registration
- (void)application:(UIApplication *)application didRegisterForRemoteNotificationsWithDeviceToken:(NSData *)deviceToken
{
  [RNCPushNotificationIOS didRegisterForRemoteNotificationsWithDeviceToken:deviceToken];
}

// Handle notification reception
- (void)application:(UIApplication *)application didReceiveRemoteNotification:(NSDictionary *)userInfo
fetchCompletionHandler:(void (^)(UIBackgroundFetchResult))completionHandler
{
  [RNCPushNotificationIOS didReceiveRemoteNotification:userInfo fetchCompletionHandler:completionHandler];
}

// Handle notification when app is in foreground
- (void)userNotificationCenter:(UNUserNotificationCenter *)center
       willPresentNotification:(UNNotification *)notification
         withCompletionHandler:(void (^)(UNNotificationPresentationOptions))completionHandler
{
  completionHandler(UNNotificationPresentationOptionAlert | UNNotificationPresentationOptionSound | UNNotificationPresentationOptionBadge);
}

@end
```

#### 4. iOS-Specific Features

```tsx
// iOS-specific notification features
import { Platform } from 'react-native';
import { useNotifications } from './features/notifications/hooks';

function iOSNotificationFeatures() {
  const { sendNotification, updateBadge } = useNotifications();

  const sendiOSNotification = () => {
    if (Platform.OS === 'ios') {
      sendNotification({
        title: 'iOS Notification',
        body: 'With iOS-specific features',
        ios: {
          // Critical alert (requires special entitlement)
          critical: true,
          criticalVolume: 0.9,

          // Thread identifier for grouping
          threadId: 'message-thread-1',

          // Category for custom actions
          category: 'MESSAGE',

          // Attachment
          attachments: [
            {
              url: 'path/to/image.png',
              typeHint: 'public.png',
            },
          ],

          // Sound
          sound: {
            name: 'custom_sound.caf',
            critical: true,
            volume: 0.8,
          },
        },
      });
    }
  };

  return null;
}
```

### Android Configuration

#### 1. Update AndroidManifest.xml

```xml
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <!-- Permissions -->
    <uses-permission android:name="android.permission.VIBRATE" />
    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED"/>
    <uses-permission android:name="android.permission.WAKE_LOCK"/>
    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS"/>

    <application>
        <!-- Notification Metadata -->
        <meta-data
            android:name="com.google.firebase.messaging.default_notification_icon"
            android:resource="@drawable/ic_notification" />
        <meta-data
            android:name="com.google.firebase.messaging.default_notification_color"
            android:resource="@color/colorAccent" />
        <meta-data
            android:name="com.google.firebase.messaging.default_notification_channel_id"
            android:value="@string/default_notification_channel_id"/>

        <!-- Boot Receiver -->
        <receiver android:name="com.dieam.reactnativepushnotification.modules.RNPushNotificationBootReceiver"
            android:enabled="true"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED"/>
                <action android:name="android.intent.action.QUICKBOOT_POWERON"/>
            </intent-filter>
        </receiver>

        <!-- Notification Service -->
        <service
            android:name="com.dieam.reactnativepushnotification.modules.RNPushNotificationListenerService"
            android:exported="false">
            <intent-filter>
                <action android:name="com.google.firebase.MESSAGING_EVENT"/>
            </intent-filter>
        </service>
    </application>
</manifest>
```

#### 2. Create Notification Channels (MainActivity.java)

```java
package com.yourapp;

import android.app.NotificationChannel;
import android.app.NotificationChannelGroup;
import android.app.NotificationManager;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;

public class MainActivity extends ReactActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            createNotificationChannels();
        }
    }

    private void createNotificationChannels() {
        NotificationManager notificationManager = getSystemService(NotificationManager.class);

        // Create channel groups
        NotificationChannelGroup taskGroup = new NotificationChannelGroup(
            "tasks",
            "Task Notifications"
        );
        NotificationChannelGroup eventGroup = new NotificationChannelGroup(
            "events",
            "Event Notifications"
        );
        notificationManager.createNotificationChannelGroups(
            Arrays.asList(taskGroup, eventGroup)
        );

        // High priority channel for urgent notifications
        NotificationChannel urgentChannel = new NotificationChannel(
            "urgent",
            "Urgent Notifications",
            NotificationManager.IMPORTANCE_HIGH
        );
        urgentChannel.setDescription("Urgent app notifications");
        urgentChannel.enableLights(true);
        urgentChannel.setLightColor(Color.RED);
        urgentChannel.enableVibration(true);
        urgentChannel.setVibrationPattern(new long[]{0, 500, 500, 500});
        urgentChannel.setShowBadge(true);

        // Task reminders channel
        NotificationChannel taskChannel = new NotificationChannel(
            "task-reminders",
            "Task Reminders",
            NotificationManager.IMPORTANCE_DEFAULT
        );
        taskChannel.setDescription("Task reminder notifications");
        taskChannel.setGroup("tasks");
        taskChannel.setShowBadge(true);

        // Event notifications channel
        NotificationChannel eventChannel = new NotificationChannel(
            "event-reminders",
            "Event Reminders",
            NotificationManager.IMPORTANCE_DEFAULT
        );
        eventChannel.setDescription("Event reminder notifications");
        eventChannel.setGroup("events");

        // Silent channel for background updates
        NotificationChannel silentChannel = new NotificationChannel(
            "silent",
            "Background Updates",
            NotificationManager.IMPORTANCE_LOW
        );
        silentChannel.setDescription("Silent background notifications");
        silentChannel.setShowBadge(false);

        // Create all channels
        notificationManager.createNotificationChannels(Arrays.asList(
            urgentChannel,
            taskChannel,
            eventChannel,
            silentChannel
        ));
    }
}
```

#### 3. Android-Specific Features

```tsx
// Android-specific notification features
import { Platform } from 'react-native';
import { useNotifications } from './features/notifications/hooks';

function AndroidNotificationFeatures() {
  const { sendNotification, createChannel } = useNotifications();

  // Create custom channel
  const createCustomChannel = async () => {
    if (Platform.OS === 'android') {
      await createChannel({
        id: 'custom-sound',
        name: 'Custom Sound Channel',
        description: 'Notifications with custom sound',
        sound: 'my_custom_sound.mp3', // Place in android/app/src/main/res/raw/
        vibration: [0, 250, 250, 250],
        importance: 4,
      });
    }
  };

  const sendAndroidNotification = () => {
    if (Platform.OS === 'android') {
      sendNotification({
        title: 'Android Notification',
        body: 'With Android-specific features',
        android: {
          channelId: 'custom-sound',

          // Small icon (required)
          smallIcon: 'ic_notification',

          // Large icon
          largeIcon: 'ic_launcher',

          // Expanded style
          style: {
            type: 'bigtext',
            text: 'This is a long text that will be displayed when the notification is expanded. It can contain multiple lines and will wrap automatically.',
          },

          // Progress bar
          progress: {
            max: 100,
            current: 65,
            indeterminate: false,
          },

          // Group notifications
          group: 'message-group',
          groupSummary: true,

          // Color
          color: '#FF5722',

          // Auto cancel
          autoCancel: true,

          // Actions
          actions: [
            {
              title: 'Reply',
              pressAction: { id: 'reply' },
              input: {
                placeholder: 'Type your reply...',
                allowFreeFormInput: true,
              },
            },
          ],

          // Tag for updating
          tag: 'notification-tag',

          // Ongoing notification
          ongoing: false,

          // Only alert once
          onlyAlertOnce: true,
        },
      });
    }
  };

  return null;
}
```

## Configuration Options

### Global Configuration

```tsx
// notificationConfig.ts
export const notificationConfig = {
  // General Settings
  general: {
    enabled: true,
    requestPermissionOnMount: true,
    fallbackToSettings: true,
    showInForeground: true,
    popInitialNotification: true,
    clearBadgeOnOpen: true,
  },

  // Permission Settings
  permissions: {
    ios: {
      alert: true,
      badge: true,
      sound: true,
      provisional: false,
      criticalAlert: false,
    },
    android: {
      exactAlarm: true,
      postNotifications: true,
    },
  },

  // Channel Configuration (Android)
  channels: [
    {
      id: 'default',
      name: 'Default',
      description: 'Default notification channel',
      importance: 3,
      sound: 'default',
      vibration: true,
      lights: true,
      lightColor: '#FFFFFF',
      showBadge: true,
    },
    {
      id: 'high-priority',
      name: 'High Priority',
      description: 'Urgent notifications',
      importance: 4,
      sound: 'urgent.mp3',
      vibration: [0, 500, 500, 500],
      lights: true,
      lightColor: '#FF0000',
      bypassDnd: true,
    },
  ],

  // Default Notification Options
  defaults: {
    priority: 'default',
    visibility: 'private',
    category: 'general',
    smallIcon: 'ic_notification',
    largeIcon: 'ic_launcher',
    color: '#007AFF',
  },

  // Sound Configuration
  sounds: {
    default: 'default',
    custom: {
      success: 'success.mp3',
      warning: 'warning.mp3',
      error: 'error.mp3',
      message: 'message.mp3',
    },
  },

  // Scheduling Options
  scheduling: {
    maxScheduled: 100,
    defaultRemindBefore: 15, // minutes
    allowExactAlarm: true,
    workManagerConstraints: {
      network: 'not_required',
      charging: false,
      idle: false,
      battery: 'not_low',
    },
  },

  // Analytics Configuration
  analytics: {
    enabled: true,
    trackingEvents: [
      'notification_sent',
      'notification_opened',
      'notification_dismissed',
      'notification_action',
      'permission_granted',
      'permission_denied',
    ],
    retentionDays: 30,
  },

  // Template Configuration
  templates: {
    taskReminder: {
      title: 'Task: {taskName}',
      body: 'Due {dueTime}',
      priority: 'high',
      category: 'task',
      actions: [
        { id: 'complete', title: 'Complete' },
        { id: 'snooze', title: 'Snooze' },
      ],
    },
    eventReminder: {
      title: 'Event: {eventName}',
      body: 'Starting {startTime} at {location}',
      priority: 'default',
      category: 'event',
    },
  },

  // Error Handling
  errorHandling: {
    logErrors: true,
    showUserFeedback: true,
    retryAttempts: 3,
    retryDelay: 1000,
  },

  // Development Settings
  development: {
    verbose: __DEV__,
    mockNotifications: false,
    simulateDelay: 0,
    logLevel: 'debug',
  },
};
```

### Per-Notification Options

```tsx
interface NotificationOptions {
  // Basic
  id?: string;
  title: string;
  body: string;
  subtitle?: string;

  // Scheduling
  trigger?: NotificationTrigger;

  // Appearance
  badge?: number;
  sound?: string | boolean;
  vibration?: boolean | number[];
  lights?: boolean;
  lightColor?: string;

  // Behavior
  priority?: 'min' | 'low' | 'default' | 'high' | 'max';
  visibility?: 'private' | 'public' | 'secret';
  importance?: 1 | 2 | 3 | 4 | 5;
  autoCancel?: boolean;
  ongoing?: boolean;
  onlyAlertOnce?: boolean;

  // Content
  largeIcon?: string;
  smallIcon?: string;
  color?: string;
  picture?: string;
  style?: NotificationStyle;

  // Actions
  actions?: NotificationAction[];
  category?: string;

  // Data
  data?: Record<string, any>;
  userInfo?: Record<string, any>;

  // Platform Specific
  android?: AndroidOptions;
  ios?: IOSOptions;
}
```

## Common Use Cases

### 1. Task Management System

```tsx
// Complete task notification system
import {
  useNotifications,
  useNotificationScheduler,
  useNotificationTemplates,
} from './features/notifications/hooks';

export function TaskNotificationSystem({ tasks }) {
  const { sendNotification } = useNotifications();
  const { scheduleNotification, cancelScheduled } = useNotificationScheduler();
  const { registerTemplate, sendFromTemplate } = useNotificationTemplates();

  useEffect(() => {
    // Register task templates
    registerTemplate('task-created', {
      title: 'New Task Created',
      body: '{taskName} has been added to your list',
    });

    registerTemplate('task-due-soon', {
      title: 'Task Due Soon: {taskName}',
      body: 'Due in {timeLeft}',
      priority: 'high',
      actions: [
        { id: 'complete', title: 'Mark Complete' },
        { id: 'snooze', title: 'Snooze 1 hour' },
      ],
    });

    registerTemplate('task-overdue', {
      title: 'Overdue: {taskName}',
      body: 'This task was due {timeAgo}',
      priority: 'max',
      sound: 'urgent.mp3',
    });
  }, []);

  // Schedule reminders for all active tasks
  const scheduleTaskReminders = () => {
    tasks.forEach((task) => {
      if (task.completed || !task.dueDate) return;

      const dueDate = new Date(task.dueDate);
      const now = new Date();

      if (dueDate > now) {
        // Schedule reminder 1 hour before
        const reminderDate = new Date(dueDate.getTime() - 60 * 60 * 1000);

        scheduleNotification({
          id: `task_reminder_${task.id}`,
          title: `Task Due: ${task.title}`,
          body: task.description || 'Task is due in 1 hour',
          trigger: {
            type: 'date',
            date: reminderDate.toISOString(),
          },
          data: {
            taskId: task.id,
            type: 'task-reminder',
          },
        });
      }
    });
  };

  return null;
}
```

### 2. Event Reminder System

```tsx
// Event notification system with multiple reminders
export function EventReminderSystem({ events }) {
  const { scheduleNotification } = useNotificationScheduler();

  const scheduleEventReminders = (event) => {
    const reminders = [
      { before: 24 * 60, message: 'tomorrow' },
      { before: 60, message: 'in 1 hour' },
      { before: 15, message: 'in 15 minutes' },
    ];

    reminders.forEach((reminder) => {
      const triggerTime = new Date(event.startTime);
      triggerTime.setMinutes(triggerTime.getMinutes() - reminder.before);

      if (triggerTime > new Date()) {
        scheduleNotification({
          id: `event_${event.id}_${reminder.before}`,
          title: event.title,
          body: `Event starting ${reminder.message}`,
          trigger: {
            type: 'date',
            date: triggerTime.toISOString(),
          },
          data: {
            eventId: event.id,
            type: 'event-reminder',
          },
        });
      }
    });
  };

  useEffect(() => {
    events.forEach(scheduleEventReminders);
  }, [events]);

  return null;
}
```

### 3. Chat/Message Notifications

```tsx
// Real-time chat notifications
export function ChatNotificationSystem() {
  const { sendNotification } = useNotifications();
  const { currentUser } = useAuth();
  const { activeChat } = useChat();

  useEffect(() => {
    // Subscribe to new messages
    const unsubscribe = subscribeToMessages((message) => {
      // Don't notify for own messages or if chat is active
      if (message.senderId === currentUser.id) return;
      if (activeChat?.id === message.chatId) return;

      sendNotification({
        title: message.senderName,
        body: message.text,
        data: {
          type: 'message',
          chatId: message.chatId,
          messageId: message.id,
        },
        android: {
          group: `chat_${message.chatId}`,
          largeIcon: message.senderAvatar,
        },
        ios: {
          threadId: `chat_${message.chatId}`,
        },
      });
    });

    return unsubscribe;
  }, [currentUser, activeChat]);

  return null;
}
```

## Testing Integration

### Unit Testing

```tsx
// __tests__/notifications.test.tsx
import { renderHook, act } from '@testing-library/react-hooks';
import { useNotifications } from '../features/notifications/hooks';

describe('Notification Integration', () => {
  it('should send notification', async () => {
    const { result } = renderHook(() => useNotifications());

    await act(async () => {
      const id = await result.current.sendNotification({
        title: 'Test',
        body: 'Test notification',
      });

      expect(id).toBeDefined();
    });
  });

  it('should request permissions', async () => {
    const { result } = renderHook(() => useNotifications());

    await act(async () => {
      await result.current.requestPermissions();
      expect(result.current.permissionStatus).toBe('granted');
    });
  });
});
```

### Integration Testing

```tsx
// e2e/notifications.e2e.test.tsx
describe('Notification E2E Tests', () => {
  beforeAll(async () => {
    await device.launchApp({
      permissions: { notifications: 'YES' },
    });
  });

  it('should show notification', async () => {
    await element(by.id('send-notification-button')).tap();

    // Check notification appears
    await waitFor(element(by.text('Test Notification')))
      .toBeVisible()
      .withTimeout(5000);
  });

  it('should handle notification tap', async () => {
    // Send notification
    await element(by.id('send-notification-button')).tap();

    // Tap notification (simulation)
    await device.openURL({
      url: 'myapp://notification?id=test',
    });

    // Verify navigation
    await expect(element(by.id('notification-details-screen'))).toBeVisible();
  });
});
```

## Troubleshooting

### Common Integration Issues

1. **Notifications not showing in foreground**

   ```tsx
   // Ensure showInForeground is enabled
   <NotificationProvider config={{ showInForeground: true }}>
   ```

2. **Scheduled notifications not firing**

   ```tsx
   // Check permissions for exact alarms (Android 12+)
   const canSchedule = await checkExactAlarmPermission();
   if (!canSchedule) {
     await requestExactAlarmPermission();
   }
   ```

3. **Deep links not working**

   ```tsx
   // Ensure proper linking configuration
   const linking = {
     prefixes: ['myapp://'],
     config: {
       screens: {
         NotificationDetails: 'notification/:id',
       },
     },
   };
   ```

4. **iOS background notifications**

   ```objc
   // Enable background fetch in AppDelegate
   [[UIApplication sharedApplication] setMinimumBackgroundFetchInterval:UIApplicationBackgroundFetchIntervalMinimum];
   ```

5. **Android channel issues**
   ```tsx
   // Channels cannot be modified after creation
   // Delete and recreate if changes needed
   await deleteChannel('old-channel');
   await createChannel({ id: 'new-channel', ...config });
   ```

For more examples and detailed API documentation, see:

- [API Reference](./API_REFERENCE.md)
- [Examples](./EXAMPLES.md)
- [Migration Guide](./MIGRATION_GUIDE.md)
