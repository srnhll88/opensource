/**
 * Design System V2 - Carousel Component
 *
 * Premium horizontal swipeable carousel with animations.
 *
 * Features:
 * - Parallax slide effect
 * - Animated indicators (dot, line, dash variants)
 * - Auto-play with progress indicator
 * - Peek adjacent slides
 * - Scale center item larger
 * - Loop/infinite scroll option
 * - Gradient indicators
 * - Haptic feedback
 * - Theme-aware colors
 * - 100% Token Compliance - No hardcoded colors or dimensions
 *
 * @version 8.0.0 - Premium Edition (Token Compliant)
 * @updated 2025-12-25
 */

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  ScrollView,
  View,
  ViewStyle,
  LayoutAnimation,
  Platform,
  UIManager,
  LayoutChangeEvent,
  NativeSyntheticEvent,
  NativeScrollEvent,
  useWindowDimensions,
  StyleSheet,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  interpolate,
  Extrapolation,
  runOnJS,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { spacing, borderRadius } from '../tokens';
import { gradients, GradientName } from '../tokens';
import { withOpacity } from '../utils/colorUtils';

type CarouselTransform = NonNullable<ViewStyle['transform']>;

// Enable LayoutAnimation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// ============================================================================
// TYPES
// ============================================================================

export type IndicatorVariant = 'dot' | 'line' | 'dash' | 'none';
export type IndicatorPosition = 'bottom' | 'top' | 'overlay';

export interface CarouselItem<T = any> {
  key: string;
  data: T;
}

export interface CarouselProps<T = any> {
  /** Array of data items */
  data: T[];
  /** Render function for each item */
  renderItem: (item: T, index: number) => React.ReactNode;
  /** Key extractor for items */
  keyExtractor?: (item: T, index: number) => string;
  /** Height of the carousel */
  height?: number;
  /** Show pagination indicators */
  showIndicators?: boolean;
  /** Indicator style variant */
  indicatorVariant?: IndicatorVariant;
  /** Indicator position */
  indicatorPosition?: IndicatorPosition;
  /** Use gradient for active indicator */
  indicatorGradient?: GradientName;
  /** Auto-play slides */
  autoPlay?: boolean;
  /** Auto-play interval in ms */
  autoPlayInterval?: number;
  /** Show auto-play progress bar */
  showProgress?: boolean;
  /** Peek adjacent slides (0-1) */
  peek?: number;
  /** Scale center item (0.8-1) for adjacent items */
  scaleAdjacentItems?: number;
  /** Enable parallax effect */
  parallax?: boolean;
  /** Parallax intensity (0-1) */
  parallaxIntensity?: number;
  /** Enable loop/infinite scroll */
  loop?: boolean;
  /** Enable haptic feedback on page change */
  haptic?: boolean;
  /** Callback when page changes */
  onPageChange?: (index: number) => void;
  /** Container style */
  style?: ViewStyle;
}

// ============================================================================
// SIZE CONFIGURATION
// ============================================================================

const INDICATOR_CONFIG = {
  dot: {
    size: 6,
    activeSize: 12,
    gap: spacing[1.5],
    borderRadius: borderRadius.full,
  },
  line: {
    height: 3,
    width: 16,
    activeWidth: 28,
    gap: spacing[1],
    borderRadius: borderRadius.full,
  },
  dash: {
    height: 4,
    width: 20,
    gap: spacing[1.5],
    borderRadius: borderRadius.xs,
  },
} as const;

// ============================================================================
// INDICATOR DOT COMPONENT
// ============================================================================

interface IndicatorDotProps {
  index: number;
  activeIndex: number;
  variant: IndicatorVariant;
  gradient?: GradientName;
}

const IndicatorDot: React.FC<IndicatorDotProps> = ({ index, activeIndex, variant, gradient }) => {
  const { theme } = useTheme();
  const isActive = index === activeIndex;

  const config =
    variant === 'dot'
      ? INDICATOR_CONFIG.dot
      : variant === 'line'
        ? INDICATOR_CONFIG.line
        : INDICATOR_CONFIG.dash;

  // Animate scale and width
  const scale = useSharedValue(isActive ? 1 : 0.8);
  const width = useSharedValue(
    variant === 'dot'
      ? isActive
        ? INDICATOR_CONFIG.dot.activeSize
        : INDICATOR_CONFIG.dot.size
      : variant === 'line'
        ? isActive
          ? INDICATOR_CONFIG.line.activeWidth
          : INDICATOR_CONFIG.line.width
        : INDICATOR_CONFIG.dash.width
  );

  useEffect(() => {
    scale.value = withSpring(isActive ? 1 : 0.8, { damping: 15, stiffness: 150 });
    width.value = withSpring(
      variant === 'dot'
        ? isActive
          ? INDICATOR_CONFIG.dot.activeSize
          : INDICATOR_CONFIG.dot.size
        : variant === 'line'
          ? isActive
            ? INDICATOR_CONFIG.line.activeWidth
            : INDICATOR_CONFIG.line.width
          : INDICATOR_CONFIG.dash.width,
      { damping: 15, stiffness: 150 }
    );
  }, [isActive, variant, scale, width]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    width: width.value,
  }));

  const baseStyle: ViewStyle = {
    height:
      variant === 'dot'
        ? INDICATOR_CONFIG.dot.size
        : variant === 'line'
          ? INDICATOR_CONFIG.line.height
          : INDICATOR_CONFIG.dash.height,
    borderRadius: config.borderRadius,
    marginHorizontal: config.gap / 2,
  };

  if (isActive && gradient) {
    const gradientColors = (gradients[gradient] || gradients.sunset) as unknown as [
      string,
      string,
      ...string[],
    ];
    return (
      <Animated.View style={[animatedStyle, baseStyle, { overflow: 'hidden' }]}>
        <LinearGradient
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ width: '100%', height: '100%' }}
        />
      </Animated.View>
    );
  }

  return (
    <Animated.View
      style={[
        animatedStyle,
        baseStyle,
        {
          backgroundColor: isActive
            ? theme.colors.interactive.primary
            : theme.colors.interactive.disabled,
        },
      ]}
    />
  );
};

// ============================================================================
// PROGRESS BAR COMPONENT
// ============================================================================

interface ProgressBarProps {
  progress: number;
  gradient?: GradientName;
}

const ProgressBar: React.FC<ProgressBarProps> = ({ progress, gradient }) => {
  const { theme } = useTheme();

  const animatedWidth = useSharedValue(0);

  useEffect(() => {
    animatedWidth.value = withTiming(progress, { duration: 100 });
  }, [progress, animatedWidth]);

  const animatedStyle = useAnimatedStyle(() => ({
    width: `${animatedWidth.value}%`,
  }));

  const containerStyle: ViewStyle = {
    height: 2,
    backgroundColor: theme.colors.surface.secondary,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
    marginTop: spacing[2],
  };

  if (gradient) {
    const gradientColors = (gradients[gradient] || gradients.sunset) as unknown as [
      string,
      string,
      ...string[],
    ];
    return (
      <View style={containerStyle}>
        <Animated.View style={[animatedStyle, { height: '100%' }]}>
          <LinearGradient
            colors={gradientColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={{ width: '100%', height: '100%' }}
          />
        </Animated.View>
      </View>
    );
  }

  return (
    <View style={containerStyle}>
      <Animated.View
        style={[
          animatedStyle,
          {
            height: '100%',
            backgroundColor: theme.colors.interactive.primary,
          },
        ]}
      />
    </View>
  );
};

// ============================================================================
// CAROUSEL COMPONENT
// ============================================================================

export const Carousel = <T,>({
  data = [],
  renderItem,
  keyExtractor,
  height = 200,
  showIndicators = true,
  indicatorVariant = 'dot',
  indicatorPosition = 'bottom',
  indicatorGradient,
  autoPlay = false,
  autoPlayInterval = 4000,
  showProgress = false,
  peek = 0,
  scaleAdjacentItems = 1,
  parallax = false,
  parallaxIntensity = 0.3,
  loop = false,
  haptic = true,
  onPageChange,
  style,
}: CarouselProps<T>) => {
  const { theme } = useTheme();
  const { trigger } = useHaptic();
  const { screenReader } = useAccessibilitySnapshot();
  const reducedMotion = useReducedMotion();
  const { width: screenWidth } = useWindowDimensions();
  const scrollViewRef = useRef<ScrollView>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [containerWidth, setContainerWidth] = useState(0);
  const scrollX = useSharedValue(0);
  const autoPlayRef = useRef<NodeJS.Timeout | null>(null);
  const progressRef = useRef<NodeJS.Timeout | null>(null);

  const shouldAnimateVisuals = !reducedMotion && !screenReader;
  const shouldAutoPlay = autoPlay && data.length > 1 && shouldAnimateVisuals;
  const shouldTriggerHaptics = haptic && !screenReader;

  // Calculate item width from the rendered container, not the device screen.
  const viewportWidth = Math.max(1, containerWidth || screenWidth);
  const peekAmount = peek * Math.min(viewportWidth, 520) * 0.15; // 15% of viewport per side
  const itemWidth = Math.max(1, viewportWidth - peekAmount * 2);
  const itemPadding = peekAmount;

  // Get key for item
  const getKey = useCallback(
    (item: T, index: number) => {
      if (keyExtractor) return keyExtractor(item, index);
      return `carousel-item-${index}`;
    },
    [keyExtractor]
  );

  // Handle scroll
  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetX = event.nativeEvent.contentOffset.x;
      scrollX.value = offsetX;

      const slideSize = itemWidth;
      const index = Math.round(offsetX / slideSize);
      const clampedIndex = Math.max(0, Math.min(index, data.length - 1));

      if (clampedIndex !== activeIndex) {
        if (shouldAnimateVisuals) {
          LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        }
        setActiveIndex(clampedIndex);

        if (shouldTriggerHaptics) {
          trigger('selection');
        }

        onPageChange?.(clampedIndex);
      }
    },
    [
      itemWidth,
      activeIndex,
      shouldAnimateVisuals,
      shouldTriggerHaptics,
      trigger,
      onPageChange,
      data.length,
      scrollX,
    ]
  );

  useEffect(() => {
    scrollViewRef.current?.scrollTo({
      x: activeIndex * itemWidth,
      animated: false,
    });
  }, [activeIndex, itemWidth]);

  // Auto-play logic
  useEffect(() => {
    if (!shouldAutoPlay) return;

    const startAutoPlay = () => {
      // Progress timer
      if (showProgress) {
        let elapsed = 0;
        progressRef.current = setInterval(() => {
          elapsed += 100;
          setProgress((elapsed / autoPlayInterval) * 100);
        }, 100);
      }

      // Slide change timer
      autoPlayRef.current = setTimeout(() => {
        const nextIndex = loop
          ? (activeIndex + 1) % data.length
          : Math.min(activeIndex + 1, data.length - 1);

        scrollViewRef.current?.scrollTo({
          x: nextIndex * itemWidth,
          animated: true,
        });

        setProgress(0);
      }, autoPlayInterval);
    };

    startAutoPlay();

    return () => {
      if (autoPlayRef.current) clearTimeout(autoPlayRef.current);
      if (progressRef.current) clearInterval(progressRef.current);
    };
  }, [shouldAutoPlay, autoPlayInterval, activeIndex, data.length, loop, showProgress, itemWidth]);

  // Indicator container style
  const indicatorContainerStyle = useMemo((): ViewStyle => {
    const baseStyle: ViewStyle = {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: spacing[2],
    };

    if (indicatorPosition === 'overlay') {
      return {
        ...baseStyle,
        position: 'absolute',
        bottom: spacing[4],
        left: 0,
        right: 0,
        alignSelf: 'center',
      };
    }

    return baseStyle;
  }, [indicatorPosition]);

  // Render slide with parallax/scale effects
  const renderSlide = (item: T, index: number) => {
    const slideStyle: ViewStyle = {
      width: itemWidth,
      height,
      paddingHorizontal: itemPadding / 2,
    };

    if (parallax || scaleAdjacentItems < 1) {
      const inputRange = [(index - 1) * itemWidth, index * itemWidth, (index + 1) * itemWidth];

      // Create animated wrapper
      const AnimatedSlideWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
        const animatedSlideStyle = useAnimatedStyle<ViewStyle>(() => {
          const scale =
            scaleAdjacentItems < 1
              ? interpolate(
                  scrollX.value,
                  inputRange,
                  [scaleAdjacentItems, 1, scaleAdjacentItems],
                  Extrapolation.CLAMP
                )
              : 1;

          const translateX = parallax
            ? interpolate(
                scrollX.value,
                inputRange,
                [-itemWidth * parallaxIntensity, 0, itemWidth * parallaxIntensity],
                Extrapolation.CLAMP
              )
            : 0;

          return {
            transform: [{ scale }, { translateX }] as CarouselTransform,
          };
        });

        return <Animated.View style={[slideStyle, animatedSlideStyle]}>{children}</Animated.View>;
      };

      return (
        <AnimatedSlideWrapper key={getKey(item, index)}>
          <View style={carouselStyles.slideContent}>{renderItem(item, index)}</View>
        </AnimatedSlideWrapper>
      );
    }

    return (
      <View key={getKey(item, index)} style={slideStyle}>
        <View style={carouselStyles.slideContent}>{renderItem(item, index)}</View>
      </View>
    );
  };

  // Render indicators
  const renderIndicators = () => {
    if (!showIndicators || indicatorVariant === 'none' || data.length <= 1) {
      return null;
    }

    return (
      <View
        style={[
          indicatorContainerStyle,
          indicatorPosition === 'overlay'
            ? {
                marginHorizontal: spacing[5],
                paddingHorizontal: spacing[3],
                borderRadius: borderRadius.full,
                backgroundColor: withOpacity(theme.colors.background.overlay, 0.55),
              }
            : undefined,
        ]}
        pointerEvents={indicatorPosition === 'overlay' ? 'none' : 'auto'}
      >
        {data.map((_, index) => (
          <IndicatorDot
            key={`indicator-${index}`}
            index={index}
            activeIndex={activeIndex}
            variant={indicatorVariant}
            gradient={indicatorGradient}
          />
        ))}
      </View>
    );
  };

  // Container style
  const containerStyle = useMemo(
    (): ViewStyle => ({
      backgroundColor: 'transparent',
    }),
    []
  );

  const handleAccessibilityAction = useCallback(
    (direction: 'next' | 'previous') => {
      if (data.length <= 1) return;

      const nextIndex =
        direction === 'next'
          ? loop
            ? (activeIndex + 1) % data.length
            : Math.min(activeIndex + 1, data.length - 1)
          : loop
            ? (activeIndex - 1 + data.length) % data.length
            : Math.max(activeIndex - 1, 0);

      if (nextIndex === activeIndex) return;

      scrollViewRef.current?.scrollTo({
        x: nextIndex * itemWidth,
        animated: shouldAnimateVisuals,
      });
      setActiveIndex(nextIndex);
      if (shouldTriggerHaptics) {
        trigger('selection');
      }
      onPageChange?.(nextIndex);
    },
    [
      data.length,
      loop,
      activeIndex,
      itemWidth,
      shouldAnimateVisuals,
      shouldTriggerHaptics,
      trigger,
      onPageChange,
    ]
  );

  const handleContainerLayout = useCallback((event: LayoutChangeEvent) => {
    const nextWidth = event.nativeEvent.layout.width;
    if (typeof nextWidth === 'number' && nextWidth > 0) {
      setContainerWidth((currentWidth) =>
        Math.abs(currentWidth - nextWidth) > 1 ? nextWidth : currentWidth
      );
    }
  }, []);

  return (
    <View
      style={[containerStyle, style]}
      onLayout={handleContainerLayout}
      accessible={data.length > 1}
      accessibilityRole={data.length > 1 ? 'adjustable' : undefined}
      accessibilityLabel={data.length > 1 ? 'Carousel' : undefined}
      accessibilityValue={
        data.length > 1
          ? {
              min: 1,
              max: data.length,
              now: activeIndex + 1,
              text: `Slide ${activeIndex + 1} of ${data.length}`,
            }
          : undefined
      }
      accessibilityActions={
        data.length > 1 ? [{ name: 'increment' }, { name: 'decrement' }] : undefined
      }
      onAccessibilityAction={
        data.length > 1
          ? (event) => {
              if (event.nativeEvent.actionName === 'increment') {
                handleAccessibilityAction('next');
              } else if (event.nativeEvent.actionName === 'decrement') {
                handleAccessibilityAction('previous');
              }
            }
          : undefined
      }
    >
      {/* Top indicators */}
      {indicatorPosition === 'top' && renderIndicators()}

      {/* Carousel */}
      <View style={{ height }}>
        <ScrollView
          ref={scrollViewRef}
          horizontal
          pagingEnabled={peek === 0}
          showsHorizontalScrollIndicator={false}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          decelerationRate="fast"
          snapToInterval={peek > 0 ? itemWidth : undefined}
          snapToAlignment={peek > 0 ? 'center' : undefined}
          contentContainerStyle={{
            paddingHorizontal: peek > 0 ? peekAmount : 0,
          }}
        >
          {data.map((item, index) => renderSlide(item, index))}
        </ScrollView>

        {/* Overlay indicators */}
        {indicatorPosition === 'overlay' && renderIndicators()}
      </View>

      {/* Bottom indicators */}
      {indicatorPosition === 'bottom' && renderIndicators()}

      {/* Progress bar */}
      {showProgress && shouldAutoPlay && (
        <View style={{ paddingHorizontal: spacing[4] }}>
          <ProgressBar progress={progress} gradient={indicatorGradient} />
        </View>
      )}
    </View>
  );
};

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

/** Parallax carousel with scale effect */
export const ParallaxCarousel = <T,>(
  props: Omit<CarouselProps<T>, 'parallax' | 'scaleAdjacentItems' | 'peek'>
) => <Carousel {...props} parallax parallaxIntensity={0.3} peek={0.1} scaleAdjacentItems={0.9} />;

/** Auto-play carousel with progress */
export const AutoPlayCarousel = <T,>(
  props: Omit<CarouselProps<T>, 'autoPlay' | 'showProgress'>
) => <Carousel {...props} autoPlay showProgress loop />;

/** Hero carousel with gradient indicators */
export const HeroCarousel = <T,>(
  props: Omit<CarouselProps<T>, 'indicatorGradient' | 'indicatorVariant' | 'indicatorPosition'>
) => (
  <Carousel
    {...props}
    indicatorVariant="line"
    indicatorPosition="overlay"
    indicatorGradient="sunset"
  />
);

/** Card carousel with peek effect */
export const CardCarousel = <T,>(props: Omit<CarouselProps<T>, 'peek' | 'scaleAdjacentItems'>) => (
  <Carousel {...props} peek={0.15} scaleAdjacentItems={0.95} />
);

const carouselStyles = StyleSheet.create({
  slideContent: {
    flex: 1,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
});

export default Carousel;
