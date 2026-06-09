import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { NavigatorScreenParams } from '@react-navigation/native';

import { TabNavigator, type TabParamList } from './TabNavigator';

import { EditProfileScreen } from '../screens/EditProfileScreen';
import { ChangePasswordScreen } from '../screens/ChangePasswordScreen';
import { ColorPalettePickerScreen } from '../screens/ColorPalettePickerScreen';
import { PaletteRecommendationsScreen } from '../screens/PaletteRecommendationsScreen';

// Tasks feature screens
import { TaskListScreen } from '../../features/tasks/screens/TaskListScreen';
import { TaskDetailScreen } from '../../features/tasks/screens/TaskDetailScreen';
import { TaskCreateScreen } from '../../features/tasks/screens/TaskCreateScreen';

export type MainStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList>;
  EditProfile: undefined;
  ChangePassword: undefined;
  ColorPalettePicker: undefined;
  PaletteRecommendations: undefined;
  TaskList: undefined;
  TaskDetail: { taskId: string };
  TaskCreate: { taskId?: string };
};

type MainRouteName = keyof MainStackParamList;

type MainScreenConfig = {
  name: MainRouteName;
  component: React.ComponentType<any>;
};

const Stack = createNativeStackNavigator<MainStackParamList>();

const DEFAULT_STACK_SCREEN_OPTIONS = {
  headerShown: false,
  animation: 'slide_from_right',
  freezeOnBlur: true,
} as const;

const ROOT_SCREENS: ReadonlyArray<MainScreenConfig> = [{ name: 'Tabs', component: TabNavigator }];

const SETTINGS_SCREENS: ReadonlyArray<MainScreenConfig> = [
  { name: 'EditProfile', component: EditProfileScreen },
  { name: 'ChangePassword', component: ChangePasswordScreen },
  { name: 'ColorPalettePicker', component: ColorPalettePickerScreen },
  {
    name: 'PaletteRecommendations',
    component: PaletteRecommendationsScreen,
  },
];

const TASK_SCREENS: ReadonlyArray<MainScreenConfig> = [
  { name: 'TaskList', component: TaskListScreen },
  { name: 'TaskDetail', component: TaskDetailScreen },
  { name: 'TaskCreate', component: TaskCreateScreen },
];

function renderMainScreen(screen: MainScreenConfig) {
  return <Stack.Screen key={screen.name} name={screen.name} component={screen.component} />;
}

export function MainNavigator() {
  return (
    <Stack.Navigator initialRouteName="Tabs" screenOptions={DEFAULT_STACK_SCREEN_OPTIONS}>
      {ROOT_SCREENS.map(renderMainScreen)}
      {SETTINGS_SCREENS.map(renderMainScreen)}
      {TASK_SCREENS.map(renderMainScreen)}
    </Stack.Navigator>
  );
}
