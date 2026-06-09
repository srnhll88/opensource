/**
 * Design System V2 - Badge Component
 *
 * Ultra-premium status indicators and counters with comprehensive features.
 *
 * Features:
 * - Responsive sizing with breakpoint support
 * - 15+ entrance and loop animations
 * - 8 variants (solid, subtle, outline, dot, gradient, glow, neon, glass)
 * - Interactive with press animations and haptics
 * - Dismissible with close button
 * - Badge positioning/anchoring (for overlays)
 * - Border animations (rotate, pulse, shimmer, glow)
 * - Counter animations with flip/slide effects
 * - Status indicators (online/offline/busy)
 * - Loading state with spinner
 * - Truncation with max width
 * - Custom shapes (circle, rounded, square)
 * - Stroke animations
 * - Shimmer effect
 * - RTL support
 * - Advanced count (prefix/suffix: "$99+", "99 new")
 * - useReducedMotion support
 * - Full haptic integration
 * - Token-based design (100% compliance)
 *
 * @version 15.0.0 - Ultra Premium Edition
 * @updated 2026-02-14
 */

import React, { useMemo, useEffect, memo, useCallback, useState } from 'react';
import {
  View,
  ViewStyle,
  StyleProp,
  StyleSheet,
  Platform,
  TextStyle,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  withSpring,
  withDelay,
  interpolate,
  Easing,
  cancelAnimation,
  FadeIn,
  FadeOut,
  SlideInUp,
  SlideInDown,
  SlideInLeft,
  SlideInRight,
  ZoomIn,
  ZoomOut,
  BounceIn,
  FlipInEasyX,
} from 'react-native-reanimated';
import { Text } from './Text';
import { Icon, IconName } from './Icon';
import { BlurView as DesignSystemBlurView } from './BlurView';
import { useTheme } from '../theme';
import { useHaptic } from '../hooks/useHaptic';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { gradients, GradientName } from '../tokens';
import { spacing, borderRadius, controlSizes, iconSize, touchTargets } from '../tokens';
import { borderWidth } from '../tokens';
import { blurIntensity } from '../tokens';
import { withOpacity } from '../utils/colorUtils';
import { fontSizeScale, fontWeights, typography } from '../tokens';
import type { ResponsiveValue } from '../utils/responsive';
import { useResponsiveValue } from '../utils/responsive';
type BadgeTransform = NonNullable<ViewStyle['transform']>;

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export type BadgeVariant =
  | 'solid'
  | 'subtle'
  | 'outline'
  | 'dot'
  | 'gradient'
  | 'glow'
  | 'neon'
  | 'glass'
  | 'default'
  | 'soft' // Legacy aliases
  // Backward compatibility - color values treated as solid + color
  | 'primary'
  | 'secondary'
  | 'success'
  | 'warning'
  | 'error'
  | 'info'
  | 'neutral'
  | 'coral'
  | 'gold'
  | 'purple';

export type BadgeColor =
  | 'primary'
  | 'secondary'
  | 'success'
  | 'warning'
  | 'error'
  | 'info'
  | 'neutral'
  | 'coral'
  | 'gold'
  | 'purple'
  | 'cyan'
  | 'indigo'
  | 'rose';

export type BadgeSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'small' | 'medium' | 'large';

export type BadgeShape = 'rounded' | 'circle' | 'square';

export type BadgeAnimation =
  | 'none'
  | 'fadeIn'
  | 'slideIn'
  | 'slideUp'
  | 'slideDown'
  | 'scale'
  | 'bounce'
  | 'pop'
  | 'flip';

export type LoopAnimation =
  | 'none'
  | 'pulse'
  | 'bounce'
  | 'wiggle'
  | 'shake'
  | 'breathe'
  | 'heartbeat'
  | 'spin'
  | 'float'
  | 'glow';

export type BorderAnimation = 'none' | 'rotate' | 'pulse' | 'shimmer' | 'glow';

export type CounterAnimation = 'none' | 'flip' | 'slide' | 'scale' | 'bounce';

export type BadgeAnchor = 'none' | 'topRight' | 'topLeft' | 'bottomRight' | 'bottomLeft';

export type StatusType = 'online' | 'offline' | 'busy' | 'away' | 'none';

export interface BadgeProps {
  // Content
  children?: React.ReactNode;
  label?: string | number;
  count?: number;
  maxCount?: number;
  countPrefix?: string;
  countSuffix?: string;

  // Appearance
  variant?: BadgeVariant;
  color?: BadgeColor | string;
  colorScheme?: BadgeColor | string; // Legacy alias
  size?: BadgeSize | ResponsiveValue<BadgeSize>;
  shape?: BadgeShape;

  // Icons
  icon?: IconName;
  iconRight?: IconName;
  animateIcons?: boolean;

  // Dot mode
  dot?: boolean;

  // Gradient
  gradient?: GradientName;
  gradientDirection?: 'horizontal' | 'vertical' | 'diagonal';

  // Glass
  glassIntensity?: keyof typeof blurIntensity;
  glassTint?: 'light' | 'dark' | 'default';

  // Neon
  neonColor?: string;
  neonGlow?: boolean;

  // Animations
  entranceAnimation?: BadgeAnimation;
  entranceDelay?: number;
  loopAnimation?: LoopAnimation;
  borderAnimation?: BorderAnimation;
  borderAnimationSpeed?: number;
  counterAnimation?: CounterAnimation;

  // Effects
  glow?: boolean;
  shimmer?: boolean;
  stroke?: boolean;
  strokeWidth?: number;
  strokeColor?: string;

  // Interactive
  onPress?: () => void;
  pressAnimation?: 'scale' | 'opacity' | 'lift' | 'none';
  haptic?: boolean;
  hapticType?: 'light' | 'medium' | 'heavy';

  // Dismissible
  dismissible?: boolean;
  onDismiss?: () => void;

  // Positioning (for overlay badges)
  anchor?: BadgeAnchor;
  anchorOffset?: number;

  // Status indicator
  status?: StatusType;
  statusPulse?: boolean;

  // Loading
  loading?: boolean;

  // Truncation
  maxWidth?: number;
  truncate?: boolean;

  // Visibility
  visible?: boolean;

  // Styling
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;

  // Accessibility
  accessibilityLabel?: string;
  accessibilityHint?: string;

  // Test ID
  testID?: string;
}

// ============================================================================
// COLOR VARIANTS (for backward compatibility)
// ============================================================================

const COLOR_VARIANTS = [
  'primary',
  'secondary',
  'success',
  'warning',
  'error',
  'info',
  'neutral',
  'coral',
  'gold',
  'purple',
] as const;

// ============================================================================
// SIZE CONFIGURATIONS (Token-based)
// ============================================================================

interface SizeConfig {
  paddingHorizontal: number;
  paddingVertical: number;
  minWidth: number;
  dotSize: number;
  iconSize: number;
  fontSize: number;
  lineHeight: number;
  iconGap: number;
  closeIconSize: number;
  statusDotSize: number;
}

const SIZE_CONFIGS: Record<string, SizeConfig> = {
  xs: {
    paddingHorizontal: spacing[1], // 4px
    paddingVertical: spacing[0.5], // 2px
    minWidth: spacing[4], // 16px
    dotSize: spacing[1.5], // 6px
    iconSize: iconSize['2xs'], // 10px
    fontSize: fontSizeScale['2xs'] || 10, // 10px
    lineHeight: 12,
    iconGap: spacing[0.5], // 2px
    closeIconSize: 8,
    statusDotSize: spacing[1.5], // 6px
  },
  sm: {
    paddingHorizontal: spacing[1.5], // 6px
    paddingVertical: spacing[0.5], // 2px
    minWidth: spacing[5], // 20px
    dotSize: controlSizes.badge.dot || spacing[2], // 8px
    iconSize: iconSize['2xs'], // 10px
    fontSize: fontSizeScale.xs, // 12px
    lineHeight: 14,
    iconGap: spacing[1], // 4px
    closeIconSize: 10,
    statusDotSize: spacing[2], // 8px
  },
  small: {
    paddingHorizontal: spacing[1.5], // 6px
    paddingVertical: spacing[0.5], // 2px
    minWidth: spacing[5], // 20px
    dotSize: controlSizes.badge.dot || spacing[2], // 8px
    iconSize: iconSize['2xs'], // 10px
    fontSize: fontSizeScale.xs, // 12px
    lineHeight: 14,
    iconGap: spacing[1], // 4px
    closeIconSize: 10,
    statusDotSize: spacing[2], // 8px
  },
  md: {
    paddingHorizontal: spacing[2], // 8px
    paddingVertical: spacing[1], // 4px
    minWidth: spacing[6], // 24px
    dotSize: spacing[3], // 12px
    iconSize: iconSize.xs, // 12px
    fontSize: fontSizeScale.xs, // 12px
    lineHeight: 16,
    iconGap: spacing[1], // 4px
    closeIconSize: 12,
    statusDotSize: spacing[2.5], // 10px
  },
  medium: {
    paddingHorizontal: spacing[2], // 8px
    paddingVertical: spacing[1], // 4px
    minWidth: spacing[6], // 24px
    dotSize: spacing[3], // 12px
    iconSize: iconSize.xs, // 12px
    fontSize: fontSizeScale.xs, // 12px
    lineHeight: 16,
    iconGap: spacing[1], // 4px
    closeIconSize: 12,
    statusDotSize: spacing[2.5], // 10px
  },
  lg: {
    paddingHorizontal: spacing[3], // 12px
    paddingVertical: spacing[1.5], // 6px
    minWidth: spacing[8], // 32px
    dotSize: spacing[4], // 16px
    iconSize: iconSize.md, // 16px
    fontSize: fontSizeScale.sm, // 14px
    lineHeight: 18,
    iconGap: spacing[1.5], // 6px
    closeIconSize: 14,
    statusDotSize: spacing[3], // 12px
  },
  large: {
    paddingHorizontal: spacing[3], // 12px
    paddingVertical: spacing[1.5], // 6px
    minWidth: spacing[8], // 32px
    dotSize: spacing[4], // 16px
    iconSize: iconSize.md, // 16px
    fontSize: fontSizeScale.sm, // 14px
    lineHeight: 18,
    iconGap: spacing[1.5], // 6px
    closeIconSize: 14,
    statusDotSize: spacing[3], // 12px
  },
  xl: {
    paddingHorizontal: spacing[4], // 16px
    paddingVertical: spacing[2], // 8px
    minWidth: spacing[10], // 40px
    dotSize: spacing[5], // 20px
    iconSize: iconSize.lg, // 20px
    fontSize: fontSizeScale.base, // 16px
    lineHeight: 20,
    iconGap: spacing[2], // 8px
    closeIconSize: 16,
    statusDotSize: spacing[4], // 16px
  },
};

// ============================================================================
// SPRING CONFIGS
// ============================================================================

const SPRING_CONFIG = {
  damping: 15,
  stiffness: 200,
};

const PRESS_SPRING_CONFIG = {
  damping: 12,
  stiffness: 300,
};

// ============================================================================
// ANIMATED COMPONENTS
// ============================================================================

const AnimatedView = Animated.createAnimatedComponent(View);
const AnimatedTouchableOpacity = Animated.createAnimatedComponent(TouchableOpacity);

// ============================================================================
// SUB-COMPONENTS
// ============================================================================

// Status Dot
interface StatusDotProps {
  status: StatusType;
  size: number;
  pulse: boolean;
}

const StatusDot = memo<StatusDotProps>(({ status, size, pulse }) => {
  const pulseScale = useSharedValue(1);
  const reducedMotion = useReducedMotion();
  const { screenReader } = useAccessibilitySnapshot();
  const { theme } = useTheme();
  const shouldAnimate = pulse && !reducedMotion && !screenReader;
  const statusColor = useMemo(() => {
    switch (status) {
      case 'online':
        return theme.colors.semantic.success;
      case 'offline':
        return theme.colors.text.disabled;
      case 'busy':
        return theme.colors.semantic.error;
      case 'away':
        return theme.colors.semantic.warning;
      default:
        return theme.colors.semantic.info;
    }
  }, [status, theme]);

  useEffect(() => {
    if (shouldAnimate) {
      pulseScale.value = withRepeat(
        withSequence(withTiming(1.3, { duration: 700 }), withTiming(1, { duration: 700 })),
        -1,
        true
      );
    } else {
      pulseScale.value = 1;
    }

    return () => {
      cancelAnimation(pulseScale);
    };
  }, [pulseScale, shouldAnimate]);

  const pulseStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: pulseScale.value }],
    };
  });

  if (status === 'none') return null;

  return (
    <AnimatedView
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: statusColor,
          marginRight: spacing[1],
        },
        shouldAnimate && pulseStyle,
      ]}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
});

StatusDot.displayName = 'StatusDot';

// ============================================================================
// MAIN COMPONENT
// ============================================================================

const BadgeBase: React.FC<BadgeProps> = (props) => {
  const {
    // Content
    children,
    label,
    count,
    maxCount = 99,
    countPrefix = '',
    countSuffix = '',

    // Appearance
    variant = 'solid',
    color = 'primary',
    colorScheme,
    size = 'md',
    shape = 'rounded',

    // Icons
    icon,
    iconRight,
    animateIcons = true,

    // Dot mode
    dot = false,

    // Gradient
    gradient: gradientName,
    gradientDirection = 'horizontal',

    // Glass
    glassIntensity = 'md',
    glassTint = 'light',

    // Neon
    neonColor,
    neonGlow = true,

    // Animations
    entranceAnimation = 'fadeIn',
    entranceDelay = 0,
    loopAnimation = 'none',
    borderAnimation = 'none',
    borderAnimationSpeed = 2000,
    counterAnimation = 'scale',

    // Effects
    glow = false,
    shimmer = false,
    stroke = false,
    strokeWidth = 2,
    strokeColor,

    // Interactive
    onPress,
    pressAnimation = 'scale',
    haptic = true,
    hapticType = 'light',

    // Dismissible
    dismissible = false,
    onDismiss,

    // Positioning
    anchor = 'none',
    anchorOffset = 0,

    // Status
    status = 'none',
    statusPulse = true,

    // Loading
    loading = false,

    // Truncation
    maxWidth,
    truncate = false,

    // Visibility
    visible = true,

    // Styling
    style,
    textStyle,

    // Accessibility
    accessibilityLabel,
    accessibilityHint,

    // Test ID
    testID,
  } = props;

  const { theme } = useTheme();
  const reducedMotion = useReducedMotion();
  const { impact: triggerImpact } = useHaptic();
  const { screenReader, reduceTransparency } = useAccessibilitySnapshot();
  const shouldAnimateVisuals = !reducedMotion && !screenReader;

  // Responsive size
  const responsiveSize = useResponsiveValue(size) as string;
  const fallbackSizeConfig = SIZE_CONFIGS.md as SizeConfig;
  const sizeConfig: SizeConfig =
    (SIZE_CONFIGS[responsiveSize] as SizeConfig | undefined) ?? fallbackSizeConfig;

  // State
  const [prevCount, setPrevCount] = useState(count);
  const [isDismissed, setIsDismissed] = useState(false);

  // Handle backwards compatibility: if variant is a color value, treat it as solid + that color
  const isVariantActuallyColor = COLOR_VARIANTS.includes(variant as any);
  const actualVariant = isVariantActuallyColor
    ? 'solid'
    : variant === 'default'
      ? 'solid'
      : variant === 'soft'
        ? 'subtle'
        : variant;
  const actualColor = isVariantActuallyColor
    ? (variant as BadgeColor)
    : (colorScheme as BadgeColor) || color;

  // Animation values
  const pulseScale = useSharedValue(1);
  const bounceY = useSharedValue(0);
  const wiggleRotation = useSharedValue(0);
  const shakeX = useSharedValue(0);
  const breatheScale = useSharedValue(1);
  const heartbeatScale = useSharedValue(1);
  const spinRotation = useSharedValue(0);
  const floatY = useSharedValue(0);
  const glowOpacity = useSharedValue(0.5);
  const pressScale = useSharedValue(1);
  const pressOpacity = useSharedValue(1);
  const borderRotation = useSharedValue(0);
  const borderPulse = useSharedValue(1);
  const shimmerPos = useSharedValue(-100);
  const counterFlip = useSharedValue(0);
  const counterSlide = useSharedValue(0);

  // Cleanup animations on unmount
  useEffect(() => {
    return () => {
      cancelAnimation(pulseScale);
      cancelAnimation(bounceY);
      cancelAnimation(wiggleRotation);
      cancelAnimation(shakeX);
      cancelAnimation(breatheScale);
      cancelAnimation(heartbeatScale);
      cancelAnimation(spinRotation);
      cancelAnimation(floatY);
      cancelAnimation(glowOpacity);
      cancelAnimation(pressScale);
      cancelAnimation(pressOpacity);
      cancelAnimation(borderRotation);
      cancelAnimation(borderPulse);
      cancelAnimation(shimmerPos);
      cancelAnimation(counterFlip);
      cancelAnimation(counterSlide);
    };
  }, []);

  // Loop animations
  useEffect(() => {
    if (!shouldAnimateVisuals || loopAnimation === 'none') {
      cancelAnimation(pulseScale);
      cancelAnimation(bounceY);
      cancelAnimation(wiggleRotation);
      cancelAnimation(shakeX);
      cancelAnimation(breatheScale);
      cancelAnimation(heartbeatScale);
      cancelAnimation(spinRotation);
      cancelAnimation(floatY);
      cancelAnimation(glowOpacity);
      return;
    }

    switch (loopAnimation) {
      case 'pulse':
        pulseScale.value = withRepeat(
          withSequence(withTiming(1.15, { duration: 600 }), withTiming(1, { duration: 600 })),
          -1,
          true
        );
        break;
      case 'bounce':
        bounceY.value = withRepeat(
          withSequence(withTiming(-4, { duration: 400 }), withTiming(0, { duration: 400 })),
          -1,
          true
        );
        break;
      case 'wiggle':
        wiggleRotation.value = withRepeat(
          withSequence(
            withTiming(-5, { duration: 150 }),
            withTiming(5, { duration: 150 }),
            withTiming(-5, { duration: 150 }),
            withTiming(0, { duration: 150 })
          ),
          -1,
          false
        );
        break;
      case 'shake':
        shakeX.value = withRepeat(
          withSequence(
            withTiming(-3, { duration: 100 }),
            withTiming(3, { duration: 100 }),
            withTiming(-3, { duration: 100 }),
            withTiming(0, { duration: 100 })
          ),
          -1,
          false
        );
        break;
      case 'breathe':
        breatheScale.value = withRepeat(
          withSequence(withTiming(1.08, { duration: 1500 }), withTiming(1, { duration: 1500 })),
          -1,
          true
        );
        break;
      case 'heartbeat':
        heartbeatScale.value = withRepeat(
          withSequence(
            withTiming(1.2, { duration: 150 }),
            withTiming(1, { duration: 150 }),
            withTiming(1.2, { duration: 150 }),
            withTiming(1, { duration: 900 })
          ),
          -1,
          false
        );
        break;
      case 'spin':
        spinRotation.value = withRepeat(
          withTiming(360, { duration: 3000, easing: Easing.linear }),
          -1,
          false
        );
        break;
      case 'float':
        floatY.value = withRepeat(
          withSequence(
            withTiming(-5, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
            withTiming(0, { duration: 2000, easing: Easing.inOut(Easing.ease) })
          ),
          -1,
          true
        );
        break;
      case 'glow':
        glowOpacity.value = withRepeat(
          withSequence(withTiming(1, { duration: 1000 }), withTiming(0.3, { duration: 1000 })),
          -1,
          true
        );
        break;
    }
  }, [
    loopAnimation,
    pulseScale,
    bounceY,
    wiggleRotation,
    shakeX,
    breatheScale,
    heartbeatScale,
    spinRotation,
    floatY,
    glowOpacity,
    shouldAnimateVisuals,
  ]);

  // Border animations
  useEffect(() => {
    if (!shouldAnimateVisuals || borderAnimation === 'none') {
      cancelAnimation(borderRotation);
      cancelAnimation(borderPulse);
      cancelAnimation(shimmerPos);
      return;
    }

    switch (borderAnimation) {
      case 'rotate':
        borderRotation.value = withRepeat(
          withTiming(360, { duration: borderAnimationSpeed, easing: Easing.linear }),
          -1,
          false
        );
        break;
      case 'pulse':
        borderPulse.value = withRepeat(
          withSequence(
            withTiming(1.1, { duration: borderAnimationSpeed / 2 }),
            withTiming(1, { duration: borderAnimationSpeed / 2 })
          ),
          -1,
          true
        );
        break;
      case 'shimmer':
        shimmerPos.value = withRepeat(
          withTiming(100, { duration: borderAnimationSpeed, easing: Easing.linear }),
          -1,
          false
        );
        break;
    }
  }, [
    borderAnimation,
    borderAnimationSpeed,
    borderRotation,
    borderPulse,
    shimmerPos,
    shouldAnimateVisuals,
  ]);

  // Counter animation
  useEffect(() => {
    if (count !== prevCount && count !== undefined && shouldAnimateVisuals) {
      setPrevCount(count);

      if (counterAnimation === 'flip') {
        counterFlip.value = 0;
        counterFlip.value = withTiming(1, { duration: 400 });
      } else if (counterAnimation === 'slide') {
        counterSlide.value = count > (prevCount || 0) ? -10 : 10;
        counterSlide.value = withSpring(0, SPRING_CONFIG);
      } else if (counterAnimation === 'scale') {
        pulseScale.value = withSequence(
          withTiming(1.3, { duration: 150 }),
          withSpring(1, SPRING_CONFIG)
        );
      } else if (counterAnimation === 'bounce') {
        bounceY.value = withSequence(
          withTiming(-8, { duration: 150 }),
          withSpring(0, { damping: 8, stiffness: 200 })
        );
      }
    }
  }, [
    count,
    prevCount,
    counterAnimation,
    pulseScale,
    bounceY,
    counterFlip,
    counterSlide,
    shouldAnimateVisuals,
  ]);

  // Content logic - supports children, label, or count
  const content = useMemo(() => {
    if (dot) return null;
    if (count !== undefined) {
      const countStr = count > maxCount ? `${maxCount}+` : count.toString();
      return `${countPrefix}${countStr}${countSuffix}`;
    }
    return label ?? children;
  }, [label, count, maxCount, countPrefix, countSuffix, dot, children]);

  // Get colors based on actualColor prop - all from theme
  const {
    bg,
    text,
    border: borderColor,
  } = useMemo(() => {
    const colors = theme.colors;

    switch (actualColor) {
      case 'primary':
        return {
          bg: colors.interactive.primary,
          text: colors.text.onSecondary,
          border: colors.interactive.primary,
        };
      case 'secondary':
        return {
          bg: colors.interactive.secondary,
          text: colors.text.onSecondary,
          border: colors.interactive.secondary,
        };
      case 'success':
        return {
          bg: colors.semantic.success,
          text: colors.text.onSecondary,
          border: colors.semantic.success,
        };
      case 'warning':
        return {
          bg: colors.semantic.warning,
          text: colors.text.onSecondary,
          border: colors.semantic.warning,
        };
      case 'error':
        return {
          bg: colors.semantic.error,
          text: colors.text.onSecondary,
          border: colors.semantic.error,
        };
      case 'info':
        return {
          bg: colors.semantic.info,
          text: colors.text.onSecondary,
          border: colors.semantic.info,
        };
      case 'coral':
        return {
          bg: colors.accent.coral || colors.semantic.error,
          text: colors.text.onSecondary,
          border: colors.accent.coral || colors.semantic.error,
        };
      case 'gold':
        return {
          bg: colors.accent.gold || colors.semantic.warning,
          text: colors.text.onSecondary,
          border: colors.accent.gold || colors.semantic.warning,
        };
      case 'purple':
      case 'indigo':
        return {
          bg: colors.accent.indigo || colors.interactive.primary,
          text: colors.text.onSecondary,
          border: colors.accent.indigo || colors.interactive.primary,
        };
      case 'cyan':
        return {
          bg: colors.accent.cyan || colors.semantic.info,
          text: colors.text.onSecondary,
          border: colors.accent.cyan || colors.semantic.info,
        };
      case 'rose':
        return {
          bg: colors.accent.rose || colors.semantic.error,
          text: colors.text.onSecondary,
          border: colors.accent.rose || colors.semantic.error,
        };
      case 'neutral':
      default:
        return {
          bg: colors.surface.tertiary,
          text: colors.text.primary,
          border: colors.border.primary,
        };
    }
  }, [actualColor, theme]);

  // Get border radius based on shape
  const getBorderRadius = () => {
    switch (shape) {
      case 'circle':
        return 9999; // Very large number for perfect circle
      case 'square':
        return borderRadius.sm;
      case 'rounded':
      default:
        return borderRadius.full;
    }
  };

  // Styles
  const badgeStyle = useMemo((): ViewStyle => {
    const baseStyle: ViewStyle = {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: getBorderRadius(),
      alignSelf: 'flex-start',
    };

    // Add glow shadow effect
    if (
      (glow || actualVariant === 'glow') &&
      actualVariant !== 'outline' &&
      actualVariant !== 'subtle'
    ) {
      const glowShadow = Platform.select({
        ios: {
          shadowColor: bg,
          shadowOffset: { width: 0, height: spacing[1] },
          shadowOpacity: 0.35,
          shadowRadius: spacing[2],
        },
        android: { elevation: 4 },
      });
      Object.assign(baseStyle, glowShadow);
    }

    // Variants
    if (actualVariant === 'subtle') {
      baseStyle.backgroundColor = withOpacity(bg, 0.12);
    } else if (actualVariant === 'outline') {
      baseStyle.backgroundColor = 'transparent';
      baseStyle.borderWidth = borderWidth.thin;
      baseStyle.borderColor = borderColor;
    } else if (actualVariant === 'glass') {
      baseStyle.backgroundColor = withOpacity(theme.colors.surface.primary, 0.1);
      baseStyle.borderWidth = borderWidth.thin;
      baseStyle.borderColor = withOpacity(theme.colors.border.primary, 0.2);
      baseStyle.overflow = 'hidden';
    } else if (actualVariant === 'neon') {
      baseStyle.backgroundColor = theme.colors.surface.primary;
      baseStyle.overflow = 'hidden';
    } else if (actualVariant === 'gradient') {
      baseStyle.backgroundColor = 'transparent';
      baseStyle.overflow = 'hidden';
    } else {
      // Solid, glow
      baseStyle.backgroundColor = bg;
    }

    // Dot override
    if (dot) {
      baseStyle.width = sizeConfig.dotSize;
      baseStyle.height = sizeConfig.dotSize;
      baseStyle.paddingHorizontal = 0;
      baseStyle.minWidth = 0;
    } else {
      baseStyle.paddingHorizontal = sizeConfig.paddingHorizontal;
      baseStyle.paddingVertical = sizeConfig.paddingVertical;
      baseStyle.minWidth = sizeConfig.minWidth;
    }

    // Stroke
    if (stroke) {
      baseStyle.borderWidth = strokeWidth;
      baseStyle.borderColor = strokeColor || borderColor;
    }

    // Max width for truncation
    if (maxWidth) {
      baseStyle.maxWidth = maxWidth;
    }

    return baseStyle;
  }, [
    actualVariant,
    bg,
    borderColor,
    dot,
    sizeConfig,
    glow,
    theme,
    shape,
    stroke,
    strokeWidth,
    strokeColor,
    maxWidth,
  ]);

  // Text Color - uses theme colors
  const textColor = useMemo(() => {
    if (
      actualVariant === 'solid' ||
      actualVariant === 'gradient' ||
      actualVariant === 'glow' ||
      actualVariant === 'neon'
    ) {
      return text;
    }
    if (actualVariant === 'outline' || actualVariant === 'subtle') {
      return bg;
    }
    return theme.colors.text.primary;
  }, [actualVariant, text, bg, theme]);

  // Text style using tokens
  const computedTextStyle = useMemo((): TextStyle => {
    const flattenedTextStyle = StyleSheet.flatten(textStyle) ?? {};
    return {
      color: textColor,
      fontSize: sizeConfig.fontSize,
      fontWeight: fontWeights.bold as TextStyle['fontWeight'],
      lineHeight: sizeConfig.lineHeight,
      letterSpacing: typography.letterSpacing.wide,
      ...(truncate && { overflow: 'hidden', textOverflow: 'ellipsis' }),
      ...flattenedTextStyle,
    };
  }, [textColor, sizeConfig, truncate, textStyle]);

  // Icon style
  const iconLeftStyle = useMemo(
    () => ({
      marginRight: sizeConfig.iconGap,
    }),
    [sizeConfig]
  );

  const iconRightStyle = useMemo(
    () => ({
      marginLeft: sizeConfig.iconGap,
    }),
    [sizeConfig]
  );

  // Handlers
  const handlePress = useCallback(() => {
    if (haptic) {
      triggerImpact(hapticType);
    }

    onPress?.();
  }, [haptic, hapticType, onPress, triggerImpact]);

  const handleDismiss = useCallback(() => {
    if (haptic) {
      triggerImpact('light');
    }

    setIsDismissed(true);
    onDismiss?.();
  }, [haptic, onDismiss, triggerImpact]);

  const handlePressIn = useCallback(() => {
    if (shouldAnimateVisuals) {
      if (pressAnimation === 'scale') {
        pressScale.value = withSpring(0.9, PRESS_SPRING_CONFIG);
      } else if (pressAnimation === 'opacity') {
        pressOpacity.value = withTiming(0.6, { duration: 100 });
      } else if (pressAnimation === 'lift') {
        pressScale.value = withSpring(0.95, PRESS_SPRING_CONFIG);
      }
    }
  }, [pressAnimation, pressOpacity, pressScale, shouldAnimateVisuals]);

  const handlePressOut = useCallback(() => {
    if (shouldAnimateVisuals) {
      if (pressAnimation === 'scale' || pressAnimation === 'lift') {
        pressScale.value = withSpring(1, PRESS_SPRING_CONFIG);
      } else if (pressAnimation === 'opacity') {
        pressOpacity.value = withTiming(1, { duration: 150 });
      }
    } else {
      pressScale.value = 1;
      pressOpacity.value = 1;
    }
  }, [pressAnimation, pressOpacity, pressScale, shouldAnimateVisuals]);

  // Animated styles
  const loopAnimatedStyle = useAnimatedStyle<ViewStyle>(() => {
    return {
      transform: [
        { scale: pulseScale.value * breatheScale.value * heartbeatScale.value },
        { translateY: bounceY.value + floatY.value },
        { rotate: `${wiggleRotation.value + spinRotation.value}deg` },
        { translateX: shakeX.value },
      ] as BadgeTransform,
    };
  });

  const pressAnimatedStyle = useAnimatedStyle<ViewStyle>(() => {
    return {
      transform: [{ scale: pressScale.value }] as BadgeTransform,
      opacity: pressOpacity.value,
    };
  });

  const borderAnimatedStyle = useAnimatedStyle<ViewStyle>(() => {
    return {
      transform: [
        { scale: borderPulse.value },
        { rotate: `${borderRotation.value}deg` },
      ] as BadgeTransform,
    };
  });

  const glowAnimatedStyle = useAnimatedStyle(() => {
    return {
      opacity: loopAnimation === 'glow' ? glowOpacity.value : 1,
    };
  });

  const counterAnimatedStyle = useAnimatedStyle<ViewStyle>(() => {
    const rotateX = interpolate(counterFlip.value, [0, 0.5, 1], [0, 90, 0]);
    return {
      transform: [
        { rotateX: `${rotateX}deg` },
        { translateY: counterSlide.value },
      ] as BadgeTransform,
    };
  });

  // Get entrance animation
  const getEntranceAnimation = () => {
    if (!shouldAnimateVisuals || entranceAnimation === 'none') return undefined;

    const delay = entranceDelay;
    switch (entranceAnimation) {
      case 'fadeIn':
        return FadeIn.duration(200).delay(delay);
      case 'slideIn':
      case 'slideUp':
        return SlideInUp.duration(250).delay(delay);
      case 'slideDown':
        return SlideInDown.duration(250).delay(delay);
      case 'scale':
        return ZoomIn.duration(200).delay(delay);
      case 'bounce':
        return BounceIn.duration(400).delay(delay);
      case 'pop':
        return ZoomIn.duration(150).delay(delay).springify();
      case 'flip':
        return FlipInEasyX.duration(300).delay(delay);
      default:
        return FadeIn.duration(200).delay(delay);
    }
  };

  // Positioning for anchor
  const getAnchorStyle = (): ViewStyle | undefined => {
    if (anchor === 'none') return undefined;

    const offset = anchorOffset;
    const styles: ViewStyle = { position: 'absolute' };

    switch (anchor) {
      case 'topRight':
        styles.top = offset;
        styles.right = offset;
        break;
      case 'topLeft':
        styles.top = offset;
        styles.left = offset;
        break;
      case 'bottomRight':
        styles.bottom = offset;
        styles.right = offset;
        break;
      case 'bottomLeft':
        styles.bottom = offset;
        styles.left = offset;
        break;
    }

    return styles;
  };

  // Render badge content
  const renderContent = () => (
    <>
      {status !== 'none' && (
        <StatusDot status={status} size={sizeConfig.statusDotSize} pulse={statusPulse} />
      )}
      {icon && !loading && (
        <Icon
          name={icon}
          size={sizeConfig.iconSize}
          color={textColor}
          style={iconLeftStyle}
          animation={animateIcons ? 'pulse' : 'none'}
        />
      )}
      {loading ? (
        <ActivityIndicator
          size="small"
          color={textColor}
          accessibilityRole="progressbar"
          accessibilityLabel="Loading badge"
        />
      ) : (
        <AnimatedView style={counterAnimation !== 'none' ? counterAnimatedStyle : undefined}>
          <Text style={computedTextStyle} numberOfLines={1}>
            {content}
          </Text>
        </AnimatedView>
      )}
      {iconRight && !loading && (
        <Icon
          name={iconRight}
          size={sizeConfig.iconSize}
          color={textColor}
          style={iconRightStyle}
          animation={animateIcons ? 'pulse' : 'none'}
        />
      )}
      {dismissible && (
        <TouchableOpacity
          onPress={handleDismiss}
          accessibilityRole="button"
          accessibilityLabel="Dismiss badge"
          accessibilityHint="Removes this badge"
          hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
          style={{
            marginLeft: sizeConfig.iconGap,
            minWidth: touchTargets.minimum,
            minHeight: touchTargets.minimum,
            justifyContent: 'center',
          }}
        >
          <Icon name="x" size={sizeConfig.closeIconSize} color={textColor} />
        </TouchableOpacity>
      )}
    </>
  );

  if (!visible || isDismissed) return null;

  const entrance = getEntranceAnimation();
  const anchorStyle = getAnchorStyle();
  const isInteractive = !!onPress;
  const isNeon = actualVariant === 'neon';
  const isGlass = actualVariant === 'glass';
  const isGradient = actualVariant === 'gradient';

  const BadgeWrapper = isInteractive ? AnimatedTouchableOpacity : AnimatedView;
  const wrapperProps = isInteractive
    ? {
        onPress: handlePress,
        onPressIn: handlePressIn,
        onPressOut: handlePressOut,
        activeOpacity: 1,
        accessibilityRole: 'button' as const,
        accessibilityLabel,
        accessibilityHint,
        accessibilityState: { disabled: false },
      }
    : {
        accessibilityLabel,
      };

  // Separate layout animation from animated styles to avoid Reanimated
  // warning about opacity being overwritten by layout animation
  const wrapWithEntrance = (node: React.ReactNode) => {
    if (entrance) {
      return <AnimatedView entering={entrance}>{node}</AnimatedView>;
    }
    return node;
  };

  // Neon variant with gradient border
  if (isNeon && !dot) {
    const neonGradientColors: [string, string, ...string[]] = neonColor
      ? [neonColor, withOpacity(neonColor, 0.5)]
      : (gradients.aurora as unknown as [string, string, ...string[]]);

    return wrapWithEntrance(
      <AnimatedView style={[loopAnimatedStyle, glowAnimatedStyle, anchorStyle, style]}>
        <View style={{ position: 'relative' }}>
          {/* Neon gradient border */}
          <LinearGradient
            colors={neonGradientColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              StyleSheet.absoluteFill,
              {
                borderRadius: getBorderRadius() + 2,
                padding: borderWidth.medium,
              },
            ]}
            pointerEvents="none"
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          />
          <BadgeWrapper
            {...wrapperProps}
            style={[
              badgeStyle,
              { margin: borderWidth.medium },
              isInteractive && pressAnimatedStyle,
              borderAnimation !== 'none' && borderAnimatedStyle,
            ]}
            testID={testID}
          >
            {renderContent()}
          </BadgeWrapper>
        </View>
      </AnimatedView>
    );
  }

  // Gradient variant
  if (isGradient && gradientName && !dot) {
    const gradientColors = (gradients[gradientName] || gradients.sunset) as unknown as [
      string,
      string,
      ...string[],
    ];
    const gradientStart =
      gradientDirection === 'horizontal'
        ? { x: 0, y: 0.5 }
        : gradientDirection === 'vertical'
          ? { x: 0.5, y: 0 }
          : { x: 0, y: 0 }; // diagonal
    const gradientEnd =
      gradientDirection === 'horizontal'
        ? { x: 1, y: 0.5 }
        : gradientDirection === 'vertical'
          ? { x: 0.5, y: 1 }
          : { x: 1, y: 1 }; // diagonal

    return wrapWithEntrance(
      <AnimatedView style={[loopAnimatedStyle, glowAnimatedStyle, anchorStyle, style]}>
        <BadgeWrapper
          {...wrapperProps}
          style={[
            isInteractive && pressAnimatedStyle,
            borderAnimation !== 'none' && borderAnimatedStyle,
          ]}
          testID={testID}
        >
          <LinearGradient
            colors={gradientColors}
            start={gradientStart}
            end={gradientEnd}
            style={badgeStyle}
          >
            {renderContent()}
          </LinearGradient>
        </BadgeWrapper>
      </AnimatedView>
    );
  }

  // Standard badge (solid, subtle, outline, dot, glass)
  return wrapWithEntrance(
    <AnimatedView style={[loopAnimatedStyle, glowAnimatedStyle, anchorStyle, style]}>
      <BadgeWrapper
        {...wrapperProps}
        style={[
          badgeStyle,
          isInteractive && pressAnimatedStyle,
          borderAnimation !== 'none' && borderAnimatedStyle,
        ]}
        testID={testID}
      >
        {/* Glass background */}
        {isGlass && (
          <DesignSystemBlurView
            customIntensity={blurIntensity[glassIntensity] ?? blurIntensity.md}
            tint={glassTint}
            overlayColor={theme.colors.surface.primary}
            overlayOpacity={reduceTransparency ? 0.18 : 0.08}
            borderRadius={getBorderRadius()}
            animated={shouldAnimateVisuals}
            style={StyleSheet.absoluteFill}
          />
        )}

        {/* Shimmer effect */}
        {shimmer && shouldAnimateVisuals && (
          <AnimatedView
            pointerEvents="none"
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[
              StyleSheet.absoluteFill,
              {
                transform: [{ translateX: `${shimmerPos.value}%` }],
                backgroundColor: withOpacity('#FFFFFF', 0.2),
                width: '50%',
              },
            ]}
          />
        )}

        {!dot && renderContent()}
      </BadgeWrapper>
    </AnimatedView>
  );
};

BadgeBase.displayName = 'Badge';

export const Badge = memo(BadgeBase);

export default Badge;
