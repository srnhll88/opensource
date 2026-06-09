/**
 * Design System V2 - Flex Component
 *
 * Premium layout primitive for flex containers with advanced visual effects.
 * Shorthand wrapper around Box with flex-focused API.
 *
 * Features:
 * - Intuitive flex props (direction, align, justify)
 * - Animated gap transitions
 * - Stagger entrance animations for children
 * - Responsive values support
 * - Center shorthand with pulse effect
 * - Inline variant
 * - Row and Column convenience components
 * - Premium Wrap with animation
 * - AspectRatio with parallax and skeleton
 * - All Box premium props (gradient, glass, glow, etc.)
 * - Full TypeScript types
 *
 * @version 8.0.0 - Premium Edition
 * @updated 2025-12-24
 */

import React, {
  memo,
  forwardRef,
  useMemo,
  useEffect,
  Children,
  isValidElement,
  cloneElement,
} from 'react';
import { View, ViewStyle, LayoutAnimation, Platform, UIManager, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Reanimated, {
  cancelAnimation,
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  withRepeat,
  withSequence,
  interpolate,
  Extrapolate,
  FadeIn,
  FadeInUp,
  FadeInDown,
  FadeInLeft,
  FadeInRight,
  SlideInUp,
  SlideInDown,
  SlideInLeft,
  SlideInRight,
  ZoomIn,
  Layout,
  Easing,
} from 'react-native-reanimated';
import Box, { BoxProps, BoxFlexDirection, BoxAlignItems, BoxJustifyContent } from './Box';
import {
  AspectRatio as CanonicalAspectRatio,
  type AspectRatioProps as CanonicalAspectRatioProps,
} from './AspectRatio';
import { Center as CanonicalCenter } from './Center';
import { Circle as CanonicalCircle, Square as CanonicalSquare } from './Center';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useTheme } from '../theme';
import { ResponsiveValue, selectByBreakpoint } from '../tokens';
import { gradients, GradientName } from '../tokens';
import { coloredShadows } from '../tokens';
import { durations, spacing, SpacingKey } from '../tokens';

// Enable LayoutAnimation for Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

// Stagger animation types
type StaggerAnimation =
  | 'fadeIn'
  | 'fadeInUp'
  | 'fadeInDown'
  | 'fadeInLeft'
  | 'fadeInRight'
  | 'slideInUp'
  | 'slideInDown'
  | 'slideInLeft'
  | 'slideInRight'
  | 'zoomIn'
  | 'scale';

// Gap animation easing
type GapEasing = 'linear' | 'ease' | 'spring' | 'bounce';
type GlowColor = keyof typeof coloredShadows;
type GradientTuple = readonly [string, string, ...string[]];

const SKELETON_FALLBACK_GRADIENT: GradientTuple = ['#E2E8F0', '#F8FAFC', '#E2E8F0'];
const OVERLAY_FALLBACK_GRADIENT: GradientTuple = ['transparent', 'rgba(0,0,0,0.8)'];

const toGradientTuple = (
  colors: readonly string[] | undefined,
  fallback: GradientTuple
): GradientTuple => {
  if (!colors || colors.length < 2) {
    return fallback;
  }

  const first = colors[0];
  const second = colors[1];
  if (typeof first !== 'string' || typeof second !== 'string') {
    return fallback;
  }

  return [first, second, ...colors.slice(2)];
};

export interface FlexProps extends Omit<BoxProps, 'flexDirection'> {
  /** Flex direction */
  direction?: BoxFlexDirection | ResponsiveValue<BoxFlexDirection>;
  /** Shorthand for direction */
  dir?: BoxFlexDirection | ResponsiveValue<BoxFlexDirection>;
  /** Align items (cross-axis) */
  align?: BoxAlignItems | ResponsiveValue<BoxAlignItems>;
  /** Justify content (main-axis) */
  justify?: BoxJustifyContent | ResponsiveValue<BoxJustifyContent>;
  /** Wrap items */
  wrap?: boolean | 'wrap' | 'nowrap' | 'wrap-reverse';
  /** Flex basis */
  basis?: BoxProps['flexBasis'];
  /** Flex grow */
  grow?: BoxProps['flexGrow'];
  /** Flex shrink */
  shrink?: BoxProps['flexShrink'];
  /** Center both axes (shorthand for align="center" justify="center") */
  center?: boolean;
  /** Inline flex (width auto instead of 100%) */
  inline?: boolean;

  // Premium Animation Props
  /** Animate gap changes */
  animateGap?: boolean;
  /** Gap animation duration in ms */
  gapDuration?: number;
  /** Gap animation easing */
  gapEasing?: GapEasing;
  /** Enable stagger entrance animation for children */
  stagger?: boolean;
  /** Stagger animation type */
  staggerAnimation?: StaggerAnimation;
  /** Delay between each child in ms */
  staggerDelay?: number;
  /** Base delay before stagger starts in ms */
  staggerInitialDelay?: number;
  /** Animation duration for each child in ms */
  staggerDuration?: number;
  /** Use spring animation instead of timing */
  staggerSpring?: boolean;
  /** Reverse stagger direction */
  staggerReverse?: boolean;

  children?: React.ReactNode;
}

// ============================================================================
// ANIMATED VIEW
// ============================================================================

const AnimatedView = Reanimated.createAnimatedComponent(View);

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Get entering animation based on type
 */
const getEnteringAnimation = (
  type: StaggerAnimation,
  delay: number,
  duration: number,
  spring: boolean
) => {
  switch (type) {
    case 'fadeIn':
      return FadeIn.delay(delay).duration(duration);
    case 'fadeInUp':
      return FadeInUp.delay(delay).duration(duration).springify().damping(15);
    case 'fadeInDown':
      return FadeInDown.delay(delay).duration(duration).springify().damping(15);
    case 'fadeInLeft':
      return FadeInLeft.delay(delay).duration(duration).springify().damping(15);
    case 'fadeInRight':
      return FadeInRight.delay(delay).duration(duration).springify().damping(15);
    case 'slideInUp':
      return SlideInUp.delay(delay).duration(duration).springify().damping(15);
    case 'slideInDown':
      return SlideInDown.delay(delay).duration(duration).springify().damping(15);
    case 'slideInLeft':
      return SlideInLeft.delay(delay).duration(duration).springify().damping(15);
    case 'slideInRight':
      return SlideInRight.delay(delay).duration(duration).springify().damping(15);
    case 'zoomIn':
      return ZoomIn.delay(delay).duration(duration).springify().damping(15);
    case 'scale':
      return ZoomIn.delay(delay).duration(duration);
    default:
      return FadeIn.delay(delay).duration(duration);
  }
};

// ============================================================================
// STAGGERED CHILD WRAPPER
// ============================================================================

interface StaggeredChildProps {
  children: React.ReactNode;
  index: number;
  animation: StaggerAnimation;
  delay: number;
  duration: number;
  spring: boolean;
  initialDelay: number;
  reversed: boolean;
  totalChildren: number;
}

const StaggeredChild = memo<StaggeredChildProps>(
  ({
    children,
    index,
    animation,
    delay,
    duration,
    spring,
    initialDelay,
    reversed,
    totalChildren,
  }) => {
    const actualIndex = reversed ? totalChildren - 1 - index : index;
    const totalDelay = initialDelay + actualIndex * delay;
    const entering = getEnteringAnimation(animation, totalDelay, duration, spring);

    return (
      <Reanimated.View layout={Layout.springify()}>
        <Reanimated.View entering={entering}>{children}</Reanimated.View>
      </Reanimated.View>
    );
  }
);

StaggeredChild.displayName = 'StaggeredChild';

// ============================================================================
// FLEX COMPONENT
// ============================================================================

/**
 * Flex Component
 *
 * Premium intuitive flex container with clean API and advanced animations.
 *
 * @example
 * ```tsx
 * // Row layout with spacing
 * <Flex direction="row" gap={4} align="center">
 *   <Icon name="star" />
 *   <Text>Rating</Text>
 * </Flex>
 *
 * // Centered content with glass effect
 * <Flex center height={200} glass glow glowColor="purple">
 *   <Text>Centered & Glowing</Text>
 * </Flex>
 *
 * // With stagger animation
 * <Flex direction="column" gap={4} stagger staggerAnimation="fadeInUp">
 *   <Card>Card 1</Card>
 *   <Card>Card 2</Card>
 *   <Card>Card 3</Card>
 * </Flex>
 *
 * // Animated gap changes
 * <Flex gap={isExpanded ? 8 : 2} animateGap gapEasing="spring">
 *   <Box>Item 1</Box>
 *   <Box>Item 2</Box>
 * </Flex>
 *
 * // Responsive direction
 * <Flex direction={{ xs: 'column', md: 'row' }} gap={4}>
 *   <Box flex={1}>Left</Box>
 *   <Box flex={1}>Right</Box>
 * </Flex>
 * ```
 */
export const Flex = memo(
  forwardRef<View, FlexProps>(
    (
      {
        direction,
        dir,
        align,
        justify,
        wrap,
        basis,
        grow,
        shrink,
        center,
        inline,
        // Animation props
        animateGap = false,
        gapDuration = 300,
        gapEasing = 'spring',
        stagger = false,
        staggerAnimation = 'fadeInUp',
        staggerDelay = 50,
        staggerInitialDelay = 0,
        staggerDuration = 400,
        staggerSpring = true,
        staggerReverse = false,
        children,
        gap,
        ...rest
      },
      ref
    ) => {
      const reducedMotion = useReducedMotion();
      const { screenReader } = useAccessibilitySnapshot();
      const shouldAnimateLayout = !reducedMotion && !screenReader;

      // Update animated gap when gap changes
      useEffect(() => {
        if (!animateGap || !shouldAnimateLayout) {
          return;
        }

        LayoutAnimation.configureNext({
          duration: gapDuration || durations.normal,
          create: {
            type: gapEasing === 'spring' || gapEasing === 'bounce' ? 'spring' : 'easeInEaseOut',
            property: 'opacity',
          },
          update: {
            type:
              gapEasing === 'linear'
                ? 'linear'
                : gapEasing === 'spring' || gapEasing === 'bounce'
                  ? 'spring'
                  : 'easeInEaseOut',
            springDamping: gapEasing === 'bounce' ? 0.55 : 0.8,
          },
          delete: {
            type: 'easeInEaseOut',
            property: 'opacity',
          },
        });
      }, [animateGap, gap, gapDuration, gapEasing, shouldAnimateLayout]);

      // Resolve wrap value
      const flexWrap = typeof wrap === 'boolean' ? (wrap ? 'wrap' : 'nowrap') : wrap;

      // Apply center shorthand
      const alignItems = center ? 'center' : align;
      const justifyContent = center ? 'center' : justify;

      // Process children with stagger if enabled
      const processedChildren = useMemo(() => {
        if (!stagger || !shouldAnimateLayout) return children;

        const childArray = Children.toArray(children).filter(Boolean);
        const itemCount = childArray.length;

        return childArray.map((child, index) => (
          <StaggeredChild
            key={`stagger-${isValidElement(child) && child.key != null ? String(child.key) : index}`}
            index={index}
            animation={staggerAnimation}
            delay={staggerDelay}
            duration={staggerDuration}
            spring={staggerSpring}
            initialDelay={staggerInitialDelay}
            reversed={staggerReverse}
            totalChildren={itemCount}
          >
            {child}
          </StaggeredChild>
        ));
      }, [
        children,
        shouldAnimateLayout,
        stagger,
        staggerAnimation,
        staggerDelay,
        staggerDuration,
        staggerSpring,
        staggerInitialDelay,
        staggerReverse,
      ]);

      return (
        <Box
          ref={ref}
          flexDirection={direction || dir}
          alignItems={alignItems}
          justifyContent={justifyContent}
          flexWrap={flexWrap}
          flexBasis={basis}
          flexGrow={grow}
          flexShrink={shrink}
          gap={gap}
          alignSelf={inline ? 'flex-start' : rest.alignSelf}
          {...rest}
        >
          {processedChildren}
        </Box>
      );
    }
  )
);

Flex.displayName = 'Flex';

// ============================================================================
// ROW COMPONENT
// ============================================================================

export interface RowProps extends Omit<FlexProps, 'direction' | 'dir'> {}

/**
 * Row Component
 *
 * Premium horizontal flex container with all Flex features.
 *
 * @example
 * ```tsx
 * // Basic row
 * <Row gap={3} align="center">
 *   <Avatar accessibilityLabel="User avatar" />
 *   <Text>Username</Text>
 *   <Spacer />
 *   <Button>Follow</Button>
 * </Row>
 *
 * // With stagger animation
 * <Row gap={2} stagger staggerAnimation="fadeInLeft">
 *   <Chip>Tag 1</Chip>
 *   <Chip>Tag 2</Chip>
 *   <Chip>Tag 3</Chip>
 * </Row>
 *
 * // Premium with gradient and glow
 * <Row gap={4} p={4} gradient="sunset" glow glowColor="coral" rounded>
 *   <Icon name="star" color="white" />
 *   <Text color="white">Featured</Text>
 * </Row>
 * ```
 */
export const Row = memo(
  forwardRef<View, RowProps>((props, ref) => <Flex ref={ref} direction="row" {...props} />)
);

Row.displayName = 'Row';

// ============================================================================
// COLUMN COMPONENT
// ============================================================================

export interface ColumnProps extends Omit<FlexProps, 'direction' | 'dir'> {}

/**
 * Column Component
 *
 * Premium vertical flex container with all Flex features.
 *
 * @example
 * ```tsx
 * // Basic column
 * <Column gap={4}>
 *   <Text variant="h3">Title</Text>
 *   <Text>Description</Text>
 *   <Button>Action</Button>
 * </Column>
 *
 * // With stagger animation
 * <Column gap={4} stagger staggerAnimation="fadeInUp">
 *   <Card>Animated Card 1</Card>
 *   <Card>Animated Card 2</Card>
 * </Column>
 *
 * // Glassmorphic column
 * <Column gap={4} p={6} glass glassIntensity="medium" rounded>
 *   <Text>Glass Content</Text>
 * </Column>
 * ```
 */
export const Column = memo(
  forwardRef<View, ColumnProps>((props, ref) => <Flex ref={ref} direction="column" {...props} />)
);

Column.displayName = 'Column';

// ============================================================================
// CENTER COMPONENT
// ============================================================================

export interface CenterProps extends Omit<BoxProps, 'alignItems' | 'justifyContent'> {
  /** Only center horizontally */
  horizontal?: boolean;
  /** Only center vertically */
  vertical?: boolean;
  /** Enable pulse animation */
  pulse?: boolean;
  /** Pulse intensity */
  pulseIntensity?: 'subtle' | 'medium' | 'strong';
  /** Pulse speed in ms */
  pulseDuration?: number;
  /** Enable gradient background */
  gradient?: GradientName;
  /** Enable glow effect */
  glow?: boolean;
  /** Glow color */
  glowColor?: GlowColor;
  children?: React.ReactNode;
}

/**
 * Center Component
 *
 * Premium centering component with pulse animation and visual effects.
 *
 * @example
 * ```tsx
 * // Full center
 * <Center flex={1}>
 *   <Text>Centered Content</Text>
 * </Center>
 *
 * // Horizontal only
 * <Center horizontal>
 *   <Button>Centered Button</Button>
 * </Center>
 *
 * // With pulse effect for loading states
 * <Center flex={1} pulse pulseIntensity="medium">
 *   <Icon name="loader" size={48} />
 *   <Text>Loading...</Text>
 * </Center>
 *
 * // Gradient centered hero
 * <Center flex={1} gradient="sunset" glow glowColor="coral">
 *   <Text variant="h1" color="white">Hero Title</Text>
 * </Center>
 * ```
 */
export const Center = memo(
  forwardRef<View, CenterProps>(
    (
      {
        horizontal,
        vertical,
        pulse = false,
        pulseIntensity = 'medium',
        pulseDuration = 1500,
        gradient,
        glow = false,
        glowColor = 'blue',
        children,
        ...rest
      },
      ref
    ) => {
      const reducedMotion = useReducedMotion();
      const { screenReader } = useAccessibilitySnapshot();
      const shouldAnimate = pulse && !reducedMotion && !screenReader;
      const pulseAnim = useSharedValue(1);

      // Pulse animation
      useEffect(() => {
        if (shouldAnimate) {
          const intensityMap = { subtle: 0.03, medium: 0.06, strong: 0.1 };
          const intensity = intensityMap[pulseIntensity];

          pulseAnim.value = withRepeat(
            withSequence(
              withTiming(1 + intensity, {
                duration: pulseDuration / 2,
                easing: Easing.inOut(Easing.ease),
              }),
              withTiming(1, { duration: pulseDuration / 2, easing: Easing.inOut(Easing.ease) })
            ),
            -1,
            false
          );
        } else {
          pulseAnim.value = 1;
        }
        return () => {
          cancelAnimation(pulseAnim);
        };
      }, [pulseAnim, pulseDuration, pulseIntensity, shouldAnimate]);

      const pulseStyle = useAnimatedStyle(() => ({
        transform: [{ scale: pulseAnim.value }],
      }));

      const content = shouldAnimate ? (
        <AnimatedView style={pulseStyle}>{children}</AnimatedView>
      ) : (
        children
      );

      return (
        <CanonicalCenter
          ref={ref}
          horizontalOnly={!vertical && Boolean(horizontal)}
          verticalOnly={!horizontal && Boolean(vertical)}
          gradient={gradient}
          glow={glow}
          glowColor={glowColor}
          {...rest}
        >
          {content}
        </CanonicalCenter>
      );
    }
  )
);

Center.displayName = 'Center';

// ============================================================================
// WRAP COMPONENT
// ============================================================================

export interface WrapProps extends Omit<FlexProps, 'wrap'> {
  /** Gap between items (overrides gap prop) */
  spacing?: number | SpacingKey;
  /** Gap between rows */
  spacingY?: number | SpacingKey;
  /** Gap between columns */
  spacingX?: number | SpacingKey;
  /** Animate items when they appear/reorder */
  animateItems?: boolean;
  /** Item animation type */
  itemAnimation?: 'fade' | 'scale' | 'slideUp';
  children?: React.ReactNode;
}

/**
 * Wrap Component
 *
 * Premium flex container that wraps children into multiple lines with animation.
 *
 * @example
 * ```tsx
 * // Basic wrap
 * <Wrap spacing={3}>
 *   {tags.map(tag => (
 *     <Chip key={tag.id}>{tag.name}</Chip>
 *   ))}
 * </Wrap>
 *
 * // With animation
 * <Wrap spacing={3} animateItems itemAnimation="scale">
 *   {items.map(item => (
 *     <Card key={item.id}>{item.name}</Card>
 *   ))}
 * </Wrap>
 *
 * // Different row/column spacing
 * <Wrap spacingX={4} spacingY={2}>
 *   {items.map(item => (
 *     <Badge key={item.id}>{item.label}</Badge>
 *   ))}
 * </Wrap>
 *
 * // Premium wrap with stagger
 * <Wrap spacing={3} stagger staggerAnimation="zoomIn" staggerDelay={30}>
 *   {skills.map(skill => (
 *     <Chip key={skill} variant="soft">{skill}</Chip>
 *   ))}
 * </Wrap>
 * ```
 */
export const Wrap = memo(
  forwardRef<View, WrapProps>(
    (
      {
        spacing: spacingProp,
        spacingY,
        spacingX,
        direction = 'row',
        animateItems = false,
        itemAnimation = 'fade',
        children,
        ...rest
      },
      ref
    ) => {
      const reducedMotion = useReducedMotion();
      const { screenReader } = useAccessibilitySnapshot();
      const shouldAnimateItems = animateItems && !reducedMotion && !screenReader;
      // Convert spacing to numbers
      const getSpacingValue = (value: number | SpacingKey | undefined): number | undefined => {
        if (value === undefined) return undefined;
        if (typeof value === 'number') return value;
        return spacing[value as SpacingKey];
      };

      const gapValue = getSpacingValue(spacingProp);
      const rowGapValue = getSpacingValue(spacingY);
      const columnGapValue = getSpacingValue(spacingX);

      // Process children with animation if enabled
      const processedChildren = useMemo(() => {
        if (!shouldAnimateItems) return children;

        const getAnimation = () => {
          switch (itemAnimation) {
            case 'scale':
              return ZoomIn.springify().damping(12);
            case 'slideUp':
              return FadeInUp.springify().damping(12);
            case 'fade':
            default:
              return FadeIn.duration(300);
          }
        };

        const childArray = Children.toArray(children).filter(Boolean);
        return childArray.map((child, index) => (
          <Reanimated.View
            key={`wrap-${isValidElement(child) && child.key != null ? String(child.key) : index}`}
            layout={Layout.springify()}
          >
            <Reanimated.View entering={getAnimation()}>{child}</Reanimated.View>
          </Reanimated.View>
        ));
      }, [children, itemAnimation, shouldAnimateItems]);

      return (
        <Flex
          ref={ref}
          direction={direction}
          wrap="wrap"
          gap={gapValue}
          rowGap={rowGapValue}
          columnGap={columnGapValue}
          {...rest}
        >
          {processedChildren}
        </Flex>
      );
    }
  )
);

Wrap.displayName = 'Wrap';

// ============================================================================
// ASPECT RATIO COMPONENT
// ============================================================================

export interface AspectRatioProps extends BoxProps {
  /** Aspect ratio (width / height). E.g., 16/9, 4/3, 1 */
  ratio?: number;
  /** Enable skeleton loading state */
  skeleton?: boolean;
  /** Skeleton shimmer gradient */
  skeletonGradient?: GradientName;
  /** Enable parallax effect on scroll */
  parallax?: boolean;
  /** Parallax intensity (0-1) */
  parallaxIntensity?: number;
  /** Gradient overlay */
  overlay?: GradientName;
  /** Overlay opacity */
  overlayOpacity?: number;
  children?: React.ReactNode;
}

/**
 * AspectRatio Component
 *
 * Premium aspect ratio container with parallax and skeleton loading.
 *
 * @example
 * ```tsx
 * // 16:9 video container
 * <AspectRatio ratio={16/9}>
 *   <Video source={...} />
 * </AspectRatio>
 *
 * // Square container with skeleton
 * <AspectRatio ratio={1} skeleton={isLoading}>
 *   <Image source={...} accessibilityLabel="Preview image" />
 * </AspectRatio>
 *
 * // Hero image with gradient overlay
 * <AspectRatio ratio={16/9} overlay="darkFade" overlayOpacity={0.7}>
 *   <Image source={hero} accessibilityLabel="Hero image" />
 *   <Box absoluteFill center>
 *     <Text variant="h1" color="white">Title</Text>
 *   </Box>
 * </AspectRatio>
 *
 * // Card image with rounded corners
 * <AspectRatio ratio={4/3} rounded overflow="hidden">
 *   <Image source={...} accessibilityLabel="Card image" />
 * </AspectRatio>
 * ```
 */
export const AspectRatio = memo(
  forwardRef<View, AspectRatioProps>(
    (
      {
        ratio = 1,
        skeleton = false,
        skeletonGradient = 'skeleton',
        parallax = false,
        parallaxIntensity = 0.2,
        overlay,
        overlayOpacity = 0.5,
        children,
        ...rest
      },
      ref
    ) => {
      const reducedMotion = useReducedMotion();
      const { screenReader } = useAccessibilitySnapshot();
      const shouldAnimateSkeleton = skeleton && !reducedMotion && !screenReader;
      const shimmerPosition = useSharedValue(0);

      // Shimmer animation for skeleton
      useEffect(() => {
        if (shouldAnimateSkeleton) {
          shimmerPosition.value = withRepeat(
            withTiming(1, { duration: 1500, easing: Easing.linear }),
            -1,
            false
          );
        } else {
          shimmerPosition.value = 0;
        }
        return () => {
          cancelAnimation(shimmerPosition);
        };
      }, [shimmerPosition, shouldAnimateSkeleton]);

      const shimmerStyle = useAnimatedStyle(() => ({
        transform: [
          {
            translateX: interpolate(
              shimmerPosition.value,
              [0, 1],
              shouldAnimateSkeleton ? [-200, 200] : [0, 0]
            ),
          },
        ],
      }));

      // Render skeleton overlay
      const renderSkeleton = () => {
        if (!skeleton) return null;

        const skeletonColors = toGradientTuple(
          gradients[skeletonGradient as keyof typeof gradients],
          SKELETON_FALLBACK_GRADIENT
        );

        return (
          <View
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            pointerEvents="none"
            style={styles.skeletonOverlay}
          >
            <AnimatedView style={[styles.shimmerTrack, shimmerStyle]}>
              <LinearGradient
                colors={skeletonColors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{ flex: 1 }}
              />
            </AnimatedView>
          </View>
        );
      };

      // Render gradient overlay
      const renderOverlay = () => {
        if (!overlay) return null;

        const overlayColors = toGradientTuple(
          gradients[overlay as keyof typeof gradients],
          OVERLAY_FALLBACK_GRADIENT
        );

        return (
          <View
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            pointerEvents="none"
            style={StyleSheet.absoluteFill}
          >
            <LinearGradient
              colors={overlayColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 0, y: 1 }}
              style={{ flex: 1, opacity: overlayOpacity }}
            />
          </View>
        );
      };

      return (
        <CanonicalAspectRatio
          ref={ref}
          value={ratio}
          width="100%"
          backgroundColor="transparent"
          {...(rest as Omit<
            CanonicalAspectRatioProps,
            'children' | 'value' | 'width' | 'backgroundColor'
          >)}
        >
          {children}
          {renderSkeleton()}
          {renderOverlay()}
        </CanonicalAspectRatio>
      );
    }
  )
);

AspectRatio.displayName = 'AspectRatio';

// ============================================================================
// ABSOLUTE COMPONENT (BONUS)
// ============================================================================

export interface AbsoluteProps extends Omit<BoxProps, 'top' | 'right' | 'bottom' | 'left'> {
  /** Position from top */
  top?: BoxProps['top'];
  /** Position from right */
  right?: BoxProps['right'];
  /** Position from bottom */
  bottom?: BoxProps['bottom'];
  /** Position from left */
  left?: BoxProps['left'];
  /** Fill parent */
  fill?: boolean;
  /** Z-index */
  zIndex?: number;
  children?: React.ReactNode;
}

/**
 * Absolute Component
 *
 * Convenience component for absolutely positioned elements.
 *
 * @example
 * ```tsx
 * // Corner badge
 * <Box position="relative">
 *   <Card>Content</Card>
 *   <Absolute top={-8} right={-8}>
 *     <Badge>New</Badge>
 *   </Absolute>
 * </Box>
 *
 * // Full overlay
 * <Box position="relative">
 *   <Image source={...} accessibilityLabel="Overlay background image" />
 *   <Absolute fill bg="rgba(0,0,0,0.5)">
 *     <Center flex={1}>
 *       <Text color="white">Overlay</Text>
 *     </Center>
 *   </Absolute>
 * </Box>
 * ```
 */
export const Absolute = memo(
  forwardRef<View, AbsoluteProps>(
    ({ top, right, bottom, left, fill = false, zIndex, children, ...rest }, ref) => (
      <Box
        ref={ref}
        position="absolute"
        top={fill ? 0 : top}
        right={fill ? 0 : right}
        bottom={fill ? 0 : bottom}
        left={fill ? 0 : left}
        zIndex={zIndex}
        {...rest}
      >
        {children}
      </Box>
    )
  )
);

Absolute.displayName = 'Absolute';

// ============================================================================
// CIRCLE COMPONENT (BONUS)
// ============================================================================

export interface CircleProps extends Omit<BoxProps, 'borderRadius'> {
  /** Circle size (diameter) */
  size: number;
  children?: React.ReactNode;
}

/**
 * Circle Component
 *
 * Convenience component for circular containers.
 *
 * @example
 * ```tsx
 * // Avatar circle
 * <Circle size={48} bg="primary.main">
 *   <Text color="white">AB</Text>
 * </Circle>
 *
 * // Icon circle with glow
 * <Circle size={64} gradient="sunset" glow glowColor="coral">
 *   <Icon name="star" color="white" size={24} />
 * </Circle>
 * ```
 */
export const Circle = memo(
  forwardRef<View, CircleProps>(({ size, children, ...rest }, ref) => (
    <CanonicalCircle ref={ref} size={size} {...rest}>
      {children}
    </CanonicalCircle>
  ))
);

Circle.displayName = 'Circle';

// ============================================================================
// SQUARE COMPONENT (BONUS)
// ============================================================================

export interface SquareProps extends BoxProps {
  /** Square size */
  size: number;
  children?: React.ReactNode;
}

/**
 * Square Component
 *
 * Convenience component for square containers.
 *
 * @example
 * ```tsx
 * // Icon square
 * <Square size={48} bg="surface.secondary" rounded>
 *   <Icon name="settings" />
 * </Square>
 *
 * // Grid item
 * <Square size={100} glass>
 *   <Text>Grid Item</Text>
 * </Square>
 * ```
 */
export const Square = memo(
  forwardRef<View, SquareProps>(({ size, children, ...rest }, ref) => (
    <CanonicalSquare ref={ref} size={size} {...rest}>
      {children}
    </CanonicalSquare>
  ))
);

Square.displayName = 'Square';

const styles = StyleSheet.create({
  skeletonOverlay: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  shimmerTrack: {
    flex: 1,
    width: '200%',
  },
});

// ============================================================================
// EXPORTS
// ============================================================================

export default Flex;
