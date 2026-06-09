/**
 * Design System V2 - SkeletonCard Component
 *
 * Premium skeleton loading placeholder with smooth shimmer animation.
 *
 * Features:
 * - Smooth Reanimated shimmer pulse animation
 * - Customizable number of lines
 * - Variable line widths for realistic appearance
 * - Multiple variants (card, list, avatar, text)
 * - Theme-aware colors
 * - Accessibility support (reduced motion)
 * - 100% Token Compliance - No hardcoded colors or dimensions
 *
 * @version 8.0.0 - Premium Edition (Token Compliant)
 * @updated 2025-12-25
 */

import React, { useEffect, useMemo } from 'react';
import { View, ViewStyle, StyleSheet } from 'react-native';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
} from 'react-native-reanimated';
import { useTheme } from '../theme';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { spacing, borderRadius, featureSizes, feedbackSizes } from '../tokens';
import { semanticOpacity } from '../tokens';

export type SkeletonVariant = 'card' | 'list' | 'avatar' | 'text' | 'custom';

export interface SkeletonCardProps {
  variant?: SkeletonVariant;
  lines?: number;
  height?: number;
  showAvatar?: boolean;
  avatarSize?: number;
  lineWidths?: number[]; // Percentage widths for each line (0-100)
  animated?: boolean;
  style?: ViewStyle;
}

// Default line widths for realistic appearance
const DEFAULT_LINE_WIDTHS = [100, 85, 70];

export const SkeletonCard: React.FC<SkeletonCardProps> = ({
  variant = 'card',
  lines = 3,
  height,
  showAvatar = false,
  avatarSize,
  lineWidths = DEFAULT_LINE_WIDTHS,
  animated = true,
  style,
}) => {
  const { theme } = useTheme();
  const { reduceMotion, screenReader } = useAccessibilitySnapshot();
  const shouldAnimate = animated && !reduceMotion && !screenReader;

  // Animation using Reanimated
  const opacity = useSharedValue<number>(semanticOpacity.skeleton.min);

  useEffect(() => {
    if (shouldAnimate) {
      opacity.value = withRepeat(
        withSequence(
          withTiming(semanticOpacity.skeleton.max, { duration: 800, easing: Easing.ease }),
          withTiming(semanticOpacity.skeleton.min, { duration: 800, easing: Easing.ease })
        ),
        -1,
        false
      );
    } else {
      opacity.value = semanticOpacity.skeleton.max;
    }
  }, [opacity, shouldAnimate]);

  const animatedOpacity = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  // Resolve avatar size from tokens
  const resolvedAvatarSize = avatarSize ?? featureSizes.summaryCard.iconSize.md; // 40px

  // Container style using tokens
  const containerStyle = useMemo(
    (): ViewStyle => ({
      backgroundColor: theme.colors.surface.secondary,
      borderRadius: borderRadius.lg,
      padding: spacing[4],
      ...(height && { height }),
    }),
    [theme, height]
  );

  // Line style using tokens
  const lineStyle = useMemo(
    (): ViewStyle => ({
      backgroundColor: theme.colors.border.primary,
      borderRadius: borderRadius.sm,
      height: feedbackSizes.skeletonLine.height,
    }),
    [theme]
  );

  // Avatar style using tokens
  const avatarStyle = useMemo(
    (): ViewStyle => ({
      width: resolvedAvatarSize,
      height: resolvedAvatarSize,
      borderRadius: resolvedAvatarSize / 2,
      backgroundColor: theme.colors.border.primary,
      marginRight: spacing[3],
    }),
    [theme, resolvedAvatarSize]
  );

  // Get line width percentage
  const getLineWidth = (index: number): `${number}%` => {
    const width = lineWidths[index] ?? lineWidths[lineWidths.length - 1] ?? 100;
    return `${width}%` as `${number}%`;
  };

  // Render avatar skeleton
  const renderAvatar = () => {
    if (!showAvatar && variant !== 'avatar') return null;

    return <Reanimated.View style={[avatarStyle, animatedOpacity]} />;
  };

  // Render lines
  const renderLines = () => {
    if (variant === 'avatar') return null;

    return Array.from({ length: lines }).map((_, index) => (
      <Reanimated.View
        key={`skeleton-line-${index}`}
        style={[
          lineStyle,
          {
            width: getLineWidth(index),
            marginBottom: index === lines - 1 ? 0 : spacing[2],
          },
          animatedOpacity,
        ]}
      />
    ));
  };

  // Different layouts based on variant
  const renderContent = () => {
    switch (variant) {
      case 'list':
        return (
          <View style={styles.listLayout}>
            {renderAvatar()}
            <View style={styles.linesContainer}>{renderLines()}</View>
          </View>
        );
      case 'avatar':
        return renderAvatar();
      case 'text':
        return renderLines();
      case 'card':
      case 'custom':
      default:
        return (
          <>
            {showAvatar && <View style={{ marginBottom: spacing[3] }}>{renderAvatar()}</View>}
            {renderLines()}
          </>
        );
    }
  };

  return (
    <View
      style={[containerStyle, style]}
      accessibilityRole="progressbar"
      accessibilityLabel="Loading content"
    >
      {renderContent()}
    </View>
  );
};

const styles = StyleSheet.create({
  listLayout: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  linesContainer: {
    flex: 1,
  },
});

export default SkeletonCard;
