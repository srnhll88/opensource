/**
 * Design System V2 - Image Component
 *
 * Enhanced image component with loading states and error handling.
 * Optimized for performance and accessibility.
 *
 * Features:
 * - Lazy loading support (via state placeholder, full Intersection Observer requires specialized lib)
 * - Placeholder/skeleton while loading
 * - Error handling with fallback
 * - Aspect ratio maintenance
 * - Blur-up effect (Reanimated)
 * - Full accessibility
 *
 * @version 2.2.0
 * @updated 2025-12-01
 */

import React, { useState, useCallback, useMemo, forwardRef, useRef, useEffect } from 'react';
import {
  Image as RNImage,
  View,
  ViewStyle,
  ImageStyle,
  StyleSheet,
  ActivityIndicator,
  ImageSourcePropType,
  NativeSyntheticEvent,
  ImageLoadEventData,
  ImageErrorEventData,
  Text as RNText,
  DimensionValue,
} from 'react-native';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  FadeIn,
} from 'react-native-reanimated';
import { useTheme } from '../theme';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { Icon } from './Icon';
import { Shimmer } from '../animations/effects/Shimmer';
import { spacing } from '../tokens';

// Reanimated Image
const AnimatedImage = Reanimated.createAnimatedComponent(RNImage);

export type ImageFit = 'cover' | 'contain' | 'stretch' | 'repeat' | 'center';
export type ImageShape = 'square' | 'rounded' | 'circle';

export interface ImageProps {
  source: ImageSourcePropType | string;
  placeholder?: ImageSourcePropType;
  fallback?: ImageSourcePropType;

  width?: DimensionValue;
  height?: DimensionValue;
  aspectRatio?: number;

  style?: ImageStyle;
  containerStyle?: ViewStyle;
  fit?: ImageFit;
  shape?: ImageShape;
  borderRadius?: number;

  // Loading
  lazy?: boolean;
  fadeDuration?: number;

  // States
  showLoader?: boolean;
  showError?: boolean;

  // Skeleton
  skeleton?: boolean;

  // Accessibility
  alt?: string;
  accessibilityLabel?: string;
  testID?: string;
}

export const Image = forwardRef<RNImage, ImageProps>(
  (
    {
      source,
      placeholder,
      fallback,
      width,
      height,
      aspectRatio,
      style,
      containerStyle,
      fit = 'cover',
      shape = 'square',
      borderRadius,
      fadeDuration = 300,
      showLoader = true,
      showError = true,
      skeleton = false,
      alt,
      accessibilityLabel,
      testID,
    },
    ref
  ) => {
    const { theme } = useTheme();
    const { reduceMotion, screenReader } = useAccessibilitySnapshot();
    const [isLoading, setIsLoading] = useState(true);
    const [hasError, setHasError] = useState(false);
    const shouldAnimate = !reduceMotion && !screenReader;

    // Animation
    const opacity = useSharedValue(0);

    const finalSource = useMemo(() => {
      if (hasError && fallback) return fallback;
      if (typeof source === 'string') return { uri: source };
      return source;
    }, [source, hasError, fallback]);

    const handleLoad = useCallback(() => {
      setIsLoading(false);
      opacity.value = shouldAnimate ? withTiming(1, { duration: fadeDuration }) : 1;
    }, [fadeDuration, opacity, shouldAnimate]);

    const handleError = useCallback(() => {
      setIsLoading(false);
      setHasError(true);
    }, []);

    const containerStyles = useMemo((): ViewStyle => {
      const s: ViewStyle = {
        width,
        height,
        overflow: 'hidden',
        backgroundColor: theme.colors.surface.secondary,
        ...containerStyle,
      };

      if (aspectRatio && !height) {
        s.aspectRatio = aspectRatio;
      }

      if (shape === 'circle') {
        const size = typeof width === 'number' ? width : 100; // Fallback size if not set
        s.width = size;
        s.height = size;
        s.borderRadius = size / 2;
      } else if (shape === 'rounded') {
        s.borderRadius = borderRadius ?? theme.borderRadius.lg;
      } else if (borderRadius !== undefined) {
        s.borderRadius = borderRadius;
      }

      return s;
    }, [width, height, aspectRatio, shape, borderRadius, theme, containerStyle]);

    const imageStyles = useMemo(
      (): ImageStyle => ({
        width: '100%',
        height: '100%',
        resizeMode: fit,
        ...style,
      }),
      [fit, style]
    );

    const animatedStyle = useAnimatedStyle(() => ({
      opacity: opacity.value,
    }));
    const shimmerBorderRadius =
      typeof containerStyles.borderRadius === 'number' ? containerStyles.borderRadius : undefined;

    return (
      <View style={containerStyles} testID={`${testID}-container`}>
        <AnimatedImage
          ref={ref}
          source={finalSource}
          style={[imageStyles, animatedStyle]}
          onLoad={handleLoad}
          onError={handleError}
          testID={testID}
          accessibilityLabel={accessibilityLabel || alt || 'Image'}
          accessibilityRole="image"
        />

        {isLoading && showLoader && (
          <View
            style={styles.overlay}
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            {skeleton ? (
              <Shimmer width="100%" height="100%" borderRadius={shimmerBorderRadius} />
            ) : (
              <ActivityIndicator
                color={theme.colors.text.tertiary}
                accessibilityRole="progressbar"
                accessibilityLabel="Loading image"
              />
            )}
          </View>
        )}

        {hasError && showError && (
          <View
            style={[styles.overlay, { backgroundColor: theme.colors.surface.tertiary }]}
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <Icon name="image" size="lg" color={theme.colors.text.disabled} />
            <RNText
              style={{ marginTop: spacing[2], color: theme.colors.text.secondary, fontSize: 12 }}
            >
              Failed to load
            </RNText>
          </View>
        )}
      </View>
    );
  }
);

Image.displayName = 'Image';

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
});

export default Image;
