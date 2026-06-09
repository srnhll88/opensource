/**
 * Design System V2 - KeyboardAwareView Component
 *
 * Automatically adjusts view when keyboard appears.
 * Combines KeyboardAvoidingView + ScrollView + Optional SafeAreaView.
 *
 * @version 2.1.0
 * @updated 2025-12-01
 */

import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ViewStyle,
  KeyboardAvoidingViewProps,
  ScrollViewProps,
  TouchableWithoutFeedback,
  Keyboard,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { spacing } from '../tokens';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';

export interface KeyboardAwareViewProps extends KeyboardAvoidingViewProps {
  children: React.ReactNode;
  /** Enable scrolling (default: true) */
  scrollEnabled?: boolean;
  /** ScrollView props */
  scrollViewProps?: ScrollViewProps;
  /** Enable safe area (default: false) */
  safeArea?: boolean;
  /** Dismiss keyboard on tap outside (default: false) */
  dismissOnTap?: boolean;
  style?: ViewStyle;
  contentContainerStyle?: ViewStyle;
}

export const KeyboardAwareView: React.FC<KeyboardAwareViewProps> = ({
  children,
  scrollEnabled = true,
  scrollViewProps = {},
  safeArea = false,
  dismissOnTap = false,
  style,
  contentContainerStyle,
  behavior,
  keyboardVerticalOffset = 0,
  ...props
}) => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { screenReader } = useAccessibilitySnapshot();
  const defaultBehavior = Platform.OS === 'ios' ? 'padding' : 'height';
  const resolvedKeyboardOffset = keyboardVerticalOffset + (safeArea ? insets.top : 0);

  const keyboardContent = (
    <KeyboardAvoidingView
      behavior={behavior || defaultBehavior}
      keyboardVerticalOffset={resolvedKeyboardOffset}
      style={[{ flex: 1 }, style]}
      {...props}
    >
      {scrollEnabled ? (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={dismissOnTap && !screenReader ? 'interactive' : 'on-drag'}
          automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
          contentInsetAdjustmentBehavior={safeArea ? 'automatic' : 'always'}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            { flexGrow: 1, paddingBottom: Math.max(insets.bottom, spacing[3]) },
            contentContainerStyle,
          ]}
          {...scrollViewProps}
        >
          {children}
        </ScrollView>
      ) : (
        children
      )}
    </KeyboardAvoidingView>
  );

  const content = dismissOnTap ? (
    <TouchableWithoutFeedback
      accessibilityRole="button"
      accessibilityLabel="Dismiss keyboard"
      onPress={screenReader ? undefined : Keyboard.dismiss}
      accessible={false}
    >
      {keyboardContent}
    </TouchableWithoutFeedback>
  ) : (
    keyboardContent
  );

  if (safeArea) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background.primary }}>
        {content}
      </SafeAreaView>
    );
  }

  return content;
};

export default KeyboardAwareView;
