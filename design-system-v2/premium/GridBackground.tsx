/**
 * Design System V2 - Grid Background Component
 *
 * Animated grid pattern background.
 *
 * Features:
 * - Multiple grid patterns (lines, dots, squares)
 * - Animated effects (pulse, wave, glow)
 * - Perspective/depth effect
 * - Gradient overlay
 *
 * @version 8.0.0 - Premium Edition
 * @created 2025-12-25
 */

import React, { useEffect, useMemo } from 'react';
import { View, StyleSheet, ViewProps, useWindowDimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  interpolate,
  Easing,
  cancelAnimation,
} from 'react-native-reanimated';
import Svg, { Line, Circle, Rect, Defs, LinearGradient, Stop, G, Pattern } from 'react-native-svg';
import { LinearGradient as ExpoGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { withOpacity } from '../utils/colorUtils';

// ============================================================================
// TYPES
// ============================================================================

export type GridPattern = 'lines' | 'dots' | 'squares' | 'hexagon' | 'crosshatch';
export type GridAnimation = 'none' | 'pulse' | 'wave' | 'glow' | 'flow';

export interface GridBackgroundProps extends ViewProps {
  /** Grid pattern type */
  pattern?: GridPattern;
  /** Grid cell size */
  cellSize?: number;
  /** Grid line/dot color */
  color?: string;
  /** Grid opacity (0-1) */
  opacity?: number;
  /** Animation type */
  animation?: GridAnimation;
  /** Animation duration (ms) */
  animationDuration?: number;
  /** Add perspective/depth effect */
  perspective?: boolean;
  /** Perspective intensity */
  perspectiveIntensity?: number;
  /** Add gradient overlay */
  gradient?: boolean;
  /** Gradient colors */
  gradientColors?: string[];
  /** Cover entire parent */
  fullCover?: boolean;
  /** Line/stroke width */
  strokeWidth?: number;
  /** Dot radius (for dots pattern) */
  dotRadius?: number;
}

// ============================================================================
// GRID BACKGROUND COMPONENT
// ============================================================================

export const GridBackground: React.FC<GridBackgroundProps> = ({
  pattern = 'lines',
  cellSize = 40,
  color,
  opacity = 0.1,
  animation = 'none',
  animationDuration = 3000,
  perspective = false,
  perspectiveIntensity = 0.5,
  gradient = true,
  gradientColors,
  fullCover = true,
  strokeWidth = 1,
  dotRadius = 2,
  style,
  ...viewProps
}) => {
  const { theme, isDark } = useTheme();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const { reduceMotion, screenReader } = useAccessibilitySnapshot();
  const animationProgress = useSharedValue(0);
  const shouldAnimate = animation !== 'none' && !reduceMotion && !screenReader;

  // Default grid color
  const gridColor = color || (isDark ? theme.colors.border.primary : theme.colors.border.secondary);

  // Default gradient colors
  const defaultGradientColors = useMemo(() => {
    if (gradientColors) return gradientColors;
    return isDark
      ? [theme.colors.background.primary, withOpacity(theme.colors.background.primary, 0)]
      : [theme.colors.surface.primary, withOpacity(theme.colors.surface.primary, 0)];
  }, [gradientColors, isDark, theme]);

  // Animation
  useEffect(() => {
    if (!shouldAnimate) {
      cancelAnimation(animationProgress);
      animationProgress.value = 0;
      return;
    }

    animationProgress.value = withRepeat(
      withTiming(1, { duration: animationDuration, easing: Easing.inOut(Easing.ease) }),
      -1,
      animation === 'pulse'
    );

    return () => cancelAnimation(animationProgress);
  }, [animation, animationDuration, animationProgress, shouldAnimate]);

  // Animated opacity for pulse
  const animatedStyle = useAnimatedStyle(() => {
    if (animation === 'pulse' && shouldAnimate) {
      return {
        opacity: interpolate(
          animationProgress.value,
          [0, 0.5, 1],
          [opacity * 0.5, opacity, opacity * 0.5]
        ),
      };
    }
    return {};
  });

  // Calculate grid lines
  const horizontalLines = useMemo(() => {
    const lines = [];
    const count = Math.ceil(screenHeight / cellSize) + 1;
    for (let i = 0; i <= count; i++) {
      const y = i * cellSize;
      // Perspective effect
      const perspectiveScale = perspective ? 1 - (i / count) * perspectiveIntensity * 0.3 : 1;

      lines.push({
        y1: y,
        y2: y,
        x1: perspective ? (screenWidth * (1 - perspectiveScale)) / 2 : 0,
        x2: perspective ? (screenWidth * (1 + perspectiveScale)) / 2 : screenWidth,
        opacity: perspective ? perspectiveScale : 1,
      });
    }
    return lines;
  }, [cellSize, perspective, perspectiveIntensity, screenHeight, screenWidth]);

  const verticalLines = useMemo(() => {
    const lines = [];
    const count = Math.ceil(screenWidth / cellSize) + 1;
    for (let i = 0; i <= count; i++) {
      const x = i * cellSize;
      lines.push({ x1: x, x2: x, y1: 0, y2: screenHeight });
    }
    return lines;
  }, [cellSize, screenHeight, screenWidth]);

  // Calculate dots
  const dots = useMemo(() => {
    const points = [];
    const cols = Math.ceil(screenWidth / cellSize) + 1;
    const rows = Math.ceil(screenHeight / cellSize) + 1;

    for (let row = 0; row <= rows; row++) {
      for (let col = 0; col <= cols; col++) {
        const perspectiveScale = perspective ? 1 - (row / rows) * perspectiveIntensity * 0.3 : 1;

        points.push({
          cx: col * cellSize,
          cy: row * cellSize,
          r: dotRadius * perspectiveScale,
          opacity: perspectiveScale,
        });
      }
    }
    return points;
  }, [cellSize, dotRadius, perspective, perspectiveIntensity, screenHeight, screenWidth]);

  // Render grid pattern
  const renderPattern = () => {
    switch (pattern) {
      case 'lines':
        return (
          <>
            {horizontalLines.map((line, i) => (
              <Line
                key={`h-${i}`}
                x1={line.x1}
                y1={line.y1}
                x2={line.x2}
                y2={line.y2}
                stroke={gridColor}
                strokeWidth={strokeWidth}
                opacity={line.opacity}
              />
            ))}
            {verticalLines.map((line, i) => (
              <Line
                key={`v-${i}`}
                x1={line.x1}
                y1={line.y1}
                x2={line.x2}
                y2={line.y2}
                stroke={gridColor}
                strokeWidth={strokeWidth}
              />
            ))}
          </>
        );

      case 'dots':
        return (
          <>
            {dots.map((dot, i) => (
              <Circle
                key={i}
                cx={dot.cx}
                cy={dot.cy}
                r={dot.r}
                fill={gridColor}
                opacity={dot.opacity}
              />
            ))}
          </>
        );

      case 'squares':
        return (
          <>
            {dots.map((dot, i) => (
              <Rect
                key={i}
                x={dot.cx - dotRadius}
                y={dot.cy - dotRadius}
                width={dotRadius * 2}
                height={dotRadius * 2}
                fill={gridColor}
                opacity={dot.opacity}
              />
            ))}
          </>
        );

      case 'crosshatch':
        return (
          <>
            {/* Diagonal lines \ */}
            {horizontalLines.map((_, i) => (
              <Line
                key={`d1-${i}`}
                x1={0}
                y1={i * cellSize}
                x2={screenWidth}
                y2={i * cellSize + screenWidth}
                stroke={gridColor}
                strokeWidth={strokeWidth * 0.5}
              />
            ))}
            {/* Diagonal lines / */}
            {horizontalLines.map((_, i) => (
              <Line
                key={`d2-${i}`}
                x1={screenWidth}
                y1={i * cellSize}
                x2={0}
                y2={i * cellSize + screenWidth}
                stroke={gridColor}
                strokeWidth={strokeWidth * 0.5}
              />
            ))}
          </>
        );

      default:
        return null;
    }
  };

  return (
    <View style={[fullCover && styles.fullCover, style]} pointerEvents="none" {...viewProps}>
      <Animated.View style={[styles.svgContainer, { opacity }, animatedStyle]}>
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
          <G>{renderPattern()}</G>
        </Svg>
      </Animated.View>

      {/* Gradient overlay */}
      {gradient && (
        <ExpoGradient
          colors={defaultGradientColors as [string, string]}
          style={styles.gradientOverlay}
          start={{ x: 0.5, y: 1 }}
          end={{ x: 0.5, y: 0 }}
          pointerEvents="none"
        />
      )}
    </View>
  );
};

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

export const DotGrid: React.FC<Omit<GridBackgroundProps, 'pattern'>> = (props) => (
  <GridBackground {...props} pattern="dots" />
);

export const SquareGrid: React.FC<Omit<GridBackgroundProps, 'pattern'>> = (props) => (
  <GridBackground {...props} pattern="squares" />
);

export const PerspectiveGrid: React.FC<Omit<GridBackgroundProps, 'perspective'>> = (props) => (
  <GridBackground {...props} perspective perspectiveIntensity={0.7} />
);

export const PulsingGrid: React.FC<Omit<GridBackgroundProps, 'animation'>> = (props) => (
  <GridBackground {...props} animation="pulse" />
);

export const CrosshatchGrid: React.FC<Omit<GridBackgroundProps, 'pattern'>> = (props) => (
  <GridBackground {...props} pattern="crosshatch" />
);

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  fullCover: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  svgContainer: {
    ...StyleSheet.absoluteFillObject,
  },
  gradientOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
});

export default GridBackground;
