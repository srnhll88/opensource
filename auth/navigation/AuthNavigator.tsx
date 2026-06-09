/**
 * Auth Navigator
 *
 * Stack navigator for all authentication-related screens.
 * Handles navigation between Login, Signup, ForgotPassword, etc.
 */

import React from 'react';
import {
  createNativeStackNavigator,
  type NativeStackNavigationOptions,
} from '@react-navigation/native-stack';

// Screens
import { LoginScreen } from '../screens/LoginScreen';
import { SignupScreen } from '../screens/SignupScreen';
import { ForgotPasswordScreen } from '../screens/ForgotPasswordScreen';
import { EmailVerificationScreen } from '../screens/EmailVerificationScreen';

// Types
export type AuthStackParamList = {
  Login: undefined;
  Signup: undefined;
  ForgotPassword: undefined;
  EmailVerification:
    | {
        email?: string;
      }
    | undefined;
};

type AuthRouteName = keyof AuthStackParamList;

type AuthScreenRegistration = {
  name: AuthRouteName;
  component: React.ComponentType<any>;
};

const Stack = createNativeStackNavigator<AuthStackParamList>();

const STACK_SCREEN_OPTIONS: NativeStackNavigationOptions = {
  headerShown: false,
  animation: 'slide_from_right',
  freezeOnBlur: true,
};

const PRIMARY_SCREENS: ReadonlyArray<AuthScreenRegistration> = [
  {
    name: 'Login',
    component: LoginScreen,
  },
  {
    name: 'Signup',
    component: SignupScreen,
  },
  {
    name: 'ForgotPassword',
    component: ForgotPasswordScreen,
  },
  {
    name: 'EmailVerification',
    component: EmailVerificationScreen,
  },
];

function renderAuthScreen(screen: AuthScreenRegistration) {
  return <Stack.Screen key={screen.name} name={screen.name} component={screen.component} />;
}

export function AuthNavigator() {
  return (
    <Stack.Navigator initialRouteName="Login" screenOptions={STACK_SCREEN_OPTIONS}>
      {PRIMARY_SCREENS.map(renderAuthScreen)}
    </Stack.Navigator>
  );
}
