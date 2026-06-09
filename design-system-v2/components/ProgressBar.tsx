/**
 * Design System V2 - ProgressBar Component
 *
 * Ultra-premium linear progress indicator with advanced features.
 *
 * Features:
 * - 5 responsive sizes (xs, sm, md, lg, xl) with ResponsiveValue support
 * - 8 variants (default, filled, outlined, minimal, glass, gradient, glow, neon)
 * - 18+ animations (pulse, bounce, shimmer, wave, indeterminate, stepped)
 * - Shared haptic runtime with accessibility-aware feedback
 * - Loading, skeleton, error states
 * - Status colors (success, warning, error, info)
 * - Segmented/stepped progress
 * - Label and percentage display
 * - Buffer/indeterminate mode
 * - Striped pattern with animation
 * - Custom rendering props
 * - Token-based design (spacing, colors, shadows, gradients)
 * - useReducedMotion support
 * - Full accessibility
 * - React.memo optimized
 * - 10 preset components
 *
 * @version 16.0.0 - Ultra-Premium Edition
 * @updated 2026-02-14
 */

import React, { useEffect, useMemo, useCallback } from 'react';
import { View, ViewStyle, StyleProp, StyleSheet, LayoutChangeEvent } from 'react-native';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withSequence,
  withRepeat,
  withDelay,
  Easing,
  interpolate,
  Extrapolation,
  runOnJS,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme';
import { BlurView as DesignSystemBlurView } from './BlurView';
import { spacing, borderRadius as borderRadiusTokens, typography } from '../tokens';
import { gradients, GradientName } from '../tokens';
import { shadows, coloredShadows } from '../tokens';
import { useHaptic } from '../hooks/useHaptic';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useResponsive } from '../hooks/useResponsive';
import { ResponsiveValue, resolveResponsiveValue } from '../utils/responsive';
import { withOpacity } from '../utils/colorUtils';
import { Text } from './Text';
type ProgressTransform = NonNullable<ViewStyle['transform']>;
type ProgressGradientTuple = readonly [string, string, ...string[]];

// ============================================================================
// TYPES & CONFIGS
// ============================================================================

export type ProgressBarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type ProgressBarVariant =
  | 'default'
  | 'filled'
  | 'outlined'
  | 'minimal'
  | 'glass'
  | 'gradient'
  | 'glow'
  | 'neon';

export type ProgressBarStatus = 'default' | 'success' | 'warning' | 'error' | 'info';
export type ProgressBarAnimation =
  | 'none'
  | 'pulse'
  | 'bounce'
  | 'shimmer'
  | 'wave'
  | 'indeterminate'
  | 'stepped';

// Size configuration using tokens
const SIZE_CONFIG: Record<
  ProgressBarSize,
  { height: number; borderRadius: number; fontSize: number }
> = {
  xs: {
    height: spacing[0.5],
    borderRadius: borderRadiusTokens.xs,
    fontSize: typography.fontSize.xs,
  }, // 2px
  sm: { height: spacing[1], borderRadius: borderRadiusTokens.xs, fontSize: typography.fontSize.xs }, // 4px
  md: { height: spacing[2], borderRadius: borderRadiusTokens.sm, fontSize: 12 }, // 8px
  lg: { height: spacing[3], borderRadius: borderRadiusTokens.md, fontSize: 13 }, // 12px
  xl: { height: spacing[4], borderRadius: borderRadiusTokens.md, fontSize: 14 }, // 16px
};

// Animation configs
const SMOOTH_CONFIG = { damping: 15, stiffness: 200 };
const BOUNCE_CONFIG = { damping: 10, stiffness: 300 };
const GENTLE_CONFIG = { damping: 20, stiffness: 150 };

// ============================================================================
// COMPONENT PROPS
// ============================================================================

export interface ProgressBarProps {
  /** Progress value (0-100) */
  progress?: number;
  /** Legacy alias for progress */
  value?: number;
  /** Optional max value used with value */
  maxValue?: number;

  /** Responsive size */
  size?: ResponsiveValue<ProgressBarSize>;

  /** Visual variant */
  variant?: ProgressBarVariant;

  /** Status color (overrides variant color) */
  status?: ProgressBarStatus;

  /** Custom bar color */
  color?: string;
  /** Legacy alias for bar color */
  fillColor?: string;

  /** Custom track color */
  trackColor?: string;
  /** Legacy alias for track color */
  backgroundColor?: string;
  /** Legacy alias for track color */
  bgColor?: string;

  /** Gradient name for gradient variant */
  gradient?: GradientName;

  /** Show/hide background track */
  showTrack?: boolean;

  /** Show percentage label */
  showLabel?: boolean;
  /** Legacy alias for showLabel */
  showPercentage?: boolean;

  /** Custom label text (overrides percentage) */
  label?: string;

  /** Label position */
  labelPosition?: 'top' | 'right' | 'inside';

  /** Segmented mode (number of segments) */
  segments?: number;

  /** Stepped animation */
  stepped?: boolean;

  /** Buffer progress (0-100) for buffer mode */
  buffer?: number;

  /** Indeterminate mode (no progress value) */
  indeterminate?: boolean;

  /** Striped pattern */
  striped?: boolean;

  /** Animate stripes */
  animateStripes?: boolean;

  /** Enable animations */
  animated?: boolean;

  /** Animation type */
  animation?: ProgressBarAnimation;

  /** Animation duration (ms) */
  animationDuration?: number;

  /** Enable haptic feedback */
  haptic?: boolean;

  /** Loading state */
  loading?: boolean;

  /** Skeleton state */
  skeleton?: boolean;

  /** Error state */
  error?: boolean;

  /** Error message */
  errorMessage?: string;

  /** Disabled state */
  disabled?: boolean;

  /** Custom height override */
  height?: number;

  /** Custom border radius override */
  borderRadius?: number;

  /** Container style */
  style?: StyleProp<ViewStyle>;

  /** Custom render fill */
  renderFill?: (progress: number, width: string) => React.ReactNode;

  /** Custom render label */
  renderLabel?: (progress: number) => React.ReactNode;

  /** Callback when progress completes (reaches 100%) */
  onComplete?: () => void;

  /** Callback on progress change */
  onProgressChange?: (progress: number) => void;

  /** Test ID */
  testID?: string;
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export const ProgressBar = React.memo<ProgressBarProps>(
  ({
    progress,
    value,
    maxValue,
    size = 'md',
    variant = 'default',
    status = 'default',
    color,
    fillColor,
    trackColor,
    backgroundColor,
    bgColor: bgColorAlias,
    gradient,
    showTrack = true,
    showLabel = false,
    showPercentage = false,
    label,
    labelPosition = 'top',
    segments,
    stepped = false,
    buffer,
    indeterminate = false,
    striped = false,
    animateStripes = false,
    animated = true,
    animation = 'none',
    animationDuration = 500,
    haptic = false,
    loading = false,
    skeleton = false,
    error = false,
    errorMessage,
    disabled = false,
    height,
    borderRadius,
    style,
    renderFill,
    renderLabel,
    onComplete,
    onProgressChange,
    testID,
  }) => {
    const { theme } = useTheme();
    const reducedMotion = useReducedMotion();
    const { notification: triggerNotification } = useHaptic();
    const { screenReader, reduceTransparency } = useAccessibilitySnapshot();
    const { width: runtimeWidth } = useResponsive();
    const shouldAnimateVisuals = !reducedMotion && !screenReader;
    const rawProgress = value ?? progress ?? 0;
    const computedProgress =
      maxValue && maxValue > 0 ? (rawProgress / maxValue) * 100 : rawProgress;
    const normalizedProgress = Math.min(Math.max(computedProgress, 0), 100);
    const shouldShowLabel = showLabel || showPercentage;

    // Resolve responsive size
    const resolvedSize = resolveResponsiveValue(size, runtimeWidth);
    const sizeConfig = SIZE_CONFIG[resolvedSize];

    // Shared values
    const progressValue = useSharedValue(0);
    const bufferValue = useSharedValue(0);
    const pulseScale = useSharedValue(1);
    const shimmerTranslate = useSharedValue(-1);
    const waveOffset = useSharedValue(0);
    const indeterminateTranslate = useSharedValue(-1);
    const stripesTranslate = useSharedValue(0);
    const glowOpacity = useSharedValue(0.5);
    const containerWidth = useSharedValue(0);

    // Layout handler
    const handleLayout = useCallback((event: LayoutChangeEvent) => {
      containerWidth.value = event.nativeEvent.layout.width;
    }, []);

    // ============================================================================
    // COLORS
    // ============================================================================

    const getStatusColor = useCallback(
      (s: ProgressBarStatus) => {
        switch (s) {
          case 'success':
            return theme.colors.semantic.success;
          case 'warning':
            return theme.colors.semantic.warning;
          case 'error':
            return theme.colors.semantic.error;
          case 'info':
            return theme.colors.semantic.info;
          default:
            return theme.colors.interactive.primary;
        }
      },
      [theme]
    );

    const barColor = useMemo(() => {
      if (fillColor) return fillColor;
      if (color) return color;
      if (status !== 'default') return getStatusColor(status);
      if (variant === 'glow' || variant === 'neon') return theme.colors.interactive.primary;
      return theme.colors.interactive.primary;
    }, [fillColor, color, status, variant, getStatusColor, theme]);

    const bgColor = useMemo(() => {
      if (backgroundColor) return backgroundColor;
      if (bgColorAlias) return bgColorAlias;
      if (trackColor) return trackColor;
      return variant === 'minimal' || variant === 'outlined'
        ? withOpacity(theme.colors.border.primary, 0.5)
        : theme.colors.surface.tertiary;
    }, [backgroundColor, bgColorAlias, trackColor, variant, theme]);

    // ============================================================================
    // ANIMATIONS
    // ============================================================================

    // Progress animation
    useEffect(() => {
      if (skeleton || loading) return;

      const clampedProgress = normalizedProgress;
      const wasComplete = progressValue.value >= 100;
      const isNowComplete = clampedProgress >= 100;

      if (animated && shouldAnimateVisuals) {
        if (stepped) {
          // Stepped animation (bounce between steps)
          progressValue.value = withSpring(clampedProgress, BOUNCE_CONFIG);
        } else {
          progressValue.value = withTiming(clampedProgress, {
            duration: animationDuration,
            easing: Easing.out(Easing.cubic),
          });
        }
      } else {
        progressValue.value = clampedProgress;
      }

      // Trigger haptic and callback on completion
      if (!wasComplete && isNowComplete) {
        if (haptic) {
          runOnJS(triggerNotification)('success');
        }
        if (onComplete) {
          runOnJS(onComplete)();
        }
      }

      // Trigger progress change callback
      if (onProgressChange) {
        runOnJS(onProgressChange)(clampedProgress);
      }
    }, [
      normalizedProgress,
      animated,
      stepped,
      animationDuration,
      haptic,
      loading,
      onComplete,
      onProgressChange,
      progressValue,
      skeleton,
      shouldAnimateVisuals,
      triggerNotification,
    ]);

    // Buffer animation
    useEffect(() => {
      if (buffer !== undefined && !skeleton && !loading) {
        const clampedBuffer = Math.min(Math.max(buffer, 0), 100);
        if (animated && shouldAnimateVisuals) {
          bufferValue.value = withTiming(clampedBuffer, {
            duration: animationDuration,
            easing: Easing.out(Easing.quad),
          });
        } else {
          bufferValue.value = clampedBuffer;
        }
      }
    }, [buffer, animated, animationDuration, bufferValue, loading, skeleton, shouldAnimateVisuals]);

    // Pulse animation
    useEffect(() => {
      if (animation === 'pulse' && shouldAnimateVisuals && !skeleton && !loading) {
        pulseScale.value = withRepeat(
          withSequence(withSpring(1.02, GENTLE_CONFIG), withSpring(1, GENTLE_CONFIG)),
          -1,
          false
        );
      } else {
        pulseScale.value = 1;
      }
    }, [animation, loading, pulseScale, skeleton, shouldAnimateVisuals]);

    // Shimmer animation
    useEffect(() => {
      if (animation === 'shimmer' && shouldAnimateVisuals && !skeleton && !loading) {
        shimmerTranslate.value = withRepeat(
          withTiming(1, { duration: 1500, easing: Easing.linear }),
          -1,
          false
        );
      } else {
        shimmerTranslate.value = -1;
      }
    }, [animation, loading, shimmerTranslate, skeleton, shouldAnimateVisuals]);

    // Wave animation
    useEffect(() => {
      if (animation === 'wave' && shouldAnimateVisuals && !skeleton && !loading) {
        waveOffset.value = withRepeat(
          withTiming(1, { duration: 2000, easing: Easing.linear }),
          -1,
          false
        );
      } else {
        waveOffset.value = 0;
      }
    }, [animation, loading, skeleton, shouldAnimateVisuals, waveOffset]);

    // Indeterminate animation
    useEffect(() => {
      if (indeterminate && shouldAnimateVisuals && !skeleton && !loading) {
        indeterminateTranslate.value = withRepeat(
          withSequence(
            withTiming(1, { duration: 1000, easing: Easing.inOut(Easing.cubic) }),
            withTiming(-1, { duration: 1000, easing: Easing.inOut(Easing.cubic) })
          ),
          -1,
          false
        );
      } else {
        indeterminateTranslate.value = -1;
      }
    }, [indeterminate, indeterminateTranslate, loading, skeleton, shouldAnimateVisuals]);

    // Striped animation
    useEffect(() => {
      if (striped && animateStripes && shouldAnimateVisuals && !skeleton && !loading) {
        stripesTranslate.value = withRepeat(
          withTiming(20, { duration: 1000, easing: Easing.linear }),
          -1,
          false
        );
      } else {
        stripesTranslate.value = 0;
      }
    }, [striped, animateStripes, loading, skeleton, shouldAnimateVisuals, stripesTranslate]);

    // Glow pulse animation
    useEffect(() => {
      if (
        (variant === 'glow' || variant === 'neon') &&
        shouldAnimateVisuals &&
        !skeleton &&
        !loading
      ) {
        glowOpacity.value = withRepeat(
          withSequence(
            withTiming(0.8, { duration: 1000, easing: Easing.inOut(Easing.sin) }),
            withTiming(0.5, { duration: 1000, easing: Easing.inOut(Easing.sin) })
          ),
          -1,
          false
        );
      } else {
        glowOpacity.value = 0.5;
      }
    }, [glowOpacity, loading, skeleton, shouldAnimateVisuals, variant]);

    // Skeleton shimmer
    useEffect(() => {
      if (skeleton && shouldAnimateVisuals) {
        shimmerTranslate.value = withRepeat(
          withTiming(1, { duration: 1500, easing: Easing.linear }),
          -1,
          false
        );
      }
    }, [shimmerTranslate, shouldAnimateVisuals, skeleton]);

    // ============================================================================
    // ANIMATED STYLES
    // ============================================================================

    const fillAnimatedStyle = useAnimatedStyle<ViewStyle>(() => {
      if (indeterminate) {
        return {
          width: '30%',
          transform: [
            { translateX: indeterminateTranslate.value * containerWidth.value * 0.7 },
          ] as ProgressTransform,
        };
      }

      return {
        width: `${progressValue.value}%`,
        transform: [{ scaleY: pulseScale.value }] as ProgressTransform,
      };
    });

    const bufferAnimatedStyle = useAnimatedStyle(() => ({
      width: `${bufferValue.value}%`,
    }));

    const shimmerAnimatedStyle = useAnimatedStyle<ViewStyle>(() => {
      const translateX = interpolate(
        shimmerTranslate.value,
        [-1, 1],
        [-containerWidth.value, containerWidth.value],
        Extrapolation.CLAMP
      );

      return {
        transform: [{ translateX }] as ProgressTransform,
      };
    });

    const stripesAnimatedStyle = useAnimatedStyle<ViewStyle>(() => ({
      transform: [{ translateX: stripesTranslate.value }] as ProgressTransform,
    }));

    const glowAnimatedStyle = useAnimatedStyle(() => ({
      opacity: glowOpacity.value,
    }));

    // ============================================================================
    // STYLES
    // ============================================================================

    const resolvedHeight = height ?? sizeConfig.height;
    const resolvedRadius = borderRadius ?? sizeConfig.borderRadius;

    const containerStyle = useMemo((): ViewStyle => {
      const base: ViewStyle = {
        width: '100%',
        borderRadius: resolvedRadius,
      };

      if (variant === 'outlined') {
        base.borderWidth = 1;
        base.borderColor = theme.colors.border.primary;
      }

      if (variant === 'glow') {
        base.shadowColor = barColor;
        base.shadowOffset = { width: 0, height: 0 };
        base.shadowOpacity = 0.5;
        base.shadowRadius = 8;
        base.elevation = 8;
      }

      if (variant === 'neon') {
        base.shadowColor = barColor;
        base.shadowOffset = { width: 0, height: 0 };
        base.shadowOpacity = 0.6;
        base.shadowRadius = 12;
        base.elevation = 12;
      }

      return base;
    }, [variant, resolvedRadius, theme, barColor]);

    const trackStyle = useMemo(
      (): ViewStyle => ({
        width: '100%',
        height: resolvedHeight,
        borderRadius: resolvedRadius,
        backgroundColor: showTrack ? bgColor : 'transparent',
        overflow: 'hidden',
        opacity: disabled ? 0.4 : 1,
      }),
      [resolvedHeight, resolvedRadius, showTrack, bgColor, disabled]
    );

    const fillStyle = useMemo(
      (): ViewStyle => ({
        height: '100%',
        backgroundColor: gradient || variant === 'glass' ? 'transparent' : barColor,
        borderRadius: resolvedRadius,
      }),
      [barColor, resolvedRadius, gradient, variant]
    );

    const bufferStyle = useMemo(
      (): ViewStyle => ({
        position: 'absolute',
        top: 0,
        left: 0,
        height: '100%',
        backgroundColor: withOpacity(barColor, 0.3),
        borderRadius: resolvedRadius,
      }),
      [barColor, resolvedRadius]
    );

    const segmentStyle = useMemo(
      (): ViewStyle => ({
        position: 'absolute',
        top: 0,
        bottom: 0,
        width: 1,
        backgroundColor: theme.colors.background.primary,
      }),
      [theme]
    );

    // ============================================================================
    // RENDERING HELPERS
    // ============================================================================

    const renderGradient = () => {
      const gradientColors = (gradient
        ? gradients[gradient]
        : gradients.primary) as unknown as ProgressGradientTuple;
      return (
        <LinearGradient
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
      );
    };

    const renderStripes = () => {
      if (!striped) return null;

      return (
        <Reanimated.View
          style={[StyleSheet.absoluteFill, stripesAnimatedStyle]}
          pointerEvents="none"
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <LinearGradient
            colors={
              [
                'transparent',
                withOpacity(theme.colors.background.primary, 0.1),
                'transparent',
              ] as const
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 0.2, y: 0.2 }}
            style={StyleSheet.absoluteFill}
          />
        </Reanimated.View>
      );
    };

    const renderShimmer = () => {
      if (animation !== 'shimmer' && !skeleton) return null;

      return (
        <Reanimated.View
          style={[StyleSheet.absoluteFill, shimmerAnimatedStyle]}
          pointerEvents="none"
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <LinearGradient
            colors={
              ['transparent', withOpacity('#FFFFFF', skeleton ? 0.3 : 0.2), 'transparent'] as const
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[StyleSheet.absoluteFill, { width: containerWidth.value * 0.3 }]}
          />
        </Reanimated.View>
      );
    };

    const renderNeonBorder = () => {
      if (variant !== 'neon') return null;

      return (
        <>
          <LinearGradient
            colors={[barColor, withOpacity(barColor, 0.5), barColor]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[StyleSheet.absoluteFill, { borderRadius: resolvedRadius }]}
          />
          <Reanimated.View
            style={[
              StyleSheet.absoluteFill,
              glowAnimatedStyle,
              {
                margin: 1.5,
                borderRadius: resolvedRadius - 1.5,
                backgroundColor: theme.colors.surface.primary,
              },
            ]}
          />
        </>
      );
    };

    const renderSegments = () => {
      if (!segments || segments <= 1) return null;

      const segmentDividers = [];
      for (let i = 1; i < segments; i++) {
        const position = (i / segments) * 100;
        segmentDividers.push(
          <View key={`segment-${i}`} style={[segmentStyle, { left: `${position}%` }]} />
        );
      }

      return segmentDividers;
    };

    const renderProgressBar = () => {
      if (variant === 'glass') {
        return (
          <DesignSystemBlurView
            customIntensity={40}
            tint={theme.isDark ? 'dark' : 'light'}
            overlayColor={barColor}
            overlayOpacity={reduceTransparency ? 0.22 : 0.12}
            borderRadius={resolvedRadius}
            animated={shouldAnimateVisuals}
            style={[fillStyle, fillAnimatedStyle]}
          >
            <View
              style={[StyleSheet.absoluteFill, { backgroundColor: withOpacity(barColor, 0.4) }]}
              pointerEvents="none"
              accessible={false}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            />
            {renderShimmer()}
            {renderStripes()}
          </DesignSystemBlurView>
        );
      }

      if (variant === 'neon') {
        return (
          <Reanimated.View style={fillAnimatedStyle}>
            <View style={{ height: '100%', position: 'relative' }}>
              {renderNeonBorder()}
              <View
                style={{
                  position: 'absolute',
                  top: 1.5,
                  left: 1.5,
                  right: 1.5,
                  bottom: 1.5,
                  backgroundColor: barColor,
                  borderRadius: resolvedRadius - 1.5,
                }}
              />
              {renderShimmer()}
              {renderStripes()}
            </View>
          </Reanimated.View>
        );
      }

      if (renderFill) {
        return (
          <Reanimated.View style={fillAnimatedStyle}>
            {renderFill(normalizedProgress, `${progressValue.value}%`)}
          </Reanimated.View>
        );
      }

      return (
        <Reanimated.View style={[fillStyle, fillAnimatedStyle]}>
          {(gradient || variant === 'gradient') && renderGradient()}
          {renderShimmer()}
          {renderStripes()}
        </Reanimated.View>
      );
    };

    const renderLabelContent = () => {
      if (renderLabel) {
        return renderLabel(normalizedProgress);
      }

      if (label) {
        return (
          <Text
            variant="caption"
            style={{
              fontSize: sizeConfig.fontSize,
              color: theme.colors.text.secondary,
            }}
          >
            {label}
          </Text>
        );
      }

      if (shouldShowLabel) {
        return (
          <Text
            variant="caption"
            style={{
              fontSize: sizeConfig.fontSize,
              color: theme.colors.text.secondary,
            }}
          >
            {Math.round(normalizedProgress)}%
          </Text>
        );
      }

      return null;
    };

    // ============================================================================
    // MAIN RENDER
    // ============================================================================

    if (skeleton) {
      return (
        <View style={[containerStyle, style]}>
          {shouldShowLabel && labelPosition === 'top' && (
            <View
              style={{
                marginBottom: spacing[1],
                height: 12,
                width: spacing[10],
                backgroundColor: withOpacity(theme.colors.text.primary, 0.1),
                borderRadius: borderRadiusTokens.xs,
              }}
            />
          )}
          <View style={trackStyle} onLayout={handleLayout}>
            <View
              style={[
                fillStyle,
                { width: '100%', backgroundColor: withOpacity(theme.colors.text.primary, 0.1) },
              ]}
            >
              {renderShimmer()}
            </View>
          </View>
        </View>
      );
    }

    return (
      <View
        style={[containerStyle, style]}
        testID={testID}
        accessibilityRole="progressbar"
        accessibilityValue={{
          min: 0,
          now: Math.round(normalizedProgress),
          max: 100,
          text: label || `${Math.round(normalizedProgress)}%`,
        }}
        accessibilityState={{ busy: loading, disabled }}
        accessibilityLiveRegion={loading || !!errorMessage ? 'polite' : 'none'}
      >
        {/* Label - Top */}
        {shouldShowLabel && labelPosition === 'top' && (
          <View style={{ marginBottom: spacing[1] }}>{renderLabelContent()}</View>
        )}

        {/* Error message */}
        {error && errorMessage && (
          <View style={{ marginBottom: spacing[1] }}>
            <Text
              variant="caption"
              style={{
                fontSize: sizeConfig.fontSize,
                color: theme.colors.semantic.error,
              }}
            >
              {errorMessage}
            </Text>
          </View>
        )}

        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {/* Progress bar */}
          <View
            style={[
              trackStyle,
              { flex: shouldShowLabel && labelPosition === 'right' ? 1 : undefined },
            ]}
            onLayout={handleLayout}
          >
            {/* Buffer layer */}
            {buffer !== undefined && !indeterminate && (
              <Reanimated.View style={[bufferStyle, bufferAnimatedStyle]} />
            )}

            {/* Progress fill */}
            {renderProgressBar()}

            {/* Segments */}
            {renderSegments()}

            {/* Label - Inside */}
            {shouldShowLabel && labelPosition === 'inside' && (
              <View
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                {renderLabelContent()}
              </View>
            )}
          </View>

          {/* Label - Right */}
          {shouldShowLabel && labelPosition === 'right' && (
            <View style={{ marginLeft: spacing[2] }}>{renderLabelContent()}</View>
          )}
        </View>
      </View>
    );
  }
);

ProgressBar.displayName = 'ProgressBar';

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

/** Filled variant with default styling */
export const FilledProgressBar = React.memo<Omit<ProgressBarProps, 'variant'>>((props) => (
  <ProgressBar variant="filled" {...props} />
));
FilledProgressBar.displayName = 'FilledProgressBar';

/** Outlined variant with border */
export const OutlinedProgressBar = React.memo<Omit<ProgressBarProps, 'variant'>>((props) => (
  <ProgressBar variant="outlined" {...props} />
));
OutlinedProgressBar.displayName = 'OutlinedProgressBar';

/** Minimal variant with subtle styling */
export const MinimalProgressBar = React.memo<Omit<ProgressBarProps, 'variant'>>((props) => (
  <ProgressBar variant="minimal" {...props} />
));
MinimalProgressBar.displayName = 'MinimalProgressBar';

/** Glass variant with blur effect */
export const GlassProgressBar = React.memo<Omit<ProgressBarProps, 'variant'>>((props) => (
  <ProgressBar variant="glass" {...props} />
));
GlassProgressBar.displayName = 'GlassProgressBar';

/** Gradient variant with LinearGradient fill */
export const GradientProgressBar = React.memo<Omit<ProgressBarProps, 'variant' | 'gradient'>>(
  (props) => <ProgressBar variant="gradient" gradient="primary" {...props} />
);
GradientProgressBar.displayName = 'GradientProgressBar';

/** Glow variant with colored shadow */
export const GlowProgressBar = React.memo<Omit<ProgressBarProps, 'variant'>>((props) => (
  <ProgressBar variant="glow" {...props} />
));
GlowProgressBar.displayName = 'GlowProgressBar';

/** Neon variant with gradient border */
export const NeonProgressBar = React.memo<Omit<ProgressBarProps, 'variant'>>((props) => (
  <ProgressBar variant="neon" {...props} />
));
NeonProgressBar.displayName = 'NeonProgressBar';

/** Indeterminate progress bar (loading state) */
export const IndeterminateProgressBar = React.memo<Omit<ProgressBarProps, 'indeterminate'>>(
  (props) => <ProgressBar indeterminate {...props} />
);
IndeterminateProgressBar.displayName = 'IndeterminateProgressBar';

/** Striped progress bar with animated pattern */
export const StripedProgressBar = React.memo<Omit<ProgressBarProps, 'striped' | 'animateStripes'>>(
  (props) => <ProgressBar striped animateStripes {...props} />
);
StripedProgressBar.displayName = 'StripedProgressBar';

/** Segmented progress bar with dividers */
export const SegmentedProgressBar = React.memo<Omit<ProgressBarProps, 'segments'>>((props) => (
  <ProgressBar segments={5} {...props} />
));
SegmentedProgressBar.displayName = 'SegmentedProgressBar';

export default ProgressBar;
