/**
 * useScrollPosition - Track scroll offset for scroll-linked animations
 */

import { useCallback, useRef } from 'react';
import {
  makeMutable,
  runOnJS,
  type SharedValue,
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';

interface ScrollProgressRegistration {
  contentHeight: number;
  containerHeight: number;
  progress: SharedValue<number>;
}

export interface ScrollPositionResult {
  scrollY: SharedValue<number>;
  scrollX: SharedValue<number>;
  velocityY: SharedValue<number>;
  scrollDirection: SharedValue<number>;
  isScrolling: SharedValue<boolean>;
  isAtTop: SharedValue<boolean>;
  scrollHandler: ReturnType<typeof useAnimatedScrollHandler>;
  scrollProgress: (contentHeight: number, containerHeight: number) => SharedValue<number>;
}

export function useScrollPosition(options?: { threshold?: number }): ScrollPositionResult {
  const threshold = options?.threshold ?? 5;

  const scrollY = useSharedValue(0);
  const scrollX = useSharedValue(0);
  const velocityY = useSharedValue(0);
  const scrollDirection = useSharedValue(0);
  const isScrolling = useSharedValue(false);
  const isAtTop = useSharedValue(true);
  const previousScrollY = useSharedValue(0);
  const hasProgressRegistrations = useSharedValue(false);
  const progressRegistry = useRef<ScrollProgressRegistration[]>([]);

  const updateProgressRegistry = useCallback((offsetY: number) => {
    progressRegistry.current.forEach((entry) => {
      const maxScroll = entry.contentHeight - entry.containerHeight;
      entry.progress.value = maxScroll <= 0 ? 0 : Math.min(1, Math.max(0, offsetY / maxScroll));
    });
  }, []);

  const scrollHandler = useAnimatedScrollHandler(
    {
      onScroll: (event) => {
        const currentY = event.contentOffset.y;
        const currentX = event.contentOffset.x;
        const delta = currentY - previousScrollY.value;

        scrollY.value = currentY;
        scrollX.value = currentX;
        velocityY.value = event.velocity?.y ?? 0;
        isAtTop.value = currentY <= 0;

        if (Math.abs(delta) > threshold) {
          scrollDirection.value = delta > 0 ? 1 : -1;
        }

        previousScrollY.value = currentY;
        if (hasProgressRegistrations.value) {
          runOnJS(updateProgressRegistry)(currentY);
        }
      },
      onBeginDrag: () => {
        isScrolling.value = true;
      },
      onMomentumBegin: () => {
        isScrolling.value = true;
      },
      onEndDrag: () => {
        isScrolling.value = false;
      },
      onMomentumEnd: () => {
        isScrolling.value = false;
        scrollDirection.value = 0;
      },
    },
    [hasProgressRegistrations, threshold, updateProgressRegistry]
  );

  const scrollProgress = useCallback(
    (contentHeight: number, containerHeight: number) => {
      const existing = progressRegistry.current.find(
        (entry) =>
          entry.contentHeight === contentHeight && entry.containerHeight === containerHeight
      );

      if (existing) {
        existing.progress.value =
          contentHeight <= containerHeight
            ? 0
            : Math.min(1, Math.max(0, scrollY.value / (contentHeight - containerHeight)));
        return existing.progress;
      }

      const progress = makeMutable(
        contentHeight <= containerHeight
          ? 0
          : Math.min(1, Math.max(0, scrollY.value / (contentHeight - containerHeight)))
      );

      progressRegistry.current.push({
        contentHeight,
        containerHeight,
        progress,
      });
      hasProgressRegistrations.value = true;

      return progress;
    },
    [hasProgressRegistrations, scrollY]
  );

  return {
    scrollY,
    scrollX,
    velocityY,
    scrollDirection,
    isScrolling,
    isAtTop,
    scrollHandler,
    scrollProgress,
  };
}

export default useScrollPosition;
