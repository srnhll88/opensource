/**
 * Design System V2 - Noise Component
 *
 * Noise texture overlay for adding grain effects.
 *
 * Features:
 * - Multiple noise patterns
 * - Animated grain
 * - Opacity control
 * - Blend modes
 *
 * @version 8.0.0 - Premium Edition
 * @created 2025-12-25
 */

import React, { useEffect, useMemo } from 'react';
import { View, StyleSheet, ViewProps } from 'react-native';
import Animated, {
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
  cancelAnimation,
} from 'react-native-reanimated';
import Svg, { Defs, Filter, FeTurbulence, Rect, FeColorMatrix } from 'react-native-svg';
import { useTheme } from '../theme';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';

// ============================================================================
// TYPES
// ============================================================================

export type NoisePattern = 'grain' | 'static' | 'paper' | 'subtle';
export type NoiseBlendMode = 'overlay' | 'multiply' | 'screen' | 'soft-light';

export interface NoiseProps extends ViewProps {
  /** Noise pattern type */
  pattern?: NoisePattern;
  /** Noise opacity (0-1) */
  opacity?: number;
  /** Animate the noise */
  animated?: boolean;
  /** Animation speed (ms per frame) */
  animationSpeed?: number;
  /** Base frequency for noise */
  baseFrequency?: number;
  /** Number of octaves */
  octaves?: number;
  /** Blend mode */
  blendMode?: NoiseBlendMode;
  /** Cover entire parent */
  fullCover?: boolean;
  /** Noise tint color */
  tint?: string;
  /** Invert noise (light on dark) */
  invert?: boolean;
}

// ============================================================================
// PATTERN CONFIGURATION
// ============================================================================

const PATTERN_CONFIG: Record<
  NoisePattern,
  {
    baseFrequency: number;
    octaves: number;
    opacity: number;
  }
> = {
  grain: {
    baseFrequency: 0.6,
    octaves: 4,
    opacity: 0.15,
  },
  static: {
    baseFrequency: 0.8,
    octaves: 1,
    opacity: 0.1,
  },
  paper: {
    baseFrequency: 0.04,
    octaves: 5,
    opacity: 0.1,
  },
  subtle: {
    baseFrequency: 0.5,
    octaves: 3,
    opacity: 0.05,
  },
};

// ============================================================================
// NOISE COMPONENT
// ============================================================================

export const Noise: React.FC<NoiseProps> = ({
  pattern = 'grain',
  opacity: customOpacity,
  animated = false,
  animationSpeed = 100,
  baseFrequency: customBaseFrequency,
  octaves: customOctaves,
  blendMode = 'overlay',
  fullCover = true,
  tint,
  invert = false,
  style,
  ...viewProps
}) => {
  const { theme, isDark } = useTheme();
  const { reduceMotion, screenReader } = useAccessibilitySnapshot();
  const seed = useSharedValue(1);

  const patternConfig = PATTERN_CONFIG[pattern];
  const baseFrequency = customBaseFrequency ?? patternConfig.baseFrequency;
  const octaves = customOctaves ?? patternConfig.octaves;
  const opacity = customOpacity ?? patternConfig.opacity;

  // Animation for animated noise
  useEffect(() => {
    if (animated && !reduceMotion && !screenReader) {
      seed.value = withRepeat(
        withSequence(
          ...Array.from({ length: 10 }, (_, i) =>
            withTiming(i + 1, { duration: animationSpeed, easing: Easing.linear })
          )
        ),
        -1,
        false
      );
    } else {
      cancelAnimation(seed);
      seed.value = 1;
    }

    return () => cancelAnimation(seed);
  }, [animated, animationSpeed, reduceMotion, screenReader, seed]);

  // Tint color
  const noiseColor = useMemo(() => {
    if (tint) return tint;
    if (invert) return isDark ? '#FFFFFF' : '#000000';
    return isDark ? '#000000' : '#FFFFFF';
  }, [tint, invert, isDark]);

  // Blend mode opacity adjustment
  const blendOpacity = useMemo(() => {
    switch (blendMode) {
      case 'multiply':
        return opacity * 0.5;
      case 'screen':
        return opacity * 0.8;
      case 'soft-light':
        return opacity * 0.7;
      case 'overlay':
      default:
        return opacity;
    }
  }, [blendMode, opacity]);

  return (
    <View
      style={[fullCover && styles.fullCover, { opacity: blendOpacity }, style]}
      pointerEvents="none"
      {...viewProps}
    >
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <Filter id="noise" x="0%" y="0%" width="100%" height="100%">
            <FeTurbulence
              type="fractalNoise"
              baseFrequency={baseFrequency}
              numOctaves={octaves}
              stitchTiles="stitch"
              result="noise"
            />
            <FeColorMatrix type="saturate" values="0" in="noise" result="grayscale" />
          </Filter>
        </Defs>
        <Rect width="100%" height="100%" fill={noiseColor} filter="url(#noise)" />
      </Svg>
    </View>
  );
};

// ============================================================================
// NOISE OVERLAY COMPONENT
// ============================================================================

export interface NoiseOverlayProps extends NoiseProps {
  children: React.ReactNode;
}

export const NoiseOverlay: React.FC<NoiseOverlayProps> = ({ children, ...noiseProps }) => {
  return (
    <View style={styles.overlayContainer}>
      {children}
      <Noise {...noiseProps} fullCover />
    </View>
  );
};

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

export const GrainNoise: React.FC<Omit<NoiseProps, 'pattern'>> = (props) => (
  <Noise {...props} pattern="grain" />
);

export const StaticNoise: React.FC<Omit<NoiseProps, 'pattern' | 'animated'>> = (props) => (
  <Noise {...props} pattern="static" animated />
);

export const PaperNoise: React.FC<Omit<NoiseProps, 'pattern'>> = (props) => (
  <Noise {...props} pattern="paper" />
);

export const SubtleNoise: React.FC<Omit<NoiseProps, 'pattern'>> = (props) => (
  <Noise {...props} pattern="subtle" />
);

export const AnimatedNoise: React.FC<Omit<NoiseProps, 'animated'>> = (props) => (
  <Noise {...props} animated />
);

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  fullCover: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  overlayContainer: {
    position: 'relative',
  },
});

export default Noise;
