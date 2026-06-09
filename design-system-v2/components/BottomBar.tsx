/**
 * Design System V2 - BottomBar Component
 *
 * Animated bottom navigation bar with tab indicator, badges,
 * FAB integration, and glass/blur variant.
 *
 * @version 1.0.0
 * @updated 2026-02-14
 *
 * @example
 * ```tsx
 * <BottomBar
 *   tabs={[
 *     { key: 'home', icon: 'home', label: 'Home' },
 *     { key: 'search', icon: 'search', label: 'Search' },
 *     { key: 'add', icon: 'plus', isFab: true },
 *     { key: 'activity', icon: 'activity', label: 'Activity', badge: 3 },
 *     { key: 'profile', icon: 'user', label: 'Profile' },
 *   ]}
 *   activeTab="home"
 *   onTabPress={(key) => setActiveTab(key)}
 *   variant="glass"
 * />
 * ```
 */

import React, { useCallback, useMemo } from 'react';
import { View, Pressable, StyleSheet, ViewStyle, Platform } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  FadeIn,
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './Text';
import { Icon } from './Icon';
import { Badge } from './Badge';
import { useTheme } from '../theme';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { spacing, borderRadius, touchTargets } from '../tokens';
import { withOpacity } from '../utils/colorUtils';

// ============================================================================
// TYPES
// ============================================================================

export interface BottomBarTab {
  /** Unique key */
  key: string;
  /** Feather icon name */
  icon: string;
  /** Tab label (hidden if isFab) */
  label?: string;
  /** Badge count */
  badge?: number;
  /** Show dot badge instead of count */
  badgeDot?: boolean;
  /** Render as floating action button */
  isFab?: boolean;
  /** Disabled state */
  disabled?: boolean;
}

export interface BottomBarProps {
  /** Tab configurations */
  tabs: BottomBarTab[];
  /** Currently active tab key */
  activeTab: string;
  /** Called when a tab is pressed */
  onTabPress: (key: string) => void;
  /** Visual variant */
  variant?: 'solid' | 'glass' | 'elevated';
  /** Show labels */
  showLabels?: boolean;
  /** Enable haptic feedback */
  haptic?: boolean;
  /** Style override */
  style?: ViewStyle;
}

// ============================================================================
// TAB ITEM
// ============================================================================

interface TabItemProps {
  tab: BottomBarTab;
  isActive: boolean;
  onPress: () => void;
  activeColor: string;
  inactiveColor: string;
  showLabel: boolean;
  shouldAnimateVisuals: boolean;
}

const TabItem: React.FC<TabItemProps> = React.memo(
  ({ tab, isActive, onPress, activeColor, inactiveColor, showLabel, shouldAnimateVisuals }) => {
    const { theme } = useTheme();
    const scale = useSharedValue(1);

    const handlePressIn = useCallback(() => {
      if (shouldAnimateVisuals) {
        scale.value = withSpring(0.9, { damping: 15 });
      }
    }, [scale, shouldAnimateVisuals]);

    const handlePressOut = useCallback(() => {
      if (shouldAnimateVisuals) {
        scale.value = withSpring(1, { damping: 12 });
      }
    }, [scale, shouldAnimateVisuals]);

    const animatedStyle = useAnimatedStyle(() => ({
      transform: [{ scale: scale.value }],
    }));

    const iconColor = isActive ? activeColor : inactiveColor;

    if (tab.isFab) {
      return (
        <Pressable
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          disabled={tab.disabled}
          accessibilityRole="button"
          accessibilityLabel={tab.label || 'Action'}
          accessibilityHint="Opens the primary action"
          accessibilityState={{ disabled: tab.disabled }}
          style={styles.tabContainer}
        >
          <Animated.View
            style={[
              styles.fabButton,
              {
                backgroundColor: activeColor,
                shadowColor: activeColor,
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.3,
                shadowRadius: 8,
                elevation: 8,
              },
              animatedStyle,
            ]}
          >
            <Icon name={tab.icon} size={24} color={theme.colors.text.onSecondary} />
          </Animated.View>
        </Pressable>
      );
    }

    return (
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={tab.disabled}
        accessibilityRole="tab"
        accessibilityState={{ selected: isActive, disabled: tab.disabled }}
        accessibilityLabel={tab.label}
        style={[styles.tabContainer, { opacity: tab.disabled ? 0.4 : 1 }]}
      >
        <Animated.View style={[styles.tabContent, animatedStyle]}>
          {/* Active indicator */}
          {isActive && (
            <Animated.View
              entering={shouldAnimateVisuals ? FadeIn.duration(200) : undefined}
              style={[styles.activeIndicator, { backgroundColor: withOpacity(activeColor, 0.12) }]}
              pointerEvents="none"
              accessible={false}
            />
          )}

          <View style={styles.iconWrapper}>
            <Icon name={tab.icon} size={22} color={iconColor} />
            {/* Badge */}
            {tab.badge !== undefined && tab.badge > 0 && (
              <View style={styles.badgeContainer} accessible={false} pointerEvents="none">
                <Badge variant="error" size="sm">
                  {tab.badge > 99 ? '99+' : String(tab.badge)}
                </Badge>
              </View>
            )}
            {tab.badgeDot && (
              <View
                style={[styles.badgeDot, { backgroundColor: theme.colors.semantic.error }]}
                accessible={false}
                pointerEvents="none"
              />
            )}
          </View>

          {showLabel && tab.label && (
            <Text
              variant="caption"
              size={11}
              color={iconColor}
              weight={isActive ? 'semibold' : 'regular'}
              style={{ marginTop: 2 }}
            >
              {tab.label}
            </Text>
          )}
        </Animated.View>
      </Pressable>
    );
  }
);

TabItem.displayName = 'TabItem';

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export const BottomBar: React.FC<BottomBarProps> = ({
  tabs,
  activeTab,
  onTabPress,
  variant = 'solid',
  showLabels = true,
  haptic = true,
  style,
}) => {
  const { theme, isDark } = useTheme();
  const { trigger } = useHaptic();
  const { screenReader, reduceMotion, reduceTransparency } = useAccessibilitySnapshot();
  const shouldAnimateVisuals = !reduceMotion && !screenReader;
  const insets = useSafeAreaInsets();

  const handleTabPress = useCallback(
    (key: string) => {
      if (haptic && !screenReader) trigger('light');
      onTabPress(key);
    },
    [onTabPress, haptic, trigger, screenReader]
  );

  const activeColor = theme.colors.interactive.primary;
  const inactiveColor = theme.colors.text.tertiary;
  const bottomPadding = Math.max(insets.bottom, spacing[3]);

  const containerStyle = useMemo((): ViewStyle => {
    const base: ViewStyle = {
      paddingBottom: bottomPadding,
      paddingTop: spacing[2],
      paddingHorizontal: spacing[2],
    };

    switch (variant) {
      case 'glass':
        return {
          ...base,
          overflow: 'hidden',
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: withOpacity(theme.colors.border.primary, 0.3),
        };
      case 'elevated':
        return {
          ...base,
          backgroundColor: theme.colors.surface.elevated,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: isDark ? 0.3 : 0.08,
          shadowRadius: 8,
          elevation: 8,
        };
      default: // solid
        return {
          ...base,
          backgroundColor: theme.colors.surface.primary,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: theme.colors.border.secondary,
        };
    }
  }, [variant, theme, isDark, bottomPadding]);

  const content = (
    <View style={[styles.tabRow, { paddingBottom: 0 }]}>
      {tabs.map((tab) => (
        <TabItem
          key={tab.key}
          tab={tab}
          isActive={activeTab === tab.key}
          onPress={() => handleTabPress(tab.key)}
          activeColor={activeColor}
          inactiveColor={inactiveColor}
          showLabel={showLabels}
          shouldAnimateVisuals={shouldAnimateVisuals}
        />
      ))}
    </View>
  );

  if (variant === 'glass') {
    return (
      <View style={[containerStyle, style]} accessibilityRole="tablist">
        <BlurView
          intensity={reduceTransparency ? 0 : isDark ? 40 : 80}
          tint={isDark ? 'dark' : 'light'}
          style={StyleSheet.absoluteFill}
        />
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: withOpacity(
                theme.colors.surface.primary,
                reduceTransparency ? 0.96 : 0.42
              ),
            },
          ]}
        />
        {content}
      </View>
    );
  }

  return (
    <View style={[containerStyle, style]} accessibilityRole="tablist">
      {content}
    </View>
  );
};

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  tabRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  tabContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: touchTargets.minimum,
  },
  tabContent: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
  },
  activeIndicator: {
    position: 'absolute',
    top: -2,
    left: 0,
    right: 0,
    bottom: -2,
    borderRadius: borderRadius.full,
  },
  iconWrapper: {
    position: 'relative',
  },
  badgeContainer: {
    position: 'absolute',
    top: -6,
    right: -10,
  },
  badgeDot: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  fabButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -16,
  },
});

export default BottomBar;
