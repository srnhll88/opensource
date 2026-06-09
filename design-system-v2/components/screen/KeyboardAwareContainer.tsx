/**
 * Design System V2 - KeyboardAwareContainer Component
 *
 * Smart keyboard handling with auto-scroll to focused TextInput.
 *
 * Features:
 * - Auto-scroll to focused input when keyboard appears
 * - Configurable scroll offset
 * - Dismiss keyboard on tap outside
 * - Works with ScrollView and FlatList
 * - Platform-aware keyboard behavior
 *
 * @version 1.0.0
 */

import React, { memo, useCallback, useEffect } from 'react';
import {
  View,
  KeyboardAvoidingView,
  Pressable,
  Keyboard,
  Platform,
  StyleSheet,
  TextInput,
  findNodeHandle,
  UIManager,
  ScrollView,
  FlatList,
} from 'react-native';
import Reanimated, { useAnimatedStyle } from 'react-native-reanimated';
import { useScreenSafe } from './ScreenProvider';
import type { KeyboardAwareContainerProps } from './types';

// ============================================================================
// CONSTANTS
// ============================================================================

const DEFAULT_SCROLL_OFFSET = 80;
const KEYBOARD_OFFSET_IOS = 0;
const KEYBOARD_OFFSET_ANDROID = 0;

// ============================================================================
// ANIMATED COMPONENTS
// ============================================================================

const AnimatedView = Reanimated.createAnimatedComponent(View);

// ============================================================================
// COMPONENT
// ============================================================================

export const KeyboardAwareContainer = memo<KeyboardAwareContainerProps>(
  ({
    children,
    enabled = true,
    scrollToInput = true,
    scrollToInputOffset = DEFAULT_SCROLL_OFFSET,
    dismissOnTap = false,
    scrollRef,
    style,
  }) => {
    const screenContext = useScreenSafe();

    // ============================================================================
    // AUTO-SCROLL TO FOCUSED INPUT
    // ============================================================================

    const scrollToFocusedInput = useCallback(() => {
      if (!scrollToInput || !scrollRef?.current) return;

      // Get currently focused input
      const focusedInput = TextInput.State.currentlyFocusedInput?.();
      if (!focusedInput) return;

      const scrollView = scrollRef.current as any;
      const nodeHandle = findNodeHandle(focusedInput as any);
      if (!nodeHandle || !scrollView) return;

      // Prefer native keyboard-aware responder behavior when available.
      const responder =
        typeof scrollView.getScrollResponder === 'function'
          ? scrollView.getScrollResponder()
          : scrollView;

      if (typeof responder?.scrollResponderScrollNativeHandleToKeyboard === 'function') {
        responder.scrollResponderScrollNativeHandleToKeyboard(
          nodeHandle,
          scrollToInputOffset,
          true
        );
        return;
      }

      // Measure the focused input position
      UIManager.measureInWindow(nodeHandle, (x, y, width, height) => {
        if (!scrollRef?.current) return;

        const fallbackScrollView = scrollRef.current;
        const keyboardHeight = screenContext?.keyboard.height ?? 300;

        // Calculate if input is below keyboard
        const screenHeight = screenContext?.dimensions.height ?? 800;
        const visibleAreaBottom = screenHeight - keyboardHeight;
        const inputBottom = y + height + scrollToInputOffset;

        if (inputBottom > visibleAreaBottom) {
          // Need to scroll up
          const scrollAmount = inputBottom - visibleAreaBottom + scrollToInputOffset;

          if ('scrollTo' in fallbackScrollView) {
            // ScrollView
            (fallbackScrollView as ScrollView).scrollTo({
              y: scrollAmount,
              animated: true,
            });
          } else if ('scrollToOffset' in fallbackScrollView) {
            // FlatList
            (fallbackScrollView as FlatList<any>).scrollToOffset({
              offset: scrollAmount,
              animated: true,
            });
          }
        }
      });
    }, [scrollToInput, scrollRef, screenContext, scrollToInputOffset]);

    // ============================================================================
    // KEYBOARD LISTENERS
    // ============================================================================

    useEffect(() => {
      if (!enabled || !scrollToInput) return;

      const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';

      const subscription = Keyboard.addListener(showEvent, () => {
        // Small delay to ensure input is focused and measured correctly
        setTimeout(scrollToFocusedInput, 100);
      });

      return () => {
        subscription.remove();
      };
    }, [enabled, scrollToInput, scrollToFocusedInput]);

    // ============================================================================
    // ANIMATED PADDING (reacts to keyboard height)
    // ============================================================================

    const animatedPaddingStyle = useAnimatedStyle(() => {
      if (!enabled || !screenContext?.keyboard.animatedHeight) {
        return {};
      }

      // KeyboardAvoidingView already adjusts layout; avoid double offset.
      // Applying extra keyboard-height padding on Android creates a large gap above keyboard.
      if (Platform.OS === 'android') return {};

      return {};
    }, [enabled, screenContext?.keyboard.animatedHeight]);

    // ============================================================================
    // RENDER
    // ============================================================================

    if (!enabled) {
      return <View style={[styles.container, style]}>{children}</View>;
    }

    // Wrap content for keyboard dismissal
    let content = (
      <AnimatedView style={[styles.container, style, animatedPaddingStyle]}>
        {children}
      </AnimatedView>
    );

    // Add tap to dismiss if enabled
    if (dismissOnTap) {
      content = (
        <Pressable
          onPress={Keyboard.dismiss}
          accessibilityRole="button"
          accessibilityLabel="Dismiss keyboard"
          accessible={false}
          style={styles.container}
        >
          {content}
        </Pressable>
      );
    }

    // Wrap with KeyboardAvoidingView
    return (
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={
          Platform.OS === 'ios' ? KEYBOARD_OFFSET_IOS : KEYBOARD_OFFSET_ANDROID
        }
        style={styles.container}
      >
        {content}
      </KeyboardAvoidingView>
    );
  }
);

KeyboardAwareContainer.displayName = 'KeyboardAwareContainer';

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

// ============================================================================
// EXPORTS
// ============================================================================

export default KeyboardAwareContainer;
