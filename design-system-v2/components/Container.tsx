/**
 * Design System V2 - Container Component
 *
 * Premium responsive container with advanced visual effects.
 * Centers content with consistent horizontal padding.
 *
 * Features:
 * - Responsive max-width based on breakpoints
 * - Size variants (xs, sm, md, lg, xl, 2xl, full)
 * - Gradient backgrounds with 40+ options
 * - Animated gradient borders
 * - Glass/frosted effect
 * - Glow shadows
 * - Hero sections with parallax
 * - Automatic horizontal centering
 * - Fluid mode for no max-width
 * - Full TypeScript types
 *
 * @version 8.0.0 - Premium Edition
 * @updated 2025-12-24
 */

import React, { memo, forwardRef, useMemo, useEffect } from 'react';
import { View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Reanimated, {
  cancelAnimation,
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  interpolate,
  Easing,
} from 'react-native-reanimated';
import Box, { type BoxProps } from './Box';
import { BlurView as DesignSystemBlurView } from './BlurView';
import { useTheme } from '../theme';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useResponsive } from '../hooks/useResponsive';
import {
  componentTokens,
  containerSizes,
  durations,
  semanticSpacing,
  spacing,
  SpacingKey,
} from '../tokens';
import { gradients, GradientName } from '../tokens';
import { coloredShadows } from '../tokens';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export type ContainerSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';

type GlowColor = keyof typeof coloredShadows;
type GlowIntensity = keyof (typeof coloredShadows)[GlowColor];
type GradientColorTuple = readonly [string, string, ...string[]];
type GradientDirection = 'horizontal' | 'vertical' | 'diagonal' | 'diagonalReverse';
type BorderAnimation = 'none' | 'rotate' | 'pulse' | 'shimmer';

type ContainerBaseProps = Omit<
  BoxProps,
  'gradientDirection' | 'glassIntensity' | 'glowColor' | 'glowIntensity'
>;

export interface ContainerProps extends ContainerBaseProps {
  /** Container max-width size */
  size?: ContainerSize;
  /** Custom max-width in pixels */
  maxWidth?: number;
  /** Horizontal padding (theme spacing key or number) */
  paddingX?: SpacingKey | number;
  /** Alias for paddingX */
  px?: SpacingKey | number;
  /** Center the container horizontally */
  centerContent?: boolean;
  /** Fluid container (no max-width) */
  fluid?: boolean;

  // Premium Visual Effects
  /** Gradient background */
  gradient?: GradientName;
  /** Custom gradient colors */
  gradientColors?: string[];
  /** Gradient direction */
  gradientDirection?: GradientDirection;
  /** Gradient border */
  borderGradient?: GradientName;
  /** Custom border gradient colors */
  borderGradientColors?: string[];
  /** Border gradient width */
  borderWidth?: number;
  /** Animate the gradient border */
  borderAnimation?: BorderAnimation;
  /** Border animation duration in ms */
  borderAnimationDuration?: number;
  /** Glass/frosted effect */
  glass?: boolean;
  /** Glass intensity (0-100) */
  glassIntensity?: number;
  /** Enable glow effect */
  glow?: boolean;
  /** Glow color */
  glowColor?: GlowColor;
  /** Glow intensity */
  glowIntensity?: GlowIntensity;

  children?: React.ReactNode;
}

// ============================================================================
// ANIMATED VIEW
// ============================================================================

const AnimatedView = Reanimated.createAnimatedComponent(View);

// ============================================================================
// CONSTANTS
// ============================================================================

/**
 * Default padding based on breakpoint
 */
const responsivePadding: Record<string, number> = {
  xs: componentTokens.screen.horizontalPadding,
  sm: componentTokens.screen.horizontalPadding,
  md: semanticSpacing.containerPaddingLg,
  lg: spacing[8],
  xl: spacing[8],
  '2xl': spacing[10],
} as const;

const toGradientTuple = (
  colors: readonly string[] | null | undefined
): GradientColorTuple | null => {
  if (!colors || colors.length < 2) {
    return null;
  }

  const first = colors[0];
  const second = colors[1];
  if (typeof first !== 'string' || typeof second !== 'string') {
    return null;
  }
  const rest = colors.slice(2);
  return [first, second, ...rest];
};

// ============================================================================
// GRADIENT BORDER WRAPPER
// ============================================================================

interface GradientBorderWrapperProps {
  children: React.ReactNode;
  colors: GradientColorTuple;
  borderWidth: number;
  borderRadius: number;
  animation: BorderAnimation;
  animationDuration: number;
}

const GradientBorderWrapper = memo<GradientBorderWrapperProps>(
  ({ children, colors, borderWidth, borderRadius, animation, animationDuration }) => {
    const reducedMotion = useReducedMotion();
    const { screenReader } = useAccessibilitySnapshot();
    const rotation = useSharedValue(0);
    const pulse = useSharedValue(1);
    const shimmer = useSharedValue(0);
    const shouldAnimate = animation !== 'none' && !reducedMotion && !screenReader;

    useEffect(() => {
      if (!shouldAnimate) {
        rotation.value = 0;
        pulse.value = 1;
        shimmer.value = 0;
        return;
      }

      if (animation === 'rotate') {
        rotation.value = withRepeat(
          withTiming(360, { duration: animationDuration, easing: Easing.linear }),
          -1,
          false
        );
      } else if (animation === 'pulse') {
        pulse.value = withRepeat(
          withSequence(
            withTiming(1.02, { duration: animationDuration / 2 }),
            withTiming(1, { duration: animationDuration / 2 })
          ),
          -1,
          false
        );
      } else if (animation === 'shimmer') {
        shimmer.value = withRepeat(
          withTiming(1, { duration: animationDuration, easing: Easing.linear }),
          -1,
          false
        );
      }
      return () => {
        cancelAnimation(rotation);
        cancelAnimation(pulse);
        cancelAnimation(shimmer);
      };
    }, [animation, animationDuration, pulse, rotation, shimmer, shouldAnimate]);

    const animatedStyle = useAnimatedStyle(() => {
      if (animation === 'rotate') {
        return {
          transform: [{ rotate: `${rotation.value}deg` }],
        };
      }
      if (animation === 'pulse') {
        return {
          transform: [{ scale: pulse.value }],
        };
      }
      if (animation === 'shimmer') {
        return {
          opacity: interpolate(shimmer.value, [0, 0.5, 1], [0.7, 1, 0.7]),
        };
      }
      return {};
    });

    return (
      <View style={{ borderRadius, overflow: 'hidden' }}>
        <AnimatedView
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              top: -borderWidth * 2,
              left: -borderWidth * 2,
              right: -borderWidth * 2,
              bottom: -borderWidth * 2,
            },
            animatedStyle,
          ]}
        >
          <LinearGradient
            colors={colors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ flex: 1 }}
          />
        </AnimatedView>
        <View
          style={{
            margin: borderWidth,
            borderRadius: Math.max(borderRadius - borderWidth, 0),
            overflow: 'hidden',
          }}
        >
          {children}
        </View>
      </View>
    );
  }
);

// ============================================================================
// CONTAINER COMPONENT
// ============================================================================

/**
 * Container Component
 *
 * Premium responsive container with gradient, glass, and glow effects.
 *
 * @example
 * ```tsx
 * // Default container
 * <Container>
 *   <Text>Centered content with max-width</Text>
 * </Container>
 *
 * // With gradient background
 * <Container gradient="sunset" rounded p={6}>
 *   <Text color="white">Gradient Container</Text>
 * </Container>
 *
 * // With animated gradient border
 * <Container
 *   borderGradient="rainbow"
 *   borderWidth={2}
 *   borderAnimation="rotate"
 *   rounded
 *   p={6}
 * >
 *   <Text>Animated Border</Text>
 * </Container>
 *
 * // Glass container with glow
 * <Container glass glow glowColor="purple" rounded p={6}>
 *   <Text>Glassmorphic Container</Text>
 * </Container>
 *
 * // Small form container
 * <Container size="sm" centerContent>
 *   <Form>...</Form>
 * </Container>
 *
 * // Fluid with padding
 * <Container fluid px={4}>
 *   <Header>...</Header>
 * </Container>
 * ```
 */
export const Container = memo(
  forwardRef<View, ContainerProps>(
    (
      {
        size = 'lg',
        maxWidth: customMaxWidth,
        paddingX: paddingXProp,
        px: pxProp,
        centerContent = false,
        fluid = false,
        // Premium effects
        gradient,
        gradientColors,
        gradientDirection = 'horizontal',
        borderGradient,
        borderGradientColors,
        borderWidth: borderWidthProp = 2,
        borderAnimation = 'none',
        borderAnimationDuration = 3000,
        glass = false,
        glassIntensity = 30,
        glow = false,
        glowColor = 'blue',
        glowIntensity = 'md',
        children,
        ...rest
      },
      ref
    ) => {
      const { theme } = useTheme();
      const reducedMotion = useReducedMotion();
      const { reduceTransparency, screenReader } = useAccessibilitySnapshot();
      const responsive = useResponsive();
      const currentBreakpoint = useMemo<keyof typeof responsivePadding>(() => {
        if (responsive.isXxl) return '2xl';
        if (responsive.isXl) return 'xl';
        if (responsive.isLg) return 'lg';
        if (responsive.isMd) return 'md';
        if (responsive.isSm) return 'sm';
        return 'xs';
      }, [responsive.isXxl, responsive.isXl, responsive.isLg, responsive.isMd, responsive.isSm]);

      // Calculate max-width
      const resolvedMaxWidth = useMemo(() => {
        if (fluid) return undefined;
        if (customMaxWidth !== undefined) return customMaxWidth;
        return containerSizes.maxWidth[size];
      }, [fluid, customMaxWidth, size]);

      // Calculate padding
      const resolvedPadding = useMemo(() => {
        const paddingValue = paddingXProp ?? pxProp;
        if (paddingValue !== undefined) {
          return typeof paddingValue === 'number' ? paddingValue : spacing[paddingValue];
        }
        // Use responsive padding
        return responsivePadding[currentBreakpoint] ?? spacing[4];
      }, [paddingXProp, pxProp, currentBreakpoint]);

      // Resolve gradient colors
      const resolvedGradientColors = useMemo(() => {
        if (gradientColors) return toGradientTuple(gradientColors);
        if (gradient && gradients[gradient]) {
          return toGradientTuple(gradients[gradient]);
        }
        return null;
      }, [gradient, gradientColors]);

      // Resolve border gradient colors
      const resolvedBorderColors = useMemo(() => {
        if (borderGradientColors) return toGradientTuple(borderGradientColors);
        if (borderGradient && gradients[borderGradient]) {
          return toGradientTuple(gradients[borderGradient]);
        }
        return null;
      }, [borderGradient, borderGradientColors]);

      // Gradient direction props
      const gradientProps = useMemo(() => {
        switch (gradientDirection) {
          case 'vertical':
            return { start: { x: 0, y: 0 }, end: { x: 0, y: 1 } };
          case 'diagonal':
            return { start: { x: 0, y: 0 }, end: { x: 1, y: 1 } };
          case 'diagonalReverse':
            return { start: { x: 1, y: 0 }, end: { x: 0, y: 1 } };
          case 'horizontal':
          default:
            return { start: { x: 0, y: 0 }, end: { x: 1, y: 0 } };
        }
      }, [gradientDirection]);

      // Get glow shadow
      const glowShadow = useMemo(() => {
        if (!glow) return {};
        return coloredShadows[glowColor]?.[glowIntensity] || {};
      }, [glow, glowColor, glowIntensity]);

      // Border radius (from rest props or default)
      const resolvedBorderRadius = useMemo<number>(() => {
        const borderRadiusValue = rest.borderRadius;
        if (typeof borderRadiusValue === 'number') {
          return borderRadiusValue;
        }
        if (typeof borderRadiusValue === 'string') {
          const token = theme.borderRadius[borderRadiusValue as keyof typeof theme.borderRadius];
          if (typeof token === 'number') {
            return token;
          }
        }

        const roundedValue = rest.rounded;
        if (typeof roundedValue === 'number') {
          return roundedValue;
        }
        if (typeof roundedValue === 'string') {
          const token = theme.borderRadius[roundedValue as keyof typeof theme.borderRadius];
          if (typeof token === 'number') {
            return token;
          }
        }

        if (roundedValue) {
          return theme.borderRadius.lg;
        }

        return 0;
      }, [rest.borderRadius, rest.rounded, theme.borderRadius]);

      // Render content wrapper
      const renderContent = () => {
        let content = (
          <Box
            ref={ref}
            width="100%"
            maxWidth={resolvedMaxWidth}
            alignSelf="center"
            px={resolvedPadding}
            alignItems={centerContent ? 'center' : undefined}
            {...rest}
          >
            {children}
          </Box>
        );

        // Wrap with gradient background
        if (resolvedGradientColors) {
          content = (
            <LinearGradient
              colors={resolvedGradientColors}
              {...gradientProps}
              style={{ borderRadius: resolvedBorderRadius, overflow: 'hidden' }}
            >
              {content}
            </LinearGradient>
          );
        }

        // Wrap with glass effect
        if (glass) {
          content = (
            <DesignSystemBlurView
              customIntensity={glassIntensity}
              tint={theme.isDark ? 'dark' : 'light'}
              borderRadius={resolvedBorderRadius}
              animated={!reducedMotion && !screenReader}
              overlayColor={theme.colors.surface.secondary}
              overlayOpacity={reduceTransparency ? 0.18 : 0.1}
              style={{ borderRadius: resolvedBorderRadius, overflow: 'hidden' }}
            >
              {content}
            </DesignSystemBlurView>
          );
        }

        return content;
      };

      // Wrap with gradient border if needed
      if (resolvedBorderColors) {
        return (
          <View
            style={[{ width: '100%', maxWidth: resolvedMaxWidth, alignSelf: 'center' }, glowShadow]}
          >
            <GradientBorderWrapper
              colors={resolvedBorderColors}
              borderWidth={borderWidthProp}
              borderRadius={resolvedBorderRadius}
              animation={reduceTransparency ? 'none' : borderAnimation}
              animationDuration={reduceTransparency ? durations.fast : borderAnimationDuration}
            >
              {renderContent()}
            </GradientBorderWrapper>
          </View>
        );
      }

      // Apply glow directly if no border gradient
      if (glow) {
        return <View style={glowShadow}>{renderContent()}</View>;
      }

      return renderContent();
    }
  )
);

Container.displayName = 'Container';

// ============================================================================
// CONTENT CONTAINER COMPONENT
// ============================================================================

export interface ContentContainerProps extends ContainerProps {
  /** Narrow content (prose/article width) */
  narrow?: boolean;
  /** Wide content */
  wide?: boolean;
}

/**
 * ContentContainer Component
 *
 * Optimized container for readable content (articles, text).
 * Uses optimal line length for readability.
 *
 * @example
 * ```tsx
 * <ContentContainer>
 *   <Text variant="h1">Article Title</Text>
 *   <Text>Long form content with optimal line length...</Text>
 * </ContentContainer>
 *
 * // With gradient background
 * <ContentContainer gradient="softGray" rounded p={6}>
 *   <Text>Styled Content</Text>
 * </ContentContainer>
 * ```
 */
export const ContentContainer = memo(
  forwardRef<View, ContentContainerProps>(
    ({ narrow = false, wide = false, children, ...rest }, ref) => {
      const maxWidth = narrow ? 540 : wide ? 960 : 720; // Optimal prose width

      return (
        <Container ref={ref} maxWidth={maxWidth} {...rest}>
          {children}
        </Container>
      );
    }
  )
);

ContentContainer.displayName = 'ContentContainer';

// ============================================================================
// SECTION COMPONENT
// ============================================================================

export interface SectionProps extends ContainerProps {
  /** Vertical padding size */
  spacing?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
  /** Full-width background */
  fullWidth?: boolean;
  /** Parallax effect (requires parent ScrollView) */
  parallax?: boolean;
  /** Parallax intensity */
  parallaxIntensity?: number;
}

/**
 * Section Component
 *
 * Premium page section with vertical spacing, gradient, and parallax effects.
 *
 * @example
 * ```tsx
 * // Basic section
 * <Section spacing="lg" bg={theme.colors.surface.secondary}>
 *   <Container>
 *     <Text variant="h2">Features</Text>
 *   </Container>
 * </Section>
 *
 * // Gradient section
 * <Section spacing="xl" gradient="sunset">
 *   <Container>
 *     <Text variant="h1" color="white">Hero Section</Text>
 *   </Container>
 * </Section>
 *
 * // With glow effect
 * <Section spacing="lg" gradient="oceanBreeze" glow glowColor="cyan">
 *   <Container>
 *     <Text>Glowing Section</Text>
 *   </Container>
 * </Section>
 * ```
 */
export const Section = memo(
  forwardRef<View, SectionProps>(
    (
      {
        spacing: spacingSize = 'md',
        fullWidth = true,
        parallax = false,
        parallaxIntensity = 0.3,
        gradient,
        gradientColors,
        gradientDirection,
        children,
        ...rest
      },
      ref
    ) => {
      // Map spacing size to actual values
      const verticalPadding = useMemo(() => {
        const paddingMap: Record<string, number> = {
          none: 0,
          sm: spacing[6], // 24px
          md: spacing[10], // 40px
          lg: spacing[16], // 64px
          xl: spacing[20], // 80px
        };
        return paddingMap[spacingSize] ?? spacing[10];
      }, [spacingSize]);

      // Resolve gradient colors
      const resolvedGradientColors = useMemo(() => {
        if (gradientColors) return toGradientTuple(gradientColors);
        if (gradient && gradients[gradient]) {
          return toGradientTuple(gradients[gradient]);
        }
        return null;
      }, [gradient, gradientColors]);

      // Gradient direction props
      const gradientProps = useMemo(() => {
        switch (gradientDirection) {
          case 'vertical':
            return { start: { x: 0, y: 0 }, end: { x: 0, y: 1 } };
          case 'diagonal':
            return { start: { x: 0, y: 0 }, end: { x: 1, y: 1 } };
          case 'diagonalReverse':
            return { start: { x: 1, y: 0 }, end: { x: 0, y: 1 } };
          case 'horizontal':
          default:
            return { start: { x: 0, y: 0 }, end: { x: 1, y: 0 } };
        }
      }, [gradientDirection]);

      const content = (
        <Container
          ref={ref}
          fluid={fullWidth}
          width={fullWidth ? '100%' : undefined}
          py={verticalPadding}
          {...rest}
        >
          {children}
        </Container>
      );

      if (resolvedGradientColors) {
        return (
          <LinearGradient colors={resolvedGradientColors} {...gradientProps}>
            {content}
          </LinearGradient>
        );
      }

      return content;
    }
  )
);

Section.displayName = 'Section';

// ============================================================================
// HERO SECTION COMPONENT
// ============================================================================

export interface HeroSectionProps extends SectionProps {
  /** Minimum height */
  minHeight?: number | `${number}%` | 'auto';
  /** Overlay gradient for text readability */
  overlay?: GradientName;
  /** Overlay opacity */
  overlayOpacity?: number;
  /** Center content vertically */
  centerVertically?: boolean;
}

/**
 * HeroSection Component
 *
 * Premium hero section for landing pages and feature highlights.
 *
 * @example
 * ```tsx
 * <HeroSection
 *   gradient="sunset"
 *   minHeight={400}
 *   centerVertically
 *   glow
 *   glowColor="coral"
 * >
 *   <Container>
 *     <Text variant="display" color="white">Welcome</Text>
 *     <Text variant="h2" color="white">Build amazing apps</Text>
 *   </Container>
 * </HeroSection>
 *
 * // With overlay for background images
 * <HeroSection overlay="darkFade" overlayOpacity={0.6} minHeight={500}>
 *   <Image source={heroImage} style={StyleSheet.absoluteFill} accessible={false} />
 *   <Container>
 *     <Text variant="h1" color="white">Hero Title</Text>
 *   </Container>
 * </HeroSection>
 * ```
 */
export const HeroSection = memo(
  forwardRef<View, HeroSectionProps>(
    (
      {
        minHeight = 300,
        overlay,
        overlayOpacity = 0.5,
        centerVertically = true,
        spacing: spacingSize = 'lg',
        children,
        ...rest
      },
      ref
    ) => {
      const { theme } = useTheme();

      // Resolve overlay colors
      const overlayColors = useMemo(() => {
        if (overlay && gradients[overlay]) {
          return toGradientTuple(gradients[overlay]);
        }
        return null;
      }, [overlay]);

      return (
        <Section ref={ref} spacing={spacingSize} {...rest}>
          <Box
            minHeight={minHeight}
            justifyContent={centerVertically ? 'center' : undefined}
            position="relative"
          >
            {/* Overlay */}
            {overlayColors && (
              <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
                <LinearGradient
                  colors={overlayColors}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 0, y: 1 }}
                  style={{ flex: 1, opacity: overlayOpacity }}
                />
              </View>
            )}

            {children}
          </Box>
        </Section>
      );
    }
  )
);

HeroSection.displayName = 'HeroSection';

// ============================================================================
// SCREEN CONTAINER COMPONENT
// ============================================================================

export interface ScreenContainerProps extends BoxProps {
  /** Full height screen */
  fullHeight?: boolean;
  /** Center content vertically */
  centerVertically?: boolean;
  /** Gradient background */
  gradient?: GradientName;
  /** Glass effect */
  glass?: boolean;
  children?: React.ReactNode;
}

/**
 * ScreenContainer Component
 *
 * Premium full-screen container for page layouts.
 *
 * @example
 * ```tsx
 * <ScreenContainer>
 *   <Header />
 *   <Container flex={1}>
 *     {content}
 *   </Container>
 *   <Footer />
 * </ScreenContainer>
 *
 * // With gradient background
 * <ScreenContainer gradient="nightSky">
 *   <Container centerContent>
 *     <Text color="white">Welcome</Text>
 *   </Container>
 * </ScreenContainer>
 * ```
 */
export const ScreenContainer = memo(
  forwardRef<View, ScreenContainerProps>(
    (
      { fullHeight = true, centerVertically = false, gradient, glass = false, children, ...rest },
      ref
    ) => {
      const { theme } = useTheme();

      // Resolve gradient colors
      const gradientColors = useMemo(() => {
        if (gradient && gradients[gradient]) {
          return toGradientTuple(gradients[gradient]);
        }
        return null;
      }, [gradient]);

      const content = (
        <Box
          ref={ref}
          flex={fullHeight ? 1 : undefined}
          bg={gradient ? undefined : theme.colors.background.primary}
          justifyContent={centerVertically ? 'center' : undefined}
          {...rest}
        >
          {children}
        </Box>
      );

      if (gradientColors) {
        return (
          <LinearGradient colors={gradientColors} style={{ flex: fullHeight ? 1 : undefined }}>
            {content}
          </LinearGradient>
        );
      }

      if (glass) {
        return (
          <DesignSystemBlurView
            customIntensity={30}
            tint={theme.isDark ? 'dark' : 'light'}
            style={{ flex: fullHeight ? 1 : undefined }}
          >
            {content}
          </DesignSystemBlurView>
        );
      }

      return content;
    }
  )
);

ScreenContainer.displayName = 'ScreenContainer';

// ============================================================================
// CARD CONTAINER COMPONENT
// ============================================================================

export interface CardContainerProps extends ContainerProps {
  /** Elevated card style */
  elevated?: boolean;
  /** Interactive (pressable) */
  interactive?: boolean;
}

/**
 * CardContainer Component
 *
 * Container styled as a card with optional elevation and interactivity.
 *
 * @example
 * ```tsx
 * <CardContainer elevated p={4}>
 *   <Text>Card content</Text>
 * </CardContainer>
 *
 * // Gradient card with glow
 * <CardContainer
 *   gradient="sunset"
 *   glow
 *   glowColor="coral"
 *   elevated
 *   rounded
 *   p={6}
 * >
 *   <Text color="white">Premium Card</Text>
 * </CardContainer>
 * ```
 */
export const CardContainer = memo(
  forwardRef<View, CardContainerProps>(
    ({ elevated = true, interactive = false, children, ...rest }, ref) => {
      const { theme } = useTheme();

      return (
        <Container
          ref={ref}
          bg={(rest.bg ?? rest.gradient) ? undefined : theme.colors.surface.primary}
          rounded={rest.rounded ?? 'lg'}
          shadow={elevated ? 'md' : undefined}
          {...rest}
        >
          {children}
        </Container>
      );
    }
  )
);

CardContainer.displayName = 'CardContainer';

// ============================================================================
// EXPORTS
// ============================================================================

export default Container;
