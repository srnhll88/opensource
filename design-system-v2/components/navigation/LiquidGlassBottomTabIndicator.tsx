import React, { memo, useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import {
  LIQUID_GLASS_BOTTOM_TAB_TOKENS,
  type LiquidGlassBottomTabColorTokens,
} from './liquidGlassBottomTab.tokens';
import type {
  LiquidGlassBottomTabMetrics,
  LiquidGlassTabLayout,
} from './useLiquidGlassBottomTabMetrics';

type LiquidGlassBottomTabIndicatorProps = {
  activeKey: string;
  layout: LiquidGlassTabLayout;
  metrics: LiquidGlassBottomTabMetrics;
  colors: LiquidGlassBottomTabColorTokens;
  reduceMotion: boolean;
};

function resolveIndicatorFrame(layout: LiquidGlassTabLayout, dockWidth: number) {
  const { layout: tokenLayout } = LIQUID_GLASS_BOTTOM_TAB_TOKENS;
  const dockInset = tokenLayout.dockPaddingX / 2;
  const maxWidth = Math.max(dockWidth - dockInset * 2, tokenLayout.indicatorMinWidth);
  const availableWidth = layout.width - tokenLayout.indicatorInsetX * 2;
  const naturalWidth = availableWidth + tokenLayout.indicatorOverhangX * 2;
  const width = Math.min(Math.max(naturalWidth, tokenLayout.indicatorMinWidth), maxWidth);
  const centeredX = layout.x + (layout.width - width) / 2;
  const x = Math.min(Math.max(centeredX, dockInset), dockWidth - width - dockInset);

  return { x, width };
}

function LiquidGlassBottomTabIndicatorComponent({
  activeKey,
  layout,
  metrics,
  colors,
  reduceMotion,
}: LiquidGlassBottomTabIndicatorProps) {
  const initialFrame = useMemo(
    () => resolveIndicatorFrame(layout, metrics.dockWidth),
    [layout, metrics.dockWidth]
  );
  const translateX = useSharedValue(initialFrame.x);
  const indicatorWidth = useSharedValue(initialFrame.width);
  const pulse = useSharedValue(0);

  useEffect(() => {
    const nextFrame = resolveIndicatorFrame(layout, metrics.dockWidth);

    if (reduceMotion) {
      translateX.value = nextFrame.x;
      indicatorWidth.value = nextFrame.width;
      pulse.value = 0;
      return;
    }

    translateX.value = withSpring(
      nextFrame.x,
      LIQUID_GLASS_BOTTOM_TAB_TOKENS.motion.indicatorSpring
    );
    indicatorWidth.value = withSpring(
      nextFrame.width,
      LIQUID_GLASS_BOTTOM_TAB_TOKENS.motion.indicatorSpring
    );
  }, [indicatorWidth, layout, metrics.dockWidth, reduceMotion, translateX, pulse]);

  useEffect(() => {
    if (reduceMotion) {
      pulse.value = 0;
      return;
    }

    pulse.value = 0;
    pulse.value = withSequence(
      withTiming(1, { duration: LIQUID_GLASS_BOTTOM_TAB_TOKENS.motion.pulseInDuration }),
      withTiming(0, { duration: LIQUID_GLASS_BOTTOM_TAB_TOKENS.motion.pulseOutDuration })
    );
  }, [activeKey, pulse, reduceMotion]);

  const indicatorStyle = useAnimatedStyle(() => ({
    width: indicatorWidth.value,
    transform: [{ translateX: translateX.value }],
  }));

  const haloStyle = useAnimatedStyle(() => {
    const outset = LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.indicatorHaloOutset;

    return {
      opacity:
        LIQUID_GLASS_BOTTOM_TAB_TOKENS.indicator.haloOpacityBase +
        pulse.value * LIQUID_GLASS_BOTTOM_TAB_TOKENS.indicator.haloOpacityPulse,
      width: indicatorWidth.value + outset * 2,
      transform: [
        { translateX: translateX.value - outset },
        { scaleX: 1 + pulse.value * LIQUID_GLASS_BOTTOM_TAB_TOKENS.indicator.haloScaleXPulse },
        { scaleY: 1 + pulse.value * LIQUID_GLASS_BOTTOM_TAB_TOKENS.indicator.haloScaleYPulse },
      ],
    };
  });

  const top = metrics.indicatorTop;
  const height = metrics.indicatorHeight;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View
        style={[
          styles.halo,
          {
            top,
            height,
            borderRadius: LIQUID_GLASS_BOTTOM_TAB_TOKENS.radii.indicator,
            backgroundColor: colors.halo,
            shadowColor: colors.activeTint,
          },
          haloStyle,
        ]}
      >
        <View
          style={[
            styles.haloCore,
            {
              backgroundColor: colors.haloStrong,
              borderRadius: LIQUID_GLASS_BOTTOM_TAB_TOKENS.radii.indicator,
            },
          ]}
        />
      </Animated.View>

      <Animated.View
        style={[
          styles.indicator,
          {
            top,
            height,
            borderRadius: LIQUID_GLASS_BOTTOM_TAB_TOKENS.radii.indicator,
            backgroundColor: colors.indicatorSurface,
            borderColor: colors.indicatorBorder,
            shadowColor: colors.shadowColor,
          },
          indicatorStyle,
        ]}
      >
        <LinearGradient
          pointerEvents="none"
          colors={colors.indicatorGradient}
          start={LIQUID_GLASS_BOTTOM_TAB_TOKENS.gradientPoints.indicatorStart}
          end={LIQUID_GLASS_BOTTOM_TAB_TOKENS.gradientPoints.indicatorEnd}
          style={StyleSheet.absoluteFill}
        />
        <LinearGradient
          pointerEvents="none"
          colors={[
            colors.indicatorHighlight,
            LIQUID_GLASS_BOTTOM_TAB_TOKENS.colors.transparentSurface,
          ]}
          start={LIQUID_GLASS_BOTTOM_TAB_TOKENS.gradientPoints.verticalStart}
          end={LIQUID_GLASS_BOTTOM_TAB_TOKENS.gradientPoints.verticalEnd}
          style={styles.indicatorHighlight}
        />
        <View
          pointerEvents="none"
          style={[
            styles.indicatorShade,
            {
              backgroundColor: colors.indicatorShade,
              borderBottomLeftRadius: LIQUID_GLASS_BOTTOM_TAB_TOKENS.radii.indicator,
              borderBottomRightRadius: LIQUID_GLASS_BOTTOM_TAB_TOKENS.radii.indicator,
            },
          ]}
        />
      </Animated.View>
    </View>
  );
}

export const LiquidGlassBottomTabIndicator = memo(LiquidGlassBottomTabIndicatorComponent);

const styles = StyleSheet.create({
  halo: {
    position: 'absolute',
    left: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.indicatorOverhangX,
    shadowOffset: {
      width: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.indicatorOverhangX,
      height: LIQUID_GLASS_BOTTOM_TAB_TOKENS.indicator.haloShadowOffsetY,
    },
    shadowOpacity: LIQUID_GLASS_BOTTOM_TAB_TOKENS.indicator.haloShadowOpacity,
    shadowRadius: LIQUID_GLASS_BOTTOM_TAB_TOKENS.indicator.haloShadowRadius,
    elevation: LIQUID_GLASS_BOTTOM_TAB_TOKENS.indicator.haloElevation,
  },
  haloCore: {
    flex: 1,
    opacity: LIQUID_GLASS_BOTTOM_TAB_TOKENS.indicator.haloCoreOpacity,
  },
  indicator: {
    position: 'absolute',
    left: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.indicatorOverhangX,
    overflow: 'hidden',
    borderWidth: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.itemContentPaddingTop,
    shadowOffset: {
      width: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.indicatorOverhangX,
      height: LIQUID_GLASS_BOTTOM_TAB_TOKENS.indicator.shadowOffsetY,
    },
    shadowOpacity: LIQUID_GLASS_BOTTOM_TAB_TOKENS.indicator.shadowOpacity,
    shadowRadius: LIQUID_GLASS_BOTTOM_TAB_TOKENS.indicator.shadowRadius,
    elevation: LIQUID_GLASS_BOTTOM_TAB_TOKENS.indicator.elevation,
  },
  indicatorHighlight: {
    position: 'absolute',
    top: LIQUID_GLASS_BOTTOM_TAB_TOKENS.indicator.highlightTop,
    left: LIQUID_GLASS_BOTTOM_TAB_TOKENS.indicator.highlightInsetX,
    right: LIQUID_GLASS_BOTTOM_TAB_TOKENS.indicator.highlightInsetX,
    height: LIQUID_GLASS_BOTTOM_TAB_TOKENS.indicator.highlightHeight,
    borderTopLeftRadius: LIQUID_GLASS_BOTTOM_TAB_TOKENS.radii.indicator,
    borderTopRightRadius: LIQUID_GLASS_BOTTOM_TAB_TOKENS.radii.indicator,
  },
  indicatorShade: {
    position: 'absolute',
    left: LIQUID_GLASS_BOTTOM_TAB_TOKENS.indicator.shadeInsetX,
    right: LIQUID_GLASS_BOTTOM_TAB_TOKENS.indicator.shadeInsetX,
    bottom: LIQUID_GLASS_BOTTOM_TAB_TOKENS.indicator.shadeBottom,
    height: LIQUID_GLASS_BOTTOM_TAB_TOKENS.indicator.shadeHeight,
    opacity: LIQUID_GLASS_BOTTOM_TAB_TOKENS.indicator.shadeOpacity,
  },
});
