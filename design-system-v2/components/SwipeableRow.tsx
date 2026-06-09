/**
 * Design System V2 - SwipeableRow Component
 *
 * Swipe-to-reveal actions on list items (archive, delete, etc.)
 *
 * Features:
 * - Left and right swipe actions
 * - Smooth spring animations with Reanimated
 * - Gesture handler based (no janky JS-driven gestures)
 * - Auto-close on action press
 * - Snap to action width
 * - Full swipe for primary action
 * - Haptic feedback at thresholds
 * - Theme-aware colors
 * - Accessibility: actions accessible via a11y menu
 *
 * @version 1.0.0
 * @updated 2026-02-10
 */

import React, { useCallback, useMemo, useRef, useImperativeHandle, forwardRef } from 'react';
import { StyleSheet, View, Pressable, ViewStyle } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
  interpolate,
  Extrapolate,
} from 'react-native-reanimated';
import { Text } from './Text';
import { Icon, FeatherIconName } from './Icon';
import { useTheme } from '../theme';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { spacing, touchTargets } from '../tokens';

// ============================================================================
// TYPES
// ============================================================================

export interface SwipeAction {
  /** Unique key */
  key: string;
  /** Feather icon */
  icon: FeatherIconName;
  /** Label text */
  label?: string;
  /** Background color */
  color: string;
  /** Icon/text color (default: white) */
  foregroundColor?: string;
  /** Width of the action button */
  width?: number;
  /** Handler */
  onPress: () => void;
}

export interface SwipeableRowProps {
  /** The row content */
  children: React.ReactNode;
  /** Actions revealed on right swipe (shown on left) */
  leftActions?: SwipeAction[];
  /** Actions revealed on left swipe (shown on right) */
  rightActions?: SwipeAction[];
  /** Enable full swipe to trigger first action */
  fullSwipeLeft?: boolean;
  /** Enable full swipe to trigger last right action */
  fullSwipeRight?: boolean;
  /** Callback when row opens */
  onOpen?: (direction: 'left' | 'right') => void;
  /** Callback when row closes */
  onClose?: () => void;
  /** Row height (auto if not set) */
  rowHeight?: number;
  /** Disabled state */
  disabled?: boolean;
  /** Style for the row container */
  style?: ViewStyle;
}

export interface SwipeableRowRef {
  close: () => void;
  openLeft: () => void;
  openRight: () => void;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const DEFAULT_ACTION_WIDTH = 72;
const FULL_SWIPE_THRESHOLD = 0.6; // 60% of screen width
const SPRING_CONFIG = { damping: 20, stiffness: 200 };

// ============================================================================
// COMPONENT
// ============================================================================

export const SwipeableRow = forwardRef<SwipeableRowRef, SwipeableRowProps>(
  (
    {
      children,
      leftActions = [],
      rightActions = [],
      fullSwipeLeft = false,
      fullSwipeRight = false,
      onOpen,
      onClose,
      rowHeight,
      disabled = false,
      style,
    },
    ref
  ) => {
    const { theme } = useTheme();
    const { trigger: triggerHaptic } = useHaptic();
    const { reduceMotion, screenReader } = useAccessibilitySnapshot();
    const shouldAnimateVisuals = !reduceMotion && !screenReader;

    const translateX = useSharedValue(0);
    const startX = useSharedValue(0);
    const isOpen = useRef(false);
    const hapticTriggered = useSharedValue(false);

    const leftWidth = leftActions.reduce((sum, a) => sum + (a.width || DEFAULT_ACTION_WIDTH), 0);
    const rightWidth = rightActions.reduce((sum, a) => sum + (a.width || DEFAULT_ACTION_WIDTH), 0);

    // ============================================================================
    // REF METHODS
    // ============================================================================

    const close = useCallback(() => {
      translateX.value = shouldAnimateVisuals
        ? withSpring(0, SPRING_CONFIG)
        : withTiming(0, { duration: 0 });
      isOpen.current = false;
      onClose?.();
    }, [onClose, shouldAnimateVisuals, translateX]);

    const openLeft = useCallback(() => {
      translateX.value = shouldAnimateVisuals
        ? withSpring(leftWidth, SPRING_CONFIG)
        : withTiming(leftWidth, { duration: 0 });
      isOpen.current = true;
      onOpen?.('left');
    }, [leftWidth, onOpen, shouldAnimateVisuals, translateX]);

    const openRight = useCallback(() => {
      translateX.value = shouldAnimateVisuals
        ? withSpring(-rightWidth, SPRING_CONFIG)
        : withTiming(-rightWidth, { duration: 0 });
      isOpen.current = true;
      onOpen?.('right');
    }, [onOpen, rightWidth, shouldAnimateVisuals, translateX]);

    useImperativeHandle(ref, () => ({ close, openLeft, openRight }));

    // ============================================================================
    // GESTURE
    // ============================================================================

    const handleHaptic = useCallback(() => {
      if (!screenReader) {
        triggerHaptic('light');
      }
    }, [screenReader, triggerHaptic]);

    const handleFullSwipeLeft = useCallback(() => {
      const firstAction = leftActions[0];
      if (firstAction) {
        if (!screenReader) {
          triggerHaptic('medium');
        }
        close();
        firstAction.onPress();
      }
    }, [close, leftActions, screenReader, triggerHaptic]);

    const handleFullSwipeRight = useCallback(() => {
      const lastAction = rightActions[rightActions.length - 1];
      if (lastAction) {
        if (!screenReader) {
          triggerHaptic('medium');
        }
        close();
        lastAction.onPress();
      }
    }, [close, rightActions, screenReader, triggerHaptic]);

    const pan = Gesture.Pan()
      .enabled(!disabled)
      .activeOffsetX([-10, 10])
      .failOffsetY([-5, 5])
      .onStart(() => {
        startX.value = translateX.value;
        hapticTriggered.value = false;
      })
      .onUpdate((event) => {
        let newX = startX.value + event.translationX;

        // Clamp based on available actions
        if (leftActions.length === 0) newX = Math.min(0, newX);
        if (rightActions.length === 0) newX = Math.max(0, newX);

        // Rubber band past action width
        if (newX > leftWidth && !fullSwipeLeft) {
          newX = leftWidth + (newX - leftWidth) * 0.3;
        }
        if (newX < -rightWidth && !fullSwipeRight) {
          newX = -rightWidth + (newX + rightWidth) * 0.3;
        }

        translateX.value = newX;

        // Haptic at threshold
        if (!hapticTriggered.value && Math.abs(newX) > 50) {
          hapticTriggered.value = true;
          runOnJS(handleHaptic)();
        }
      })
      .onEnd((event) => {
        const velocity = event.velocityX;
        const currentX = translateX.value;

        // Full swipe detection
        if (fullSwipeLeft && currentX > leftWidth * 2) {
          translateX.value = withTiming(400, { duration: 200 });
          runOnJS(handleFullSwipeLeft)();
          return;
        }
        if (fullSwipeRight && currentX < -rightWidth * 2) {
          translateX.value = withTiming(-400, { duration: 200 });
          runOnJS(handleFullSwipeRight)();
          return;
        }

        // Snap logic
        if (currentX > 0) {
          // Swiped right (showing left actions)
          if (currentX > leftWidth * 0.5 || velocity > 500) {
            translateX.value = withSpring(leftWidth, SPRING_CONFIG);
            runOnJS(onOpen || (() => {}))('left');
          } else {
            translateX.value = withSpring(0, SPRING_CONFIG);
            runOnJS(onClose || (() => {}))();
          }
        } else if (currentX < 0) {
          // Swiped left (showing right actions)
          if (currentX < -rightWidth * 0.5 || velocity < -500) {
            translateX.value = withSpring(-rightWidth, SPRING_CONFIG);
            runOnJS(onOpen || (() => {}))('right');
          } else {
            translateX.value = withSpring(0, SPRING_CONFIG);
            runOnJS(onClose || (() => {}))();
          }
        }
      });

    // ============================================================================
    // ANIMATED STYLES
    // ============================================================================

    const rowStyle = useAnimatedStyle(() => ({
      transform: [{ translateX: translateX.value }],
    }));

    const leftActionsStyle = useAnimatedStyle(() => ({
      width: Math.max(0, translateX.value),
    }));

    const rightActionsStyle = useAnimatedStyle(() => ({
      width: Math.max(0, -translateX.value),
    }));

    // ============================================================================
    // RENDER
    // ============================================================================

    const handleActionPress = useCallback(
      (action: SwipeAction) => {
        if (!screenReader) {
          triggerHaptic('light');
        }
        close();
        action.onPress();
      },
      [close, screenReader, triggerHaptic]
    );

    return (
      <View style={[styles.container, style]}>
        {/* Left actions (behind, left side) */}
        {leftActions.length > 0 && (
          <Reanimated.View style={[styles.actionsLeft, leftActionsStyle]}>
            <View style={styles.actionsRow}>
              {leftActions.map((action) => (
                <Pressable
                  key={action.key}
                  accessible
                  accessibilityRole="button"
                  accessibilityLabel={action.label || action.key}
                  accessibilityHint="Activates this swipe action"
                  onPress={() => handleActionPress(action)}
                  style={({ pressed }) => [
                    styles.actionButton,
                    {
                      backgroundColor: action.color,
                      width: Math.max(action.width || DEFAULT_ACTION_WIDTH, touchTargets.minimum),
                    },
                    pressed && { opacity: 0.86 },
                  ]}
                >
                  <Icon name={action.icon} size={22} color={action.foregroundColor || '#FFFFFF'} />
                  {action.label && (
                    <Text
                      size={11}
                      color={action.foregroundColor || '#FFFFFF'}
                      weight="medium"
                      style={styles.actionLabel}
                    >
                      {action.label}
                    </Text>
                  )}
                </Pressable>
              ))}
            </View>
          </Reanimated.View>
        )}

        {/* Right actions (behind, right side) */}
        {rightActions.length > 0 && (
          <Reanimated.View style={[styles.actionsRight, rightActionsStyle]}>
            <View style={styles.actionsRow}>
              {rightActions.map((action) => (
                <Pressable
                  key={action.key}
                  accessible
                  accessibilityRole="button"
                  accessibilityLabel={action.label || action.key}
                  accessibilityHint="Activates this swipe action"
                  onPress={() => handleActionPress(action)}
                  style={({ pressed }) => [
                    styles.actionButton,
                    {
                      backgroundColor: action.color,
                      width: Math.max(action.width || DEFAULT_ACTION_WIDTH, touchTargets.minimum),
                    },
                    pressed && { opacity: 0.86 },
                  ]}
                >
                  <Icon name={action.icon} size={22} color={action.foregroundColor || '#FFFFFF'} />
                  {action.label && (
                    <Text
                      size={11}
                      color={action.foregroundColor || '#FFFFFF'}
                      weight="medium"
                      style={styles.actionLabel}
                    >
                      {action.label}
                    </Text>
                  )}
                </Pressable>
              ))}
            </View>
          </Reanimated.View>
        )}

        {/* Main row content */}
        <GestureDetector gesture={pan}>
          <Reanimated.View
            style={[
              styles.row,
              { backgroundColor: theme.colors.surface.primary },
              rowHeight ? { height: rowHeight } : {},
              rowStyle,
            ]}
          >
            {children}
          </Reanimated.View>
        </GestureDetector>
      </View>
    );
  }
);

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    position: 'relative',
  },
  row: {
    zIndex: 1,
  },
  actionsLeft: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  actionsRight: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    overflow: 'hidden',
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  actionsRow: {
    flexDirection: 'row',
    height: '100%',
  },
  actionButton: {
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    minWidth: touchTargets.minimum,
    minHeight: touchTargets.minimum,
    paddingHorizontal: spacing[2],
  },
  actionLabel: {
    marginTop: spacing[1],
  },
});

export default SwipeableRow;
