/**
 * Design System V2 - SpeedDial Component
 *
 * Expandable FAB with multiple actions radiating outward.
 *
 * Features:
 * - Staggered spring animations for child actions
 * - Backdrop overlay when expanded
 * - Icon rotation on toggle
 * - Gradient and glow support
 * - Labels on hover/expanded state
 * - Haptic feedback
 * - Theme-aware
 * - Full accessibility
 *
 * @version 1.0.0
 * @updated 2026-02-10
 */

import React, { useState, useCallback, useMemo } from 'react';
import { StyleSheet, View, Pressable, ViewStyle, Platform, ColorValue } from 'react-native';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  interpolate,
  Extrapolate,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './Text';
import { Icon, FeatherIconName } from './Icon';
import { useTheme } from '../theme';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { gradients, GradientName } from '../tokens';
import { spacing, borderRadius, touchTargets } from '../tokens';
import { iconSize } from '../tokens';
import { useBottomChrome } from './navigation';

// ============================================================================
// TYPES
// ============================================================================

export interface SpeedDialAction {
  /** Unique key */
  key: string;
  /** Feather icon name */
  icon: FeatherIconName;
  /** Label text */
  label: string;
  /** Action handler */
  onPress: () => void;
  /** Custom background color */
  color?: string;
  /** Disabled state */
  disabled?: boolean;
}

export interface SpeedDialProps {
  /** Child actions */
  actions: SpeedDialAction[];
  /** Main FAB icon (default: 'plus') */
  icon?: FeatherIconName;
  /** Icon when expanded (default: 'x') */
  openIcon?: FeatherIconName;
  /** FAB gradient */
  gradient?: GradientName;
  /** FAB background color (when no gradient) */
  color?: string;
  /** Icon color */
  iconColor?: string;
  /** Position on screen */
  position?: 'bottom-right' | 'bottom-left' | 'bottom-center';
  /** Whether to show overlay when expanded */
  overlay?: boolean;
  /** Controlled open state */
  open?: boolean;
  /** Callback when open state changes */
  onOpenChange?: (open: boolean) => void;
  /** Style override */
  style?: ViewStyle;
}

// ============================================================================
// COMPONENT
// ============================================================================

const FAB_SIZE = spacing[14]; // 56
const MINI_FAB_SIZE = touchTargets.minimum; // 44
const ACTION_GAP = spacing[4]; // 16

type SpeedDialGradientColors = readonly [ColorValue, ColorValue, ...ColorValue[]];
type SpeedDialTransform = NonNullable<ViewStyle['transform']>;

function toGradientColors(colors: readonly string[]): SpeedDialGradientColors {
  return colors as SpeedDialGradientColors;
}

export const SpeedDial: React.FC<SpeedDialProps> = ({
  actions,
  icon = 'plus',
  openIcon = 'x',
  gradient = 'primary',
  color,
  iconColor,
  position = 'bottom-right',
  overlay = true,
  open: controlledOpen,
  onOpenChange,
  style,
}) => {
  const { theme } = useTheme();
  const { trigger: triggerHaptic } = useHaptic();
  const insets = useSafeAreaInsets();
  const { reduceMotion, screenReader } = useAccessibilitySnapshot();
  const shouldAnimateVisuals = !reduceMotion && !screenReader;
  const { height: bottomChromeHeight } = useBottomChrome();

  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = controlledOpen ?? internalOpen;
  const progress = useSharedValue(0);

  const gradientColors = gradients[gradient] || gradients.primary;
  const fabColor = color || theme.colors.interactive.primary;
  const fabIconColor = iconColor || theme.colors.text.inverse;

  const setOpen = useCallback(
    (value: boolean) => {
      setInternalOpen(value);
      onOpenChange?.(value);
      progress.value = shouldAnimateVisuals
        ? withSpring(value ? 1 : 0, { damping: 12, stiffness: 180 })
        : value
          ? 1
          : 0;
    },
    [onOpenChange, progress, shouldAnimateVisuals]
  );

  const handleToggle = useCallback(() => {
    if (!screenReader) {
      triggerHaptic('medium');
    }
    setOpen(!isOpen);
  }, [isOpen, setOpen, triggerHaptic, screenReader]);

  const handleActionPress = useCallback(
    (action: SpeedDialAction) => {
      if (action.disabled) return;
      if (!screenReader) {
        triggerHaptic('light');
      }
      setOpen(false);
      action.onPress();
    },
    [setOpen, triggerHaptic, screenReader]
  );

  // ============================================================================
  // ANIMATED STYLES
  // ============================================================================

  const mainIconStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${interpolate(progress.value, [0, 1], [0, 45])}deg` }],
  }));

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: progress.value * 0.4,
  }));

  // ============================================================================
  // POSITION STYLES
  // ============================================================================

  const positionStyle = useMemo((): ViewStyle => {
    const bottomBase =
      Math.max(insets.bottom, spacing[4]) +
      spacing[2] +
      (bottomChromeHeight > 0 ? bottomChromeHeight : 0);
    switch (position) {
      case 'bottom-left':
        return { position: 'absolute', bottom: bottomBase, left: spacing[4] };
      case 'bottom-center':
        return { position: 'absolute', bottom: bottomBase, alignSelf: 'center' };
      case 'bottom-right':
      default:
        return { position: 'absolute', bottom: bottomBase, right: spacing[4] };
    }
  }, [bottomChromeHeight, insets.bottom, position]);

  // ============================================================================
  // RENDER
  // ============================================================================

  return (
    <>
      {/* Overlay */}
      {overlay && (
        <Reanimated.View
          style={[StyleSheet.absoluteFill, { backgroundColor: '#000' }, overlayStyle]}
          pointerEvents={isOpen ? 'auto' : 'none'}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setOpen(false)}
            accessibilityRole="button"
            accessibilityLabel="Close actions"
            accessibilityHint="Dismiss the speed dial menu"
          />
        </Reanimated.View>
      )}

      <View style={[positionStyle, styles.container, style]}>
        {/* Action buttons (stacked above main FAB) */}
        {actions.map((action, index) => (
          <SpeedDialActionItem
            key={action.key}
            action={action}
            index={index}
            total={actions.length}
            progress={progress}
            theme={theme}
            isOpen={isOpen}
            onPress={() => handleActionPress(action)}
          />
        ))}

        {/* Main FAB */}
        <Pressable
          onPress={handleToggle}
          style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}
          accessible
          accessibilityRole="button"
          accessibilityLabel={isOpen ? 'Close actions' : 'Open actions'}
          accessibilityState={{ expanded: isOpen }}
        >
          {gradient && !color ? (
            <LinearGradient
              colors={toGradientColors(gradientColors)}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[
                styles.fab,
                styles.fabGradient,
                Platform.OS === 'ios' && {
                  shadowColor: theme.colors.interactive.primary,
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.3,
                  shadowRadius: 8,
                },
              ]}
            >
              <Reanimated.View style={mainIconStyle}>
                <Icon name={isOpen ? openIcon : icon} size={iconSize.xl} color={fabIconColor} />
              </Reanimated.View>
            </LinearGradient>
          ) : (
            <View style={[styles.fab, { backgroundColor: fabColor }]}>
              <Reanimated.View style={mainIconStyle}>
                <Icon name={isOpen ? openIcon : icon} size={iconSize.xl} color={fabIconColor} />
              </Reanimated.View>
            </View>
          )}
        </Pressable>
      </View>
    </>
  );
};

// ============================================================================
// ACTION ITEM SUB-COMPONENT
// ============================================================================

interface SpeedDialActionItemProps {
  action: SpeedDialAction;
  index: number;
  total: number;
  progress: Reanimated.SharedValue<number>;
  theme: any;
  isOpen: boolean;
  onPress: () => void;
}

const SpeedDialActionItem: React.FC<SpeedDialActionItemProps> = React.memo(
  ({ action, index, total, progress, theme, isOpen, onPress }) => {
    const animatedStyle = useAnimatedStyle(() => {
      const translateY = interpolate(
        progress.value,
        [0, 1],
        [(index + 1) * (MINI_FAB_SIZE + ACTION_GAP), 0],
        Extrapolate.CLAMP
      );
      const opacity = interpolate(progress.value, [0, 0.3, 1], [0, 0, 1], Extrapolate.CLAMP);
      const scale = interpolate(progress.value, [0, 1], [0.5, 1], Extrapolate.CLAMP);

      const transforms: SpeedDialTransform = [{ translateY }, { scale }];

      return {
        opacity,
        transform: transforms,
      };
    }, [index]);

    const actionBg = action.color || theme.colors.surface.elevated;
    const actionIconColor = action.color ? theme.colors.text.inverse : theme.colors.text.primary;

    return (
      <Reanimated.View
        style={[styles.actionRow, animatedStyle]}
        pointerEvents={isOpen ? 'auto' : 'none'}
      >
        {/* Label */}
        <View
          style={[styles.actionLabel, { backgroundColor: theme.colors.surface.elevated }]}
          accessible={false}
          pointerEvents="none"
        >
          <Text size={13} weight="medium" color={theme.colors.text.primary} numberOfLines={1}>
            {action.label}
          </Text>
        </View>

        {/* Mini FAB */}
        <Pressable
          onPress={onPress}
          disabled={action.disabled}
          style={({ pressed }) => [
            styles.miniFab,
            {
              backgroundColor: actionBg,
              opacity: action.disabled ? 0.5 : pressed ? 0.85 : 1,
            },
          ]}
          accessible
          accessibilityRole="button"
          accessibilityLabel={action.label}
          accessibilityState={{ disabled: action.disabled }}
          accessibilityHint="Activates a speed dial action"
          importantForAccessibility={isOpen ? 'auto' : 'no-hide-descendants'}
        >
          <Icon name={action.icon} size={iconSize.lg} color={actionIconColor} />
        </Pressable>
      </Reanimated.View>
    );
  }
);

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    alignItems: 'flex-end',
    gap: spacing[3],
    zIndex: 9999,
  },
  fab: {
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
      },
      android: { elevation: 8 },
    }),
  },
  fabGradient: {},
  fabPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.92 }],
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  actionLabel: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1.5],
    borderRadius: borderRadius.sm,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: { elevation: 3 },
    }),
  },
  miniFab: {
    width: MINI_FAB_SIZE,
    height: MINI_FAB_SIZE,
    borderRadius: MINI_FAB_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 6,
      },
      android: { elevation: 6 },
    }),
  },
});

export default SpeedDial;
