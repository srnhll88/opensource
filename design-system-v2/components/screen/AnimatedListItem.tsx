/**
 * Design System V2 - AnimatedListItem Component
 *
 * Wrapper for list items with staggered fade-in and slide animations.
 *
 * @version 1.0.0
 */

import React, { memo, useEffect } from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withDelay,
  withTiming,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import { useAccessibilitySnapshot } from '../../hooks/accessibilityShared';
import { componentTokens } from '../../tokens';

// ============================================================================
// TYPES
// ============================================================================

interface AnimatedListItemProps {
  children: React.ReactNode;
  index: number;
  enabled?: boolean;
  delay?: number;
  staggerDelay?: number;
  style?: StyleProp<ViewStyle>;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const BASE_DELAY = componentTokens.list.animationBaseDelay;
const STAGGER_DELAY = componentTokens.list.animationStaggerDelay;
const ANIMATION_DURATION = componentTokens.list.animationDuration;
const ENTER_OFFSET_Y = componentTokens.list.animationEnterOffsetY;

// ============================================================================
// COMPONENT
// ============================================================================

export const AnimatedListItem = memo<AnimatedListItemProps>(
  ({
    children,
    index,
    enabled = true,
    delay = BASE_DELAY,
    staggerDelay = STAGGER_DELAY,
    style,
  }) => {
    const { reduceMotion } = useAccessibilitySnapshot();
    const progress = useSharedValue(0);

    useEffect(() => {
      if (enabled && !reduceMotion) {
        progress.value = 0;
        const totalDelay = delay + index * staggerDelay;
        progress.value = withDelay(
          totalDelay,
          withTiming(1, {
            duration: ANIMATION_DURATION,
            easing: Easing.out(Easing.cubic),
          })
        );
      } else {
        progress.value = 1;
      }
    }, [enabled, index, delay, staggerDelay, reduceMotion]);

    const animatedStyle = useAnimatedStyle(() => {
      const opacity = interpolate(progress.value, [0, 1], [0, 1]);
      const translateY = interpolate(progress.value, [0, 1], [ENTER_OFFSET_Y, 0]);

      return {
        opacity,
        transform: [{ translateY }],
      };
    });

    if (!enabled || reduceMotion) {
      return <>{children}</>;
    }

    return <Reanimated.View style={[animatedStyle, style]}>{children}</Reanimated.View>;
  }
);

AnimatedListItem.displayName = 'AnimatedListItem';

// ============================================================================
// EXPORTS
// ============================================================================

export default AnimatedListItem;
