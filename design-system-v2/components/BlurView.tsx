/**
 * Design System V2 - BlurView Component
 *
 * Canonical frosted-surface wrapper with accessibility and Android fallbacks.
 *
 * Features:
 * - Native blur on iOS and Android via Expo BlurView
 * - Reduced-transparency fallback for accessibility
 * - Token-based intensity presets
 * - Optional intensity animation
 * - Theme-aware surface fallback color
 *
 * @version 2.0.0
 * @updated 2026-03-07
 */

import React, { useEffect, useMemo } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { BlurView as ExpoBlurView, type ExperimentalBlurMethod } from 'expo-blur';
import Reanimated, { useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import { useTheme } from '../theme';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { blurIntensity, borderRadius as borderRadiusTokens, durations } from '../tokens';
import { withOpacity } from '../utils/colorUtils';

// ============================================================================
// TYPES
// ============================================================================

export type BlurTint = 'light' | 'dark' | 'default' | 'extraLight' | 'prominent';
export type BlurIntensity = 'subtle' | 'light' | 'medium' | 'heavy' | 'ultra';

export interface BlurViewProps {
  children?: React.ReactNode;
  intensity?: BlurIntensity;
  customIntensity?: number;
  tint?: BlurTint;
  overlayColor?: string;
  overlayOpacity?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
  fill?: boolean;
  animated?: boolean;
  experimentalBlurMethod?: ExperimentalBlurMethod;
  testID?: string;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const intensityMap: Record<BlurIntensity, number> = {
  subtle: blurIntensity.sm,
  light: blurIntensity.md,
  medium: blurIntensity.lg,
  heavy: blurIntensity.xl,
  ultra: blurIntensity['2xl'],
};

const AnimatedExpoBlurView = Reanimated.createAnimatedComponent(ExpoBlurView);

const clampOpacity = (value: number): number => Math.min(Math.max(value, 0), 1);

// ============================================================================
// COMPONENT
// ============================================================================

export const BlurView = React.forwardRef<View, BlurViewProps>(
  (
    {
      children,
      intensity = 'medium',
      customIntensity,
      tint,
      overlayColor,
      overlayOpacity = 0.1,
      borderRadius,
      style,
      fill = false,
      animated = false,
      experimentalBlurMethod,
      testID,
    },
    ref
  ) => {
    const { theme, isDark } = useTheme();
    const { reduceMotion, reduceTransparency, screenReader } = useAccessibilitySnapshot();

    const numericIntensity = Math.max(customIntensity ?? intensityMap[intensity], 0);
    const resolvedTint = tint ?? (isDark ? 'dark' : 'light');
    const normalizedOverlayOpacity = clampOpacity(overlayOpacity);
    const nativeBlurMethod =
      Platform.OS === 'android' ? (experimentalBlurMethod ?? 'dimezisBlurView') : undefined;
    const shouldFallback = reduceTransparency || numericIntensity <= 0;
    const shouldAnimateIntensity = animated && !reduceMotion && !screenReader && !shouldFallback;

    const animatedIntensity = useSharedValue(numericIntensity);

    useEffect(() => {
      if (shouldAnimateIntensity) {
        animatedIntensity.value = withTiming(numericIntensity, { duration: durations.fast });
        return;
      }

      animatedIntensity.value = numericIntensity;
    }, [animatedIntensity, numericIntensity, shouldAnimateIntensity]);

    const animatedProps = useAnimatedProps(() => ({
      intensity: animatedIntensity.value,
    }));

    const containerStyle = useMemo(
      (): ViewStyle => ({
        overflow: 'hidden',
        borderRadius: borderRadius ?? borderRadiusTokens.md,
        ...(fill ? StyleSheet.absoluteFillObject : {}),
      }),
      [borderRadius, fill]
    );

    const overlayStyle = useMemo((): ViewStyle | null => {
      if (!overlayColor) return null;
      return {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: overlayColor,
        opacity: normalizedOverlayOpacity,
      };
    }, [normalizedOverlayOpacity, overlayColor]);

    const fallbackBackgroundColor = useMemo(() => {
      const baseColor = isDark ? theme.colors.surface.elevated : theme.colors.surface.primary;
      const alpha = 0.5 + Math.min(numericIntensity / 200, 0.3);
      return withOpacity(baseColor, alpha);
    }, [isDark, numericIntensity, theme.colors.surface.elevated, theme.colors.surface.primary]);

    if (shouldFallback) {
      return (
        <View
          ref={ref}
          style={[containerStyle, { backgroundColor: fallbackBackgroundColor }, style]}
          testID={testID}
        >
          {overlayStyle ? (
            <View
              pointerEvents="none"
              accessible={false}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={overlayStyle}
            />
          ) : null}
          {children}
        </View>
      );
    }

    return (
      <View ref={ref} style={[containerStyle, style]} testID={testID}>
        <AnimatedExpoBlurView
          animatedProps={animatedProps}
          intensity={shouldAnimateIntensity ? undefined : numericIntensity}
          tint={resolvedTint}
          experimentalBlurMethod={nativeBlurMethod}
          style={StyleSheet.absoluteFill}
        />
        {overlayStyle ? (
          <View
            pointerEvents="none"
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={overlayStyle}
          />
        ) : null}
        {children}
      </View>
    );
  }
);

BlurView.displayName = 'BlurView';

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

export const GlassBackground: React.FC<Omit<BlurViewProps, 'fill'>> = (props) => (
  <BlurView intensity="light" overlayOpacity={0.05} {...props} />
);

export const HeaderBlur: React.FC<Omit<BlurViewProps, 'fill' | 'borderRadius'>> = (props) => (
  <BlurView intensity="heavy" fill borderRadius={0} {...props} />
);

export default BlurView;
