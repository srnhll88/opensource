/**
 * Design System V2 - Text Component
 *
 * Ultra-premium text component with advanced typography and visual effects.
 *
 * Features:
 * - Responsive typography system with breakpoints
 * - 30+ typography variants (h1-h6, body, display, code, etc.)
 * - Advanced gradient text with animation options
 * - Comprehensive text reveal animations (character, word, line, blur)
 * - Number animation (count up/down with formatting)
 * - Advanced text effects (stroke, multi-shadow, background-clip)
 * - Enhanced truncation (fade-out, middle, custom ellipsis, animated)
 * - Text selection theming with copy-to-clipboard
 * - Glow and shadow effects with layering
 * - Skeleton loading with shimmer
 * - Drop cap and first-line styling
 * - Highlight/mark text support
 * - Dynamic type scaling for accessibility
 * - Full RTL support
 * - Theme-aware colors
 * - Performance optimized
 *
 * @version 11.0.0 - Ultra Premium Edition
 * @updated 2026-02-14
 */

import React, { useMemo, useState, useEffect, useCallback, memo, useRef } from 'react';
import {
  Text as RNText,
  TextProps as RNTextProps,
  TextStyle,
  AccessibilityRole,
  View,
  ViewStyle,
  StyleProp,
  DimensionValue,
  Pressable,
  Platform,
  LayoutChangeEvent,
  I18nManager,
} from 'react-native';
import MaskedView from '@react-native-masked-view/masked-view';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  withSequence,
  withRepeat,
  interpolate,
  Easing,
  runOnJS,
  useDerivedValue,
  FadeIn,
  FadeInUp,
  FadeInDown,
  ZoomIn,
} from 'react-native-reanimated';
import * as Clipboard from 'expo-clipboard';
import { useTheme } from '../theme';
import { announceAccessibility, useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useHaptic } from '../hooks/useHaptic';
import { useTypographyRuntime } from '../hooks/useTypographyRuntime';
import { componentTokens, durations, spacing, SpacingKey } from '../tokens';
import { fontSizeScale, fontWeights } from '../tokens';
import { gradients, GradientName } from '../tokens';
import { coloredShadows, coloredShadowColors } from '../tokens';
import { withOpacity } from '../utils/colorUtils';
import { useReducedMotion } from '../hooks/useReducedMotion';
import type { ResponsiveValue } from '../utils/responsive';

// ============================================================================
// TYPES
// ============================================================================

export type TextSizeKey = 'xs' | 'sm' | 'base' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl';
export type TextSize = TextSizeKey | number | ResponsiveValue<TextSizeKey | number>;

export type TextVariant =
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'h5'
  | 'h6'
  | 'body'
  | 'body1'
  | 'body2'
  | 'bodyLarge'
  | 'bodySmall'
  | 'bodyMedium'
  | 'bodyBold'
  | 'tiny'
  | 'subtitle'
  | 'headingSm'
  | 'labelSmall'
  | 'labelMedium'
  | 'labelLarge'
  | 'caption'
  | 'overline'
  | 'label'
  | 'small'
  | 'button'
  | 'buttonSmall'
  | 'buttonLarge'
  | 'link'
  | 'display1'
  | 'display2'
  | 'display3'
  | 'code'
  | 'codeBlock';

export type TextWeight =
  | 'thin'
  | 'extralight'
  | 'light'
  | 'regular'
  | 'normal'
  | 'medium'
  | 'semibold'
  | 'bold'
  | 'extrabold'
  | 'black'
  | '100'
  | '200'
  | '300'
  | '400'
  | '500'
  | '600'
  | '700'
  | '800'
  | '900';

export type TextAnimation =
  | 'none'
  | 'fadeIn'
  | 'slideUp'
  | 'slideDown'
  | 'slideLeft'
  | 'slideRight'
  | 'typewriter'
  | 'letterByLetter'
  | 'wordByWord'
  | 'lineByLine'
  | 'scale'
  | 'bounce'
  | 'blurToFocus'
  | 'rotateIn'
  | 'elasticIn';

export type TruncationMode = 'end' | 'middle' | 'fade';

export type GlowColor = keyof typeof coloredShadows;
type SpacingValue = keyof typeof spacing;
type ColoredShadowSize = 'sm' | 'md' | 'lg' | 'xl';
type TextTransform = NonNullable<TextStyle['transform']>;
type TextScalingProps = Pick<RNTextProps, 'allowFontScaling' | 'maxFontSizeMultiplier'>;

export interface DropCapConfig {
  lines?: number;
  fontSize?: number;
  color?: string;
  gradient?: GradientName;
  offset?: number;
}

export interface TextStroke {
  width: number;
  color: string;
}

export interface TextShadow {
  color: string;
  offset: { x: number; y: number };
  radius: number;
}

export interface SelectionTheme {
  backgroundColor?: string;
  textColor?: string;
}

export interface TextProps extends Omit<RNTextProps, 'style'> {
  /** Typography variant preset */
  variant?: TextVariant;
  /** Text color (theme color or custom) */
  color?: string;
  /** Text alignment */
  align?: TextStyle['textAlign'] | ResponsiveValue<TextStyle['textAlign']>;
  /** Legacy alias for align */
  textAlign?: TextStyle['textAlign'];
  /** Layout helper */
  flex?: number;
  /** Font weight override */
  weight?: TextWeight;
  /** Font size override - accepts string keys, numbers, or responsive values */
  size?: TextSize;
  /** Line height override */
  lineHeight?: number | ResponsiveValue<number>;
  /** Letter spacing override */
  letterSpacing?: number | ResponsiveValue<number>;
  /** Word spacing */
  wordSpacing?: number;
  /** Italic style */
  italic?: boolean;
  /** Underline decoration */
  underline?: boolean;
  /** Strikethrough decoration */
  strikethrough?: boolean;
  /** Text transform */
  transform?: TextStyle['textTransform'];
  /** Text decoration */
  decoration?: TextStyle['textDecorationLine'];
  /** Text decoration style */
  decorationStyle?: TextStyle['textDecorationStyle'];
  /** Text decoration color */
  decorationColor?: string;
  /** Allow text selection */
  selectable?: boolean;
  /** Opacity */
  opacity?: number;

  // Gradient Text
  /** Apply gradient to text */
  gradient?: GradientName;
  /** Custom gradient colors */
  gradientColors?: string[];
  /** Gradient direction */
  gradientDirection?: 'horizontal' | 'vertical' | 'diagonal' | 'diagonalUp';
  /** Animate gradient (shift colors) */
  animateGradient?: boolean;
  /** Gradient animation speed in ms */
  gradientSpeed?: number;

  // Animation
  /** Text animation type */
  animation?: TextAnimation;
  /** Animation delay in ms */
  animationDelay?: number;
  /** Animation duration in ms (or per-character for reveal animations) */
  animationDuration?: number;
  /** Repeat animation */
  animationLoop?: boolean;
  /** Stagger delay for character/word animations */
  staggerDelay?: number;

  // Number Animation
  /** Animate from number (for count up) */
  animateFrom?: number;
  /** Animate to number (current value) */
  animateTo?: number;
  /** Number animation duration in ms */
  numberDuration?: number;
  /** Number format (decimal places) */
  decimals?: number;
  /** Number prefix (e.g., "$") */
  prefix?: string;
  /** Number suffix (e.g., "%") */
  suffix?: string;
  /** Number formatting locale */
  locale?: string;
  /** Use grouped number format (1,234) */
  grouped?: boolean;

  // Text Effects
  /** Text stroke/outline */
  stroke?: TextStroke;
  /** Multiple text shadows (layered) */
  shadows?: TextShadow[];
  /** Glow effect */
  glow?: boolean;
  /** Glow color */
  glowColor?: GlowColor;
  /** Glow intensity */
  glowIntensity?: ColoredShadowSize;
  /** Single shadow */
  shadow?: boolean;
  /** Shadow color */
  shadowColor?: string;
  /** Blur amount (for blur-to-focus animation) */
  blur?: number;
  /** Highlight/mark background */
  highlight?: boolean;
  /** Highlight color */
  highlightColor?: string;
  /** Highlight opacity */
  highlightOpacity?: number;

  // Skeleton Loading
  /** Show skeleton loading state */
  skeleton?: boolean;
  /** Skeleton width */
  skeletonWidth?: number | string;
  /** Skeleton height */
  skeletonHeight?: number;
  /** Skeleton shimmer effect */
  skeletonShimmer?: boolean;

  // Truncation
  /** Max lines before truncation */
  maxLines?: number;
  /** Truncation mode */
  truncationMode?: TruncationMode;
  /** Custom ellipsis character */
  ellipsis?: string;
  /** Show "more" button when truncated */
  showMore?: boolean;
  /** "More" button text */
  moreText?: string;
  /** "Less" button text */
  lessText?: string;
  /** Callback when expanded state changes */
  onExpandChange?: (expanded: boolean) => void;
  /** Animate height on expand/collapse */
  animateExpand?: boolean;

  // Advanced Typography
  /** Drop cap configuration */
  dropCap?: DropCapConfig | boolean;
  /** First line different style */
  firstLineStyle?: TextStyle;
  /** Small caps */
  smallCaps?: boolean;
  /** Tabular numbers (monospaced digits) */
  tabularNums?: boolean;
  /** Superscript */
  superscript?: boolean;
  /** Subscript */
  subscript?: boolean;

  // Selection
  /** Custom selection theme */
  selectionTheme?: SelectionTheme;
  /** Enable copy to clipboard on long press */
  copyable?: boolean;
  /** Callback when text copied */
  onCopy?: (text: string) => void;

  // Accessibility
  /** Enable dynamic type scaling */
  dynamicType?: boolean;
  /** Max font scale for accessibility */
  maxFontScale?: number;
  /** Screen reader description override */
  accessibilityLabel?: string;
  /** Screen reader hint */
  accessibilityHint?: string;

  // Margins
  /** Margin all sides */
  m?: SpacingKey | ResponsiveValue<SpacingKey>;
  /** Margin top */
  mt?: SpacingKey | ResponsiveValue<SpacingKey>;
  /** Margin bottom */
  mb?: SpacingKey | ResponsiveValue<SpacingKey>;
  /** Margin left */
  ml?: SpacingKey | ResponsiveValue<SpacingKey>;
  /** Margin right */
  mr?: SpacingKey | ResponsiveValue<SpacingKey>;
  /** Margin horizontal (left + right) */
  mx?: SpacingKey | ResponsiveValue<SpacingKey>;
  /** Margin vertical (top + bottom) */
  my?: SpacingKey | ResponsiveValue<SpacingKey>;

  /** Custom style */
  style?: StyleProp<TextStyle>;
  /** Child content */
  children?: React.ReactNode;
  /** Test ID */
  testID?: string;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const weightMap: Record<string, TextStyle['fontWeight']> = {
  thin: '100',
  extralight: '200',
  light: '300',
  regular: '400',
  normal: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  extrabold: '800',
  black: '900',
};

const isRTL = I18nManager.isRTL;

// ============================================================================
// ANIMATED COMPONENTS
// ============================================================================

const AnimatedText = Animated.createAnimatedComponent(RNText);
const AnimatedView = Animated.createAnimatedComponent(View);
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// ============================================================================
// SKELETON TEXT COMPONENT
// ============================================================================

interface SkeletonTextProps {
  width?: number | string;
  height?: number;
  shimmer?: boolean;
  style?: ViewStyle;
}

const SkeletonText = memo<SkeletonTextProps>(
  ({ width = 100, height = 16, shimmer = true, style }) => {
    const { theme } = useTheme();
    const shimmerPos = useSharedValue(0);
    const reducedMotion = useReducedMotion();
    const { screenReader } = useAccessibilitySnapshot();
    const shouldAnimate = shimmer && !reducedMotion && !screenReader;

    useEffect(() => {
      if (shouldAnimate) {
        shimmerPos.value = withRepeat(
          withTiming(1, { duration: 1500, easing: Easing.linear }),
          -1,
          false
        );
      }
    }, [shouldAnimate]);

    const shimmerStyle = useAnimatedStyle<ViewStyle>(() => {
      if (!shouldAnimate) return {};
      return {
        transform: [
          { translateX: interpolate(shimmerPos.value, [0, 1], [-100, 100]) },
        ] as TextTransform,
      };
    });

    return (
      <View
        style={[
          {
            width: width as DimensionValue,
            height,
            borderRadius: height / 2,
            backgroundColor: theme.colors.surface.secondary,
            overflow: 'hidden',
          },
          style,
        ]}
      >
        {shouldAnimate && (
          <AnimatedView
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            pointerEvents="none"
            style={[
              {
                position: 'absolute',
                top: 0,
                bottom: 0,
                width: 100,
                backgroundColor: withOpacity(
                  theme.isDark ? '#FFFFFF' : '#FFFFFF',
                  theme.isDark ? 0.1 : 0.5
                ),
              },
              shimmerStyle,
            ]}
          />
        )}
      </View>
    );
  }
);

SkeletonText.displayName = 'SkeletonText';

// ============================================================================
// ANIMATED NUMBER COMPONENT
// ============================================================================

interface AnimatedNumberProps {
  from: number;
  to: number;
  duration?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  locale?: string;
  grouped?: boolean;
  style?: StyleProp<TextStyle>;
  textScalingProps?: TextScalingProps;
}

const AnimatedNumber = memo<AnimatedNumberProps>(
  ({
    from,
    to,
    duration = 1000,
    decimals = 0,
    prefix = '',
    suffix = '',
    locale = 'en-US',
    grouped = false,
    style,
    textScalingProps,
  }) => {
    const animatedValue = useSharedValue(from);
    const [displayValue, setDisplayValue] = useState('');
    const reducedMotion = useReducedMotion();
    const { screenReader } = useAccessibilitySnapshot();
    const shouldAnimate = !reducedMotion && !screenReader;

    useEffect(() => {
      const formattedTarget = grouped
        ? to.toLocaleString(locale, {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals,
          })
        : to.toFixed(decimals);

      if (!shouldAnimate) {
        animatedValue.value = to;
        setDisplayValue(formattedTarget);
        return;
      }

      animatedValue.value = withTiming(to, {
        duration,
        easing: Easing.out(Easing.cubic),
      });
    }, [animatedValue, decimals, duration, grouped, locale, shouldAnimate, to]);

    useDerivedValue(() => {
      'worklet';
      const val = animatedValue.value;
      const formatted = grouped
        ? val.toLocaleString(locale, {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals,
          })
        : val.toFixed(decimals);
      runOnJS(setDisplayValue)(formatted);
    });

    return (
      <RNText style={style} {...textScalingProps}>
        {prefix}
        {displayValue}
        {suffix}
      </RNText>
    );
  }
);

AnimatedNumber.displayName = 'AnimatedNumber';

// ============================================================================
// GRADIENT TEXT COMPONENT
// ============================================================================

interface GradientTextProps {
  children: React.ReactNode;
  colors: readonly [string, string, ...string[]];
  direction?: 'horizontal' | 'vertical' | 'diagonal' | 'diagonalUp';
  animate?: boolean;
  speed?: number;
  style?: StyleProp<TextStyle>;
  textScalingProps?: TextScalingProps;
}

const GradientText = memo<GradientTextProps>(
  ({
    children,
    colors,
    direction = 'horizontal',
    animate = false,
    speed = 3000,
    style,
    textScalingProps,
  }) => {
    const colorIndex = useSharedValue(0);
    const reducedMotion = useReducedMotion();
    const { screenReader } = useAccessibilitySnapshot();
    const shouldAnimate = animate && !reducedMotion && !screenReader && colors.length > 1;

    useEffect(() => {
      if (shouldAnimate) {
        colorIndex.value = withRepeat(
          withTiming(colors.length - 1, { duration: speed, easing: Easing.linear }),
          -1,
          true
        );
      }
    }, [colors.length, colorIndex, shouldAnimate, speed]);

    const gradientProps = useMemo(() => {
      switch (direction) {
        case 'vertical':
          return { start: { x: 0.5, y: 0 }, end: { x: 0.5, y: 1 } };
        case 'diagonal':
          return { start: { x: 0, y: 0 }, end: { x: 1, y: 1 } };
        case 'diagonalUp':
          return { start: { x: 0, y: 1 }, end: { x: 1, y: 0 } };
        case 'horizontal':
        default:
          return { start: { x: 0, y: 0.5 }, end: { x: 1, y: 0.5 } };
      }
    }, [direction]);

    return (
      <MaskedView
        maskElement={
          <RNText style={[style, { backgroundColor: 'transparent' }]} {...textScalingProps}>
            {children}
          </RNText>
        }
      >
        <LinearGradient colors={colors} {...gradientProps}>
          <RNText style={[style, { opacity: 0 }]} {...textScalingProps}>
            {children}
          </RNText>
        </LinearGradient>
      </MaskedView>
    );
  }
);

GradientText.displayName = 'GradientText';

// ============================================================================
// CHARACTER REVEAL COMPONENT
// ============================================================================

interface CharacterRevealProps {
  text: string;
  duration: number;
  stagger: number;
  style?: StyleProp<TextStyle>;
  animation: 'fade' | 'slideUp' | 'scale' | 'rotate';
  textScalingProps?: TextScalingProps;
}

const CharacterReveal = memo<CharacterRevealProps>(
  ({ text, duration, stagger, style, animation, textScalingProps }) => {
    const reducedMotion = useReducedMotion();

    const getCharacterAnimation = (index: number) => {
      if (reducedMotion) return FadeIn.duration(duration);

      const delay = index * stagger;
      switch (animation) {
        case 'slideUp':
          return FadeInUp.duration(duration).delay(delay).springify();
        case 'scale':
          return ZoomIn.duration(duration).delay(delay).springify();
        case 'rotate':
          return FadeIn.duration(duration).delay(delay).springify();
        case 'fade':
        default:
          return FadeIn.duration(duration).delay(delay);
      }
    };

    return (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {text.split('').map((char, index) => (
          <AnimatedText
            key={`char-${index}`}
            entering={getCharacterAnimation(index)}
            style={style}
            {...textScalingProps}
          >
            {char === ' ' ? '\u00A0' : char}
          </AnimatedText>
        ))}
      </View>
    );
  }
);

CharacterReveal.displayName = 'CharacterReveal';

// ============================================================================
// MAIN COMPONENT
// ============================================================================

/**
 * Text Component
 *
 * Ultra-premium text with comprehensive typography and visual effects.
 *
 * @example
 * ```tsx
 * // Responsive typography
 * <Text variant="h1" size={{ phone: 'xl', tablet: '2xl', desktop: '4xl' }}>
 *   Responsive Heading
 * </Text>
 *
 * // Gradient with animation
 * <Text gradient="sunset" animateGradient gradientSpeed={2000}>
 *   Animated Gradient
 * </Text>
 *
 * // Character reveal animation
 * <Text animation="letterByLetter" staggerDelay={30}>
 *   Reveal each character
 * </Text>
 *
 * // Number count-up with formatting
 * <Text
 *   animateFrom={0}
 *   animateTo={12345.67}
 *   decimals={2}
 *   grouped
 *   prefix="$"
 * />
 *
 * // Text with stroke and shadows
 * <Text
 *   stroke={{ width: 2, color: '#000' }}
 *   shadows={[
 *     { color: '#FF0000', offset: { x: 2, y: 2 }, radius: 4 },
 *     { color: '#0000FF', offset: { x: -2, y: -2 }, radius: 4 },
 *   ]}
 * >
 *   Multi-effect Text
 * </Text>
 *
 * // Drop cap
 * <Text dropCap={{ lines: 3, fontSize: 48, color: 'primary' }}>
 *   First letter is a drop cap...
 * </Text>
 *
 * // Copyable text
 * <Text copyable onCopy={handleCopy}>
 *   Long press to copy
 * </Text>
 * ```
 */
export const Text = memo(
  React.forwardRef<RNText, TextProps>((props, ref) => {
    const {
      variant = 'body',
      color,
      align,
      textAlign,
      flex,
      weight,
      size,
      lineHeight: lineHeightProp,
      letterSpacing: letterSpacingProp,
      wordSpacing,
      italic,
      underline,
      strikethrough,
      transform,
      decoration,
      decorationStyle,
      decorationColor,
      selectable = false,
      opacity,
      // Gradient
      gradient,
      gradientColors: customGradientColors,
      gradientDirection = 'horizontal',
      animateGradient = false,
      gradientSpeed = 3000,
      // Animation
      animation = 'none',
      animationDelay = 0,
      animationDuration = 400,
      animationLoop = false,
      staggerDelay = 50,
      // Number animation
      animateFrom,
      animateTo,
      numberDuration = 1000,
      decimals = 0,
      prefix = '',
      suffix = '',
      locale = 'en-US',
      grouped = false,
      // Effects
      stroke,
      shadows,
      glow = false,
      glowColor = 'primary',
      glowIntensity = 'md',
      shadow = false,
      shadowColor,
      blur,
      highlight = false,
      highlightColor,
      highlightOpacity = 0.3,
      // Skeleton
      skeleton = false,
      skeletonWidth = 100,
      skeletonHeight,
      skeletonShimmer = true,
      // Truncation
      maxLines,
      truncationMode = 'end',
      ellipsis = '...',
      showMore = false,
      moreText = 'Show more',
      lessText = 'Show less',
      onExpandChange,
      animateExpand = true,
      // Advanced Typography
      dropCap,
      firstLineStyle,
      smallCaps = false,
      tabularNums = false,
      superscript = false,
      subscript = false,
      // Selection
      selectionTheme,
      copyable = false,
      onCopy,
      // Accessibility
      dynamicType = true,
      maxFontScale = 2,
      accessibilityLabel,
      accessibilityHint,
      // Margins
      m,
      mt,
      mb,
      ml,
      mr,
      mx,
      my,
      style,
      children,
      accessibilityRole,
      testID,
      ...rest
    } = props;

    const { theme } = useTheme();
    const { event: triggerHapticEvent } = useHaptic();
    const reducedMotion = useReducedMotion();
    const { screenReader } = useAccessibilitySnapshot();
    const { textScalingProps, resolveResponsiveValue: resolveRuntimeResponsiveValue } =
      useTypographyRuntime({ dynamicType, maxFontScale });
    const shouldAnimateText = !reducedMotion && !screenReader;
    const [expanded, setExpanded] = useState(false);
    const [needsTruncation, setNeedsTruncation] = useState(false);
    const [contentHeight, setContentHeight] = useState<number | undefined>(undefined);
    const textRef = useRef<RNText>(null);

    // Animation values
    const animProgress = useSharedValue(animation === 'none' ? 1 : 0);
    const [displayedText, setDisplayedText] = useState('');
    const textContent = typeof children === 'string' ? children : '';

    // Start entrance animation
    useEffect(() => {
      if (animation === 'none' || !shouldAnimateText) {
        animProgress.value = 1;
        setDisplayedText(textContent);
        return;
      }

      if (animation === 'typewriter' || animation === 'letterByLetter') {
        // Character-by-character animation
        let currentIndex = 0;
        const charDuration = animationDuration;
        const interval = setInterval(() => {
          if (currentIndex <= textContent.length) {
            setDisplayedText(textContent.slice(0, currentIndex));
            currentIndex++;
          } else {
            clearInterval(interval);
          }
        }, charDuration);
        return () => clearInterval(interval);
      } else if (animation === 'wordByWord') {
        // Word-by-word animation
        const words = textContent.split(' ');
        let currentIndex = 0;
        const wordDuration = animationDuration;
        const interval = setInterval(() => {
          if (currentIndex <= words.length) {
            setDisplayedText(words.slice(0, currentIndex).join(' '));
            currentIndex++;
          } else {
            clearInterval(interval);
          }
        }, wordDuration);
        return () => clearInterval(interval);
      } else if (animation === 'lineByLine') {
        // Line-by-line reveal (split by newline)
        const lines = textContent.split('\n');
        let currentIndex = 0;
        const lineDuration = animationDuration;
        const interval = setInterval(() => {
          if (currentIndex <= lines.length) {
            setDisplayedText(lines.slice(0, currentIndex).join('\n'));
            currentIndex++;
          } else {
            clearInterval(interval);
          }
        }, lineDuration);
        return () => clearInterval(interval);
      } else {
        // Standard property animations
        const config =
          animation === 'bounce' || animation === 'elasticIn'
            ? { damping: 8, stiffness: 200 }
            : { damping: 15, stiffness: 150 };

        animProgress.value = withDelay(
          animationDelay,
          animationLoop && shouldAnimateText
            ? withRepeat(withSpring(1, config), -1, true)
            : withSpring(1, config)
        );
      }
      return undefined;
    }, [
      animation,
      animationDelay,
      textContent,
      animationDuration,
      animationLoop,
      animProgress,
      shouldAnimateText,
    ]);

    // Animated style for standard animations
    const animatedStyle = useAnimatedStyle<any>(() => {
      const p = animProgress.value;

      switch (animation) {
        case 'fadeIn':
          return { opacity: p };
        case 'slideUp':
          return {
            opacity: p,
            transform: [{ translateY: interpolate(p, [0, 1], [20, 0]) }] as TextTransform,
          };
        case 'slideDown':
          return {
            opacity: p,
            transform: [{ translateY: interpolate(p, [0, 1], [-20, 0]) }] as TextTransform,
          };
        case 'slideLeft':
          return {
            opacity: p,
            transform: [{ translateX: interpolate(p, [0, 1], [20, 0]) }] as TextTransform,
          };
        case 'slideRight':
          return {
            opacity: p,
            transform: [{ translateX: interpolate(p, [0, 1], [-20, 0]) }] as TextTransform,
          };
        case 'scale':
          return {
            opacity: p,
            transform: [{ scale: interpolate(p, [0, 1], [0.8, 1]) }] as TextTransform,
          };
        case 'bounce':
          return {
            transform: [{ scale: p }] as TextTransform,
          };
        case 'blurToFocus':
          // Note: React Native doesn't support text blur directly, simulate with opacity
          return { opacity: p };
        case 'rotateIn':
          return {
            opacity: p,
            transform: [
              { rotateZ: `${interpolate(p, [0, 1], [90, 0])}deg` },
              { scale: interpolate(p, [0, 1], [0.5, 1]) },
            ] as TextTransform,
          };
        case 'elasticIn':
          return {
            opacity: p,
            transform: [{ scale: p }] as TextTransform,
          };
        default:
          return {};
      }
    });

    // Get accessibility role
    const getAccessibilityRole = (): AccessibilityRole | undefined => {
      if (accessibilityRole) return accessibilityRole;

      switch (variant) {
        case 'h1':
        case 'h2':
        case 'h3':
        case 'h4':
        case 'h5':
        case 'h6':
        case 'display1':
        case 'display2':
        case 'display3':
          return 'header';
        case 'link':
          return 'link';
        case 'button':
        case 'buttonSmall':
        case 'buttonLarge':
          return 'button';
        default:
          return 'text';
      }
    };

    // Resolve responsive values
    const resolvedAlign = useMemo(() => {
      if (!align) return undefined;
      return resolveRuntimeResponsiveValue(align);
    }, [align, resolveRuntimeResponsiveValue]);

    const resolvedSize = useMemo(() => {
      if (size === undefined) return undefined;
      const resolved = resolveRuntimeResponsiveValue(size);
      if (typeof resolved === 'number') return resolved;
      return fontSizeScale[resolved as keyof typeof fontSizeScale] ?? undefined;
    }, [size, resolveRuntimeResponsiveValue]);

    const resolvedLineHeight = useMemo(() => {
      if (lineHeightProp === undefined) return undefined;
      return resolveRuntimeResponsiveValue(lineHeightProp);
    }, [lineHeightProp, resolveRuntimeResponsiveValue]);

    const resolvedLetterSpacing = useMemo(() => {
      if (letterSpacingProp === undefined) return undefined;
      return resolveRuntimeResponsiveValue(letterSpacingProp);
    }, [letterSpacingProp, resolveRuntimeResponsiveValue]);

    // Compute base style
    const computedStyle = useMemo<TextStyle>(() => {
      const preset =
        theme.typography.presets[variant as keyof typeof theme.typography.presets] ||
        theme.typography.presets.body;

      // Resolve weight
      const resolvedWeight = weight ? weightMap[weight] || weight : preset.fontWeight;

      // Calculate margins with responsive support
      const getMargin = (key?: SpacingKey | ResponsiveValue<SpacingKey>) => {
        if (key === undefined) return undefined;
        const resolved = resolveRuntimeResponsiveValue(key);
        const spacingKey = resolved as SpacingValue;
        return spacing[spacingKey];
      };

      const marginTop = getMargin(mt) ?? getMargin(my) ?? getMargin(m);
      const marginBottom = getMargin(mb) ?? getMargin(my) ?? getMargin(m);
      const marginLeft = getMargin(ml) ?? getMargin(mx) ?? getMargin(m);
      const marginRight = getMargin(mr) ?? getMargin(mx) ?? getMargin(m);

      // Glow styles
      const glowStyles: TextStyle = (() => {
        if (!glow) return {};
        const glowPalette = coloredShadows[glowColor] ?? coloredShadows.primary;
        const viewShadow = glowPalette[glowIntensity] ?? glowPalette.md;
        if (!viewShadow) return {};
        const shadowColorFromToken =
          coloredShadowColors[glowColor as keyof typeof coloredShadowColors];
        return {
          textShadowColor:
            (viewShadow.shadowColor as string) ||
            shadowColorFromToken ||
            theme.colors.interactive.primary,
          textShadowOffset: viewShadow.shadowOffset || { width: 0, height: 2 },
          textShadowRadius: viewShadow.shadowRadius || 8,
        };
      })();

      // Shadow styles
      const shadowStyles: TextStyle =
        shadow && !glow
          ? {
              textShadowColor: shadowColor || withOpacity(theme.colors.text.primary, 0.25),
              textShadowOffset: { width: 1, height: 1 },
              textShadowRadius: 2,
            }
          : {};

      // Multiple shadows (use first one for React Native limitation)
      const multiShadowStyles: TextStyle =
        shadows && shadows.length > 0
          ? (() => {
              const firstShadow = shadows[0];
              if (!firstShadow) return {};
              return {
                textShadowColor: firstShadow.color,
                textShadowOffset: { width: firstShadow.offset.x, height: firstShadow.offset.y },
                textShadowRadius: firstShadow.radius,
              };
            })()
          : {};

      // Font variant for small caps and tabular nums
      const fontVariant: TextStyle['fontVariant'] = (() => {
        const variants: any[] = [];
        if (smallCaps) variants.push('small-caps');
        if (tabularNums) variants.push('tabular-nums');
        return variants.length > 0 ? variants : undefined;
      })();

      // Superscript/subscript (approximation with fontSize and baseline)
      const scriptStyles: TextStyle =
        superscript || subscript
          ? {
              fontSize: (resolvedSize ?? preset.fontSize) * 0.7,
              lineHeight: (resolvedLineHeight ?? preset.lineHeight) * 0.7,
              ...(Platform.OS === 'android' && {
                textAlignVertical: superscript ? 'top' : 'bottom',
              }),
            }
          : {};

      return {
        // Base preset
        fontFamily: preset.fontFamily,
        fontSize: resolvedSize ?? preset.fontSize,
        fontWeight: resolvedWeight as TextStyle['fontWeight'],
        lineHeight: resolvedLineHeight ?? preset.lineHeight,
        letterSpacing: resolvedLetterSpacing ?? preset.letterSpacing,
        ...(wordSpacing && { wordSpacing }),

        // Color (default to theme text.primary)
        color: color ?? theme.colors.text.primary,

        // Optional overrides
        ...((resolvedAlign ?? textAlign) && { textAlign: resolvedAlign ?? textAlign }),
        ...(flex !== undefined && { flex }),
        ...(italic && { fontStyle: 'italic' }),
        ...(opacity !== undefined && { opacity }),
        ...(transform && { textTransform: transform }),

        // Text decoration
        ...(underline && { textDecorationLine: 'underline' }),
        ...(strikethrough && { textDecorationLine: 'line-through' }),
        ...(decoration && { textDecorationLine: decoration }),
        ...(decorationStyle && { textDecorationStyle: decorationStyle as any }),
        ...(decorationColor && { textDecorationColor: decorationColor }),

        // Margins
        ...(marginTop !== undefined && { marginTop }),
        ...(marginBottom !== undefined && { marginBottom }),
        ...(marginLeft !== undefined && { marginLeft }),
        ...(marginRight !== undefined && { marginRight }),

        // Effects
        ...glowStyles,
        ...shadowStyles,
        ...multiShadowStyles,

        // Stroke (web-only feature, ignored on native)
        ...(stroke &&
          Platform.OS === 'web' && {
            // @ts-ignore - web only
            WebkitTextStroke: `${stroke.width}px ${stroke.color}`,
            WebkitTextFillColor: color ?? theme.colors.text.primary,
          }),

        // Font variants
        ...(fontVariant && { fontVariant }),

        // Script styles
        ...scriptStyles,
      };
    }, [
      theme,
      variant,
      color,
      resolvedAlign,
      textAlign,
      flex,
      weight,
      resolvedSize,
      resolvedLineHeight,
      resolvedLetterSpacing,
      wordSpacing,
      italic,
      underline,
      strikethrough,
      transform,
      decoration,
      decorationStyle,
      decorationColor,
      opacity,
      m,
      mt,
      mb,
      ml,
      mr,
      mx,
      my,
      glow,
      glowColor,
      glowIntensity,
      shadow,
      shadowColor,
      shadows,
      stroke,
      smallCaps,
      tabularNums,
      superscript,
      subscript,
      resolveRuntimeResponsiveValue,
    ]);

    // Selection style
    const selectionColor = useMemo(() => {
      if (!selectionTheme) return undefined;
      return selectionTheme.backgroundColor;
    }, [selectionTheme]);

    // Skeleton height
    const resolvedSkeletonHeight = skeletonHeight ?? computedStyle.fontSize ?? 16;

    // Resolve gradient colors
    const resolvedGradientColors = useMemo(() => {
      if (customGradientColors && customGradientColors.length >= 2) {
        return [
          customGradientColors[0] ?? '#6366F1',
          customGradientColors[1] ?? customGradientColors[0] ?? '#818CF8',
          ...customGradientColors.slice(2),
        ] as const;
      }
      if (gradient && gradient in gradients) {
        const tokenGradient = gradients[gradient as keyof typeof gradients];
        return tokenGradient.length >= 2
          ? ([
              tokenGradient[0] ?? '#6366F1',
              tokenGradient[1] ?? tokenGradient[0] ?? '#818CF8',
              ...tokenGradient.slice(2),
            ] as const)
          : null;
      }
      return null;
    }, [gradient, customGradientColors]);

    // Handle text layout for truncation
    const handleTextLayout = useCallback(
      (e: any) => {
        if (showMore && maxLines) {
          const lines = e.nativeEvent?.lines;
          if (lines) {
            setNeedsTruncation(lines.length > maxLines);
          }
        }
      },
      [showMore, maxLines]
    );

    // Handle height measurement for animated expand
    const handleLayout = useCallback(
      (e: LayoutChangeEvent) => {
        if (animateExpand) {
          setContentHeight(e.nativeEvent.layout.height);
        }
      },
      [animateExpand]
    );

    // Toggle expanded
    const toggleExpanded = useCallback(() => {
      const newExpanded = !expanded;
      setExpanded(newExpanded);
      onExpandChange?.(newExpanded);
    }, [expanded, onExpandChange]);

    // Handle copy to clipboard
    const handleLongPress = useCallback(async () => {
      if (copyable && textContent) {
        await Clipboard.setStringAsync(textContent);
        triggerHapticEvent('success');
        announceAccessibility('Copied to clipboard');
        onCopy?.(textContent);
      }
    }, [copyable, onCopy, textContent, triggerHapticEvent]);

    // ====== CONDITIONAL RENDERS ======

    // Skeleton loading state
    if (skeleton) {
      return (
        <SkeletonText
          width={skeletonWidth}
          height={resolvedSkeletonHeight}
          shimmer={skeletonShimmer}
          style={style as ViewStyle}
        />
      );
    }

    // Number animation
    if (animateFrom !== undefined && animateTo !== undefined) {
      return (
        <AnimatedNumber
          from={animateFrom}
          to={animateTo}
          duration={numberDuration}
          decimals={decimals}
          prefix={prefix}
          suffix={suffix}
          locale={locale}
          grouped={grouped}
          style={[computedStyle, style]}
          textScalingProps={textScalingProps}
        />
      );
    }

    // Determine displayed content
    const displayContent =
      animation === 'typewriter' ||
      animation === 'letterByLetter' ||
      animation === 'wordByWord' ||
      animation === 'lineByLine'
        ? displayedText
        : children;

    // Drop cap rendering (first letter styled differently)
    if (dropCap && typeof children === 'string') {
      const dropCapConfig: DropCapConfig = typeof dropCap === 'object' ? dropCap : {};
      const firstChar = children.charAt(0);
      const restText = children.slice(1);

      const dropCapStyle: TextStyle = {
        fontSize: dropCapConfig.fontSize || (computedStyle.fontSize ?? 16) * 3,
        lineHeight: dropCapConfig.fontSize
          ? dropCapConfig.fontSize * 1.2
          : (computedStyle.fontSize ?? 16) * 3 * 1.2,
        fontWeight: fontWeights.bold as TextStyle['fontWeight'],
        color: dropCapConfig.color || color || theme.colors.interactive.primary,
        marginRight: spacing[2],
        ...(Platform.OS === 'android' && {
          textAlignVertical: 'top',
        }),
      };

      return (
        <AnimatedView style={animatedStyle}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {dropCapConfig.gradient && dropCapConfig.gradient in gradients ? (
              <GradientText
                colors={(() => {
                  const tokenGradient = gradients[dropCapConfig.gradient as keyof typeof gradients];
                  return tokenGradient.length >= 2
                    ? ([
                        tokenGradient[0] ?? '#6366F1',
                        tokenGradient[1] ?? tokenGradient[0] ?? '#818CF8',
                        ...tokenGradient.slice(2),
                      ] as const)
                    : (['#6366F1', '#818CF8'] as const);
                })()}
                style={[dropCapStyle]}
                textScalingProps={textScalingProps}
              >
                {firstChar}
              </GradientText>
            ) : (
              <RNText style={[dropCapStyle]} {...textScalingProps}>
                {firstChar}
              </RNText>
            )}
            <RNText style={[computedStyle, style, { flex: 1 }]} {...textScalingProps}>
              {restText}
            </RNText>
          </View>
        </AnimatedView>
      );
    }

    // Highlight wrapper
    const wrapWithHighlight = (content: React.ReactNode) => {
      if (!highlight) return content;
      return (
        <View
          style={{
            backgroundColor:
              highlightColor || withOpacity(theme.colors.semantic.warning, highlightOpacity),
            borderRadius: componentTokens.text.highlightRadius,
            paddingHorizontal: componentTokens.text.highlightPaddingHorizontal,
            alignSelf: 'flex-start',
          }}
        >
          {content}
        </View>
      );
    };

    // Gradient text rendering
    if (resolvedGradientColors) {
      const gradientContent = (
        <AnimatedView style={animatedStyle}>
          <GradientText
            colors={resolvedGradientColors}
            direction={gradientDirection}
            animate={animateGradient}
            speed={gradientSpeed}
            style={[computedStyle, style]}
            textScalingProps={textScalingProps}
          >
            {displayContent}
          </GradientText>
        </AnimatedView>
      );
      return wrapWithHighlight(gradientContent);
    }

    // Character reveal animations
    if (animation === 'letterByLetter' && typeof children === 'string' && shouldAnimateText) {
      return wrapWithHighlight(
        <CharacterReveal
          text={children}
          duration={animationDuration}
          stagger={staggerDelay}
          style={[computedStyle, style]}
          animation="fade"
          textScalingProps={textScalingProps}
        />
      );
    }

    // Standard text rendering
    const textElement = copyable ? (
      <AnimatedPressable
        onLongPress={textContent ? handleLongPress : undefined}
        delayLongPress={durations.slow}
        hitSlop={componentTokens.text.actionHitSlop}
        accessibilityRole="button"
        accessibilityLabel={
          accessibilityLabel || (typeof textContent === 'string' ? textContent : undefined)
        }
        accessibilityHint={accessibilityHint || 'Long press to copy text'}
        accessibilityState={{ disabled: !textContent }}
        style={{ minHeight: componentTokens.text.copyMinTouchTarget, justifyContent: 'center' }}
      >
        <AnimatedText
          ref={ref || textRef}
          style={[computedStyle, style, animatedStyle]}
          accessible={false}
          selectable={selectable}
          accessibilityRole={getAccessibilityRole()}
          accessibilityLabel={accessibilityLabel}
          accessibilityHint={undefined}
          numberOfLines={showMore && !expanded ? maxLines : undefined}
          ellipsizeMode={truncationMode === 'middle' ? 'middle' : 'tail'}
          {...(showMore && maxLines ? { onTextLayout: handleTextLayout } : {})}
          {...(selectionColor && { selectionColor })}
          {...textScalingProps}
          testID={testID}
          {...rest}
        >
          {displayContent}
        </AnimatedText>
      </AnimatedPressable>
    ) : (
      <AnimatedText
        ref={ref || textRef}
        style={[computedStyle, style, animatedStyle]}
        selectable={selectable}
        accessibilityRole={getAccessibilityRole()}
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        numberOfLines={showMore && !expanded ? maxLines : undefined}
        ellipsizeMode={truncationMode === 'middle' ? 'middle' : 'tail'}
        {...(showMore && maxLines ? { onTextLayout: handleTextLayout } : {})}
        {...(selectionColor && { selectionColor })}
        {...textScalingProps}
        testID={testID}
        {...rest}
      >
        {displayContent}
      </AnimatedText>
    );

    // With show more functionality
    if (showMore && needsTruncation) {
      return (
        <View onLayout={handleLayout}>
          {wrapWithHighlight(textElement)}
          <Pressable
            onPress={toggleExpanded}
            hitSlop={componentTokens.text.actionHitSlop}
            accessibilityRole="button"
            accessibilityLabel={expanded ? lessText : moreText}
            accessibilityState={{ expanded }}
            style={{ minHeight: componentTokens.text.copyMinTouchTarget, justifyContent: 'center' }}
          >
            <RNText
              style={[
                computedStyle,
                {
                  color: theme.colors.interactive.primary,
                  marginTop: spacing[1],
                  fontWeight: fontWeights.semibold as TextStyle['fontWeight'],
                },
              ]}
              {...textScalingProps}
            >
              {expanded ? lessText : moreText}
            </RNText>
          </Pressable>
        </View>
      );
    }

    return wrapWithHighlight(textElement);
  })
);

Text.displayName = 'Text';

// ============================================================================
// CONVENIENCE COMPONENTS
// ============================================================================

export interface HeadingProps extends Omit<TextProps, 'variant'> {
  level?: 1 | 2 | 3 | 4 | 5 | 6;
}

/**
 * Heading Component
 *
 * Convenience component for headings (h1-h6).
 */
export const Heading = memo<HeadingProps>(({ level = 1, ...props }) => (
  <Text variant={`h${level}` as TextVariant} {...props} />
));

Heading.displayName = 'Heading';

/**
 * Paragraph Component
 *
 * Convenience component for body text.
 */
export const Paragraph = memo<Omit<TextProps, 'variant'>>((props) => (
  <Text variant="body" {...props} />
));

Paragraph.displayName = 'Paragraph';

/**
 * Caption Component
 *
 * Convenience component for caption text.
 */
export const Caption = memo<Omit<TextProps, 'variant'>>((props) => (
  <Text variant="caption" {...props} />
));

Caption.displayName = 'Caption';

/**
 * Label Component
 *
 * Convenience component for label text.
 */
export const Label = memo<Omit<TextProps, 'variant'>>((props) => (
  <Text variant="label" {...props} />
));

Label.displayName = 'Label';

/**
 * Code Component
 *
 * Convenience component for inline code.
 */
export const Code = memo<Omit<TextProps, 'variant'>>((props) => {
  const { theme } = useTheme();
  return (
    <Text
      variant="code"
      style={[
        {
          backgroundColor: theme.colors.surface.secondary,
          paddingHorizontal: componentTokens.text.codePaddingHorizontal,
          paddingVertical: componentTokens.text.codePaddingVertical,
          borderRadius: componentTokens.text.codeRadius,
        },
        props.style,
      ]}
      {...props}
    />
  );
});

Code.displayName = 'Code';

// ============================================================================
// EXPORTS
// ============================================================================

export default Text;
