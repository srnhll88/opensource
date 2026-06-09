/**
 * Design System V2 - Shared Transition Utilities
 *
 * @version 8.0.0
 * @updated 2026-02-27
 */

import React, { useCallback, useEffect, useRef } from 'react';
import { View, ViewProps, ViewStyle, StyleProp, LayoutRectangle } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

// ============================================================================
// SHARED ELEMENT REGISTRY
// ============================================================================

export interface SharedElementSnapshot extends LayoutRectangle {
  timestamp: number;
}

export const sharedElementRegistry = new Map<string, SharedElementSnapshot>();

// ============================================================================
// SHARED ELEMENT
// ============================================================================

export interface SharedElementProps extends ViewProps {
  id: string;
  children: React.ReactNode;
  persistOnUnmount?: boolean;
  style?: StyleProp<ViewStyle>;
  onMeasure?: (snapshot: SharedElementSnapshot) => void;
}

export const SharedElement: React.FC<SharedElementProps> = ({
  id,
  children,
  persistOnUnmount = false,
  style,
  onMeasure,
  ...rest
}) => {
  const ref = useRef<View>(null);

  const captureLayout = useCallback(() => {
    const node = ref.current;
    if (!node) return;

    requestAnimationFrame(() => {
      node.measureInWindow((x, y, width, height) => {
        const snapshot: SharedElementSnapshot = {
          x,
          y,
          width,
          height,
          timestamp: Date.now(),
        };
        sharedElementRegistry.set(id, snapshot);
        onMeasure?.(snapshot);
      });
    });
  }, [id, onMeasure]);

  useEffect(() => {
    return () => {
      if (!persistOnUnmount) {
        sharedElementRegistry.delete(id);
      }
    };
  }, [id, persistOnUnmount]);

  return (
    <View ref={ref} style={style} onLayout={captureLayout} {...rest}>
      {children}
    </View>
  );
};

// ============================================================================
// TRANSITION PRIMITIVES
// ============================================================================

export interface TransitionProps extends ViewProps {
  children: React.ReactNode;
  active?: boolean;
  duration?: number;
  useSpring?: boolean;
  damping?: number;
  stiffness?: number;
  style?: StyleProp<ViewStyle>;
  onComplete?: () => void;
}

const useTransitionProgress = ({
  active = true,
  duration = 300,
  useSpring = true,
  damping = 18,
  stiffness = 180,
  onComplete,
}: Omit<TransitionProps, 'children' | 'style'>) => {
  const progress = useSharedValue(active ? 1 : 0);

  useEffect(() => {
    const nextValue = active ? 1 : 0;
    const callback = onComplete
      ? (finished?: boolean) => {
          if (finished) {
            runOnJS(onComplete)();
          }
        }
      : undefined;

    if (useSpring) {
      progress.value = withSpring(nextValue, { damping, stiffness }, callback);
    } else {
      progress.value = withTiming(nextValue, { duration }, callback);
    }
  }, [active, damping, duration, onComplete, progress, stiffness, useSpring]);

  return progress;
};

export const HeroTransition: React.FC<TransitionProps> = ({
  children,
  style,
  ...transitionProps
}) => {
  const progress = useTransitionProgress(transitionProps);

  const animatedStyle = useAnimatedStyle(() => {
    const opacity = interpolate(progress.value, [0, 1], [0, 1], Extrapolation.CLAMP);
    const translateY = interpolate(progress.value, [0, 1], [24, 0], Extrapolation.CLAMP);
    const scale = interpolate(progress.value, [0, 1], [0.96, 1], Extrapolation.CLAMP);

    return {
      opacity,
      transform: [{ translateY }, { scale }] as const,
    };
  });

  return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>;
};

export const ZoomTransition: React.FC<TransitionProps> = ({
  children,
  style,
  ...transitionProps
}) => {
  const progress = useTransitionProgress(transitionProps);

  const animatedStyle = useAnimatedStyle(() => {
    const opacity = interpolate(progress.value, [0, 1], [0, 1], Extrapolation.CLAMP);
    const scale = interpolate(progress.value, [0, 1], [0.88, 1], Extrapolation.CLAMP);

    return {
      opacity,
      transform: [{ scale }] as const,
    };
  });

  return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>;
};

// ============================================================================
// PAGE TRANSITION HOOK
// ============================================================================

export type PageTransitionPreset = 'fade' | 'slideUp' | 'zoom';

export const PageTransitions = {
  fade: 'fade',
  slideUp: 'slideUp',
  zoom: 'zoom',
} as const satisfies Record<string, PageTransitionPreset>;

export interface UsePageTransitionOptions {
  preset?: PageTransitionPreset;
  duration?: number;
  initialVisible?: boolean;
}

export const usePageTransition = ({
  preset = 'fade',
  duration = 280,
  initialVisible = true,
}: UsePageTransitionOptions = {}) => {
  const progress = useSharedValue(initialVisible ? 1 : 0);

  const animateTo = useCallback(
    (value: number, onComplete?: () => void) => {
      progress.value = withTiming(
        value,
        { duration },
        onComplete
          ? (finished?: boolean) => {
              if (finished) {
                runOnJS(onComplete)();
              }
            }
          : undefined
      );
    },
    [duration, progress]
  );

  const animateIn = useCallback(
    (onComplete?: () => void) => {
      animateTo(1, onComplete);
    },
    [animateTo]
  );

  const animateOut = useCallback(
    (onComplete?: () => void) => {
      animateTo(0, onComplete);
    },
    [animateTo]
  );

  const animatedStyle = useAnimatedStyle(() => {
    const opacity = interpolate(progress.value, [0, 1], [0, 1], Extrapolation.CLAMP);

    switch (preset) {
      case 'slideUp': {
        const translateY = interpolate(progress.value, [0, 1], [18, 0], Extrapolation.CLAMP);
        return {
          opacity,
          transform: [{ translateY }] as const,
        };
      }
      case 'zoom': {
        const scale = interpolate(progress.value, [0, 1], [0.96, 1], Extrapolation.CLAMP);
        return {
          opacity,
          transform: [{ scale }] as const,
        };
      }
      case 'fade':
      default:
        return { opacity };
    }
  });

  return {
    progress,
    animatedStyle,
    animateIn,
    animateOut,
  };
};
