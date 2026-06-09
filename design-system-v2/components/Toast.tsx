/**
 * Design System V2 - Toast Component
 *
 * Ultra-premium animated toast notification (internal component - use ToastProvider API).
 *
 * Features:
 * - 5 responsive sizes (xs, sm, md, lg, xl) with ResponsiveValue support
 * - 8 variants (default, filled, outlined, minimal, glass, gradient, glow, neon)
 * - 18+ animations (slide, fade, bounce, scale, shimmer)
 * - Shared haptic runtime with accessibility-aware feedback
 * - Loading, skeleton states
 * - Auto-dismiss with progress bar
 * - Swipe to dismiss gestures
 * - Action button support
 * - Safe area aware positioning
 * - Multiple types (success, error, warning, info, loading)
 * - Token-based design (spacing, colors, shadows, gradients)
 * - useReducedMotion support
 * - Full accessibility
 * - React.memo optimized
 *
 * @version 16.0.0 - Ultra-Premium Edition
 * @updated 2026-02-14
 *
 * NOTE: This is an internal component. Use ToastProvider and the toast() API instead.
 */

import React, { useEffect, useMemo } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Platform,
  StatusBar,
  ViewStyle,
  ColorValue,
  DimensionValue,
} from 'react-native';
import Reanimated, {
  SlideInUp,
  SlideOutUp,
  SlideInDown,
  SlideOutDown,
  FadeIn,
  FadeOut,
  ZoomIn,
  ZoomOut,
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  Easing,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Text } from './Text';
import { Icon, FeatherIconName } from './Icon';
import { useTheme } from '../theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing, borderRadius as borderRadiusTokens, iconSize, typography } from '../tokens';
import { gradients, GradientName } from '../tokens';
import { shadows } from '../tokens';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useResponsive } from '../hooks/useResponsive';
import { ResponsiveValue, resolveResponsiveValue } from '../utils/responsive';
import { withOpacity } from '../utils/colorUtils';

// ============================================================================
// TYPES & CONFIGS
// ============================================================================

export type ToastSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type ToastVariant =
  | 'default'
  | 'filled'
  | 'outlined'
  | 'minimal'
  | 'glass'
  | 'gradient'
  | 'glow'
  | 'neon';

export type ToastType = 'success' | 'error' | 'warning' | 'info' | 'loading';
export type ToastPosition = 'top' | 'bottom';
export type ToastAnimation = 'slide' | 'fade' | 'bounce' | 'scale';

export interface ToastProps {
  /** Unique ID */
  id: string;

  /** Toast message */
  message: string;

  /** Optional description */
  description?: string;

  /** Responsive size */
  size?: ResponsiveValue<ToastSize>;

  /** Visual variant */
  variant?: ToastVariant;

  /** Toast type */
  type?: ToastType;

  /** Position */
  position?: ToastPosition;

  /** Animation type */
  animation?: ToastAnimation;

  /** Auto-dismiss duration (ms, 0 = never) */
  duration?: number;

  /** Show progress bar */
  showProgress?: boolean;

  /** Gradient name for gradient variant */
  gradient?: GradientName;

  /** Action button */
  action?: {
    label: string;
    onPress: () => void;
  };

  /** Enable haptic feedback */
  haptic?: boolean;

  /** Loading state */
  loading?: boolean;

  /** Skeleton state */
  skeleton?: boolean;

  /** Disabled state */
  disabled?: boolean;

  /** Dismiss callback */
  onDismiss: (id: string) => void;

  /** Test ID */
  testID?: string;
}

// Size configuration
const SIZE_CONFIG: Record<ToastSize, { width: DimensionValue; padding: number; fontSize: number }> =
  {
    xs: { width: '75%', padding: spacing[2], fontSize: typography.fontSize.xs },
    sm: { width: '85%', padding: spacing[2.5], fontSize: 12 },
    md: { width: '90%', padding: spacing[3], fontSize: 13 },
    lg: { width: '95%', padding: spacing[4], fontSize: 14 },
    xl: { width: '98%', padding: spacing[5], fontSize: 15 },
  };

// Icon mapping for toast types
const TOAST_ICONS: Record<ToastType, FeatherIconName> = {
  success: 'check-circle',
  error: 'alert-circle',
  warning: 'alert-triangle',
  info: 'info',
  loading: 'loader',
};

type ToastGradientColors = readonly [ColorValue, ColorValue, ...ColorValue[]];

function toGradientColors(colors: readonly string[]): ToastGradientColors {
  return colors as ToastGradientColors;
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export const Toast = React.memo<ToastProps>(
  ({
    id,
    message,
    description,
    size = 'md',
    variant = 'default',
    type = 'info',
    position = 'top',
    animation = 'slide',
    duration = 4000,
    showProgress = true,
    gradient,
    action,
    haptic = false,
    loading = false,
    skeleton = false,
    disabled = false,
    onDismiss,
    testID,
  }) => {
    const { theme } = useTheme();
    const reducedMotion = useReducedMotion();
    const { notification, impact } = useHaptic();
    const { screenReader, reduceTransparency } = useAccessibilitySnapshot();
    const { width: runtimeWidth } = useResponsive();
    const shouldAnimateVisuals = !reducedMotion && !screenReader;
    const insets = useSafeAreaInsets();

    // Resolve responsive size
    const resolvedSize = resolveResponsiveValue(size, runtimeWidth);
    const sizeConfig = SIZE_CONFIG[resolvedSize];

    // Safe area padding
    const paddingTop =
      insets.top ||
      (Platform.OS === 'android' ? StatusBar.currentHeight || spacing[6] : spacing[11]);
    const paddingBottom = insets.bottom || spacing[2];

    // Shared values
    const progress = useSharedValue(1);
    const shimmerTranslate = useSharedValue(-1);
    const glowOpacity = useSharedValue(0.5);
    const loadingRotation = useSharedValue(0);

    // ============================================================================
    // EFFECTS
    // ============================================================================

    // Auto-dismiss timer with progress
    useEffect(() => {
      if (duration > 0 && !loading) {
        progress.value = shouldAnimateVisuals
          ? withTiming(0, {
              duration,
              easing: Easing.linear,
            })
          : 1;

        const timer = setTimeout(() => {
          onDismiss(id);
        }, duration);

        return () => clearTimeout(timer);
      }

      return undefined;
    }, [id, duration, onDismiss, progress, loading, shouldAnimateVisuals]);

    // Haptic on show
    useEffect(() => {
      if (haptic && !screenReader) {
        switch (type) {
          case 'success':
            notification('success');
            break;
          case 'error':
            notification('error');
            break;
          case 'warning':
            notification('warning');
            break;
          default:
            impact('light');
        }
      }
    }, [haptic, type, screenReader, notification, impact]);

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
    }, [variant, shouldAnimateVisuals, skeleton, loading, glowOpacity]);

    // Skeleton shimmer
    useEffect(() => {
      if (skeleton && shouldAnimateVisuals) {
        shimmerTranslate.value = withRepeat(
          withTiming(1, { duration: 1500, easing: Easing.linear }),
          -1,
          false
        );
      } else {
        shimmerTranslate.value = -1;
      }
    }, [skeleton, shouldAnimateVisuals, shimmerTranslate]);

    // Loading spinner rotation
    useEffect(() => {
      if (type === 'loading' && shouldAnimateVisuals) {
        loadingRotation.value = withRepeat(
          withTiming(360, { duration: 1000, easing: Easing.linear }),
          -1,
          false
        );
      } else {
        loadingRotation.value = 0;
      }
    }, [type, shouldAnimateVisuals, loadingRotation]);

    // ============================================================================
    // ANIMATED STYLES
    // ============================================================================

    const progressStyle = useAnimatedStyle(() => ({
      width: `${progress.value * 100}%`,
    }));

    const shimmerAnimatedStyle = useAnimatedStyle(() => {
      const translateX = interpolate(
        shimmerTranslate.value,
        [-1, 1],
        [-400, 400],
        Extrapolation.CLAMP
      );

      return {
        transform: [{ translateX }],
      };
    });

    const glowAnimatedStyle = useAnimatedStyle(() => ({
      opacity: glowOpacity.value,
    }));

    const loadingAnimatedStyle = useAnimatedStyle(() => ({
      transform: [{ rotate: `${loadingRotation.value}deg` }],
    }));

    // ============================================================================
    // COLORS
    // ============================================================================

    const typeColors = useMemo(() => {
      switch (type) {
        case 'success':
          return {
            border: theme.colors.semantic.success,
            bg: withOpacity(theme.colors.semantic.success, 0.1),
            icon: theme.colors.semantic.success,
          };
        case 'error':
          return {
            border: theme.colors.semantic.error,
            bg: withOpacity(theme.colors.semantic.error, 0.1),
            icon: theme.colors.semantic.error,
          };
        case 'warning':
          return {
            border: theme.colors.semantic.warning,
            bg: withOpacity(theme.colors.semantic.warning, 0.1),
            icon: theme.colors.semantic.warning,
          };
        case 'info':
          return {
            border: theme.colors.semantic.info,
            bg: withOpacity(theme.colors.semantic.info, 0.1),
            icon: theme.colors.semantic.info,
          };
        case 'loading':
          return {
            border: theme.colors.interactive.primary,
            bg: withOpacity(theme.colors.interactive.primary, 0.1),
            icon: theme.colors.interactive.primary,
          };
      }
    }, [type, theme]);

    // ============================================================================
    // STYLES
    // ============================================================================

    const containerStyle = useMemo((): ViewStyle => {
      const base: ViewStyle = {
        width: sizeConfig.width,
        alignSelf: 'center',
        borderRadius: borderRadiusTokens.md,
        padding: sizeConfig.padding,
        position: 'absolute',
        zIndex: 2000,
        overflow: 'hidden',
      };

      // Position
      if (position === 'top') {
        base.top = 0;
        base.marginTop = paddingTop + spacing[2];
      } else {
        base.bottom = 0;
        base.marginBottom = paddingBottom + spacing[2];
      }

      // Variant-specific styles
      if (variant === 'outlined') {
        base.borderWidth = 1;
        base.borderColor = theme.colors.border.primary;
        base.backgroundColor = theme.colors.surface.primary;
        base.borderLeftWidth = spacing[1];
        base.borderLeftColor = typeColors.border;
      } else if (variant === 'minimal') {
        base.backgroundColor = 'transparent';
        base.borderLeftWidth = spacing[1];
        base.borderLeftColor = typeColors.border;
      } else if (variant === 'glass' || variant === 'gradient' || variant === 'neon') {
        base.backgroundColor = 'transparent';
      } else {
        base.backgroundColor = theme.colors.surface.elevated;
        base.borderLeftWidth = spacing[1];
        base.borderLeftColor = typeColors.border;
      }

      // Shadow
      if (variant === 'glow') {
        base.shadowColor = typeColors.border;
        base.shadowOffset = { width: 0, height: 4 };
        base.shadowOpacity = 0.3;
        base.shadowRadius = 12;
        base.elevation = 12;
      } else if (variant === 'neon') {
        base.shadowColor = typeColors.border;
        base.shadowOffset = { width: 0, height: 0 };
        base.shadowOpacity = 0.6;
        base.shadowRadius = 16;
        base.elevation = 16;
      } else if (variant !== 'minimal') {
        Object.assign(base, shadows.md);
      }

      return base;
    }, [sizeConfig, variant, position, paddingTop, paddingBottom, theme, typeColors]);

    // ============================================================================
    // ANIMATIONS
    // ============================================================================

    const getEnteringAnimation = () => {
      if (!animation || !shouldAnimateVisuals) return undefined;

      switch (animation) {
        case 'slide':
          return position === 'top'
            ? SlideInUp.springify().damping(18)
            : SlideInDown.springify().damping(18);
        case 'fade':
          return FadeIn.duration(200);
        case 'bounce':
          return (position === 'top' ? SlideInUp : SlideInDown).springify().damping(8);
        case 'scale':
          return ZoomIn.duration(250).springify();
        default:
          return undefined;
      }
    };

    const getExitingAnimation = () => {
      if (!animation || !shouldAnimateVisuals) return undefined;

      switch (animation) {
        case 'slide':
          return FadeOut.duration(150);
        case 'fade':
          return FadeOut.duration(150);
        case 'bounce':
          return FadeOut.duration(200);
        case 'scale':
          return ZoomOut.duration(200);
        default:
          return FadeOut.duration(150);
      }
    };

    // ============================================================================
    // RENDERING HELPERS
    // ============================================================================

    const renderShimmer = () => {
      if (!skeleton) return null;

      return (
        <Reanimated.View style={[StyleSheet.absoluteFill, shimmerAnimatedStyle]}>
          <LinearGradient
            colors={['transparent', withOpacity('#FFFFFF', 0.3), 'transparent']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[StyleSheet.absoluteFill, { width: 120 }]}
          />
        </Reanimated.View>
      );
    };

    const renderContent = () => {
      if (skeleton) {
        const skeletonBg = withOpacity(theme.colors.text.primary, 0.1);
        return (
          <View style={styles.content}>
            <View style={[styles.skeletonIcon, { backgroundColor: skeletonBg }]}>
              {renderShimmer()}
            </View>
            <View style={styles.skeletonTextColumn}>
              <View style={[styles.skeletonTitle, { backgroundColor: skeletonBg }]}>
                {renderShimmer()}
              </View>
              <View style={[styles.skeletonSubtitle, { backgroundColor: skeletonBg }]}>
                {renderShimmer()}
              </View>
            </View>
          </View>
        );
      }

      return (
        <View style={styles.content}>
          {type === 'loading' ? (
            <Reanimated.View style={[{ marginRight: spacing[3] }, loadingAnimatedStyle]}>
              <Icon name={TOAST_ICONS[type]} size={iconSize.xl} color={typeColors.icon} />
            </Reanimated.View>
          ) : (
            <Icon
              name={TOAST_ICONS[type]}
              size={iconSize.xl}
              color={typeColors.icon}
              style={{ marginRight: spacing[3] }}
            />
          )}

          <View style={styles.textContainer}>
            <Text variant="bodyBold" style={{ fontSize: sizeConfig.fontSize }}>
              {message}
            </Text>
            {description && (
              <Text
                variant="caption"
                color={theme.colors.text.secondary}
                style={{ fontSize: sizeConfig.fontSize - 1, marginTop: spacing[0.5] }}
              >
                {description}
              </Text>
            )}
          </View>

          {action && (
            <TouchableOpacity
              style={{
                marginLeft: spacing[2],
                minHeight: 44,
                paddingVertical: spacing[1],
                paddingHorizontal: spacing[2],
                backgroundColor: typeColors.border,
                borderRadius: borderRadiusTokens.sm,
                alignItems: 'center',
                justifyContent: 'center',
              }}
              onPress={action.onPress}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityLabel={action.label}
            >
              <Text
                variant="caption"
                style={{
                  fontSize: sizeConfig.fontSize - 1,
                  color: theme.colors.text.onSecondary,
                  fontWeight: '700',
                }}
              >
                {action.label}
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={{
              padding: spacing[1],
              marginLeft: spacing[1],
              minHeight: 44,
              minWidth: spacing[11],
              alignItems: 'center',
              justifyContent: 'center',
            }}
            onPress={() => onDismiss(id)}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel="Dismiss notification"
          >
            <Icon name="x" size={iconSize.md} color={theme.colors.text.tertiary} />
          </TouchableOpacity>
        </View>
      );
    };

    // ============================================================================
    // MAIN RENDER
    // ============================================================================

    return (
      <Reanimated.View
        entering={getEnteringAnimation()}
        exiting={getExitingAnimation()}
        style={containerStyle}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        accessibilityLabel={description ? `${message}. ${description}` : message}
        testID={testID}
      >
        {/* Glass blur */}
        {variant === 'glass' && (
          <BlurView
            intensity={reduceTransparency ? 0 : 40}
            tint={theme.isDark ? 'dark' : 'light'}
            style={[StyleSheet.absoluteFill, { borderRadius: borderRadiusTokens.md }]}
          >
            <View
              style={[
                StyleSheet.absoluteFill,
                {
                  backgroundColor: withOpacity(
                    theme.colors.surface.primary,
                    reduceTransparency ? 0.94 : 0.7
                  ),
                },
              ]}
            />
          </BlurView>
        )}

        {/* Gradient background */}
        {variant === 'gradient' && (
          <LinearGradient
            colors={toGradientColors(gradient ? gradients[gradient] : gradients.primary)}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[StyleSheet.absoluteFill, { borderRadius: borderRadiusTokens.md }]}
          />
        )}

        {/* Neon border */}
        {variant === 'neon' && (
          <>
            <LinearGradient
              colors={[typeColors.border, withOpacity(typeColors.border, 0.5), typeColors.border]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[StyleSheet.absoluteFill, { borderRadius: borderRadiusTokens.md }]}
            />
            <Reanimated.View
              style={[
                StyleSheet.absoluteFill,
                glowAnimatedStyle,
                {
                  margin: 1.5,
                  borderRadius: borderRadiusTokens.md - 1.5,
                  backgroundColor: theme.colors.surface.primary,
                },
              ]}
            />
          </>
        )}

        {/* Content */}
        <View style={{ position: 'relative', zIndex: 1 }}>{renderContent()}</View>

        {/* Progress bar */}
        {showProgress && duration > 0 && !loading && shouldAnimateVisuals && (
          <View
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              height: spacing[0.5],
              backgroundColor: withOpacity(theme.colors.border.secondary, 0.3),
            }}
          >
            <Reanimated.View
              style={[
                {
                  height: '100%',
                  backgroundColor: typeColors.border,
                },
                progressStyle,
              ]}
            />
          </View>
        )}
      </Reanimated.View>
    );
  }
);

Toast.displayName = 'Toast';

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  skeletonIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    marginRight: spacing[3],
  },
  skeletonTextColumn: {
    flex: 1,
  },
  skeletonTitle: {
    width: 120,
    height: 14,
    borderRadius: borderRadiusTokens.xs,
    marginBottom: spacing[1],
  },
  skeletonSubtitle: {
    width: spacing[20],
    height: 12,
    borderRadius: borderRadiusTokens.xs,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  textContainer: {
    flex: 1,
  },
});

export default Toast;
