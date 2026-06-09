/**
 * GlassTabBar - Shared bottom tab bar for auth and feature shells.
 *
 * Single-purpose liquid glass bottom navigation. This component owns the
 * shared bottom chrome contract, safe-area clearance, and tab interaction
 * states for feature and app shells.
 */

import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type ViewStyle,
} from 'react-native';
import type { BottomTabBarProps, BottomTabNavigationOptions } from '@react-navigation/bottom-tabs';
import Feather from '@expo/vector-icons/Feather';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../theme';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useHaptic } from '../hooks/useHaptic';
import { withOpacity } from '../utils/colorUtils';
import { BlurView as DesignSystemBlurView } from './BlurView';
import {
  borderRadius,
  borderWidth,
  containerSizes,
  controlSizes,
  fontSizeScale,
  fontWeights,
  getShadowForMode,
  iconSize,
  navigationSizes,
  opacity,
  spacing,
  springConfigs,
} from '../tokens';

type TabTransform = NonNullable<ViewStyle['transform']>;

const BAR_HEIGHT = navigationSizes.bottomNavHeight + spacing[1];
const BAR_HEIGHT_COMPACT = navigationSizes.tabBarHeight;
const BAR_MAX_WIDTH = containerSizes.maxWidth.sm;
const BAR_SIDE_PADDING = spacing[4];
const BAR_SIDE_PADDING_COMPACT = spacing[3];
const BAR_SIDE_PADDING_TABLET = spacing[8];
const BAR_BOTTOM_OFFSET = spacing[2];
const BAR_BOTTOM_OFFSET_TABLET = spacing[4];
const BAR_CONTENT_CLEARANCE = spacing[6];
const BAR_RADIUS = borderRadius.full;
const TAB_RADIUS = borderRadius.full;
const TAB_MIN_HEIGHT = controlSizes.buttonHeight.lg;
const TAB_ICON_SLOT = spacing[7];
const TAB_ICON_SIZE = iconSize.lg;

export const GlassTabBarHeightContext = React.createContext<number>(0);

type SetGlassTabBarHeight = (height: number) => void;

const GlassTabBarHeightSetterContext = React.createContext<SetGlassTabBarHeight | null>(null);

export function GlassTabBarProvider({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'ios' ? spacing[1] : spacing[2]);
  const estimatedHeight = useMemo(
    () => BAR_HEIGHT + BAR_BOTTOM_OFFSET + bottomInset + BAR_CONTENT_CLEARANCE,
    [bottomInset]
  );
  const [height, setHeight] = useState(estimatedHeight);

  useEffect(() => {
    setHeight((current) => (current <= 0 ? estimatedHeight : current));
  }, [estimatedHeight]);

  const handleHeightChange = useCallback((nextHeight: number) => {
    if (!Number.isFinite(nextHeight) || nextHeight <= 0) {
      return;
    }

    setHeight((current) => (Math.abs(current - nextHeight) < 1 ? current : nextHeight));
  }, []);

  return (
    <GlassTabBarHeightSetterContext.Provider value={handleHeightChange}>
      <GlassTabBarHeightContext.Provider value={height}>
        {children}
      </GlassTabBarHeightContext.Provider>
    </GlassTabBarHeightSetterContext.Provider>
  );
}

export function useGlassTabBarHeight(): number {
  return useContext(GlassTabBarHeightContext);
}

export function useBottomChrome() {
  const height = useGlassTabBarHeight();

  return useMemo(
    () => ({
      height,
      isVisible: height > 0,
    }),
    [height]
  );
}

function useSetGlassTabBarHeight(): SetGlassTabBarHeight | null {
  return useContext(GlassTabBarHeightSetterContext);
}

export interface GlassTabBarProps extends BottomTabBarProps {
  icons: Record<string, string>;
}

export const MEMO_BOTTOM_TAB_NAVIGATOR_SCREEN_OPTIONS: BottomTabNavigationOptions = {
  headerShown: false,
  lazy: true,
  freezeOnBlur: true,
};

export function createMemoTabBarRenderer(icons: Record<string, string>) {
  function MemoTabBarRenderer(props: BottomTabBarProps) {
    return <GlassTabBar {...props} icons={icons} />;
  }

  MemoTabBarRenderer.displayName = 'MemoTabBarRenderer';
  return MemoTabBarRenderer;
}

interface TabItemProps {
  label: string;
  accessibilityLabel?: string;
  testID?: string;
  iconName: string;
  isFocused: boolean;
  onPress: () => void;
  onLongPress: () => void;
  activeColor: string;
  inactiveColor: string;
  activeMaterialColor: string;
  activeMaterialBorder: string;
  index: number;
  activeIndex: Animated.SharedValue<number>;
  badge?: number;
  showLabel: boolean;
  shouldAnimateVisuals: boolean;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function TabItem({
  label,
  accessibilityLabel,
  testID,
  iconName,
  isFocused,
  onPress,
  onLongPress,
  activeColor,
  inactiveColor,
  activeMaterialColor,
  activeMaterialBorder,
  index,
  activeIndex,
  badge,
  showLabel,
  shouldAnimateVisuals,
}: TabItemProps) {
  const { theme } = useTheme();
  const { selection } = useHaptic();
  const { screenReader } = useAccessibilitySnapshot();

  const progress = useDerivedValue(() => {
    const nextValue = activeIndex.value === index ? 1 : 0;
    return shouldAnimateVisuals ? withSpring(nextValue, springConfigs.tab) : nextValue;
  });

  const activeMaterialStyle = useAnimatedStyle<ViewStyle>(() => ({
    opacity: progress.value,
    transform: [{ scale: 0.92 + progress.value * 0.08 }] as TabTransform,
  }));

  const contentMotionStyle = useAnimatedStyle<ViewStyle>(() => ({
    transform: [
      { translateY: progress.value * -spacing[0.5] },
      { scale: 0.98 + progress.value * 0.02 },
    ] as TabTransform,
  }));

  const labelMotionStyle = useAnimatedStyle<any>(() => ({
    opacity: opacity[60] + progress.value * opacity[40],
  }));

  const handlePress = useCallback(() => {
    if (!isFocused && !screenReader) {
      selection();
    }
    onPress();
  }, [isFocused, onPress, screenReader, selection]);

  const currentColor = isFocused ? activeColor : inactiveColor;

  return (
    <AnimatedPressable
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      onLongPress={onLongPress}
      onPress={handlePress}
      style={styles.tabItem}
      testID={testID}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.activeMaterial,
          {
            backgroundColor: activeMaterialColor,
            borderColor: activeMaterialBorder,
          },
          activeMaterialStyle,
        ]}
      />

      <Animated.View style={[styles.tabContent, contentMotionStyle]}>
        <View style={styles.iconSlot}>
          <Feather name={iconName as any} size={TAB_ICON_SIZE} color={currentColor} />

          {badge != null && badge > 0 ? (
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: theme.colors.semantic.error,
                  borderColor: theme.colors.surface.elevated,
                },
              ]}
            >
              <Text style={[styles.badgeText, { color: theme.colors.text.onPrimary }]}>
                {badge > 9 ? '9+' : String(badge)}
              </Text>
            </View>
          ) : null}
        </View>

        {showLabel ? (
          <Animated.Text
            numberOfLines={1}
            style={[
              styles.tabLabel,
              {
                color: currentColor,
                fontFamily: theme.typography.presets.tab.fontFamily,
                fontWeight: isFocused ? fontWeights.semibold : fontWeights.medium,
              },
              labelMotionStyle,
            ]}
          >
            {label}
          </Animated.Text>
        ) : null}
      </Animated.View>
    </AnimatedPressable>
  );
}

export function GlassTabBar({ state, descriptors, navigation, icons }: GlassTabBarProps) {
  const { theme, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const setGlassTabBarHeight = useSetGlassTabBarHeight();
  const activeIndex = useSharedValue(state.index);
  const { reduceMotion, reduceTransparency, screenReader } = useAccessibilitySnapshot();

  useEffect(() => {
    activeIndex.value = state.index;
  }, [activeIndex, state.index]);

  const tabCount = state.routes.length;
  const isCompactLayout = windowWidth < 360 || (windowWidth < 390 && tabCount > 4);
  const isTabletLayout = windowWidth >= 768;
  const showLabels = windowWidth >= 340 || tabCount <= 4;
  const shouldAnimateVisuals = !reduceMotion && !screenReader;
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'ios' ? spacing[1] : spacing[2]);
  const barHeight = isCompactLayout ? BAR_HEIGHT_COMPACT : BAR_HEIGHT;
  const sidePadding = isTabletLayout
    ? BAR_SIDE_PADDING_TABLET
    : isCompactLayout
      ? BAR_SIDE_PADDING_COMPACT
      : BAR_SIDE_PADDING;
  const bottomOffset = isTabletLayout ? BAR_BOTTOM_OFFSET_TABLET : BAR_BOTTOM_OFFSET;

  useEffect(() => {
    setGlassTabBarHeight?.(barHeight + bottomInset + bottomOffset + BAR_CONTENT_CLEARANCE);
  }, [barHeight, bottomInset, bottomOffset, setGlassTabBarHeight]);

  const activeColor = theme.colors.interactive.primary;
  const inactiveColor = withOpacity(
    theme.colors.text.secondary,
    isDark ? opacity[80] : opacity[70]
  );
  const shellBackground = reduceTransparency
    ? theme.colors.surface.elevated
    : withOpacity(theme.colors.surface.elevated, isDark ? opacity[30] : opacity[25]);
  const shellBorder = reduceTransparency
    ? theme.colors.border.primary
    : withOpacity(theme.colors.text.primary, isDark ? opacity[10] : opacity[20]);
  const topGlint = withOpacity(theme.colors.text.inverse, isDark ? opacity[10] : opacity[30]);
  const bottomGlass = withOpacity(theme.colors.text.primary, isDark ? opacity[5] : opacity[8]);
  const activeMaterialColor = reduceTransparency
    ? theme.colors.surface.primary
    : withOpacity(activeColor, isDark ? opacity[20] : opacity[10]);
  const activeMaterialBorder = withOpacity(activeColor, isDark ? opacity[20] : opacity[15]);
  const shadowStyle = {
    ...getShadowForMode('md', isDark),
    shadowColor: theme.colors.glass.shadow,
    elevation: isDark ? 8 : 5,
  };

  return (
    <View pointerEvents="box-none" style={styles.outer}>
      <View
        pointerEvents="box-none"
        style={[
          styles.frame,
          {
            paddingBottom: bottomInset + bottomOffset,
            paddingHorizontal: sidePadding,
          },
        ]}
      >
        <View style={[styles.shell, shadowStyle]}>
          <View
            accessibilityRole="tablist"
            style={[
              styles.shellClip,
              {
                backgroundColor: reduceTransparency ? theme.colors.surface.elevated : 'transparent',
                borderColor: shellBorder,
                height: barHeight,
              },
            ]}
          >
            <DesignSystemBlurView
              fill
              borderRadius={BAR_RADIUS}
              intensity={isDark ? 'ultra' : 'ultra'}
              tint={isDark ? 'dark' : 'light'}
              overlayColor={theme.colors.surface.elevated}
              overlayOpacity={reduceTransparency ? opacity[0] : opacity[8]}
            />
            <View
              pointerEvents="none"
              style={[StyleSheet.absoluteFill, { backgroundColor: shellBackground }]}
            />
            <View pointerEvents="none" style={[styles.topGlint, { backgroundColor: topGlint }]} />
            <View
              pointerEvents="none"
              style={[styles.bottomShade, { backgroundColor: bottomGlass }]}
            />

            <View style={styles.itemsRow}>
              {state.routes.map((route, index) => {
                const descriptor = descriptors[route.key];
                const options = descriptor?.options ?? {};
                const label =
                  typeof options.tabBarLabel === 'string'
                    ? options.tabBarLabel
                    : typeof options.title === 'string'
                      ? options.title
                      : route.name;
                const badge =
                  typeof options.tabBarBadge === 'number' ? options.tabBarBadge : undefined;
                const isFocused = state.index === index;

                const onPress = () => {
                  const event = navigation.emit({
                    canPreventDefault: true,
                    target: route.key,
                    type: 'tabPress',
                  });

                  if (!isFocused && !event.defaultPrevented) {
                    navigation.navigate(route.name, route.params);
                  }
                };

                const onLongPress = () => {
                  navigation.emit({
                    target: route.key,
                    type: 'tabLongPress',
                  });
                };

                return (
                  <TabItem
                    key={route.key}
                    accessibilityLabel={options.tabBarAccessibilityLabel}
                    activeColor={activeColor}
                    activeIndex={activeIndex}
                    activeMaterialBorder={activeMaterialBorder}
                    activeMaterialColor={activeMaterialColor}
                    badge={badge}
                    iconName={icons[route.name] || 'circle'}
                    inactiveColor={inactiveColor}
                    index={index}
                    isFocused={isFocused}
                    label={label}
                    onLongPress={onLongPress}
                    onPress={onPress}
                    shouldAnimateVisuals={shouldAnimateVisuals}
                    showLabel={showLabels}
                    testID={(options as any).tabBarButtonTestID}
                  />
                );
              })}
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
  },
  frame: {
    alignItems: 'center',
    width: '100%',
  },
  shell: {
    maxWidth: BAR_MAX_WIDTH,
    width: '100%',
  },
  shellClip: {
    borderRadius: BAR_RADIUS,
    borderWidth: borderWidth.hairline,
    overflow: 'hidden',
    width: '100%',
  },
  topGlint: {
    borderRadius: borderRadius.full,
    height: borderWidth.hairline,
    left: spacing[5],
    position: 'absolute',
    right: spacing[5],
    top: spacing[0.5],
  },
  bottomShade: {
    bottom: 0,
    height: spacing[5],
    left: 0,
    position: 'absolute',
    right: 0,
  },
  itemsRow: {
    alignItems: 'center',
    flexDirection: 'row',
    height: '100%',
    paddingHorizontal: spacing[1],
    paddingVertical: spacing[1],
  },
  tabItem: {
    alignItems: 'center',
    flex: 1,
    height: '100%',
    justifyContent: 'center',
    paddingHorizontal: spacing[0.5],
  },
  activeMaterial: {
    borderRadius: TAB_RADIUS,
    borderWidth: borderWidth.hairline,
    bottom: spacing[0.5],
    left: spacing[0.5],
    position: 'absolute',
    right: spacing[0.5],
    top: spacing[0.5],
  },
  tabContent: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: TAB_MIN_HEIGHT,
    width: '100%',
  },
  iconSlot: {
    alignItems: 'center',
    height: TAB_ICON_SLOT,
    justifyContent: 'center',
    position: 'relative',
    width: TAB_ICON_SLOT,
  },
  badge: {
    alignItems: 'center',
    borderRadius: borderRadius.full,
    borderWidth: borderWidth.thick,
    height: controlSizes.badge.sizeSm,
    justifyContent: 'center',
    minWidth: controlSizes.badge.sizeSm,
    paddingHorizontal: spacing[1],
    position: 'absolute',
    right: -spacing[0.5],
    top: -spacing[0.5],
  },
  badgeText: {
    fontSize: fontSizeScale['2xs'],
    fontWeight: fontWeights.bold,
    textAlign: 'center',
  },
  tabLabel: {
    fontSize: fontSizeScale['2xs'],
    lineHeight: spacing[3],
    marginTop: spacing[0],
    maxWidth: '100%',
    textAlign: 'center',
  },
});
