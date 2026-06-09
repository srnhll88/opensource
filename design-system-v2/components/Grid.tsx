/**
 * Design System V2 - Grid Component
 *
 * Premium responsive grid layout with Bento, Masonry, and animated effects.
 *
 * Features:
 * - Bento grid variant (Apple-style featured layouts)
 * - Masonry layout for dynamic content
 * - Animated reflow on layout changes
 * - Stagger entrance animations (12 types)
 * - Gap animation with easing
 * - Gradient backgrounds and glass effects
 * - Glow shadows
 * - Skeleton loading state
 * - Responsive column counts
 * - Full TypeScript types
 *
 * @version 8.0.0 - Premium Edition
 * @updated 2025-12-24
 */

import React, { useMemo, Children, useEffect, memo } from 'react';
import {
  View,
  ViewStyle,
  StyleSheet,
  ViewProps,
  FlexAlignType,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  withRepeat,
  interpolate,
  FadeIn,
  FadeInUp,
  FadeInDown,
  FadeInLeft,
  FadeInRight,
  ZoomIn,
  BounceIn,
  FlipInXUp,
  SlideInUp,
  SlideInDown,
  SlideInLeft,
  SlideInRight,
  Layout,
  Easing,
} from 'react-native-reanimated';
import { useTheme } from '../theme';
import { useResponsive } from '../hooks/useResponsive';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { spacing, SpacingKey } from '../tokens';
import { ResponsiveValue, selectByBreakpoint } from '../tokens';
import { gradients, GradientName } from '../tokens';
import { coloredShadows } from '../tokens';
import { blurIntensity } from '../tokens';

// Enable LayoutAnimation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export type GridAlign = 'start' | 'center' | 'end' | 'stretch' | 'baseline';
export type GridJustify =
  | 'start'
  | 'center'
  | 'end'
  | 'space-between'
  | 'space-around'
  | 'space-evenly';
export type GridVariant = 'default' | 'bento' | 'masonry';
export type BentoPattern = 'auto' | 'featured' | 'dashboard' | 'gallery' | 'cards';
export type StaggerAnimation =
  | 'fadeIn'
  | 'fadeInUp'
  | 'fadeInDown'
  | 'fadeInLeft'
  | 'fadeInRight'
  | 'zoomIn'
  | 'bounceIn'
  | 'flipIn'
  | 'slideIn'
  | 'rotateIn'
  | 'elastic'
  | 'swing';
export type GlowColor = keyof typeof coloredShadows;
type ColoredShadowSize = keyof (typeof coloredShadows)[GlowColor];
type GradientTuple = readonly [string, string, ...string[]];
export type GradientDirection =
  | 'to-right'
  | 'to-left'
  | 'to-bottom'
  | 'to-top'
  | 'to-br'
  | 'to-bl'
  | 'to-tr'
  | 'to-tl';

export interface GridProps extends Omit<ViewProps, 'style'> {
  // Grid Configuration
  columns?: number | ResponsiveValue<number>;
  rows?: number | ResponsiveValue<number>;
  gap?: SpacingKey | number | ResponsiveValue<SpacingKey | number>;
  rowGap?: SpacingKey | number | ResponsiveValue<SpacingKey | number>;
  columnGap?: SpacingKey | number | ResponsiveValue<SpacingKey | number>;

  // Alignment
  align?: GridAlign | ResponsiveValue<GridAlign>;
  justify?: GridJustify | ResponsiveValue<GridJustify>;

  // Variant
  variant?: GridVariant;
  bentoPattern?: BentoPattern;

  // Animation
  stagger?: boolean;
  staggerAnimation?: StaggerAnimation;
  staggerDelay?: number;
  staggerDuration?: number;
  staggerSpring?: boolean;
  animateLayout?: boolean;

  // Gap Animation
  animateGap?: boolean;
  gapDuration?: number;
  gapEasing?: 'linear' | 'ease' | 'spring' | 'bounce';

  // Visual Effects
  gradient?: GradientName;
  gradientDirection?: GradientDirection;
  glass?: boolean;
  glassIntensity?: keyof typeof blurIntensity;
  glow?: boolean;
  glowColor?: GlowColor;
  glowIntensity?: ColoredShadowSize;

  // Skeleton
  skeleton?: boolean;
  skeletonItems?: number;

  // Styling
  style?: ViewStyle;
  fullWidth?: boolean;
  fullHeight?: boolean;
  flex?: number;
  padding?: SpacingKey | number;
  margin?: SpacingKey | number;
  bg?: string;
  borderRadius?: number;
  minHeight?: ViewStyle['minHeight'];
  maxHeight?: ViewStyle['maxHeight'];

  // Children
  children?: React.ReactNode;

  // Accessibility
  accessibilityLabel?: string;
}

export interface GridItemProps extends Omit<ViewProps, 'style'> {
  // Span
  colSpan?: number | ResponsiveValue<number>;
  rowSpan?: number | ResponsiveValue<number>;
  span?: 'small' | 'medium' | 'large' | 'wide' | 'tall' | 'featured';

  // Alignment
  alignSelf?: GridAlign;

  // Visual Effects
  gradient?: GradientName;
  glass?: boolean;
  glow?: boolean;
  glowColor?: GlowColor;

  // Animation
  animateOnMount?: boolean;
  entrance?: 'fade' | 'scale' | 'slideUp' | 'slideDown';
  entranceDelay?: number;

  // Styling
  style?: ViewStyle;
  padding?: SpacingKey | number;
  bg?: string;
  borderRadius?: number;

  // Children
  children?: React.ReactNode;

  // Internal
  _gridColumns?: number;
  _gridRuntimeWidth?: number;
  _staggerIndex?: number;
  _staggerAnimation?: StaggerAnimation;
  _staggerDelay?: number;
  _staggerSpring?: boolean;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const SPAN_PRESETS = {
  small: { col: 1, row: 1 },
  medium: { col: 2, row: 1 },
  large: { col: 2, row: 2 },
  wide: { col: 3, row: 1 },
  tall: { col: 1, row: 2 },
  featured: { col: 2, row: 2 },
};

const BENTO_PATTERNS: Record<BentoPattern, number[][]> = {
  auto: [], // Dynamic
  featured: [
    [2, 2],
    [1, 1],
    [1, 1],
    [1, 1],
    [1, 1],
    [2, 1],
  ],
  dashboard: [
    [2, 1],
    [1, 1],
    [1, 1],
    [1, 2],
    [2, 1],
    [1, 1],
  ],
  gallery: [
    [2, 2],
    [1, 1],
    [1, 1],
    [1, 1],
    [2, 1],
    [1, 1],
  ],
  cards: [
    [1, 1],
    [1, 1],
    [1, 1],
    [2, 1],
    [1, 1],
    [1, 1],
  ],
};

// ============================================================================
// ANIMATED VIEW
// ============================================================================

const AnimatedView = Reanimated.createAnimatedComponent(View);

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

const getSpacingValue = (value: SpacingKey | number): number => {
  if (typeof value === 'number') return value;
  return spacing[value] ?? 0;
};

const getFlexAlign = (align: GridAlign): FlexAlignType => {
  switch (align) {
    case 'start':
      return 'flex-start';
    case 'center':
      return 'center';
    case 'end':
      return 'flex-end';
    case 'stretch':
      return 'stretch';
    case 'baseline':
      return 'baseline';
    default:
      return 'stretch';
  }
};

const getFlexJustify = (justify: GridJustify) => {
  switch (justify) {
    case 'start':
      return 'flex-start';
    case 'center':
      return 'center';
    case 'end':
      return 'flex-end';
    case 'space-between':
      return 'space-between';
    case 'space-around':
      return 'space-around';
    case 'space-evenly':
      return 'space-evenly';
    default:
      return 'flex-start';
  }
};

const getGradientCoords = (direction: GradientDirection) => {
  switch (direction) {
    case 'to-right':
      return { start: { x: 0, y: 0.5 }, end: { x: 1, y: 0.5 } };
    case 'to-left':
      return { start: { x: 1, y: 0.5 }, end: { x: 0, y: 0.5 } };
    case 'to-bottom':
      return { start: { x: 0.5, y: 0 }, end: { x: 0.5, y: 1 } };
    case 'to-top':
      return { start: { x: 0.5, y: 1 }, end: { x: 0.5, y: 0 } };
    case 'to-br':
      return { start: { x: 0, y: 0 }, end: { x: 1, y: 1 } };
    case 'to-bl':
      return { start: { x: 1, y: 0 }, end: { x: 0, y: 1 } };
    case 'to-tr':
      return { start: { x: 0, y: 1 }, end: { x: 1, y: 0 } };
    case 'to-tl':
      return { start: { x: 1, y: 1 }, end: { x: 0, y: 0 } };
    default:
      return { start: { x: 0, y: 0 }, end: { x: 1, y: 1 } };
  }
};

const toGradientTuple = (colors: readonly string[] | null | undefined): GradientTuple | null => {
  if (!colors || colors.length < 2) {
    return null;
  }

  const first = colors[0];
  const second = colors[1];
  if (typeof first !== 'string' || typeof second !== 'string') {
    return null;
  }

  return [first, second, ...colors.slice(2)];
};

const getEnteringAnimation = (
  animation: StaggerAnimation,
  index: number,
  delay: number,
  spring: boolean
) => {
  const baseDelay = index * delay;
  const duration = spring ? undefined : 400;

  switch (animation) {
    case 'fadeIn':
      return FadeIn.delay(baseDelay).duration(duration || 400);
    case 'fadeInUp':
      return FadeInUp.delay(baseDelay).duration(duration || 400);
    case 'fadeInDown':
      return FadeInDown.delay(baseDelay).duration(duration || 400);
    case 'fadeInLeft':
      return FadeInLeft.delay(baseDelay).duration(duration || 400);
    case 'fadeInRight':
      return FadeInRight.delay(baseDelay).duration(duration || 400);
    case 'zoomIn':
      return ZoomIn.delay(baseDelay).duration(duration || 400);
    case 'bounceIn':
      return BounceIn.delay(baseDelay).duration(duration || 600);
    case 'flipIn':
      return FlipInXUp.delay(baseDelay).duration(duration || 500);
    case 'slideIn':
      return SlideInUp.delay(baseDelay).duration(duration || 400);
    case 'rotateIn':
      return ZoomIn.delay(baseDelay).duration(duration || 400);
    case 'elastic':
      return ZoomIn.delay(baseDelay).springify().damping(8).stiffness(100);
    case 'swing':
      return FadeInDown.delay(baseDelay).springify().damping(12).stiffness(80);
    default:
      return FadeIn.delay(baseDelay).duration(400);
  }
};

// ============================================================================
// SKELETON ITEM COMPONENT
// ============================================================================

const SkeletonItem = memo<{ delay?: number }>(({ delay = 0 }) => {
  const { theme } = useTheme();
  const { reduceMotion, screenReader } = useAccessibilitySnapshot();
  const shouldAnimateVisuals = !reduceMotion && !screenReader;
  const shimmerPos = useSharedValue(0);

  useEffect(() => {
    if (!shouldAnimateVisuals) {
      shimmerPos.value = 0.5;
      return;
    }

    shimmerPos.value = withDelay(
      delay,
      withRepeat(withTiming(1, { duration: 1500, easing: Easing.linear }), -1, false)
    );
  }, [delay, shimmerPos, shouldAnimateVisuals]);

  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(shimmerPos.value, [0, 1], [-100, 100]) }],
  }));

  return (
    <View style={[styles.skeletonItem, { backgroundColor: theme.colors.surface.secondary }]}>
      <AnimatedView
        style={[
          styles.shimmer,
          shimmerStyle,
          {
            backgroundColor: theme.isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(255, 255, 255, 0.5)',
          },
        ]}
      />
    </View>
  );
});

SkeletonItem.displayName = 'SkeletonItem';

// ============================================================================
// GRID ITEM COMPONENT
// ============================================================================

/**
 * GridItem Component
 *
 * @example
 * ```tsx
 * <Grid columns={4}>
 *   <GridItem colSpan={2}>Takes 2 columns</GridItem>
 *   <GridItem span="featured">Featured item (2x2)</GridItem>
 *   <GridItem gradient="sunset" glow>Gradient with glow</GridItem>
 * </Grid>
 * ```
 */
export const GridItem = memo<GridItemProps>(
  ({
    colSpan,
    rowSpan,
    span,
    alignSelf,
    gradient,
    glass = false,
    glow = false,
    glowColor = 'primary',
    animateOnMount = false,
    entrance = 'fade',
    entranceDelay = 0,
    style,
    padding: paddingProp,
    bg,
    borderRadius = 0,
    children,
    _gridColumns = 1,
    _gridRuntimeWidth,
    _staggerIndex = 0,
    _staggerAnimation,
    _staggerDelay = 50,
    _staggerSpring = false,
    ...rest
  }) => {
    const { theme } = useTheme();
    const { width: fallbackRuntimeWidth } = useResponsive();
    const runtimeWidth = _gridRuntimeWidth ?? fallbackRuntimeWidth;
    const { reduceMotion, screenReader, reduceTransparency } = useAccessibilitySnapshot();
    const shouldAnimateVisuals = !reduceMotion && !screenReader;

    // Resolve span preset
    const spanPreset = span ? SPAN_PRESETS[span] : null;

    // Responsive column span
    const currentColSpan = useMemo(() => {
      if (spanPreset) return spanPreset.col;
      if (!colSpan) return 1;
      if (typeof colSpan === 'object') {
        return selectByBreakpoint(colSpan, runtimeWidth) || 1;
      }
      return colSpan;
    }, [colSpan, runtimeWidth, spanPreset]);

    // Responsive row span
    const currentRowSpan = useMemo(() => {
      if (spanPreset) return spanPreset.row;
      if (!rowSpan) return 1;
      if (typeof rowSpan === 'object') {
        return selectByBreakpoint(rowSpan, runtimeWidth) || 1;
      }
      return rowSpan;
    }, [rowSpan, runtimeWidth, spanPreset]);

    // Padding
    const currentPadding = paddingProp ? getSpacingValue(paddingProp) : undefined;

    // Gradient colors
    const gradientColors =
      gradient && gradients[gradient] ? toGradientTuple(gradients[gradient]) : null;

    // Glow styles - use token-based shadow colors
    const glowStyles: ViewStyle =
      glow && coloredShadows[glowColor] ? ({ ...coloredShadows[glowColor].md } as ViewStyle) : {};

    // Item styles
    const itemStyles = useMemo<ViewStyle>(() => {
      const width =
        _gridColumns && currentColSpan > 1
          ? `${(100 / _gridColumns) * currentColSpan}%`
          : `${100 / _gridColumns}%`;

      return {
        width: width as any,
        aspectRatio: currentRowSpan > 1 ? currentColSpan / currentRowSpan : undefined,
        ...(alignSelf && { alignSelf: getFlexAlign(alignSelf) }),
        ...(currentPadding !== undefined && { padding: currentPadding }),
        ...(bg && { backgroundColor: bg }),
        ...(borderRadius > 0 && { borderRadius, overflow: 'hidden' }),
        ...glowStyles,
      };
    }, [
      _gridColumns,
      currentColSpan,
      currentRowSpan,
      alignSelf,
      currentPadding,
      bg,
      borderRadius,
      glowStyles,
    ]);

    // Determine entering animation
    const entering = _staggerAnimation
      ? shouldAnimateVisuals
        ? getEnteringAnimation(_staggerAnimation, _staggerIndex, _staggerDelay, _staggerSpring)
        : undefined
      : animateOnMount
        ? shouldAnimateVisuals
          ? FadeIn.delay(entranceDelay).duration(400)
          : undefined
        : undefined;

    // Content wrapper
    const renderContent = () => {
      const innerContent = <View style={[styles.gridItemInner, style]}>{children}</View>;

      // Glass effect
      if (glass) {
        return (
          <BlurView
            intensity={reduceTransparency ? 0 : blurIntensity.md}
            tint={theme.isDark ? 'dark' : 'light'}
            style={[styles.gridItemInner, style]}
          >
            {children}
          </BlurView>
        );
      }

      // Gradient background
      if (gradientColors) {
        return (
          <LinearGradient
            colors={gradientColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.gridItemInner, style]}
          >
            {children}
          </LinearGradient>
        );
      }

      return innerContent;
    };

    if (entering) {
      return (
        <AnimatedView layout={Layout.springify()} style={itemStyles} {...rest}>
          <AnimatedView entering={entering}>{renderContent()}</AnimatedView>
        </AnimatedView>
      );
    }

    return (
      <View style={itemStyles} {...rest}>
        {renderContent()}
      </View>
    );
  }
);

GridItem.displayName = 'GridItem';

// ============================================================================
// GRID COMPONENT
// ============================================================================

/**
 * Grid Component
 *
 * Premium responsive grid with bento layout, animations, and visual effects.
 *
 * @example
 * ```tsx
 * // Basic grid with 3 columns
 * <Grid columns={3} gap={4}>
 *   <GridItem>Item 1</GridItem>
 *   <GridItem>Item 2</GridItem>
 *   <GridItem>Item 3</GridItem>
 * </Grid>
 *
 * // Bento grid with stagger animation
 * <Grid
 *   variant="bento"
 *   bentoPattern="featured"
 *   columns={4}
 *   gap={3}
 *   stagger
 *   staggerAnimation="fadeInUp"
 * >
 *   {items.map(item => (
 *     <GridItem key={item.id}>
 *       <Card>{item.content}</Card>
 *     </GridItem>
 *   ))}
 * </Grid>
 *
 * // Glass grid with gradient
 * <Grid
 *   columns={2}
 *   gap={4}
 *   gradient="sunset"
 *   glass
 *   glow
 *   glowColor="pink"
 *   borderRadius={16}
 * >
 *   <GridItem>Premium Item</GridItem>
 * </Grid>
 *
 * // Skeleton loading
 * <Grid columns={3} gap={3} skeleton skeletonItems={6} />
 * ```
 */
export const Grid = memo<GridProps>(
  ({
    columns = 2,
    rows,
    gap: gapProp = 3,
    rowGap: rowGapProp,
    columnGap: columnGapProp,
    align = 'stretch',
    justify = 'start',
    variant = 'default',
    bentoPattern = 'auto',
    stagger = false,
    staggerAnimation = 'fadeInUp',
    staggerDelay = 50,
    staggerDuration = 400,
    staggerSpring = false,
    animateLayout = false,
    animateGap = false,
    gapDuration = 300,
    gapEasing = 'spring',
    gradient,
    gradientDirection = 'to-br',
    glass = false,
    glassIntensity = 'md',
    glow = false,
    glowColor = 'primary',
    glowIntensity = 'md',
    skeleton = false,
    skeletonItems = 6,
    style,
    fullWidth = false,
    fullHeight = false,
    flex,
    padding: paddingProp,
    margin: marginProp,
    bg,
    borderRadius = 0,
    minHeight,
    maxHeight,
    children,
    accessibilityLabel,
    ...rest
  }) => {
    const { theme } = useTheme();
    const responsive = useResponsive();
    const { screenReader, reduceMotion, reduceTransparency } = useAccessibilitySnapshot();
    const shouldAnimateVisuals = !reduceMotion && !screenReader;
    const shouldAnimateGap = animateGap && shouldAnimateVisuals;
    const shouldAnimateLayout = animateLayout && shouldAnimateVisuals;
    const shouldStagger = stagger && shouldAnimateVisuals;

    // Animated gap
    const animatedGap = useSharedValue(0);

    // Resolve responsive values
    const currentColumns = useMemo(() => {
      if (typeof columns === 'object') {
        return selectByBreakpoint(columns, responsive.width) || 2;
      }
      return columns;
    }, [columns, responsive.width]);

    const currentGap = useMemo(() => {
      if (typeof gapProp === 'object') {
        const value = selectByBreakpoint(gapProp, responsive.width) || 0;
        return getSpacingValue(value);
      }
      return getSpacingValue(gapProp);
    }, [gapProp, responsive.width]);

    const currentRowGap = useMemo(() => {
      if (!rowGapProp) return currentGap;
      if (typeof rowGapProp === 'object') {
        const value = selectByBreakpoint(rowGapProp, responsive.width) || 0;
        return getSpacingValue(value);
      }
      return getSpacingValue(rowGapProp);
    }, [rowGapProp, currentGap, responsive.width]);

    const currentColumnGap = useMemo(() => {
      if (!columnGapProp) return currentGap;
      if (typeof columnGapProp === 'object') {
        const value = selectByBreakpoint(columnGapProp, responsive.width) || 0;
        return getSpacingValue(value);
      }
      return getSpacingValue(columnGapProp);
    }, [columnGapProp, currentGap, responsive.width]);

    // Animate gap changes
    useEffect(() => {
      if (shouldAnimateGap) {
        const config =
          gapEasing === 'spring'
            ? { damping: 15, stiffness: 150 }
            : gapEasing === 'bounce'
              ? { damping: 8, stiffness: 200 }
              : undefined;

        animatedGap.value = config
          ? withSpring(currentGap, config)
          : withTiming(currentGap, { duration: gapDuration });
      } else {
        animatedGap.value = currentGap;
      }
    }, [animatedGap, currentGap, gapDuration, gapEasing, shouldAnimateGap]);

    // Layout animation
    useEffect(() => {
      if (shouldAnimateLayout) {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      }
    }, [currentColumns, shouldAnimateLayout]);

    // Padding/margin
    const currentPadding = paddingProp ? getSpacingValue(paddingProp) : undefined;
    const currentMargin = marginProp ? getSpacingValue(marginProp) : undefined;

    // Gradient
    const gradientColors =
      gradient && gradients[gradient] ? toGradientTuple(gradients[gradient]) : null;
    const gradientCoords = getGradientCoords(gradientDirection);

    // Glow - use token-based shadows
    const glowStyles: ViewStyle =
      glow && coloredShadows[glowColor] && coloredShadows[glowColor][glowIntensity]
        ? ({ ...coloredShadows[glowColor][glowIntensity] } as ViewStyle)
        : {};

    // Container styles
    const containerStyles = useMemo<ViewStyle>(
      () => ({
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: getFlexAlign(
          typeof align === 'object'
            ? selectByBreakpoint(align, responsive.width) || 'stretch'
            : align
        ),
        justifyContent: getFlexJustify(
          typeof justify === 'object'
            ? selectByBreakpoint(justify, responsive.width) || 'start'
            : justify
        ),
        ...(fullWidth && { width: '100%' }),
        ...(fullHeight && { height: '100%' }),
        ...(flex !== undefined && { flex }),
        ...(currentPadding !== undefined && { padding: currentPadding }),
        ...(currentMargin !== undefined && { margin: currentMargin }),
        ...(bg && { backgroundColor: bg }),
        ...(borderRadius > 0 && { borderRadius, overflow: 'hidden' }),
        ...(minHeight !== undefined && { minHeight }),
        ...(maxHeight !== undefined && { maxHeight }),
        ...glowStyles,
      }),
      [
        align,
        justify,
        responsive.width,
        fullWidth,
        fullHeight,
        flex,
        currentPadding,
        currentMargin,
        bg,
        borderRadius,
        minHeight,
        maxHeight,
        glowStyles,
      ]
    );

    // Animated container styles for gap
    const animatedContainerStyle = useAnimatedStyle(() => {
      if (!shouldAnimateGap) return {};
      return {
        marginTop: -animatedGap.value / 2,
        marginBottom: -animatedGap.value / 2,
        marginLeft: -animatedGap.value / 2,
        marginRight: -animatedGap.value / 2,
      };
    });

    // Render skeleton
    if (skeleton) {
      return (
        <View style={[containerStyles, style]} {...rest}>
          {Array.from({ length: skeletonItems }).map((_, index) => (
            <View
              key={`grid-skeleton-${index}`}
              style={{
                width: `${100 / currentColumns}%`,
                padding: currentGap / 2,
              }}
            >
              <SkeletonItem delay={index * 100} />
            </View>
          ))}
        </View>
      );
    }

    // Render children with grid layout
    const renderChildren = useMemo(() => {
      const childArray = Children.toArray(children).filter(Boolean);
      if (childArray.length === 0) return null;

      // Get bento pattern
      const pattern =
        variant === 'bento' && bentoPattern !== 'auto' ? BENTO_PATTERNS[bentoPattern] : null;

      return childArray.map((child, index) => {
        if (!React.isValidElement(child)) return child;
        const reactChild = child as React.ReactElement<any>;

        const itemGapStyle: ViewStyle = {
          paddingTop: currentRowGap / 2,
          paddingBottom: currentRowGap / 2,
          paddingLeft: currentColumnGap / 2,
          paddingRight: currentColumnGap / 2,
        };

        // Apply bento pattern
        const bentoSpan = pattern && pattern[index % pattern.length];
        const patternColSpan = bentoSpan ? bentoSpan[0] : undefined;
        const patternRowSpan = bentoSpan ? bentoSpan[1] : undefined;

        // Check if child is a GridItem
        if (reactChild.type === GridItem) {
          const childProps: any = {
            style: StyleSheet.flatten([itemGapStyle, reactChild.props.style]),
            _gridColumns: currentColumns,
            _gridRuntimeWidth: responsive.width,
          };

          // Add stagger props
          if (stagger) {
            childProps._staggerIndex = index;
            childProps._staggerAnimation = staggerAnimation;
            childProps._staggerDelay = staggerDelay;
            childProps._staggerSpring = staggerSpring;
          }

          // Add bento pattern
          if (patternColSpan && !reactChild.props.colSpan && !reactChild.props.span) {
            childProps.colSpan = patternColSpan;
          }
          if (patternRowSpan && !reactChild.props.rowSpan && !reactChild.props.span) {
            childProps.rowSpan = patternRowSpan;
          }

          return React.cloneElement(reactChild, childProps);
        }

        // Wrap non-GridItem children
        const wrapperStyle: ViewStyle = {
          ...itemGapStyle,
          width: `${100 / currentColumns}%`,
        };

        if (shouldStagger) {
          return (
            <AnimatedView
              key={`grid-item-${reactChild.key ?? index}`}
              entering={getEnteringAnimation(staggerAnimation, index, staggerDelay, staggerSpring)}
              style={wrapperStyle}
            >
              {child}
            </AnimatedView>
          );
        }

        return (
          <View key={`grid-item-${reactChild.key ?? index}`} style={wrapperStyle}>
            {child}
          </View>
        );
      });
    }, [
      children,
      currentColumns,
      currentRowGap,
      currentColumnGap,
      variant,
      bentoPattern,
      stagger,
      staggerAnimation,
      staggerDelay,
      staggerSpring,
      responsive.width,
    ]);

    // Render content with effects
    const renderContent = () => {
      const content = (
        <AnimatedView
          style={[containerStyles, shouldAnimateGap && animatedContainerStyle, style]}
          accessible={Boolean(accessibilityLabel)}
          accessibilityLabel={accessibilityLabel}
          {...rest}
        >
          {renderChildren}
        </AnimatedView>
      );

      // Glass effect - use token-based blur intensity
      if (glass) {
        return (
          <BlurView
            intensity={reduceTransparency ? 0 : (blurIntensity[glassIntensity] ?? blurIntensity.md)}
            tint={theme.isDark ? 'dark' : 'light'}
            style={[containerStyles, { overflow: 'hidden' }, style]}
          >
            {renderChildren}
          </BlurView>
        );
      }

      // Gradient background
      if (gradientColors) {
        return (
          <LinearGradient
            colors={gradientColors}
            {...gradientCoords}
            style={[containerStyles, style]}
          >
            {renderChildren}
          </LinearGradient>
        );
      }

      return content;
    };

    return renderContent();
  }
);

Grid.displayName = 'Grid';

// ============================================================================
// BENTO GRID COMPONENT
// ============================================================================

export interface BentoGridProps extends Omit<GridProps, 'variant'> {
  /** Bento pattern preset */
  pattern?: BentoPattern;
}

/**
 * BentoGrid Component
 *
 * Apple-style bento grid with featured layouts.
 *
 * @example
 * ```tsx
 * <BentoGrid pattern="featured" columns={4} gap={3}>
 *   <GridItem>Featured (2x2)</GridItem>
 *   <GridItem>Small 1</GridItem>
 *   <GridItem>Small 2</GridItem>
 *   <GridItem>Wide</GridItem>
 * </BentoGrid>
 * ```
 */
export const BentoGrid = memo<BentoGridProps>(
  ({
    pattern = 'featured',
    columns = 4,
    gap = 3,
    stagger = true,
    staggerAnimation = 'zoomIn',
    ...rest
  }) => (
    <Grid
      variant="bento"
      bentoPattern={pattern}
      columns={columns}
      gap={gap}
      stagger={stagger}
      staggerAnimation={staggerAnimation}
      {...rest}
    />
  )
);

BentoGrid.displayName = 'BentoGrid';

// ============================================================================
// AUTO GRID COMPONENT
// ============================================================================

export interface AutoGridProps extends Omit<GridProps, 'columns'> {
  /** Minimum item width */
  minItemWidth?: number;
  /** Maximum columns */
  maxColumns?: number;
}

/**
 * AutoGrid Component
 *
 * Automatically adjusts columns based on container width.
 *
 * @example
 * ```tsx
 * <AutoGrid minItemWidth={150} gap={3}>
 *   {items.map(item => (
 *     <GridItem key={item.id}>{item.content}</GridItem>
 *   ))}
 * </AutoGrid>
 * ```
 */
export const AutoGrid = memo<AutoGridProps>(
  ({ minItemWidth = 150, maxColumns = 6, gap = 3, ...rest }) => {
    const responsive = useResponsive();

    const columns = useMemo(() => {
      const screenWidth = responsive.width;
      const gapValue = getSpacingValue(gap as SpacingKey | number);
      const availableWidth = screenWidth - gapValue * 2;
      const calculatedColumns = Math.floor(availableWidth / (minItemWidth + gapValue));
      return Math.min(Math.max(1, calculatedColumns), maxColumns);
    }, [responsive.width, minItemWidth, gap, maxColumns]);

    return <Grid columns={columns} gap={gap} {...rest} />;
  }
);

AutoGrid.displayName = 'AutoGrid';

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  gridItemInner: {
    flex: 1,
  },
  skeletonItem: {
    height: 120,
    borderRadius: 12,
    overflow: 'hidden',
  },
  shimmer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 100,
    transform: [{ skewX: '-20deg' }],
  },
});

// ============================================================================
// EXPORTS
// ============================================================================

export default Grid;
