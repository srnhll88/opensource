import React, {
  createContext,
  memo,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  AccessibilityInfo,
  Keyboard,
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { useTheme } from '../../theme';
import {
  LIQUID_GLASS_BOTTOM_TAB_TOKENS,
  MEMO_BOTTOM_TAB_NAVIGATOR_SCREEN_OPTIONS,
  resolveLiquidGlassBottomTabColors,
} from './liquidGlassBottomTab.tokens';
import {
  getLiquidGlassBottomTabReservedHeight,
  useLiquidGlassBottomTabMetrics,
} from './useLiquidGlassBottomTabMetrics';
import { LiquidGlassBottomTabIndicator } from './LiquidGlassBottomTabIndicator';
import {
  LiquidGlassBottomTabItem,
  type LiquidGlassBottomTabIconMap,
} from './LiquidGlassBottomTabItem';

export { MEMO_BOTTOM_TAB_NAVIGATOR_SCREEN_OPTIONS };
export type { LiquidGlassBottomTabIconMap };

export type BottomChromeState = {
  height: number;
  isVisible: boolean;
  isCompact: boolean;
};

type BottomChromeContextValue = BottomChromeState & {
  setChromeHeight: (height: number) => void;
  setChromeVisible: (visible: boolean) => void;
  setChromeCompact: (compact: boolean) => void;
};

export type LiquidGlassBottomTabBarProps = BottomTabBarProps & {
  icons?: LiquidGlassBottomTabIconMap;
};

const EMPTY_BOTTOM_CHROME: BottomChromeState = {
  height: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.indicatorOverhangX,
  isVisible: false,
  isCompact: false,
};
const DEFAULT_SAFE_AREA_INSETS = {
  top: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.indicatorOverhangX,
  right: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.indicatorOverhangX,
  bottom: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.indicatorOverhangX,
  left: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.indicatorOverhangX,
};

const BottomChromeContext = createContext<BottomChromeContextValue | null>(null);

export function LiquidGlassBottomTabBarProvider({ children }: { children: ReactNode }) {
  const insets = useContext(SafeAreaInsetsContext) ?? DEFAULT_SAFE_AREA_INSETS;
  const defaultHeight = useMemo(
    () => getLiquidGlassBottomTabReservedHeight(insets.bottom),
    [insets.bottom]
  );
  const [height, setHeight] = useState(defaultHeight);
  const [isVisible, setIsVisible] = useState(true);
  const [isCompact, setIsCompact] = useState(false);

  useEffect(() => {
    setHeight((current) => (current <= 0 ? current : defaultHeight));
  }, [defaultHeight]);

  const setChromeHeight = useCallback((nextHeight: number) => {
    const normalizedHeight = Math.max(0, Math.round(nextHeight));

    setHeight((current) => (Math.abs(current - normalizedHeight) < 1 ? current : normalizedHeight));
  }, []);

  const setChromeVisible = useCallback((nextVisible: boolean) => {
    setIsVisible((current) => (current === nextVisible ? current : nextVisible));
  }, []);

  const setChromeCompact = useCallback((nextCompact: boolean) => {
    setIsCompact((current) => (current === nextCompact ? current : nextCompact));
  }, []);

  const value = useMemo<BottomChromeContextValue>(
    () => ({
      height,
      isVisible,
      isCompact,
      setChromeHeight,
      setChromeVisible,
      setChromeCompact,
    }),
    [height, isCompact, isVisible, setChromeCompact, setChromeHeight, setChromeVisible]
  );

  return <BottomChromeContext.Provider value={value}>{children}</BottomChromeContext.Provider>;
}

export const GlassTabBarProvider = LiquidGlassBottomTabBarProvider;

export function useBottomChrome(): BottomChromeState {
  const context = useContext(BottomChromeContext);

  if (!context) {
    return EMPTY_BOTTOM_CHROME;
  }

  return {
    height: context.height,
    isVisible: context.isVisible,
    isCompact: context.isCompact,
  };
}

export function useGlassTabBarHeight(): number {
  return useBottomChrome().height;
}

export function useBottomChromeController(): BottomChromeContextValue | null {
  return useContext(BottomChromeContext);
}

type LiquidGlassAccessibilityPreferences = {
  reduceMotion: boolean;
  reduceTransparency: boolean;
  screenReaderEnabled: boolean;
};

function useLiquidGlassAccessibilityPreferences(): LiquidGlassAccessibilityPreferences {
  const [preferences, setPreferences] = useState<LiquidGlassAccessibilityPreferences>({
    reduceMotion: false,
    reduceTransparency: false,
    screenReaderEnabled: false,
  });

  useEffect(() => {
    let mounted = true;

    const applyPreference = <K extends keyof LiquidGlassAccessibilityPreferences>(
      key: K,
      value: LiquidGlassAccessibilityPreferences[K]
    ) => {
      if (!mounted) {
        return;
      }

      setPreferences((current) =>
        current[key] === value ? current : { ...current, [key]: value }
      );
    };

    void AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => applyPreference('reduceMotion', value))
      .catch(() => undefined);
    void AccessibilityInfo.isReduceTransparencyEnabled()
      .then((value) => applyPreference('reduceTransparency', value))
      .catch(() => undefined);
    void AccessibilityInfo.isScreenReaderEnabled()
      .then((value) => applyPreference('screenReaderEnabled', value))
      .catch(() => undefined);

    const reduceMotionSubscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (value) => applyPreference('reduceMotion', value)
    );
    const reduceTransparencySubscription = AccessibilityInfo.addEventListener(
      'reduceTransparencyChanged',
      (value) => applyPreference('reduceTransparency', value)
    );
    const screenReaderSubscription = AccessibilityInfo.addEventListener(
      'screenReaderChanged',
      (value) => applyPreference('screenReaderEnabled', value)
    );

    return () => {
      mounted = false;
      reduceMotionSubscription.remove();
      reduceTransparencySubscription.remove();
      screenReaderSubscription.remove();
    };
  }, []);

  return preferences;
}

function useKeyboardVisible(): boolean {
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSubscription = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const hideSubscription = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  return keyboardVisible;
}

function LiquidGlassBottomTabBarComponent({
  state,
  descriptors,
  navigation,
  icons,
}: LiquidGlassBottomTabBarProps) {
  const { theme } = useTheme();
  const bottomChromeController = useBottomChromeController();
  const setChromeHeight = bottomChromeController?.setChromeHeight;
  const setChromeVisible = bottomChromeController?.setChromeVisible;
  const isCompact = bottomChromeController?.isCompact ?? false;
  const accessibility = useLiquidGlassAccessibilityPreferences();
  const keyboardVisible = useKeyboardVisible();
  const activeRoute = state.routes[state.index];
  const activeDescriptor = activeRoute ? descriptors[activeRoute.key] : undefined;
  const activeOptions = activeDescriptor?.options;
  const activeTabBarStyle = StyleSheet.flatten(activeOptions?.tabBarStyle as StyleProp<ViewStyle>);
  const hiddenByStyle = activeTabBarStyle?.display === 'none';
  const hiddenByKeyboard = keyboardVisible && (activeOptions?.tabBarHideOnKeyboard ?? true);
  const visible = state.routes.length > 0 && !hiddenByStyle && !hiddenByKeyboard;
  const metrics = useLiquidGlassBottomTabMetrics({
    tabCount: state.routes.length,
    visible,
  });
  const colors = useMemo(
    () => resolveLiquidGlassBottomTabColors(theme, accessibility.reduceTransparency),
    [accessibility.reduceTransparency, theme]
  );
  const visibilityProgress = useSharedValue(visible ? 1 : 0);
  const compactProgress = useSharedValue(isCompact ? 1 : 0);

  useEffect(() => {
    setChromeHeight?.(visible ? metrics.reservedHeight : 0);
    setChromeVisible?.(visible);

    return () => {
      setChromeHeight?.(0);
      setChromeVisible?.(false);
    };
  }, [metrics.reservedHeight, setChromeHeight, setChromeVisible, visible]);

  useEffect(() => {
    const target = visible ? 1 : 0;

    if (accessibility.reduceMotion) {
      visibilityProgress.value = target;
      return;
    }

    visibilityProgress.value = withTiming(target, {
      duration: LIQUID_GLASS_BOTTOM_TAB_TOKENS.motion.hideDuration,
    });
  }, [accessibility.reduceMotion, visibilityProgress, visible]);

  useEffect(() => {
    const target = isCompact ? 1 : 0;

    if (accessibility.reduceMotion) {
      compactProgress.value = target;
      return;
    }

    compactProgress.value = withTiming(target, {
      duration: LIQUID_GLASS_BOTTOM_TAB_TOKENS.motion.hideDuration,
    });
  }, [accessibility.reduceMotion, compactProgress, isCompact]);

  const hostAnimatedStyle = useAnimatedStyle(() => ({
    opacity: visibilityProgress.value,
    transform: [
      {
        translateY:
          (LIQUID_GLASS_BOTTOM_TAB_TOKENS.itemMotion.restScale - visibilityProgress.value) *
          (metrics.dockHeight +
            metrics.dockBottomOffset +
            LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.reservedTopGap),
      },
      {
        scale:
          LIQUID_GLASS_BOTTOM_TAB_TOKENS.itemMotion.restScale -
          compactProgress.value * LIQUID_GLASS_BOTTOM_TAB_TOKENS.chrome.compactScaleReduction,
      },
    ],
  }));

  const handleTabPress = useCallback(
    (route: BottomTabBarProps['state']['routes'][number], focused: boolean) => {
      const event = navigation.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      });

      if (focused || event.defaultPrevented) {
        return;
      }

      if (!accessibility.screenReaderEnabled) {
        void Haptics.selectionAsync().catch(() => undefined);
      }

      navigation.navigate(route.name, route.params);
    },
    [accessibility.screenReaderEnabled, navigation]
  );

  const handleTabLongPress = useCallback(
    (route: BottomTabBarProps['state']['routes'][number]) => {
      navigation.emit({
        type: 'tabLongPress',
        target: route.key,
      });
    },
    [navigation]
  );

  if (!activeRoute || metrics.dockWidth <= 0) {
    return null;
  }

  const activeLayout = metrics.layouts[activeRoute.key] ?? metrics.getFallbackLayout(state.index);
  const blurTint: React.ComponentProps<typeof BlurView>['tint'] =
    Platform.OS === 'ios'
      ? theme.isDark
        ? 'systemChromeMaterialDark'
        : 'systemChromeMaterialLight'
      : theme.isDark
        ? 'dark'
        : 'light';
  const shouldRenderBlur = Platform.OS === 'ios' && !accessibility.reduceTransparency;
  const hostHeight =
    LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.dockHeight +
    metrics.dockBottomOffset +
    LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.reservedTopGap;

  return (
    <View
      pointerEvents={visible ? 'box-none' : 'none'}
      style={[styles.host, { height: hostHeight }]}
    >
      <Animated.View
        style={[
          styles.positioner,
          {
            bottom: metrics.dockBottomOffset,
            width: metrics.dockWidth,
            height: metrics.dockHeight,
          },
          hostAnimatedStyle,
        ]}
      >
        <View
          style={[
            styles.shadowShell,
            {
              borderRadius: LIQUID_GLASS_BOTTOM_TAB_TOKENS.radii.dock,
              shadowColor: colors.shadowColor,
            },
          ]}
        >
          <View
            style={[
              styles.dock,
              {
                borderRadius: LIQUID_GLASS_BOTTOM_TAB_TOKENS.radii.dock,
                backgroundColor: colors.dockFallbackSurface,
                borderColor: colors.dockBorder,
              },
            ]}
          >
            {shouldRenderBlur ? (
              <BlurView
                tint={blurTint}
                intensity={
                  Platform.OS === 'ios'
                    ? LIQUID_GLASS_BOTTOM_TAB_TOKENS.blur.iosIntensity
                    : LIQUID_GLASS_BOTTOM_TAB_TOKENS.blur.androidIntensity
                }
                blurReductionFactor={LIQUID_GLASS_BOTTOM_TAB_TOKENS.blur.androidReductionFactor}
                style={StyleSheet.absoluteFill}
              />
            ) : null}

            <View
              pointerEvents="none"
              style={[StyleSheet.absoluteFill, { backgroundColor: colors.dockSurface }]}
            />
            <LinearGradient
              pointerEvents="none"
              colors={colors.dockGradient}
              start={LIQUID_GLASS_BOTTOM_TAB_TOKENS.gradientPoints.verticalStart}
              end={LIQUID_GLASS_BOTTOM_TAB_TOKENS.gradientPoints.verticalEnd}
              style={StyleSheet.absoluteFill}
            />
            {Platform.OS === 'android' ? (
              <View
                pointerEvents="none"
                style={[
                  styles.androidGlassDepth,
                  {
                    borderColor: colors.dockInnerBorder,
                    borderRadius: LIQUID_GLASS_BOTTOM_TAB_TOKENS.radii.dock,
                    backgroundColor: LIQUID_GLASS_BOTTOM_TAB_TOKENS.colors.transparentSurface,
                  },
                ]}
              />
            ) : null}
            <LinearGradient
              pointerEvents="none"
              colors={colors.reflection}
              start={LIQUID_GLASS_BOTTOM_TAB_TOKENS.gradientPoints.diagonalStart}
              end={LIQUID_GLASS_BOTTOM_TAB_TOKENS.gradientPoints.diagonalEnd}
              style={styles.reflection}
            />
            <View
              pointerEvents="none"
              style={[styles.topHighlight, { backgroundColor: colors.dockTopHighlight }]}
            />
            <View
              pointerEvents="none"
              style={[styles.bottomShade, { backgroundColor: colors.dockBottomShade }]}
            />

            <LiquidGlassBottomTabIndicator
              activeKey={activeRoute.key}
              layout={activeLayout}
              metrics={metrics}
              colors={{
                ...colors,
                activeTint: activeOptions?.tabBarActiveTintColor ?? colors.activeTint,
              }}
              reduceMotion={accessibility.reduceMotion}
            />

            <View
              style={[
                styles.tabRow,
                {
                  paddingHorizontal: metrics.dockPaddingX,
                  paddingVertical: metrics.dockPaddingY,
                },
              ]}
            >
              {state.routes.map((route, index) => {
                const descriptor = descriptors[route.key];

                if (!descriptor) {
                  return null;
                }

                const focused = index === state.index;

                return (
                  <LiquidGlassBottomTabItem
                    key={route.key}
                    route={route}
                    descriptor={descriptor}
                    focused={focused}
                    index={index}
                    metrics={metrics}
                    colors={colors}
                    iconName={icons?.[route.name]}
                    reduceMotion={accessibility.reduceMotion}
                    onLayout={metrics.onTabLayout}
                    onPress={() => handleTabPress(route, focused)}
                    onLongPress={() => handleTabLongPress(route)}
                  />
                );
              })}
            </View>
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

export const LiquidGlassBottomTabBar = memo(LiquidGlassBottomTabBarComponent);
export const GlassTabBar = LiquidGlassBottomTabBar;

export function createMemoTabBarRenderer(icons: LiquidGlassBottomTabIconMap) {
  const MemoizedTabBar = memo(function MemoizedLiquidGlassBottomTabBar(props: BottomTabBarProps) {
    return <LiquidGlassBottomTabBar {...props} icons={icons} />;
  });

  return function renderLiquidGlassBottomTabBar(props: BottomTabBarProps) {
    return <MemoizedTabBar {...props} />;
  };
}

export default LiquidGlassBottomTabBar;

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.indicatorOverhangX,
    right: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.indicatorOverhangX,
    bottom: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.indicatorOverhangX,
    zIndex: 100,
    alignItems: 'center',
  },
  positioner: {
    position: 'absolute',
    alignSelf: 'center',
  },
  shadowShell: {
    flex: 1,
    shadowOffset: {
      width: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.indicatorOverhangX,
      height: LIQUID_GLASS_BOTTOM_TAB_TOKENS.chrome.shadowOffsetY,
    },
    shadowOpacity: LIQUID_GLASS_BOTTOM_TAB_TOKENS.chrome.shadowOpacity,
    shadowRadius: LIQUID_GLASS_BOTTOM_TAB_TOKENS.chrome.shadowRadius,
    elevation: LIQUID_GLASS_BOTTOM_TAB_TOKENS.chrome.elevation,
  },
  dock: {
    flex: 1,
    overflow: 'hidden',
    borderWidth: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.itemContentPaddingTop,
  },
  androidGlassDepth: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.itemContentPaddingTop,
    opacity: LIQUID_GLASS_BOTTOM_TAB_TOKENS.chrome.androidDepthOpacity,
  },
  reflection: {
    position: 'absolute',
    top: LIQUID_GLASS_BOTTOM_TAB_TOKENS.chrome.reflectionTop,
    left: LIQUID_GLASS_BOTTOM_TAB_TOKENS.chrome.reflectionInsetX,
    right: LIQUID_GLASS_BOTTOM_TAB_TOKENS.chrome.reflectionInsetX,
    height: LIQUID_GLASS_BOTTOM_TAB_TOKENS.chrome.reflectionHeight,
    opacity: LIQUID_GLASS_BOTTOM_TAB_TOKENS.chrome.reflectionOpacity,
    borderTopLeftRadius: LIQUID_GLASS_BOTTOM_TAB_TOKENS.radii.dock,
    borderTopRightRadius: LIQUID_GLASS_BOTTOM_TAB_TOKENS.radii.dock,
  },
  topHighlight: {
    position: 'absolute',
    top: LIQUID_GLASS_BOTTOM_TAB_TOKENS.chrome.topHighlightTop,
    left: LIQUID_GLASS_BOTTOM_TAB_TOKENS.chrome.topHighlightInsetX,
    right: LIQUID_GLASS_BOTTOM_TAB_TOKENS.chrome.topHighlightInsetX,
    height: LIQUID_GLASS_BOTTOM_TAB_TOKENS.chrome.topHighlightHeight,
    opacity: LIQUID_GLASS_BOTTOM_TAB_TOKENS.chrome.topHighlightOpacity,
  },
  bottomShade: {
    position: 'absolute',
    left: LIQUID_GLASS_BOTTOM_TAB_TOKENS.chrome.bottomShadeInsetX,
    right: LIQUID_GLASS_BOTTOM_TAB_TOKENS.chrome.bottomShadeInsetX,
    bottom: LIQUID_GLASS_BOTTOM_TAB_TOKENS.chrome.bottomShadeBottom,
    height: LIQUID_GLASS_BOTTOM_TAB_TOKENS.chrome.bottomShadeHeight,
    opacity: LIQUID_GLASS_BOTTOM_TAB_TOKENS.chrome.bottomShadeOpacity,
    borderBottomLeftRadius: LIQUID_GLASS_BOTTOM_TAB_TOKENS.radii.dock,
    borderBottomRightRadius: LIQUID_GLASS_BOTTOM_TAB_TOKENS.radii.dock,
  },
  tabRow: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
