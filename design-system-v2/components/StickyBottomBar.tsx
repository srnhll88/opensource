/**
 * Design System V2 - StickyBottomBar Component
 *
 * Sticky bottom action bar for forms, detail screens, and confirmation flows.
 *
 * Features:
 * - 8 variants (default, filled, outlined, minimal, glass, gradient, glow, neon)
 * - Responsive padding with ResponsiveValue
 * - Animated show/hide with slide directions
 * - Blur background with BlurView
 * - Gradient backgrounds
 * - Glow effects
 * - Neon border effect
 * - Loading, skeleton, error states
 * - Haptic feedback
 * - useReducedMotion support
 * - Safe area aware
 * - Shadow/border top separator
 * - Token-based design
 *
 * @version 16.0.0
 * @updated 2026-02-14
 */

import React, { useMemo, memo, useEffect } from 'react';
import { StyleSheet, View, ViewStyle, ActivityIndicator, ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withRepeat,
  interpolate,
  Easing,
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme';
import { borderRadius, componentTokens, getShadowForMode, spacing } from '../tokens';
import { gradients, GradientName } from '../tokens';
import { shadows, coloredShadows, ColoredShadowSize } from '../tokens';
import { withOpacity } from '../utils/colorUtils';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useResponsive } from '../hooks/useResponsive';
import type { ResponsiveValue } from '../utils/responsive';
import { resolveResponsiveValue } from '../utils/responsive';

// ============================================================================
// TYPES
// ============================================================================

export type BottomBarVariant =
  | 'default' // Solid surface
  | 'filled' // Primary colored
  | 'outlined' // Border with transparent bg
  | 'minimal' // Subtle background
  | 'glass' // Blur effect
  | 'gradient' // Gradient background
  | 'glow' // Colored glow
  | 'neon'; // Neon border

export type SlideDirection = 'up' | 'down' | 'left' | 'right';

export type GlowColor = keyof typeof coloredShadows;

export interface StickyBottomBarProps {
  children: React.ReactNode;
  /** Visual variant */
  variant?: BottomBarVariant;
  /** Show top border */
  showBorder?: boolean;
  /** Show shadow above the bar */
  showShadow?: boolean;
  /** Whether the bar is visible (animates in/out) */
  visible?: boolean;
  /** Loading state */
  loading?: boolean;
  /** Skeleton placeholder state */
  skeleton?: boolean;
  /** Error state */
  error?: boolean;
  /** Custom background color */
  backgroundColor?: string;
  /** Gradient name */
  gradient?: GradientName;
  /** Glow color */
  glowColor?: GlowColor;
  /** Glow intensity */
  glowIntensity?: ColoredShadowSize;
  /** Pulsing glow animation */
  glowPulse?: boolean;
  /** Slide animation direction */
  slideDirection?: SlideDirection;
  /** Responsive padding */
  padding?: ResponsiveValue<'xs' | 'sm' | 'md' | 'lg' | 'xl'>;
  /** Additional padding on top of the bar content */
  paddingTop?: number;
  /** Haptic feedback on show/hide */
  haptic?: boolean;
  /** Style override */
  style?: ViewStyle;
}

// ============================================================================
// PADDING SIZES
// ============================================================================

const paddingSizes = {
  xs: componentTokens.bottomAction.padding.xs,
  sm: componentTokens.bottomAction.padding.sm,
  md: componentTokens.bottomAction.padding.md,
  lg: componentTokens.bottomAction.padding.lg,
  xl: componentTokens.bottomAction.padding.xl,
};

// ============================================================================
// ANIMATION CONFIGS
// ============================================================================

const SMOOTH_CONFIG = { damping: 15, stiffness: 300 };

type BottomBarGradientColors = readonly [ColorValue, ColorValue, ...ColorValue[]];
type BottomBarSlideTransform = NonNullable<ViewStyle['transform']>;

function toGradientColors(colors: readonly string[]): BottomBarGradientColors {
  return colors as BottomBarGradientColors;
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export const StickyBottomBar = memo<StickyBottomBarProps>(
  ({
    children,
    variant = 'default',
    showBorder = true,
    showShadow = true,
    visible = true,
    loading = false,
    skeleton = false,
    error = false,
    backgroundColor,
    gradient,
    glowColor = 'primary',
    glowIntensity = 'md',
    glowPulse = false,
    slideDirection = 'up',
    padding = 'md',
    paddingTop,
    haptic = false,
    style,
  }) => {
    const { theme } = useTheme();
    const reducedMotion = useReducedMotion();
    const { impact } = useHaptic();
    const { screenReader, reduceTransparency } = useAccessibilitySnapshot();
    const { width: runtimeWidth } = useResponsive();
    const shouldAnimateVisuals = !reducedMotion && !screenReader;
    const insets = useSafeAreaInsets();

    // Resolve responsive padding
    const resolvedPadding = resolveResponsiveValue(
      padding,
      runtimeWidth
    ) as keyof typeof paddingSizes;
    const paddingConfig = paddingSizes[resolvedPadding];

    // Animation values
    const translateValue = useSharedValue(visible ? 0 : 100);
    const opacityValue = useSharedValue(visible ? 1 : 0);
    const glowOpacity = useSharedValue(1);
    const skeletonShimmer = useSharedValue(0);

    // Visibility animation
    useEffect(() => {
      if (!shouldAnimateVisuals) {
        translateValue.value = visible ? 0 : 100;
        opacityValue.value = visible ? 1 : 0;
      } else {
        translateValue.value = withSpring(visible ? 0 : 100, SMOOTH_CONFIG);
        opacityValue.value = withTiming(visible ? 1 : 0, { duration: 200 });
      }

      if (visible && haptic && !screenReader) {
        impact('light');
      }
    }, [visible, shouldAnimateVisuals, haptic, translateValue, opacityValue, screenReader, impact]);

    // Glow pulse animation
    useEffect(() => {
      if (glowPulse && variant === 'glow' && shouldAnimateVisuals) {
        glowOpacity.value = withRepeat(
          withTiming(0.6, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
          -1,
          true
        );
      } else {
        glowOpacity.value = 1;
      }
    }, [glowPulse, variant, shouldAnimateVisuals, glowOpacity]);

    // Skeleton shimmer animation
    useEffect(() => {
      if (skeleton && shouldAnimateVisuals) {
        skeletonShimmer.value = withRepeat(
          withTiming(1, { duration: 1500, easing: Easing.linear }),
          -1,
          false
        );
      } else {
        skeletonShimmer.value = 0;
      }
    }, [skeleton, shouldAnimateVisuals, skeletonShimmer]);

    // Resolve color
    const resolvedColor = error
      ? theme.colors.semantic.error
      : backgroundColor || theme.colors.interactive.primary;

    const resolvedGradientColors =
      gradient && gradients[gradient]
        ? gradients[gradient]
        : variant === 'gradient' && !gradient
          ? gradients.sunset
          : null;

    // Glow styles
    const glowStyles =
      variant === 'glow' && coloredShadows[glowColor]
        ? coloredShadows[glowColor][glowIntensity] || {}
        : {};

    const glowAnimatedStyle = useAnimatedStyle(() => ({
      opacity: glowOpacity.value,
    }));

    // Slide animated style
    const animatedStyle = useAnimatedStyle(() => {
      const transforms: BottomBarSlideTransform =
        slideDirection === 'left'
          ? [{ translateX: translateValue.value }]
          : slideDirection === 'right'
            ? [{ translateX: -translateValue.value }]
            : slideDirection === 'down'
              ? [{ translateY: -translateValue.value }]
              : [{ translateY: translateValue.value }];

      return {
        transform: transforms,
        opacity: opacityValue.value,
      };
    });

    // Skeleton shimmer style
    const skeletonAnimatedStyle = useAnimatedStyle(() => {
      if (!skeleton) return {};

      const shimmerTranslate = interpolate(skeletonShimmer.value, [0, 1], [-400, 400]);

      return {
        transform: [{ translateX: shimmerTranslate }],
      };
    });

    // Variant styles
    const variantStyles = useMemo((): ViewStyle => {
      switch (variant) {
        case 'filled':
          return {
            backgroundColor: skeleton ? theme.colors.surface.secondary : resolvedColor,
          };
        case 'outlined':
          return {
            backgroundColor: 'transparent',
            borderTopWidth: 2,
            borderTopColor: skeleton ? theme.colors.border.secondary : resolvedColor,
          };
        case 'minimal':
          return {
            backgroundColor: skeleton
              ? theme.colors.surface.secondary
              : withOpacity(resolvedColor, 0.08),
          };
        case 'glass':
          return {
            backgroundColor: withOpacity(theme.colors.surface.elevated, 0.6),
            borderTopWidth: 1,
            borderTopColor: withOpacity(theme.colors.border.secondary, 0.3),
            overflow: 'hidden' as const,
          };
        case 'gradient':
          return {
            backgroundColor: 'transparent',
            overflow: 'hidden' as const,
          };
        case 'glow':
          return {
            backgroundColor: skeleton
              ? theme.colors.surface.secondary
              : theme.colors.surface.secondary,
            borderTopWidth: 1,
            borderTopColor: withOpacity(resolvedColor, 0.2),
          };
        case 'neon':
          return {
            backgroundColor: 'transparent',
            overflow: 'hidden' as const,
          };
        case 'default':
        default:
          return {
            backgroundColor: skeleton
              ? theme.colors.surface.secondary
              : theme.colors.surface.primary,
          };
      }
    }, [variant, resolvedColor, skeleton, theme]);

    // Container styles
    const containerStyle = useMemo((): ViewStyle => {
      const base: ViewStyle = {
        paddingBottom: Math.max(insets.bottom, paddingConfig.vertical),
        paddingHorizontal: paddingConfig.horizontal,
        paddingTop: paddingTop ?? paddingConfig.vertical,
        ...variantStyles,
      };

      if (showBorder && variant !== 'outlined') {
        base.borderTopWidth = componentTokens.bottomAction.dividerHeight;
        base.borderTopColor = theme.colors.border.secondary;
      }

      return base;
    }, [variant, variantStyles, showBorder, insets.bottom, paddingTop, paddingConfig, theme]);

    // Shadow styles
    const shadowStyle = useMemo((): ViewStyle | null => {
      if (!showShadow || variant === 'outlined' || variant === 'minimal') return null;

      return getShadowForMode('md', theme.isDark);
    }, [showShadow, variant, theme.isDark]);

    // Render background
    const renderBackground = () => {
      // Neon variant - gradient border with inset background
      if (variant === 'neon' && resolvedGradientColors) {
        return (
          <>
            <LinearGradient
              colors={toGradientColors(resolvedGradientColors)}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[
                StyleSheet.absoluteFill,
                { height: componentTokens.bottomAction.gradientBorderHeight },
              ]}
            />
            <View
              style={[
                {
                  position: 'absolute',
                  top: componentTokens.bottomAction.gradientBorderHeight,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  backgroundColor: theme.colors.surface.primary,
                },
              ]}
            />
          </>
        );
      }

      // Gradient variant
      if (variant === 'gradient' && resolvedGradientColors) {
        return (
          <LinearGradient
            colors={toGradientColors(resolvedGradientColors)}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        );
      }

      // Glass variant
      if (variant === 'glass') {
        return (
          <BlurView
            intensity={reduceTransparency ? 0 : 80}
            tint={theme.isDark ? 'dark' : 'light'}
            style={StyleSheet.absoluteFill}
          />
        );
      }

      return null;
    };

    return (
      <Reanimated.View
        style={[
          styles.container,
          containerStyle,
          shadowStyle,
          variant === 'glow' && !skeleton ? glowStyles : {},
          animatedStyle,
          variant === 'glow' ? glowAnimatedStyle : {},
          style,
        ]}
        pointerEvents={visible ? 'auto' : 'none'}
        accessibilityLiveRegion={loading || error ? 'polite' : 'none'}
      >
        {renderBackground()}

        {/* Content */}
        <View style={styles.content}>
          {loading && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator
                accessibilityRole="progressbar"
                accessibilityLabel="Loading bottom bar content"
                size="small"
                color={theme.colors.interactive.primary}
              />
            </View>
          )}
          {children}
        </View>

        {/* Skeleton shimmer overlay */}
        {skeleton && (
          <Reanimated.View
            style={[
              StyleSheet.absoluteFill,
              skeletonAnimatedStyle,
              {
                backgroundColor: withOpacity(theme.colors.text.primary, 0.05),
              },
            ]}
          />
        )}
      </Reanimated.View>
    );
  }
);

StickyBottomBar.displayName = 'StickyBottomBar';

// ============================================================================
// PRESET LAYOUTS (10 presets)
// ============================================================================

/**
 * BottomBarSingleAction - Single full-width button
 */
export const BottomBarSingleAction = memo<
  Omit<StickyBottomBarProps, 'children'> & { children: React.ReactNode }
>(({ children, ...props }) => (
  <StickyBottomBar {...props}>
    <View style={styles.singleAction}>{children}</View>
  </StickyBottomBar>
));
BottomBarSingleAction.displayName = 'BottomBarSingleAction';

/**
 * BottomBarDualAction - Two buttons (cancel + confirm)
 */
export const BottomBarDualAction = memo<
  Omit<StickyBottomBarProps, 'children'> & {
    left: React.ReactNode;
    right: React.ReactNode;
  }
>(({ left, right, ...props }) => (
  <StickyBottomBar {...props}>
    <View style={styles.dualAction}>
      <View style={styles.dualActionItem}>{left}</View>
      <View style={styles.dualActionItem}>{right}</View>
    </View>
  </StickyBottomBar>
));
BottomBarDualAction.displayName = 'BottomBarDualAction';

/**
 * BottomBarTripleAction - Three buttons
 */
export const BottomBarTripleAction = memo<
  Omit<StickyBottomBarProps, 'children'> & {
    left: React.ReactNode;
    center: React.ReactNode;
    right: React.ReactNode;
  }
>(({ left, center, right, ...props }) => (
  <StickyBottomBar {...props}>
    <View style={styles.tripleAction}>
      <View style={styles.tripleActionItem}>{left}</View>
      <View style={styles.tripleActionItem}>{center}</View>
      <View style={styles.tripleActionItem}>{right}</View>
    </View>
  </StickyBottomBar>
));
BottomBarTripleAction.displayName = 'BottomBarTripleAction';

/**
 * BottomBarWithLabel - Button with label/description above
 */
export const BottomBarWithLabel = memo<
  Omit<StickyBottomBarProps, 'children'> & {
    label: React.ReactNode;
    action: React.ReactNode;
  }
>(({ label, action, ...props }) => (
  <StickyBottomBar {...props}>
    <View style={styles.withLabel}>
      <View style={styles.labelContainer}>{label}</View>
      <View style={styles.actionContainer}>{action}</View>
    </View>
  </StickyBottomBar>
));
BottomBarWithLabel.displayName = 'BottomBarWithLabel';

/**
 * BottomBarGradient - Gradient background bar
 */
export const BottomBarGradient = memo<
  Omit<StickyBottomBarProps, 'variant'> & { children: React.ReactNode }
>(({ children, ...props }) => (
  <StickyBottomBar variant="gradient" gradient="sunset" {...props}>
    {children}
  </StickyBottomBar>
));
BottomBarGradient.displayName = 'BottomBarGradient';

/**
 * BottomBarGlass - Blur effect bar
 */
export const BottomBarGlass = memo<
  Omit<StickyBottomBarProps, 'variant'> & { children: React.ReactNode }
>(({ children, ...props }) => (
  <StickyBottomBar variant="glass" {...props}>
    {children}
  </StickyBottomBar>
));
BottomBarGlass.displayName = 'BottomBarGlass';

/**
 * BottomBarGlow - Glow effect bar with pulse
 */
export const BottomBarGlow = memo<
  Omit<StickyBottomBarProps, 'variant'> & { children: React.ReactNode }
>(({ children, ...props }) => (
  <StickyBottomBar variant="glow" glowColor="primary" glowPulse {...props}>
    {children}
  </StickyBottomBar>
));
BottomBarGlow.displayName = 'BottomBarGlow';

/**
 * BottomBarNeon - Neon border effect
 */
export const BottomBarNeon = memo<
  Omit<StickyBottomBarProps, 'variant'> & { children: React.ReactNode }
>(({ children, ...props }) => (
  <StickyBottomBar variant="neon" gradient="sunset" {...props}>
    {children}
  </StickyBottomBar>
));
BottomBarNeon.displayName = 'BottomBarNeon';

/**
 * BottomBarMinimal - Subtle background
 */
export const BottomBarMinimal = memo<
  Omit<StickyBottomBarProps, 'variant'> & { children: React.ReactNode }
>(({ children, ...props }) => (
  <StickyBottomBar variant="minimal" {...props}>
    {children}
  </StickyBottomBar>
));
BottomBarMinimal.displayName = 'BottomBarMinimal';

/**
 * BottomBarOutlined - Border only
 */
export const BottomBarOutlined = memo<
  Omit<StickyBottomBarProps, 'variant'> & { children: React.ReactNode }
>(({ children, ...props }) => (
  <StickyBottomBar variant="outlined" {...props}>
    {children}
  </StickyBottomBar>
));
BottomBarOutlined.displayName = 'BottomBarOutlined';

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 999,
  },
  content: {
    position: 'relative',
  },
  loadingContainer: {
    position: 'absolute',
    top: -spacing[6],
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 1,
  },
  singleAction: {
    width: '100%',
  },
  dualAction: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  dualActionItem: {
    flex: 1,
  },
  tripleAction: {
    flexDirection: 'row',
    gap: spacing[2],
  },
  tripleActionItem: {
    flex: 1,
  },
  withLabel: {
    gap: spacing[2],
  },
  labelContainer: {
    // Label content
  },
  actionContainer: {
    // Action content
  },
});

export default StickyBottomBar;
