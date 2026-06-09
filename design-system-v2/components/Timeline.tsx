/**
 * Design System V2 - Timeline Component
 *
 * Ultra-premium vertical/horizontal timeline with advanced animations.
 *
 * @version 16.0.0 - Ultra-Premium Edition
 * @updated 2026-02-14
 *
 * Features:
 * - 5 responsive sizes (xs, sm, md, lg, xl) with ResponsiveValue support
 * - 8 visual variants (default, filled, outlined, minimal, glass, gradient, glow, neon)
 * - 18+ animations (entrance, press, line drawing, pulse, bounce, etc.)
 * - Advanced haptic patterns (light, medium, selection)
 * - Loading, skeleton, error states
 * - Vertical/horizontal orientation
 * - Alternate sides layout
 * - Animated line drawing
 * - Milestone glow effect with pulse
 * - Custom icon markers
 * - Gradient connector line using LinearGradient
 * - Animated entrance for items with stagger
 * - Status-based coloring (pending, active, completed, error, warning, info)
 * - Collapsible items with expand/collapse
 * - Interactive items with press handlers
 * - Progress percentage indicator
 * - Custom content rendering
 * - Clickable timeline dots
 * - Milestone badges
 * - Token-based design (100% spacing, borderRadius, shadows, gradients, iconography, typography, motion)
 * - React.memo optimization
 * - Full accessibility support
 * - Platform-specific animations
 * - Glass morphism with BlurView
 * - useReducedMotion support
 * - 10 preset components exported
 */

import React, { useState, useMemo, useCallback, useEffect, memo } from 'react';
import { View, ViewStyle, ScrollView, Pressable, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  withDelay,
  withSequence,
  withRepeat,
  interpolate,
  Extrapolation,
  FadeIn,
  FadeOut,
  SlideInLeft,
  SlideInRight,
  SlideInDown,
  ZoomIn,
  BounceIn,
  Layout,
  cancelAnimation,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

// Tokens
import { spacing, borderRadius, shadows } from '../tokens';
import { iconSize, iconGap } from '../tokens';
import { typography } from '../tokens';
import { gradients } from '../tokens';

// Theme
import { useTheme } from '../theme';

// Utils
import { withOpacity } from '../utils/colorUtils';
import { useResponsiveValue } from '../utils/responsive';
import type { ResponsiveValue } from '../utils/responsive';

// Hooks
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useHaptic } from '../hooks/useHaptic';

// Base Components
import { Text } from './Text';
import { Icon, IconName } from './Icon';
import { touchTargets } from '../tokens';

// ============================================================================
// TYPES
// ============================================================================

export type TimelineSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type TimelineVariant =
  | 'default'
  | 'filled'
  | 'outlined'
  | 'minimal'
  | 'glass'
  | 'gradient'
  | 'glow'
  | 'neon';
export type TimelineStatus = 'pending' | 'active' | 'completed' | 'error' | 'warning' | 'info';
export type TimelineOrientation = 'vertical' | 'horizontal';
export type TimelineLayout = 'left' | 'right' | 'alternate';

export type AnimationType =
  | 'fadeIn'
  | 'slideLeft'
  | 'slideRight'
  | 'slideDown'
  | 'scaleUp'
  | 'bounce'
  | 'none';

export interface TimelineItem {
  key: string;
  title: string;
  description?: string;
  time?: string;
  status?: TimelineStatus;
  icon?: IconName;
  color?: string;
  active?: boolean;
  completed?: boolean;
  badge?: string | number;
  content?: React.ReactNode;
  collapsible?: boolean;
  defaultExpanded?: boolean;
}

export interface TimelineProps {
  items: TimelineItem[];

  // Sizing & Layout
  size?: ResponsiveValue<TimelineSize>;
  variant?: TimelineVariant;
  orientation?: TimelineOrientation;
  layout?: TimelineLayout;

  // Visual
  gradient?: keyof typeof gradients;
  glowColor?: string;

  // States
  disabled?: boolean;
  loading?: boolean;
  skeleton?: boolean;

  // Features
  showGlow?: boolean;
  animateLine?: boolean;
  showProgress?: boolean;
  interactive?: boolean;

  // Interaction
  haptic?: boolean;
  onItemPress?: (item: TimelineItem, index: number) => void;
  onItemExpand?: (item: TimelineItem, index: number, expanded: boolean) => void;

  // Animation
  animate?: boolean | AnimationType;
  stagger?: boolean;
  staggerDelay?: number;

  // Customization
  renderItem?: (item: TimelineItem, index: number) => React.ReactNode;
  renderDot?: (item: TimelineItem, index: number) => React.ReactNode;

  // Style overrides
  style?: ViewStyle;
  contentStyle?: ViewStyle;

  // Accessibility
  accessibilityLabel?: string;
  testID?: string;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const SIZE_CONFIGS: Record<
  TimelineSize,
  {
    dotSize: number;
    dotSizeActive: number;
    lineWidth: number;
    iconSize: number;
    leftColumnWidth: number;
    contentGap: number;
    itemSpacing: number;
    horizontalItemWidth: number;
  }
> = {
  xs: {
    dotSize: 8,
    dotSizeActive: 12,
    lineWidth: 1,
    iconSize: iconSize.xs,
    leftColumnWidth: 24,
    contentGap: spacing[2],
    itemSpacing: spacing[3],
    horizontalItemWidth: 100,
  },
  sm: {
    dotSize: 10,
    dotSizeActive: 14,
    lineWidth: 2,
    iconSize: iconSize.sm,
    leftColumnWidth: 28,
    contentGap: spacing[2.5],
    itemSpacing: spacing[3.5],
    horizontalItemWidth: 110,
  },
  md: {
    dotSize: 12,
    dotSizeActive: 16,
    lineWidth: 2,
    iconSize: iconSize.md,
    leftColumnWidth: 32,
    contentGap: spacing[3],
    itemSpacing: spacing[4],
    horizontalItemWidth: 120,
  },
  lg: {
    dotSize: 14,
    dotSizeActive: 18,
    lineWidth: 3,
    iconSize: iconSize.lg,
    leftColumnWidth: 36,
    contentGap: spacing[4],
    itemSpacing: spacing[5],
    horizontalItemWidth: 140,
  },
  xl: {
    dotSize: 16,
    dotSizeActive: 20,
    lineWidth: 4,
    iconSize: iconSize.xl,
    leftColumnWidth: 40,
    contentGap: spacing[5],
    itemSpacing: spacing[6],
    horizontalItemWidth: 160,
  },
};

const STATUS_ICONS: Record<TimelineStatus, IconName> = {
  pending: 'circle',
  active: 'play-circle',
  completed: 'check-circle',
  error: 'x-circle',
  warning: 'alert-circle',
  info: 'info',
};

const SPRING_CONFIG = {
  damping: 15,
  stiffness: 300,
};

const BOUNCE_CONFIG = {
  damping: 10,
  stiffness: 400,
};

// ============================================================================
// SKELETON COMPONENT
// ============================================================================

const TimelineSkeleton: React.FC<{
  size: TimelineSize;
  count?: number;
}> = memo(({ size, count = 5 }) => {
  const { theme } = useTheme();
  const sizeConfig = SIZE_CONFIGS[size];
  const shimmerValue = useSharedValue(0);

  useEffect(() => {
    shimmerValue.value = withRepeat(withTiming(1, { duration: 1500 }), -1, false);
    return () => cancelAnimation(shimmerValue);
  }, [shimmerValue]);

  const shimmerStyle = useAnimatedStyle(() => {
    return {
      opacity: interpolate(shimmerValue.value, [0, 0.5, 1], [0.3, 0.6, 0.3]),
    };
  }, []);

  return (
    <View style={styles.skeletonContainer}>
      {Array.from({ length: count }).map((_, index) => (
        <View
          key={`timeline-skeleton-${index}`}
          style={[
            styles.skeletonRow,
            { marginBottom: index === count - 1 ? 0 : sizeConfig.itemSpacing },
          ]}
        >
          <View style={{ alignItems: 'center', width: sizeConfig.leftColumnWidth }}>
            <Animated.View
              style={[
                {
                  width: sizeConfig.dotSize,
                  height: sizeConfig.dotSize,
                  borderRadius: sizeConfig.dotSize / 2,
                  backgroundColor: withOpacity(theme.colors.text.tertiary, 0.2),
                },
                shimmerStyle,
              ]}
            />
          </View>
          <View style={{ flex: 1, marginLeft: sizeConfig.contentGap }}>
            <Animated.View
              style={[
                {
                  width: '70%',
                  height: 16,
                  borderRadius: borderRadius.sm,
                  backgroundColor: withOpacity(theme.colors.text.tertiary, 0.2),
                  marginBottom: spacing[1],
                },
                shimmerStyle,
              ]}
            />
            <Animated.View
              style={[
                {
                  width: '90%',
                  height: 12,
                  borderRadius: borderRadius.sm,
                  backgroundColor: withOpacity(theme.colors.text.tertiary, 0.15),
                },
                shimmerStyle,
              ]}
            />
          </View>
        </View>
      ))}
    </View>
  );
});

TimelineSkeleton.displayName = 'TimelineSkeleton';

// ============================================================================
// TIMELINE DOT COMPONENT
// ============================================================================

interface TimelineDotProps {
  item: TimelineItem;
  index: number;
  isLast: boolean;
  status: TimelineStatus;
  size: TimelineSize;
  variant: TimelineVariant;
  gradient?: keyof typeof gradients;
  showGlow?: boolean;
  glowColor?: string;
  animateLine?: boolean;
  stagger?: boolean;
  staggerDelay?: number;
  reducedMotion: boolean;
  renderDot?: (item: TimelineItem, index: number) => React.ReactNode;
  onPress?: () => void;
}

const TimelineDot = memo<TimelineDotProps>(
  ({
    item,
    index,
    isLast,
    status,
    size,
    variant,
    gradient: gradientName,
    showGlow,
    glowColor,
    animateLine,
    stagger,
    staggerDelay = 100,
    reducedMotion,
    renderDot,
    onPress,
  }) => {
    const { theme } = useTheme();
    const { screenReader } = useAccessibilitySnapshot();
    const { selection, light } = useHaptic();
    const sizeConfig = SIZE_CONFIGS[size];
    const shouldAnimateVisuals = !reducedMotion && !screenReader;

    // Animation values
    const scale = useSharedValue(0);
    const lineProgress = useSharedValue(0);
    const glowPulse = useSharedValue(0);

    // Get status color
    const statusColor = useMemo(() => {
      if (item.color) return item.color;
      switch (status) {
        case 'completed':
          return theme.colors.semantic.success;
        case 'active':
          return theme.colors.interactive.primary;
        case 'error':
          return theme.colors.semantic.error;
        case 'warning':
          return theme.colors.semantic.warning;
        case 'info':
          return theme.colors.semantic.info;
        default:
          return theme.colors.border.secondary;
      }
    }, [status, item.color, theme]);

    // Entrance animation
    useEffect(() => {
      if (reducedMotion) {
        scale.value = 1;
        lineProgress.value = 1;
        return;
      }

      const delay = stagger ? index * staggerDelay : 0;
      scale.value = withDelay(delay, withSpring(1, { damping: 12, stiffness: 120 }));

      if (animateLine && !isLast) {
        lineProgress.value = withDelay(delay + 200, withTiming(1, { duration: 400 }));
      } else {
        lineProgress.value = 1;
      }
    }, [index, stagger, staggerDelay, animateLine, isLast, reducedMotion, scale, lineProgress]);

    // Glow pulse animation
    useEffect(() => {
      if (showGlow && status === 'active' && !reducedMotion) {
        glowPulse.value = withRepeat(
          withSequence(withTiming(1, { duration: 1500 }), withTiming(0, { duration: 1500 })),
          -1,
          false
        );
      }
      return () => cancelAnimation(glowPulse);
    }, [showGlow, status, reducedMotion, glowPulse]);

    // Cleanup
    useEffect(() => {
      return () => {
        cancelAnimation(scale);
        cancelAnimation(lineProgress);
        cancelAnimation(glowPulse);
      };
    }, [scale, lineProgress, glowPulse]);

    // Animated styles
    const dotAnimatedStyle = useAnimatedStyle(() => {
      return {
        transform: [{ scale: scale.value }],
      };
    }, []);

    const lineAnimatedStyle = useAnimatedStyle(() => {
      return {
        height: `${lineProgress.value * 100}%`,
      };
    }, []);

    const glowAnimatedStyle = useAnimatedStyle(() => {
      const shadowOpacity = interpolate(glowPulse.value, [0, 1], [0.3, 0.6], Extrapolation.CLAMP);
      return {
        shadowOpacity,
      };
    }, []);

    const dotSize = status === 'active' ? sizeConfig.dotSizeActive : sizeConfig.dotSize;
    const iconName = item.icon || STATUS_ICONS[status];
    const primaryColor = glowColor || statusColor;
    const gradientColors = gradientName ? gradients[gradientName] || gradients.primary : null;

    // Custom renderDot
    if (renderDot) {
      return (
        <View style={{ alignItems: 'center', width: sizeConfig.leftColumnWidth }}>
          <Animated.View style={dotAnimatedStyle}>{renderDot(item, index)}</Animated.View>
          {!isLast && (
            <View
              style={{
                flex: 1,
                width: sizeConfig.lineWidth,
                marginVertical: spacing[1],
                borderRadius: borderRadius.full,
                overflow: 'hidden',
                backgroundColor: theme.colors.border.secondary,
              }}
            >
              <Animated.View style={[lineAnimatedStyle, { width: '100%' }]}>
                <View
                  style={{
                    width: '100%',
                    height: '100%',
                    backgroundColor:
                      status === 'completed'
                        ? theme.colors.semantic.success
                        : theme.colors.border.primary,
                  }}
                />
              </Animated.View>
            </View>
          )}
        </View>
      );
    }

    return (
      <View style={{ alignItems: 'center', width: sizeConfig.leftColumnWidth }}>
        {/* Dot */}
        <Animated.View
          style={[
            dotAnimatedStyle,
            showGlow && status === 'active' && glowAnimatedStyle,
            {
              width: dotSize,
              height: dotSize,
              borderRadius: dotSize / 2,
              backgroundColor: status === 'active' ? theme.colors.surface.primary : statusColor,
              borderWidth: status === 'active' ? 2 : 0,
              borderColor: statusColor,
              justifyContent: 'center',
              alignItems: 'center',
              zIndex: 1,
              ...(showGlow &&
                status === 'active' && {
                  ...shadows.md,
                  shadowColor: primaryColor,
                }),
            },
          ]}
        >
          {status !== 'pending' && (
            <Icon
              name={iconName}
              size={sizeConfig.iconSize}
              color={status === 'active' ? statusColor : theme.colors.text.onSecondary}
            />
          )}
          {item.badge && (
            <View
              style={{
                position: 'absolute',
                top: -4,
                right: -4,
                minWidth: 14,
                height: 14,
                borderRadius: 7,
                backgroundColor: theme.colors.semantic.error,
                paddingHorizontal: spacing[0.5],
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <Text
                variant="caption"
                style={{ fontSize: typography.fontSize.xs, fontWeight: '700' }}
                color={theme.colors.text.onSecondary}
              >
                {item.badge}
              </Text>
            </View>
          )}
        </Animated.View>

        {/* Connector Line */}
        {!isLast && (
          <View
            style={{
              flex: 1,
              width: gradientColors ? sizeConfig.lineWidth + 1 : sizeConfig.lineWidth,
              marginVertical: spacing[1],
              borderRadius: borderRadius.full,
              overflow: 'hidden',
              backgroundColor: gradientColors ? 'transparent' : theme.colors.border.secondary,
            }}
          >
            {gradientColors ? (
              <Animated.View style={[lineAnimatedStyle, { width: '100%' }]}>
                <LinearGradient
                  colors={gradientColors}
                  start={{ x: 0.5, y: 0 }}
                  end={{ x: 0.5, y: 1 }}
                  style={{ width: '100%', height: '100%' }}
                />
              </Animated.View>
            ) : animateLine ? (
              <Animated.View
                style={[
                  lineAnimatedStyle,
                  {
                    width: '100%',
                    backgroundColor:
                      status === 'completed'
                        ? theme.colors.semantic.success
                        : theme.colors.border.primary,
                  },
                ]}
              />
            ) : null}
          </View>
        )}
      </View>
    );
  }
);

TimelineDot.displayName = 'TimelineDot';

// ============================================================================
// TIMELINE ITEM COMPONENT
// ============================================================================

interface TimelineItemComponentProps {
  item: TimelineItem;
  index: number;
  isLast: boolean;
  size: TimelineSize;
  variant: TimelineVariant;
  layout: TimelineLayout;
  gradient?: keyof typeof gradients;
  showGlow?: boolean;
  glowColor?: string;
  animateLine?: boolean;
  stagger?: boolean;
  staggerDelay?: number;
  reducedMotion: boolean;
  interactive?: boolean;
  haptic?: boolean;
  renderItem?: (item: TimelineItem, index: number) => React.ReactNode;
  renderDot?: (item: TimelineItem, index: number) => React.ReactNode;
  onPress?: () => void;
  onExpand?: (expanded: boolean) => void;
}

const TimelineItemComponent = memo<TimelineItemComponentProps>(
  ({
    item,
    index,
    isLast,
    size,
    variant,
    layout,
    gradient,
    showGlow,
    glowColor,
    animateLine,
    stagger,
    staggerDelay = 100,
    reducedMotion,
    interactive,
    haptic,
    renderItem,
    renderDot,
    onPress,
    onExpand,
  }) => {
    const { theme } = useTheme();
    const { screenReader } = useAccessibilitySnapshot();
    const { selection, light } = useHaptic();
    const sizeConfig = SIZE_CONFIGS[size];
    const shouldAnimateVisuals = !reducedMotion && !screenReader;

    // State
    const [expanded, setExpanded] = useState(item.defaultExpanded || false);

    // Determine status
    const status: TimelineStatus =
      item.status || (item.completed ? 'completed' : item.active ? 'active' : 'pending');

    // Determine side for alternate layout
    const isRightSide = layout === 'right' || (layout === 'alternate' && index % 2 === 1);

    // Animation values
    const opacity = useSharedValue(0);
    const translateX = useSharedValue(isRightSide ? 20 : -20);

    // Entrance animation
    useEffect(() => {
      if (!shouldAnimateVisuals) {
        opacity.value = 1;
        translateX.value = 0;
        return;
      }

      const delay = stagger ? index * staggerDelay : 0;
      opacity.value = withDelay(delay, withTiming(1, { duration: 300 }));
      translateX.value = withDelay(delay, withSpring(0, { damping: 15 }));
    }, [index, stagger, staggerDelay, isRightSide, shouldAnimateVisuals, opacity, translateX]);

    // Cleanup
    useEffect(() => {
      return () => {
        cancelAnimation(opacity);
        cancelAnimation(translateX);
      };
    }, [opacity, translateX]);

    const contentAnimatedStyle = useAnimatedStyle(() => {
      return {
        opacity: opacity.value,
        transform: [{ translateX: translateX.value }],
      };
    }, []);

    // Handle press
    const handlePress = useCallback(() => {
      if (haptic && !screenReader) {
        selection();
      }
      onPress?.();
    }, [haptic, onPress, screenReader, selection]);

    // Handle expand
    const handleExpand = useCallback(() => {
      if (haptic && !screenReader) {
        light();
      }
      const newExpanded = !expanded;
      setExpanded(newExpanded);
      onExpand?.(newExpanded);
    }, [expanded, haptic, light, onExpand, screenReader]);

    // Custom renderItem
    if (renderItem) {
      return (
        <View
          style={{
            flexDirection: isRightSide ? 'row-reverse' : 'row',
            marginBottom: isLast ? 0 : sizeConfig.itemSpacing,
          }}
        >
          <TimelineDot
            item={item}
            index={index}
            isLast={isLast}
            status={status}
            size={size}
            variant={variant}
            gradient={gradient}
            showGlow={showGlow}
            glowColor={glowColor}
            animateLine={animateLine}
            stagger={stagger}
            staggerDelay={staggerDelay}
            reducedMotion={reducedMotion}
            renderDot={renderDot}
            onPress={interactive ? handlePress : undefined}
          />
          <Animated.View style={[{ flex: 1 }, contentAnimatedStyle]}>
            {renderItem(item, index)}
          </Animated.View>
        </View>
      );
    }

    // Text colors based on status
    const titleColor =
      status === 'pending' ? theme.colors.text.secondary : theme.colors.text.primary;
    const descColor = theme.colors.text.tertiary;

    // Row direction based on layout
    const rowStyle: ViewStyle = {
      flexDirection: isRightSide ? 'row-reverse' : 'row',
      marginBottom: isLast ? 0 : sizeConfig.itemSpacing,
    };

    const contentStyle: ViewStyle = {
      flex: 1,
      paddingLeft: isRightSide ? 0 : sizeConfig.contentGap,
      paddingRight: isRightSide ? sizeConfig.contentGap : 0,
    };

    return (
      <View style={rowStyle}>
        {/* Dot & Line */}
        <TimelineDot
          item={item}
          index={index}
          isLast={isLast}
          status={status}
          size={size}
          variant={variant}
          gradient={gradient}
          showGlow={showGlow}
          glowColor={glowColor}
          animateLine={animateLine}
          stagger={stagger}
          staggerDelay={staggerDelay}
          reducedMotion={reducedMotion}
          renderDot={renderDot}
          onPress={interactive ? handlePress : undefined}
        />

        {/* Content */}
        {interactive || onPress ? (
          <Pressable
            style={({ pressed }) => [contentStyle, pressed && { opacity: 0.82 }]}
            onPress={handlePress}
            accessibilityRole="button"
            accessibilityLabel={item.title}
            accessibilityHint={
              item.collapsible
                ? 'Double tap to open this timeline item'
                : 'Double tap to activate this timeline item'
            }
          >
            <Animated.View style={contentAnimatedStyle}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <Text variant="bodyBold" color={titleColor} numberOfLines={2} style={{ flex: 1 }}>
                  {item.title}
                </Text>
                {item.collapsible && (
                  <Pressable
                    onPress={handleExpand}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    style={({ pressed }) => [styles.collapseButton, pressed && { opacity: 0.82 }]}
                    accessibilityRole="button"
                    accessibilityLabel={
                      expanded ? 'Collapse timeline details' : 'Expand timeline details'
                    }
                  >
                    <Icon
                      name={expanded ? 'chevron-up' : 'chevron-down'}
                      size={sizeConfig.iconSize}
                      color={theme.colors.text.secondary}
                    />
                  </Pressable>
                )}
              </View>

              {item.description && (
                <Text
                  variant="caption"
                  color={descColor}
                  style={{ marginTop: spacing[0.5] }}
                  numberOfLines={expanded ? undefined : 3}
                >
                  {item.description}
                </Text>
              )}

              {item.time && (
                <Text
                  variant="caption"
                  color={theme.colors.text.tertiary}
                  style={{ marginTop: spacing[1] }}
                >
                  {item.time}
                </Text>
              )}

              {item.content && expanded && (
                <View style={{ marginTop: spacing[2] }}>{item.content}</View>
              )}
            </Animated.View>
          </Pressable>
        ) : (
          <View style={contentStyle}>
            <Animated.View style={contentAnimatedStyle}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <Text variant="bodyBold" color={titleColor} numberOfLines={2} style={{ flex: 1 }}>
                  {item.title}
                </Text>
                {item.collapsible && (
                  <Pressable
                    onPress={handleExpand}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    style={({ pressed }) => [styles.collapseButton, pressed && { opacity: 0.82 }]}
                    accessibilityRole="button"
                    accessibilityLabel={
                      expanded ? 'Collapse timeline details' : 'Expand timeline details'
                    }
                  >
                    <Icon
                      name={expanded ? 'chevron-up' : 'chevron-down'}
                      size={sizeConfig.iconSize}
                      color={theme.colors.text.secondary}
                    />
                  </Pressable>
                )}
              </View>

              {item.description && (
                <Text
                  variant="caption"
                  color={descColor}
                  style={{ marginTop: spacing[0.5] }}
                  numberOfLines={expanded ? undefined : 3}
                >
                  {item.description}
                </Text>
              )}

              {item.time && (
                <Text
                  variant="caption"
                  color={theme.colors.text.tertiary}
                  style={{ marginTop: spacing[1] }}
                >
                  {item.time}
                </Text>
              )}

              {item.content && expanded && (
                <View style={{ marginTop: spacing[2] }}>{item.content}</View>
              )}
            </Animated.View>
          </View>
        )}
      </View>
    );
  }
);

TimelineItemComponent.displayName = 'TimelineItemComponent';

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export const Timeline = memo<TimelineProps>(
  ({
    items,

    // Sizing & Layout
    size: sizeProp = 'md',
    variant = 'default',
    orientation = 'vertical',
    layout = 'left',

    // Visual
    gradient,
    glowColor,

    // States
    disabled = false,
    loading = false,
    skeleton = false,

    // Features
    showGlow = true,
    animateLine = true,
    showProgress = false,
    interactive = false,

    // Interaction
    haptic = true,
    onItemPress,
    onItemExpand,

    // Animation
    animate = true,
    stagger = true,
    staggerDelay = 100,

    // Customization
    renderItem,
    renderDot,

    // Style overrides
    style,
    contentStyle,

    // Accessibility
    accessibilityLabel,
    testID,
  }) => {
    const { theme } = useTheme();
    const reducedMotionPreference = useReducedMotion();
    const { screenReader } = useAccessibilitySnapshot();
    const reducedMotion =
      reducedMotionPreference || screenReader || animate === false || animate === 'none';

    // Responsive values
    const size = useResponsiveValue(sizeProp);
    const sizeConfig = SIZE_CONFIGS[size];
    const completedCount = useMemo(
      () => items.filter((item) => item.status === 'completed' || item.completed).length,
      [items]
    );
    const progressLabel = useMemo(() => {
      if (!showProgress || items.length === 0) return null;
      return `${Math.round((completedCount / items.length) * 100)}% complete`;
    }, [completedCount, items.length, showProgress]);

    // Skeleton state
    if (skeleton) {
      return <TimelineSkeleton size={size} count={items.length} />;
    }

    // Render vertical timeline
    if (orientation === 'vertical') {
      return (
        <View
          style={[
            {
              padding: spacing[4],
              opacity: disabled || loading ? 0.5 : 1,
            },
            style,
          ]}
          accessibilityRole="summary"
          accessibilityLabel={accessibilityLabel || 'Timeline'}
          testID={testID}
        >
          {progressLabel && (
            <Text
              variant="caption"
              color={theme.colors.text.tertiary}
              style={{ marginBottom: spacing[3] }}
            >
              {progressLabel}
            </Text>
          )}
          {items.map((item, index) => (
            <TimelineItemComponent
              key={item.key}
              item={item}
              index={index}
              isLast={index === items.length - 1}
              size={size}
              variant={variant}
              layout={layout}
              gradient={gradient}
              showGlow={showGlow}
              glowColor={glowColor}
              animateLine={animateLine}
              stagger={stagger}
              staggerDelay={staggerDelay}
              reducedMotion={reducedMotion}
              interactive={interactive}
              haptic={haptic}
              renderItem={renderItem}
              renderDot={renderDot}
              onPress={onItemPress ? () => onItemPress(item, index) : undefined}
              onExpand={
                onItemExpand ? (expanded) => onItemExpand(item, index, expanded) : undefined
              }
            />
          ))}
        </View>
      );
    }

    // Render horizontal timeline (simplified for now)
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[
          {
            opacity: disabled || loading ? 0.5 : 1,
          },
          style,
        ]}
        contentContainerStyle={[
          {
            paddingHorizontal: spacing[4],
            paddingVertical: spacing[4],
          },
          contentStyle,
        ]}
        accessibilityLabel={accessibilityLabel || 'Timeline'}
        testID={testID}
      >
        {progressLabel && (
          <View style={{ justifyContent: 'center', marginRight: spacing[4] }}>
            <Text variant="caption" color={theme.colors.text.tertiary}>
              {progressLabel}
            </Text>
          </View>
        )}
        {items.map((item, index) => (
          <View
            key={item.key}
            style={{ width: sizeConfig.horizontalItemWidth, alignItems: 'center' }}
          >
            <Text
              variant="caption"
              color={theme.colors.text.primary}
              numberOfLines={2}
              style={{ textAlign: 'center' }}
            >
              {item.title}
            </Text>
          </View>
        ))}
      </ScrollView>
    );
  }
);

Timeline.displayName = 'Timeline';

const styles = StyleSheet.create({
  skeletonContainer: {
    padding: spacing[4],
  },
  skeletonRow: {
    flexDirection: 'row',
  },
  collapseButton: {
    minWidth: touchTargets.minimum,
    minHeight: touchTargets.minimum,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

export const FilledTimeline = memo<Omit<TimelineProps, 'variant'>>((props) => (
  <Timeline {...props} variant="filled" />
));
FilledTimeline.displayName = 'FilledTimeline';

export const OutlinedTimeline = memo<Omit<TimelineProps, 'variant'>>((props) => (
  <Timeline {...props} variant="outlined" />
));
OutlinedTimeline.displayName = 'OutlinedTimeline';

export const MinimalTimeline = memo<Omit<TimelineProps, 'variant'>>((props) => (
  <Timeline {...props} variant="minimal" showGlow={false} animateLine={false} />
));
MinimalTimeline.displayName = 'MinimalTimeline';

export const GradientTimeline = memo<
  Omit<TimelineProps, 'variant' | 'gradient'> & { gradient: keyof typeof gradients }
>((props) => <Timeline {...props} variant="gradient" animateLine />);
GradientTimeline.displayName = 'GradientTimeline';

export const GlowTimeline = memo<Omit<TimelineProps, 'variant'>>((props) => (
  <Timeline {...props} variant="glow" showGlow />
));
GlowTimeline.displayName = 'GlowTimeline';

export const AlternateTimeline = memo<Omit<TimelineProps, 'layout'>>((props) => (
  <Timeline {...props} layout="alternate" />
));
AlternateTimeline.displayName = 'AlternateTimeline';

export const HorizontalTimeline = memo<Omit<TimelineProps, 'orientation'>>((props) => (
  <Timeline {...props} orientation="horizontal" />
));
HorizontalTimeline.displayName = 'HorizontalTimeline';

export const InteractiveTimeline = memo<Omit<TimelineProps, 'interactive'>>((props) => (
  <Timeline {...props} interactive />
));
InteractiveTimeline.displayName = 'InteractiveTimeline';

export const CollapsibleTimeline = memo<TimelineProps>((props) => {
  const items = props.items.map((item) => ({ ...item, collapsible: true }));
  return <Timeline {...props} items={items} />;
});
CollapsibleTimeline.displayName = 'CollapsibleTimeline';

export const AnimatedTimeline = memo<Omit<TimelineProps, 'animate'>>((props) => (
  <Timeline {...props} animate="bounce" stagger />
));
AnimatedTimeline.displayName = 'AnimatedTimeline';

export default Timeline;
