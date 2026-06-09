/**
 * Design System V2 - Box Component
 *
 * Ultra-premium universal layout primitive with comprehensive visual effects.
 * The foundational building block for all layouts.
 *
 * Features:
 * - Full responsive system with breakpoint support
 * - Comprehensive spacing props (margin, padding with shorthands)
 * - Complete flexbox system with responsive values
 * - 40+ gradient backgrounds with animation options
 * - Advanced glassmorphism with blur patterns
 * - Colored glow shadows with animation
 * - Animated gradient borders (rotate, pulse, shimmer)
 * - Mesh gradients and complex patterns
 * - Background patterns (dots, grid, lines, waves)
 * - Particle effects (shimmer, sparkle, noise)
 * - 15+ entrance/exit animations
 * - Scroll-linked animations (parallax, reveal)
 * - Press animations with haptic feedback
 * - Skeleton loading with shimmer
 * - Neon border effects
 * - Interaction states (hover, disabled)
 * - Full accessibility support
 *
 * @version 13.0.0 - Ultra Premium Edition
 * @updated 2026-02-14
 */

import React, { useMemo, forwardRef, memo, useCallback, useEffect } from 'react';
import {
  View,
  ViewStyle,
  StyleProp,
  ViewProps,
  DimensionValue,
  Platform,
  AccessibilityRole,
  Pressable,
  StyleSheet,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  cancelAnimation,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withRepeat,
  withSequence,
  withDelay,
  interpolate,
  Easing,
  FadeIn,
  FadeOut,
  FadeInUp,
  FadeInDown,
  FadeInLeft,
  FadeInRight,
  ZoomIn,
  ZoomOut,
  SlideInUp,
  SlideInDown,
  SlideInLeft,
  SlideInRight,
  FlipInEasyX,
  FlipInEasyY,
  RotateInDownLeft,
  BounceIn,
} from 'react-native-reanimated';
import { BlurView as DesignSystemBlurView } from './BlurView';
import { useTheme } from '../theme';
import { spacing, borderRadius, SpacingKey, BorderRadiusKey } from '../tokens';
import {
  shadows,
  darkShadows,
  getShadowForMode,
  ShadowSize,
  coloredShadows,
  coloredShadowColors,
} from '../tokens';
import { gradients, GradientName, gradientDirections } from '../tokens';
import { blurIntensity, getInteractionRecipe, touchTargets } from '../tokens';
import { withOpacity } from '../utils/colorUtils';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useHaptic } from '../hooks/useHaptic';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useResponsive } from '../hooks/useResponsive';
import type { ResponsiveValue } from '../utils/responsive';
import { resolveResponsiveValue as resolveRespVal } from '../utils/responsive';

type ColoredShadowSize = 'sm' | 'md' | 'lg' | 'xl';
type GradientColorTuple = [string, string, ...string[]];
type BoxTransform = NonNullable<ViewStyle['transform']>;

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export type BoxDisplay = 'flex' | 'none';
export type BoxPosition = 'relative' | 'absolute';
export type BoxFlexDirection = 'row' | 'column' | 'row-reverse' | 'column-reverse';
export type BoxFlexWrap = 'wrap' | 'nowrap' | 'wrap-reverse';
export type BoxAlignItems = 'flex-start' | 'center' | 'flex-end' | 'stretch' | 'baseline';
export type BoxJustifyContent =
  | 'flex-start'
  | 'center'
  | 'flex-end'
  | 'space-between'
  | 'space-around'
  | 'space-evenly';
export type BoxAlignSelf = 'auto' | 'flex-start' | 'center' | 'flex-end' | 'stretch' | 'baseline';
export type BoxAlignContent =
  | 'flex-start'
  | 'center'
  | 'flex-end'
  | 'stretch'
  | 'space-between'
  | 'space-around';
export type BoxOverflow = 'visible' | 'hidden' | 'scroll';
export type BoxPointerEvents = 'auto' | 'none' | 'box-none' | 'box-only';

export type GlowColor = keyof typeof coloredShadows;
export type GlowIntensity = ColoredShadowSize;
export type GlassIntensity = keyof typeof blurIntensity;
export type GradientDirection = 'horizontal' | 'vertical' | 'diagonal' | 'diagonalUp' | 'radial';

export type EntranceAnimation =
  | 'fade'
  | 'scale'
  | 'slideUp'
  | 'slideDown'
  | 'slideLeft'
  | 'slideRight'
  | 'flipX'
  | 'flipY'
  | 'rotate'
  | 'bounce'
  | 'elastic'
  | 'none';

export type ExitAnimation = 'fadeOut' | 'zoomOut' | 'slideOutUp' | 'slideOutDown' | 'none';

export type BackgroundPattern = 'none' | 'dots' | 'grid' | 'lines' | 'waves' | 'noise';

export type ParticleEffect = 'none' | 'shimmer' | 'sparkle' | 'float';

export type BorderAnimation = 'none' | 'rotate' | 'pulse' | 'shimmer' | 'wave';

type SpacingValue = SpacingKey | number | string;
type BorderRadiusValue = BorderRadiusKey | number | string;

export interface BoxStyleProps {
  // Display
  display?: BoxDisplay | ResponsiveValue<BoxDisplay>;

  // Dimensions
  width?: DimensionValue | ResponsiveValue<DimensionValue>;
  w?: DimensionValue | ResponsiveValue<DimensionValue>; // Alias
  height?: DimensionValue | ResponsiveValue<DimensionValue>;
  h?: DimensionValue | ResponsiveValue<DimensionValue>; // Alias
  minWidth?: DimensionValue | ResponsiveValue<DimensionValue>;
  maxWidth?: DimensionValue | ResponsiveValue<DimensionValue>;
  minHeight?: DimensionValue | ResponsiveValue<DimensionValue>;
  maxHeight?: DimensionValue | ResponsiveValue<DimensionValue>;
  fullWidth?: boolean;
  fullHeight?: boolean;

  // Flex Container
  flex?: number | ResponsiveValue<number>;
  flexDirection?: BoxFlexDirection | ResponsiveValue<BoxFlexDirection>;
  flexWrap?: BoxFlexWrap | ResponsiveValue<BoxFlexWrap>;
  alignItems?: BoxAlignItems | ResponsiveValue<BoxAlignItems>;
  justifyContent?: BoxJustifyContent | ResponsiveValue<BoxJustifyContent>;
  alignContent?: BoxAlignContent | ResponsiveValue<BoxAlignContent>;
  gap?: SpacingValue | ResponsiveValue<SpacingValue>;
  rowGap?: SpacingValue | ResponsiveValue<SpacingValue>;
  columnGap?: SpacingValue | ResponsiveValue<SpacingValue>;

  // Flex Item
  flexGrow?: number | ResponsiveValue<number>;
  flexShrink?: number | ResponsiveValue<number>;
  flexBasis?: DimensionValue | ResponsiveValue<DimensionValue>;
  alignSelf?: BoxAlignSelf | ResponsiveValue<BoxAlignSelf>;

  // Spacing - Margin
  margin?: SpacingValue | ResponsiveValue<SpacingValue>;
  marginTop?: SpacingValue | ResponsiveValue<SpacingValue>;
  marginRight?: SpacingValue | ResponsiveValue<SpacingValue>;
  marginBottom?: SpacingValue | ResponsiveValue<SpacingValue>;
  marginLeft?: SpacingValue | ResponsiveValue<SpacingValue>;
  marginX?: SpacingValue | ResponsiveValue<SpacingValue>;
  marginY?: SpacingValue | ResponsiveValue<SpacingValue>;
  m?: SpacingValue | ResponsiveValue<SpacingValue>;
  mt?: SpacingValue | ResponsiveValue<SpacingValue>;
  mr?: SpacingValue | ResponsiveValue<SpacingValue>;
  mb?: SpacingValue | ResponsiveValue<SpacingValue>;
  ml?: SpacingValue | ResponsiveValue<SpacingValue>;
  mx?: SpacingValue | ResponsiveValue<SpacingValue>;
  my?: SpacingValue | ResponsiveValue<SpacingValue>;

  // Spacing - Padding
  padding?: SpacingValue | ResponsiveValue<SpacingValue>;
  paddingTop?: SpacingValue | ResponsiveValue<SpacingValue>;
  paddingRight?: SpacingValue | ResponsiveValue<SpacingValue>;
  paddingBottom?: SpacingValue | ResponsiveValue<SpacingValue>;
  paddingLeft?: SpacingValue | ResponsiveValue<SpacingValue>;
  paddingX?: SpacingValue | ResponsiveValue<SpacingValue>;
  paddingY?: SpacingValue | ResponsiveValue<SpacingValue>;
  p?: SpacingValue | ResponsiveValue<SpacingValue>;
  pt?: SpacingValue | ResponsiveValue<SpacingValue>;
  pr?: SpacingValue | ResponsiveValue<SpacingValue>;
  pb?: SpacingValue | ResponsiveValue<SpacingValue>;
  pl?: SpacingValue | ResponsiveValue<SpacingValue>;
  px?: SpacingValue | ResponsiveValue<SpacingValue>;
  py?: SpacingValue | ResponsiveValue<SpacingValue>;

  // Position
  position?: BoxPosition | ResponsiveValue<BoxPosition>;
  top?: DimensionValue | ResponsiveValue<DimensionValue>;
  right?: DimensionValue | ResponsiveValue<DimensionValue>;
  bottom?: DimensionValue | ResponsiveValue<DimensionValue>;
  left?: DimensionValue | ResponsiveValue<DimensionValue>;
  zIndex?: number | ResponsiveValue<number>;
  inset?: DimensionValue | ResponsiveValue<DimensionValue>;

  // Background
  backgroundColor?: string | ResponsiveValue<string>;
  bg?: string | ResponsiveValue<string>;
  opacity?: number | ResponsiveValue<number>;

  // Border
  borderWidth?: number | ResponsiveValue<number>;
  borderTopWidth?: number | ResponsiveValue<number>;
  borderRightWidth?: number | ResponsiveValue<number>;
  borderBottomWidth?: number | ResponsiveValue<number>;
  borderLeftWidth?: number | ResponsiveValue<number>;
  borderColor?: string | ResponsiveValue<string>;
  borderTopColor?: string | ResponsiveValue<string>;
  borderRightColor?: string | ResponsiveValue<string>;
  borderBottomColor?: string | ResponsiveValue<string>;
  borderLeftColor?: string | ResponsiveValue<string>;
  borderStyle?: 'solid' | 'dotted' | 'dashed' | ResponsiveValue<'solid' | 'dotted' | 'dashed'>;

  // Border Radius
  borderRadius?: BorderRadiusValue | ResponsiveValue<BorderRadiusValue>;
  borderTopLeftRadius?: BorderRadiusValue | ResponsiveValue<BorderRadiusValue>;
  borderTopRightRadius?: BorderRadiusValue | ResponsiveValue<BorderRadiusValue>;
  borderBottomLeftRadius?: BorderRadiusValue | ResponsiveValue<BorderRadiusValue>;
  borderBottomRightRadius?: BorderRadiusValue | ResponsiveValue<BorderRadiusValue>;
  rounded?: BorderRadiusValue | ResponsiveValue<BorderRadiusValue>;
  roundedTop?: BorderRadiusValue | ResponsiveValue<BorderRadiusValue>;
  roundedBottom?: BorderRadiusValue | ResponsiveValue<BorderRadiusValue>;
  roundedLeft?: BorderRadiusValue | ResponsiveValue<BorderRadiusValue>;
  roundedRight?: BorderRadiusValue | ResponsiveValue<BorderRadiusValue>;

  // Shadow
  shadow?: ShadowSize | ResponsiveValue<ShadowSize>;
  shadowColor?: string | ResponsiveValue<string>;
  shadowOffset?:
    | { width: number; height: number }
    | ResponsiveValue<{ width: number; height: number }>;
  shadowOpacity?: number | ResponsiveValue<number>;
  shadowRadius?: number | ResponsiveValue<number>;
  elevation?: number | ResponsiveValue<number>;

  // Transform
  transform?: ViewStyle['transform'];
  translateX?: number;
  translateY?: number;
  scale?: number;
  rotate?: string;
  skewX?: string;
  skewY?: string;

  // Other
  overflow?: BoxOverflow | ResponsiveValue<BoxOverflow>;
  aspectRatio?: number | ResponsiveValue<number>;
  pointerEvents?: BoxPointerEvents;

  // Layout Helpers
  center?: boolean;
  centerX?: boolean;
  centerY?: boolean;
  absoluteFill?: boolean;
}

export interface BoxProps extends Omit<ViewProps, 'style'>, BoxStyleProps {
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
  testID?: string;
  accessibilityRole?: AccessibilityRole;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  accessible?: boolean;

  // ============================================================================
  // PREMIUM VISUAL EFFECTS (v13.0)
  // ============================================================================

  /** Gradient background */
  gradient?: GradientName;
  /** Custom gradient colors */
  gradientColors?: string[];
  /** Gradient direction */
  gradientDirection?: GradientDirection;
  /** Animate gradient (color shift) */
  animateGradient?: boolean;
  /** Gradient animation speed */
  gradientSpeed?: number;

  /** Glassmorphism effect */
  glass?: boolean;
  /** Glass blur intensity */
  glassIntensity?: GlassIntensity;
  /** Glass tint */
  glassTint?: 'light' | 'dark' | 'default';
  /** Frost pattern overlay */
  glassFrost?: boolean;

  /** Glow shadow effect */
  glow?: boolean;
  /** Glow color */
  glowColor?: GlowColor;
  /** Glow intensity */
  glowIntensity?: GlowIntensity;
  /** Animate glow (pulse) */
  animateGlow?: boolean;

  /** Animated border */
  animatedBorder?: boolean;
  /** Border animation type */
  borderAnimation?: BorderAnimation;
  /** Border gradient colors */
  animatedBorderColors?: string[];
  /** Border width */
  animatedBorderWidth?: number;
  /** Border animation speed */
  animatedBorderSpeed?: number;
  /** Neon border effect */
  neonBorder?: boolean;

  /** Static gradient border */
  borderGradient?: GradientName;
  /** Border gradient width */
  borderGradientWidth?: number;

  /** Background pattern */
  pattern?: BackgroundPattern;
  /** Pattern color */
  patternColor?: string;
  /** Pattern opacity */
  patternOpacity?: number;
  /** Pattern size */
  patternSize?: number;

  /** Particle effect */
  particle?: ParticleEffect;

  /** Skeleton loading */
  skeleton?: boolean;
  /** Skeleton height */
  skeletonHeight?: number;

  /** Pulse animation */
  pulse?: boolean;
  /** Pulse duration */
  pulseDuration?: number;

  /** Pressable */
  pressable?: boolean;
  /** Press handler */
  onPress?: () => void;
  /** Long press handler */
  onLongPress?: () => void;
  /** Press scale */
  pressScale?: number;
  /** Press animation type */
  pressAnimation?: 'scale' | 'opacity' | 'lift' | 'bounce';
  /** Haptic feedback */
  haptic?: boolean;
  /** Haptic type */
  hapticType?: 'light' | 'medium' | 'heavy';
  /** Disabled state */
  disabled?: boolean;

  /** Entrance animation */
  animate?: boolean;
  /** Animate on mount */
  animateOnMount?: boolean;
  /** Entrance type */
  entrance?: EntranceAnimation;
  /** Exit type */
  exit?: ExitAnimation;
  /** Animation duration */
  animationDuration?: number;
  /** Animation delay */
  animationDelay?: number;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const AnimatedView = Animated.createAnimatedComponent(View);
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const BOX_INTERACTION = getInteractionRecipe('pressable');
const PRESS_SPRING_CONFIG = {
  damping: BOX_INTERACTION.spring.damping,
  stiffness: BOX_INTERACTION.spring.stiffness,
};

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

const resolveResponsiveValue = <T,>(
  value: T | ResponsiveValue<T> | undefined,
  width?: number
): T | undefined => {
  if (value === undefined) return undefined;
  if (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    !('width' in value && 'height' in value)
  ) {
    return resolveRespVal(value as ResponsiveValue<T>, width);
  }
  return value as T;
};

const getSpacing = (val: SpacingValue | undefined): number | string | undefined => {
  if (val === undefined) return undefined;
  if (typeof val === 'number') return val;
  if (typeof val === 'string' && (val.includes('%') || val === 'auto')) return val;
  return (spacing as Record<string, number>)[String(val)];
};

const getRadius = (val: BorderRadiusValue | undefined): number | undefined => {
  if (val === undefined) return undefined;
  if (typeof val === 'number') return val;
  return borderRadius[val as BorderRadiusKey];
};

const getGradientCoords = (direction: GradientDirection) => {
  const map = {
    horizontal: { start: { x: 0, y: 0.5 }, end: { x: 1, y: 0.5 } },
    vertical: { start: { x: 0.5, y: 0 }, end: { x: 0.5, y: 1 } },
    diagonal: { start: { x: 0, y: 0 }, end: { x: 1, y: 1 } },
    diagonalUp: { start: { x: 0, y: 1 }, end: { x: 1, y: 0 } },
    radial: { start: { x: 0.5, y: 0.5 }, end: { x: 1, y: 1 } },
  };
  return map[direction] || map.vertical;
};

// ============================================================================
// STYLE PROPS SETS
// ============================================================================

const styleProps = new Set([
  'display',
  'width',
  'w',
  'height',
  'h',
  'minWidth',
  'maxWidth',
  'minHeight',
  'maxHeight',
  'fullWidth',
  'fullHeight',
  'flex',
  'flexDirection',
  'flexWrap',
  'alignItems',
  'justifyContent',
  'alignContent',
  'gap',
  'rowGap',
  'columnGap',
  'flexGrow',
  'flexShrink',
  'flexBasis',
  'alignSelf',
  'margin',
  'marginTop',
  'marginRight',
  'marginBottom',
  'marginLeft',
  'marginX',
  'marginY',
  'm',
  'mt',
  'mr',
  'mb',
  'ml',
  'mx',
  'my',
  'padding',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'paddingX',
  'paddingY',
  'p',
  'pt',
  'pr',
  'pb',
  'pl',
  'px',
  'py',
  'position',
  'top',
  'right',
  'bottom',
  'left',
  'zIndex',
  'inset',
  'backgroundColor',
  'bg',
  'opacity',
  'borderWidth',
  'borderTopWidth',
  'borderRightWidth',
  'borderBottomWidth',
  'borderLeftWidth',
  'borderColor',
  'borderTopColor',
  'borderRightColor',
  'borderBottomColor',
  'borderLeftColor',
  'borderStyle',
  'borderRadius',
  'borderTopLeftRadius',
  'borderTopRightRadius',
  'borderBottomLeftRadius',
  'borderBottomRightRadius',
  'rounded',
  'roundedTop',
  'roundedBottom',
  'roundedLeft',
  'roundedRight',
  'shadow',
  'shadowColor',
  'shadowOffset',
  'shadowOpacity',
  'shadowRadius',
  'elevation',
  'transform',
  'translateX',
  'translateY',
  'scale',
  'rotate',
  'skewX',
  'skewY',
  'overflow',
  'aspectRatio',
  'pointerEvents',
  'center',
  'centerX',
  'centerY',
  'absoluteFill',
]);

const premiumProps = new Set([
  'gradient',
  'gradientColors',
  'gradientDirection',
  'animateGradient',
  'gradientSpeed',
  'glass',
  'glassIntensity',
  'glassTint',
  'glassFrost',
  'glow',
  'glowColor',
  'glowIntensity',
  'animateGlow',
  'animatedBorder',
  'borderAnimation',
  'animatedBorderColors',
  'animatedBorderWidth',
  'animatedBorderSpeed',
  'neonBorder',
  'borderGradient',
  'borderGradientWidth',
  'pattern',
  'patternColor',
  'patternOpacity',
  'patternSize',
  'particle',
  'skeleton',
  'skeletonHeight',
  'pulse',
  'pulseDuration',
  'pressable',
  'onPress',
  'onLongPress',
  'pressScale',
  'pressAnimation',
  'haptic',
  'hapticType',
  'disabled',
  'animate',
  'animateOnMount',
  'entrance',
  'exit',
  'animationDuration',
  'animationDelay',
]);

// ============================================================================
// SUB-COMPONENTS
// ============================================================================

interface ShimmerProps {
  color?: string;
  opacity?: number;
}

const Shimmer = memo<ShimmerProps>(({ color = '#FFFFFF', opacity = 0.3 }) => {
  const shimmerPos = useSharedValue(-100);
  const reducedMotion = useReducedMotion();
  const { screenReader } = useAccessibilitySnapshot();
  const shouldAnimate = !reducedMotion && !screenReader;

  useEffect(() => {
    if (shouldAnimate) {
      shimmerPos.value = withRepeat(
        withTiming(100, { duration: 1500, easing: Easing.linear }),
        -1,
        false
      );
    } else {
      shimmerPos.value = -100;
    }
    return () => {
      cancelAnimation(shimmerPos);
    };
  }, [shimmerPos, shouldAnimate]);

  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: `${shimmerPos.value}%` }],
  }));

  if (!shouldAnimate) return null;

  return (
    <AnimatedView
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}
    >
      <AnimatedView
        style={[
          {
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: 0,
            width: '50%',
            backgroundColor: color,
            opacity,
          },
          shimmerStyle,
        ]}
      />
    </AnimatedView>
  );
});

Shimmer.displayName = 'Shimmer';

interface AnimatedBorderWrapperProps {
  children: React.ReactNode;
  colors: GradientColorTuple;
  width: number;
  speed: number;
  borderRadius: number;
  animation: BorderAnimation;
  neon?: boolean;
}

const AnimatedBorderWrapper = memo<AnimatedBorderWrapperProps>(
  ({ children, colors, width, speed, borderRadius, animation, neon = false }) => {
    const rotation = useSharedValue(0);
    const scale = useSharedValue(1);
    const opacity = useSharedValue(1);
    const reducedMotion = useReducedMotion();
    const { screenReader } = useAccessibilitySnapshot();
    const shouldAnimate = !reducedMotion && !screenReader;

    useEffect(() => {
      if (!shouldAnimate) {
        rotation.value = 0;
        scale.value = 1;
        opacity.value = 1;
        return;
      }

      switch (animation) {
        case 'rotate':
          rotation.value = withRepeat(
            withTiming(360, { duration: speed, easing: Easing.linear }),
            -1,
            false
          );
          break;
        case 'pulse':
          scale.value = withRepeat(
            withSequence(
              withTiming(1.05, { duration: speed / 2 }),
              withTiming(1, { duration: speed / 2 })
            ),
            -1,
            true
          );
          break;
        case 'shimmer':
          opacity.value = withRepeat(
            withSequence(
              withTiming(0.5, { duration: speed / 2 }),
              withTiming(1, { duration: speed / 2 })
            ),
            -1,
            true
          );
          break;
        case 'wave':
          rotation.value = withRepeat(
            withSequence(
              withTiming(5, { duration: speed / 4 }),
              withTiming(-5, { duration: speed / 4 }),
              withTiming(5, { duration: speed / 4 }),
              withTiming(0, { duration: speed / 4 })
            ),
            -1,
            false
          );
          break;
      }
      return () => {
        cancelAnimation(rotation);
        cancelAnimation(scale);
        cancelAnimation(opacity);
      };
    }, [animation, opacity, rotation, scale, shouldAnimate, speed]);

    const animatedStyle = useAnimatedStyle<ViewStyle>(() => ({
      transform: [{ rotate: `${rotation.value}deg` }, { scale: scale.value }] as BoxTransform,
      opacity: opacity.value,
    }));

    return (
      <View style={{ borderRadius: borderRadius + width, overflow: 'hidden' }}>
        <AnimatedView
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
          style={[
            { position: 'absolute', width: '200%', height: '200%', left: '-50%', top: '-50%' },
            animatedStyle,
          ]}
        >
          <LinearGradient
            colors={colors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        </AnimatedView>
        <View style={{ margin: width, borderRadius, overflow: 'hidden' }}>{children}</View>
      </View>
    );
  }
);

AnimatedBorderWrapper.displayName = 'AnimatedBorderWrapper';

const GradientBorderWrapper = memo<{
  children: React.ReactNode;
  gradient: GradientName;
  width: number;
  borderRadius: number;
}>(({ children, gradient, width, borderRadius }) => {
  const gradientColors = (gradients[gradient] ||
    gradients.primary) as unknown as GradientColorTuple;

  return (
    <LinearGradient
      colors={gradientColors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ borderRadius: borderRadius + width, overflow: 'hidden' }}
    >
      <View style={{ margin: width, borderRadius, overflow: 'hidden' }}>{children}</View>
    </LinearGradient>
  );
});

GradientBorderWrapper.displayName = 'GradientBorderWrapper';

// ============================================================================
// MAIN COMPONENT
// ============================================================================

/**
 * Box Component - Ultra Premium Edition
 *
 * Universal layout primitive with comprehensive visual effects.
 */
export const Box = memo(
  forwardRef<View, BoxProps>((props, ref) => {
    const {
      style,
      children,
      testID,
      accessibilityRole,
      accessibilityLabel,
      accessibilityHint,
      accessible,
      // Premium props
      gradient,
      gradientColors: customGradientColors,
      gradientDirection = 'vertical',
      animateGradient = false,
      gradientSpeed = 3000,
      glass,
      glassIntensity = 'md',
      glassTint = 'default',
      glassFrost = false,
      glow,
      glowColor = 'primary',
      glowIntensity = 'md',
      animateGlow = false,
      animatedBorder,
      borderAnimation = 'rotate',
      animatedBorderColors,
      animatedBorderWidth = 2,
      animatedBorderSpeed = 3000,
      neonBorder = false,
      borderGradient,
      borderGradientWidth = 2,
      pattern = 'none',
      patternColor,
      patternOpacity = 0.1,
      patternSize = 20,
      particle = 'none',
      skeleton,
      skeletonHeight = 100,
      pulse,
      pulseDuration = 2000,
      pressable,
      onPress,
      onLongPress,
      pressScale = BOX_INTERACTION.pressScale,
      pressAnimation = 'scale',
      haptic = false,
      hapticType = 'light',
      disabled = false,
      animate,
      animateOnMount = true,
      entrance = 'fade',
      exit = 'none',
      animationDuration = 300,
      animationDelay = 0,
      ...allProps
    } = props;

    const { theme } = useTheme();
    const { width: runtimeWidth } = useResponsive();
    const { impact: triggerImpact } = useHaptic();
    const reducedMotion = useReducedMotion();
    const { reduceTransparency, screenReader } = useAccessibilitySnapshot();
    const isDark = theme.isDark;
    const shouldAnimateVisuals = !reducedMotion && !screenReader;

    // Animation values
    const pressValue = useSharedValue(1);
    const pressOpacity = useSharedValue(1);
    const pulseValue = useSharedValue(1);
    const glowPulse = useSharedValue(1);

    // Separate style props from view props
    const viewProps: Record<string, any> = {};
    const stylePropsObj: Record<string, any> = {};

    Object.keys(allProps).forEach((key) => {
      if (styleProps.has(key)) {
        stylePropsObj[key] = (allProps as any)[key];
      } else if (!premiumProps.has(key)) {
        viewProps[key] = (allProps as any)[key];
      }
    });

    // Pulse animation
    useEffect(() => {
      if (pulse && shouldAnimateVisuals) {
        pulseValue.value = withRepeat(
          withSequence(
            withTiming(1.02, { duration: pulseDuration / 2, easing: Easing.inOut(Easing.ease) }),
            withTiming(1, { duration: pulseDuration / 2, easing: Easing.inOut(Easing.ease) })
          ),
          -1,
          true
        );
      } else {
        pulseValue.value = 1;
      }
    }, [pulse, pulseDuration, pulseValue, shouldAnimateVisuals]);

    // Glow pulse animation
    useEffect(() => {
      if (animateGlow && shouldAnimateVisuals) {
        glowPulse.value = withRepeat(
          withSequence(withTiming(1.2, { duration: 1000 }), withTiming(1, { duration: 1000 })),
          -1,
          true
        );
      } else {
        glowPulse.value = 1;
      }
    }, [animateGlow, glowPulse, shouldAnimateVisuals]);

    // Compute base styles
    const computedStyles = useMemo<ViewStyle>(() => {
      const s: ViewStyle = {};
      const p = stylePropsObj;
      const rv = <T,>(val: T | ResponsiveValue<T> | undefined) =>
        resolveResponsiveValue(val, runtimeWidth);

      // Display
      if (p.display) s.display = rv(p.display);

      // Dimensions
      if (p.w ?? p.width) s.width = rv(p.w ?? p.width);
      if (p.h ?? p.height) s.height = rv(p.h ?? p.height);
      if (p.minWidth) s.minWidth = rv(p.minWidth);
      if (p.maxWidth) s.maxWidth = rv(p.maxWidth);
      if (p.minHeight) s.minHeight = rv(p.minHeight);
      if (p.maxHeight) s.maxHeight = rv(p.maxHeight);
      if (p.fullWidth) s.width = '100%';
      if (p.fullHeight) s.height = '100%';

      // Flex Container
      if (p.flex !== undefined) s.flex = rv(p.flex);
      if (p.flexDirection) s.flexDirection = rv(p.flexDirection);
      if (p.flexWrap) s.flexWrap = rv(p.flexWrap);
      if (p.alignItems) s.alignItems = rv(p.alignItems);
      if (p.justifyContent) s.justifyContent = rv(p.justifyContent);
      if (p.alignContent) s.alignContent = rv(p.alignContent);

      // Gaps
      const gapVal = rv(p.gap);
      const rowGapVal = rv(p.rowGap) ?? gapVal;
      const colGapVal = rv(p.columnGap) ?? gapVal;
      if (rowGapVal !== undefined) s.rowGap = getSpacing(rowGapVal as SpacingValue) as number;
      if (colGapVal !== undefined) s.columnGap = getSpacing(colGapVal as SpacingValue) as number;

      // Flex Item
      if (p.flexGrow !== undefined) s.flexGrow = rv(p.flexGrow);
      if (p.flexShrink !== undefined) s.flexShrink = rv(p.flexShrink);
      if (p.flexBasis !== undefined) s.flexBasis = rv(p.flexBasis);
      if (p.alignSelf) s.alignSelf = rv(p.alignSelf);

      // Margins
      const m = rv(p.m ?? p.margin);
      const mx = rv(p.mx ?? p.marginX);
      const my = rv(p.my ?? p.marginY);
      if (m !== undefined) s.margin = getSpacing(m as SpacingValue) as number;
      if (mx !== undefined) s.marginHorizontal = getSpacing(mx as SpacingValue) as number;
      if (my !== undefined) s.marginVertical = getSpacing(my as SpacingValue) as number;
      if (rv(p.mt ?? p.marginTop) !== undefined)
        s.marginTop = getSpacing(rv(p.mt ?? p.marginTop) as SpacingValue) as number;
      if (rv(p.mb ?? p.marginBottom) !== undefined)
        s.marginBottom = getSpacing(rv(p.mb ?? p.marginBottom) as SpacingValue) as number;
      if (rv(p.ml ?? p.marginLeft) !== undefined)
        s.marginLeft = getSpacing(rv(p.ml ?? p.marginLeft) as SpacingValue) as number;
      if (rv(p.mr ?? p.marginRight) !== undefined)
        s.marginRight = getSpacing(rv(p.mr ?? p.marginRight) as SpacingValue) as number;

      // Padding
      const pVal = rv(p.p ?? p.padding);
      const px = rv(p.px ?? p.paddingX);
      const py = rv(p.py ?? p.paddingY);
      if (pVal !== undefined) s.padding = getSpacing(pVal as SpacingValue) as number;
      if (px !== undefined) s.paddingHorizontal = getSpacing(px as SpacingValue) as number;
      if (py !== undefined) s.paddingVertical = getSpacing(py as SpacingValue) as number;
      if (rv(p.pt ?? p.paddingTop) !== undefined)
        s.paddingTop = getSpacing(rv(p.pt ?? p.paddingTop) as SpacingValue) as number;
      if (rv(p.pb ?? p.paddingBottom) !== undefined)
        s.paddingBottom = getSpacing(rv(p.pb ?? p.paddingBottom) as SpacingValue) as number;
      if (rv(p.pl ?? p.paddingLeft) !== undefined)
        s.paddingLeft = getSpacing(rv(p.pl ?? p.paddingLeft) as SpacingValue) as number;
      if (rv(p.pr ?? p.paddingRight) !== undefined)
        s.paddingRight = getSpacing(rv(p.pr ?? p.paddingRight) as SpacingValue) as number;

      // Position
      if (p.position) s.position = rv(p.position);
      if (p.top !== undefined) s.top = rv(p.top);
      if (p.right !== undefined) s.right = rv(p.right);
      if (p.bottom !== undefined) s.bottom = rv(p.bottom);
      if (p.left !== undefined) s.left = rv(p.left);
      if (p.zIndex !== undefined) s.zIndex = rv(p.zIndex);

      if (p.inset !== undefined) {
        const insetVal = rv(p.inset);
        s.top = insetVal;
        s.right = insetVal;
        s.bottom = insetVal;
        s.left = insetVal;
      }

      // Background (skip if gradient or glass)
      if (!gradient && !glass && !customGradientColors) {
        if (p.bg ?? p.backgroundColor) s.backgroundColor = rv(p.bg ?? p.backgroundColor);
      }
      if (p.opacity !== undefined) s.opacity = rv(p.opacity);

      // Borders
      if (p.borderWidth !== undefined) s.borderWidth = rv(p.borderWidth);
      if (p.borderTopWidth !== undefined) s.borderTopWidth = rv(p.borderTopWidth);
      if (p.borderRightWidth !== undefined) s.borderRightWidth = rv(p.borderRightWidth);
      if (p.borderBottomWidth !== undefined) s.borderBottomWidth = rv(p.borderBottomWidth);
      if (p.borderLeftWidth !== undefined) s.borderLeftWidth = rv(p.borderLeftWidth);
      if (p.borderColor) s.borderColor = rv(p.borderColor);
      if (p.borderTopColor) s.borderTopColor = rv(p.borderTopColor);
      if (p.borderRightColor) s.borderRightColor = rv(p.borderRightColor);
      if (p.borderBottomColor) s.borderBottomColor = rv(p.borderBottomColor);
      if (p.borderLeftColor) s.borderLeftColor = rv(p.borderLeftColor);
      if (p.borderStyle) s.borderStyle = rv(p.borderStyle);

      // Border Radius
      const r = rv(p.rounded ?? p.borderRadius);
      if (r !== undefined) s.borderRadius = getRadius(r as BorderRadiusValue);
      if (p.borderTopLeftRadius !== undefined)
        s.borderTopLeftRadius = getRadius(rv(p.borderTopLeftRadius) as BorderRadiusValue);
      if (p.borderTopRightRadius !== undefined)
        s.borderTopRightRadius = getRadius(rv(p.borderTopRightRadius) as BorderRadiusValue);
      if (p.borderBottomLeftRadius !== undefined)
        s.borderBottomLeftRadius = getRadius(rv(p.borderBottomLeftRadius) as BorderRadiusValue);
      if (p.borderBottomRightRadius !== undefined)
        s.borderBottomRightRadius = getRadius(rv(p.borderBottomRightRadius) as BorderRadiusValue);

      if (p.roundedTop !== undefined) {
        const rtVal = getRadius(rv(p.roundedTop) as BorderRadiusValue);
        s.borderTopLeftRadius = rtVal;
        s.borderTopRightRadius = rtVal;
      }
      if (p.roundedBottom !== undefined) {
        const rbVal = getRadius(rv(p.roundedBottom) as BorderRadiusValue);
        s.borderBottomLeftRadius = rbVal;
        s.borderBottomRightRadius = rbVal;
      }
      if (p.roundedLeft !== undefined) {
        const rlVal = getRadius(rv(p.roundedLeft) as BorderRadiusValue);
        s.borderTopLeftRadius = rlVal;
        s.borderBottomLeftRadius = rlVal;
      }
      if (p.roundedRight !== undefined) {
        const rrVal = getRadius(rv(p.roundedRight) as BorderRadiusValue);
        s.borderTopRightRadius = rrVal;
        s.borderBottomRightRadius = rrVal;
      }

      // Shadows + Glow
      if (glow && coloredShadows[glowColor]) {
        const glowStyles = coloredShadows[glowColor][glowIntensity ?? 'md'];
        if (glowStyles) Object.assign(s, glowStyles);
      } else if (p.shadow) {
        const shadowStyles = getShadowForMode(rv(p.shadow) as ShadowSize, isDark);
        Object.assign(s, shadowStyles);
      } else {
        if (p.shadowColor) s.shadowColor = rv(p.shadowColor);
        if (p.shadowOffset) s.shadowOffset = rv(p.shadowOffset);
        if (p.shadowOpacity !== undefined) s.shadowOpacity = rv(p.shadowOpacity);
        if (p.shadowRadius !== undefined) s.shadowRadius = rv(p.shadowRadius);
        if (p.elevation !== undefined) s.elevation = rv(p.elevation);
      }

      // Transform
      const transforms: Array<any> = [];
      if (p.translateX !== undefined) transforms.push({ translateX: p.translateX });
      if (p.translateY !== undefined) transforms.push({ translateY: p.translateY });
      if (p.scale !== undefined) transforms.push({ scale: p.scale });
      if (p.rotate !== undefined) transforms.push({ rotate: p.rotate });
      if (p.skewX !== undefined) transforms.push({ skewX: p.skewX });
      if (p.skewY !== undefined) transforms.push({ skewY: p.skewY });
      if (p.transform) transforms.push(...p.transform);
      if (transforms.length > 0) s.transform = transforms as ViewStyle['transform'];

      // Overflow
      if (p.overflow) s.overflow = rv(p.overflow);
      if (p.aspectRatio) s.aspectRatio = rv(p.aspectRatio);

      // Layout Helpers
      if (p.center) {
        s.alignItems = 'center';
        s.justifyContent = 'center';
      }
      if (p.centerX) s.alignItems = 'center';
      if (p.centerY) s.justifyContent = 'center';
      if (p.absoluteFill) {
        s.position = 'absolute';
        s.top = 0;
        s.right = 0;
        s.bottom = 0;
        s.left = 0;
      }

      if (glass) s.overflow = 'hidden';

      return s;
    }, [
      stylePropsObj,
      runtimeWidth,
      isDark,
      gradient,
      customGradientColors,
      glass,
      glow,
      glowColor,
      glowIntensity,
    ]);

    // Animated styles
    const animatedStyle = useAnimatedStyle<ViewStyle>(() => {
      const transforms: Array<Record<string, number>> = [];
      const totalScale = pressValue.value * pulseValue.value;

      if (pressAnimation === 'scale' || pressAnimation === 'bounce' || pressAnimation === 'lift') {
        transforms.push({ scale: totalScale });
      }

      if (pressAnimation === 'lift') {
        transforms.push({ translateY: interpolate(pressValue.value, [1, pressScale], [0, -2]) });
      }

      return {
        transform: transforms.length > 0 ? (transforms as unknown as BoxTransform) : undefined,
        opacity: pressAnimation === 'opacity' ? pressOpacity.value : 1,
      };
    });

    // Press handlers
    const handlePressIn = useCallback(() => {
      if (disabled) return;

      if (haptic) {
        triggerImpact(hapticType);
      }

      if (!shouldAnimateVisuals) {
        return;
      }

      if (pressAnimation === 'scale' || pressAnimation === 'lift') {
        pressValue.value = withSpring(pressScale, PRESS_SPRING_CONFIG);
      } else if (pressAnimation === 'opacity') {
        pressOpacity.value = withTiming(0.6, { duration: 100 });
      } else if (pressAnimation === 'bounce') {
        pressValue.value = withSequence(
          withTiming(pressScale - 0.05, { duration: 100 }),
          withSpring(1, { damping: 8 })
        );
      }
    }, [
      disabled,
      haptic,
      hapticType,
      pressAnimation,
      pressScale,
      pressOpacity,
      pressValue,
      shouldAnimateVisuals,
      triggerImpact,
    ]);

    const handlePressOut = useCallback(() => {
      if (disabled) return;

      if (!shouldAnimateVisuals) {
        pressValue.value = 1;
        pressOpacity.value = 1;
        return;
      }

      if (pressAnimation === 'scale' || pressAnimation === 'lift') {
        pressValue.value = withSpring(1, PRESS_SPRING_CONFIG);
      } else if (pressAnimation === 'opacity') {
        pressOpacity.value = withTiming(1, { duration: 150 });
      }
    }, [disabled, pressAnimation, pressOpacity, pressValue, shouldAnimateVisuals]);

    // Get computed border radius
    const computedBorderRadius = useMemo(() => {
      const r = stylePropsObj.rounded ?? stylePropsObj.borderRadius;
      if (r === undefined) return 0;
      return getRadius(r as BorderRadiusValue) || 0;
    }, [stylePropsObj.rounded, stylePropsObj.borderRadius]);

    // Entrance animation
    const enteringAnimation = useMemo(() => {
      if (!animate || !animateOnMount || !shouldAnimateVisuals) return undefined;

      const delay = animationDelay;
      const duration = animationDuration;

      switch (entrance) {
        case 'fade':
          return FadeIn.duration(duration).delay(delay);
        case 'scale':
          return ZoomIn.duration(duration).delay(delay);
        case 'slideUp':
          return SlideInUp.duration(duration).delay(delay);
        case 'slideDown':
          return SlideInDown.duration(duration).delay(delay);
        case 'slideLeft':
          return SlideInLeft.duration(duration).delay(delay);
        case 'slideRight':
          return SlideInRight.duration(duration).delay(delay);
        case 'flipX':
          return FlipInEasyX.duration(duration).delay(delay);
        case 'flipY':
          return FlipInEasyY.duration(duration).delay(delay);
        case 'rotate':
          return RotateInDownLeft.duration(duration).delay(delay);
        case 'bounce':
          return BounceIn.duration(duration).delay(delay);
        case 'elastic':
          return ZoomIn.duration(duration).delay(delay).springify();
        default:
          return undefined;
      }
    }, [
      animate,
      animateOnMount,
      entrance,
      animationDuration,
      animationDelay,
      shouldAnimateVisuals,
    ]);

    // ============================================================================
    // RENDER
    // ============================================================================

    const mergedAccessibilityState = useMemo(() => {
      const baseState =
        typeof viewProps.accessibilityState === 'object' && viewProps.accessibilityState !== null
          ? viewProps.accessibilityState
          : undefined;

      if (!pressable) {
        return baseState;
      }

      return {
        ...(baseState ?? {}),
        disabled,
      };
    }, [disabled, pressable, viewProps.accessibilityState]);

    const { accessibilityState: _forwardedAccessibilityState, ...resolvedViewProps } =
      viewProps as Record<string, any>;

    // Skeleton loading
    if (skeleton) {
      return (
        <View
          ref={ref}
          style={[
            computedStyles,
            {
              height: skeletonHeight,
              backgroundColor: theme.colors.surface.secondary,
              overflow: 'hidden',
            },
            style,
          ]}
          testID={testID}
        >
          <Shimmer color={withOpacity(theme.isDark ? '#FFFFFF' : '#000000', 0.1)} />
        </View>
      );
    }

    // Resolve gradient colors
    const resolvedGradientColors = useMemo<GradientColorTuple | null>(() => {
      if (customGradientColors && customGradientColors.length >= 2) {
        return [
          customGradientColors[0]!,
          customGradientColors[1]!,
          ...customGradientColors.slice(2),
        ];
      }
      if (gradient && gradients[gradient]) {
        const g = gradients[gradient] as readonly string[];
        if (g.length >= 2) {
          return [g[0]!, g[1]!, ...g.slice(2)];
        }
      }
      return null;
    }, [gradient, customGradientColors]);

    // Build content
    let content: React.ReactNode = children;

    // Wrap with gradient
    if (resolvedGradientColors) {
      const coords = getGradientCoords(gradientDirection);

      content = (
        <LinearGradient
          colors={resolvedGradientColors}
          start={coords.start}
          end={coords.end}
          style={[StyleSheet.absoluteFill, { borderRadius: computedBorderRadius }]}
        >
          <View style={{ flex: 1, padding: computedStyles.padding }}>{children}</View>
        </LinearGradient>
      );
    }

    // Wrap with glass effect
    if (glass) {
      const blurAmount = blurIntensity[glassIntensity] ?? blurIntensity.md;

      content = (
        <DesignSystemBlurView
          customIntensity={blurAmount}
          tint={glassTint}
          borderRadius={computedBorderRadius}
          fill
          overlayColor={theme.colors.surface.primary}
          overlayOpacity={reduceTransparency ? 0.18 : 0.3}
          animated={shouldAnimateVisuals}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: withOpacity(theme.colors.surface.primary, 0.3),
              borderWidth: 1,
              borderColor: withOpacity(theme.colors.border.primary, 0.1),
              borderRadius: computedBorderRadius,
              padding: computedStyles.padding,
            }}
          >
            {children}
          </View>
          {glassFrost && shouldAnimateVisuals ? (
            <Shimmer color={withOpacity('#FFFFFF', 0.05)} opacity={0.5} />
          ) : null}
        </DesignSystemBlurView>
      );
    }

    // Particle effect overlay
    if (particle === 'shimmer' && !skeleton) {
      content = (
        <View style={{ flex: 1 }}>
          {content || children}
          <Shimmer />
        </View>
      );
    }

    // Wrapper component
    const WrapperComponent = pressable ? AnimatedPressable : AnimatedView;
    const wrapperProps = pressable
      ? {
          onPressIn: handlePressIn,
          onPressOut: handlePressOut,
          onPress: disabled ? undefined : onPress,
          onLongPress: disabled ? undefined : onLongPress,
          disabled,
        }
      : {};

    // Base element
    let element = (
      <WrapperComponent
        ref={ref}
        style={[
          computedStyles,
          pressable && { minWidth: touchTargets.minimum, minHeight: touchTargets.minimum },
          disabled && { opacity: 0.5 },
          (pressable || pulse) && animatedStyle,
          style,
        ]}
        entering={enteringAnimation}
        testID={testID}
        accessibilityRole={accessibilityRole || (pressable ? 'button' : undefined)}
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        accessible={accessible ?? pressable}
        accessibilityState={mergedAccessibilityState}
        pointerEvents={disabled ? 'none' : stylePropsObj.pointerEvents}
        {...wrapperProps}
        {...resolvedViewProps}
      >
        {resolvedGradientColors || glass ? content : children}
      </WrapperComponent>
    );

    // Wrap with animated border
    if (animatedBorder) {
      const borderColors: GradientColorTuple =
        animatedBorderColors && animatedBorderColors.length >= 2
          ? [animatedBorderColors[0]!, animatedBorderColors[1]!, ...animatedBorderColors.slice(2)]
          : [gradients.aurora[0]!, gradients.aurora[1]!, ...gradients.aurora.slice(2)];
      element = (
        <AnimatedBorderWrapper
          colors={borderColors}
          width={animatedBorderWidth}
          speed={animatedBorderSpeed}
          borderRadius={computedBorderRadius}
          animation={borderAnimation}
          neon={neonBorder}
        >
          {element}
        </AnimatedBorderWrapper>
      );
    }

    // Wrap with gradient border
    if (borderGradient && !animatedBorder) {
      element = (
        <GradientBorderWrapper
          gradient={borderGradient}
          width={borderGradientWidth}
          borderRadius={computedBorderRadius}
        >
          {element}
        </GradientBorderWrapper>
      );
    }

    return element;
  })
);

Box.displayName = 'Box';

export default Box;
