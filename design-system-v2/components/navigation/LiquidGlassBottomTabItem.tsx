import React, { memo, useCallback, useEffect, useMemo } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import type { BottomTabBarButtonProps, BottomTabBarProps } from '@react-navigation/bottom-tabs';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import {
  LIQUID_GLASS_BOTTOM_TAB_TOKENS,
  type LiquidGlassBottomTabColorTokens,
} from './liquidGlassBottomTab.tokens';
import type { LiquidGlassBottomTabMetrics } from './useLiquidGlassBottomTabMetrics';

type FeatherIconName = React.ComponentProps<typeof Feather>['name'];
type BottomTabRoute = BottomTabBarProps['state']['routes'][number];
type BottomTabDescriptor = BottomTabBarProps['descriptors'][string];

export type LiquidGlassBottomTabIconMap = Readonly<Record<string, string | undefined>>;

type LiquidGlassBottomTabItemProps = {
  route: BottomTabRoute;
  descriptor: BottomTabDescriptor;
  focused: boolean;
  index: number;
  metrics: LiquidGlassBottomTabMetrics;
  colors: LiquidGlassBottomTabColorTokens;
  iconName?: string;
  reduceMotion: boolean;
  onLayout: (routeKey: string, event: LayoutChangeEvent) => void;
  onPress: () => void;
  onLongPress: () => void;
};

const FEATHER_GLYPHS = Feather.glyphMap as Record<string, number>;

function resolveFeatherIconName(iconName?: string): FeatherIconName {
  if (iconName && Object.prototype.hasOwnProperty.call(FEATHER_GLYPHS, iconName)) {
    return iconName as FeatherIconName;
  }

  return 'circle';
}

function getLabelText(route: BottomTabRoute, descriptor: BottomTabDescriptor): string {
  const { options } = descriptor;

  if (typeof options.tabBarLabel === 'string') {
    return options.tabBarLabel;
  }

  if (typeof options.title === 'string') {
    return options.title;
  }

  return route.name;
}

function LiquidGlassBottomTabItemComponent({
  route,
  descriptor,
  focused,
  metrics,
  colors,
  iconName,
  reduceMotion,
  onLayout,
  onPress,
  onLongPress,
}: LiquidGlassBottomTabItemProps) {
  const { options } = descriptor;
  const focusedProgress = useSharedValue(focused ? 1 : 0);
  const pressScale = useSharedValue(LIQUID_GLASS_BOTTOM_TAB_TOKENS.itemMotion.restScale);
  const labelText = useMemo(() => getLabelText(route, descriptor), [descriptor, route]);
  const activeTint = options.tabBarActiveTintColor ?? colors.activeTint;
  const inactiveTint = options.tabBarInactiveTintColor ?? colors.inactiveTint;
  const contentColor = focused ? activeTint : inactiveTint;
  const showLabel = options.tabBarShowLabel !== false;
  const accessibilityLabel = options.tabBarAccessibilityLabel ?? labelText;
  const badge = options.tabBarBadge;

  useEffect(() => {
    if (reduceMotion) {
      focusedProgress.value = focused ? 1 : 0;
      return;
    }

    focusedProgress.value = withSpring(
      focused ? 1 : 0,
      LIQUID_GLASS_BOTTOM_TAB_TOKENS.motion.itemSpring
    );
  }, [focused, focusedProgress, reduceMotion]);

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      onLayout(route.key, event);
    },
    [onLayout, route.key]
  );

  const handlePress = useCallback<NonNullable<BottomTabBarButtonProps['onPress']>>(() => {
    onPress();
  }, [onPress]);

  const handleLongPress = useCallback<NonNullable<BottomTabBarButtonProps['onLongPress']>>(() => {
    onLongPress();
  }, [onLongPress]);

  const handlePressIn = useCallback(
    (_event?: GestureResponderEvent) => {
      if (reduceMotion) {
        pressScale.value = LIQUID_GLASS_BOTTOM_TAB_TOKENS.itemMotion.inactivePressScale;
        return;
      }

      pressScale.value = withSpring(
        LIQUID_GLASS_BOTTOM_TAB_TOKENS.itemMotion.activePressScale,
        LIQUID_GLASS_BOTTOM_TAB_TOKENS.motion.pressSpring
      );
    },
    [pressScale, reduceMotion]
  );

  const handlePressOut = useCallback(
    (_event?: GestureResponderEvent) => {
      if (reduceMotion) {
        pressScale.value = LIQUID_GLASS_BOTTOM_TAB_TOKENS.itemMotion.restScale;
        return;
      }

      pressScale.value = withSpring(
        LIQUID_GLASS_BOTTOM_TAB_TOKENS.itemMotion.restScale,
        LIQUID_GLASS_BOTTOM_TAB_TOKENS.motion.releaseSpring
      );
    },
    [pressScale, reduceMotion]
  );

  const pressAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.value }],
  }));

  const iconAnimatedStyle = useAnimatedStyle(() => ({
    opacity:
      LIQUID_GLASS_BOTTOM_TAB_TOKENS.itemMotion.inactiveOpacity +
      focusedProgress.value * LIQUID_GLASS_BOTTOM_TAB_TOKENS.itemMotion.activeOpacityLift,
    transform: [
      {
        translateY:
          LIQUID_GLASS_BOTTOM_TAB_TOKENS.itemMotion.activeIconTranslateY * focusedProgress.value,
      },
      {
        scale:
          LIQUID_GLASS_BOTTOM_TAB_TOKENS.itemMotion.restScale +
          focusedProgress.value * LIQUID_GLASS_BOTTOM_TAB_TOKENS.itemMotion.activeIconScaleLift,
      },
    ],
  }));

  const iconGlowStyle = useAnimatedStyle(() => ({
    opacity: focusedProgress.value * LIQUID_GLASS_BOTTOM_TAB_TOKENS.itemMotion.iconGlowOpacity,
    transform: [
      {
        scale:
          LIQUID_GLASS_BOTTOM_TAB_TOKENS.itemMotion.iconGlowBaseScale +
          focusedProgress.value * LIQUID_GLASS_BOTTOM_TAB_TOKENS.itemMotion.iconGlowScaleLift,
      },
    ],
  }));

  const labelAnimatedStyle = useAnimatedStyle(() => ({
    opacity:
      LIQUID_GLASS_BOTTOM_TAB_TOKENS.itemMotion.inactiveOpacity +
      focusedProgress.value * LIQUID_GLASS_BOTTOM_TAB_TOKENS.itemMotion.activeOpacityLift,
    transform: [
      {
        translateY:
          LIQUID_GLASS_BOTTOM_TAB_TOKENS.itemMotion.labelTranslateYBase +
          LIQUID_GLASS_BOTTOM_TAB_TOKENS.itemMotion.activeIconTranslateY * focusedProgress.value,
      },
    ],
  }));

  const renderedIcon = options.tabBarIcon ? (
    options.tabBarIcon({
      focused,
      color: contentColor,
      size: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.iconSize,
    })
  ) : (
    <Feather
      name={resolveFeatherIconName(iconName)}
      size={LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.iconSize}
      color={contentColor}
    />
  );

  const renderedLabel =
    typeof options.tabBarLabel === 'function' ? (
      options.tabBarLabel({
        focused,
        color: focused
          ? (options.tabBarActiveTintColor ?? colors.labelActive)
          : colors.labelInactive,
        position: 'below-icon',
        children: labelText,
      })
    ) : (
      <Text
        allowFontScaling={options.tabBarAllowFontScaling !== false}
        numberOfLines={1}
        ellipsizeMode="tail"
        style={[
          styles.label,
          {
            color: focused
              ? (options.tabBarActiveTintColor ?? colors.labelActive)
              : colors.labelInactive,
          },
          options.tabBarLabelStyle as StyleProp<TextStyle>,
        ]}
      >
        {labelText}
      </Text>
    );

  const visualContent = (
    <Animated.View
      style={[
        styles.buttonContent,
        !showLabel && styles.buttonContentWithoutLabel,
        pressAnimatedStyle,
      ]}
    >
      <View style={styles.iconStage}>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.iconGlow,
            {
              backgroundColor: colors.iconGlow,
              shadowColor: activeTint,
            },
            iconGlowStyle,
          ]}
        />
        <Animated.View
          style={[
            styles.iconWrap,
            options.tabBarIconStyle as StyleProp<ViewStyle>,
            iconAnimatedStyle,
          ]}
        >
          {renderedIcon}
        </Animated.View>
        {badge != null ? (
          <Text
            allowFontScaling
            maxFontSizeMultiplier={1.2}
            numberOfLines={1}
            style={[
              styles.badge,
              {
                minWidth: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.badgeMinSize,
                backgroundColor: colors.badgeBackground,
                color: colors.badgeText,
                borderColor: colors.badgeBorder,
              },
              options.tabBarBadgeStyle,
            ]}
          >
            {badge}
          </Text>
        ) : null}
      </View>
      {showLabel ? (
        <Animated.View style={[styles.labelWrap, labelAnimatedStyle]}>
          {renderedLabel}
        </Animated.View>
      ) : null}
    </Animated.View>
  );

  const buttonAccessibilityState = { selected: focused };
  const buttonStyle = styles.button as StyleProp<ViewStyle>;
  const customButton = options.tabBarButton?.({
    children: visualContent,
    onPress: handlePress,
    onLongPress: handleLongPress,
    onPressIn: handlePressIn,
    onPressOut: handlePressOut,
    accessibilityRole: 'tab',
    accessibilityState: buttonAccessibilityState,
    accessibilityLabel,
    testID: (options as any).tabBarButtonTestID,
    style: buttonStyle,
  });

  return (
    <View
      onLayout={handleLayout}
      style={[styles.itemSlot, options.tabBarItemStyle, { height: metrics.itemHeight }]}
    >
      {customButton ?? (
        <Pressable
          accessibilityRole="tab"
          accessibilityState={buttonAccessibilityState}
          accessibilityLabel={accessibilityLabel}
          testID={(options as any).tabBarButtonTestID}
          hitSlop={LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.touchHitSlop}
          onPress={handlePress}
          onLongPress={handleLongPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          style={styles.button}
        >
          {visualContent}
        </Pressable>
      )}
    </View>
  );
}

export const LiquidGlassBottomTabItem = memo(LiquidGlassBottomTabItemComponent);

const styles = StyleSheet.create({
  itemSlot: {
    flex: 1,
    minWidth: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.itemMinWidth,
    maxWidth: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.itemMaxWidth,
  },
  button: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: LIQUID_GLASS_BOTTOM_TAB_TOKENS.radii.indicator,
    overflow: 'visible',
  },
  buttonContent: {
    minHeight: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.itemHeight,
    minWidth: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.itemContentMinWidth,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.itemContentPaddingTop,
    paddingBottom: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.itemContentPaddingBottom,
    paddingHorizontal: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.itemContentPaddingHorizontal,
  },
  buttonContentWithoutLabel: {
    paddingTop: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.labelMarginTop,
  },
  iconStage: {
    width: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.iconStageWidth,
    height: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.iconStageHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconGlow: {
    position: 'absolute',
    width: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.iconGlowWidth,
    height: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.iconGlowHeight,
    borderRadius: LIQUID_GLASS_BOTTOM_TAB_TOKENS.radii.indicator,
    shadowOffset: {
      width: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.indicatorOverhangX,
      height: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.iconGlowShadowOffsetY,
    },
    shadowOpacity: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.iconGlowShadowOpacity,
    shadowRadius: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.iconGlowShadowRadius,
    elevation: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.iconGlowElevation,
  },
  iconWrap: {
    width: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.iconWrapWidth,
    height: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.iconWrapHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelWrap: {
    alignSelf: 'stretch',
    minHeight: LIQUID_GLASS_BOTTOM_TAB_TOKENS.typography.labelLineHeight,
    marginTop: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.labelMarginTop,
    paddingHorizontal: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.labelPaddingHorizontal,
  },
  label: {
    textAlign: 'center',
    fontSize: LIQUID_GLASS_BOTTOM_TAB_TOKENS.typography.labelFontSize,
    lineHeight: LIQUID_GLASS_BOTTOM_TAB_TOKENS.typography.labelLineHeight,
    fontWeight: LIQUID_GLASS_BOTTOM_TAB_TOKENS.typography.labelFontWeight,
    letterSpacing: 0,
  },
  badge: {
    position: 'absolute',
    top: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.badgeOffsetTop,
    right: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.badgeOffsetRight,
    height: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.badgeMinSize,
    paddingHorizontal: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.badgePaddingHorizontal,
    borderRadius: LIQUID_GLASS_BOTTOM_TAB_TOKENS.radii.badge,
    borderWidth: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.itemContentPaddingTop,
    overflow: 'hidden',
    textAlign: 'center',
    fontSize: LIQUID_GLASS_BOTTOM_TAB_TOKENS.typography.badgeFontSize,
    lineHeight: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.badgeMinSize,
    fontWeight: LIQUID_GLASS_BOTTOM_TAB_TOKENS.typography.badgeFontWeight,
    letterSpacing: 0,
  },
});
