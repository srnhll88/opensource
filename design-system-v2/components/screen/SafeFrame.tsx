/**
 * Design System V2 - SafeFrame Component
 *
 * Pure safe area wrapper handling notch, Dynamic Island, home indicator, and horizontal edges.
 * This is a low-level component for fine-grained control over safe areas.
 *
 * Features:
 * - Configurable edges (top, bottom, left, right)
 * - Status bar control (style, hidden, translucent)
 * - Background color support
 * - Platform-aware defaults
 *
 * @version 1.0.0
 */

import { logger } from '../../../shared/logger';

const log = logger.child('SafeFrame');

import React, { memo, useEffect, useMemo } from 'react';
import { View, StatusBar, Platform, StyleSheet, ViewStyle } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import type { SafeFrameProps } from './types';

// ============================================================================
// COMPONENT
// ============================================================================

let hasWarnedSafeFrameDeprecation = false;

export const SafeFrame = memo<SafeFrameProps>(
  ({ children, edges = ['left', 'right'], bg, style, statusBar }) => {
    const { theme } = useTheme();
    const insets = useSafeAreaInsets();

    useEffect(() => {
      if (__DEV__ && !hasWarnedSafeFrameDeprecation) {
        hasWarnedSafeFrameDeprecation = true;
        // eslint-disable-next-line no-console
        log.warn(
          '[design-system-v2] SafeFrame is deprecated. Use Screen for all screen-level containers.'
        );
      }
    }, []);

    // Background color
    const backgroundColor = bg || theme.colors.background.primary;

    // Status bar configuration
    const statusBarStyle = useMemo(() => {
      if (statusBar?.style === 'auto' || !statusBar?.style) {
        return theme.isDark ? 'light-content' : 'dark-content';
      }
      return statusBar.style;
    }, [statusBar?.style, theme.isDark]);

    const statusBarBg = useMemo(() => {
      if (statusBar?.backgroundColor) {
        return statusBar.backgroundColor;
      }
      // Match background color for seamless appearance
      return backgroundColor;
    }, [statusBar?.backgroundColor, backgroundColor]);

    // Check which edges are enabled
    const hasTopEdge = edges.includes('top');
    const hasBottomEdge = edges.includes('bottom');

    // Container style with safe areas
    const containerStyle: ViewStyle = useMemo(
      () => ({
        flex: 1,
        backgroundColor,
        // Apply manual padding for edges not handled by SafeAreaView
        // This is useful when you want background color to extend into safe areas
      }),
      [backgroundColor]
    );

    return (
      <View style={[styles.root, { backgroundColor }]}>
        {/* Status Bar Configuration */}
        {!statusBar?.hidden && (
          <StatusBar
            barStyle={statusBarStyle}
            backgroundColor={statusBarBg}
            translucent={statusBar?.translucent ?? Platform.OS === 'android'}
            hidden={statusBar?.hidden}
          />
        )}

        {/* Manual top safe area if not using SafeAreaView for top */}
        {!hasTopEdge && (
          <View
            style={{ height: insets.top, backgroundColor }}
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          />
        )}

        {/* Main Content with SafeAreaView */}
        <SafeAreaView style={[containerStyle, style]} edges={edges}>
          {children}
        </SafeAreaView>

        {/* Manual bottom safe area if not using SafeAreaView for bottom */}
        {!hasBottomEdge && (
          <View
            style={{ height: insets.bottom, backgroundColor }}
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          />
        )}
      </View>
    );
  }
);

SafeFrame.displayName = 'SafeFrame';

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});

// ============================================================================
// EXPORTS
// ============================================================================

export default SafeFrame;
