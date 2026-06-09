/**
 * Design System V2 - CachedImage Component
 *
 * Optimized image component with progressive loading, caching,
 * and placeholder support. Uses expo-image for efficient caching.
 *
 * Features:
 * - Progressive loading (blur placeholder -> full image)
 * - Automatic disk caching via expo-image
 * - Placeholder colors or custom components
 * - Lazy loading with viewport detection
 * - Fade-in transition on load
 * - Error state with fallback
 * - Aspect ratio preservation
 * - Theme-aware placeholder colors
 *
 * @version 1.0.0
 * @updated 2026-02-14
 *
 * @example
 * ```tsx
 * // Basic usage
 * <CachedImage
 *   source={{ uri: 'https://example.com/photo.jpg' }}
 *   style={{ width: 200, height: 200 }}
 * />
 *
 * // With blur placeholder
 * <CachedImage
 *   source={{ uri: imageUrl }}
 *   placeholder={blurhash}
 *   transition={300}
 *   style={{ width: '100%', aspectRatio: 16/9 }}
 * />
 *
 * // With fallback
 * <CachedImage
 *   source={{ uri: avatarUrl }}
 *   fallbackIcon="user"
 *   circular
 *   size={48}
 * />
 * ```
 */

import React, { useState, useCallback, useMemo } from 'react';
import { View, ViewStyle, StyleSheet, type AccessibilityRole } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  FadeIn,
} from 'react-native-reanimated';
import { Image, ImageContentFit, ImageSource } from 'expo-image';
import { Icon } from './Icon';
import { useTheme } from '../theme';
import { spacing, borderRadius } from '../tokens';
import { withOpacity } from '../utils/colorUtils';

// ============================================================================
// TYPES
// ============================================================================

export interface CachedImageProps {
  /** Image source (URI or require) */
  source: ImageSource | string | null | undefined;
  /** Blurhash or thumbhash placeholder string */
  placeholder?: string;
  /** Placeholder color when no blurhash available */
  placeholderColor?: string;
  /** Transition duration in ms (crossfade on load) */
  transition?: number;
  /** Content fit mode */
  contentFit?: ImageContentFit;
  /** Cache policy */
  cachePolicy?: 'none' | 'disk' | 'memory' | 'memory-disk';
  /** Fallback icon name when image fails to load */
  fallbackIcon?: string;
  /** Fallback icon size */
  fallbackIconSize?: number;
  /** Make image circular */
  circular?: boolean;
  /** Shorthand size (sets width & height equally) */
  size?: number;
  /** Style override */
  style?: ViewStyle;
  /** Accessible description */
  accessibilityLabel?: string;
  /** Whether the image should be exposed to assistive technology */
  accessible?: boolean;
  /** Accessibility role override when exposed */
  accessibilityRole?: AccessibilityRole;
  /** Called when image loads */
  onLoad?: () => void;
  /** Called on error */
  onError?: (error: any) => void;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const CachedImage: React.FC<CachedImageProps> = ({
  source,
  placeholder,
  placeholderColor,
  transition = 200,
  contentFit = 'cover',
  cachePolicy = 'memory-disk',
  fallbackIcon = 'image',
  fallbackIconSize = 24,
  circular = false,
  size,
  style,
  accessibilityLabel,
  accessible = true,
  accessibilityRole = 'image',
  onLoad,
  onError,
}) => {
  const { theme } = useTheme();
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  const bgColor = placeholderColor || theme.colors.surface.secondary;

  // Normalize source
  const imageSource = useMemo((): ImageSource | undefined => {
    if (!source) return undefined;
    if (typeof source === 'string') return { uri: source };
    return source;
  }, [source]);

  const handleLoad = useCallback(() => {
    setIsLoaded(true);
    setHasError(false);
    onLoad?.();
  }, [onLoad]);

  const handleError = useCallback(
    (error: any) => {
      setHasError(true);
      onError?.(error);
    },
    [onError]
  );

  // Container style
  const containerStyle = useMemo(
    (): ViewStyle => ({
      overflow: 'hidden',
      backgroundColor: bgColor,
      ...(size ? { width: size, height: size } : {}),
      ...(circular ? { borderRadius: size ? size / 2 : borderRadius.full } : {}),
    }),
    [bgColor, size, circular]
  );

  // Error/empty state
  if (hasError || !imageSource) {
    return (
      <View
        style={[containerStyle, styles.fallback, style]}
        accessible={accessible}
        importantForAccessibility={accessible ? 'auto' : 'no-hide-descendants'}
        accessibilityLabel={accessible ? accessibilityLabel || 'Image unavailable' : undefined}
        accessibilityRole={accessible ? accessibilityRole : undefined}
      >
        <Icon name={fallbackIcon} size={fallbackIconSize} color={theme.colors.text.disabled} />
      </View>
    );
  }

  return (
    <View
      style={[containerStyle, style]}
      accessible={accessible}
      importantForAccessibility={accessible ? 'auto' : 'no-hide-descendants'}
      accessibilityRole={accessible ? accessibilityRole : undefined}
      accessibilityLabel={accessible ? accessibilityLabel : undefined}
    >
      <Image
        source={imageSource}
        placeholder={placeholder ? { blurhash: placeholder } : undefined}
        contentFit={contentFit}
        transition={transition}
        cachePolicy={cachePolicy}
        style={StyleSheet.absoluteFill}
        onLoad={handleLoad}
        onError={handleError}
        recyclingKey={typeof source === 'string' ? source : undefined}
      />
    </View>
  );
};

// ============================================================================
// AVATAR VARIANT
// ============================================================================

export interface CachedAvatarProps {
  /** Image URI */
  uri?: string | null;
  /** Display name for fallback initials */
  name?: string;
  /** Avatar size */
  size?: number;
  /** Placeholder blurhash */
  placeholder?: string;
  /** Style override */
  style?: ViewStyle;
}

/**
 * Optimized avatar image with initials fallback.
 */
export const CachedAvatar: React.FC<CachedAvatarProps> = ({
  uri,
  name,
  size = 40,
  placeholder,
  style,
}) => {
  const { theme } = useTheme();
  const initialsStyle = useMemo(
    () => ({
      color: theme.colors.interactive.primary,
      fontSize: size * 0.4,
      fontWeight: '600' as const,
    }),
    [size, theme.colors.interactive.primary]
  );

  if (!uri) {
    // Show initials
    const initials = name
      ? name
          .split(' ')
          .map((w) => w[0])
          .slice(0, 2)
          .join('')
          .toUpperCase()
      : '?';

    return (
      <View
        style={[
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: withOpacity(theme.colors.interactive.primary, 0.15),
            alignItems: 'center',
            justifyContent: 'center',
          },
          style,
        ]}
        accessibilityLabel={name || 'Avatar'}
        accessibilityRole="image"
      >
        <Animated.Text style={initialsStyle}>{initials}</Animated.Text>
      </View>
    );
  }

  return (
    <CachedImage
      source={uri}
      placeholder={placeholder}
      circular
      size={size}
      fallbackIcon="user"
      fallbackIconSize={size * 0.5}
      accessibilityLabel={name || 'Avatar'}
      style={style}
    />
  );
};

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default CachedImage;
