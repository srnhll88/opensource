/**
 * Design System V2 - Theme Transition Utilities
 */

import { useCallback, useEffect } from 'react';
import {
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../theme';
import { rgbChannels } from '../tokens/palette';

const TRANSITION_DURATION_MS = 400;
const THEME_EASING = Easing.bezier(0.4, 0, 0.2, 1);
type RGBChannels = readonly [number, number, number];

function alpha(channels: RGBChannels, opacity: number): string {
  const [r, g, b] = channels;
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

export function useAnimatedThemeColors() {
  const { theme, isDark } = useTheme();
  const progress = useSharedValue(isDark ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(isDark ? 1 : 0, {
      duration: TRANSITION_DURATION_MS,
      easing: THEME_EASING,
    });
  }, [isDark, progress]);

  return { progress, theme, isDark };
}

export function useAnimatedBackground() {
  const { theme } = useTheme();
  const fromColor = useSharedValue(theme.colors.background.primary);
  const toColor = useSharedValue(theme.colors.background.primary);
  const progress = useSharedValue(1);

  useEffect(() => {
    if (toColor.value === theme.colors.background.primary) {
      return;
    }

    fromColor.value = toColor.value;
    toColor.value = theme.colors.background.primary;
    progress.value = 0;
    progress.value = withTiming(1, {
      duration: TRANSITION_DURATION_MS,
      easing: THEME_EASING,
    });
  }, [theme.colors.background.primary, fromColor, toColor, progress]);

  return useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.value, [0, 1], [fromColor.value, toColor.value]),
  }));
}

export function useThemeTransitionOverlay() {
  const opacity = useSharedValue(0);

  const triggerTransition = useCallback(() => {
    opacity.value = withSequence(
      withTiming(1, { duration: 150 }),
      withTiming(0, { duration: 250 })
    );
  }, [opacity]);

  const overlayStyle = useAnimatedStyle(() => ({
    position: 'absolute' as const,
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: alpha(rgbChannels.black, 0.08),
    opacity: opacity.value,
    pointerEvents: 'none' as const,
  }));

  return { overlayStyle, triggerTransition };
}
