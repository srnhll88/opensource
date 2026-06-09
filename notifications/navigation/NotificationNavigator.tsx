/**
 * NotificationNavigator.tsx
 * Navigation stack for notification screens
 */

import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import NotificationCenterScreen from '../screens/NotificationCenterScreen';
import NotificationSettingsScreen from '../screens/NotificationSettingsScreen';
import NotificationHistoryScreen from '../screens/NotificationHistoryScreen';
import NotificationTestScreen from '../screens/NotificationTestScreen';

/**
 * Navigation params
 */
export type NotificationStackParamList = {
  NotificationCenter: undefined;
  NotificationSettings: undefined;
  NotificationHistory: undefined;
  NotificationTest: undefined;
};

const Stack = createNativeStackNavigator<NotificationStackParamList>();

const STACK_SCREEN_OPTIONS = {
  headerShown: false,
  freezeOnBlur: true,
} as const;

/**
 * NotificationNavigator component
 */
export function NotificationNavigator() {
  return (
    <Stack.Navigator screenOptions={STACK_SCREEN_OPTIONS}>
      <Stack.Screen name="NotificationCenter" component={NotificationCenterScreen} />
      <Stack.Screen name="NotificationSettings" component={NotificationSettingsScreen} />
      <Stack.Screen name="NotificationHistory" component={NotificationHistoryScreen} />
      {__DEV__ && <Stack.Screen name="NotificationTest" component={NotificationTestScreen} />}
    </Stack.Navigator>
  );
}

export default NotificationNavigator;
