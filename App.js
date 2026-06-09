const startupStart = Date.now();
import React, { useEffect } from 'react';
import { View, StyleSheet, ActivityIndicator, LogBox } from 'react-native';
import { initObservability, isObservabilityEnabled } from './observability/sentry';

// Initialize Sentry observability early
initObservability();

import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ThemeProvider } from './design-system-v2/theme';
import { ScreenProvider } from './design-system-v2/components/screen';
import { CelebrationProvider } from './design-system-v2/components/CelebrationProvider';
import { ToastProvider } from './notifications/components/ToastProvider';
import { NotificationProvider } from './notifications/context/NotificationContext';

// Dev-only bridge guard to prevent "Malformed calls from JS: field sizes are different"
// when a non-finite native argument (NaN/Infinity) slips into a native call payload.
if (__DEV__) {
  try {
    const MessageQueue = require('react-native/Libraries/BatchedBridge/MessageQueue').default;
    const proto = MessageQueue?.prototype;

    if (proto && !proto.__bridgeArgGuardInstalled) {
      const originalEnqueueNativeCall = proto.enqueueNativeCall;

      const collectInvalidArgs = (value, path, allowFunctionInObject, issues, seen) => {
        const valueType = typeof value;

        if (valueType === 'number') {
          if (!Number.isFinite(value)) {
            issues.push({ path, reason: 'non-finite-number', value: String(value) });
          }
          return;
        }

        if (valueType === 'undefined' || valueType === 'boolean' || valueType === 'string') {
          return;
        }

        if (valueType === 'function') {
          if (!allowFunctionInObject) {
            issues.push({ path, reason: 'function-not-allowed' });
          }
          return;
        }

        if (valueType === 'object') {
          if (value == null) return;
          if (seen.has(value)) return;
          seen.add(value);

          if (Array.isArray(value)) {
            for (let i = 0; i < value.length; i += 1) {
              collectInvalidArgs(value[i], `${path}[${i}]`, false, issues, seen);
            }
            return;
          }

          const keys = Object.keys(value);
          for (let i = 0; i < keys.length; i += 1) {
            const key = keys[i];
            const next = value[key];
            collectInvalidArgs(next, `${path}.${key}`, typeof next === 'function', issues, seen);
          }
          return;
        }

        issues.push({ path, reason: `unsupported-type:${valueType}` });
      };

      const sanitizeArgs = (value, allowFunctionInObject, seen) => {
        const valueType = typeof value;

        if (valueType === 'number') {
          return Number.isFinite(value) ? value : 0;
        }

        if (valueType === 'undefined' || valueType === 'boolean' || valueType === 'string') {
          return value;
        }

        if (valueType === 'function') {
          return allowFunctionInObject ? value : undefined;
        }

        if (valueType === 'object') {
          if (value == null) return value;
          if (seen.has(value)) return null;
          seen.add(value);

          if (Array.isArray(value)) {
            return value.map((item) => sanitizeArgs(item, false, seen));
          }

          const output = {};
          const keys = Object.keys(value);
          for (let i = 0; i < keys.length; i += 1) {
            const key = keys[i];
            const next = value[key];
            output[key] = sanitizeArgs(next, typeof next === 'function', seen);
          }
          return output;
        }

        return null;
      };

      proto.enqueueNativeCall = function enqueueNativeCallGuard(
        moduleID,
        methodID,
        params,
        onFail,
        onSucc
      ) {
        if (!Array.isArray(params)) {
          return originalEnqueueNativeCall.call(this, moduleID, methodID, params, onFail, onSucc);
        }

        const issues = [];
        collectInvalidArgs(params, '$', false, issues, new WeakSet());

        if (issues.length === 0) {
          return originalEnqueueNativeCall.call(this, moduleID, methodID, params, onFail, onSucc);
        }

        const moduleName = this?._remoteModuleTable?.[moduleID] || String(moduleID);
        const methodName = this?._remoteMethodTable?.[moduleID]?.[methodID] || String(methodID);
        const sanitizedParams = sanitizeArgs(params, false, new WeakSet());

        const safeReplacer = (_key, val) => {
          if (typeof val === 'function') return '<<Function>>';
          if (typeof val === 'number' && !Number.isFinite(val)) return `<<${String(val)}>>`;
          return val;
        };

        setTimeout(() => {
          console.log(
            `[BridgeArgGuard] Sanitized invalid native args for ${moduleName}.${methodName}`,
            JSON.stringify({ issues: issues.slice(0, 12), params: sanitizedParams }, safeReplacer)
          );
        }, 0);

        return originalEnqueueNativeCall.call(
          this,
          moduleID,
          methodID,
          sanitizedParams,
          onFail,
          onSucc
        );
      };

      proto.__bridgeArgGuardInstalled = true;
      setTimeout(() => {
        console.log('[BridgeArgGuard] Installed native argument guard');
      }, 0);
    }
  } catch (error) {
    setTimeout(() => {
      console.warn('[BridgeArgGuard] Failed to install guard', error);
    }, 0);
  }
}

// Initialize i18n
try {
  require('./localization');
  console.log('[BOOT] App localization loaded');
} catch (error) {
  console.error('[BOOT] App localization failed to load', error);
  throw error;
}

let SupabaseAuthProvider;
let useSupabaseAuth;
try {
  ({ SupabaseAuthProvider, useSupabaseAuth } = require('./auth/SupabaseAuthContext'));
  console.log('[BOOT] SupabaseAuthContext loaded');
} catch (error) {
  console.error('[BOOT] SupabaseAuthContext failed to load', error);
  throw error;
}

let PowerSyncProvider;
try {
  ({ PowerSyncProvider } = require('./database/PowerSyncProvider'));
  console.log('[BOOT] PowerSyncProvider loaded');
} catch (error) {
  console.error('[BOOT] PowerSyncProvider failed to load', error);
  throw error;
}

// Auth Screens
let LoginScreen;
let SignupScreen;
try {
  ({ LoginScreen } = require('./auth/screens/LoginScreen'));
  ({ SignupScreen } = require('./auth/screens/SignupScreen'));
  console.log('[BOOT] Auth screens loaded');
} catch (error) {
  console.error('[BOOT] Auth screens failed to load', error);
  throw error;
}

// Main Navigator (includes HomeScreen and all feature navigators)
let MainNavigator;
try {
  ({ MainNavigator } = require('./auth/navigation/MainNavigator'));
  console.log('[BOOT] MainNavigator loaded');
} catch (error) {
  console.error('[BOOT] MainNavigator failed to load', error);
  throw error;
}

// Error Boundary
class ErrorBoundary extends React.Component {
  state = { hasError: false, error: null };

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    const message = error?.message || String(error);
    const stack = error?.stack || 'no-error-stack';
    const componentStack = errorInfo?.componentStack || 'no-component-stack';
    console.log('[ErrorBoundary] message:', message);
    console.log('[ErrorBoundary] stack:', stack);
    console.log('[ErrorBoundary] componentStack:', componentStack);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      // Keep fallback minimal to avoid masking the original exception.
      return <View style={errorStyles.container} />;
    }
    return this.props.children;
  }
}

const errorStyles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1a1a2e',
    padding: 20,
  },
});

// Suppress warnings
LogBox.ignoreLogs([
  '[Reanimated] Reading from `value`',
  'setLayoutAnimationEnabledExperimental',
  'react-i18next',
]);

const AuthStack = createNativeStackNavigator();

function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="Signup" component={SignupScreen} />
    </AuthStack.Navigator>
  );
}

function RootNavigator() {
  const { user, isLoading } = useSupabaseAuth();

  if (isLoading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return user ? <MainNavigator /> : <AuthNavigator />;
}

function App() {
  console.log('[App] Rendering with MainNavigator...');

  useEffect(() => {
    if (__DEV__) {
      const duration = Date.now() - startupStart;
      try {
        const { logger } = require('./shared/logger');
        logger.child('App').info(`Startup Time: ${duration}ms`);
      } catch (e) {
        console.log(`[BOOT] Startup Time: ${duration}ms`);
      }
    }

    let unsubscribe;
    try {
      const { offlineStorageService } = require('./shared/offlineStorageService');
      unsubscribe = offlineStorageService.startSyncListener();
    } catch (err) {
      console.warn('[BOOT] Failed to start offline storage sync listener:', err);
    }
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <SupabaseAuthProvider>
          <PowerSyncProvider>
            <ThemeProvider>
              <ScreenProvider>
                <NotificationProvider>
                  <ToastProvider defaultPosition="bottom">
                    <CelebrationProvider>
                      <NavigationContainer>
                        <RootNavigator />
                      </NavigationContainer>
                    </CelebrationProvider>
                  </ToastProvider>
                </NotificationProvider>
              </ScreenProvider>
            </ThemeProvider>
          </PowerSyncProvider>
        </SupabaseAuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

let ExportedApp = App;
if (isObservabilityEnabled()) {
  try {
    const Sentry = require('@sentry/react-native');
    ExportedApp = Sentry.wrap(App);
  } catch (err) {
    // Fail-safe
  }
}
export default ExportedApp;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1a1a2e',
  },
});
