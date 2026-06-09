/**
 * Design System V2 - HeroSection Component
 *
 * Parallax hero image section for detail screens.
 *
 * @version 1.0.0
 */

import React, { memo, useMemo } from 'react';
import { View, StyleSheet, ImageSourcePropType, useWindowDimensions, Image } from 'react-native';
import Reanimated, {
  useAnimatedStyle,
  interpolate,
  Extrapolation,
  SharedValue,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../theme';
import { useAccessibilitySnapshot } from '../../hooks/accessibilityShared';
import { withOpacity } from '../../utils/colorUtils';

// ============================================================================
// TYPES
// ============================================================================

interface HeroSectionProps {
  image: ImageSourcePropType;
  height?: number;
  scrollY?: SharedValue<number>;
  overlay?: boolean;
  overlayColors?: string[];
  children?: React.ReactNode;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const DEFAULT_HERO_HEIGHT = 280;
const PARALLAX_FACTOR = 0.5;

// ============================================================================
// ANIMATED COMPONENTS
// ============================================================================

const AnimatedImage = Reanimated.createAnimatedComponent(Image);

// ============================================================================
// COMPONENT
// ============================================================================

export const HeroSection = memo<HeroSectionProps>(
  ({ image, height = DEFAULT_HERO_HEIGHT, scrollY, overlay = true, overlayColors, children }) => {
    const { theme } = useTheme();
    const { reduceMotion } = useAccessibilitySnapshot();
    const { width } = useWindowDimensions();

    // Default overlay gradient
    const gradientColors = useMemo<[string, string, ...string[]]>(() => {
      if (overlayColors && overlayColors.length >= 2) {
        return overlayColors as [string, string, ...string[]];
      }

      return ['transparent', withOpacity(theme.colors.background.primary, 0.96)];
    }, [overlayColors, theme.colors.background.primary]);

    // Parallax effect for image
    const imageStyle = useAnimatedStyle(() => {
      if (!scrollY || reduceMotion) {
        return {
          width,
          height: height + 50, // Extra height for parallax
          transform: [{ translateY: 0 }, { scale: 1 }] as any,
        };
      }

      const translateY = interpolate(
        scrollY.value,
        [-height, 0, height],
        [-height * PARALLAX_FACTOR, 0, height * PARALLAX_FACTOR],
        Extrapolation.CLAMP
      );

      const scale = interpolate(scrollY.value, [-height, 0], [1.5, 1], Extrapolation.CLAMP);

      return {
        width,
        height: height + 50,
        transform: [{ translateY }, { scale }] as any,
      };
    }, [scrollY, height, width, reduceMotion]) as any;

    return (
      <View style={[styles.container, { height }]}>
        <AnimatedImage
          source={image}
          style={[styles.image, imageStyle]}
          resizeMode="cover"
          accessible={false}
        />

        {/* Gradient Overlay */}
        {overlay && (
          <LinearGradient
            colors={gradientColors}
            locations={[0.3, 1]}
            style={styles.overlay}
            pointerEvents="none"
          />
        )}

        {/* Content */}
        {children && <View style={styles.content}>{children}</View>}
      </View>
    );
  }
);

HeroSection.displayName = 'HeroSection';

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    position: 'relative',
  },
  image: {
    ...StyleSheet.absoluteFillObject,
    bottom: undefined,
    right: undefined,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
  },
  content: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
  },
});

// ============================================================================
// EXPORTS
// ============================================================================

export default HeroSection;
