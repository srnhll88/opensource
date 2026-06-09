/**
 * Design System V2 - Collapsible Component
 *
 * Single-item collapsible section (lighter than Accordion).
 *
 * Features:
 * - Animated expand/collapse with Reanimated
 * - Measured content height for smooth animation
 * - Chevron rotation indicator
 * - Custom trigger component
 * - Controlled and uncontrolled modes
 * - Theme-aware
 * - Accessibility
 *
 * @version 1.0.0
 * @updated 2026-02-10
 */

import React, { useState, useCallback, useEffect } from 'react';
import { StyleSheet, View, Pressable, ViewStyle, LayoutChangeEvent } from 'react-native';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { Text } from './Text';
import { Icon, FeatherIconName } from './Icon';
import { useTheme } from '../theme';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { spacing, borderRadius, touchTargets } from '../tokens';

// ============================================================================
// TYPES
// ============================================================================

export interface CollapsibleProps {
  /** Header title */
  title: string;
  /** Optional subtitle */
  subtitle?: string;
  /** Header icon */
  icon?: FeatherIconName;
  /** Collapsible content */
  children: React.ReactNode;
  /** Controlled expanded state */
  expanded?: boolean;
  /** Default expanded state (uncontrolled) */
  defaultExpanded?: boolean;
  /** Called when expanded state changes */
  onExpandedChange?: (expanded: boolean) => void;
  /** Custom trigger component (replaces default header) */
  trigger?: (props: { expanded: boolean; toggle: () => void }) => React.ReactNode;
  /** Disable expand/collapse */
  disabled?: boolean;
  /** Animation duration in ms */
  duration?: number;
  /** Show border around the collapsible */
  bordered?: boolean;
  /** Style override */
  style?: ViewStyle;
  /** Content container style */
  contentStyle?: ViewStyle;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const Collapsible: React.FC<CollapsibleProps> = ({
  title,
  subtitle,
  icon,
  children,
  expanded: controlledExpanded,
  defaultExpanded = false,
  onExpandedChange,
  trigger,
  disabled = false,
  duration = 250,
  bordered = false,
  style,
  contentStyle,
}) => {
  const { theme } = useTheme();
  const { selection } = useHaptic();
  const { screenReader, reduceMotion } = useAccessibilitySnapshot();
  const shouldAnimateVisuals = !reduceMotion && !screenReader;

  const [internalExpanded, setInternalExpanded] = useState(defaultExpanded);
  const isExpanded = controlledExpanded ?? internalExpanded;

  const [contentHeight, setContentHeight] = useState(0);
  const animatedHeight = useSharedValue(defaultExpanded ? 1 : 0);
  const chevronRotation = useSharedValue(defaultExpanded ? 1 : 0);

  useEffect(() => {
    animatedHeight.value = withTiming(isExpanded ? 1 : 0, {
      duration: shouldAnimateVisuals ? duration : 0,
      easing: Easing.inOut(Easing.cubic),
    });
    chevronRotation.value = withTiming(isExpanded ? 1 : 0, {
      duration: shouldAnimateVisuals ? duration : 0,
      easing: Easing.out(Easing.cubic),
    });
  }, [isExpanded, duration, animatedHeight, chevronRotation, shouldAnimateVisuals]);

  const toggle = useCallback(() => {
    if (disabled) return;
    if (!screenReader) {
      selection();
    }
    const newValue = !isExpanded;
    setInternalExpanded(newValue);
    onExpandedChange?.(newValue);
  }, [disabled, isExpanded, onExpandedChange, selection, screenReader]);

  const onContentLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const height = event.nativeEvent.layout.height;
      if (height > 0 && Math.abs(height - contentHeight) > 1) {
        setContentHeight(height);
      }
    },
    [contentHeight]
  );

  // ============================================================================
  // ANIMATED STYLES
  // ============================================================================

  const contentAnimatedStyle = useAnimatedStyle(() => ({
    height: contentHeight > 0 ? animatedHeight.value * contentHeight : undefined,
    opacity: animatedHeight.value,
    overflow: 'hidden' as const,
  }));

  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${chevronRotation.value * 180}deg` }],
  }));

  // ============================================================================
  // STYLES
  // ============================================================================

  const containerStyle: ViewStyle = {
    ...(bordered
      ? {
          borderWidth: 1,
          borderColor: theme.colors.border.primary,
          borderRadius: borderRadius.md,
          overflow: 'hidden',
        }
      : {}),
  };

  // ============================================================================
  // RENDER
  // ============================================================================

  return (
    <View style={[containerStyle, style]}>
      {/* Trigger */}
      {trigger ? (
        trigger({ expanded: isExpanded, toggle })
      ) : (
        <Pressable
          onPress={toggle}
          disabled={disabled}
          style={[
            styles.header,
            bordered && styles.headerBordered,
            disabled && styles.headerDisabled,
          ]}
          accessible
          accessibilityRole="button"
          accessibilityLabel={title}
          accessibilityState={{ expanded: isExpanded }}
          accessibilityHint={isExpanded ? 'Double tap to collapse' : 'Double tap to expand'}
        >
          <View style={styles.headerContent}>
            {icon && <Icon name={icon} size={20} color={theme.colors.text.secondary} />}
            <View style={styles.headerText}>
              <Text size={15} weight="medium" color={theme.colors.text.primary}>
                {title}
              </Text>
              {subtitle && (
                <Text size={13} color={theme.colors.text.secondary}>
                  {subtitle}
                </Text>
              )}
            </View>
          </View>

          <Reanimated.View style={chevronStyle}>
            <Icon name="chevron-down" size={20} color={theme.colors.text.tertiary} />
          </Reanimated.View>
        </Pressable>
      )}

      {/* Content */}
      <Reanimated.View style={contentAnimatedStyle}>
        <View
          onLayout={onContentLayout}
          style={[styles.content, contentStyle]}
          importantForAccessibility={isExpanded ? 'auto' : 'no-hide-descendants'}
        >
          {children}
        </View>
      </Reanimated.View>
    </View>
  );
};

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[1],
    minHeight: touchTargets.minimum,
  },
  headerBordered: {
    paddingHorizontal: spacing[4],
  },
  headerDisabled: {
    opacity: 0.5,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    flex: 1,
  },
  headerText: {
    flex: 1,
    gap: spacing[0.5],
  },
  content: {
    paddingHorizontal: spacing[1],
    paddingBottom: spacing[3],
  },
});

export default Collapsible;
