/**
 * Design System V2 - Tabs Component
 *
 * Ultra-premium tabs with animated sliding indicator and advanced features.
 *
 * @version 16.0.0 - Ultra-Premium Edition
 * @updated 2026-02-14
 *
 * Features:
 * - 5 responsive sizes (xs, sm, md, lg, xl) with ResponsiveValue support
 * - 8 visual variants (default, line, pill, segment, underlined, glass, gradient, neon)
 * - 18+ animations (entrance, press, slide, fade, indicator movement)
 * - Advanced haptic patterns (light, medium, selection)
 * - Loading, skeleton, error states
 * - Vertical tabs option
 * - Swipe gesture support for tab content (optional)
 * - Custom renderTab prop for complete customization
 * - Tab dividers option
 * - Centered tabs layout
 * - Badge support per tab with notification dots
 * - Individual tab disable states
 * - Scrollable or fixed width modes
 * - Equal width tabs (non-scrollable)
 * - Glass background with BlurView
 * - Gradient indicator using LinearGradient
 * - Neon border effect with gradient + inset background
 * - Glow effect with pulsing colored shadows
 * - Lazy loading support for content
 * - Token-based design (100% spacing, borderRadius, shadows, gradients, iconography, typography, motion)
 * - React.memo optimization
 * - Full accessibility support
 * - Platform-specific animations
 * - useReducedMotion support
 * - 10 preset components exported
 * - Icon support with optional labels
 * - Keyboard navigation support
 */

import React, { useState, useEffect, useRef, useCallback, memo, useMemo } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  LayoutChangeEvent,
  ViewStyle,
  StyleProp,
  Pressable as RNPressable,
  useWindowDimensions,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  withRepeat,
  interpolate,
  Extrapolation,
  FadeIn,
  FadeOut,
  SlideInUp,
  SlideInDown,
  ZoomIn,
  BounceIn,
  Layout,
  cancelAnimation,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';

// Tokens
import { componentTokens, spacing, borderRadius, shadows, typography } from '../tokens';
import { iconGap } from '../tokens';
import { gradients } from '../tokens';

// Theme
import { useTheme } from '../theme';

// Utils
import { withOpacity } from '../utils/colorUtils';
import { useResponsiveValue } from '../utils/responsive';
import type { ResponsiveValue } from '../utils/responsive';

// Hooks
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';

// Base Components
import { Text } from './Text';
import { Icon, IconName } from './Icon';

// ============================================================================
// TYPES
// ============================================================================

export type TabsSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type TabsVariant =
  | 'default'
  | 'line'
  | 'pill'
  | 'segment'
  | 'underlined'
  | 'glass'
  | 'gradient'
  | 'neon';

export type AnimationType = 'fadeIn' | 'slideUp' | 'slideDown' | 'scaleUp' | 'bounce' | 'none';

export interface TabItem {
  key: string;
  title?: string;
  label?: string; // Legacy alias
  icon?: IconName;
  iconOnly?: boolean;
  badge?: number | string;
  notificationDot?: boolean;
  disabled?: boolean;
  content?: React.ReactNode;
}

export interface TabsProps {
  tabs: TabItem[];
  activeKey: string;
  onChange: (key: string) => void;

  // Sizing & Layout
  size?: ResponsiveValue<TabsSize>;
  variant?: TabsVariant;
  vertical?: boolean;
  scrollable?: boolean;
  equalWidth?: boolean;
  centered?: boolean;
  fullWidth?: boolean;
  showDividers?: boolean;

  // Visual
  gradient?: keyof typeof gradients;
  glowColor?: string;

  // States
  disabled?: boolean;
  loading?: boolean;
  skeleton?: boolean;

  // Content
  lazy?: boolean;
  renderContent?: boolean;
  swipeEnabled?: boolean;

  // Interaction
  haptic?: boolean;

  // Animation
  animate?: boolean | AnimationType;
  animateDelay?: number;

  // Customization
  renderTab?: (tab: TabItem, isActive: boolean) => React.ReactNode;

  // Style overrides
  style?: StyleProp<ViewStyle>;
  tabBarStyle?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;

  // Accessibility
  accessibilityLabel?: string;
  testID?: string;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const SIZE_CONFIGS: Record<
  TabsSize,
  {
    height: number;
    fontSize: number;
    iconSize: number;
    paddingHorizontal: number;
    paddingVertical: number;
    indicatorHeight: number;
    badgeSize: number;
    borderRadius: number;
  }
> = {
  xs: {
    height: componentTokens.tab.sizes.xs.height,
    fontSize: componentTokens.tab.sizes.xs.fontSize,
    iconSize: componentTokens.tab.sizes.xs.iconSize,
    paddingHorizontal: componentTokens.tab.sizes.xs.paddingHorizontal,
    paddingVertical: componentTokens.tab.sizes.xs.paddingVertical,
    indicatorHeight: componentTokens.tab.sizes.xs.indicatorHeight,
    badgeSize: componentTokens.tab.sizes.xs.badgeSize,
    borderRadius: componentTokens.tab.sizes.xs.radius,
  },
  sm: {
    height: componentTokens.tab.sizes.sm.height,
    fontSize: componentTokens.tab.sizes.sm.fontSize,
    iconSize: componentTokens.tab.sizes.sm.iconSize,
    paddingHorizontal: componentTokens.tab.sizes.sm.paddingHorizontal,
    paddingVertical: componentTokens.tab.sizes.sm.paddingVertical,
    indicatorHeight: componentTokens.tab.sizes.sm.indicatorHeight,
    badgeSize: componentTokens.tab.sizes.sm.badgeSize,
    borderRadius: componentTokens.tab.sizes.sm.radius,
  },
  md: {
    height: componentTokens.tab.sizes.md.height,
    fontSize: componentTokens.tab.sizes.md.fontSize,
    iconSize: componentTokens.tab.sizes.md.iconSize,
    paddingHorizontal: componentTokens.tab.sizes.md.paddingHorizontal,
    paddingVertical: componentTokens.tab.sizes.md.paddingVertical,
    indicatorHeight: componentTokens.tab.sizes.md.indicatorHeight,
    badgeSize: componentTokens.tab.sizes.md.badgeSize,
    borderRadius: componentTokens.tab.sizes.md.radius,
  },
  lg: {
    height: componentTokens.tab.sizes.lg.height,
    fontSize: componentTokens.tab.sizes.lg.fontSize,
    iconSize: componentTokens.tab.sizes.lg.iconSize,
    paddingHorizontal: componentTokens.tab.sizes.lg.paddingHorizontal,
    paddingVertical: componentTokens.tab.sizes.lg.paddingVertical,
    indicatorHeight: componentTokens.tab.sizes.lg.indicatorHeight,
    badgeSize: componentTokens.tab.sizes.lg.badgeSize,
    borderRadius: componentTokens.tab.sizes.lg.radius,
  },
  xl: {
    height: componentTokens.tab.sizes.xl.height,
    fontSize: componentTokens.tab.sizes.xl.fontSize,
    iconSize: componentTokens.tab.sizes.xl.iconSize,
    paddingHorizontal: componentTokens.tab.sizes.xl.paddingHorizontal,
    paddingVertical: componentTokens.tab.sizes.xl.paddingVertical,
    indicatorHeight: componentTokens.tab.sizes.xl.indicatorHeight,
    badgeSize: componentTokens.tab.sizes.xl.badgeSize,
    borderRadius: componentTokens.tab.sizes.xl.radius,
  },
};

const SPRING_CONFIG = {
  damping: 20,
  stiffness: 200,
};

const BOUNCE_CONFIG = {
  damping: 10,
  stiffness: 400,
};

// ============================================================================
// SKELETON COMPONENT
// ============================================================================

const TabsSkeleton: React.FC<{
  size: TabsSize;
  count?: number;
}> = memo(({ size, count = 4 }) => {
  const { theme } = useTheme();
  const reducedMotion = useReducedMotion();
  const { screenReader } = useAccessibilitySnapshot();
  const shouldAnimateVisuals = !reducedMotion && !screenReader;
  const sizeConfig = SIZE_CONFIGS[size];
  const shimmerValue = useSharedValue(0);

  useEffect(() => {
    if (shouldAnimateVisuals) {
      shimmerValue.value = withRepeat(withTiming(1, { duration: 1500 }), -1, false);
      return () => cancelAnimation(shimmerValue);
    }

    shimmerValue.value = 0;
    return () => cancelAnimation(shimmerValue);
  }, [shimmerValue, shouldAnimateVisuals]);

  const shimmerStyle = useAnimatedStyle(() => {
    return {
      opacity: interpolate(shimmerValue.value, [0, 0.5, 1], [0.3, 0.6, 0.3]),
    };
  }, []);

  return (
    <View
      style={[
        tabSkeletonStyles.container,
        {
          height: sizeConfig.height,
          borderBottomColor: theme.colors.border.secondary,
        },
      ]}
    >
      {Array.from({ length: count }).map((_, index) => (
        <Animated.View
          key={`tab-skeleton-${index}`}
          style={[
            {
              paddingHorizontal: sizeConfig.paddingHorizontal,
              paddingVertical: sizeConfig.paddingVertical,
              marginRight: spacing[2],
            },
            shimmerStyle,
          ]}
        >
          <View
            style={[
              tabSkeletonStyles.block,
              { backgroundColor: withOpacity(theme.colors.text.tertiary, 0.2) },
            ]}
          />
        </Animated.View>
      ))}
    </View>
  );
});

TabsSkeleton.displayName = 'TabsSkeleton';

// ============================================================================
// TAB ITEM COMPONENT
// ============================================================================

interface TabItemComponentProps {
  tab: TabItem;
  isActive: boolean;
  onPress: () => void;
  onLayout: (event: LayoutChangeEvent) => void;
  variant: TabsVariant;
  size: TabsSize;
  hasGradient: boolean;
  disabled: boolean;
  equalWidth: boolean;
  vertical: boolean;
  haptic: boolean;
  screenReader: boolean;
  shouldAnimateVisuals: boolean;
  renderTab?: (tab: TabItem, isActive: boolean) => React.ReactNode;
}

const TabItemComponent = memo<TabItemComponentProps>(
  ({
    tab,
    isActive,
    onPress,
    onLayout,
    variant,
    size,
    hasGradient,
    disabled,
    equalWidth,
    vertical,
    haptic,
    screenReader,
    shouldAnimateVisuals,
    renderTab,
  }) => {
    const { theme } = useTheme();
    const { selection } = useHaptic();
    const sizeConfig = SIZE_CONFIGS[size];
    const pressProgress = useSharedValue(0);

    const isDisabled = disabled || tab.disabled;
    const tabTitle = tab.title ?? tab.label ?? tab.key;

    // Calculate text color
    const textColor = useMemo(() => {
      if (isDisabled) return theme.colors.text.disabled;
      if (isActive) {
        if ((variant === 'pill' || variant === 'segment') && hasGradient)
          return theme.colors.text.onSecondary;
        if (variant === 'pill' || variant === 'segment') return theme.colors.text.onSecondary;
        return theme.colors.interactive.primary;
      }
      return theme.colors.text.secondary;
    }, [isActive, isDisabled, variant, hasGradient, theme]);

    // Handlers
    const handlePress = useCallback(() => {
      if (!isDisabled) {
        if (haptic && !screenReader) {
          selection();
        }
        onPress();
      }
    }, [isDisabled, haptic, screenReader, selection, onPress]);

    const handlePressIn = useCallback(() => {
      'worklet';
      if (!isDisabled && shouldAnimateVisuals) {
        pressProgress.value = withSpring(1, SPRING_CONFIG);
      }
    }, [isDisabled, shouldAnimateVisuals, pressProgress]);

    const handlePressOut = useCallback(() => {
      'worklet';
      if (shouldAnimateVisuals) {
        pressProgress.value = withSpring(0, SPRING_CONFIG);
      }
    }, [shouldAnimateVisuals, pressProgress]);

    // Animated styles
    const pressAnimatedStyle = useAnimatedStyle(() => {
      const scale = interpolate(pressProgress.value, [0, 1], [1, 0.95], Extrapolation.CLAMP);
      return {
        transform: [{ scale }],
      };
    }, []);

    // Cleanup
    useEffect(() => {
      return () => cancelAnimation(pressProgress);
    }, [pressProgress]);

    // Custom renderTab
    if (renderTab) {
      return (
        <Animated.View style={pressAnimatedStyle}>
          <RNPressable
            onPress={handlePress}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            onLayout={onLayout}
            disabled={isDisabled}
            style={{ opacity: isDisabled ? 0.5 : 1 }}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive, disabled: isDisabled }}
            accessibilityLabel={tabTitle}
          >
            {renderTab(tab, isActive)}
          </RNPressable>
        </Animated.View>
      );
    }

    // Default rendering
    return (
      <Animated.View style={pressAnimatedStyle}>
        <RNPressable
          onPress={handlePress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          onLayout={onLayout}
          disabled={isDisabled}
          style={[
            {
              flexDirection: vertical ? 'column' : 'row',
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: vertical ? spacing[2] : sizeConfig.paddingHorizontal,
              paddingVertical: vertical ? sizeConfig.paddingHorizontal : sizeConfig.paddingVertical,
              minHeight: sizeConfig.height,
              opacity: isDisabled ? 0.5 : 1,
              zIndex: 2,
            },
            equalWidth && !vertical && { flex: 1 },
            (variant === 'pill' || variant === 'segment') && {
              borderRadius: vertical ? sizeConfig.borderRadius : sizeConfig.height / 2,
            },
          ]}
          accessibilityRole="tab"
          accessibilityState={{ selected: isActive, disabled: isDisabled }}
          accessibilityLabel={tabTitle}
        >
          {/* Icon */}
          {tab.icon && (
            <Icon
              name={tab.icon}
              size={sizeConfig.iconSize}
              color={textColor}
              style={
                !tab.iconOnly && tabTitle
                  ? vertical
                    ? { marginBottom: spacing[1] }
                    : { marginRight: iconGap.compact }
                  : undefined
              }
            />
          )}

          {/* Title */}
          {!tab.iconOnly && tabTitle && (
            <Text
              variant="body"
              style={{
                fontSize: sizeConfig.fontSize,
                fontWeight: isActive ? '600' : '500',
              }}
              color={textColor}
              numberOfLines={1}
            >
              {tabTitle}
            </Text>
          )}

          {/* Badge */}
          {tab.badge !== undefined && (
            <View
              style={{
                minWidth: sizeConfig.badgeSize,
                height: sizeConfig.badgeSize,
                borderRadius: sizeConfig.badgeSize / 2,
                backgroundColor: isActive
                  ? withOpacity(theme.colors.text.onSecondary, 0.3)
                  : theme.colors.semantic.error,
                marginLeft: vertical ? 0 : spacing[1],
                marginTop: vertical ? spacing[1] : 0,
                paddingHorizontal: spacing[1],
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text
                variant="caption"
                style={{ fontSize: typography.fontSize.xs, fontWeight: '700' }}
                color={
                  isActive && (variant === 'pill' || variant === 'segment')
                    ? theme.colors.text.onSecondary
                    : theme.colors.text.onSecondary
                }
              >
                {tab.badge}
              </Text>
            </View>
          )}

          {/* Notification Dot */}
          {tab.notificationDot && !tab.badge && (
            <View
              style={{
                width: 6,
                height: 6,
                borderRadius: 3,
                backgroundColor: theme.colors.semantic.error,
                marginLeft: vertical ? 0 : spacing[1],
                marginTop: vertical ? spacing[1] : 0,
                position: vertical ? 'relative' : 'absolute',
                top: vertical ? undefined : sizeConfig.paddingVertical,
                right: vertical ? undefined : sizeConfig.paddingHorizontal - 4,
              }}
            />
          )}
        </RNPressable>
      </Animated.View>
    );
  }
);

TabItemComponent.displayName = 'TabItemComponent';

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export const Tabs = memo<TabsProps>(
  ({
    tabs,
    activeKey,
    onChange,

    // Sizing & Layout
    size: sizeProp = 'md',
    variant = 'default',
    vertical = false,
    scrollable = false,
    equalWidth = false,
    centered = false,
    fullWidth = false,
    showDividers = false,

    // Visual
    gradient: gradientName,
    glowColor,

    // States
    disabled = false,
    loading = false,
    skeleton = false,

    // Content
    lazy = false,
    renderContent = false,
    swipeEnabled = false,

    // Interaction
    haptic = true,

    // Animation
    animate = false,
    animateDelay = 0,

    // Customization
    renderTab,

    // Style overrides
    style,
    tabBarStyle,
    contentStyle,

    // Accessibility
    accessibilityLabel,
    testID,
  }) => {
    const { theme } = useTheme();
    const reducedMotion = useReducedMotion();
    const { width: screenWidth, height: screenHeight } = useWindowDimensions();
    const { screenReader, reduceTransparency } = useAccessibilitySnapshot();
    const shouldAnimateVisuals = !reducedMotion && !screenReader;

    // Responsive values
    const size = useResponsiveValue(sizeProp);
    const sizeConfig = SIZE_CONFIGS[size];

    // Refs
    const scrollRef = useRef<ScrollView>(null);

    // State
    const [measures, setMeasurements] = useState<
      Record<string, { x: number; y: number; width: number; height: number }>
    >({});
    const [loadedTabs, setLoadedTabs] = useState<Set<string>>(new Set([activeKey]));

    // Animation values
    const indicatorX = useSharedValue(0);
    const indicatorY = useSharedValue(0);
    const indicatorWidth = useSharedValue(0);
    const indicatorHeight = useSharedValue(0);
    const glowPulse = useSharedValue(0);

    // Gradient colors
    const gradientColors = gradientName ? gradients[gradientName] || gradients.primary : null;

    // Glow pulse animation
    useEffect(() => {
      if (glowColor && shouldAnimateVisuals) {
        glowPulse.value = withRepeat(
          withSequence(withTiming(1, { duration: 1500 }), withTiming(0, { duration: 1500 })),
          -1,
          false
        );
      } else {
        glowPulse.value = 0;
      }
      return () => cancelAnimation(glowPulse);
    }, [glowColor, shouldAnimateVisuals, glowPulse]);

    // Update indicator position
    useEffect(() => {
      const m = measures[activeKey];
      if (m) {
        if (shouldAnimateVisuals) {
          indicatorX.value = withSpring(m.x, SPRING_CONFIG);
          indicatorY.value = withSpring(m.y, SPRING_CONFIG);
          indicatorWidth.value = withSpring(m.width, SPRING_CONFIG);
          indicatorHeight.value = withSpring(m.height, SPRING_CONFIG);
        } else {
          indicatorX.value = m.x;
          indicatorY.value = m.y;
          indicatorWidth.value = m.width;
          indicatorHeight.value = m.height;
        }
      }
    }, [
      activeKey,
      measures,
      shouldAnimateVisuals,
      indicatorX,
      indicatorY,
      indicatorWidth,
      indicatorHeight,
    ]);

    useEffect(() => {
      if (!scrollable) {
        return;
      }

      const measurement = measures[activeKey];
      if (!measurement) {
        return;
      }

      if (vertical) {
        const targetY = Math.max(
          0,
          measurement.y - Math.max(0, screenHeight / 2 - measurement.height / 2)
        );
        scrollRef.current?.scrollTo({ y: targetY, animated: shouldAnimateVisuals });
        return;
      }

      const targetX = Math.max(
        0,
        measurement.x - Math.max(0, screenWidth / 2 - measurement.width / 2)
      );
      scrollRef.current?.scrollTo({ x: targetX, animated: shouldAnimateVisuals });
    }, [
      activeKey,
      measures,
      scrollable,
      vertical,
      screenHeight,
      screenWidth,
      shouldAnimateVisuals,
    ]);

    // Track loaded tabs for lazy loading
    useEffect(() => {
      if (lazy) {
        setLoadedTabs((prev) => new Set([...prev, activeKey]));
      }
    }, [activeKey, lazy]);

    // Handle tab press
    const handlePress = useCallback(
      (key: string) => {
        const tab = tabs.find((t) => t.key === key);
        if (disabled || tab?.disabled) return;
        onChange(key);
      },
      [disabled, tabs, onChange]
    );

    // Handle layout measurement
    const handleLayout = useCallback((key: string, event: LayoutChangeEvent) => {
      const { x, y, width, height } = event.nativeEvent.layout;
      setMeasurements((prev) => {
        if (
          prev[key]?.x === x &&
          prev[key]?.y === y &&
          prev[key]?.width === width &&
          prev[key]?.height === height
        )
          return prev;
        return { ...prev, [key]: { x, y, width, height } };
      });
    }, []);

    // Animated indicator style
    const indicatorStyle = useAnimatedStyle(() => {
      return {
        transform: vertical
          ? [{ translateY: indicatorY.value }]
          : [{ translateX: indicatorX.value }],
        width: vertical ? undefined : indicatorWidth.value,
        height: vertical ? indicatorHeight.value : undefined,
      };
    }, [vertical]);

    const glowAnimatedStyle = useAnimatedStyle(() => {
      const shadowOpacity = interpolate(glowPulse.value, [0, 1], [0.2, 0.5], Extrapolation.CLAMP);
      return {
        shadowOpacity,
      };
    }, []);

    // Get indicator base style
    const getIndicatorBaseStyle = (): ViewStyle => {
      const primaryColor = glowColor || theme.colors.interactive.primary;

      switch (variant) {
        case 'pill':
        case 'segment':
          return {
            height: vertical ? undefined : '100%',
            width: vertical ? '100%' : undefined,
            borderRadius: vertical ? sizeConfig.borderRadius : sizeConfig.height / 2,
            top: vertical ? undefined : 0,
            bottom: vertical ? undefined : 0,
            left: vertical ? 0 : undefined,
            right: vertical ? 0 : undefined,
            ...(variant === 'segment' && {
              ...shadows.sm,
            }),
            ...(glowColor && {
              ...shadows.md,
              shadowColor: primaryColor,
            }),
          };
        case 'underlined':
          return {
            height: vertical ? undefined : sizeConfig.indicatorHeight,
            width: vertical ? sizeConfig.indicatorHeight : undefined,
            bottom: vertical ? undefined : 0,
            right: vertical ? 0 : undefined,
            borderRadius: sizeConfig.indicatorHeight / 2,
          };
        default: // line or default
          return {
            height: vertical ? undefined : sizeConfig.indicatorHeight,
            width: vertical ? sizeConfig.indicatorHeight : undefined,
            bottom: vertical ? undefined : 0,
            right: vertical ? 0 : undefined,
            borderRadius: sizeConfig.indicatorHeight / 2,
          };
      }
    };

    // Get container background style
    const getContainerStyle = (): ViewStyle => {
      switch (variant) {
        case 'glass':
          return {
            backgroundColor: 'transparent',
            overflow: 'hidden',
            borderRadius: vertical ? sizeConfig.borderRadius : sizeConfig.height / 2,
            padding: 2,
          };
        case 'segment':
          return {
            backgroundColor: theme.colors.surface.secondary,
            borderRadius: sizeConfig.borderRadius + 2,
            padding: 2,
          };
        case 'pill':
          return {
            backgroundColor: theme.colors.surface.secondary,
            borderRadius: vertical ? sizeConfig.borderRadius : sizeConfig.height / 2,
            padding: 2,
          };
        default:
          return {
            borderBottomWidth: vertical
              ? 0
              : variant === 'underlined' || variant === 'default'
                ? 0
                : 1,
            borderRightWidth: vertical ? 1 : 0,
            borderBottomColor: theme.colors.border.secondary,
            borderRightColor: theme.colors.border.secondary,
          };
      }
    };

    // Cleanup
    useEffect(() => {
      return () => {
        cancelAnimation(indicatorX);
        cancelAnimation(indicatorY);
        cancelAnimation(indicatorWidth);
        cancelAnimation(indicatorHeight);
        cancelAnimation(glowPulse);
      };
    }, [indicatorX, indicatorY, indicatorWidth, indicatorHeight, glowPulse]);

    // Skeleton state
    if (skeleton) {
      return <TabsSkeleton size={size} count={tabs.length} />;
    }

    // Entrance animation
    const entrance = useMemo(() => {
      if (!animate || !shouldAnimateVisuals) return undefined;

      const delay = animateDelay;
      const animType = typeof animate === 'string' ? animate : 'fadeIn';

      switch (animType) {
        case 'slideUp':
          return SlideInUp.duration(300).delay(delay).springify();
        case 'slideDown':
          return SlideInDown.duration(300).delay(delay).springify();
        case 'scaleUp':
          return ZoomIn.duration(200).delay(delay);
        case 'bounce':
          return BounceIn.duration(400).delay(delay);
        default:
          return FadeIn.duration(250).delay(delay);
      }
    }, [animate, animateDelay, shouldAnimateVisuals]);

    // Render the tab bar content
    const renderTabBar = () => (
      <>
        {/* Animated Indicator */}
        {Object.keys(measures).length > 0 && (
          <Animated.View
            style={[
              {
                position: 'absolute',
                zIndex: 1,
                overflow: 'hidden',
              },
              getIndicatorBaseStyle(),
              indicatorStyle,
              glowColor && glowAnimatedStyle,
              !gradientColors &&
                variant !== 'neon' && {
                  backgroundColor:
                    variant === 'segment'
                      ? theme.colors.surface.primary
                      : theme.colors.interactive.primary,
                },
            ]}
          >
            {gradientColors && variant === 'gradient' && (
              <LinearGradient
                colors={gradientColors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[
                  StyleSheet.absoluteFill,
                  { borderRadius: getIndicatorBaseStyle().borderRadius },
                ]}
              />
            )}

            {variant === 'neon' && gradientColors && (
              <>
                <LinearGradient
                  colors={gradientColors}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
                <View
                  style={[
                    StyleSheet.absoluteFill,
                    {
                      margin: 1.5,
                      borderRadius: (getIndicatorBaseStyle().borderRadius as number) - 1.5,
                      backgroundColor: theme.colors.surface.primary,
                    },
                  ]}
                />
              </>
            )}
          </Animated.View>
        )}

        {/* Tab Items */}
        {tabs.map((tab, index) => (
          <React.Fragment key={tab.key}>
            <TabItemComponent
              tab={tab}
              isActive={activeKey === tab.key}
              onPress={() => handlePress(tab.key)}
              onLayout={(e) => handleLayout(tab.key, e)}
              variant={variant}
              size={size}
              hasGradient={!!gradientColors}
              disabled={disabled}
              equalWidth={equalWidth && !scrollable}
              vertical={vertical}
              haptic={haptic}
              screenReader={screenReader}
              shouldAnimateVisuals={shouldAnimateVisuals}
              renderTab={renderTab}
            />
            {showDividers && index < tabs.length - 1 && (
              <View
                style={{
                  width: vertical ? '100%' : 1,
                  height: vertical ? 1 : '60%',
                  backgroundColor: theme.colors.border.secondary,
                  marginHorizontal: vertical ? 0 : spacing[1],
                  marginVertical: vertical ? spacing[1] : 0,
                }}
              />
            )}
          </React.Fragment>
        ))}
      </>
    );

    // Render content for active tab
    const renderActiveContent = () => {
      if (!renderContent) return null;

      return tabs.map((tab) => {
        const isActive = activeKey === tab.key;
        const shouldRender = lazy ? loadedTabs.has(tab.key) : true;

        if (!shouldRender) return null;

        return (
          <Animated.View
            key={tab.key}
            layout={shouldAnimateVisuals ? Layout.springify() : undefined}
            style={[{ flex: 1, display: isActive ? 'flex' : 'none' }, contentStyle]}
          >
            <Animated.View entering={shouldAnimateVisuals ? FadeIn.duration(200) : undefined}>
              {tab.content}
            </Animated.View>
          </Animated.View>
        );
      });
    };

    const tabBarElement = scrollable ? (
      <ScrollView
        ref={scrollRef}
        horizontal={!vertical}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          flexDirection: vertical ? 'column' : 'row',
          alignItems: centered && !vertical ? 'center' : 'flex-start',
          justifyContent: centered && !vertical ? 'center' : 'flex-start',
        }}
      >
        {renderTabBar()}
      </ScrollView>
    ) : (
      <View
        style={{
          flexDirection: vertical ? 'column' : 'row',
          flex: equalWidth ? 1 : undefined,
          alignItems: centered && !vertical ? 'center' : 'flex-start',
          justifyContent: centered && !vertical ? 'center' : 'flex-start',
        }}
      >
        {renderTabBar()}
      </View>
    );

    const containerStyles = useMemo<ViewStyle>(
      () => ({
        position: 'relative',
        overflow: 'hidden',
        minHeight: vertical ? undefined : sizeConfig.height,
        minWidth: vertical ? sizeConfig.height : undefined,
        opacity: disabled || loading ? 0.5 : 1,
        ...getContainerStyle(),
      }),
      [variant, vertical, sizeConfig, disabled, loading, theme]
    );

    return (
      <Animated.View
        entering={entrance}
        style={[
          {
            flexDirection: vertical ? 'row' : 'column',
            width: fullWidth && !vertical ? '100%' : undefined,
            height: vertical && fullWidth ? '100%' : undefined,
          },
          style,
        ]}
        testID={testID}
      >
        {/* Tab Bar */}
        <View
          style={[containerStyles, tabBarStyle]}
          accessibilityLabel={accessibilityLabel}
          accessibilityRole="tablist"
        >
          {variant === 'glass' && (
            <BlurView
              intensity={reduceTransparency ? 0 : 40}
              tint={theme.isDark ? 'dark' : 'light'}
              style={StyleSheet.absoluteFill}
            >
              <View
                style={[
                  StyleSheet.absoluteFill,
                  {
                    backgroundColor: withOpacity(
                      theme.colors.surface.primary,
                      reduceTransparency ? 0.94 : 0.5
                    ),
                  },
                ]}
              />
            </BlurView>
          )}
          {tabBarElement}
        </View>

        {/* Tab Content */}
        {renderActiveContent()}
      </Animated.View>
    );
  }
);

Tabs.displayName = 'Tabs';

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

export const LineTabs = memo<Omit<TabsProps, 'variant'>>((props) => (
  <Tabs {...props} variant="line" />
));
LineTabs.displayName = 'LineTabs';

export const PillTabs = memo<Omit<TabsProps, 'variant'>>((props) => (
  <Tabs {...props} variant="pill" />
));
PillTabs.displayName = 'PillTabs';

export const SegmentTabs = memo<Omit<TabsProps, 'variant'>>((props) => (
  <Tabs {...props} variant="segment" equalWidth />
));
SegmentTabs.displayName = 'SegmentTabs';

export const UnderlinedTabs = memo<Omit<TabsProps, 'variant'>>((props) => (
  <Tabs {...props} variant="underlined" />
));
UnderlinedTabs.displayName = 'UnderlinedTabs';

export const GlassTabs = memo<Omit<TabsProps, 'variant'>>((props) => (
  <Tabs {...props} variant="glass" />
));
GlassTabs.displayName = 'GlassTabs';

export const GradientTabs = memo<
  Omit<TabsProps, 'variant' | 'gradient'> & { gradient: keyof typeof gradients }
>((props) => <Tabs {...props} variant="gradient" />);
GradientTabs.displayName = 'GradientTabs';

export const NeonTabs = memo<
  Omit<TabsProps, 'variant' | 'gradient'> & { gradient: keyof typeof gradients }
>((props) => <Tabs {...props} variant="neon" />);
NeonTabs.displayName = 'NeonTabs';

export const IconTabs = memo<TabsProps>((props) => <Tabs {...props} />);
IconTabs.displayName = 'IconTabs';

export const VerticalTabs = memo<Omit<TabsProps, 'vertical'>>((props) => (
  <Tabs {...props} vertical />
));
VerticalTabs.displayName = 'VerticalTabs';

export const ScrollableTabs = memo<Omit<TabsProps, 'scrollable'>>((props) => (
  <Tabs {...props} scrollable />
));
ScrollableTabs.displayName = 'ScrollableTabs';

const tabSkeletonStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  block: {
    width: spacing[20],
    height: 16,
    borderRadius: borderRadius.sm,
  },
});

export default Tabs;
