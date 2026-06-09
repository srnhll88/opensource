/**
 * Design System V2 - Marquee Component
 *
 * Smooth scrolling marquee/ticker animation.
 *
 * Features:
 * - Infinite smooth scroll
 * - Configurable speed and direction
 * - Pause on touch
 * - Gradient fade edges
 * - Auto-repeat content
 *
 * @version 8.0.0 - Premium Edition
 * @created 2025-12-25
 */

import React, { useEffect, useCallback, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
  cancelAnimation,
  withSequence,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { spacing, typography } from '../tokens';

// ============================================================================
// TYPES
// ============================================================================

export type MarqueeDirection = 'left' | 'right' | 'up' | 'down';
export type MarqueeSpeed = 'slow' | 'normal' | 'fast';

export interface MarqueeProps {
  children: React.ReactNode;
  /** Scroll direction */
  direction?: MarqueeDirection;
  /** Scroll speed */
  speed?: MarqueeSpeed;
  /** Custom duration (overrides speed) */
  duration?: number;
  /** Gap between repeating content */
  gap?: number;
  /** Pause animation on touch */
  pauseOnTouch?: boolean;
  /** Show gradient fade on edges */
  fadeEdges?: boolean;
  /** Fade width */
  fadeWidth?: number;
  /** Container style */
  style?: ViewStyle;
  /** Number of copies to render */
  copies?: number;
  /** Disable animation */
  disabled?: boolean;
}

export interface MarqueeTextProps extends Omit<MarqueeProps, 'children'> {
  text: string;
  textStyle?: any;
  separator?: string;
}

// ============================================================================
// SPEED CONFIGURATION
// ============================================================================

const SPEED_CONFIG: Record<MarqueeSpeed, number> = {
  slow: 100,
  normal: 60,
  fast: 30,
};

// ============================================================================
// MARQUEE COMPONENT
// ============================================================================

export const Marquee: React.FC<MarqueeProps> = ({
  children,
  direction = 'left',
  speed = 'normal',
  duration,
  gap = spacing[8],
  pauseOnTouch = true,
  fadeEdges = true,
  fadeWidth = 40,
  style,
  copies = 2,
  disabled = false,
}) => {
  const { theme, isDark } = useTheme();
  const { reduceMotion, screenReader } = useAccessibilitySnapshot();
  const [contentWidth, setContentWidth] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const translateValue = useSharedValue(0);
  const shouldAnimate = !disabled && !reduceMotion && !screenReader;

  const isHorizontal = direction === 'left' || direction === 'right';
  const isReverse = direction === 'right' || direction === 'down';

  // Calculate animation duration
  const animationDuration = useMemo(() => {
    if (duration) return duration;
    const size = isHorizontal ? contentWidth : contentHeight;
    const pixelsPerSecond = SPEED_CONFIG[speed];
    return (size / pixelsPerSecond) * 1000;
  }, [duration, contentWidth, contentHeight, speed, isHorizontal]);

  // Start animation
  useEffect(() => {
    if (!shouldAnimate || isPaused || animationDuration === 0) {
      cancelAnimation(translateValue);
      return;
    }

    const size = isHorizontal ? contentWidth + gap : contentHeight + gap;
    const startValue = isReverse ? -size : 0;
    const endValue = isReverse ? 0 : -size;

    translateValue.value = startValue;
    translateValue.value = withRepeat(
      withTiming(endValue, {
        duration: animationDuration,
        easing: Easing.linear,
      }),
      -1,
      false
    );

    return () => cancelAnimation(translateValue);
  }, [
    animationDuration,
    contentWidth,
    contentHeight,
    gap,
    isHorizontal,
    isReverse,
    disabled,
    isPaused,
    shouldAnimate,
  ]);

  // Handle content layout
  const handleContentLayout = useCallback((event: any) => {
    const { width, height } = event.nativeEvent.layout;
    setContentWidth(width);
    setContentHeight(height);
  }, []);

  // Touch handlers for pause
  const handleTouchStart = useCallback(() => {
    if (pauseOnTouch && !screenReader) setIsPaused(true);
  }, [pauseOnTouch, screenReader]);

  const handleTouchEnd = useCallback(() => {
    if (pauseOnTouch && !screenReader) setIsPaused(false);
  }, [pauseOnTouch, screenReader]);

  // Animated style
  const animatedStyle = useAnimatedStyle(() => ({
    transform: isHorizontal
      ? [{ translateX: translateValue.value }]
      : [{ translateY: translateValue.value }],
  }));

  // Fade gradient colors
  const fadeColors = useMemo(() => {
    const bg = isDark ? theme.colors.background.primary : theme.colors.surface.primary;
    return [bg, 'transparent'];
  }, [isDark, theme]);

  // Render content copies
  const renderContent = () => {
    const items = [];
    for (let i = 0; i < copies; i++) {
      items.push(
        <View
          key={i}
          style={[
            isHorizontal ? styles.horizontalItem : styles.verticalItem,
            { [isHorizontal ? 'marginRight' : 'marginBottom']: gap },
          ]}
          onLayout={i === 0 ? handleContentLayout : undefined}
        >
          {children}
        </View>
      );
    }
    return items;
  };

  return (
    <View
      style={[styles.container, style]}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <Animated.View
        style={[isHorizontal ? styles.horizontalTrack : styles.verticalTrack, animatedStyle]}
      >
        {renderContent()}
      </Animated.View>

      {/* Fade edges */}
      {fadeEdges && isHorizontal && (
        <>
          <LinearGradient
            colors={fadeColors as [string, string]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={[styles.fadeEdge, styles.fadeLeft, { width: fadeWidth }]}
            pointerEvents="none"
          />
          <LinearGradient
            colors={[...fadeColors].reverse() as [string, string]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={[styles.fadeEdge, styles.fadeRight, { width: fadeWidth }]}
            pointerEvents="none"
          />
        </>
      )}

      {fadeEdges && !isHorizontal && (
        <>
          <LinearGradient
            colors={fadeColors as [string, string]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={[styles.fadeEdge, styles.fadeTop, { height: fadeWidth }]}
            pointerEvents="none"
          />
          <LinearGradient
            colors={[...fadeColors].reverse() as [string, string]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={[styles.fadeEdge, styles.fadeBottom, { height: fadeWidth }]}
            pointerEvents="none"
          />
        </>
      )}
    </View>
  );
};

// ============================================================================
// MARQUEE TEXT COMPONENT
// ============================================================================

export const MarqueeText: React.FC<MarqueeTextProps> = ({
  text,
  textStyle,
  separator = '   •   ',
  ...props
}) => {
  const { theme } = useTheme();

  return (
    <Marquee {...props}>
      <Text style={[styles.text, { color: theme.colors.text.primary }, textStyle]}>
        {text}
        {separator}
      </Text>
    </Marquee>
  );
};

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

export const SlowMarquee: React.FC<Omit<MarqueeProps, 'speed'>> = (props) => (
  <Marquee {...props} speed="slow" />
);

export const FastMarquee: React.FC<Omit<MarqueeProps, 'speed'>> = (props) => (
  <Marquee {...props} speed="fast" />
);

export const VerticalMarquee: React.FC<Omit<MarqueeProps, 'direction'>> = (props) => (
  <Marquee {...props} direction="up" />
);

export const ReverseMarquee: React.FC<Omit<MarqueeProps, 'direction'>> = (props) => (
  <Marquee {...props} direction="right" />
);

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
  horizontalTrack: {
    flexDirection: 'row',
  },
  verticalTrack: {
    flexDirection: 'column',
  },
  horizontalItem: {
    flexShrink: 0,
  },
  verticalItem: {
    flexShrink: 0,
  },
  text: {
    fontSize: typography.fontSize.md,
    fontFamily: typography.fontFamily.regular,
  },
  fadeEdge: {
    position: 'absolute',
    zIndex: 1,
  },
  fadeLeft: {
    left: 0,
    top: 0,
    bottom: 0,
  },
  fadeRight: {
    right: 0,
    top: 0,
    bottom: 0,
  },
  fadeTop: {
    top: 0,
    left: 0,
    right: 0,
  },
  fadeBottom: {
    bottom: 0,
    left: 0,
    right: 0,
  },
});

export default Marquee;
