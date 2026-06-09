/**
 * Design System V2 - Skeleton Composition Helpers
 *
 * Easy-to-compose skeleton loading placeholders.
 *
 * Usage:
 *   <SkeletonGroup loading={isLoading}>
 *     <Skeleton.Avatar size={48} />
 *     <Skeleton.Text lines={3} />
 *     <Skeleton.Button />
 *   </SkeletonGroup>
 *
 * When loading=false, children are rendered normally.
 *
 * @version 1.0.0
 * @updated 2026-02-09
 */

import React, { useEffect, useMemo } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withDelay,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import { useTheme } from '../theme';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { spacing, borderRadius } from '../tokens';

// ============================================================================
// SHIMMER ANIMATION HOOK
// ============================================================================

function useSkeletonShimmer(reducedMotion: boolean) {
  const shimmer = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) return;
    shimmer.value = withRepeat(
      withTiming(1, { duration: 1200, easing: Easing.bezier(0.4, 0, 0.6, 1) }),
      -1
    );
  }, [reducedMotion]);

  return shimmer;
}

// ============================================================================
// SKELETON GROUP
// ============================================================================

export type SkeletonAnimation = 'pulse' | 'shimmer' | 'wave';

export interface SkeletonGroupProps {
  loading: boolean;
  children: React.ReactNode;
  animation?: SkeletonAnimation;
  spacing?: number;
}

export const SkeletonGroup: React.FC<SkeletonGroupProps> = ({
  loading,
  children,
  animation = 'pulse',
  spacing: gap = spacing[3],
}) => {
  if (!loading) return <>{children}</>;

  return (
    <View style={{ gap }} accessibilityLabel="Loading content" accessibilityRole="progressbar">
      {children}
    </View>
  );
};

// ============================================================================
// BASE SKELETON ELEMENT
// ============================================================================

interface SkeletonBaseProps {
  width?: number | string;
  height?: number | string;
  borderRadius?: number;
  style?: ViewStyle;
}

const SkeletonBase: React.FC<SkeletonBaseProps> = ({
  width = '100%',
  height = 16,
  borderRadius: radius = borderRadius.sm,
  style,
}) => {
  const { theme } = useTheme();
  const { reduceMotion, screenReader } = useAccessibilitySnapshot();
  const opacity = useSharedValue(0.3);
  const shouldAnimate = !reduceMotion && !screenReader;

  useEffect(() => {
    if (shouldAnimate) {
      opacity.value = withRepeat(
        withTiming(0.7, { duration: 800, easing: Easing.inOut(Easing.ease) }),
        -1,
        true
      );
    } else {
      opacity.value = 0.7;
    }
  }, [opacity, shouldAnimate]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          width: width as any,
          height: height as any,
          borderRadius: radius,
          backgroundColor: theme.colors.surface.secondary,
          borderCurve: 'continuous',
        },
        animatedStyle,
        style,
      ]}
    />
  );
};

// ============================================================================
// SKELETON COMPONENTS
// ============================================================================

// --- Avatar ---
interface SkeletonAvatarProps {
  size?: number;
  shape?: 'circle' | 'square';
}

const SkeletonAvatar: React.FC<SkeletonAvatarProps> = ({ size = 48, shape = 'circle' }) => {
  return (
    <SkeletonBase
      width={size}
      height={size}
      borderRadius={shape === 'circle' ? size / 2 : borderRadius.md}
    />
  );
};

// --- Text ---
interface SkeletonTextProps {
  lines?: number;
  lastLineWidth?: number | string;
  lineHeight?: number;
  gap?: number;
}

const SkeletonText: React.FC<SkeletonTextProps> = ({
  lines = 3,
  lastLineWidth = '60%',
  lineHeight = 14,
  gap = spacing[2],
}) => {
  return (
    <View style={{ gap }}>
      {Array.from({ length: lines }, (_, i) => (
        <SkeletonBase
          key={i}
          width={i === lines - 1 ? lastLineWidth : '100%'}
          height={lineHeight}
        />
      ))}
    </View>
  );
};

// --- Button ---
interface SkeletonButtonProps {
  width?: number | string;
  height?: number;
  variant?: 'full' | 'compact';
}

const SkeletonButton: React.FC<SkeletonButtonProps> = ({ width, height, variant = 'full' }) => {
  const w = width || (variant === 'full' ? '100%' : 120);
  const h = height || (variant === 'full' ? 48 : 36);

  return <SkeletonBase width={w} height={h} borderRadius={borderRadius.md} />;
};

// --- Circle ---
interface SkeletonCircleProps {
  size?: number;
}

const SkeletonCircle: React.FC<SkeletonCircleProps> = ({ size = 40 }) => {
  return <SkeletonBase width={size} height={size} borderRadius={size / 2} />;
};

// --- Rect ---
interface SkeletonRectProps {
  width?: number | string;
  height?: number | string;
  radius?: number;
}

const SkeletonRect: React.FC<SkeletonRectProps> = ({
  width = '100%',
  height = 100,
  radius = borderRadius.md,
}) => {
  return <SkeletonBase width={width} height={height} borderRadius={radius} />;
};

// --- Image ---
interface SkeletonImageProps {
  width?: number | string;
  height?: number;
  aspectRatio?: number;
}

const SkeletonImage: React.FC<SkeletonImageProps> = ({
  width = '100%',
  height,
  aspectRatio = 16 / 9,
}) => {
  return (
    <SkeletonBase
      width={width}
      height={height || undefined}
      borderRadius={borderRadius.md}
      style={height ? undefined : { aspectRatio }}
    />
  );
};

// --- Card (Pre-built) ---
interface SkeletonCardProps {
  showAvatar?: boolean;
  lines?: number;
  showImage?: boolean;
}

const SkeletonCard: React.FC<SkeletonCardProps> = ({
  showAvatar = true,
  lines = 2,
  showImage = false,
}) => {
  const { theme } = useTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface.primary,
          borderRadius: borderRadius.md,
          padding: spacing[3],
        },
      ]}
    >
      {showImage && <SkeletonImage width="100%" height={140} />}
      <View style={[styles.cardContent, showImage ? { marginTop: spacing[3] } : undefined]}>
        {showAvatar && (
          <View style={styles.cardHeader}>
            <SkeletonAvatar size={40} />
            <View style={{ flex: 1, marginLeft: spacing[3], gap: spacing[1.5] }}>
              <SkeletonBase width="60%" height={14} />
              <SkeletonBase width="40%" height={12} />
            </View>
          </View>
        )}
        <View style={{ marginTop: showAvatar ? spacing[3] : 0 }}>
          <SkeletonText lines={lines} />
        </View>
      </View>
    </View>
  );
};

// --- ListItem (Pre-built) ---
interface SkeletonListItemProps {
  showAvatar?: boolean;
  showTrailing?: boolean;
}

const SkeletonListItem: React.FC<SkeletonListItemProps> = ({
  showAvatar = true,
  showTrailing = false,
}) => {
  return (
    <View style={styles.listItem}>
      {showAvatar && <SkeletonAvatar size={40} />}
      <View style={{ flex: 1, marginLeft: showAvatar ? spacing[3] : 0, gap: spacing[1.5] }}>
        <SkeletonBase width="70%" height={14} />
        <SkeletonBase width="50%" height={12} />
      </View>
      {showTrailing && <SkeletonBase width={60} height={28} borderRadius={borderRadius.sm} />}
    </View>
  );
};

// ============================================================================
// SKELETON NAMESPACE
// ============================================================================

export const Skeleton = {
  Avatar: SkeletonAvatar,
  Text: SkeletonText,
  Button: SkeletonButton,
  Circle: SkeletonCircle,
  Rect: SkeletonRect,
  Image: SkeletonImage,
  Card: SkeletonCard,
  ListItem: SkeletonListItem,
  Base: SkeletonBase,
};

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
  },
  cardContent: {},
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
});

export default Skeleton;
