/**
 * Design System V2 - Parallax Animation Component
 *
 * Premium parallax scrolling effects for immersive UI experiences.
 *
 * Features:
 * - Scroll-based parallax movement
 * - Configurable speed multipliers
 * - Multiple layer support
 * - Fade and scale effects
 * - Horizontal and vertical parallax
 * - Sticky parallax headers
 * - 100% Token Compliance
 *
 * @version 8.0.0 - Premium Edition
 * @updated 2025-12-25
 */

import React from 'react';
import {
  View,
  ViewStyle,
  ImageStyle,
  StyleProp,
  ViewProps,
  ScrollView,
  StyleSheet,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedScrollHandler,
  interpolate,
  Extrapolation,
  SharedValue,
  runOnJS,
} from 'react-native-reanimated';
import { useTheme } from '../theme';

// ============================================================================
// TYPES
// ============================================================================

export type ParallaxDirection = 'up' | 'down' | 'left' | 'right';

export interface ParallaxLayerProps extends ViewProps {
  /** Children to apply parallax to */
  children: React.ReactNode;
  /** Scroll offset shared value */
  scrollOffset: SharedValue<number>;
  /** Parallax speed multiplier (0-2, default 0.5) */
  speed?: number;
  /** Direction of parallax movement */
  direction?: ParallaxDirection;
  /** Enable fade effect based on scroll */
  fadeOut?: boolean;
  /** Fade out start position */
  fadeStart?: number;
  /** Fade out end position */
  fadeEnd?: number;
  /** Enable scale effect based on scroll */
  scaleEffect?: boolean;
  /** Scale range [min, max] */
  scaleRange?: [number, number];
  /** Offset range for parallax calculation */
  offsetRange?: [number, number];
  /** Container style */
  style?: StyleProp<ViewStyle>;
}

export interface ParallaxScrollViewProps extends ViewProps {
  /** Children */
  children: React.ReactNode;
  /** Parallax header content */
  parallaxHeader?: React.ReactNode;
  /** Header height */
  headerHeight?: number;
  /** Header parallax speed */
  headerSpeed?: number;
  /** Enable header fade out */
  headerFadeOut?: boolean;
  /** Sticky header content (stays fixed) */
  stickyHeader?: React.ReactNode;
  /** Sticky header height */
  stickyHeaderHeight?: number;
  /** Background color */
  backgroundColor?: string;
  /** On scroll callback with offset */
  onScroll?: (offset: number) => void;
  /** Container style */
  style?: StyleProp<ViewStyle>;
  /** Content container style */
  contentContainerStyle?: StyleProp<ViewStyle>;
}

export interface ParallaxImageProps extends ViewProps {
  /** Image source */
  source: { uri: string } | number;
  /** Scroll offset shared value */
  scrollOffset: SharedValue<number>;
  /** Image height */
  height?: number;
  /** Parallax speed */
  speed?: number;
  /** Overlay color */
  overlayColor?: string;
  /** Overlay opacity */
  overlayOpacity?: number;
  /** Container style */
  style?: StyleProp<ViewStyle>;
}

// ============================================================================
// PARALLAX LAYER COMPONENT
// ============================================================================

export const ParallaxLayer: React.FC<ParallaxLayerProps> = ({
  children,
  scrollOffset,
  speed = 0.5,
  direction = 'up',
  fadeOut = false,
  fadeStart = 0,
  fadeEnd = 200,
  scaleEffect = false,
  scaleRange = [1, 0.8],
  offsetRange = [0, 300],
  style,
  ...rest
}) => {
  const animatedStyle = useAnimatedStyle(() => {
    const offset = scrollOffset.value;
    const parallaxOffset = offset * speed;

    // Calculate translation based on direction
    let translateX = 0;
    let translateY = 0;

    switch (direction) {
      case 'up':
        translateY = -parallaxOffset;
        break;
      case 'down':
        translateY = parallaxOffset;
        break;
      case 'left':
        translateX = -parallaxOffset;
        break;
      case 'right':
        translateX = parallaxOffset;
        break;
    }

    // Calculate opacity for fade effect
    const opacity = fadeOut
      ? interpolate(offset, [fadeStart, fadeEnd], [1, 0], Extrapolation.CLAMP)
      : 1;

    // Calculate scale for scale effect
    const scale = scaleEffect
      ? interpolate(offset, offsetRange, scaleRange, Extrapolation.CLAMP)
      : 1;

    return {
      transform: [{ translateX }, { translateY }, { scale }] as const,
      opacity,
    };
  });

  return (
    <Animated.View style={[style, animatedStyle]} {...rest}>
      {children}
    </Animated.View>
  );
};

// ============================================================================
// PARALLAX SCROLL VIEW COMPONENT
// ============================================================================

const AnimatedScrollView = Animated.createAnimatedComponent(ScrollView);

export const ParallaxScrollView: React.FC<ParallaxScrollViewProps> = ({
  children,
  parallaxHeader,
  headerHeight = 300,
  headerSpeed = 0.5,
  headerFadeOut = true,
  stickyHeader,
  stickyHeaderHeight = 60,
  backgroundColor,
  onScroll,
  style,
  contentContainerStyle,
  ...rest
}) => {
  const { theme } = useTheme();
  const scrollOffset = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollOffset.value = event.contentOffset.y;
      if (onScroll) {
        runOnJS(onScroll)(event.contentOffset.y);
      }
    },
  });

  // Parallax header animated style
  const headerAnimatedStyle = useAnimatedStyle(() => {
    const translateY = scrollOffset.value * headerSpeed;
    const opacity = headerFadeOut
      ? interpolate(scrollOffset.value, [0, headerHeight * 0.5], [1, 0], Extrapolation.CLAMP)
      : 1;
    const scale = interpolate(scrollOffset.value, [-100, 0], [1.2, 1], Extrapolation.CLAMP);

    return {
      transform: [{ translateY }, { scale }] as const,
      opacity,
    };
  });

  // Sticky header animated style
  const stickyHeaderAnimatedStyle = useAnimatedStyle(() => {
    const translateY = interpolate(
      scrollOffset.value,
      [headerHeight - stickyHeaderHeight, headerHeight],
      [stickyHeaderHeight, 0],
      Extrapolation.CLAMP
    );
    const opacity = interpolate(
      scrollOffset.value,
      [headerHeight - stickyHeaderHeight, headerHeight],
      [0, 1],
      Extrapolation.CLAMP
    );

    return {
      transform: [{ translateY: Math.max(0, translateY) }] as const,
      opacity,
    };
  });

  const bgColor = backgroundColor || theme.colors.background.primary;

  return (
    <View style={[{ flex: 1, backgroundColor: bgColor }, style]} {...rest}>
      {/* Parallax Header */}
      {parallaxHeader && (
        <Animated.View
          style={[
            {
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: headerHeight,
              zIndex: 1,
            },
            headerAnimatedStyle,
          ]}
        >
          {parallaxHeader}
        </Animated.View>
      )}

      {/* Sticky Header */}
      {stickyHeader && (
        <Animated.View
          style={[
            {
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: stickyHeaderHeight,
              zIndex: 10,
              backgroundColor: bgColor,
            },
            stickyHeaderAnimatedStyle,
          ]}
        >
          {stickyHeader}
        </Animated.View>
      )}

      {/* Scroll Content */}
      <AnimatedScrollView
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        contentContainerStyle={[
          {
            paddingTop: parallaxHeader ? headerHeight : 0,
          },
          contentContainerStyle,
        ]}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </AnimatedScrollView>
    </View>
  );
};

// ============================================================================
// PARALLAX IMAGE COMPONENT
// ============================================================================

export const ParallaxImage: React.FC<ParallaxImageProps> = ({
  source,
  scrollOffset,
  height = 300,
  speed = 0.5,
  overlayColor,
  overlayOpacity = 0.3,
  style,
  ...rest
}) => {
  const { theme } = useTheme();

  const animatedStyle = useAnimatedStyle(() => {
    const translateY = scrollOffset.value * speed;
    const scale = interpolate(scrollOffset.value, [-100, 0], [1.3, 1], Extrapolation.CLAMP);

    return {
      transform: [{ translateY }, { scale }] as const,
    };
  });

  return (
    <View style={[{ height, overflow: 'hidden' }, style]} {...rest}>
      <Animated.Image
        source={source}
        style={[
          {
            width: '100%',
            height: height * 1.3, // Extra height for parallax movement
            position: 'absolute',
            top: -height * 0.15,
          },
          animatedStyle as StyleProp<ImageStyle>,
        ]}
        resizeMode="cover"
      />
      {overlayColor && (
        <View
          style={{
            ...StyleSheet.absoluteFillObject,
            backgroundColor: overlayColor || theme.colors.background.overlay,
            opacity: overlayOpacity,
          }}
        />
      )}
    </View>
  );
};

// ============================================================================
// HOOK FOR CUSTOM PARALLAX
// ============================================================================

export const useParallaxOffset = () => {
  const scrollOffset = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollOffset.value = event.contentOffset.y;
    },
  });

  return { scrollOffset, scrollHandler };
};

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

/** Parallax with fast speed */
export const FastParallaxLayer: React.FC<Omit<ParallaxLayerProps, 'speed'>> = (props) => (
  <ParallaxLayer {...props} speed={0.8} />
);

/** Parallax with slow speed */
export const SlowParallaxLayer: React.FC<Omit<ParallaxLayerProps, 'speed'>> = (props) => (
  <ParallaxLayer {...props} speed={0.3} />
);

/** Parallax with fade and scale */
export const CinematicParallaxLayer: React.FC<
  Omit<ParallaxLayerProps, 'fadeOut' | 'scaleEffect'>
> = (props) => <ParallaxLayer {...props} fadeOut scaleEffect speed={0.6} />;

export default ParallaxScrollView;
