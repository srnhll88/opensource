/**
 * Design System V2 - Spotlight Card Component
 *
 * Card with spotlight/flashlight hover effect.
 *
 * Features:
 * - Spotlight follows touch/cursor
 * - Gradient spotlight glow
 * - Multiple spotlight colors
 * - Fade-in/out on touch
 *
 * @version 8.0.0 - Premium Edition
 * @created 2025-12-25
 */

import React, { useCallback, useMemo, useState } from 'react';
import { View, Pressable, StyleSheet, ViewProps, GestureResponderEvent } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  interpolate,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView as SurfaceBlurView } from '../components/BlurView';
import { useTheme } from '../theme';
import { announceAccessibility, useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useHaptic } from '../hooks/useHaptic';
import { spacing, borderRadius, touchTargets } from '../tokens';
import { withOpacity } from '../utils/colorUtils';

// ============================================================================
// TYPES
// ============================================================================

export type SpotlightColor = 'white' | 'primary' | 'cyan' | 'rose' | 'gold' | 'rainbow';
export type SpotlightSize = 'sm' | 'md' | 'lg' | 'xl';

export interface SpotlightCardProps extends ViewProps {
  children: React.ReactNode;
  /** Spotlight color */
  spotlightColor?: SpotlightColor;
  /** Spotlight size */
  spotlightSize?: SpotlightSize;
  /** Spotlight opacity (0-1) */
  spotlightOpacity?: number;
  /** Card has glass background */
  glass?: boolean;
  /** Glass blur intensity */
  glassIntensity?: number;
  /** Border radius */
  borderRadius?: number;
  /** Disable spotlight effect */
  disabled?: boolean;
  /** Card is pressable */
  onPress?: () => void;
  /** Padding inside card */
  padding?: number;
}

// ============================================================================
// SPRING CONFIGURATION
// ============================================================================

const SPRING_CONFIG = {
  damping: 20,
  stiffness: 200,
  mass: 1,
};

// ============================================================================
// SIZE CONFIGURATION
// ============================================================================

const SIZE_CONFIG: Record<SpotlightSize, number> = {
  sm: 100,
  md: 150,
  lg: 200,
  xl: 300,
};

// ============================================================================
// SPOTLIGHT CARD COMPONENT
// ============================================================================

export const SpotlightCard: React.FC<SpotlightCardProps> = ({
  children,
  spotlightColor = 'white',
  spotlightSize = 'md',
  spotlightOpacity = 0.15,
  glass = true,
  glassIntensity = 40,
  borderRadius: customBorderRadius = borderRadius.xl,
  disabled = false,
  onPress,
  padding = spacing[4],
  style,
  ...viewProps
}) => {
  const { theme, isDark } = useTheme();
  const { reduceMotion, screenReader } = useAccessibilitySnapshot();
  const { selection } = useHaptic();
  const [layout, setLayout] = useState({ width: 0, height: 0 });
  const shouldAnimate = !reduceMotion && !screenReader;

  // Spotlight position and visibility
  const spotlightX = useSharedValue(0);
  const spotlightY = useSharedValue(0);
  const spotlightVisible = useSharedValue(0);
  const scale = useSharedValue(1);

  const spotlightRadius = SIZE_CONFIG[spotlightSize];

  // Get spotlight colors
  const spotlightColors = useMemo(() => {
    switch (spotlightColor) {
      case 'white':
        return [withOpacity('#FFFFFF', 0.8), withOpacity('#FFFFFF', 0)];
      case 'primary':
        return [
          withOpacity(theme.colors.primary.main, 0.5),
          withOpacity(theme.colors.primary.main, 0),
        ];
      case 'cyan':
        return [
          withOpacity(theme.colors.accent.cyan, 0.5),
          withOpacity(theme.colors.accent.cyan, 0),
        ];
      case 'rose':
        return [
          withOpacity(theme.colors.accent.rose, 0.5),
          withOpacity(theme.colors.accent.rose, 0),
        ];
      case 'gold':
        return [
          withOpacity(theme.colors.accent.gold, 0.5),
          withOpacity(theme.colors.accent.gold, 0),
        ];
      case 'rainbow':
        return [
          withOpacity(theme.colors.accent.rose, 0.38),
          withOpacity(theme.colors.accent.gold, 0.24),
          withOpacity(theme.colors.accent.cyan, 0.24),
          'transparent',
        ];
      default:
        return [withOpacity('#FFFFFF', 0.8), withOpacity('#FFFFFF', 0)];
    }
  }, [spotlightColor, theme]);

  // Handle touch events
  const handleTouchStart = useCallback(
    (event: GestureResponderEvent) => {
      if (disabled) return;

      const { locationX, locationY } = event.nativeEvent;
      spotlightX.value = locationX;
      spotlightY.value = locationY;
      if (!screenReader) {
        selection();
      }
      spotlightVisible.value = shouldAnimate ? withSpring(1, SPRING_CONFIG) : 1;
      scale.value = shouldAnimate ? withSpring(0.98, SPRING_CONFIG) : 0.98;
    },
    [
      disabled,
      screenReader,
      selection,
      shouldAnimate,
      spotlightVisible,
      spotlightX,
      spotlightY,
      scale,
    ]
  );

  const handleTouchMove = useCallback(
    (event: GestureResponderEvent) => {
      if (disabled) return;

      const { locationX, locationY } = event.nativeEvent;
      spotlightX.value = locationX;
      spotlightY.value = locationY;
    },
    [disabled]
  );

  const handleTouchEnd = useCallback(() => {
    spotlightVisible.value = shouldAnimate ? withTiming(0, { duration: 300 }) : 0;
    scale.value = shouldAnimate ? withSpring(1, SPRING_CONFIG) : 1;
  }, [scale, shouldAnimate, spotlightVisible]);

  // Handle layout
  const handleLayout = useCallback((event: any) => {
    const { width, height } = event.nativeEvent.layout;
    setLayout({ width, height });
  }, []);

  // Animated spotlight style
  const spotlightStyle = useAnimatedStyle(() => {
    const transform: [{ translateX: number }, { translateY: number }] = [
      { translateX: spotlightX.value - spotlightRadius },
      { translateY: spotlightY.value - spotlightRadius },
    ];

    return {
      opacity: interpolate(spotlightVisible.value, [0, 1], [0, spotlightOpacity]),
      transform,
    };
  });

  // Animated card style
  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      onPressIn={handleTouchStart}
      onPressOut={handleTouchEnd}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityState={{ disabled }}
      accessibilityHint={onPress ? 'Activates this premium card' : undefined}
      onTouchMove={handleTouchMove}
      style={styles.pressable}
    >
      <Animated.View
        style={[
          styles.container,
          styles.touchTarget,
          {
            borderRadius: customBorderRadius,
            backgroundColor: isDark ? theme.colors.surface.secondary : theme.colors.surface.primary,
          },
          cardStyle,
          style,
        ]}
        onLayout={handleLayout}
        {...viewProps}
      >
        {/* Glass effect */}
        {glass && (
          <>
            <SurfaceBlurView
              customIntensity={glassIntensity}
              tint={isDark ? 'dark' : 'light'}
              borderRadius={customBorderRadius}
              overlayOpacity={0.08}
              style={StyleSheet.absoluteFill}
            />
            <View
              style={[
                StyleSheet.absoluteFill,
                {
                  backgroundColor: isDark
                    ? withOpacity(theme.colors.surface.elevated, 0.38)
                    : withOpacity(theme.colors.surface.primary, 0.5),
                  borderRadius: customBorderRadius,
                },
              ]}
            />
          </>
        )}

        {/* Border */}
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              borderRadius: customBorderRadius,
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: theme.colors.border.primary,
            },
          ]}
          pointerEvents="none"
        />

        {/* Spotlight */}
        {!disabled && (
          <Animated.View
            style={[
              styles.spotlight,
              {
                width: spotlightRadius * 2,
                height: spotlightRadius * 2,
                borderRadius: spotlightRadius,
              },
              spotlightStyle,
            ]}
            pointerEvents="none"
          >
            <LinearGradient
              colors={spotlightColors as [string, string, ...string[]]}
              style={StyleSheet.absoluteFill}
              start={{ x: 0.5, y: 0.5 }}
              end={{ x: 1, y: 1 }}
            />
          </Animated.View>
        )}

        {/* Content */}
        <View style={{ padding }}>{children}</View>
      </Animated.View>
    </Pressable>
  );
};

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

export const CyanSpotlightCard: React.FC<Omit<SpotlightCardProps, 'spotlightColor'>> = (props) => (
  <SpotlightCard {...props} spotlightColor="cyan" />
);

export const RoseSpotlightCard: React.FC<Omit<SpotlightCardProps, 'spotlightColor'>> = (props) => (
  <SpotlightCard {...props} spotlightColor="rose" />
);

export const RainbowSpotlightCard: React.FC<Omit<SpotlightCardProps, 'spotlightColor'>> = (
  props
) => <SpotlightCard {...props} spotlightColor="rainbow" spotlightSize="lg" />;

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
  pressable: {
    alignSelf: 'stretch',
  },
  touchTarget: {
    minHeight: touchTargets.minimum,
  },
  spotlight: {
    position: 'absolute',
    overflow: 'hidden',
  },
});

export default SpotlightCard;
