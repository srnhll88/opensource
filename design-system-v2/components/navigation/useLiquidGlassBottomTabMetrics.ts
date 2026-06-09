import { useCallback, useContext, useMemo, useState } from 'react';
import { Platform, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { LIQUID_GLASS_BOTTOM_TAB_TOKENS } from './liquidGlassBottomTab.tokens';

export type LiquidGlassTabLayout = {
  x: number;
  width: number;
  height: number;
  measured: boolean;
};

export type LiquidGlassBottomTabMetrics = {
  screenWidth: number;
  dockWidth: number;
  dockHeight: number;
  dockPaddingX: number;
  dockPaddingY: number;
  dockBottomOffset: number;
  reservedHeight: number;
  itemHeight: number;
  indicatorHeight: number;
  indicatorTop: number;
  tabCount: number;
  layouts: Readonly<Record<string, LiquidGlassTabLayout>>;
  getFallbackLayout: (index: number) => LiquidGlassTabLayout;
  onTabLayout: (routeKey: string, event: LayoutChangeEvent) => void;
};

type UseLiquidGlassBottomTabMetricsOptions = {
  tabCount: number;
  visible: boolean;
};

const DEFAULT_SAFE_AREA_INSETS = { top: 0, right: 0, bottom: 0, left: 0 };

const round = (value: number) => Math.round(value * 100) / 100;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function getLiquidGlassBottomTabReservedHeight(bottomInset = 0): number {
  const { layout } = LIQUID_GLASS_BOTTOM_TAB_TOKENS;
  const bottomOffset = Math.max(
    bottomInset,
    Platform.OS === 'ios' ? layout.dockBottomGap : layout.dockBottomGap + 2
  );

  return layout.dockHeight + bottomOffset + layout.reservedTopGap;
}

export function useLiquidGlassBottomTabMetrics({
  tabCount,
  visible,
}: UseLiquidGlassBottomTabMetricsOptions): LiquidGlassBottomTabMetrics {
  const { width } = useWindowDimensions();
  const insets = useContext(SafeAreaInsetsContext) ?? DEFAULT_SAFE_AREA_INSETS;
  const [layouts, setLayouts] = useState<Record<string, LiquidGlassTabLayout>>({});

  const dockWidth = useMemo(() => {
    const { layout } = LIQUID_GLASS_BOTTOM_TAB_TOKENS;
    const availableWidth = Math.max(width - layout.screenMargin * 2, layout.minDockWidth);
    const cappedAvailableWidth = Math.min(availableWidth, layout.maxDockWidth);
    const naturalWidth = layout.dockPaddingX * 2 + tabCount * layout.itemPreferredWidth;
    const compactWidth = layout.dockPaddingX * 2 + tabCount * layout.itemMinWidth;

    if (tabCount <= 0) {
      return 0;
    }

    if (naturalWidth <= cappedAvailableWidth) {
      return clamp(naturalWidth, layout.minDockWidth, cappedAvailableWidth);
    }

    return clamp(cappedAvailableWidth, compactWidth, cappedAvailableWidth);
  }, [tabCount, width]);

  const dockBottomOffset = useMemo(() => {
    const { layout } = LIQUID_GLASS_BOTTOM_TAB_TOKENS;

    return Math.max(
      insets.bottom,
      Platform.OS === 'ios' ? layout.dockBottomGap : layout.dockBottomGap + 2
    );
  }, [insets.bottom]);

  const reservedHeight = useMemo(
    () =>
      visible
        ? LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.dockHeight +
          dockBottomOffset +
          LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.reservedTopGap
        : 0,
    [dockBottomOffset, visible]
  );

  const getFallbackLayout = useCallback(
    (index: number): LiquidGlassTabLayout => {
      const { layout } = LIQUID_GLASS_BOTTOM_TAB_TOKENS;
      const safeCount = Math.max(tabCount, 1);
      const contentWidth = Math.max(
        dockWidth - layout.dockPaddingX * 2,
        safeCount * layout.itemMinWidth
      );
      const itemWidth = contentWidth / safeCount;

      return {
        x: round(layout.dockPaddingX + itemWidth * index),
        width: round(itemWidth),
        height: layout.itemHeight,
        measured: false,
      };
    },
    [dockWidth, tabCount]
  );

  const onTabLayout = useCallback((routeKey: string, event: LayoutChangeEvent) => {
    const { x, width: itemWidth, height } = event.nativeEvent.layout;

    if (!Number.isFinite(x) || !Number.isFinite(itemWidth) || itemWidth <= 0) {
      return;
    }

    const nextLayout: LiquidGlassTabLayout = {
      x: round(x),
      width: round(itemWidth),
      height: round(height),
      measured: true,
    };

    setLayouts((current) => {
      const previous = current[routeKey];

      if (
        previous &&
        Math.abs(previous.x - nextLayout.x) < 0.5 &&
        Math.abs(previous.width - nextLayout.width) < 0.5 &&
        Math.abs(previous.height - nextLayout.height) < 0.5
      ) {
        return current;
      }

      return {
        ...current,
        [routeKey]: nextLayout,
      };
    });
  }, []);

  return useMemo(() => {
    const { layout } = LIQUID_GLASS_BOTTOM_TAB_TOKENS;

    return {
      screenWidth: width,
      dockWidth,
      dockHeight: layout.dockHeight,
      dockPaddingX: layout.dockPaddingX,
      dockPaddingY: layout.dockPaddingY,
      dockBottomOffset,
      reservedHeight,
      itemHeight: layout.itemHeight,
      indicatorHeight: layout.indicatorHeight,
      indicatorTop: (layout.dockHeight - layout.indicatorHeight) / 2,
      tabCount,
      layouts,
      getFallbackLayout,
      onTabLayout,
    };
  }, [
    dockBottomOffset,
    dockWidth,
    getFallbackLayout,
    layouts,
    onTabLayout,
    reservedHeight,
    tabCount,
    width,
  ]);
}
