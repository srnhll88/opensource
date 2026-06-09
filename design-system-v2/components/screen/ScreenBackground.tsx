/**
 * Design System V2 - ScreenBackground Component
 *
 * Flexible background with support for colors, gradients, images, and blur.
 *
 * @version 1.0.0
 */

import React, { memo } from 'react';
import { View, StyleSheet, ImageBackground } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { useTheme } from '../../theme';
import { useAccessibilitySnapshot } from '../../hooks/accessibilityShared';
import { withOpacity } from '../../utils/colorUtils';
import type { BackgroundConfig, GradientDirection } from './types';

// ============================================================================
// TYPES
// ============================================================================

interface ScreenBackgroundProps {
  config?: BackgroundConfig;
  fallbackColor?: string;
  children?: React.ReactNode;
}

// ============================================================================
// UTILITIES
// ============================================================================

const getGradientPoints = (direction: GradientDirection = 'vertical') => {
  switch (direction) {
    case 'horizontal':
      return { start: { x: 0, y: 0.5 }, end: { x: 1, y: 0.5 } };
    case 'diagonal':
      return { start: { x: 0, y: 0 }, end: { x: 1, y: 1 } };
    case 'vertical':
    default:
      return { start: { x: 0.5, y: 0 }, end: { x: 0.5, y: 1 } };
  }
};

const toGradientColors = (colors: string[]): [string, string, ...string[]] =>
  colors as [string, string, ...string[]];

const toGradientLocations = (locations?: number[]): [number, number, ...number[]] | undefined => {
  if (!locations || locations.length < 2) return undefined;
  return locations as [number, number, ...number[]];
};

// ============================================================================
// COMPONENT
// ============================================================================

export const ScreenBackground = memo<ScreenBackgroundProps>(
  ({ config, fallbackColor, children }) => {
    const { theme } = useTheme();
    const { reduceTransparency } = useAccessibilitySnapshot();

    // Default background color
    const backgroundColor = config?.color || fallbackColor || theme.colors.background.primary;
    const blurOverlayColor = withOpacity(backgroundColor, theme.isDark ? 0.9 : 0.94);

    // No config - just solid color
    if (!config) {
      return <View style={[StyleSheet.absoluteFill, { backgroundColor }]}>{children}</View>;
    }

    // With image background
    if (config.image) {
      const imageResizeMode =
        config.imageStyle === 'contain'
          ? 'contain'
          : config.imageStyle === 'stretch'
            ? 'stretch'
            : 'cover';

      return (
        <View style={StyleSheet.absoluteFill} accessible={false}>
          <ImageBackground
            source={config.image}
            style={StyleSheet.absoluteFill}
            resizeMode={imageResizeMode}
          >
            {/* Overlay */}
            {config.overlay && (
              <View style={[StyleSheet.absoluteFill, { backgroundColor: config.overlay }]} />
            )}

            {/* Blur */}
            {config.blur &&
              config.blur > 0 &&
              (reduceTransparency ? (
                <View style={[StyleSheet.absoluteFill, { backgroundColor: blurOverlayColor }]} />
              ) : (
                <BlurView
                  intensity={config.blur}
                  tint={theme.isDark ? 'dark' : 'light'}
                  style={StyleSheet.absoluteFill}
                />
              ))}

            {children}
          </ImageBackground>
        </View>
      );
    }

    // With gradient
    if (config.gradient && config.gradient.colors.length >= 2) {
      const { start, end } = getGradientPoints(config.gradient.direction);

      return (
        <View style={StyleSheet.absoluteFill} accessible={false}>
          <LinearGradient
            colors={toGradientColors(config.gradient.colors)}
            locations={toGradientLocations(config.gradient.locations)}
            start={start}
            end={end}
            style={StyleSheet.absoluteFill}
          />

          {/* Overlay */}
          {config.overlay && (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: config.overlay }]} />
          )}

          {/* Blur */}
          {config.blur &&
            config.blur > 0 &&
            (reduceTransparency ? (
              <View style={[StyleSheet.absoluteFill, { backgroundColor: blurOverlayColor }]} />
            ) : (
              <BlurView
                intensity={config.blur}
                tint={theme.isDark ? 'dark' : 'light'}
                style={StyleSheet.absoluteFill}
              />
            ))}

          {children}
        </View>
      );
    }

    // Solid color with optional overlay/blur
    return (
      <View style={[StyleSheet.absoluteFill, { backgroundColor }]} accessible={false}>
        {/* Overlay */}
        {config.overlay && (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: config.overlay }]} />
        )}

        {/* Blur */}
        {config.blur &&
          config.blur > 0 &&
          (reduceTransparency ? (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: blurOverlayColor }]} />
          ) : (
            <BlurView
              intensity={config.blur}
              tint={theme.isDark ? 'dark' : 'light'}
              style={StyleSheet.absoluteFill}
            />
          ))}

        {children}
      </View>
    );
  }
);

ScreenBackground.displayName = 'ScreenBackground';

// ============================================================================
// EXPORTS
// ============================================================================

export default ScreenBackground;
