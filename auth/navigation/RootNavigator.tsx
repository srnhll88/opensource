/**
 * Root Navigator
 *
 * Top-level navigator that switches between Auth and Main navigators
 * based on user authentication state.
 *
 * @version 1.0.0
 */

import React, { Suspense, lazy } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import {
  createNativeStackNavigator,
  type NativeStackNavigationOptions,
} from '@react-navigation/native-stack';

import { useSupabaseAuth } from '../SupabaseAuthContext';
import { useTheme } from '../../design-system-v2/theme';

export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
};

type RootRouteName = keyof RootStackParamList;

type RootScreenRegistration = {
  name: RootRouteName;
  component: React.ComponentType<any>;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const AuthNavigator = lazy(() =>
  import('./AuthNavigator').then((module) => ({ default: module.AuthNavigator }))
);
const MainNavigator = lazy(() =>
  import('./MainNavigator').then((module) => ({ default: module.MainNavigator }))
);

const ROOT_SCREEN_OPTIONS: NativeStackNavigationOptions = {
  headerShown: false,
  animation: 'fade',
  freezeOnBlur: true,
};

function LoadingScreen() {
  const { theme } = useTheme();

  return (
    <View
      style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: theme.colors.background.primary,
      }}
    >
      <ActivityIndicator
        size="large"
        color={theme.colors.interactive.primary}
        accessibilityRole="progressbar"
        accessibilityLabel="Loading app"
      />
    </View>
  );
}

function createLazyRootScreen(Component: React.LazyExoticComponent<React.ComponentType<any>>) {
  function LazyRootScreen(props: any) {
    return (
      <Suspense fallback={<LoadingScreen />}>
        <Component {...props} />
      </Suspense>
    );
  }

  return LazyRootScreen;
}

const LazyAuthNavigatorScreen = createLazyRootScreen(AuthNavigator);
const LazyMainNavigatorScreen = createLazyRootScreen(MainNavigator);

const AUTH_SCREEN: RootScreenRegistration = {
  name: 'Auth',
  component: LazyAuthNavigatorScreen,
};

const MAIN_SCREEN: RootScreenRegistration = {
  name: 'Main',
  component: LazyMainNavigatorScreen,
};

function renderRootScreen(screen: RootScreenRegistration) {
  return <Stack.Screen key={screen.name} name={screen.name} component={screen.component} />;
}

export function RootNavigator() {
  const { user, isLoading } = useSupabaseAuth();
  const activeScreen = user ? MAIN_SCREEN : AUTH_SCREEN;

  if (isLoading) {
    return <LoadingScreen />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={ROOT_SCREEN_OPTIONS}>
        {renderRootScreen(activeScreen)}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
