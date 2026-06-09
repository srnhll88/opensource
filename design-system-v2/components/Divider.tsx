/**
 * Design System V2 - Divider Component
 *
 * Premium semantic separator line with advanced visual effects.
 *
 * Features:
 * - Gradient backgrounds with 40+ options
 * - Shimmer animation effect
 * - Entrance animations (fade, scale, slideIn)
 * - Text and icon labels
 * - Dashed and dotted variants
 * - Vertical and horizontal orientations
 * - Glass effect for overlays
 * - Inset margins
 * - Responsive thickness
 * - Full TypeScript types
 *
 * @version 8.0.0 - Premium Edition
 * @updated 2025-12-24
 */

import React, { memo, useEffect, useMemo } from 'react';
import { View, ViewStyle, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withRepeat,
  withDelay,
  cancelAnimation,
  interpolate,
  Easing,
} from 'react-native-reanimated';
import { Text } from './Text';
import { Icon, IconName } from './Icon';
import { BlurView as DesignSystemBlurView } from './BlurView';
import Box from './Box';
import { useTheme } from '../theme';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useReducedMotion } from '../hooks/useReducedMotion';
import {
  durations,
  gradients,
  GradientName,
  semanticBlur,
  spacing,
  SpacingKey,
  typography,
} from '../tokens';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

type DividerVariant = 'solid' | 'dashed' | 'dotted' | 'gradient' | 'glass';
type DividerAnimation = 'none' | 'fade' | 'scale' | 'slideIn' | 'shimmer';
type LabelPosition = 'left' | 'center' | 'right';
type DividerTransform = NonNullable<ViewStyle['transform']>;

export interface DividerProps {
  /** Orientation */
  orientation?: 'horizontal' | 'vertical';
  /** Visual variant */
  variant?: DividerVariant;
  /** Thickness in pixels */
  thickness?: number;
  /** Solid color (ignored if gradient) */
  color?: string;
  /** Gradient background */
  gradient?: GradientName;
  /** Custom gradient colors */
  gradientColors?: string[];
  /** Gradient direction */
  gradientDirection?: 'left' | 'right' | 'up' | 'down';
  /** Margin around divider */
  spacing?: SpacingKey | number;
  /** Vertical margin (horizontal divider) / Horizontal margin (vertical divider) */
  my?: SpacingKey | number;
  mx?: SpacingKey | number;
  /** Length (width for horizontal, height for vertical) */
  length?: number | `${number}%`;
  /** Opacity */
  opacity?: number;
  /** Rounded ends */
  rounded?: boolean;

  // Label Props
  /** Label text */
  label?: string;
  /** Label icon (Feather icon name) */
  labelIcon?: IconName;
  /** Label position */
  labelPosition?: LabelPosition;
  /** Label text color */
  labelColor?: string;
  /** Label background color */
  labelBg?: string;
  /** Label padding */
  labelPadding?: SpacingKey | number;

  // Animation Props
  /** Entrance animation */
  animation?: DividerAnimation;
  /** Animation delay in ms */
  animationDelay?: number;
  /** Animation duration in ms */
  animationDuration?: number;
  /** Loop shimmer animation */
  shimmerLoop?: boolean;

  // Inset Props
  /** Inset from left (horizontal) or top (vertical) */
  insetStart?: number;
  /** Inset from right (horizontal) or bottom (vertical) */
  insetEnd?: number;

  // Advanced
  /** Glass blur effect */
  glass?: boolean;
  /** Glass intensity */
  glassIntensity?: number;
  /** Dash length for dashed variant */
  dashLength?: number;
  /** Gap between dashes */
  dashGap?: number;

  /** Custom style */
  style?: ViewStyle;
  /** Optional test id */
  testID?: string;
}

// ============================================================================
// ANIMATED VIEW
// ============================================================================

const AnimatedView = Reanimated.createAnimatedComponent(View);

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

const getSpacingValue = (value: SpacingKey | number | undefined): number => {
  if (value === undefined) return 0;
  if (typeof value === 'number') return value;
  return spacing[value] ?? 0;
};

// ============================================================================
// DIVIDER COMPONENT
// ============================================================================

/**
 * Divider Component
 *
 * Premium semantic separator with gradient, animation, and label support.
 *
 * @example
 * ```tsx
 * // Basic divider
 * <Divider />
 *
 * // Gradient divider
 * <Divider gradient="sunset" thickness={2} />
 *
 * // With label
 * <Divider label="OR" labelPosition="center" />
 *
 * // With icon label
 * <Divider labelIcon="star" labelPosition="center" gradient="gold" />
 *
 * // Animated entrance
 * <Divider animation="scale" animationDelay={200} />
 *
 * // Shimmer effect
 * <Divider gradient="premium" animation="shimmer" shimmerLoop />
 *
 * // Dashed variant
 * <Divider variant="dashed" dashLength={8} dashGap={4} />
 *
 * // Vertical divider
 * <Divider orientation="vertical" length={48} mx={4} />
 *
 * // Glass effect
 * <Divider variant="glass" glass glassIntensity={50} />
 *
 * // Inset divider
 * <Divider insetStart={48} />
 * ```
 */
export const Divider = memo<DividerProps>(
  ({
    orientation = 'horizontal',
    variant = 'solid',
    thickness = 1,
    color,
    gradient,
    gradientColors,
    gradientDirection = 'right',
    spacing: spacingProp,
    my,
    mx,
    length = '100%',
    opacity = 0.3,
    rounded = false,

    // Label
    label,
    labelIcon,
    labelPosition = 'center',
    labelColor,
    labelBg,
    labelPadding = 3,

    // Animation
    animation = 'none',
    animationDelay = 0,
    animationDuration = 400,
    shimmerLoop = true,

    // Inset
    insetStart = 0,
    insetEnd = 0,

    // Advanced
    glass = false,
    glassIntensity = 30,
    dashLength = 6,
    dashGap = 4,

    style,
    testID,
  }) => {
    const { theme } = useTheme();
    const prefersReducedMotion = useReducedMotion();
    const { screenReader } = useAccessibilitySnapshot();
    const shouldAnimate = !prefersReducedMotion && !screenReader;
    const isHorizontal = orientation === 'horizontal';

    // Animation values
    const animProgress = useSharedValue(animation === 'none' ? 1 : 0);
    const shimmerPos = useSharedValue(0);

    // Entrance animation
    useEffect(() => {
      if (!shouldAnimate || animation === 'none' || animation === 'shimmer') {
        cancelAnimation(animProgress);
        animProgress.value = 1;
        return;
      }

      animProgress.value = withDelay(
        animationDelay,
        withSpring(1, { damping: 15, stiffness: 150 })
      );
    }, [animation, animationDelay, animProgress, shouldAnimate]);

    // Shimmer animation
    useEffect(() => {
      if (!shouldAnimate || animation !== 'shimmer') {
        cancelAnimation(shimmerPos);
        shimmerPos.value = 0;
        return;
      }

      if (shimmerLoop) {
        shimmerPos.value = withRepeat(
          withTiming(1, { duration: durations.extended, easing: Easing.linear }),
          -1,
          false
        );
      } else {
        shimmerPos.value = withDelay(
          animationDelay,
          withTiming(1, { duration: animationDuration || durations.moderate })
        );
      }
    }, [animation, shimmerLoop, animationDelay, animationDuration, shimmerPos, shouldAnimate]);

    useEffect(
      () => () => {
        cancelAnimation(animProgress);
        cancelAnimation(shimmerPos);
      },
      [animProgress, shimmerPos]
    );

    // Animated styles
    const animatedStyle = useAnimatedStyle<ViewStyle>(() => {
      switch (animation) {
        case 'fade':
          return { opacity: animProgress.value * opacity };
        case 'scale':
          return {
            transform: [
              { scaleX: isHorizontal ? animProgress.value : 1 },
              { scaleY: isHorizontal ? 1 : animProgress.value },
            ] as DividerTransform,
            opacity: animProgress.value * opacity,
          };
        case 'slideIn':
          return {
            transform: [
              {
                translateX: isHorizontal
                  ? interpolate(animProgress.value, [0, 1], [-spacing[4], 0])
                  : 0,
              },
              {
                translateY: isHorizontal
                  ? 0
                  : interpolate(animProgress.value, [0, 1], [-spacing[4], 0]),
              },
            ] as DividerTransform,
            opacity: animProgress.value * opacity,
          };
        case 'shimmer':
          return {
            opacity: interpolate(
              shimmerPos.value,
              [0, 0.5, 1],
              [opacity * 0.6, opacity, opacity * 0.6]
            ),
          };
        default:
          return { opacity };
      }
    });

    // Determine colors
    const dividerColor = color || theme.colors.border.primary;
    const gradientColorsResolved = useMemo<readonly [string, string, ...string[]] | null>(() => {
      if (gradientColors && gradientColors.length >= 2) {
        return [
          gradientColors[0] ?? dividerColor,
          gradientColors[1] ?? gradientColors[0] ?? dividerColor,
          ...gradientColors.slice(2),
        ] as const;
      }
      if (gradient && gradient in gradients) {
        const tokenGradient = gradients[gradient as keyof typeof gradients];
        if (tokenGradient.length >= 2) {
          return [
            tokenGradient[0] ?? dividerColor,
            tokenGradient[1] ?? tokenGradient[0] ?? dividerColor,
            ...tokenGradient.slice(2),
          ] as const;
        }
      }
      return null;
    }, [gradient, gradientColors, dividerColor]);

    // Margins
    const marginValue = getSpacingValue(spacingProp);
    const marginY = getSpacingValue(my) || marginValue;
    const marginX = getSpacingValue(mx) || marginValue;

    // Parse length
    const parsedLength = typeof length === 'string' ? length : length;

    // Container style
    const containerStyle: ViewStyle = {
      flexDirection: isHorizontal ? 'row' : 'column',
      alignItems: 'center',
      justifyContent:
        labelPosition === 'left' ? 'flex-start' : labelPosition === 'right' ? 'flex-end' : 'center',
      marginVertical: isHorizontal ? marginY : 0,
      marginHorizontal: marginX,
      paddingLeft: isHorizontal ? insetStart : 0,
      paddingRight: isHorizontal ? insetEnd : 0,
      paddingTop: !isHorizontal ? insetStart : 0,
      paddingBottom: !isHorizontal ? insetEnd : 0,
    };

    // Base line style
    const lineStyle: ViewStyle = {
      backgroundColor:
        variant === 'solid' || variant === 'dashed' || variant === 'dotted'
          ? dividerColor
          : undefined,
      borderRadius: rounded ? thickness / 2 : 0,
      overflow: 'hidden',
      ...(isHorizontal
        ? {
            height: thickness,
            width: parsedLength,
          }
        : {
            width: thickness,
            height: parsedLength,
          }),
    };

    // Dashed/dotted border style
    const dashedStyle: ViewStyle | null = useMemo(() => {
      if (variant !== 'dashed' && variant !== 'dotted') return null;

      return {
        backgroundColor: 'transparent',
        borderStyle: variant === 'dashed' ? 'dashed' : 'dotted',
        borderColor: dividerColor,
        ...(isHorizontal
          ? {
              borderBottomWidth: thickness,
              height: thickness,
            }
          : {
              borderLeftWidth: thickness,
              width: thickness,
            }),
      };
    }, [variant, dividerColor, thickness, isHorizontal]);

    // Gradient direction
    const gradientProps = useMemo(() => {
      switch (gradientDirection) {
        case 'left':
          return { start: { x: 1, y: 0 }, end: { x: 0, y: 0 } };
        case 'up':
          return { start: { x: 0, y: 1 }, end: { x: 0, y: 0 } };
        case 'down':
          return { start: { x: 0, y: 0 }, end: { x: 0, y: 1 } };
        case 'right':
        default:
          return { start: { x: 0, y: 0 }, end: { x: 1, y: 0 } };
      }
    }, [gradientDirection]);

    // Render the line content
    const renderLine = (flex?: number) => {
      const lineWithFlex: ViewStyle = {
        ...lineStyle,
        ...(flex !== undefined && isHorizontal && { flex, width: undefined }),
        ...(flex !== undefined && !isHorizontal && { flex, height: undefined }),
      };

      // Dashed/Dotted variant
      if (dashedStyle) {
        return (
          <AnimatedView
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no"
            pointerEvents="none"
            style={[lineWithFlex, dashedStyle, animatedStyle]}
          />
        );
      }

      // Glass variant
      if (variant === 'glass' || glass) {
        return (
          <AnimatedView
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no"
            pointerEvents="none"
            style={[lineWithFlex, animatedStyle]}
          >
            <DesignSystemBlurView
              customIntensity={
                glassIntensity || (theme.isDark ? semanticBlur.glassDark : semanticBlur.glassLight)
              }
              tint={theme.isDark ? 'dark' : 'light'}
              overlayColor={theme.colors.border.primary}
              overlayOpacity={theme.isDark ? 0.12 : 0.08}
              borderRadius={rounded ? thickness / 2 : 0}
              fill
              animated={shouldAnimate}
            />
          </AnimatedView>
        );
      }

      // Gradient variant
      if (gradientColorsResolved) {
        return (
          <AnimatedView
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no"
            pointerEvents="none"
            style={[lineWithFlex, animatedStyle]}
          >
            <LinearGradient
              colors={gradientColorsResolved}
              {...gradientProps}
              style={StyleSheet.absoluteFill}
            />
          </AnimatedView>
        );
      }

      // Solid variant
      return (
        <AnimatedView
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no"
          pointerEvents="none"
          style={[lineWithFlex, animatedStyle]}
        />
      );
    };

    // Render label
    const renderLabel = () => {
      if (!label && !labelIcon) return null;

      const labelPaddingValue = getSpacingValue(labelPadding);
      const bgColor = labelBg || theme.colors.background.primary;
      const textColor = labelColor || theme.colors.text.tertiary;
      const labelTextStyle = {
        color: textColor,
        fontWeight: '600' as const,
        letterSpacing: typography.letterSpacing.wide,
        textTransform: 'uppercase' as const,
      };

      return (
        <Box
          bg={bgColor}
          px={labelPaddingValue}
          flexDirection="row"
          alignItems="center"
          gap={label && labelIcon ? 1 : 0}
        >
          {labelIcon && <Icon name={labelIcon} size={14} color={textColor} />}
          {label && (
            <Text variant="caption" style={labelTextStyle}>
              {label}
            </Text>
          )}
        </Box>
      );
    };

    // Render with label
    if (label || labelIcon) {
      return (
        <View style={[containerStyle, style]} testID={testID}>
          {labelPosition === 'center' && renderLine(1)}
          {labelPosition === 'right' && renderLine(1)}
          {renderLabel()}
          {labelPosition === 'center' && renderLine(1)}
          {labelPosition === 'left' && renderLine(1)}
        </View>
      );
    }

    // Render without label
    return (
      <View style={[containerStyle, style]} testID={testID}>
        {renderLine()}
      </View>
    );
  }
);

Divider.displayName = 'Divider';

// ============================================================================
// SECTION DIVIDER COMPONENT
// ============================================================================

export interface SectionDividerProps extends Omit<DividerProps, 'label' | 'labelPosition'> {
  /** Section title */
  title: string;
  /** Title alignment */
  titleAlign?: 'left' | 'center' | 'right';
  /** Title text style */
  titleVariant?: 'caption' | 'label' | 'body';
  /** Action element (button, link, etc.) */
  action?: React.ReactNode;
}

/**
 * SectionDivider - Divider with section title
 *
 * @example
 * ```tsx
 * <SectionDivider title="Recent Items" />
 *
 * <SectionDivider
 *   title="Popular"
 *   titleAlign="left"
 *   action={<Button variant="link">See All</Button>}
 * />
 *
 * <SectionDivider
 *   title="Categories"
 *   gradient="sunset"
 *   titleAlign="center"
 * />
 * ```
 */
export const SectionDivider = memo<SectionDividerProps>(
  ({ title, titleAlign = 'left', titleVariant = 'caption', action, my = 4, ...rest }) => {
    const { theme } = useTheme();

    return (
      <Box flexDirection="row" alignItems="center" my={getSpacingValue(my)} gap={3}>
        {titleAlign === 'right' && !action && (
          <Box flex={1}>
            <Divider {...rest} />
          </Box>
        )}

        {titleAlign === 'center' && (
          <Box flex={1}>
            <Divider {...rest} />
          </Box>
        )}

        <Text
          variant={titleVariant}
          style={{
            color: theme.colors.text.secondary,
            fontWeight: '600',
            letterSpacing: typography.letterSpacing.wide,
            textTransform: 'uppercase',
          }}
        >
          {title}
        </Text>

        {action && <Box ml="auto">{action}</Box>}

        {(titleAlign === 'left' || titleAlign === 'center') && (
          <Box flex={1}>
            <Divider {...rest} />
          </Box>
        )}
      </Box>
    );
  }
);

SectionDivider.displayName = 'SectionDivider';

// ============================================================================
// OR DIVIDER COMPONENT
// ============================================================================

export interface OrDividerProps extends Omit<DividerProps, 'label' | 'labelPosition'> {
  /** Custom text (default: "OR") */
  text?: string;
}

/**
 * OrDivider - Convenience component for "OR" dividers
 *
 * @example
 * ```tsx
 * <OrDivider />
 *
 * <OrDivider text="AND" />
 *
 * <OrDivider gradient="sunset" />
 * ```
 */
export const OrDivider = memo<OrDividerProps>(({ text = 'OR', ...rest }) => (
  <Divider label={text} labelPosition="center" my={4} {...rest} />
));

OrDivider.displayName = 'OrDivider';

// ============================================================================
// EXPORTS
// ============================================================================

export default Divider;
