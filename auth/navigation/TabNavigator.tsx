import React, { Suspense, lazy } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { useTranslation } from '../../localization';
import {
  GlassTabBarProvider,
  createMemoTabBarRenderer,
  MEMO_BOTTOM_TAB_NAVIGATOR_SCREEN_OPTIONS,
} from '../../design-system-v2/components/navigation';
import { useTheme } from '../../design-system-v2/theme';

export type TabParamList = {
  TodayTab: undefined;
  MeTab: undefined;
};

const Tab = createBottomTabNavigator<TabParamList>();

const HomeScreen = lazy(() =>
  import('../screens/HomeScreen').then((module) => ({ default: module.HomeScreen }))
);
const MoreScreen = lazy(() =>
  import('../screens/MoreScreen').then((module) => ({ default: module.MoreScreen }))
);

export function TabNavigator() {
  const { t } = useTranslation({ ns: 'common' });
  const { theme } = useTheme();

  return (
    <GlassTabBarProvider>
      <Tab.Navigator
        screenOptions={MEMO_BOTTOM_TAB_NAVIGATOR_SCREEN_OPTIONS}
        tabBar={createMemoTabBarRenderer({
          TodayTab: 'home',
          MeTab: 'user',
        })}
      >
        <Tab.Screen
          name="TodayTab"
          options={{
            title: t('tabs.today', { defaultValue: 'Today' }),
            tabBarIcon: 'home' as any,
          }}
        >
          {() => (
            <Suspense fallback={null}>
              <HomeScreen />
            </Suspense>
          )}
        </Tab.Screen>

        <Tab.Screen
          name="MeTab"
          options={{
            title: t('tabs.me', { defaultValue: 'Me' }),
            tabBarIcon: 'user' as any,
          }}
        >
          {() => (
            <Suspense fallback={null}>
              <MoreScreen />
            </Suspense>
          )}
        </Tab.Screen>
      </Tab.Navigator>
    </GlassTabBarProvider>
  );
}
